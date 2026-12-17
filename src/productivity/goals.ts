/**
 * Objetivos em cinco horizontes (Dia, Semana, Mês, Ano, Vida) — só lógica, sem tela.
 *
 * - Os objetivos do Dia são as tarefas.
 * - Recompensa pela dificuldade (GOALS.rewards).
 * - Contadores (ex.: "Assistir 1.000 filmes") pagam nos marcos de 10/25/50/75/100%.
 * - Teto diário de XP para Dia, Semana e Mês; teto semanal para Ano e Vida (15/12/2026).
 * - Contadores com meta abaixo de 10 pagam só nos 100%.
 * - Tarefas (Dia) podem ser planejadas para um dia futuro e só são marcadas nele; os dias
 *   passados mostram o que foi concluído (17/12/2026).
 * Todas as funções devolvem um save novo (não alteram o recebido).
 */
import { GOALS } from '../core/balance';
import type { SaveData } from '../storage/save';
import { dayKey } from './pomodoro';

export type Horizon = 'dia' | 'semana' | 'mes' | 'ano' | 'vida';
export type Difficulty = keyof typeof GOALS.rewards;

export const HORIZONS: readonly { id: Horizon; label: string }[] = [
  { id: 'dia', label: 'Hoje' },
  { id: 'semana', label: 'Semana' },
  { id: 'mes', label: 'Mês' },
  { id: 'ano', label: 'Ano' },
  { id: 'vida', label: 'Vida' },
];

export const DIFFICULTIES: readonly { id: Difficulty; label: string }[] = [
  { id: 'simples', label: 'Simples' },
  { id: 'media', label: 'Média' },
  { id: 'dificil', label: 'Difícil' },
  { id: 'epico', label: 'Épico' },
];

/** Um item registrado num contador (ex.: um filme). */
export interface GoalEntry {
  id: string;
  name: string;
  /** Dia em que foi visto/feito (AAAA-MM-DD). */
  date: string;
  /** Nota de 1 a 5, ou null. */
  rating: number | null;
  comment: string;
  createdAt: number;
}

export interface Goal {
  id: string;
  horizon: Horizon;
  title: string;
  difficulty: Difficulty;
  createdAt: number;
  /** Meta numérica de um contador (ex.: 1000). null = objetivo de marcar. */
  target: number | null;
  count: number;
  /** Marcos de contador já pagos (percentuais). */
  milestonesPaid: number[];
  /** Itens com nome (só contadores). count − entries.length = itens sem nome. */
  entries: GoalEntry[];
  doneAt: number | null;
  /** O que foi pago ao marcar como concluído (para poder desfazer). */
  paid: { xp: number; gold: number; day: string } | null;
  /** Só tarefas (Dia): dia para o qual foi planejada (AAAA-MM-DD). null = o dia em que foi criada. */
  plannedFor: string | null;
}

export interface GoalReward {
  xp: number;
  gold: number;
  /** true se o teto diário cortou parte ou toda a recompensa. */
  capped: boolean;
  /** Marco do contador que gerou a recompensa (só para contadores). */
  milestone?: number;
}

export function isHorizon(v: unknown): v is Horizon {
  return HORIZONS.some((h) => h.id === v);
}

export function isDifficulty(v: unknown): v is Difficulty {
  return DIFFICULTIES.some((d) => d.id === v);
}

export function baseReward(difficulty: Difficulty): { xp: number; gold: number } {
  return GOALS.rewards[difficulty];
}

/** Cria um objetivo novo (lança erro se o título ou a meta forem inválidos). */
export function newGoal(input: {
  id: string;
  horizon: Horizon;
  title: string;
  difficulty: Difficulty;
  target?: number | null;
  /** Só para tarefas (Dia): planejar para outro dia (AAAA-MM-DD, de hoje em diante). */
  plannedFor?: string | null;
  now: number;
}): Goal {
  const title = input.title.trim().replace(/\s+/g, ' ');
  if (!title) throw new Error('Escreva o objetivo.');
  if (title.length > GOALS.maxTitleLength) throw new Error(`Use até ${GOALS.maxTitleLength} letras.`);
  const target = input.target ?? null;
  if (target !== null && (!Number.isInteger(target) || target < 2 || target > GOALS.maxCounterTarget)) {
    throw new Error('A meta do contador deve ser um número inteiro de 2 para cima.');
  }
  let plannedFor = input.horizon === 'dia' ? (input.plannedFor ?? null) : null;
  if (plannedFor !== null) {
    if (!isValidDay(plannedFor)) throw new Error('Dia inválido.');
    if (plannedFor < dayKey(input.now)) throw new Error('Não dá para planejar um dia que já passou.');
    if (plannedFor === dayKey(input.now)) plannedFor = null;
  }
  return {
    id: input.id,
    horizon: input.horizon,
    title,
    difficulty: input.difficulty,
    createdAt: input.now,
    target,
    count: 0,
    milestonesPaid: [],
    entries: [],
    doneAt: null,
    paid: null,
    plannedFor,
  };
}

// ------------------------------------------------------------ dias (planejar e histórico)

/** Meio-dia do dia que fica `offset` dias depois (ou antes) de `now`. */
export function shiftDay(now: number, offset: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12).getTime();
}

/** Dia da tarefa: o planejado ou, sem plano, o dia em que foi criada. */
export function goalDay(goal: Goal): string {
  return goal.plannedFor ?? dayKey(goal.createdAt);
}

/** Tarefa planejada para um dia que ainda não chegou (não dá para marcar). */
export function isPlannedAhead(goal: Goal, now: number): boolean {
  return goal.doneAt === null && goal.plannedFor !== null && goal.plannedFor > dayKey(now);
}

/** Tarefas planejadas para um dia futuro. */
export function plannedFor(goals: readonly Goal[], day: string): Goal[] {
  return goals
    .filter((g) => g.horizon === 'dia' && g.doneAt === null && g.plannedFor === day)
    .sort((a, b) => a.createdAt - b.createdAt);
}

/** Histórico: tarefas concluídas num dia (na ordem em que foram concluídas). */
export function doneOnDay(goals: readonly Goal[], day: string): Goal[] {
  return goals
    .filter((g) => g.horizon === 'dia' && g.doneAt !== null && dayKey(g.doneAt) === day)
    .sort((a, b) => (a.doneAt ?? 0) - (b.doneAt ?? 0));
}

/** Pendente que veio de um dia anterior: devolve esse dia; senão, null. */
export function pendingSince(goal: Goal, now: number): string | null {
  if (goal.horizon !== 'dia' || goal.doneAt !== null) return null;
  const day = goalDay(goal);
  return day < dayKey(now) ? day : null;
}

/** "Trazer para hoje": a tarefa planejada passa a ser de hoje (dá para marcar já). */
export function moveToToday(save: SaveData, id: string, now: number): SaveData {
  const goal = findGoal(save, id);
  if (!isPlannedAhead(goal, now)) return save;
  return replaceGoal(save, { ...goal, plannedFor: dayKey(now) });
}

// ------------------------------------------------------------ períodos

/** Período a que um momento pertence, conforme o horizonte. */
export function periodKey(horizon: Horizon, timestamp: number): string {
  const d = new Date(timestamp);
  switch (horizon) {
    case 'dia':
      return dayKey(timestamp);
    case 'semana': {
      // Semana de segunda a domingo: a chave é a data da segunda-feira.
      const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
      return dayKey(monday.getTime());
    }
    case 'mes':
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    case 'ano':
      return String(d.getFullYear());
    case 'vida':
      return 'vida';
  }
}

/**
 * Pendentes sempre aparecem (passam para o período seguinte).
 * Concluídos só aparecem no período em que foram concluídos.
 */
export function isVisible(goal: Goal, now: number): boolean {
  if (isPlannedAhead(goal, now)) return false;
  if (goal.doneAt === null) return true;
  return periodKey(goal.horizon, goal.doneAt) === periodKey(goal.horizon, now);
}

/** Objetivos visíveis de um horizonte: pendentes primeiro, depois concluídos. */
export function visibleGoals(goals: readonly Goal[], horizon: Horizon, now: number): Goal[] {
  return goals
    .filter((g) => g.horizon === horizon && isVisible(g, now))
    .sort((a, b) => Number(a.doneAt !== null) - Number(b.doneAt !== null) || a.createdAt - b.createdAt);
}

export function goalXpToday(save: SaveData, now: number): number {
  return save.goalXpByDay[dayKey(now)] ?? 0;
}

/** XP de objetivos de Ano e Vida já recebido nesta semana. */
export function bigGoalXpThisWeek(save: SaveData, now: number): number {
  return save.bigGoalXpByWeek[periodKey('semana', now)] ?? 0;
}

/**
 * Teto semanal de conquistas grandes (Ano, Vida e Desejos): corta a recompensa
 * ao espaço que sobra na semana e devolve o registro atualizado.
 */
export function takeWeeklyRoom(
  save: SaveData,
  base: { xp: number; gold: number },
  now: number,
): { reward: { xp: number; gold: number; capped: boolean }; bigGoalXpByWeek: Record<string, number> } {
  const week = periodKey('semana', now);
  const used = save.bigGoalXpByWeek[week] ?? 0;
  const xp = Math.min(base.xp, Math.max(0, GOALS.weeklyXpCap - used));
  const gold = base.xp > 0 ? Math.round((base.gold * xp) / base.xp) : 0;
  return {
    reward: { xp, gold, capped: xp < base.xp },
    bigGoalXpByWeek: { ...save.bigGoalXpByWeek, [week]: used + xp },
  };
}

/** Desfaz: devolve ao teto da semana em que a conquista foi paga. */
export function giveBackWeeklyRoom(save: SaveData, xp: number, paidAt: number): Record<string, number> {
  const week = periodKey('semana', paidAt);
  const result = { ...save.bigGoalXpByWeek };
  if (result[week] !== undefined) result[week] = Math.max(0, result[week] - xp);
  return result;
}

// ------------------------------------------------------------ recompensas

/** Aplica o teto (diário ou semanal, conforme o horizonte) e soma a recompensa ao save. */
function grant(
  save: SaveData,
  horizon: Horizon,
  base: { xp: number; gold: number },
  now: number,
): { save: SaveData; reward: GoalReward; day: string } {
  const day = dayKey(now);
  let xp = base.xp;
  let gold = base.gold;
  let capped = false;
  const goalXpByDay = { ...save.goalXpByDay };
  let bigGoalXpByWeek = save.bigGoalXpByWeek;

  if (GOALS.cappedHorizons.includes(horizon)) {
    xp = Math.min(base.xp, Math.max(0, GOALS.dailyXpCap - (goalXpByDay[day] ?? 0)));
    gold = base.xp > 0 ? Math.round((base.gold * xp) / base.xp) : 0;
    capped = xp < base.xp;
    goalXpByDay[day] = (goalXpByDay[day] ?? 0) + xp;
  } else if (GOALS.weeklyCappedHorizons.includes(horizon)) {
    const weekly = takeWeeklyRoom(save, base, now);
    ({ xp, gold, capped } = weekly.reward);
    bigGoalXpByWeek = weekly.bigGoalXpByWeek;
  }

  return {
    day,
    reward: { xp, gold, capped },
    save: { ...save, totalXp: save.totalXp + xp, gold: save.gold + gold, goalXpByDay, bigGoalXpByWeek },
  };
}

function replaceGoal(save: SaveData, goal: Goal): SaveData {
  return { ...save, goals: save.goals.map((g) => (g.id === goal.id ? goal : g)) };
}

function findGoal(save: SaveData, id: string): Goal {
  const goal = save.goals.find((g) => g.id === id);
  if (!goal) throw new Error(`Objetivo não encontrado: ${id}`);
  return goal;
}

export function addGoal(save: SaveData, goal: Goal): SaveData {
  return { ...save, goals: [...save.goals, goal] };
}

/** Apaga o objetivo. A recompensa já recebida fica (não é retirada). */
export function deleteGoal(save: SaveData, id: string): SaveData {
  return { ...save, goals: save.goals.filter((g) => g.id !== id) };
}

/** Marca um objetivo (não contador) como concluído e paga a recompensa. */
export function completeGoal(save: SaveData, id: string, now: number): { save: SaveData; reward: GoalReward } {
  const goal = findGoal(save, id);
  if (goal.target !== null) throw new Error('Contadores avançam com +1, não são marcados.');
  if (goal.doneAt !== null) return { save, reward: { xp: 0, gold: 0, capped: false } };
  if (isPlannedAhead(goal, now)) throw new Error('Esta tarefa é para outro dia.');
  const result = grant(save, goal.horizon, baseReward(goal.difficulty), now);
  const updated: Goal = {
    ...goal,
    doneAt: now,
    paid: { xp: result.reward.xp, gold: result.reward.gold, day: result.day },
  };
  return { save: replaceGoal(result.save, updated), reward: result.reward };
}

/** Desfaz uma conclusão marcada por engano: devolve o XP e o ouro recebidos. */
export function uncompleteGoal(save: SaveData, id: string): SaveData {
  const goal = findGoal(save, id);
  if (goal.target !== null || goal.doneAt === null) return save;
  const paid = goal.paid ?? { xp: 0, gold: 0, day: '' };
  // Devolve o espaço no teto de onde a recompensa saiu (dia ou semana).
  const goalXpByDay = { ...save.goalXpByDay };
  if (paid.day && GOALS.cappedHorizons.includes(goal.horizon) && goalXpByDay[paid.day] !== undefined) {
    goalXpByDay[paid.day] = Math.max(0, goalXpByDay[paid.day] - paid.xp);
  }
  const bigGoalXpByWeek = GOALS.weeklyCappedHorizons.includes(goal.horizon)
    ? giveBackWeeklyRoom(save, paid.xp, goal.doneAt)
    : save.bigGoalXpByWeek;
  const reverted: SaveData = {
    ...save,
    totalXp: Math.max(0, save.totalXp - paid.xp),
    gold: Math.max(0, save.gold - paid.gold),
    goalXpByDay,
    bigGoalXpByWeek,
  };
  return replaceGoal(reverted, { ...goal, doneAt: null, paid: null });
}

/**
 * Muda um contador (+1, −1…). Cada marco é pago uma vez só, mesmo que o
 * contador desça e suba de novo.
 */
export function changeCount(
  save: SaveData,
  id: string,
  delta: number,
  now: number,
): { save: SaveData; rewards: GoalReward[] } {
  const goal = findGoal(save, id);
  if (goal.target === null) throw new Error('Este objetivo não é um contador.');
  if (isPlannedAhead(goal, now)) throw new Error('Esta tarefa é para outro dia.');
  // Nunca abaixo do número de itens com nome: para tirar um deles, apague-o da lista.
  const count = Math.max(goal.entries.length, Math.min(goal.target, goal.count + Math.trunc(delta)));
  const base = baseReward(goal.difficulty);
  const rewards: GoalReward[] = [];
  const milestonesPaid = [...goal.milestonesPaid];
  let next = save;

  // Metas pequenas (abaixo de 10) pagam só nos 100%, como um objetivo comum.
  const milestones = goal.target >= GOALS.counterMilestonesMinTarget ? GOALS.counterMilestones : [100];
  for (const m of milestones) {
    if (milestonesPaid.includes(m) || count * 100 < m * goal.target) continue;
    const share = m === 100 ? 1 : GOALS.counterMilestoneShare;
    const result = grant(next, goal.horizon, { xp: Math.round(base.xp * share), gold: Math.round(base.gold * share) }, now);
    next = result.save;
    rewards.push({ ...result.reward, milestone: m });
    milestonesPaid.push(m);
  }

  const doneAt = count >= goal.target ? (goal.doneAt ?? now) : null;
  return { save: replaceGoal(next, { ...goal, count, milestonesPaid, doneAt }), rewards };
}

// ------------------------------------------------------------ itens com nome

/** Itens sem nome (somados com "+…" ou "+1" sem nome). */
export function unnamedCount(goal: Goal): number {
  return Math.max(0, goal.count - goal.entries.length);
}

/** Compara nomes sem diferenciar maiúsculas, acentos e espaços extras. */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Item já registrado com o mesmo nome (para avisar de repetido). */
export function findDuplicate(goal: Goal, name: string, ignoreId?: string): GoalEntry | undefined {
  const key = normalizeName(name);
  if (!key) return undefined;
  return goal.entries.find((e) => e.id !== ignoreId && normalizeName(e.name) === key);
}

export interface EntryInput {
  name: string;
  date: string;
  rating?: number | null;
  comment?: string;
}

/** Valida e limpa os campos de um item (lança erro com mensagem para o jogador). */
export function cleanEntry(input: EntryInput): Omit<GoalEntry, 'id' | 'createdAt'> {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name) throw new Error('Escreva o nome.');
  if (name.length > GOALS.maxEntryNameLength) throw new Error(`Use até ${GOALS.maxEntryNameLength} letras no nome.`);
  if (!isValidDay(input.date)) throw new Error('Data inválida.');
  const rating = input.rating ?? null;
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) throw new Error('Nota de 1 a 5.');
  const comment = (input.comment ?? '').trim();
  if (comment.length > GOALS.maxEntryCommentLength) {
    throw new Error(`Use até ${GOALS.maxEntryCommentLength} letras no comentário.`);
  }
  return { name, date: input.date, rating, comment };
}

/** Registra +1 com nome (conta no contador e paga os marcos, como o +1). */
export function addEntry(
  save: SaveData,
  goalId: string,
  input: EntryInput & { id: string },
  now: number,
): { save: SaveData; rewards: GoalReward[] } {
  const goal = findGoal(save, goalId);
  if (goal.target === null) throw new Error('Este objetivo não é um contador.');
  if (goal.count >= goal.target) throw new Error('Esta meta já está completa.');
  const entry: GoalEntry = { ...cleanEntry(input), id: input.id, createdAt: now };
  const withEntry = replaceGoal(save, { ...goal, entries: [...goal.entries, entry] });
  return changeCount(withEntry, goalId, 1, now);
}

/** Edita um item (não mexe no contador nem nas recompensas). */
export function updateEntry(save: SaveData, goalId: string, entryId: string, input: EntryInput): SaveData {
  const goal = findGoal(save, goalId);
  const fields = cleanEntry(input);
  if (!goal.entries.some((e) => e.id === entryId)) throw new Error('Item não encontrado.');
  return replaceGoal(save, {
    ...goal,
    entries: goal.entries.map((e) => (e.id === entryId ? { ...e, ...fields } : e)),
  });
}

/** Apaga um item e tira 1 do contador. Marcos já pagos não são pagos de novo. */
export function removeEntry(save: SaveData, goalId: string, entryId: string, now: number): SaveData {
  const goal = findGoal(save, goalId);
  if (!goal.entries.some((e) => e.id === entryId)) return save;
  const without = replaceGoal(save, { ...goal, entries: goal.entries.filter((e) => e.id !== entryId) });
  return changeCount(without, goalId, -1, now).save;
}

/** Itens mais recentes primeiro (pela data; empate, pelo registro). */
export function sortedEntries(goal: Goal): GoalEntry[] {
  return [...goal.entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

function isValidDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function parseEntry(value: unknown): GoalEntry | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || typeof v.name !== 'string' || typeof v.date !== 'string') return null;
  try {
    const rating = typeof v.rating === 'number' ? v.rating : null;
    const fields = cleanEntry({
      name: v.name.slice(0, GOALS.maxEntryNameLength),
      date: v.date,
      rating,
      comment: typeof v.comment === 'string' ? v.comment.slice(0, GOALS.maxEntryCommentLength) : '',
    });
    const createdAt = typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? v.createdAt : 0;
    return { ...fields, id: v.id, createdAt };
  } catch {
    return null;
  }
}

/** Resumo para o início: objetivos de hoje concluídos / total visível. */
export function todaySummary(save: SaveData, now: number): { done: number; total: number } {
  const list = visibleGoals(save.goals, 'dia', now);
  return { done: list.filter((g) => g.doneAt !== null).length, total: list.length };
}

/** Lê um objetivo vindo do save (ou de um backup) com segurança. */
export function parseGoal(value: unknown): Goal | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || !v.id) return null;
  if (!isHorizon(v.horizon) || !isDifficulty(v.difficulty)) return null;
  if (typeof v.title !== 'string' || !v.title.trim()) return null;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const target = v.target === null || v.target === undefined ? null : num(v.target);
  if (target !== null && (!Number.isInteger(target) || target < 2)) return null;
  const count = Math.max(0, Math.floor(num(v.count) ?? 0));
  const entries =
    target !== null && Array.isArray(v.entries)
      ? [...new Map(v.entries.map(parseEntry).filter((e): e is GoalEntry => e !== null).map((e) => [e.id, e])).values()].slice(0, target)
      : [];
  const paidRaw = v.paid as Record<string, unknown> | null | undefined;
  const paid =
    paidRaw && typeof paidRaw === 'object' && typeof paidRaw.day === 'string'
      ? { xp: Math.max(0, num(paidRaw.xp) ?? 0), gold: Math.max(0, num(paidRaw.gold) ?? 0), day: paidRaw.day }
      : null;
  return {
    id: v.id,
    horizon: v.horizon,
    title: v.title.slice(0, GOALS.maxTitleLength),
    difficulty: v.difficulty,
    createdAt: num(v.createdAt) ?? 0,
    target,
    count: target === null ? 0 : Math.max(entries.length, Math.min(count, target)),
    milestonesPaid: Array.isArray(v.milestonesPaid)
      ? [...new Set(v.milestonesPaid.filter((m): m is number => GOALS.counterMilestones.includes(m as number)))]
      : [],
    entries,
    doneAt: num(v.doneAt),
    paid,
    plannedFor: v.horizon === 'dia' && typeof v.plannedFor === 'string' && isValidDay(v.plannedFor) ? v.plannedFor : null,
  };
}
