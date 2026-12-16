import { describe, expect, it } from 'vitest';
import { SPELLS } from '../src/core/balance';
import { createBattle, enemyStep, playerAction, type BattleState, type CombatantSetup } from '../src/game/combat/battle';
import { mageCombatSetup } from '../src/game/characters/mage';
import {
  SHOP_SPELL_IDS,
  buySpell,
  canBuySpell,
  getSpell,
  spellEffectText,
  spellShopOpen,
  type SpellId,
} from '../src/game/skills/spells';
import { loadSave, newSave, writeSave, SAVE_KEY } from '../src/storage/save';

const KING = 'bosque-12';
const mage = (s: BattleState) => s.combatants.find((c) => c.side === 'player')!;
const foe = (s: BattleState, id = 'alvo') => s.combatants.find((c) => c.id === id)!;

function enemy(id: string, stats: Partial<CombatantSetup['stats']> = {}): CombatantSetup {
  return { id, name: id, stats: { maxHp: 200, maxMana: 0, attack: 20, defense: 30, speed: 1, ...stats } };
}

function battle(level: number, spells: SpellId[], enemies = [enemy('alvo')]): BattleState {
  return createBattle({ ...mageCombatSetup(level), skills: spells }, enemies);
}

describe('loja de magias (decidida em 15/12/2026)', () => {
  it('vende Seta, Barreira e Cura; o Pulso não é vendido', () => {
    expect(SHOP_SPELL_IDS).toEqual(['seta-arcana', 'barreira-arcana', 'cura-arcana']);
    expect(getSpell('pulso-arcano').price).toBeNull();
    expect(SHOP_SPELL_IDS.map((id) => [getSpell(id).price, getSpell(id).minLevel, getSpell(id).manaCost])).toEqual([
      [300, 5, 6],
      [400, 6, 8],
      [500, 7, 12],
    ]);
  });

  it('textos do efeito', () => {
    expect(spellEffectText(getSpell('seta-arcana'))).toBe('2,2× o poder mágico em 1 inimigo · 6 de mana');
    expect(spellEffectText(getSpell('barreira-arcana'))).toBe('O próximo golpe recebido causa só 25% do dano · 8 de mana');
    expect(spellEffectText(getSpell('cura-arcana'))).toBe('Recupera 25% da vida · 12 de mana');
    expect(spellEffectText(getSpell('pulso-arcano'))).toBe('3× o poder mágico em todos · 10 de mana');
  });

  it('abre só com o nível 5 e o Rei Slime vencido', () => {
    expect(spellShopOpen(5, [])).toBe(false);
    expect(spellShopOpen(4, [KING])).toBe(false);
    expect(spellShopOpen(5, [KING])).toBe(true);
  });

  it('pode comprar? fechada / nível / ouro / já tem', () => {
    const seta = getSpell('seta-arcana');
    const cura = getSpell('cura-arcana');
    expect(canBuySpell(seta, [], 9, 9999, [])).toBe('closed');
    expect(canBuySpell(cura, [], 6, 9999, [KING])).toBe('level');
    expect(canBuySpell(seta, [], 5, 299, [KING])).toBe('gold');
    expect(canBuySpell(seta, [], 5, 300, [KING])).toBe('ok');
    expect(canBuySpell(seta, ['seta-arcana'], 5, 300, [KING])).toBe('owned');
    expect(canBuySpell(getSpell('pulso-arcano'), [], 9, 9999, [KING])).toBe('closed');
  });

  it('comprar tira o ouro e guarda a magia; erros claros', () => {
    const save = { ...newSave(), gold: 1000, completedBattles: [KING] };
    const bought = buySpell(save, 'seta-arcana', 5);
    expect(bought).toMatchObject({ gold: 700, ownedSpells: ['seta-arcana'] });
    expect(() => buySpell(bought, 'seta-arcana', 5)).toThrow('Você já sabe esta magia.');
    expect(() => buySpell({ ...save, completedBattles: [] }, 'seta-arcana', 5)).toThrow('A loja de magias abre');
    expect(() => buySpell(save, 'cura-arcana', 6)).toThrow('Precisa do nível 7.');
    expect(() => buySpell({ ...save, gold: 10 }, 'seta-arcana', 5)).toThrow('Ouro insuficiente.');
  });

  it('o save guarda as magias compradas e descarta ids estranhos (e o Pulso)', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    writeSave(storage, { ...newSave(), ownedSpells: ['cura-arcana'] });
    expect(loadSave(storage).ownedSpells).toEqual(['cura-arcana']);
    data.set(SAVE_KEY, JSON.stringify({ version: 8, totalXp: 10, ownedSpells: ['cura-arcana', 'pulso-arcano', 'xyz', 'cura-arcana'] }));
    expect(loadSave(storage).ownedSpells).toEqual(['cura-arcana']);
    data.set(SAVE_KEY, JSON.stringify({ version: 8, totalXp: 10 }));
    expect(loadSave(storage).ownedSpells).toEqual([]);
  });
});

describe('magias na batalha', () => {
  it('Seta Arcana: 2,2× o poder mágico em 1 inimigo, contra a resistência (não a defesa)', () => {
    // nível 5: poder mágico 13 → 28,6; resistência 0 → 29 (a defesa 30 não conta)
    let s = battle(5, ['seta-arcana'], [enemy('alvo'), enemy('outro')]);
    s = playerAction(s, { type: 'skill', skillId: 'seta-arcana', targetId: 'alvo' });
    expect(s.lastHits).toEqual({ alvo: 29 });
    expect(mage(s).mana).toBe(mageCombatSetup(5).stats.maxMana - SPELLS['seta-arcana'].manaCost);
    expect(foe(s, 'outro').hp).toBe(200);
  });

  it('Seta precisa de um alvo vivo e não gasta mana se o alvo for inválido', () => {
    const s = battle(5, ['seta-arcana']);
    expect(() => playerAction(s, { type: 'skill', skillId: 'seta-arcana' })).toThrow('Alvo inválido.');
    expect(mage(s).mana).toBe(mageCombatSetup(5).stats.maxMana);
  });

  it('Barreira Arcana: o próximo golpe causa só 25% do dano e a barreira some', () => {
    // nível 6: defesa 10; ataque 20 → 17 de dano normal; com barreira → 4
    let s = battle(6, ['barreira-arcana']);
    s = playerAction(s, { type: 'skill', skillId: 'barreira-arcana' });
    expect(mage(s).barrier).toBe(0.25);
    s = enemyStep(s);
    expect(s.lastHits).toEqual({ mago: 4 });
    expect(mage(s).barrier).toBeNull();
    expect(s.log.some((l) => l.includes('(a barreira segurou)'))).toBe(true);
    s = playerAction(s, { type: 'defend' });
    s = enemyStep(s);
    expect(s.lastHits).toEqual({ mago: 8 }); // defendendo, sem barreira: metade de 17
  });

  it('segura só um golpe: com dois inimigos, o segundo bate cheio', () => {
    let s = battle(6, ['barreira-arcana'], [enemy('a'), enemy('b')]);
    s = playerAction(s, { type: 'skill', skillId: 'barreira-arcana' });
    s = enemyStep(s);
    expect(s.lastHits).toEqual({ mago: 4 });
    s = enemyStep(s);
    expect(s.lastHits).toEqual({ mago: 17 });
  });

  it('não acumula: com a barreira ativa, não dá para erguer outra', () => {
    const s = battle(6, ['barreira-arcana']);
    s.combatants[0].barrier = 0.25;
    expect(() => playerAction(s, { type: 'skill', skillId: 'barreira-arcana' })).toThrow('A barreira já está ativa.');
  });

  it('Cura Arcana: recupera 25% da vida máxima, sem passar do máximo', () => {
    // nível 7: vida 160 → 25% = 40
    let s = battle(7, ['cura-arcana']);
    s.combatants[0].hp = 50;
    s = playerAction(s, { type: 'skill', skillId: 'cura-arcana' });
    expect(mage(s).hp).toBe(90);
    expect(s.lastHeals).toEqual({ mago: 40 });
    s = enemyStep(s);
    s.combatants[0].hp = 150;
    s = playerAction(s, { type: 'skill', skillId: 'cura-arcana' });
    expect(mage(s).hp).toBe(160);
  });

  it('sem mana suficiente, a magia não sai', () => {
    const s = battle(7, ['cura-arcana']);
    s.combatants[0].mana = 11;
    expect(() => playerAction(s, { type: 'skill', skillId: 'cura-arcana' })).toThrow('Mana insuficiente.');
  });

  it('magia não comprada não pode ser usada', () => {
    const s = battle(7, []);
    expect(() => playerAction(s, { type: 'skill', skillId: 'cura-arcana' })).toThrow('O mago não conhece esta magia.');
  });
});
