import { describe, expect, it } from "vitest";
import { buildLayout, superscriptRefs } from "@/lib/extraction/layout";
import type { RawItem } from "@/lib/extraction/types";

// Página A4 como a dos e-books exportados do Word: corpo e notas na mesma letra (10 pt); só o número da nota é menor
// (6,5 pt) e fica acima da linha de base.
const PAGE = { width: 595, height: 842 };
const item = (text: string, x: number, y: number, fontSize = 10, width = text.length * 5): RawItem => ({ text, x, y, fontSize, width });
const layout = (items: RawItem[]) => buildLayout(items, PAGE, [], superscriptRefs(items)).filter((block) => block.kind === "body" || block.kind === "footnote").map((block) => [block.kind, block.text]);

describe("notas de rodapé em PDF com a mesma letra do texto", () => {
  it("chamada sobrescrita vira algarismo sobrescrito e a nota sai do texto", () => {
    const items = [
      item("a) Revogação obrigatória (art. 89, § 3º, Lei nº 9.099/95", 72, 673.5, 10, 256),
      item("67", 328.6, 676.5, 6.5, 7.2),
      item("):", 335.8, 673.5, 10, 6),
      item("A suspensão condicional do processo dura de 02 a 04 anos.", 54, 640),
      item("67", 54, 140.5, 6.5, 7.2),
      item("§ 3º A suspensão será revogada se, no curso do prazo, o beneficiário vier a ser processado", 64.7, 137.5, 10, 470),
      item("por outro crime.", 54, 120.3),
    ];
    expect(layout(items)).toEqual([
      ["body", "a) Revogação obrigatória (art. 89, § 3º, Lei nº 9.099/95⁶⁷):"],
      ["body", "A suspensão condicional do processo dura de 02 a 04 anos."],
      ["footnote", "67 § 3º A suspensão será revogada se, no curso do prazo, o beneficiário vier a ser processado por outro crime."],
    ]);
  });

  it("nota aberta por número em tamanho normal vale quando o mesmo número aparece sobrescrito no texto", () => {
    const items = [
      item("Causas de indignidade", 60, 708.7, 10, 120),
      item("141", 183, 711.7, 6.5, 10),
      item("O rol do art. 1.814 do CC/02 é taxativo.", 60, 644),
      item("141 Art. 1.814. São excluídos da sucessão os herdeiros ou legatários:", 54, 283.7, 10, 330),
      item("I - que houverem sido autores de homicídio doloso.", 54, 258.3),
    ];
    expect(layout(items)).toEqual([
      ["body", "Causas de indignidade¹⁴¹"],
      ["body", "O rol do art. 1.814 do CC/02 é taxativo."],
      ["footnote", "141 Art. 1.814. São excluídos da sucessão os herdeiros ou legatários: I - que houverem sido autores de homicídio doloso."],
    ]);
  });

  it("lista numerada no texto, sem chamada de nota na página, continua no texto", () => {
    const items = [
      item("Requisitos:", 54, 700),
      item("1 Texto do primeiro requisito da lista numerada.", 54, 300),
      item("2 Texto do segundo requisito da lista numerada.", 54, 280),
    ];
    expect(layout(items).every(([kind]) => kind === "body")).toBe(true);
  });
});
