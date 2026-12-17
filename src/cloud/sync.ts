/**
 * Regras da nuvem (17/12/2026) — sem rede aqui, só decisões, para poder testar.
 *
 * Cada aparelho guarda quando sincronizou pela última vez e qual versão da nuvem viu
 * (o "updated_at" do servidor). Comparando isso com a nuvem agora e com a última
 * mudança local, dá para saber quem está mais novo:
 * - só este aparelho mudou → enviar;
 * - só a nuvem mudou (outro aparelho enviou) → baixar;
 * - os dois mudaram → perguntar à pessoa qual save usar (nunca sobrescrever calado);
 * - nada mudou → nada.
 */
import { levelFromTotalXp } from '../game/progression/xp';
import { CHANGED_KEY, type KeyValueStorage, type SaveData } from '../storage/save';

export const SYNC_META_KEY = 'marcos.nuvem';

export interface SyncMeta {
  /** "updated_at" da nuvem na última sincronização deste aparelho. */
  remoteAt: string;
  /** Quando este aparelho sincronizou (ms, relógio local). */
  syncedAt: number;
}

export type SyncAction = 'upload' | 'download' | 'conflict' | 'nothing';

export interface SyncInput {
  /** Última mudança do save neste aparelho (ms), ou null se nunca mudou. */
  localChangedAt: number | null;
  meta: SyncMeta | null;
  /** O que está na nuvem agora (null = ainda não há save lá). */
  remote: { updatedAt: string } | null;
  /** O save deste aparelho tem algum progresso? (um save novo, vazio, não briga com a nuvem) */
  localHasProgress: boolean;
  /** Os dois saves são iguais? (então não há o que perguntar) */
  same: boolean;
}

export function decideSync(input: SyncInput): SyncAction {
  const { localChangedAt, meta, remote } = input;
  if (remote === null) return input.localHasProgress || localChangedAt !== null ? 'upload' : 'nothing';
  if (input.same) return 'nothing';
  // Primeira vez deste aparelho com essa conta.
  if (meta === null) return input.localHasProgress ? 'conflict' : 'download';
  const localChanged = localChangedAt !== null && localChangedAt > meta.syncedAt;
  if (remote.updatedAt === meta.remoteAt) return localChanged ? 'upload' : 'nothing';
  return localChanged ? 'conflict' : 'download';
}

/** Tem progresso de verdade? (XP, ouro, batalhas, Pomodoros, objetivos, hábitos ou desejos) */
export function hasProgress(save: SaveData): boolean {
  return (
    save.totalXp > 0 ||
    save.gold > 0 ||
    save.completedBattles.length > 0 ||
    save.pomodorosCompleted > 0 ||
    save.goals.length > 0 ||
    save.habits.length > 0 ||
    save.wishes.length > 0
  );
}

/** Mesmo conteúdo? (a ordem das chaves do JSON não importa) */
export function sameSave(a: SaveData, b: SaveData): boolean {
  return stableJson(a) === stableJson(b);
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableJson(obj[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** Resumo para a pergunta "qual save usar?". */
export function saveSummary(save: SaveData): string {
  const level = levelFromTotalXp(save.totalXp).level;
  const tasks = save.goals.length + save.habits.length;
  return `Nível ${level} · ${save.totalXp} XP · ${save.gold} ouro · ${tasks} objetivos e hábitos · ${save.wishes.length} desejos`;
}

export function readMeta(storage: KeyValueStorage): SyncMeta | null {
  try {
    const v: unknown = JSON.parse(storage.getItem(SYNC_META_KEY) ?? 'null');
    if (!v || typeof v !== 'object') return null;
    const m = v as Record<string, unknown>;
    return typeof m.remoteAt === 'string' && typeof m.syncedAt === 'number'
      ? { remoteAt: m.remoteAt, syncedAt: m.syncedAt }
      : null;
  } catch {
    return null;
  }
}

export function writeMeta(storage: KeyValueStorage, meta: SyncMeta | null): void {
  storage.setItem(SYNC_META_KEY, JSON.stringify(meta));
}

export function localChangedAt(storage: KeyValueStorage): number | null {
  const n = Number(storage.getItem(CHANGED_KEY));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** E-mail com cara de e-mail (o servidor confere de verdade). */
export function looksLikeEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
}

/** Senha do jogo: 8 ou mais caracteres. Devolve o problema, ou null se estiver boa. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'A senha precisa de 8 caracteres ou mais.';
  if (password.length > 72) return 'Senha longa demais (até 72 caracteres).';
  return null;
}
