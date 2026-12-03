"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { addTime, clock, duration, isClockTime, nextStart, parseTimer, pauseTimer, resumeTimer, startTimer, type TimerState, timeLeft } from "@/lib/study-timer";

// Cronômetro do cronograma: um por vez, guardado na memória do navegador, para continuar contando se o aluno trocar de
// tela ou recarregar a página. Sem memória (aba anônima, dados bloqueados), vale só enquanto a página estiver aberta.
const TIMER_KEY = "duo:cronometro";
const START_KEY = "duo:inicio-estudo";
const listeners = new Set<() => void>();
const memory: Record<string, string | null> = {};
const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return memory[key] ?? null; } };
function write(key: string, value: string | null) {
  memory[key] = value;
  try { if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value); } catch { /* sem memória: vale nesta visita */ }
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Outra aba do app mexeu no cronômetro: esta acompanha.
  const onStorage = (event: StorageEvent) => { if (event.key === TIMER_KEY || event.key === START_KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
};
const saveTimer = (state: TimerState | null) => write(TIMER_KEY, state ? JSON.stringify(state) : null);

export function useTimer(): TimerState | null {
  return parseTimer(useSyncExternalStore(subscribe, () => read(TIMER_KEY), () => null));
}

// Hora de início do estudo do dia ("Começo às"), lembrada no aparelho; sem escolha, a hora atual arredondada.
export function useStudyStart(): [string, (value: string) => void] {
  const stored = useSyncExternalStore(subscribe, () => read(START_KEY), () => null);
  const [fallback] = useState(() => nextStart(new Date()));
  return [isClockTime(stored) ? stored : fallback, (value) => { if (isClockTime(value)) write(START_KEY, value); }];
}

// O som do aviso só toca se o áudio foi liberado por um toque do aluno (exigência dos navegadores, sobretudo no iPhone).
let audio: AudioContext | null = null;
function unlockAudio() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; }
}
function alarm(titulo: string) {
  try {
    if (audio) for (const [offset, frequency] of [[0, 880], [0.35, 880], [0.7, 1175]] as const) {
      const oscillator = audio.createOscillator(), gain = audio.createGain(); const at = audio.currentTime + offset;
      oscillator.frequency.value = frequency; oscillator.connect(gain); gain.connect(audio.destination);
      gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      oscillator.start(at); oscillator.stop(at + 0.32);
    }
  } catch { /* sem som: o painel continua avisando */ }
  try { navigator.vibrate?.([300, 150, 300]); } catch { /* sem vibração */ }
  // Notificação só se o aluno já tiver liberado as notificações do app (os avisos de material novo); não pedimos aqui.
  try {
    if (document.visibilityState === "hidden" && "Notification" in window && Notification.permission === "granted")
      void navigator.serviceWorker?.ready.then((registration) => registration.showNotification("Tempo encerrado ⏰", { body: titulo, tag: "duo-cronometro" }));
  } catch { /* sem notificação */ }
}

// Botão de cada atividade: inicia o cronômetro com o tempo previsto no cronograma (substitui o que estiver rodando).
export function StartTimerButton({ id, titulo, seconds }: { id: string; titulo: string; seconds: number }) {
  const timer = useTimer();
  if (timer?.id === id) return <span className="timer-running-tag" aria-live="polite">⏱ Cronômetro desta atividade abaixo</span>;
  return <button type="button" className="button timer-start" onClick={() => {
    if (timer && timeLeft(timer, Date.now()) > 0 && !window.confirm(`Encerrar o cronômetro de "${timer.titulo}" e começar este?`)) return;
    unlockAudio(); saveTimer(startTimer(id, titulo, seconds, Date.now()));
  }}>▶ Iniciar cronômetro · {duration(seconds)}</button>;
}

// "Começo às": define a hora de início e mostra o total do dia e a hora prevista para terminar.
export function StudyStart({ total, fim, value, onChange }: { total: number; fim: string | null; value: string; onChange: (value: string) => void }) {
  return <div className="timer-start-row">
    <label className="timer-start-label">⏰ Começo às <input type="time" value={value} step={300} onChange={(event) => onChange(event.target.value)} /></label>
    {fim && <span className="muted">Total do dia: <strong>{duration(total)}</strong> · término previsto às <strong>{fim}</strong></span>}
  </div>;
}

// Painel fixo no pé da tela com o cronômetro em andamento. onFinishActivity marca a atividade como concluída.
export function TimerPanel({ onFinishActivity, isDone }: { onFinishActivity?: (id: string) => void; isDone?: (id: string) => boolean }) {
  const timer = useTimer();
  const [now, setNow] = useState(() => Date.now());
  const running = Boolean(timer && timer.endsAt !== null && !timer.alertado);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const at = Date.now(); setNow(at);
      const current = parseTimer(read(TIMER_KEY));
      if (current && current.endsAt !== null && !current.alertado && timeLeft(current, at) <= 0) { saveTimer({ ...current, alertado: true }); alarm(current.titulo); }
    };
    tick(); const handle = window.setInterval(tick, 1000);
    // Ao voltar para a aba (o navegador desacelera abas escondidas), o relógio acerta na hora.
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(handle); document.removeEventListener("visibilitychange", tick); };
  }, [running]);
  if (!timer) return null;
  const left = timeLeft(timer, now); const finished = left <= 0;
  const paused = timer.endsAt === null;
  const done = isDone?.(timer.id) ?? false;
  return <section className={`timer-panel${finished ? " is-finished" : ""}`} aria-label="Cronômetro da atividade">
    <div className="timer-panel-info">
      <p className="timer-panel-title">{timer.titulo}</p>
      {finished
        ? <p className="timer-panel-clock" role="alert">⏰ Tempo encerrado!</p>
        : <p className="timer-panel-clock" role="timer" aria-label={`Faltam ${clock(left)}`}>{clock(left)}{paused && <span className="badge">pausado</span>}</p>}
      <div className="timer-panel-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.round(100 * (1 - left / timer.total)))}%` }} /></div>
    </div>
    <div className="timer-panel-actions">
      {!finished && (paused
        ? <button type="button" className="button primary" onClick={() => { unlockAudio(); saveTimer(resumeTimer(timer, Date.now())); }}>▶ Retomar</button>
        : <button type="button" className="button" onClick={() => saveTimer(pauseTimer(timer, Date.now()))}>Pausar</button>)}
      <button type="button" className="button" onClick={() => saveTimer(addTime(finished ? { ...timer, endsAt: Date.now(), restante: 0 } : timer, 300, Date.now()))}>+5 min</button>
      {finished && onFinishActivity && !done && <button type="button" className="button primary" onClick={() => { onFinishActivity(timer.id); saveTimer(null); }}>✓ Marcar como concluída</button>}
      <button type="button" className="button ghost" onClick={() => saveTimer(null)}>{finished ? "Fechar" : "Encerrar"}</button>
    </div>
  </section>;
}
