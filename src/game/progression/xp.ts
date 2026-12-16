import { LEVEL_CAP, XP_CURVE } from '../../core/balance';

/** XP necessário para sair do nível `level` e chegar ao próximo. */
export function xpToNext(level: number): number {
  const k = level - 1;
  return XP_CURVE.base + XP_CURVE.linear * k + XP_CURVE.quadratic * k * k;
}

/** XP acumulado total necessário para ESTAR no nível `level` (nível 1 = 0). */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let n = 1; n < level; n++) total += xpToNext(n);
  return total;
}

export interface LevelProgress {
  level: number;
  /** XP acumulado dentro do nível atual. */
  xpIntoLevel: number;
  /** XP necessário para passar do nível atual. */
  xpForNext: number;
}

/** Converte o XP total acumulado em nível + progresso dentro do nível. */
export function levelFromTotalXp(totalXp: number): LevelProgress {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < LEVEL_CAP && remaining >= xpToNext(level)) {
    remaining -= xpToNext(level);
    level++;
  }
  return { level, xpIntoLevel: remaining, xpForNext: xpToNext(level) };
}
