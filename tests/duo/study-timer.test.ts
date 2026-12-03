import { describe, expect, it } from "vitest";
import { addTime, clock, daySchedule, duration, nextStart, parseTimer, pauseTimer, resumeTimer, startTimer, tempoToSeconds, timeLeft } from "@/lib/study-timer";

describe("tempo das atividades do cronograma", () => {
  it("lê os formatos usados nos cronogramas de 3h, 4h e 6h", () => {
    expect(tempoToSeconds("30min")).toBe(1800);
    expect(tempoToSeconds("10MIN")).toBe(600);
    expect(tempoToSeconds("1h")).toBe(3600);
    expect(tempoToSeconds("1H30M")).toBe(5400);
    expect(tempoToSeconds("1h30min")).toBe(5400);
    expect(tempoToSeconds("1H30MIN")).toBe(5400);
    expect(tempoToSeconds("1h30")).toBe(5400);
    expect(tempoToSeconds("3h")).toBe(10800);
    expect(tempoToSeconds(" 2 h ")).toBe(7200);
  });
  it("sem tempo reconhecível não há cronômetro", () => {
    expect(tempoToSeconds("")).toBeNull();
    expect(tempoToSeconds(null)).toBeNull();
    expect(tempoToSeconds("livre")).toBeNull();
    expect(tempoToSeconds("48h")).toBeNull();
  });
  it("mostra relógio e duração", () => {
    expect(clock(309)).toBe("05:09");
    expect(clock(3909)).toBe("1:05:09");
    expect(clock(-3)).toBe("00:00");
    expect(duration(5400)).toBe("1h30");
    expect(duration(10800)).toBe("3h");
    expect(duration(600)).toBe("10min");
  });
});

describe("horários do dia", () => {
  it("encadeia as atividades a partir de 'Começo às'", () => {
    const plan = daySchedule("19:00", [1800, 1800, 5400, null, 3600, 600]);
    expect(plan.slots).toEqual([{ inicio: "19:00", fim: "19:30" }, { inicio: "19:30", fim: "20:00" }, { inicio: "20:00", fim: "21:30" }, null, { inicio: "21:30", fim: "22:30" }, { inicio: "22:30", fim: "22:40" }]);
    expect(plan).toMatchObject({ total: 13200, fim: "22:40" });
  });
  it("passa da meia-noite sem quebrar", () => {
    expect(daySchedule("23:30", [3600]).fim).toBe("00:30");
    expect(daySchedule("08:00", [null]).fim).toBeNull();
  });
  it("sugere a hora atual arredondada para os próximos 5 minutos", () => {
    expect(nextStart(new Date(2026, 11, 3, 19, 2))).toBe("19:05");
    expect(nextStart(new Date(2026, 11, 3, 19, 5))).toBe("19:05");
    expect(nextStart(new Date(2026, 11, 3, 23, 58))).toBe("00:00");
  });
});

describe("cronômetro", () => {
  const t0 = 1_000_000;
  it("conta, pausa, retoma e ganha mais 5 minutos", () => {
    const started = startTimer("2026-12-07|trilha", "Trilha de Penal", 1800, t0);
    expect(timeLeft(started, t0 + 60_000)).toBe(1740);
    const paused = pauseTimer(started, t0 + 60_000);
    expect(timeLeft(paused, t0 + 600_000)).toBe(1740);
    const resumed = resumeTimer(paused, t0 + 600_000);
    expect(timeLeft(resumed, t0 + 660_000)).toBe(1680);
    expect(timeLeft(resumed, t0 + 99_999_999)).toBe(0);
    expect(timeLeft(addTime(resumed, 300, t0 + 660_000), t0 + 660_000)).toBe(1980);
  });
  it("só aceita estado salvo válido", () => {
    const state = startTimer("a", "b", 60, t0);
    expect(parseTimer(JSON.stringify(state))).toEqual(state);
    expect(parseTimer("{")).toBeNull();
    expect(parseTimer(JSON.stringify({ id: 1 }))).toBeNull();
    expect(parseTimer(null)).toBeNull();
  });
});
