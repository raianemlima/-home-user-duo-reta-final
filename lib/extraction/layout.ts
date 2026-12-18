import { collapseSpaces, joinLines } from "@/lib/extraction/text-utils";
import type { PdfTable } from "@/lib/extraction/pdf-tables";
import type { LayoutBlock, RawItem } from "@/lib/extraction/types";

type Cell = { x0: number; x1: number; text: string };
type Line = { y: number; x0: number; x1: number; fontSize: number; cells: Cell[]; text: string; chars: number; zone: "header" | "footer" | "body"; noteStart?: boolean; refs?: string[] };

export const HEADER_ZONE = 0.11;
export const FOOTER_ZONE = 0.09;
const MIN_COLUMN_CELL_CHARS = 25;
const GAP_FACTOR = 1.2;

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Títulos com letras espaçadas chegam como "M O D E L O S" (um item por palavra, espaço entre cada letra).
// Se a maior parte dos itens da linha é assim, junta as letras; o vão entre itens continua separando as palavras.
const SPACED_WORD = /^\S(?: \S)+$/;
function unspace(items: RawItem[]): RawItem[] {
  const words = items.map((item) => item.text.trim());
  const spacedLine = words.length >= 2 ? words.filter((word) => SPACED_WORD.test(word)).length / words.length >= 0.6 : words.length === 1 && SPACED_WORD.test(words[0]) && words[0].length >= 7;
  if (!spacedLine) return items;
  return items.map((item) => (SPACED_WORD.test(item.text.trim()) ? { ...item, text: item.text.trim().replace(/ /g, "") } : item));
}

// Número de nota de rodapé sobrescrito: só algarismos, letra bem menor que a da linha e acima da linha de base.
// No texto ele vira algarismo sobrescrito colado à palavra ("9.099/95⁶⁷"), e não "9.099/9567"; no começo da linha é o
// número que abre a própria nota ("67 § 3º …").
const SUPERSCRIPT_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
// Números sobrescritos de uma página (chamadas de nota), olhando todos os itens, inclusive os de tabelas.
export function superscriptRefs(items: RawItem[]): string[] {
  const body = median(items.filter((item) => item.text.trim().length > 3).map((item) => item.fontSize));
  return items.filter((item) => /^\d{1,3}$/.test(item.text.trim()) && body > 0 && item.fontSize <= body * 0.85).map((item) => item.text.trim());
}
export const toSuperscript = (digits: string) => digits.replace(/\d/g, (digit) => SUPERSCRIPT_DIGITS[Number(digit)]);
function superscriptMarks(sorted: RawItem[], fontSize: number): Set<RawItem> {
  const regular = sorted.filter((item) => item.fontSize > fontSize * 0.85);
  if (!regular.length) return new Set();
  const baseline = median(regular.map((item) => item.y));
  return new Set(sorted.filter((item) => /^\d{1,3}$/.test(item.text.trim()) && item.fontSize <= fontSize * 0.85 && item.y > baseline + item.fontSize * 0.15));
}

function buildLines(items: RawItem[], pageHeight: number): Line[] {
  const real = items.filter((item) => item.text.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const groups: RawItem[][] = [];
  for (const item of real) {
    const group = groups[groups.length - 1];
    const tolerance = Math.max(1, item.fontSize * 0.5);
    if (group && Math.abs(group[0].y - item.y) <= tolerance) group.push(item);
    else groups.push([item]);
  }
  return groups.map((group) => {
    const sorted = unspace([...group].sort((a, b) => a.x - b.x));
    const fontSize = Math.max(...sorted.map((item) => item.fontSize));
    const marks = superscriptMarks(sorted, fontSize);
    const noteStart = marks.has(sorted[0]) && sorted.length > 1;
    const cells: Cell[] = [];
    const refs: string[] = [];
    for (const item of sorted) {
      const last = cells[cells.length - 1];
      const gap = last ? item.x - last.x1 : 0;
      const mark = marks.has(item) && !(noteStart && item === sorted[0]);
      if (mark) refs.push(item.text.trim());
      if (mark && last) { last.text = last.text.replace(/\s+$/, "") + toSuperscript(item.text.trim()); last.x1 = Math.max(last.x1, item.x + item.width); continue; }
      if (!last || gap > fontSize * GAP_FACTOR) cells.push({ x0: item.x, x1: item.x + item.width, text: item.text.trim() });
      else { last.text += (gap > fontSize * 0.15 || /\s$/.test(last.text) || (noteStart && cells.length === 1 && last.text === sorted[0].text.trim()) ? " " : "") + item.text.trim(); last.x1 = Math.max(last.x1, item.x + item.width); }
    }
    cells.forEach((cell) => { cell.text = collapseSpaces(cell.text); });
    // A linha de base (e não o número sobrescrito, que fica mais alto) decide a ordem e a zona da linha.
    const regular = sorted.filter((item) => !marks.has(item));
    const y = regular.length ? median(regular.map((item) => item.y)) : group[0].y;
    const zone = y > pageHeight * (1 - HEADER_ZONE) ? "header" : y < pageHeight * FOOTER_ZONE ? "footer" : "body";
    const text = cells.map((cell) => cell.text).join(" ");
    return { y, x0: cells[0].x0, x1: cells[cells.length - 1].x1, fontSize, cells, text, chars: text.replace(/\s/g, "").length, zone, noteStart, refs };
  });
}

type Gutter = { x: number };

function findGutter(lines: Line[], width: number): Gutter | null {
  if (lines.length < 4) return null;
  let best: { x: number; crossing: number } | null = null;
  for (let x = width * 0.3; x <= width * 0.7; x += 2) {
    const crossing = lines.filter((line) => line.cells.some((cell) => cell.x0 < x && cell.x1 > x)).length;
    if (!best || crossing < best.crossing) best = { x, crossing };
  }
  if (!best || best.crossing / lines.length > 0.2) return null;
  const left = lines.flatMap((line) => line.cells.filter((cell) => cell.x1 <= best.x));
  const right = lines.flatMap((line) => line.cells.filter((cell) => cell.x0 >= best.x));
  const longCells = (cells: Cell[]) => cells.length >= 2 && median(cells.map((cell) => cell.text.length)) >= MIN_COLUMN_CELL_CHARS;
  const sides = lines.filter((line) => line.cells.some((c) => c.x1 <= best.x) && line.cells.some((c) => c.x0 >= best.x)).length;
  if (!longCells(left) || !longCells(right) || sides < 2) return null;
  return { x: best.x };
}

type Segment = { lines: Line[]; column: 0 | 1 | null };

function splitIntoStreams(lines: Line[], gutter: Gutter | null): Segment[] {
  if (!gutter) return [{ lines, column: null }];
  const segments: Segment[] = [];
  let run: Line[] = [];
  const flush = () => {
    if (!run.length) return;
    const side = (pick: (cell: Cell) => boolean) => run.map((line) => { const cells = line.cells.filter(pick); return cells.length ? { ...line, cells, text: cells.map((c) => c.text).join(" "), x0: cells[0].x0, x1: cells[cells.length - 1].x1 } : null; }).filter((line): line is Line => line !== null);
    segments.push({ lines: side((cell) => cell.x1 <= gutter.x), column: 0 }, { lines: side((cell) => cell.x0 >= gutter.x), column: 1 });
    run = [];
  };
  for (const line of lines) {
    if (line.cells.some((cell) => cell.x0 < gutter.x && cell.x1 > gutter.x)) { flush(); segments.push({ lines: [line], column: null }); }
    else run.push(line);
  }
  flush();
  return segments;
}

function lowerQuartile(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.floor((sorted.length - 1) * 0.25)];
}

// Itens que abrem um parágrafo próprio em texto jurídico e em listas, mesmo sem espaço extra entre as linhas.
const NEW_ITEM = /^(?:Art(?:igos?)?\.?\s*\d|§|Par[áa]grafo\s+[úu]nico|[IVXLC]{1,6}\s*[-–—)]\s|[a-z]\)\s|\d{1,2}(?:\.\d{1,2})*[.)]\s+\p{Lu}|\d{1,2}(?:\.\d{1,2})+\s+\p{Lu}|DICA DUO\b)/u;

// Marcador de lista seguido do texto ("i.   Consciência", "•   65% são negros") não é tabela: é o recuo da lista.
const LIST_MARK = /^(?:[•●▪■◦○➢➤►▶✓✔\-–]|[ivxlc]{1,6}[.)]|[a-z][.)]|\d{1,2}[.)])$/i;
const isTabular = (line: Line) => line.cells.length >= 2 && line.cells.every((cell) => cell.text.length <= 40) && !LIST_MARK.test(line.cells[0].text);
const sameColumns = (a: Line, b: Line) => a.cells.filter((cell) => b.cells.some((other) => Math.abs(other.x0 - cell.x0) <= 4)).length >= 2;

type Piece = { kind: "paragraph" | "table"; lines: Line[]; column: 0 | 1 | null };

function groupPieces(segment: Segment): Piece[] {
  const pieces: Piece[] = [];
  const lines = segment.lines;
  // Quartil inferior (não a mediana): quando a maioria dos parágrafos tem uma linha só, a mediana vira o espaço entre parágrafos.
  // Com poucas linhas (página quase toda tomada por tabela), o espaço entre elas não diz o que é linha e o que é
  // parágrafo: vale o entrelinhas típico do material (1,6 × o corpo da letra).
  const gaps = lines.slice(1).map((line, i) => lines[i].y - line.y).filter((gap) => gap > 0);
  const typical = median(lines.map((line) => line.fontSize)) * 1.6;
  const spacing = gaps.length >= 3 ? lowerQuartile(gaps) : Math.min(lowerQuartile(gaps) || typical, typical);
  let current: Piece | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const previous = lines[i - 1];
    const tabular = isTabular(line) && ((previous && isTabular(previous) && sameColumns(previous, line)) || (lines[i + 1] && isTabular(lines[i + 1]) && sameColumns(line, lines[i + 1])));
    if (tabular) {
      if (current?.kind === "table") current.lines.push(line);
      else { current = { kind: "table", lines: [line], column: segment.column }; pieces.push(current); }
      continue;
    }
    const gap = previous ? previous.y - line.y : 0;
    const fontShift = previous ? Math.abs(previous.fontSize - line.fontSize) / Math.max(previous.fontSize, 1) > 0.15 : false;
    const startsNew = !current || current.kind === "table" || gap > Math.max(spacing * 1.3, line.fontSize * 1.45) || fontShift || (previous !== undefined && NEW_ITEM.test(line.text));
    if (startsNew) { current = { kind: "paragraph", lines: [line], column: segment.column }; pieces.push(current); }
    else current?.lines.push(line);
  }
  return pieces;
}

// `pageRefs`: números sobrescritos da página inteira, inclusive os que ficaram dentro de tabelas (fora de `items`).
export function buildLayout(items: RawItem[], page: { width: number; height: number }, tables: PdfTable[] = [], pageRefs: string[] = []): LayoutBlock[] {
  const lines = buildLines(items, page.height);
  const tableBlocks: LayoutBlock[] = tables.map((table) => ({ kind: "table", text: table.text, fontSize: table.fontSize, y: table.top, column: null, heading: false, source: "text-layer" }));
  if (!lines.length) return tableBlocks;
  const bodyCandidates = lines.filter((line) => line.zone === "body");
  const weighted = bodyCandidates.flatMap((line) => Array.from({ length: Math.max(1, Math.round(line.chars / 10)) }, () => line.fontSize));
  const bodyFont = median(weighted) || median(lines.map((line) => line.fontSize));
  // Nota de rodapé: letra menor no pé da página ou, quando a nota usa a mesma letra do texto (comum nos PDFs exportados
  // do Word), a área que começa na primeira linha aberta por número sobrescrito na metade de baixo da página.
  // Nota cujo número de abertura vem em tamanho normal ("141 Art. 1.814…"): vale se o mesmo número aparece sobrescrito
  // no texto desta página.
  const refs = new Set([...pageRefs, ...lines.flatMap((line) => line.refs ?? [])]);
  for (const line of lines) {
    const number = /^(\d{1,3})\s+\S/.exec(line.text)?.[1];
    if (!line.noteStart && number && refs.has(number) && line.y < page.height * 0.6) line.noteStart = true;
  }
  const noteTop = Math.max(-Infinity, ...lines.filter((line) => line.zone === "body" && line.noteStart && line.y < page.height * 0.6).map((line) => line.y));
  const isFootnote = (line: Line) => line.zone === "body" && ((line.y < page.height * 0.4 && line.fontSize <= bodyFont * 0.88) || line.y <= noteTop);
  const footnotes = bodyCandidates.filter(isFootnote);
  const body = bodyCandidates.filter((line) => !isFootnote(line));
  const blocks: LayoutBlock[] = [];

  const isHeadingText = (text: string, fontSize: number, lineCount: number) => (fontSize >= bodyFont * 1.15 && text.length <= 120) || (text.length <= 80 && lineCount === 1 && text === text.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(text));
  for (const line of lines.filter((candidate) => candidate.zone === "header")) blocks.push({ kind: "header", text: line.text, fontSize: line.fontSize, y: line.y, column: null, heading: isHeadingText(line.text, line.fontSize, 1), source: "text-layer" });
  const gutter = findGutter(body, page.width);
  for (const segment of splitIntoStreams(body, gutter)) {
    for (const piece of groupPieces(segment)) {
      const fontSize = Math.max(...piece.lines.map((line) => line.fontSize));
      if (piece.kind === "table") {
        blocks.push({ kind: "table", text: piece.lines.map((line) => line.cells.map((cell) => cell.text).join(" | ")).join("\n"), fontSize, y: piece.lines[0].y, column: piece.column, heading: false, source: "text-layer" });
        continue;
      }
      const text = joinLines(piece.lines.map((line) => line.text));
      const heading = isHeadingText(text, fontSize, piece.lines.length);
      blocks.push({ kind: "body", text, fontSize, y: piece.lines[0].y, column: piece.column, heading, source: "text-layer" });
    }
  }
  // Cada tabela entra no ponto da leitura em que aparece na página: antes do primeiro bloco que fica abaixo dela.
  for (const table of tableBlocks) {
    const at = blocks.findIndex((block) => block.kind === "body" || block.kind === "table" ? block.y < table.y : false);
    if (at === -1) blocks.push(table); else blocks.splice(at, 0, table);
  }
  if (footnotes.length) {
    const grouped: Line[][] = [];
    for (const line of footnotes) {
      const startsNote = /^(?:\d{1,3}|[*†‡§])\s*[.)]?\s+\S/.test(line.text);
      if (!grouped.length || startsNote) grouped.push([line]); else grouped[grouped.length - 1].push(line);
    }
    for (const group of grouped) blocks.push({ kind: "footnote", text: joinLines(group.map((line) => line.text)), fontSize: group[0].fontSize, y: group[0].y, column: null, heading: false, source: "text-layer" });
  }
  for (const line of lines.filter((candidate) => candidate.zone === "footer")) blocks.push({ kind: "footer", text: line.text, fontSize: line.fontSize, y: line.y, column: null, heading: false, source: "text-layer" });
  return blocks.filter((block) => block.text.trim());
}
