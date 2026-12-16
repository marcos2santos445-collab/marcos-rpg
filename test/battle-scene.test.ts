import { describe, expect, it } from 'vitest';
import { BATTLES, buildEnemySetups } from '../src/game/combat/battles';
import { ENEMIES } from '../src/game/enemies/catalog';
import { FOE_X, MAGE_X, foeArtName } from '../src/screens/battleScene';
import { FOREST3_SIZE, FIGHT_LANE } from '../src/art/v3/forest';

describe('Cena da batalha v3 (Etapa 6)', () => {
  it('cada inimigo do catálogo tem o seu desenho v3', () => {
    const expected: Record<string, string> = { slime: 'slime', rato: 'rat', cogumelo: 'mushroom', planta: 'plant', graveto: 'twig', rei: 'king', raiz: 'root', porao: 'cellarRat', fungo: 'lantern', sentinela: 'sentinel', guarda: 'sentinel', coroa: 'crownLord' };
    for (const id of Object.keys(ENEMIES)) {
      expect(expected[id], `falta decidir o desenho de "${id}"`).toBeDefined();
      expect(foeArtName(`${id}-1`)).toBe(expected[id]);
    }
    expect(foeArtName('cogumelo-1')).toBe('mushroom');
    expect(foeArtName('planta-2')).toBe('plant');
    expect(foeArtName('graveto-1')).toBe('twig');
  });

  it('toda batalha cabe na cena: há lugar para cada inimigo, na faixa de luta e longe do mago', () => {
    for (const battle of BATTLES) {
      const setups = buildEnemySetups(battle);
      const xs = FOE_X[setups.length];
      expect(xs, `sem posições para ${setups.length} inimigos`).toBeDefined();
      expect(xs).toHaveLength(setups.length);
      for (const x of xs) {
        expect(x).toBeGreaterThan(MAGE_X + 60);
        expect(x).toBeGreaterThanOrEqual(FIGHT_LANE.x0);
        expect(x + 20).toBeLessThan(FOREST3_SIZE.width);
      }
      // Separados o bastante para a barrinha de um não cobrir a do outro
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(24);
    }
    expect(MAGE_X).toBeGreaterThanOrEqual(FIGHT_LANE.x0);
  });
});
