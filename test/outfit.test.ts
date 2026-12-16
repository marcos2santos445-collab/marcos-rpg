import { describe, expect, it } from 'vitest';
import { OUTFIT_FINDS } from '../src/core/balance';
import { attributesAtLevel, mageAttributes, mageCombatSetup, mageOutfit, outfitFoundIn, OUTFIT_TEXT } from '../src/game/characters/mage';
import { createBattle, enemyStep, isPlayerTurn, playerAction, type BattleState } from '../src/game/combat/battle';
import { buildEnemySetups, findBattle } from '../src/game/combat/battles';

describe('a primeira roupa: os Trapos do Rei Slime (15/12/2026)', () => {
  it('antes do Rei, a túnica franjada; depois de vencê-lo, os Trapos, para sempre', () => {
    expect(mageOutfit([])).toBe('franjas');
    expect(mageOutfit(['bosque-01', 'bosque-11'])).toBe('franjas');
    expect(mageOutfit(['bosque-12'])).toBe('trapos');
    expect(mageOutfit(['bosque-12', 'vila-12'])).toBe('trapos');
  });

  it('só o Rei dá roupa, e ela tem texto', () => {
    expect(OUTFIT_FINDS.map((o) => o.afterBattle)).toEqual(['bosque-12']);
    expect(outfitFoundIn('bosque-12')?.outfit).toBe('trapos');
    expect(outfitFoundIn('bosque-11')).toBeUndefined();
    expect(outfitFoundIn('vila-12')).toBeUndefined();
    expect(OUTFIT_TEXT.trapos.name).toBe('Trapos');
  });

  it('+1 de defesa física e nada mais, em qualquer nível', () => {
    for (const level of [5, 9, 20]) {
      const plain = attributesAtLevel(level);
      const dressed = mageAttributes(level, ['bosque-12']);
      expect(dressed.defesaFisica).toBe(plain.defesaFisica + 1);
      expect({ ...dressed, defesaFisica: plain.defesaFisica }).toEqual(plain);
      expect(mageCombatSetup(level, ['bosque-12']).stats.defense).toBe(plain.defesaFisica + 1);
      expect(mageCombatSetup(level).stats.defense).toBe(plain.defesaFisica);
    }
  });

  it('o chefe da vila continua pedindo o nível 9: com os Trapos, o nível 8 ainda perde', () => {
    const play = (level: number) => {
      const mage = mageCombatSetup(level, ['bosque-12']);
      mage.skills = ['pulso-arcano'];
      let s: BattleState = createBattle(mage, buildEnemySetups(findBattle('vila-12')!));
      for (let g = 0; g < 800 && s.outcome === 'ongoing'; g++) {
        if (!isPlayerTurn(s)) {
          s = enemyStep(s);
          continue;
        }
        const me = s.combatants.find((c) => c.side === 'player')!;
        const boss = s.combatants.find((c) => c.id === 'coroa-1')!;
        const guards = s.combatants.some((c) => c.id.startsWith('guarda') && c.hp > 0);
        if (boss.charging) s = playerAction(s, { type: 'defend' });
        else if ((guards || !boss.shifted) && me.mana >= 10) s = playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
        else s = playerAction(s, { type: 'attack', targetId: 'coroa-1' });
      }
      return s;
    };
    expect(play(8).outcome).toBe('defeat');
    expect(play(9).outcome).toBe('victory');
  });
});
