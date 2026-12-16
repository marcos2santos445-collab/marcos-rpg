import { describe, expect, it } from 'vitest';
import { AWAKENING, SPELLS } from '../src/core/balance';
import {
  aliveEnemies,
  createBattle,
  enemyStep,
  isPlayerTurn,
  nextEnemyMove,
  playerAction,
  type BattleState,
  type CombatantSetup,
} from '../src/game/combat/battle';
import { BATTLES, battleOptions, buildEnemySetups, isUnlocked, knownSpells } from '../src/game/combat/battles';
import { computeDamage } from '../src/game/combat/damage';
import { mageCombatSetup } from '../src/game/characters/mage';
import { attributesAtLevel } from '../src/game/characters/mage';
import { ENEMIES } from '../src/game/enemies/catalog';
import { getSpell } from '../src/game/skills/spells';

const KING = BATTLES.find((b) => b.id === 'bosque-12')!;
const kingBattle = (level: number, skills: CombatantSetup['skills'] = []) =>
  createBattle({ ...mageCombatSetup(level), skills }, buildEnemySetups(KING), battleOptions(KING));
const mage = (s: BattleState) => s.combatants.find((c) => c.side === 'player')!;
const king = (s: BattleState) => s.combatants.find((c) => c.id === 'rei-1')!;
const minions = (s: BattleState) => s.combatants.filter((c) => c.leaderId === 'rei-1');

/** Joga a luta: ataca o Rei (ou os slimes primeiro) e lança o Pulso Arcano sempre que puder. */
function autoplayKing(level: number, slimesFirst: boolean) {
  let s = kingBattle(level);
  let awakenRound = 0;
  let actions = 0;
  for (let guard = 0; guard < 500 && s.outcome === 'ongoing'; guard++) {
    if (isPlayerTurn(s)) {
      actions++;
      const p = mage(s);
      const slime = aliveEnemies(s).find((c) => c.leaderId);
      if (p.skills.includes('pulso-arcano') && p.mana >= SPELLS['pulso-arcano'].manaCost) {
        s = playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
      } else {
        s = playerAction(s, { type: 'attack', targetId: slimesFirst && slime ? slime.id : 'rei-1' });
      }
    } else s = enemyStep(s);
    if (s.lastAwakening) awakenRound = s.round;
  }
  return { s, awakenRound, actions, summoned: king(s).summoned };
}

describe('Rei Slime (batalha 12)', () => {
  it('está no catálogo e na campanha, pede nível 5 e ensina o Pulso Arcano', () => {
    expect(ENEMIES.rei.stats).toEqual({ maxHp: 220, maxMana: 0, attack: 16, defense: 4, speed: 6 });
    expect(KING).toMatchObject({ number: 12, enemies: ['rei'], minLevel: 5, teaches: 'pulso-arcano' });
    expect(isUnlocked(KING, 4)).toBe(false);
    expect(isUnlocked(KING, 5)).toBe(true);
    expect(isUnlocked(BATTLES[0], 1)).toBe(true);
  });

  it('a magia só fica com o mago depois de vencer o Rei', () => {
    expect(knownSpells(['bosque-11'])).toEqual([]);
    expect(knownSpells(['bosque-12'])).toEqual(['pulso-arcano']);
  });

  it('a cada 3 turnos dele, gera um slime no lugar do ataque (no máximo 2 vivos)', () => {
    let s = kingBattle(5);
    const moves: string[] = [];
    for (let guard = 0; guard < 200 && s.outcome === 'ongoing' && moves.length < 9; guard++) {
      if (isPlayerTurn(s)) s = playerAction(s, { type: 'defend' });
      else {
        if (s.order[s.turnIndex] === 'rei-1') moves.push(nextEnemyMove(s));
        const before = s.combatants.length;
        s = enemyStep(s);
        if (s.lastSummoned) {
          expect(s.combatants.length).toBe(before + 1);
          expect(s.lastSummoned.startsWith('slime-')).toBe(true);
        }
      }
    }
    // Turnos 3 e 6 geram; no 9 já há 2 vivos, então ataca.
    expect(moves).toEqual(['attack', 'attack', 'summon', 'attack', 'attack', 'summon', 'attack', 'attack', 'attack']);
    expect(minions(s).map((m) => m.name)).toEqual(['Slime A', 'Slime B']);
  });

  it('o slime gerado entra na ordem da rodada seguinte (o Rei, mais lento, age por último)', () => {
    let s = kingBattle(5);
    let round = s.round;
    while (!s.lastSummoned) {
      round = s.round;
      s = isPlayerTurn(s) ? playerAction(s, { type: 'defend' }) : enemyStep(s);
    }
    expect(s.round).toBe(round + 1);
    expect(s.order).toEqual(['mago', s.lastSummoned, 'rei-1']);
  });

  it('quando o Rei cai, os slimes que ele gerou fogem e a luta acaba', () => {
    let s = kingBattle(5);
    while (minions(s).length === 0) s = isPlayerTurn(s) ? playerAction(s, { type: 'defend' }) : enemyStep(s);
    while (!isPlayerTurn(s)) s = enemyStep(s);
    s = structuredClone(s);
    king(s).hp = 1;
    s.awakened = true;
    s = playerAction(s, { type: 'attack', targetId: 'rei-1' });
    expect(s.outcome).toBe('victory');
    expect(s.lastFled).toEqual(minions(s).map((m) => m.id));
    expect(minions(s).every((m) => m.fled && m.hp === 0)).toBe(true);
  });
});

describe('Despertar arcano', () => {
  it('acontece quando a vida do mago cai a 30% ou menos: cura 30% e ensina o Pulso Arcano', () => {
    let s = kingBattle(5);
    while (!s.awakened) s = isPlayerTurn(s) ? playerAction(s, { type: 'defend' }) : enemyStep(s);
    const p = mage(s);
    expect(s.lastAwakening).toEqual({ healed: Math.round(p.maxHp * AWAKENING.healFraction), spell: 'pulso-arcano' });
    expect(p.hp - s.lastAwakening!.healed).toBeLessThanOrEqual(p.maxHp * AWAKENING.playerHpFraction);
    expect(p.skills).toContain('pulso-arcano');
    expect(s.log).toContain('Algo parado dentro de você desperta.');
  });

  it('acontece quando a vida do Rei cai a 35% ou menos', () => {
    let s = kingBattle(5);
    s = structuredClone(s);
    king(s).hp = 80;
    s = playerAction(s, { type: 'attack', targetId: 'rei-1' });
    expect(king(s).hp).toBeLessThanOrEqual(220 * AWAKENING.enemyHpFraction);
    expect(s.awakened).toBe(true);
    expect(s.lastAwakening?.spell).toBe('pulso-arcano');
  });

  it('um golpe que derrubaria o mago antes do Despertar o desperta (não perde)', () => {
    let s = kingBattle(5);
    while (isPlayerTurn(s)) s = playerAction(s, { type: 'attack', targetId: 'rei-1' });
    s = structuredClone(s);
    mage(s).hp = 1;
    s = enemyStep(s);
    expect(s.outcome).toBe('ongoing');
    expect(s.awakened).toBe(true);
    expect(mage(s).hp).toBe(Math.round(mage(s).maxHp * AWAKENING.healFraction));
  });

  it('acontece uma vez só por luta', () => {
    let s = kingBattle(5);
    let times = 0;
    for (let guard = 0; guard < 500 && s.outcome === 'ongoing'; guard++) {
      s = isPlayerTurn(s) ? playerAction(s, { type: 'defend' }) : enemyStep(s);
      if (s.lastAwakening) times++;
    }
    expect(times).toBe(1);
    expect(s.outcome).toBe('defeat');
  });

  it('não existe nas outras batalhas', () => {
    expect(battleOptions(BATTLES[10])).toEqual({});
    const s = createBattle(mageCombatSetup(5), buildEnemySetups(BATTLES[10]), battleOptions(BATTLES[10]));
    expect(s.awakening).toBeNull();
  });
});

describe('Pulso Arcano', () => {
  it('custa 10 de mana e acerta todos os inimigos com 3× o Poder mágico, ignorando a defesa física', () => {
    expect(getSpell('pulso-arcano')).toMatchObject({ name: 'Pulso Arcano', power: 3, manaCost: 10 });
    const def = BATTLES.find((b) => b.id === 'bosque-11')!;
    let s = createBattle({ ...mageCombatSetup(5), skills: ['pulso-arcano'] }, buildEnemySetups(def));
    const manaBefore = mage(s).mana;
    s = playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
    const dmg = computeDamage(attributesAtLevel(5).poderMagico * 3, 0, false);
    expect(dmg).toBe(39);
    expect(Object.values(s.lastHits)).toEqual([dmg, dmg, dmg]);
    // gastou 10 e depois recuperou o normal no começo do próximo turno do mago
    expect(mage(s).mana).toBeLessThanOrEqual(manaBefore - 10 + Math.round(mage(s).maxMana * 0.05));
  });

  it('não dá para lançar sem mana suficiente nem sem conhecer', () => {
    let s = createBattle({ ...mageCombatSetup(5), skills: ['pulso-arcano'] }, buildEnemySetups(BATTLES[0]));
    s = structuredClone(s);
    mage(s).mana = 9;
    expect(() => playerAction(s, { type: 'skill', skillId: 'pulso-arcano' })).toThrow('Mana insuficiente.');
    const t = createBattle(mageCombatSetup(5), buildEnemySetups(BATTLES[0]));
    expect(() => playerAction(t, { type: 'skill', skillId: 'pulso-arcano' })).toThrow('não conhece');
  });
});

describe('a luta contra o Rei, jogada pelo motor (aprovada em 14/12/2026)', () => {
  // [nível, vida final só no Rei, vida final matando os slimes primeiro]
  it.each([
    [5, 49, 27],
    [6, 82, 76],
    [7, 95, 76],
    [9, 154, 102],
  ])('nível %i: vence com %i (só no Rei) e %i (slimes primeiro)', (level, onlyKing, slimesFirst) => {
    const a = autoplayKing(level, false);
    const b = autoplayKing(level, true);
    expect(a.s.outcome).toBe('victory');
    expect(b.s.outcome).toBe('victory');
    expect(mage(a.s).hp).toBe(onlyKing);
    expect(mage(b.s).hp).toBe(slimesFirst);
  });

  it('no nível 5 o aprendiz é encurralado: desperta pela própria vida baixa, na rodada 8', () => {
    const r = autoplayKing(5, false);
    expect(r.awakenRound).toBe(8);
    expect(r.actions).toBe(11);
  });

  it('sem a magia (só atacando), o nível 5 não venceria', () => {
    let s = kingBattle(5);
    for (let guard = 0; guard < 500 && s.outcome === 'ongoing'; guard++) {
      s = isPlayerTurn(s) ? playerAction(s, { type: 'attack', targetId: 'rei-1' }) : enemyStep(s);
    }
    expect(s.outcome).toBe('defeat');
  });
});
