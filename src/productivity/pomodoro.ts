/**
 * Regras do Pomodoro — só lógica, sem tela.
 *
 * O tempo é sempre calculado pela hora real (timestamps), nunca por contagem de
 * segundos: assim ele continua certo se a aba for minimizada ou o app fechado.
 */
import { POMODORO } from '../core/balance';
import type { SaveData } from '../storage/save';

export interface PomodoroOption {
  id: string;
  minutes: number;
  xp: number;
  gold: number;
}

export interface PomodoroSession {
  optionId: string;
  durationMs: number;
  /** Tempo de foco já acumulado antes do trecho atual (ms). */
  elapsedBeforeMs: number;
  /** Quando o trecho atual começou; null = pausado. */
  runningSince: number | null;
}

export interface PomodoroReward {
  xp: number;
  gold: number;
  /** Minutos de foco do Pomodoro. */
  focusMinutes: number;
  /** Quantos desses minutos ainda cabiam no teto diário. */
  rewardedMinutes: number;
  /** true se o teto diário cortou parte (ou toda) a recompensa. */
  capped: boolean;
}

const MINUTE = 60_000;

export const POMODORO_OPTIONS: readonly PomodoroOption[] = POMODORO.options;

export function getOption(id: string): PomodoroOption | undefined {
  return POMODORO_OPTIONS.find((o) => o.id === id);
}

export function startSession(optionId: string, now: number): PomodoroSession {
  const option = getOption(optionId);
  if (!option) throw new Error(`Pomodoro desconhecido: ${optionId}`);
  return { optionId, durationMs: option.minutes * MINUTE, elapsedBeforeMs: 0, runningSince: now };
}

export function isRunning(s: PomodoroSession): boolean {
  return s.runningSince !== null;
}

export function elapsedMs(s: PomodoroSession, now: number): number {
  const current = s.runningSince === null ? 0 : Math.max(0, now - s.runningSince);
  return Math.min(s.durationMs, s.elapsedBeforeMs + current);
}

export function remainingMs(s: PomodoroSession, now: number): number {
  return s.durationMs - elapsedMs(s, now);
}

export function isComplete(s: PomodoroSession, now: number): boolean {
  return elapsedMs(s, now) >= s.durationMs;
}

export function pauseSession(s: PomodoroSession, now: number): PomodoroSession {
  if (!isRunning(s)) return s;
  return { ...s, elapsedBeforeMs: elapsedMs(s, now), runningSince: null };
}

export function resumeSession(s: PomodoroSession, now: number): PomodoroSession {
  if (isRunning(s)) return s;
  return { ...s, runningSince: now };
}

/** Momento exato em que o foco terminou (ou `now`, se terminou pausado). */
export function completionTime(s: PomodoroSession, now: number): number {
  if (s.runningSince === null) return now;
  return s.runningSince + (s.durationMs - s.elapsedBeforeMs);
}

/** Data local no formato AAAA-MM-DD (o "dia" do teto diário). */
export function dayKey(timestamp: number): string {
  const d = new Date(timestamp);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Recompensa considerando quantos minutos de foco já houve no dia. */
export function computeReward(option: PomodoroOption, focusedTodayMinutes: number): PomodoroReward {
  const room = Math.max(0, POMODORO.dailyRewardCapMinutes - focusedTodayMinutes);
  const rewardedMinutes = Math.min(option.minutes, room);
  const ratio = rewardedMinutes / option.minutes;
  return {
    xp: Math.round(option.xp * ratio),
    gold: Math.round(option.gold * ratio),
    focusMinutes: option.minutes,
    rewardedMinutes,
    capped: rewardedMinutes < option.minutes,
  };
}

/**
 * Se o Pomodoro ativo terminou, entrega a recompensa e registra os minutos do dia.
 * Devolve null se não há Pomodoro ativo ou se ele ainda não terminou.
 */
export function finishPomodoro(
  save: SaveData,
  now: number,
): { save: SaveData; reward: PomodoroReward } | null {
  const session = save.activePomodoro;
  if (!session || !isComplete(session, now)) return null;

  const option = getOption(session.optionId) ?? {
    id: session.optionId,
    minutes: Math.round(session.durationMs / MINUTE),
    xp: 0,
    gold: 0,
  };
  const day = dayKey(completionTime(session, now));
  const today = save.focusMinutesByDay[day] ?? 0;
  const reward = computeReward(option, today);

  return {
    reward,
    save: {
      ...save,
      totalXp: save.totalXp + reward.xp,
      gold: save.gold + reward.gold,
      activePomodoro: null,
      pomodorosCompleted: save.pomodorosCompleted + 1,
      focusMinutesByDay: { ...save.focusMinutesByDay, [day]: today + option.minutes },
    },
  };
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
