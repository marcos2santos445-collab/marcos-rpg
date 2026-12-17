/**
 * Salvamento local no navegador, com backup em arquivo.
 *
 * Guardamos só o mínimo: XP total, ouro, batalhas vencidas, Pomodoro e objetivos.
 * Nível e atributos são recalculados a partir do XP, então nunca ficam fora de sincronia.
 */
import { isTechniqueId, type TechniqueId } from '../game/skills/techniques';
import { isShopSpellId, type SpellId } from '../game/skills/spells';
import { isStoryId } from '../game/story/bosque';
import { parseGoal, type Goal } from '../productivity/goals';
import { parseWish, type Wish } from '../productivity/wishes';
import { parseHabit, type Habit } from '../productivity/habits';
import type { PomodoroSession } from '../productivity/pomodoro';

export const SAVE_KEY = 'marcos.save';
/**
 * v1: só XP. v2: + batalhas vencidas. v3: + ouro, Pomodoro e minutos de foco por dia.
 * v4: + objetivos e XP de objetivos por dia. v5: + técnicas compradas na loja.
 * v6: + lista de desejos. v7: + textos da história já lidos.
 * v8: + XP de objetivos de Ano e Vida por semana (teto semanal). v9: + magias compradas.
 * v10: + hábitos e XP de hábitos por dia (17/12/2026). v11: + tarefas planejadas para outro dia.
 * Saves antigos são convertidos ao carregar.
 */
export const SAVE_VERSION = 11;
/** Marca dos arquivos de backup, para não importar qualquer JSON por engano. */
export const BACKUP_APP = 'marcos-rpg';

export interface SaveData {
  version: number;
  totalXp: number;
  gold: number;
  /** Ids das batalhas já vencidas (o mapa só avança). */
  completedBattles: string[];
  activePomodoro: PomodoroSession | null;
  /** Minutos de foco concluídos por dia (AAAA-MM-DD), para o teto diário. */
  focusMinutesByDay: Record<string, number>;
  pomodorosCompleted: number;
  goals: Goal[];
  /** XP de objetivos recebido por dia, para o teto diário. */
  goalXpByDay: Record<string, number>;
  /** XP de objetivos de Ano e Vida recebido por semana (chave: a segunda-feira), para o teto semanal. */
  bigGoalXpByWeek: Record<string, number>;
  /** Técnicas compradas na loja. */
  ownedSkills: TechniqueId[];
  /** Magias compradas na loja (o Pulso Arcano não entra aqui: vem do Rei Slime). */
  ownedSpells: SpellId[];
  /** Lista de desejos (coisas que você quer conquistar). */
  wishes: Wish[];
  /** Ids dos textos da história já lidos (capítulos e diário). */
  seenStory: string[];
  /** Hábitos (todo dia ou dias escolhidos). */
  habits: Habit[];
  /** XP de hábitos recebido por dia, para o teto diário próprio. */
  habitXpByDay: Record<string, number>;
}

/** O pedaço do localStorage que usamos — permite testar sem navegador. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    totalXp: 0,
    gold: 0,
    completedBattles: [],
    activePomodoro: null,
    focusMinutesByDay: {},
    pomodorosCompleted: 0,
    goals: [],
    goalXpByDay: {},
    bigGoalXpByWeek: {},
    ownedSkills: [],
    ownedSpells: [],
    wishes: [],
    seenStory: [],
    habits: [],
    habitXpByDay: {},
  };
}

/** Converte um objeto qualquer num save válido (campos inválidos voltam ao padrão). */
export function normalizeSave(parsed: Record<string, unknown>): SaveData {
  const goals = Array.isArray(parsed.goals) ? parsed.goals.map(parseGoal).filter((g): g is Goal => g !== null) : [];
  return {
    version: SAVE_VERSION,
    totalXp: nonNegativeInt(parsed.totalXp),
    gold: nonNegativeInt(parsed.gold),
    completedBattles: Array.isArray(parsed.completedBattles)
      ? [...new Set(parsed.completedBattles.filter((id): id is string => typeof id === 'string'))]
      : [],
    activePomodoro: parseSession(parsed.activePomodoro),
    focusMinutesByDay: parseDays(parsed.focusMinutesByDay),
    pomodorosCompleted: nonNegativeInt(parsed.pomodorosCompleted),
    goals: [...new Map(goals.map((g) => [g.id, g])).values()],
    goalXpByDay: parseDays(parsed.goalXpByDay),
    bigGoalXpByWeek: parseDays(parsed.bigGoalXpByWeek),
    wishes: Array.isArray(parsed.wishes)
      ? [...new Map(parsed.wishes.map(parseWish).filter((w): w is Wish => w !== null).map((w) => [w.id, w])).values()]
      : [],
    ownedSkills: Array.isArray(parsed.ownedSkills) ? [...new Set(parsed.ownedSkills.filter(isTechniqueId))] : [],
    ownedSpells: Array.isArray(parsed.ownedSpells) ? [...new Set(parsed.ownedSpells.filter(isShopSpellId))] : [],
    seenStory: Array.isArray(parsed.seenStory) ? [...new Set(parsed.seenStory.filter(isStoryId))] : [],
    habits: Array.isArray(parsed.habits)
      ? [...new Map(parsed.habits.map(parseHabit).filter((h): h is Habit => h !== null).map((h) => [h.id, h])).values()]
      : [],
    habitXpByDay: parseDays(parsed.habitXpByDay),
  };
}

export function loadSave(storage: KeyValueStorage): SaveData {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return newSave();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return newSave();
    return normalizeSave(parsed as Record<string, unknown>);
  } catch {
    return newSave();
  }
}

/** Quando o save deste aparelho mudou pela última vez (ms) — a nuvem usa para saber o que enviar. */
export const CHANGED_KEY = 'marcos.save.alterado';

let writeListener: (() => void) | null = null;

/** A nuvem se inscreve aqui para enviar o save um pouco depois de cada mudança. */
export function onSaveWritten(listener: (() => void) | null): void {
  writeListener = listener;
}

export function writeSave(storage: KeyValueStorage, data: SaveData): void {
  storage.setItem(SAVE_KEY, JSON.stringify(data));
  storage.setItem(CHANGED_KEY, String(Date.now()));
  writeListener?.();
}

/**
 * Registra uma vitória e grava. Batalhas não pagam XP nem ouro (15/12/2026):
 * só avançam o mapa. Devolve o save e se foi a primeira vitória nela.
 */
export function recordVictory(storage: KeyValueStorage, battleId: string): { save: SaveData; first: boolean } {
  const save = loadSave(storage);
  if (save.completedBattles.includes(battleId)) return { save, first: false };
  const next: SaveData = { ...save, completedBattles: [...save.completedBattles, battleId] };
  writeSave(storage, next);
  return { save: next, first: true };
}

/** Marca textos da história como lidos e grava. */
export function markStorySeen(storage: KeyValueStorage, ids: readonly string[]): SaveData {
  const save = loadSave(storage);
  const seenStory = [...new Set([...save.seenStory, ...ids.filter(isStoryId)])];
  const next = { ...save, seenStory };
  writeSave(storage, next);
  return next;
}

// ---------------------------------------------------------------- backup

/** Texto do arquivo de backup. */
export function exportBackup(save: SaveData, now: number): string {
  return JSON.stringify({ app: BACKUP_APP, exportedAt: new Date(now).toISOString(), save }, null, 2);
}

export function backupFileName(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `marcos-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/**
 * Lê um arquivo de backup. Devolve null se não for um backup do MARCOS.
 * Aceita também o save "puro" (o conteúdo da chave do navegador).
 */
export function importBackup(text: string): SaveData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  if (obj.app === BACKUP_APP && obj.save && typeof obj.save === 'object' && !Array.isArray(obj.save)) {
    return normalizeSave(obj.save as Record<string, unknown>);
  }
  if (typeof obj.version === 'number' && 'totalXp' in obj) return normalizeSave(obj);
  return null;
}

// ---------------------------------------------------------------- validação

function nonNegativeInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseSession(value: unknown): PomodoroSession | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.optionId !== 'string') return null;
  if (!isFiniteNumber(v.durationMs) || v.durationMs <= 0) return null;
  if (!isFiniteNumber(v.elapsedBeforeMs) || v.elapsedBeforeMs < 0) return null;
  if (v.runningSince !== null && !isFiniteNumber(v.runningSince)) return null;
  return {
    optionId: v.optionId,
    durationMs: v.durationMs,
    elapsedBeforeMs: v.elapsedBeforeMs,
    runningSince: v.runningSince as number | null,
  };
}

function parseDays(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [day, minutes] of Object.entries(value as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isFiniteNumber(minutes) && minutes >= 0) {
      result[day] = minutes;
    }
  }
  return result;
}
