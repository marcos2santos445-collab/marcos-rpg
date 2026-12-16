/**
 * Raiz Rastejante — estilo v3, Região 2 (AMOSTRA de 15/12/2026).
 *
 * As raízes que invadiram as casas da vila enterrada. Parente do Graveto, mas
 * mais baixa, larga e pesada: um nó de raízes torcidas que se arrasta sobre
 * várias "pernas" de raiz, com terra presa, uma pedrinha, um prego velho e
 * fungos azulados acesos no alto. Sem carinha. Olha para a esquerda.
 *
 * Anda até o mago (como o Graveto) e ataca chicoteando uma raiz longa rente
 * ao chão. Amostra aprovada em 15/12/2026; dano e derrota feitos em seguida.
 */
import type { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas } from './enemy';
import { c, rimLight } from './palette';

export interface RootPose {
  dx?: number;
  lift?: number;
  /** Inclinação do corpo (negativo = para a frente, para a esquerda). */
  lean?: number;
  /** Passada das pernas (-1, 0, 1). */
  step?: number;
  /** Ponta da raiz-chicote, relativa ao nó (x negativo = para a frente). */
  whip?: [number, number];
  /** Ponto do meio da raiz-chicote (curva), relativo ao nó. */
  whipBend?: [number, number];
  /** Balanço das raizinhas de cima (-1, 0, 1). */
  sway?: number;
  /** Lascas e terra voando na ponta do chicote (impacto). */
  burst?: boolean;
  /** Quanto o nó afunda e se achata (0 a 4), com as pernas abrindo: usado na derrota. */
  squash?: number;
  /** Fungos apagados (derrota). */
  dim?: boolean;
}

type Pt = [number, number];

/** Raiz curva que afina de w0 para w1. */
function root(g: PixelCanvas, p0: Pt, p1: Pt, p2: Pt, w0: number, w1: number, back: boolean): void {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const n = Math.max(2, Math.ceil(len * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const w = Math.max(1, Math.round(w0 + (w1 - w0) * t));
    for (let k = -Math.floor(w / 2); k <= Math.floor((w - 1) / 2); k++) {
      const yy = Math.round(y + k);
      if (yy > FLOOR) continue;
      // Luz vem de cima: a borda de cima clareia, a de baixo escurece
      const col = back ? (k < 0 ? c('bark', 2) : c('bark', 1)) : k < 0 ? c('bark', 4) : k > 0 ? c('bark', 2) : c('bark', 3);
      g.set(Math.round(x), yy, col);
    }
    // Pontas claras (raiz nova, descascada)
    if (!back && t > 0.88 && Math.round(y) <= FLOOR) g.set(Math.round(x), Math.round(y), c('trim', 1));
  }
}

export function drawCrawlingRoot3(p: RootPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const cx = ENEMY3_FRAME.originX + (p.dx ?? 0);
  const base = FLOOR - (p.lift ?? 0);
  const lean = p.lean ?? 0;
  const step = p.step ?? 0;
  const sway = p.sway ?? 0;
  const sq = p.squash ?? 0;
  // O nó (corpo): baixo e largo, a ~8 px do chão (afunda na derrota)
  const kx = cx + 1 + lean;
  const ky = base - 8 + sq;

  // Brotos de raiz no alto (atrás), curtos, balançando
  root(g, [kx + 4, ky - 5], [kx + 8 + sway, ky - 9], [kx + 11 + sway, ky - 10], 2, 1, true);
  root(g, [kx - 1, ky - 6], [kx + sway, ky - 10], [kx + 3 + sway, ky - 12], 2, 1, true);
  // Pernas de trás (mais escuras): grossas, tortas
  root(g, [kx + 6, ky + 1], [cx + 16 + step + sq, ky - 2], [cx + 18 + step + Math.min(sq, 2), base], 4, 2, true);
  root(g, [kx + 2, ky + 3], [cx + 9 - step + sq, ky + 1], [cx + 11 - step + sq, base], 3, 2, true);

  // Corpo: nó de raízes enroladas (elipse com veios em diagonal e nós)
  const rx = 12 + Math.floor(sq / 2);
  const ry = 7 - sq;
  for (let y = ky - ry; y <= ky + ry; y++) {
    for (let x = kx - rx; x <= kx + rx; x++) {
      const nx = (x - kx) / rx;
      const ny = (y - ky) / ry;
      // Contorno irregular (raízes que formam o nó)
      const wob = Math.sin(nx * 9 + ny * 4) * 0.12;
      const d = nx * nx + ny * ny + wob;
      if (d > 1 || y > FLOOR) continue;
      const band = Math.floor((x - kx + (y - ky) * 1.6 + 60) / 3) % 3;
      let col: string = band === 0 ? c('bark', 2) : band === 1 ? c('bark', 3) : c('bark', 4);
      if (ny > 0.4) col = band === 2 ? c('bark', 3) : c('bark', 2);
      if (ny > 0.72) col = c('bark', 1);
      if (nx > 0.25 && ny < -0.3 && band !== 0) col = c('bark', 5);
      g.set(x, y, col);
    }
  }
  // Nós da madeira
  g.set(kx - 6, ky - 1, c('bark', 1)).set(kx - 5, ky - 1, c('bark', 5)).set(kx + 5, ky + 2, c('bark', 1));
  // Terra presa embaixo e nas laterais
  // (quando o nó murcha, tudo isso desce junto, sem passar do chão)
  const low = (dy: number) => ky + Math.min(dy, ry - 1);
  for (const [dx, dy] of [[-8, 4], [-7, 5], [-3, 6], [2, 6], [3, 5], [8, 4], [10, 2]] as const) g.set(kx + dx, low(dy), c('dirt', 3));
  g.set(kx - 5, low(6), c('dirt', 4)).set(kx + 9, low(3), c('dirt', 4));
  // Pedrinha presa e um prego velho enferrujado (pedaços da vila)
  g.stamp(['.ab', 'abb'], { a: c('stone', 4), b: c('stone', 5) }, kx + 4, low(2) - 1);
  g.set(kx - 3, ky - 3, c('stone', 5)).set(kx - 3, ky - 2, c('stone', 4)).set(kx - 2, ky - 1, c('fungus', 1));

  // Raizinhas pálidas penduradas embaixo do nó
  for (const [dx, len] of [[-4, 3], [1, 2], [6, 3]] as const) {
    for (let i = 1; i <= len; i++) if (ky + ry - 1 + i <= FLOOR) g.set(kx + dx + (i > 2 ? -1 : 0), ky + ry - 1 + i, c('trim', 0));
  }

  // Pernas da frente: duas raízes grossas que agarram a rua
  root(g, [kx - 8, ky + 1], [cx - 13 - step - sq, ky - 3], [cx - 15 - step - sq * 2, base], 4, 2, false);
  root(g, [kx - 3, ky + 4], [cx - 5 + step - sq, ky + 2], [cx - 6 + step - sq, base], 3, 2, false);
  for (const fx of [cx - 15 - step - sq * 2, cx - 6 + step - sq, cx + 11 - step + sq, cx + 18 + step + Math.min(sq, 2)]) {
    // Raizinhas que se espalham no chão
    g.set(fx - 2, base, c('bark', 2)).set(fx + 2, base, c('bark', 2));
  }

  // Raiz-chicote (a "arma"): parada, fica deitada à frente com a ponta enrolada
  const [wx, wy0] = p.whip ?? [-19, 6];
  // A ponta nunca passa do chão (o nó mais baixo, na derrota, puxa o chicote para cima)
  const wy = Math.min(wy0, base - ky);
  const [bx, by] = p.whipBend ?? [-11, 0];
  root(g, [kx - 10, ky - 1], [kx + bx, ky + by], [kx + wx, ky + wy], 3, 1, false);

  rimLight(g, new Set([c('trim', 0), c('trim', 1)]));
  g.outline(c('ink', 1));

  // Fungos azulados no alto do nó (sem contorno: são luz)
  if (p.dim) {
    // Apagados: só um resto escuro do fungo
    g.stamp(['.a.', 'aba'], { a: c('glow', 0), b: c('glow', 1) }, kx + 1, ky - ry - 1);
  } else {
    g.stamp(['.a.', 'abc', '.d.'], { a: c('glow', 3), b: c('glow', 4), c: c('glow', 5), d: c('glow', 2) }, kx + 1, ky - 9);
    g.set(kx - 6, ky - 7, c('glow', 4)).set(kx - 6, ky - 6, c('glow', 2));
  }

  if (p.burst) {
    // Terra e lascas espirrando onde o chicote bate
    const hx = kx + wx;
    const hy = Math.min(FLOOR, ky + wy);
    for (const [dx, dy] of [[-3, -3], [-5, -1], [-2, -5], [-6, -4], [1, -4]] as const) g.set(hx + dx, hy + dy, c('dirt', 4));
    for (const [dx, dy] of [[-4, -2], [-1, -3], [-5, -6]] as const) g.set(hx + dx, hy + dy, c('sun', 1));
  }
  return g;
}

const frames = (list: [RootPose, number][]) => list.map(([p, ms]) => ({ canvas: drawCrawlingRoot3(p), ms }));
const anim = (action: string, label: string, loop: boolean, list: [RootPose, number][]): Animation => {
  const a = enemyAnim('root', action, label, loop, frames(list));
  // Nome no padrão da região: root_village_<ação>
  return { ...a, name: `root_village_${action}` };
};

/** Parado: o nó respira, as raizinhas de cima balançam e o chicote se enrola. 4 quadros, 1 s em loop. */
export function crawlingRoot3Idle(): Animation {
  return anim('idle', 'Raiz Rastejante parada', true, [
    [{}, 260],
    [{ sway: 1, lift: 1, whip: [-19, 5], whipBend: [-11, -1] }, 240],
    [{ sway: 0, whip: [-20, 6], whipBend: [-12, 0] }, 260],
    [{ sway: -1, whip: [-18, 4], whipBend: [-11, -2], step: 1 }, 240],
  ]);
}

/** Ataque: ergue o chicote, recua e o estala rente ao chão (acerta no quadro 4). 6 quadros, ~0,7 s. */
export function crawlingRoot3Attack(): Animation {
  return anim('attack', 'Raiz Rastejante ataca (chicotada)', false, [
    [{ lean: 2, sway: 1, whip: [-10, -14], whipBend: [-14, -6] }, 150],
    [{ lean: 3, sway: 1, whip: [-2, -18], whipBend: [-10, -14], step: 1 }, 110],
    [{ dx: -4, lean: -1, whip: [-14, -14], whipBend: [-8, -16], step: -1 }, 70],
    [{ dx: -6, lean: -3, whip: [-22, 6], whipBend: [-14, -4], step: -1, burst: true }, 160],
    [{ dx: -5, lean: -2, whip: [-20, 6], whipBend: [-12, -1] }, 110],
    [{ dx: -2, whip: [-19, 6] }, 110],
  ]);
}
/** Quadro em que a chicotada acerta. */
export const ROOT3_ATTACK_HIT_FRAME = 3;

/** Dano: tranco para trás, o chicote se debate e os brotos chacoalham. 3 quadros, ~0,3 s. */
export function crawlingRoot3Hurt(): Animation {
  return anim('hurt', 'Raiz Rastejante recebe dano', false, [
    [{ dx: 3, lean: 3, sway: -1, whip: [-12, -12], whipBend: [-14, -4] }, 90],
    [{ dx: 2, lean: 2, sway: 1, whip: [-16, -4], whipBend: [-12, -6] }, 120],
    [{ sway: 0, whip: [-19, 5], whipBend: [-11, -1] }, 110],
  ]);
}

/** Derrota: o chicote cai, as pernas abrem, o nó murcha no chão e os fungos se apagam. 5 quadros, ~1,3 s; fica no último. */
export function crawlingRoot3Death(): Animation {
  return anim('death', 'Raiz Rastejante derrotada', false, [
    [{ dx: 1, lean: 2, sway: 1, whip: [-14, -8], whipBend: [-12, -6] }, 110],
    [{ dx: 1, squash: 1, whip: [-20, 4], whipBend: [-12, 0] }, 130],
    [{ dx: 1, squash: 2, sway: -1, whip: [-21, 6], whipBend: [-13, 3] }, 140],
    [{ dx: 1, squash: 3, dim: true, whip: [-22, 6], whipBend: [-14, 5] }, 160],
    [{ dx: 1, squash: 4, dim: true, whip: [-22, 6], whipBend: [-14, 5] }, 800],
  ]);
}

/** As 4 animações da Raiz Rastejante (parado, ataque, dano e derrota). */
export function crawlingRoot3Animations(): Animation[] {
  return [crawlingRoot3Idle(), crawlingRoot3Attack(), crawlingRoot3Hurt(), crawlingRoot3Death()];
}
