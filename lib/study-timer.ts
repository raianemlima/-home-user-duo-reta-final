// Cronômetro e horários do cronograma: o tempo de cada atividade vem do próprio Word ("30min", "1h", "1h30min",
// "1H30M", "3h") e vira segundos; a partir da hora em que o aluno começa, cada atividade ganha um horário de início e fim.

// "1h30min" → 5400. null quando o texto não traz horas nem minutos.
export function tempoToSeconds(text: string | null | undefined): number | null {
  if (!text) return null;
  const clean = text.toLowerCase().replace(/\s+/g, "");
  // Minutos: "30min", "30m" ou o número logo depois do "h" ("1h30").
  const hours = /(\d+)h/.exec(clean); const minutes = /(\d+)m/.exec(clean) ?? /h(\d+)/.exec(clean);
  const total = (hours ? Number(hours[1]) * 3600 : 0) + (minutes ? Number(minutes[1]) * 60 : 0);
  return total > 0 && total <= 12 * 3600 ? Math.round(total) : null;
}

const pad = (value: number) => String(value).padStart(2, "0");

// Relógio do cronômetro: "05:09" ou, com hora, "1:05:09".
export function clock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(safe / 3600), m = Math.floor((safe % 3600) / 60), s = safe % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// Duração por extenso curta: "3h40", "1h", "45min".
export function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60), h = Math.floor(minutes / 60), m = minutes % 60;
  return h ? (m ? `${h}h${pad(m)}` : `${h}h`) : `${m}min`;
}

export const isClockTime = (value: unknown): value is string => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const fromMinutes = (total: number) => { const day = ((total % 1440) + 1440) % 1440; return `${pad(Math.floor(day / 60))}:${pad(day % 60)}`; };

// Hora atual arredondada para os próximos 5 minutos ("19:02" → "19:05"): o padrão de "Começo às".
export function nextStart(now: Date): string {
  return fromMinutes(Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5);
}

export type Slot = { inicio: string; fim: string } | null;
// Horário de cada atividade em sequência, a partir de "start". Atividade sem tempo no cronograma fica sem horário e
// não empurra as seguintes. "fim" é o fim do dia de estudo (null quando nenhuma atividade tem tempo).
export function daySchedule(start: string, durations: (number | null)[]): { slots: Slot[]; total: number; fim: string | null } {
  let cursor = toMinutes(start); let total = 0;
  const slots = durations.map((seconds) => {
    if (!seconds) return null;
    const minutes = Math.round(seconds / 60); const slot = { inicio: fromMinutes(cursor), fim: fromMinutes(cursor + minutes) };
    cursor += minutes; total += seconds;
    return slot;
  });
  return { slots, total, fim: total ? fromMinutes(cursor) : null };
}

// Estado do cronômetro (um por vez, guardado no aparelho). Rodando: endsAt é o instante do fim. Pausado: endsAt null e
// "restante" guarda o que faltava. "alertado" evita tocar o aviso duas vezes.
export type TimerState = { id: string; titulo: string; total: number; endsAt: number | null; restante: number; alertado?: boolean };

export function startTimer(id: string, titulo: string, total: number, now: number): TimerState {
  return { id, titulo, total, endsAt: now + total * 1000, restante: total };
}
export const timeLeft = (state: TimerState, now: number) => (state.endsAt === null ? state.restante : Math.max(0, (state.endsAt - now) / 1000));
export const pauseTimer = (state: TimerState, now: number): TimerState => ({ ...state, endsAt: null, restante: timeLeft(state, now) });
export const resumeTimer = (state: TimerState, now: number): TimerState => ({ ...state, endsAt: now + state.restante * 1000 });
// +5 min também reabre um cronômetro que já tinha acabado.
export function addTime(state: TimerState, seconds: number, now: number): TimerState {
  const left = timeLeft(state, now) + seconds;
  return { ...state, total: state.total + seconds, restante: left, endsAt: state.endsAt === null ? null : now + left * 1000, alertado: false };
}

export function parseTimer(raw: string | null): TimerState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as TimerState;
    return typeof value?.id === "string" && typeof value.titulo === "string" && Number.isFinite(value.total) && Number.isFinite(value.restante) && (value.endsAt === null || Number.isFinite(value.endsAt)) ? value : null;
  } catch { return null; }
}
