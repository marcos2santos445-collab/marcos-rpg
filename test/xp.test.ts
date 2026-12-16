import { describe, expect, it } from 'vitest';
import { levelFromTotalXp, totalXpForLevel, xpToNext } from '../src/game/progression/xp';

// Curva decidida em 14/12/2026 (ritmo mais lento): 200 + 50(n-1) + 10(n-1)².
describe('xpToNext — fórmula da seção 6', () => {
  it('nível 1 → 2 custa 200 XP', () => {
    expect(xpToNext(1)).toBe(200);
  });

  it('segue 200 + 50(n-1) + 10(n-1)²', () => {
    expect(xpToNext(2)).toBe(260);
    expect(xpToNext(3)).toBe(340);
    expect(xpToNext(10)).toBe(200 + 50 * 9 + 10 * 81);
  });
});

describe('totalXpForLevel — tabela de XP acumulado do documento mestre', () => {
  it.each([
    [1, 0],
    [5, 1240],
    [10, 5640],
    [20, 33440],
    [30, 103240],
    [50, 448840],
  ])('nível %i exige %i XP acumulado', (level, xp) => {
    expect(totalXpForLevel(level)).toBe(xp);
  });
});

describe('levelFromTotalXp', () => {
  it('0 XP = nível 1 sem progresso', () => {
    expect(levelFromTotalXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNext: 200 });
  });

  it('199 XP ainda é nível 1', () => {
    expect(levelFromTotalXp(199).level).toBe(1);
  });

  it('exatamente 200 XP sobe para o nível 2', () => {
    expect(levelFromTotalXp(200)).toEqual({ level: 2, xpIntoLevel: 0, xpForNext: 260 });
  });

  it('1240 XP = nível 5 (bate com a tabela)', () => {
    expect(levelFromTotalXp(1240).level).toBe(5);
    expect(levelFromTotalXp(1239).level).toBe(4);
  });

  it('guarda a sobra de XP dentro do nível', () => {
    expect(levelFromTotalXp(250)).toEqual({ level: 2, xpIntoLevel: 50, xpForNext: 260 });
  });

  it('ignora XP negativo ou quebrado', () => {
    expect(levelFromTotalXp(-50).level).toBe(1);
    expect(levelFromTotalXp(200.9)).toEqual({ level: 2, xpIntoLevel: 0, xpForNext: 260 });
  });

  it('ritmo: uso normal (~700 XP/dia) chega ao nível 5 em cerca de 2 dias', () => {
    expect(levelFromTotalXp(700).level).toBeLessThan(5);
    expect(levelFromTotalXp(1400).level).toBeGreaterThanOrEqual(5);
  });
});
