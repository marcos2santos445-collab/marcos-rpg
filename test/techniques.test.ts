import { describe, expect, it } from 'vitest';
import {
  cooldownLeft,
  createBattle,
  currentActor,
  enemyStep,
  isPlayerTurn,
  playerAction,
  type BattleState,
  type CombatantSetup,
} from '../src/game/combat/battle';
import { computeDamage } from '../src/game/combat/damage';
import { buyTechnique, canBuy, effectText, getTechnique } from '../src/game/skills/techniques';
import { newSave } from '../src/storage/save';

const stats = (attack: number, maxHp = 100, speed = 10) => ({ maxHp, maxMana: 20, attack, defense: 5, speed });

function setup(skills: CombatantSetup['skills'], enemies = 2): BattleState {
  const mage: CombatantSetup = { id: 'mago', name: 'Mago', stats: stats(10, 100, 99), skills };
  const foes: CombatantSetup[] = Array.from({ length: enemies }, (_, i) => ({
    id: `e${i}`,
    name: `Inimigo ${i}`,
    stats: stats(4, 200, 1),
  }));
  return createBattle(mage, foes);
}

/** Deixa os inimigos jogarem até voltar a vez do mago. */
function toPlayer(state: BattleState): BattleState {
  let s = state;
  while (s.outcome === 'ongoing' && !isPlayerTurn(s)) s = enemyStep(s);
  return s;
}

const mageOf = (s: BattleState) => s.combatants.find((c) => c.id === 'mago')!;
const foe = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id)!;

describe('técnicas em combate', () => {
  it('Golpe Forte dá 150% do dano em um alvo', () => {
    const s = playerAction(setup(['golpe-forte']), { type: 'skill', skillId: 'golpe-forte', targetId: 'e0' });
    const expected = computeDamage(15, 5, false);
    expect(foe(s, 'e0').hp).toBe(200 - expected);
    expect(foe(s, 'e1').hp).toBe(200);
    expect(s.lastHits).toEqual({ e0: expected });
    expect(s.log.at(-1)).toContain('Golpe Forte');
  });

  it('Varredura acerta todos os inimigos vivos com 60%', () => {
    const s = playerAction(setup(['varredura'], 3), { type: 'skill', skillId: 'varredura' });
    const each = computeDamage(6, 5, false);
    expect(s.lastHits).toEqual({ e0: each, e1: each, e2: each });
  });

  it('Postura Firme defende e cura 15% da vida (sem passar do máximo)', () => {
    let s = setup(['postura-firme']);
    s = { ...s, combatants: s.combatants.map((c) => (c.id === 'mago' ? { ...c, hp: 50 } : c)) };
    s = playerAction(s, { type: 'skill', skillId: 'postura-firme' });
    expect(mageOf(s)).toMatchObject({ hp: 65, defending: true });
    expect(s.lastHeals).toEqual({ mago: 15 });

    let full = setup(['postura-firme']);
    full = playerAction(full, { type: 'skill', skillId: 'postura-firme' });
    expect(mageOf(full).hp).toBe(100);
    expect(full.lastHeals).toEqual({});
  });

  it('recarga de 2 turnos: bloqueia os 2 turnos seguintes do mago', () => {
    let s = playerAction(setup(['golpe-forte']), { type: 'skill', skillId: 'golpe-forte', targetId: 'e0' });
    const blocked: number[] = [];
    for (let turn = 0; turn < 3; turn++) {
      s = toPlayer(s);
      blocked.push(cooldownLeft(mageOf(s), 'golpe-forte'));
      if (turn < 2) {
        expect(() => playerAction(s, { type: 'skill', skillId: 'golpe-forte', targetId: 'e0' })).toThrow();
        s = playerAction(s, { type: 'attack', targetId: 'e0' });
      }
    }
    expect(blocked).toEqual([2, 1, 0]);
    expect(() => playerAction(s, { type: 'skill', skillId: 'golpe-forte', targetId: 'e0' })).not.toThrow();
  });

  it('técnica não comprada ou alvo inválido é recusado', () => {
    expect(() => playerAction(setup([]), { type: 'skill', skillId: 'varredura' })).toThrow();
    expect(() => playerAction(setup(['golpe-forte']), { type: 'skill', skillId: 'golpe-forte', targetId: 'x' })).toThrow();
  });

  it('Varredura que derruba todos vence a batalha', () => {
    const mage: CombatantSetup = { id: 'mago', name: 'Mago', stats: stats(100, 100, 99), skills: ['varredura'] };
    const weak = (id: string): CombatantSetup => ({ id, name: id, stats: stats(1, 5, 1) });
    const s = playerAction(createBattle(mage, [weak('a'), weak('b')]), { type: 'skill', skillId: 'varredura' });
    expect(s.outcome).toBe('victory');
    expect(currentActor(s).id).toBeDefined();
  });
});

describe('loja de técnicas', () => {
  it('preços, níveis e recargas decididos', () => {
    expect(['golpe-forte', 'varredura', 'postura-firme'].map((id) => getTechnique(id as never))).toMatchObject([
      { price: 60, minLevel: 1, cooldown: 2 },
      { price: 150, minLevel: 2, cooldown: 3 },
      { price: 250, minLevel: 3, cooldown: 4 },
    ]);
    expect(effectText(getTechnique('varredura'))).toBe('60% do dano em todos · recarga 3 turnos');
  });

  it('comprar tira o ouro e guarda a técnica', () => {
    const save = buyTechnique({ ...newSave(), gold: 100 }, 'golpe-forte', 1);
    expect(save).toMatchObject({ gold: 40, ownedSkills: ['golpe-forte'] });
  });

  it('não compra sem ouro, sem nível ou repetido', () => {
    const t = getTechnique('postura-firme');
    expect(canBuy(t, [], 2, 999)).toBe('level');
    expect(canBuy(t, [], 3, 249)).toBe('gold');
    expect(canBuy(t, ['postura-firme'], 9, 999)).toBe('owned');
    expect(canBuy(t, [], 3, 250)).toBe('ok');
    expect(() => buyTechnique({ ...newSave(), gold: 10 }, 'golpe-forte', 1)).toThrow('Ouro insuficiente.');
  });
});
