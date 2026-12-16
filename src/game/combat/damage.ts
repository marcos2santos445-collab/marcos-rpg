import { COMBAT } from '../../core/balance';

/**
 * Dano de um golpe. Fórmula proporcional: a defesa reduz em porcentagem e nunca zera o dano.
 * Sem variação aleatória (decisão de 04/12/2026).
 */
export function computeDamage(attack: number, defense: number, targetDefending: boolean): number {
  const raw = (attack * COMBAT.damageScale) / (COMBAT.damageScale + Math.max(0, defense));
  const multiplier = targetDefending ? COMBAT.defendDamageMultiplier : 1;
  return Math.max(COMBAT.minDamage, Math.round(raw * multiplier));
}
