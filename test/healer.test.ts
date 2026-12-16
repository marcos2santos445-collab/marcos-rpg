import { describe, expect, it } from 'vitest';
import {
  createBattle,
  currentActor,
  enemyStep,
  healTarget,
  isPlayerTurn,
  nextEnemyMove,
  playerAction,
  type BattleState,
  type CombatantSetup,
} from '../src/game/combat/battle';
import { FUNGO_LANTERNA_HEAL } from '../src/game/enemies/catalog';
import { mageCombatSetup } from '../src/game/characters/mage';

/** Cura do Fungo-Lanterna (Região 2, regra decidida em 15/12/2026). */

const foe = (id: string, maxHp: number, speed: number, heal = false): CombatantSetup => ({
  id,
  name: id === 'fungo' ? 'Fungo-Lanterna' : id,
  stats: { maxHp, maxMana: 0, attack: 6, defense: 2, speed },
  ...(heal ? { heal: { ...FUNGO_LANTERNA_HEAL } } : {}),
});

const battle = () => createBattle(mageCombatSetup(1), [foe('rato', 22, 12), foe('sentinela', 100, 5), foe('fungo', 40, 3, true)]);
const get = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id)!;

/** Avança a luta (o mago sempre defende) até chegar a vez de `id`. */
function untilTurnOf(state: BattleState, id: string): BattleState {
  for (let i = 0; i < 50; i++) {
    if (currentActor(state).id === id) return state;
    state = isPlayerTurn(state) ? playerAction(state, { type: 'defend' }) : enemyStep(state);
  }
  throw new Error(`a vez de ${id} não chegou`);
}

describe('Fungo-Lanterna: cura o aliado mais ferido', () => {
  it('a regra fica no catálogo: a cada 2 turnos dele, 25% da vida', () => {
    expect(FUNGO_LANTERNA_HEAL).toEqual({ every: 2, fraction: 0.25 });
  });

  it('no 1º turno ele ataca, mesmo com aliado ferido; no 2º, cura', () => {
    let s = untilTurnOf(battle(), 'fungo');
    get(s, 'sentinela').hp = 50;
    expect(get(s, 'fungo').turnsTaken).toBe(1);
    expect(nextEnemyMove(s)).toBe('attack');
    s = enemyStep(s);
    expect(Object.keys(s.lastHits)).toEqual(['mago']);

    s = untilTurnOf(s, 'fungo');
    expect(get(s, 'fungo').turnsTaken).toBe(2);
    expect(nextEnemyMove(s)).toBe('heal');
    const hpBefore = get(s, 'mago').hp;
    s = enemyStep(s);
    expect(get(s, 'sentinela').hp).toBe(75); // 50 + 25% de 100
    expect(s.lastHeals).toEqual({ sentinela: 25 });
    expect(s.lastHits).toEqual({});
    expect(get(s, 'mago').hp).toBe(hpBefore); // curar toma o lugar do ataque
    expect(s.log).toContain('Fungo-Lanterna cura sentinela (+25).');

    // 3º turno: ataca de novo; 4º: cura de novo
    s = untilTurnOf(s, 'fungo');
    expect(nextEnemyMove(s)).toBe('attack');
    s = untilTurnOf(enemyStep(s), 'fungo');
    expect(nextEnemyMove(s)).toBe('heal');
  });

  it('se ninguém estiver ferido, ele ataca no lugar de curar', () => {
    let s = untilTurnOf(battle(), 'fungo');
    s = untilTurnOf(enemyStep(s), 'fungo');
    expect(get(s, 'fungo').turnsTaken).toBe(2);
    expect(healTarget(s)).toBeNull();
    expect(nextEnemyMove(s)).toBe('attack');
    s = enemyStep(s);
    expect(s.lastHits.mago).toBeGreaterThan(0);
  });

  it('escolhe quem perdeu a maior parte da vida em porcentagem, não em pontos', () => {
    const s = battle();
    get(s, 'sentinela').hp = 60; // perdeu 40 pontos (40%)
    get(s, 'rato').hp = 11; // perdeu só 11 pontos, mas é 50%
    expect(healTarget(s)!.id).toBe('rato');
  });

  it('pode curar a si mesmo', () => {
    let s = untilTurnOf(battle(), 'fungo');
    s = untilTurnOf(enemyStep(s), 'fungo');
    get(s, 'fungo').hp = 10;
    s = enemyStep(s);
    expect(get(s, 'fungo').hp).toBe(20); // +25% de 40
    expect(s.log).toContain('Fungo-Lanterna se cura (+10).');
  });

  it('não cura além da vida máxima', () => {
    let s = untilTurnOf(battle(), 'fungo');
    s = untilTurnOf(enemyStep(s), 'fungo');
    get(s, 'sentinela').hp = 97;
    s = enemyStep(s);
    expect(get(s, 'sentinela').hp).toBe(100);
    expect(s.lastHeals).toEqual({ sentinela: 3 });
  });

  it('não cura quem já foi derrotado', () => {
    const s = battle();
    get(s, 'rato').hp = 0;
    get(s, 'sentinela').hp = 90;
    expect(healTarget(s)!.id).toBe('sentinela');
  });

  it('inimigos sem a regra nunca curam', () => {
    let s = createBattle(mageCombatSetup(1), [foe('rato', 22, 12), foe('sentinela', 100, 5)]);
    for (let turn = 0; turn < 4; turn++) {
      s = untilTurnOf(s, 'sentinela');
      get(s, 'rato').hp = 5;
      expect(nextEnemyMove(s)).toBe('attack');
      s = enemyStep(s);
    }
  });
});
