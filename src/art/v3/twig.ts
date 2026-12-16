/**
 * Graveto Vivo — estilo v3 (natural, sem carinha).
 *
 * Um galho seco e torto que ganhou vida: tronco fino de casca escura com nós
 * e uma mancha de musgo, duas raízes como pernas, gravetos como braços e
 * algumas folhas na ponta. Anda aos trancos e ataca chicoteando o braço.
 * Olha para a esquerda.
 */
import type { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas } from './enemy';
import { c } from './palette';

export interface TwigPose {
  dx?: number;
  lift?: number;
  /** Inclinação do topo (negativo = para a frente, para a esquerda). */
  lean?: number;
  /** Mão do braço da frente, relativa ao ombro. */
  arm?: [number, number];
  /** Mão do braço de trás, relativa ao ombro. */
  backArm?: [number, number];
  /** Passada (-1, 0, 1). */
  step?: number;
  /** Lascas voando (impacto). */
  splinters?: boolean;
  /** Caído e partido no chão (fim da derrota). */
  broken?: boolean;
}

/** Linha grossa; a cor depende do lado (-1 sombra, 0 meio, 1 luz). */
function stroke(g: PixelCanvas, x0: number, y0: number, x1: number, y1: number, w: number, col: (side: number, t: number) => string): void {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const n = Math.ceil(len * 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    for (let k = -Math.floor(w / 2); k <= Math.floor((w - 1) / 2); k++) {
      const y = Math.round(py + ny * k);
      if (y > FLOOR) continue;
      g.set(Math.round(px + nx * k), y, col(k < 0 ? -1 : k > 0 ? 1 : 0, t));
    }
  }
}

const barkCol = (side: number) => (side < 0 ? c('bark', 2) : side > 0 ? c('bark', 4) : c('bark', 3));

/** Graveto com dedinhos na ponta. */
function limb(g: PixelCanvas, x0: number, y0: number, x1: number, y1: number, back: boolean): void {
  stroke(g, x0, y0, x1, y1, 2, (side) => (back ? c('bark', 2) : side > 0 ? c('bark', 4) : c('bark', 3)));
  const col = back ? c('bark', 2) : c('bark', 4);
  const dx = Math.sign(x1 - x0) || -1;
  g.set(x1 + dx, y1 - 1, col).set(x1 + dx, y1 + 1, col).set(x1 + dx * 2, y1 - 2, col);
}

function leaves(g: PixelCanvas, x: number, y: number): void {
  g.stamp(['.ab.', 'abbA', '.Aa.'], { a: c('forest', 4), b: c('forest', 5), A: c('moss', 4) }, x - 1, y - 2);
  g.set(x + 3, y - 3, c('forest', 6)).set(x - 2, y + 1, c('moss', 3));
}

export function drawTwig3(p: TwigPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const cx = ENEMY3_FRAME.originX + (p.dx ?? 0);
  const base = FLOOR - (p.lift ?? 0);

  if (p.broken) {
    // Partido em dois no chão, com folhas espalhadas
    stroke(g, cx - 14, base - 1, cx + 2, base - 2, 3, (side) => (side > 0 ? c('bark', 2) : side < 0 ? c('bark', 4) : c('bark', 3)));
    stroke(g, cx + 5, base - 1, cx + 14, base - 1, 3, (side) => (side > 0 ? c('bark', 2) : side < 0 ? c('bark', 4) : c('bark', 3)));
    limb(g, cx - 6, base - 3, cx - 8, base - 8, false);
    limb(g, cx + 9, base - 2, cx + 12, base - 6, true);
    g.set(cx - 3, base - 2, c('moss', 3)).set(cx - 2, base - 2, c('moss', 4));
    leaves(g, cx - 17, base - 2);
    g.set(cx + 17, base, c('forest', 4)).set(cx + 18, base, c('forest', 5));
    g.outline(c('ink', 1));
    return g;
  }

  const lean = p.lean ?? 0;
  const step = p.step ?? 0;
  const hipY = base - 7;
  const topX = cx + lean;
  const topY = base - 24;
  const at = (t: number): [number, number] => [Math.round(cx + lean * t + Math.sin(t * 5)), Math.round(hipY + (topY - hipY) * t)];
  const [sx, sy] = at(0.62); // ombro

  // Braço de trás (atrás do corpo)
  const [bax, bay] = p.backArm ?? [6, 5];
  limb(g, sx, sy, sx + bax, sy + bay, true);
  // Pernas: duas raízes, com pontas que agarram o chão
  for (const [footX, back] of [[cx + 4 - step * 2, true], [cx - 4 + step * 2, false]] as const) {
    stroke(g, cx, hipY, footX, base, 2, (side) => (back ? c('bark', 1) : side > 0 ? c('bark', 4) : c('bark', 3)));
    g.set(footX - 1, base, back ? c('bark', 1) : c('bark', 3)).set(footX + 1, base, back ? c('bark', 1) : c('bark', 2));
  }
  // Tronco: galho torto, um pouco mais fino no alto
  for (let i = 0; i < 12; i++) {
    const [x0, y0] = at(i / 12);
    const [x1, y1] = at((i + 1) / 12);
    stroke(g, x0, y0, x1, y1, i < 8 ? 3 : 2, barkCol);
  }
  // Nós, rachaduras e musgo
  const [kx, ky] = at(0.3);
  g.set(kx + 1, ky, c('bark', 5)).set(kx, ky + 1, c('bark', 1));
  const [mx, my] = at(0.5);
  g.set(mx - 1, my, c('moss', 3)).set(mx - 1, my + 1, c('moss', 2)).set(mx, my + 1, c('moss', 4));
  const [rx, ry] = at(0.8);
  g.set(rx, ry, c('bark', 1));
  // Ponta: abre em dois gravetinhos com folhas
  limb(g, topX, topY, topX - 4, topY - 4, false);
  limb(g, topX, topY + 1, topX + 4, topY - 3, true);
  leaves(g, topX - 5, topY - 5);
  leaves(g, topX + 4, topY - 4);
  // Braço da frente
  const [ax, ay] = p.arm ?? [-6, 6];
  limb(g, sx, sy, sx + ax, sy + ay, false);
  g.outline(c('ink', 1));

  if (p.splinters) {
    const hx = sx + ax;
    const hy = sy + ay;
    for (const [dx, dy] of [[-3, -3], [-5, 0], [-3, 3], [-6, -2], [-6, 3]] as const) g.set(hx + dx, hy + dy, c('sun', 2));
    g.set(hx - 4, hy - 1, c('trim', 3)).set(hx - 2, hy + 1, c('bark', 5));
  }
  return g;
}

const frames = (list: [TwigPose, number][]) => list.map(([p, ms]) => ({ canvas: drawTwig3(p), ms }));

/** Parado: balança como galho ao vento, braços mexendo. 4 quadros, 0,9 s em loop. */
export function twig3Idle(): Animation {
  return enemyAnim('twig', 'idle', 'Graveto parado', true, frames([
    [{}, 240],
    [{ lean: -1, arm: [-6, 5], backArm: [6, 4] }, 220],
    [{ lean: 0, arm: [-7, 6] }, 240],
    [{ lean: 1, arm: [-6, 7], backArm: [7, 5] }, 200],
  ]));
}

/** Ataque: arma o braço para trás e chicoteia para a frente (acerta no quadro 4). 6 quadros, 0,67 s. */
export function twig3Attack(): Animation {
  return enemyAnim('twig', 'attack', 'Graveto ataca (chicotada)', false, frames([
    [{ lean: 3, arm: [3, -8], backArm: [7, 3] }, 140],
    [{ lean: 4, arm: [5, -10], step: 1 }, 100],
    [{ dx: -6, lean: -3, arm: [-6, -9], step: -1, lift: 1 }, 60],
    [{ dx: -9, lean: -5, arm: [-13, 1], step: -1, splinters: true }, 150],
    [{ dx: -8, lean: -2, arm: [-9, 6] }, 110],
    [{ dx: -3, arm: [-6, 6] }, 110],
  ]));
}
/** Quadro em que a chicotada acerta. */
export const TWIG3_ATTACK_HIT_FRAME = 3;

/** Dano: tranco para trás, braços jogados. 3 quadros, 0,32 s. */
export function twig3Hurt(): Animation {
  return enemyAnim('twig', 'hurt', 'Graveto recebe dano', false, frames([
    [{ dx: 3, lean: 5, arm: [-3, -6], backArm: [8, -3] }, 90],
    [{ dx: 2, lean: 3, arm: [-5, 2] }, 120],
    [{}, 110],
  ]));
}

/** Derrota: cambaleia, tomba e se parte no chão. 5 quadros, ~1,3 s; fica no último. */
export function twig3Death(): Animation {
  return enemyAnim('twig', 'death', 'Graveto derrotado', false, frames([
    [{ dx: 2, lean: 5, arm: [-3, -6] }, 100],
    [{ dx: 3, lean: 9, arm: [0, -4], step: 1 }, 120],
    [{ dx: 1, lean: 11, arm: [2, 0], step: 1 }, 140],
    [{ broken: true, lift: 2 }, 120],
    [{ broken: true }, 800],
  ]));
}

export function twig3Animations(): Animation[] {
  return [twig3Idle(), twig3Attack(), twig3Hurt(), twig3Death()];
}
