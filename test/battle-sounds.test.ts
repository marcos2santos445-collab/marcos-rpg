import { describe, expect, it } from 'vitest';
import { createBattle, enemyStep, isPlayerTurn, playerAction, type BattleState, type CombatantSetup } from '../src/game/combat/battle';
import { mageCombatSetup } from '../src/game/characters/mage';
import { battleSounds } from '../src/audio/battleSounds';

function enemy(id: string, stats: Partial<CombatantSetup['stats']> = {}): CombatantSetup {
  return { id, name: id, stats: { maxHp: 30, maxMana: 0, attack: 6, defense: 2, speed: 1, ...stats } };
}

/** Mago bem rápido: age primeiro. */
const fight = (foes: CombatantSetup[]) => {
  const m = mageCombatSetup(1);
  return createBattle({ ...m, stats: { ...m.stats, speed: 99 } }, foes);
};
const ids = (cues: { id: string }[]) => cues.map((c) => c.id);

describe('sons da batalha: qual som toca em cada ação', () => {
  it('ataque do mago: golpe', () => {
    const before = fight([enemy('slime')]);
    expect(isPlayerTurn(before)).toBe(true);
    const after = playerAction(before, { type: 'attack', targetId: 'slime' });
    expect(ids(battleSounds(before, after, 'strike'))).toEqual(['golpe']);
  });

  it('golpe que derruba: golpe e depois a queda do inimigo', () => {
    const before = fight([enemy('slime', { maxHp: 1 })]);
    const after = playerAction(before, { type: 'attack', targetId: 'slime' });
    const cues = battleSounds(before, after, 'strike');
    expect(ids(cues)).toEqual(['golpe', 'inimigoCai']);
    expect(cues[1].delay).toBeGreaterThan(0);
  });

  it('defender: defesa', () => {
    const before = fight([enemy('slime')]);
    const after = playerAction(before, { type: 'defend' });
    expect(ids(battleSounds(before, after, 'guard'))).toEqual(['defesa']);
  });

  it('inimigo acerta o mago: dano; se ele estava defendendo, defesa antes do dano', () => {
    let s = fight([enemy('slime')]);
    s = playerAction(s, { type: 'attack', targetId: 'slime' });
    const open = s;
    const hitOpen = enemyStep(open);
    expect(ids(battleSounds(open, hitOpen))).toEqual(['dano']);

    let d = fight([enemy('slime')]);
    d = playerAction(d, { type: 'defend' });
    const guarded = enemyStep(d);
    const cues = battleSounds(d, guarded);
    expect(ids(cues)).toEqual(['defesa', 'dano']);
    expect(cues[1].delay).toBeGreaterThan(0);
  });

  it('sem estado de antes válido, não toca nada', () => {
    const s = fight([enemy('slime')]);
    const broken: BattleState = { ...s, order: ['ninguém'], turnIndex: 0 };
    expect(battleSounds(broken, s)).toEqual([]);
  });
});
