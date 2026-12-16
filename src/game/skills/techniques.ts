/**
 * Catálogo das técnicas de cajado (era física) e regras de compra.
 * Os números ficam em core/balance.ts (TECHNIQUES).
 */
import { TECHNIQUES } from '../../core/balance';

export type TechniqueId = keyof typeof TECHNIQUES;

export interface TechniqueDef {
  id: TechniqueId;
  name: string;
  /** strike = um alvo · sweep = todos os inimigos · guard = defende e cura. */
  kind: 'strike' | 'sweep' | 'guard';
  description: string;
  power: number;
  heal: number;
  cooldown: number;
  price: number;
  minLevel: number;
}

const INFO: Record<TechniqueId, { name: string; kind: TechniqueDef['kind']; description: string }> = {
  'golpe-forte': {
    name: 'Golpe Forte',
    kind: 'strike',
    description: 'Um golpe pesado de cajado em um inimigo.',
  },
  varredura: {
    name: 'Varredura',
    kind: 'sweep',
    description: 'Gira o cajado e acerta todos os inimigos, com menos força.',
  },
  'postura-firme': {
    name: 'Postura Firme',
    kind: 'guard',
    description: 'Defende como no Defender e recupera parte da vida.',
  },
};

export const TECHNIQUE_IDS = Object.keys(TECHNIQUES) as TechniqueId[];

export function getTechnique(id: TechniqueId): TechniqueDef {
  const n = TECHNIQUES[id] as { power?: number; heal?: number; cooldown: number; price: number; minLevel: number };
  return {
    id,
    ...INFO[id],
    power: n.power ?? 0,
    heal: n.heal ?? 0,
    cooldown: n.cooldown,
    price: n.price,
    minLevel: n.minLevel,
  };
}

export function isTechniqueId(v: unknown): v is TechniqueId {
  return typeof v === 'string' && v in TECHNIQUES;
}

/** Texto curto do efeito, para a loja e os botões. */
export function effectText(t: TechniqueDef): string {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const effect =
    t.kind === 'strike'
      ? `${pct(t.power)} do dano em 1 inimigo`
      : t.kind === 'sweep'
        ? `${pct(t.power)} do dano em todos`
        : `Defende e recupera ${pct(t.heal)} da vida`;
  return `${effect} · recarga ${t.cooldown} turnos`;
}

export type BuyCheck = 'ok' | 'owned' | 'level' | 'gold';

/** Pode comprar? (já tem / nível baixo / ouro insuficiente) */
export function canBuy(t: TechniqueDef, owned: readonly string[], level: number, gold: number): BuyCheck {
  if (owned.includes(t.id)) return 'owned';
  if (level < t.minLevel) return 'level';
  if (gold < t.price) return 'gold';
  return 'ok';
}

/** Compra a técnica: tira o ouro e adiciona às técnicas do mago. Lança erro se não puder. */
export function buyTechnique<S extends { gold: number; ownedSkills: string[] }>(
  save: S,
  id: TechniqueId,
  level: number,
): S {
  const t = getTechnique(id);
  const check = canBuy(t, save.ownedSkills, level, save.gold);
  if (check === 'owned') throw new Error('Você já tem esta técnica.');
  if (check === 'level') throw new Error(`Precisa do nível ${t.minLevel}.`);
  if (check === 'gold') throw new Error('Ouro insuficiente.');
  return { ...save, gold: save.gold - t.price, ownedSkills: [...save.ownedSkills, id] };
}
