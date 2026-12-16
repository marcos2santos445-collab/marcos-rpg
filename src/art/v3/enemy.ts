/**
 * Base comum dos inimigos do Bosque no estilo v3.
 *
 * Todos usam o mesmo quadro 64×40, com a origem (centro dos pés) em (38, 37).
 * A origem fica à direita do centro porque os inimigos olham para a ESQUERDA
 * (para o mago) e precisam de espaço desse lado para o bote do ataque.
 *
 * Cada inimigo tem 4 animações: parado (loop), ataque, dano e derrota
 * (a derrota termina no chão e fica no último quadro).
 *
 * Movimento: os inimigos que andam (slime, rato, graveto) vão até o mago para
 * atacar e depois voltam. Os FIXOS (cogumelo e planta, enraizados) nunca saem
 * do lugar: atacam à distância soltando um projétil (nuvem de esporos, semente)
 * no quadro de ataque, e o dano acontece quando o projétil chega no mago.
 */
import { PixelCanvas } from '../pixel';
import type { Animation, Frame } from '../v2/anim';

export const ENEMY3_FRAME = { width: 64, height: 40, originX: 38, originY: 37 } as const;
/** Última linha do corpo no chão (o contorno fica uma linha abaixo, na origem). */
export const FLOOR = ENEMY3_FRAME.originY - 1;

/** Inimigos enraizados: não andam e atacam à distância. */
export const ENEMY3_FIXED: ReadonlySet<string> = new Set(['mushroom', 'plant']);

/** Desenho de um projétil de inimigo, com o ponto de onde ele sai (relativo à origem do inimigo). */
export interface EnemyProjectile {
  frames: PixelCanvas[];
  /** De onde sai, relativo à origem (centro dos pés) do inimigo. */
  fromX: number;
  fromY: number;
}

export const enemyCanvas = (): PixelCanvas => new PixelCanvas(ENEMY3_FRAME.width, ENEMY3_FRAME.height);

export function enemyAnim(kind: string, action: string, label: string, loop: boolean, frames: Frame[]): Animation {
  return {
    name: `${kind}_forest_${action}`,
    label,
    loop,
    frames,
    frameWidth: ENEMY3_FRAME.width,
    frameHeight: ENEMY3_FRAME.height,
    originX: ENEMY3_FRAME.originX,
    originY: ENEMY3_FRAME.originY,
  };
}
