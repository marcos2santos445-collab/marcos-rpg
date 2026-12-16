import { ATTRIBUTE_GAIN_PER_LEVEL, BASE_ATTRIBUTES, OUTFIT_FINDS, type Attributes } from '../../core/balance';
import type { CombatantSetup } from '../combat/battle';

/** Visuais do mago (os desenhos ficam em src/art/v3/mage.ts). O Aprendiz começa com a túnica franjada. */
export type MageOutfit = 'franjas' | 'simples' | 'trapos' | 'manto';

/** O que cada roupa achada diz ao aparecer (o bônus fica em core/balance.ts). */
export const OUTFIT_TEXT: Record<'trapos', { name: string; found: string; scene: string }> = {
  trapos: {
    name: 'Trapos',
    found: 'Nos restos do Rei, você acha roupas da vila e um chapéu de pano.',
    /** A frase da cena curta em que o mago estreia a roupa. */
    scene: 'Roupas da vila. Ainda servem.',
  },
};

/** A roupa que esta batalha dá ao ser vencida, se der alguma. */
export function outfitFoundIn(battleId: string): (typeof OUTFIT_FINDS)[number] | undefined {
  return OUTFIT_FINDS.find((o) => o.afterBattle === battleId);
}

/** A roupa que o mago usa: a última achada nas batalhas vencidas (sem nenhuma, a túnica franjada). */
export function mageOutfit(completed: readonly string[]): MageOutfit {
  const found = OUTFIT_FINDS.filter((o) => completed.includes(o.afterBattle));
  return found.length ? found[found.length - 1].outfit : 'franjas';
}

/** Atributos do nível mais os bônus das roupas achadas. */
export function mageAttributes(level: number, completed: readonly string[] = []): Attributes {
  const a = attributesAtLevel(level);
  for (const o of OUTFIT_FINDS) {
    if (!completed.includes(o.afterBattle)) continue;
    for (const [k, v] of Object.entries(o.bonus) as [keyof Attributes, number][]) a[k] += v;
  }
  return a;
}

/** O mago pronto para entrar em batalha: atributos do nível e das roupas achadas (batalhas vencidas). */
export function mageCombatSetup(level: number, completed: readonly string[] = []): CombatantSetup {
  const a = mageAttributes(level, completed);
  return {
    id: 'mago',
    name: 'Mago',
    stats: {
      maxHp: a.vida,
      maxMana: a.mana,
      attack: a.ataqueFisico,
      defense: a.defesaFisica,
      speed: a.velocidade,
      magic: a.poderMagico,
      resist: a.resistenciaMagica,
    },
  };
}

/**
 * Atributos do mago em um nível, só com o crescimento automático.
 * (Pontos de especialização distribuíveis entram numa etapa futura.)
 */
export function attributesAtLevel(level: number): Attributes {
  const levelsGained = Math.max(0, level - 1);
  const result = {} as Attributes;
  for (const key of Object.keys(BASE_ATTRIBUTES) as (keyof Attributes)[]) {
    result[key] = BASE_ATTRIBUTES[key] + ATTRIBUTE_GAIN_PER_LEVEL[key] * levelsGained;
  }
  return result;
}
