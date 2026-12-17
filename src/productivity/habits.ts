/**
 * Hábitos (decididos em 17/12/2026) — só lógica, sem tela.
 *
 * - Cada hábito vale para todo dia ou para dias da semana escolhidos (ex.: seg, qua, sex).
 *   Nos outros dias ele não aparece e não conta como falha.
 * - Marca-se uma vez por dia. A recompensa depende de quantas vezes ele já foi feito
 *   (HABITS em core/balance.ts): cheia no começo, menor quando o hábito já se firmou.
 * - Teto diário próprio de XP; o ouro é cortado na mesma proporção.
 * - Desmarcar no mesmo dia devolve o XP e o ouro.
 * Todas as funções devolvem um save novo (não alteram o recebido).
 */
import { HABITS } from '../core/balance';
import type { SaveData } from '../storage/save';
import { dayKey } from './pomodoro';

/** Dias da semana como no Date: 0 = domingo … 6 = sábado. */
export const WEEKDAYS: readonly { id: number; short: string }[] = [
  { id: 1, short: 'Seg' },
  { id: 2, short: 'Ter' },
  { id: 3, short: 'Qua' },
  { id: 4, short: 'Qui' },
  { id: 5, short: 'Sex' },
  { id: 6, short: 'Sáb' },
  { id: 0, short: 'Dom' },
];
export const EVERY_DAY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

export interface HabitCheck {
  /** Dia feito (AAAA-MM-DD). */
  day: string;
  /** O que foi pago (para poder desfazer). */
  xp: number;
  gold: number;
}

export interface Habit {
  id: string;
  title: string;
  createdAt: number;
  /** Dias da semana em que vale (ordenados). Os 7 = todo dia. */
  days: number[];
  /** Dias feitos, do mais antigo ao mais novo. */
  log: HabitCheck[];
}

export interface HabitReward {
  xp: number;
  gold: number;
  /** true se o teto do dia cortou parte ou toda a recompensa. */
  capped: boolean;
}

function cleanDays(days: readonly unknown[]): number[] {
  return [...new Set(days.filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort();
}

/** Cria um hábito (lança erro com mensagem para o jogador). */
export function newHabit(input: { id: string; title: string; days: readonly number[]; now: number }): Habit {
  const title = input.title.trim().replace(/\s+/g, ' ');
  if (!title) throw new Error('Escreva o hábito.');
  if (title.length > HABITS.maxTitleLength) throw new Error(`Use até ${HABITS.maxTitleLength} letras.`);
  const days = cleanDays(input.days);
  if (!days.length) throw new Error('Escolha pelo menos um dia.');
  return { id: input.id, title, createdAt: input.now, days, log: [] };
}

export function isEveryDay(habit: Pick<Habit, 'days'>): boolean {
  return habit.days.length === 7;
}

/** "Todo dia" ou "Seg, Qua, Sex". */
export function daysLabel(habit: Pick<Habit, 'days'>): string {
  if (isEveryDay(habit)) return 'Todo dia';
  return WEEKDAYS.filter((w) => habit.days.includes(w.id)).map((w) => w.short).join(', ');
}

/** O hábito vale no dia deste momento? */
export function isDueOn(habit: Pick<Habit, 'days'>, timestamp: number): boolean {
  return habit.days.includes(new Date(timestamp).getDay());
}

export function doneOn(habit: Habit, day: string): boolean {
  return habit.log.some((c) => c.day === day);
}

/**
 * Parte da recompensa cheia na vez `n` (1 = primeira vez): 1 até fullUntil, depois cai
 * em linha reta até floorShare na vez floorAt, e fica nesse piso.
 */
export function rewardShare(n: number): number {
  const { fullUntil, floorAt, floorShare } = HABITS;
  if (n <= fullUntil) return 1;
  if (n >= floorAt) return floorShare;
  return 1 - ((1 - floorShare) * (n - fullUntil)) / (floorAt - fullUntil);
}

/** Recompensa da vez `n`, antes do teto do dia. */
export function rewardForTime(n: number): { xp: number; gold: number } {
  const share = rewardShare(n);
  return { xp: Math.round(HABITS.reward.xp * share), gold: Math.round(HABITS.reward.gold * share) };
}

/** Quanto vale a próxima vez que o hábito for feito. */
export function nextReward(habit: Habit): { xp: number; gold: number } {
  return rewardForTime(habit.log.length + 1);
}

/**
 * Sequência: quantos dias de hábito seguidos foram feitos, contando para trás.
 * Hoje ainda não feito não quebra a sequência (o dia não acabou); dias fora da
 * escolha do hábito são pulados.
 */
export function streak(habit: Habit, now: number): number {
  const done = new Set(habit.log.map((c) => c.day));
  const d = new Date(now);
  let count = 0;
  for (let i = 0; i < 400; i++) {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
    const key = dayKey(day.getTime());
    if (day.getTime() < new Date(new Date(habit.createdAt).toDateString()).getTime()) break;
    if (!habit.days.includes(day.getDay())) continue;
    if (done.has(key)) count++;
    else if (i > 0) break;
  }
  return count;
}

export function habitXpToday(save: SaveData, now: number): number {
  return save.habitXpByDay[dayKey(now)] ?? 0;
}

/** Hábitos de hoje (os que valem hoje), na ordem de criação. */
export function habitsForToday(habits: readonly Habit[], now: number): Habit[] {
  return habits.filter((h) => isDueOn(h, now)).sort((a, b) => a.createdAt - b.createdAt);
}

/** Hábitos que não valem hoje (aparecem à parte, só para ver e apagar). */
export function habitsNotToday(habits: readonly Habit[], now: number): Habit[] {
  return habits.filter((h) => !isDueOn(h, now)).sort((a, b) => a.createdAt - b.createdAt);
}

function findHabit(save: SaveData, id: string): Habit {
  const habit = save.habits.find((h) => h.id === id);
  if (!habit) throw new Error(`Hábito não encontrado: ${id}`);
  return habit;
}

function replaceHabit(save: SaveData, habit: Habit): SaveData {
  return { ...save, habits: save.habits.map((h) => (h.id === habit.id ? habit : h)) };
}

export function addHabit(save: SaveData, habit: Habit): SaveData {
  return { ...save, habits: [...save.habits, habit] };
}

/** Apaga o hábito. A recompensa já recebida fica (não é retirada). */
export function deleteHabit(save: SaveData, id: string): SaveData {
  return { ...save, habits: save.habits.filter((h) => h.id !== id) };
}

/** Marca o hábito como feito hoje e paga (dentro do teto do dia). */
export function checkHabit(save: SaveData, id: string, now: number): { save: SaveData; reward: HabitReward } {
  const habit = findHabit(save, id);
  const day = dayKey(now);
  if (!isDueOn(habit, now)) throw new Error('Este hábito não vale hoje.');
  if (doneOn(habit, day)) return { save, reward: { xp: 0, gold: 0, capped: false } };

  const base = nextReward(habit);
  const used = save.habitXpByDay[day] ?? 0;
  const xp = Math.min(base.xp, Math.max(0, HABITS.dailyXpCap - used));
  const gold = base.xp > 0 ? Math.round((base.gold * xp) / base.xp) : 0;
  const next: SaveData = {
    ...save,
    totalXp: save.totalXp + xp,
    gold: save.gold + gold,
    habitXpByDay: { ...save.habitXpByDay, [day]: used + xp },
  };
  return {
    save: replaceHabit(next, { ...habit, log: [...habit.log, { day, xp, gold }] }),
    reward: { xp, gold, capped: xp < base.xp },
  };
}

/** Desmarca o feito de hoje (marcado por engano): devolve o XP, o ouro e o espaço no teto. */
export function uncheckHabit(save: SaveData, id: string, now: number): SaveData {
  const habit = findHabit(save, id);
  const day = dayKey(now);
  const check = habit.log.find((c) => c.day === day);
  if (!check) return save;
  const habitXpByDay = { ...save.habitXpByDay };
  if (habitXpByDay[day] !== undefined) habitXpByDay[day] = Math.max(0, habitXpByDay[day] - check.xp);
  const reverted: SaveData = {
    ...save,
    totalXp: Math.max(0, save.totalXp - check.xp),
    gold: Math.max(0, save.gold - check.gold),
    habitXpByDay,
  };
  return replaceHabit(reverted, { ...habit, log: habit.log.filter((c) => c !== check) });
}

/** Lê um hábito vindo do save (ou de um backup) com segurança. */
export function parseHabit(value: unknown): Habit | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || !v.id) return null;
  if (typeof v.title !== 'string' || !v.title.trim()) return null;
  const days = Array.isArray(v.days) ? cleanDays(v.days) : [];
  if (!days.length) return null;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0);
  const log: HabitCheck[] = [];
  const seen = new Set<string>();
  if (Array.isArray(v.log)) {
    for (const raw of v.log) {
      if (!raw || typeof raw !== 'object') continue;
      const c = raw as Record<string, unknown>;
      if (typeof c.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.day) || seen.has(c.day)) continue;
      seen.add(c.day);
      log.push({ day: c.day, xp: num(c.xp), gold: num(c.gold) });
    }
  }
  log.sort((a, b) => a.day.localeCompare(b.day));
  return {
    id: v.id,
    title: v.title.trim().slice(0, HABITS.maxTitleLength),
    createdAt: typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? v.createdAt : 0,
    days,
    log,
  };
}
