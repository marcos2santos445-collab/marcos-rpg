import { describe, expect, it } from 'vitest';
import {
  createBattle,
  currentActor,
  enemyStep,
  isPlayerTurn,
  playerAction,
  type BattleState,
  type CombatantSetup,
} from '../src/game/combat/battle';
import { BATTLES, REGION_TOTAL, buildEnemySetups, describeEnemies, nextBattle } from '../src/game/combat/battles';
import * as BALANCE from '../src/core/balance';
import * as BATTLES_MODULE from '../src/game/combat/battles';
import { computeDamage } from '../src/game/combat/damage';
import { mageCombatSetup } from '../src/game/characters/mage';

const mage = () => mageCombatSetup(1);
const slimeBattle = () => createBattle(mage(), buildEnemySetups(BATTLES[0]));
const hp = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id)!.hp;

function enemy(id: string, stats: Partial<CombatantSetup['stats']> = {}): CombatantSetup {
  return { id, name: id, stats: { maxHp: 30, maxMana: 0, attack: 6, defense: 2, speed: 8, ...stats } };
}

describe('computeDamage — fórmula proporcional', () => {
  it.each([
    [10, 2, 10],
    [10, 10, 8],
    [10, 50, 5],
    [100, 50, 50],
    [6, 5, 5],
  ])('ataque %i contra defesa %i causa %i', (atk, def, expected) => {
    expect(computeDamage(atk, def, false)).toBe(expected);
  });

  it('defendendo, o dano cai pela metade (arredondado)', () => {
    expect(computeDamage(6, 5, true)).toBe(3);
  });

  it('nunca causa menos de 1', () => {
    expect(computeDamage(1, 1000, true)).toBe(1);
  });
});

describe('ordem dos turnos', () => {
  it('mago (vel 10) age antes do slime (vel 8)', () => {
    const s = slimeBattle();
    expect(currentActor(s).id).toBe('mago');
    expect(isPlayerTurn(s)).toBe(true);
  });

  it('inimigo mais rápido age primeiro', () => {
    const s = createBattle(mage(), [enemy('rapido', { speed: 20 })]);
    expect(currentActor(s).id).toBe('rapido');
    const after = enemyStep(s);
    expect(hp(after, 'mago')).toBe(95);
    expect(isPlayerTurn(after)).toBe(true);
  });

  it('empate de velocidade: o mago age primeiro', () => {
    const s = createBattle(mage(), [enemy('empate', { speed: 10 })]);
    expect(currentActor(s).id).toBe('mago');
  });

  it('velocidade não dá turno extra: cada um age 1 vez por rodada', () => {
    let s = createBattle(mage(), [enemy('lento', { speed: 1, maxHp: 999 })]);
    s = playerAction(s, { type: 'attack', targetId: 'lento' });
    expect(currentActor(s).id).toBe('lento');
    s = enemyStep(s);
    expect(s.round).toBe(2);
    expect(currentActor(s).id).toBe('mago');
  });
});

describe('batalha 1 — mago nível 1 contra o Slime', () => {
  it('vence em 3 ataques e perde 10 de vida', () => {
    let s = slimeBattle();
    for (let i = 0; i < 3; i++) {
      s = playerAction(s, { type: 'attack', targetId: 'slime-1' });
      if (s.outcome === 'ongoing') s = enemyStep(s);
    }
    expect(s.outcome).toBe('victory');
    expect(hp(s, 'slime-1')).toBe(0);
    expect(hp(s, 'mago')).toBe(90);
  });

  it('cada ataque do mago tira 10 do slime', () => {
    const s = playerAction(slimeBattle(), { type: 'attack', targetId: 'slime-1' });
    expect(hp(s, 'slime-1')).toBe(20);
  });

  it('não altera o estado anterior (cada ação gera um estado novo)', () => {
    const before = slimeBattle();
    playerAction(before, { type: 'attack', targetId: 'slime-1' });
    expect(hp(before, 'slime-1')).toBe(30);
  });
});

describe('Defender', () => {
  it('reduz o golpe do slime de 5 para 3', () => {
    let s = playerAction(slimeBattle(), { type: 'defend' });
    s = enemyStep(s);
    expect(hp(s, 'mago')).toBe(97);
  });

  it('dura só até o próximo turno do mago', () => {
    let s = playerAction(slimeBattle(), { type: 'defend' });
    s = enemyStep(s);
    expect(s.combatants.find((c) => c.id === 'mago')!.defending).toBe(false);
    s = playerAction(s, { type: 'attack', targetId: 'slime-1' });
    s = enemyStep(s);
    expect(hp(s, 'mago')).toBe(92);
  });
});

describe('mana', () => {
  it('recupera 5% da mana máxima no início do turno do mago', () => {
    let s = slimeBattle();
    s.combatants[0].mana = 10;
    s = playerAction(s, { type: 'defend' });
    s = enemyStep(s);
    expect(s.combatants[0].mana).toBe(11);
  });

  it('não passa da mana máxima', () => {
    let s = playerAction(slimeBattle(), { type: 'defend' });
    s = enemyStep(s);
    expect(s.combatants[0].mana).toBe(20);
  });
});

describe('fim da batalha', () => {
  it('derrota quando a vida do mago chega a zero', () => {
    const s = enemyStep(createBattle(mage(), [enemy('forte', { attack: 1000, speed: 99 })]));
    expect(s.outcome).toBe('defeat');
    expect(hp(s, 'mago')).toBe(0);
  });

  it('não aceita ações depois que a batalha acabou', () => {
    const s = enemyStep(createBattle(mage(), [enemy('forte', { attack: 1000, speed: 99 })]));
    expect(() => playerAction(s, { type: 'defend' })).toThrow();
  });

  it('não aceita atacar um alvo já derrotado', () => {
    let s = createBattle(mage(), [enemy('a', { maxHp: 1 }), enemy('b')]);
    s = playerAction(s, { type: 'attack', targetId: 'a' });
    s = enemyStep(s);
    expect(() => playerAction(s, { type: 'attack', targetId: 'a' })).toThrow();
  });

  it('inimigo derrotado não age mais', () => {
    let s = createBattle(mage(), [enemy('a', { maxHp: 1, speed: 5 }), enemy('b', { speed: 4 })]);
    s = playerAction(s, { type: 'attack', targetId: 'a' });
    expect(currentActor(s).id).toBe('b');
  });
});

/**
 * Joga a batalha inteira só atacando, na ordem Rato, Planta, Cogumelo, Graveto, Slime
 * (os mais perigosos primeiro). Devolve o estado final.
 */
function autoplay(battleNumber: number, mageLevel: number): BattleState {
  const def = BATTLES.find((b) => b.number === battleNumber)!;
  let s = createBattle(mageCombatSetup(mageLevel), buildEnemySetups(def));
  for (let guard = 0; guard < 500 && s.outcome === 'ongoing'; guard++) {
    if (isPlayerTurn(s)) {
      const alive = s.combatants.filter((c) => c.side === 'enemy' && c.hp > 0);
      // Ordem de prioridade: quem bate mais forte para quem é mais duro.
      const PRIO = ['rato', 'planta', 'cogumelo', 'graveto', 'slime'];
      const rank = (id: string) => PRIO.indexOf(id.split('-')[0]);
      const target = [...alive].sort((x, y) => rank(x.id) - rank(y.id))[0];
      s = playerAction(s, { type: 'attack', targetId: target.id });
    } else {
      s = enemyStep(s);
    }
  }
  return s;
}

describe('a escada do Bosque (só atacando; aprovada em 15/12/2026)', () => {
  // Vida final do mago nos níveis 1, 2, 3 e 4 (null = derrota).
  it.each([
    [1, [90, 100, 110, 125]],
    [2, [79, 96, 106, 116]],
    [3, [65, 75, 85, 110]],
    [4, [null, 38, 48, 63]],
    [5, [null, 26, 36, 46]],
    [6, [null, 20, 36, 46]],
    [7, [null, null, 48, 58]],
    [8, [null, null, 46, 56]],
    [9, [null, null, 28, 38]],
    [10, [null, null, null, 39]],
    [11, [null, null, null, 34]],
  ] as [number, (number | null)[]][])('batalha %i: vida final nos níveis 1 a 4', (n, lives) => {
    lives.forEach((life, i) => {
      const s = autoplay(n, i + 1);
      if (life === null) expect(s.outcome, `nível ${i + 1}`).toBe('defeat');
      else {
        expect(s.outcome, `nível ${i + 1}`).toBe('victory');
        expect(hp(s, 'mago')).toBe(life);
      }
    });
  });

  it('as paredes: 1–3 no nível 1; 4–6 pedem o 2; 7–9 pedem o 3; 10–11 pedem o 4', () => {
    const needed = BATTLES.slice(0, 11).map((b) => [1, 2, 3, 4, 5].find((l) => autoplay(b.number, l).outcome === 'victory'));
    expect(needed).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4]);
  });

  it('o Rato age antes do mago nível 1', () => {
    const s = createBattle(mage(), buildEnemySetups(BATTLES[1]));
    expect(currentActor(s).id).toBe('rato-1');
  });
});

describe('campanha', () => {
  it('são 12 batalhas (a 12 é o Rei), numeradas em ordem e com ids únicos', () => {
    expect(BATTLES.map((b) => b.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(new Set(BATTLES.map((b) => b.id)).size).toBe(12);
    expect(REGION_TOTAL).toBe(12);
  });

  it('a próxima batalha é a primeira não vencida', () => {
    expect(nextBattle([])?.id).toBe('bosque-01');
    expect(nextBattle(['bosque-01'])?.id).toBe('bosque-02');
    // Depois do Rei, a campanha segue na vila (etapa 7, 15/12/2026)
    expect(nextBattle(BATTLES.map((b) => b.id))?.id).toBe('vila-01');
  });

  it('descreve os inimigos de forma resumida', () => {
    expect(describeEnemies(BATTLES[3])).toBe('2× Rato, Slime');
  });

  it('inimigos repetidos ganham nomes e ids únicos', () => {
    const setups = buildEnemySetups({ id: 'x', number: 9, title: 'teste', enemies: ['slime', 'slime'] });
    expect(setups.map((e) => e.id)).toEqual(['slime-1', 'slime-2']);
    expect(setups.map((e) => e.name)).toEqual(['Slime A', 'Slime B']);
  });
});

describe('batalhas não pagam XP nem ouro (decidido em 15/12/2026)', () => {
  it('não há mais tabela de recompensa por batalha', () => {
    expect('FIRST_VICTORY' in BALANCE).toBe(false);
    expect('firstVictoryReward' in BATTLES_MODULE).toBe(false);
  });
});
