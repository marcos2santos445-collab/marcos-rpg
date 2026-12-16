/**
 * Slime do Bosque — estilo v3 (natural, sem rosto).
 *
 * Uma massa gelatinosa translúcida: núcleo mais escuro embaixo, borda clara
 * onde a luz bate (alto, à direita), bolhas e restos engolidos (folha, pedrinha)
 * aparecendo por dentro. Olha para a esquerda: "inclinar para a frente" é lean < 0.
 */
import type { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas } from './enemy';
import { c } from './palette';

export const SLIME3_FRAME = ENEMY3_FRAME;

export interface SlimePose {
  w: number;
  h: number;
  /** Inclinação do topo (negativo = para a frente, para a esquerda). */
  lean?: number;
  /** Deslocamento horizontal do corpo todo. */
  dx?: number;
  /** Altura do pulo (0 = no chão). */
  lift?: number;
  /** Gotas que espirram (posições relativas ao centro da base). */
  drops?: readonly (readonly [number, number])[];
}

export function drawSlime3(w: number, h: number, lean = 0, dx = 0, lift = 0, drops: SlimePose['drops'] = []): PixelCanvas {
  const g = enemyCanvas();
  const cx = ENEMY3_FRAME.originX + dx;
  const bottom = FLOOR - lift;
  for (let y = bottom - h + 1; y <= bottom; y++) {
    const t = (bottom - y) / h; // 0 embaixo, 1 no alto
    // Domo: largo embaixo (espalha no chão), arredondado em cima
    const half = (w / 2) * Math.sqrt(Math.max(0, 1 - t * t)) + (t < 0.12 ? 1 : 0);
    const shift = Math.round(lean * t);
    const x0 = Math.round(cx - half) + shift;
    const x1 = Math.round(cx + half) + shift;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0);
      let col: string = c('slime', 3);
      if (u < 0.22 || t < 0.3) col = c('slime', 2);
      if (t < 0.12) col = c('slime', 1);
      if (t > 0.55 && u > 0.35) col = c('slime', 4);
      // Borda clara onde a luz bate (translucidez)
      if ((x === x1 || x === x1 - 1) && t > 0.25) col = c('slime', 4);
      g.set(x, y, col);
    }
  }
  if (h >= 9) {
    // Restos engolidos, apagados pela gosma
    const ix = cx - 5 + Math.round(lean / 2);
    const iy = bottom - Math.round(h * 0.45);
    g.stamp(['.ff', 'fFf', 'f..'], { f: c('slime', 1), F: c('forest', 4) }, ix, iy);
    g.set(ix + 7, iy + 3, c('dirt', 3)).set(ix + 8, iy + 3, c('dirt', 2));
    // Bolhas
    g.set(ix + 6, iy - 1, c('slime', 5)).set(ix + 3, iy + 4, c('slime', 4)).set(ix + 10, iy + 1, c('slime', 4));
  }
  if (h >= 6) {
    // Brilho (reflexo molhado) no alto, à direita
    const hx = cx + Math.round(w * 0.12) + Math.round(lean * 0.8);
    const hy = bottom - h + 3;
    g.span(hy, hx, hx + 2, c('slime', 5)).set(hx + 3, hy + 1, c('slime', 5)).set(hx - 1, hy + 1, c('slime', 4));
    if (h >= 9) g.set(hx - 4, hy + 1, c('slime', 5));
  } else {
    g.span(bottom - h + 1, cx - 2, cx + 3, c('slime', 4)); // poça: só um risco de brilho
  }
  // Gotas escorrendo e gotas espirradas
  g.set(cx - Math.round(w / 2), bottom, c('slime', 2)).set(cx + Math.round(w / 2) - 1, bottom - 1, c('slime', 3));
  for (const [ddx, ddy] of drops) g.set(cx + ddx, bottom + ddy, c('slime', 3)).set(cx + ddx + 1, bottom + ddy, c('slime', 4));
  g.outline(c('slime', 0));
  return g;
}

const draw = (p: SlimePose) => drawSlime3(p.w, p.h, p.lean, p.dx, p.lift, p.drops);
const frames = (list: [SlimePose, number][]) => list.map(([p, ms]) => ({ canvas: draw(p), ms }));

/** Parado: a gosma ondula devagar. 4 quadros, 0,88 s em loop. */
export function slime3Idle(): Animation {
  return enemyAnim('slime', 'idle', 'Slime parado', true, frames([
    [{ w: 24, h: 15 }, 240],
    [{ w: 26, h: 14, lean: 1 }, 200],
    [{ w: 24, h: 15 }, 240],
    [{ w: 22, h: 16, lean: -1 }, 200],
  ]));
}

/** Ataque: achata, estica, salta para a frente e espirra no alvo (acerta no quadro 4). 7 quadros, 0,7 s. */
export function slime3Attack(): Animation {
  return enemyAnim('slime', 'attack', 'Slime ataca (bote)', false, frames([
    [{ w: 28, h: 12, lean: 1 }, 120],
    [{ w: 20, h: 19, lean: 3 }, 90],
    [{ w: 22, h: 15, lean: -5, dx: -6, lift: 4 }, 60],
    [{ w: 30, h: 11, lean: -3, dx: -14, drops: [[-17, -6], [-19, -2], [-14, -9], [12, -5]] }, 140],
    [{ w: 26, h: 13, lean: -1, dx: -12 }, 100],
    [{ w: 24, h: 14, dx: -5 }, 90],
    [{ w: 24, h: 15 }, 100],
  ]));
}
/** Quadro em que o bote do slime acerta. */
export const SLIME3_ATTACK_HIT_FRAME = 3;

/** Dano: espremido e empurrado para trás, depois volta. 3 quadros, 0,32 s. */
export function slime3Hurt(): Animation {
  return enemyAnim('slime', 'hurt', 'Slime recebe dano', false, frames([
    [{ w: 21, h: 17, lean: 3, dx: 3 }, 90],
    [{ w: 27, h: 13, lean: 1, dx: 2 }, 120],
    [{ w: 24, h: 15 }, 110],
  ]));
}

/** Derrota: derrete até virar uma poça. 5 quadros, ~1,3 s; fica no último. */
export function slime3Death(): Animation {
  return enemyAnim('slime', 'death', 'Slime derrotado', false, frames([
    [{ w: 26, h: 13, lean: 1 }, 100],
    [{ w: 30, h: 9 }, 120],
    [{ w: 34, h: 6, drops: [[-19, -1], [18, -2]] }, 140],
    [{ w: 36, h: 4, drops: [[-21, 0], [20, 0]] }, 160],
    [{ w: 36, h: 3, drops: [[-21, 0], [20, 0]] }, 800],
  ]));
}

export function slime3Animations(): Animation[] {
  return [slime3Idle(), slime3Attack(), slime3Hurt(), slime3Death()];
}
