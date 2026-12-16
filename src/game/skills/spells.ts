/**
 * Magias (era arcana). Os números ficam em core/balance.ts (SPELLS e SPELL_SHOP).
 * - O Pulso Arcano é aprendido no Despertar (luta contra o Rei Slime); não é vendido.
 * - As outras são vendidas na loja, que abre com o nível 5 e o Rei vencido (15/12/2026).
 */
import { SPELLS, SPELL_SHOP } from '../../core/balance';

export type SpellId = keyof typeof SPELLS;

/** area = todos os inimigos · bolt = um inimigo · barrier = escudo no mago · heal = cura o mago. */
export type SpellKind = 'area' | 'bolt' | 'barrier' | 'heal';

export interface SpellDef {
  id: SpellId;
  name: string;
  kind: SpellKind;
  description: string;
  manaCost: number;
  /** Multiplicador do poder mágico (area/bolt). */
  power: number;
  /** Fração da vida máxima recuperada (heal). */
  heal: number;
  /** Fração do dano que ainda passa pela barreira (barrier). */
  damageTaken: number;
  /** null = não é vendida. */
  price: number | null;
  minLevel: number | null;
}

const INFO: Record<SpellId, { name: string; kind: SpellKind; description: string }> = {
  'pulso-arcano': {
    name: 'Pulso Arcano',
    kind: 'area',
    description: 'Uma onda de magia que acerta todos os inimigos.',
  },
  'seta-arcana': {
    name: 'Seta Arcana',
    kind: 'bolt',
    description: 'Um disparo de magia concentrada em um inimigo.',
  },
  'barreira-arcana': {
    name: 'Barreira Arcana',
    kind: 'barrier',
    description: 'Um escudo de magia que segura quase todo o próximo golpe.',
  },
  'cura-arcana': {
    name: 'Cura Arcana',
    kind: 'heal',
    description: 'A magia fecha as feridas do mago.',
  },
};

export const SPELL_IDS = Object.keys(SPELLS) as SpellId[];

export function getSpell(id: SpellId): SpellDef {
  const n = SPELLS[id] as { power?: number; heal?: number; damageTaken?: number; manaCost: number; price?: number; minLevel?: number };
  return {
    id,
    ...INFO[id],
    manaCost: n.manaCost,
    power: n.power ?? 0,
    heal: n.heal ?? 0,
    damageTaken: n.damageTaken ?? 1,
    price: n.price ?? null,
    minLevel: n.minLevel ?? null,
  };
}

export function isSpellId(v: unknown): v is SpellId {
  return typeof v === 'string' && v in SPELLS;
}

/** Magias à venda na loja, na ordem do catálogo. */
export const SHOP_SPELL_IDS = SPELL_IDS.filter((id) => getSpell(id).price !== null);

export function isShopSpellId(v: unknown): v is SpellId {
  return isSpellId(v) && getSpell(v).price !== null;
}

/** Texto curto do efeito, para a loja. */
export function spellEffectText(s: SpellDef): string {
  const num = (x: number) => String(x).replace('.', ',');
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const effect =
    s.kind === 'area'
      ? `${num(s.power)}× o poder mágico em todos`
      : s.kind === 'bolt'
        ? `${num(s.power)}× o poder mágico em 1 inimigo`
        : s.kind === 'barrier'
          ? `O próximo golpe recebido causa só ${pct(s.damageTaken)} do dano`
          : `Recupera ${pct(s.heal)} da vida`;
  return `${effect} · ${s.manaCost} de mana`;
}

/** A loja de magias está aberta? (nível 5 e o Rei Slime vencido) */
export function spellShopOpen(level: number, completedBattles: readonly string[]): boolean {
  return level >= SPELL_SHOP.minLevel && completedBattles.includes(SPELL_SHOP.afterBattle);
}

export type SpellBuyCheck = 'ok' | 'owned' | 'closed' | 'level' | 'gold';

/** Pode comprar? (já tem / loja fechada / nível baixo / ouro insuficiente) */
export function canBuySpell(
  s: SpellDef,
  owned: readonly string[],
  level: number,
  gold: number,
  completedBattles: readonly string[],
): SpellBuyCheck {
  if (owned.includes(s.id)) return 'owned';
  if (s.price === null || !spellShopOpen(level, completedBattles)) return 'closed';
  if (level < (s.minLevel ?? 0)) return 'level';
  if (gold < s.price) return 'gold';
  return 'ok';
}

/** Compra a magia: tira o ouro e adiciona às magias do mago. Lança erro se não puder. */
export function buySpell<S extends { gold: number; ownedSpells: string[]; completedBattles: string[] }>(
  save: S,
  id: SpellId,
  level: number,
): S {
  const s = getSpell(id);
  const check = canBuySpell(s, save.ownedSpells, level, save.gold, save.completedBattles);
  if (check === 'owned') throw new Error('Você já sabe esta magia.');
  if (check === 'closed') throw new Error('A loja de magias abre depois do Rei Slime, no nível 5.');
  if (check === 'level') throw new Error(`Precisa do nível ${s.minLevel}.`);
  if (check === 'gold') throw new Error('Ouro insuficiente.');
  return { ...save, gold: save.gold - (s.price ?? 0), ownedSpells: [...save.ownedSpells, id] };
}
