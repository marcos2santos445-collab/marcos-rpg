/**
 * Planta Carnívora Jovem — estilo v3 (natural, sem carinha).
 *
 * Uma planta nova enraizada num montinho de terra: roseta de folhas no chão,
 * caule curvo e, na ponta, uma armadilha de duas folhas (como as plantas que
 * fecham sobre insetos) com a parte de dentro avermelhada e cerdas claras na
 * borda. Ela é fixa (enraizada): no ataque, estica o caule e cospe uma semente
 * dura no mago.
 * Olha para a esquerda.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas, type EnemyProjectile } from './enemy';
import { c } from './palette';

export interface PlantPose {
  /** Onde fica a armadilha, relativo à posição parada (x: negativo = para a frente). */
  head?: [number, number];
  /** Abertura da armadilha (0 fechada a 4 escancarada). */
  open?: number;
  /** Folhas do chão balançando (-1, 0, 1). */
  sway?: number;
  /** Murcha: cores mais escuras e folhas caídas (derrota). */
  wilt?: boolean;
  /** Respingo de seiva quando cospe. */
  snap?: boolean;
}

const CX = ENEMY3_FRAME.originX;
const REST: [number, number] = [CX - 5, FLOOR - 20];

/** Linha grossa de A até B; a cor depende do lado (-1 sombra, 0 meio, 1 luz). */
function stroke(g: PixelCanvas, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, col: (side: number) => string): void {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const n = Math.ceil(len * 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = w0 + (w1 - w0) * t;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    for (let k = -Math.floor(w / 2); k <= Math.floor((w - 1) / 2); k++) {
      const y = Math.round(py + ny * k);
      if (y > FLOOR) continue;
      g.set(Math.round(px + nx * k), y, col(k < 0 ? -1 : k > 0 ? 1 : 0));
    }
  }
}

function leaf(g: PixelCanvas, x0: number, y0: number, x1: number, y1: number, wilt: boolean): void {
  const dark = wilt ? c('moss', 0) : c('forest', 3);
  const mid = wilt ? c('moss', 1) : c('forest', 4);
  const lit = wilt ? c('moss', 2) : c('forest', 5);
  stroke(g, x0, y0, x1, y1, 3, 1, (side) => (side < 0 ? dark : side > 0 ? lit : mid));
}

/** Uma das duas folhas da armadilha. dir = -1 (de cima) ou 1 (de baixo). */
function lobe(g: PixelCanvas, hx: number, hy: number, dir: number, open: number, wilt: boolean): void {
  const rx = 6;
  const ry = 3.5;
  for (let x = -rx; x <= rx; x++) {
    const h = Math.round(ry * Math.sqrt(1 - (x / rx) ** 2));
    const gap = Math.round((open * (rx - x)) / (2 * rx)); // mais aberta na frente (esquerda)
    for (let k = 0; k <= h; k++) {
      const y = hy + dir * (gap + k);
      let col: string = wilt ? c('moss', 1) : c('forest', 5);
      if (k === h) col = wilt ? c('moss', 0) : dir < 0 ? c('forest', 6) : c('forest', 4); // costas da folha
      if (k === 0) col = c('fungus', 1); // borda de dentro, vinho escuro
      if (k === 1 && open > 1) col = c('fungus', 0);
      if (y <= FLOOR) g.set(hx + x, y, col); // caída, a folha não passa do chão
    }
    // Cerdas finas e esverdeadas na borda (como nas plantas carnívoras de verdade), espaçadas
    if (x < rx - 2 && (x + rx) % 3 === 0) {
      const gap = Math.round((open * (rx - x)) / (2 * rx));
      if (open > 1) g.set(hx + x, hy + dir * (gap - 1), c('moss', 4));
      else if (dir < 0) g.set(hx + x, hy, c('moss', 3)); // fechada: cerdas cruzadas na linha da borda
    }
  }
}

export function drawPlant3(p: PlantPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const [ox, oy] = p.head ?? [0, 0];
  const hx = REST[0] + ox;
  const hy = REST[1] + oy;
  const sway = p.sway ?? 0;
  const wilt = p.wilt ?? false;

  // Montinho de terra
  g.span(FLOOR, CX - 6, CX + 5, c('dirt', 3)).span(FLOOR - 1, CX - 4, CX + 3, c('dirt', 4)).set(CX - 1, FLOOR - 1, c('dirt', 5));
  // Folha de trás (atrás do caule)
  leaf(g, CX + 1, FLOOR - 2, CX + 7 + sway, FLOOR - 9 + (wilt ? 5 : 0), wilt);
  // Caule curvo: sai do montinho, curva para trás e volta para a frente até a armadilha
  const steps = 16;
  let px: number = CX;
  let py: number = FLOOR - 2;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ctrlX = CX + 6;
    const ctrlY = (FLOOR - 2 + hy) / 2;
    const x = (1 - t) ** 2 * CX + 2 * (1 - t) * t * ctrlX + t * t * (hx + 5);
    const y = (1 - t) ** 2 * (FLOOR - 2) + 2 * (1 - t) * t * ctrlY + t * t * (hy + 1);
    stroke(g, px, py, x, y, 3 - t, 3 - t, (side) => (side < 0 ? c('moss', 1) : side > 0 ? c('moss', 3) : c('moss', 2)));
    if (i === 7) leaf(g, x, y, x + 6, y - 3 + (wilt ? 4 : 0), wilt); // folhinha no caule
    px = x;
    py = y;
  }
  // Folhas do chão (roseta)
  leaf(g, CX - 1, FLOOR - 1, CX - 12 + sway, FLOOR - 3 + (wilt ? 2 : 0), wilt);
  leaf(g, CX + 1, FLOOR - 1, CX + 11 + sway, FLOOR - 2, wilt);
  // Armadilha
  const open = p.open ?? 0;
  if (open > 0) for (let x = -5; x <= 4; x++) {
    const gap = Math.round((open * (6 - x)) / 12);
    for (let k = -gap + 1; k < gap; k++) g.set(hx + x, hy + k, c('fungus', 0)); // boca por dentro
  }
  lobe(g, hx, hy, -1, open, wilt);
  lobe(g, hx, hy + 1, 1, open, wilt);
  g.outline(c('ink', 1));
  if (p.snap) {
    // Respingo de seiva na saída da semente
    for (const [dx, dy] of [[-9, -2], [-10, 1], [-8, 3]] as const) g.set(hx + dx, hy + dy, c('forest', 5)).set(hx + dx - 1, hy + dy, c('forest', 4));
  }
  return g;
}

const frames = (list: [PlantPose, number][]) => list.map(([p, ms]) => ({ canvas: drawPlant3(p), ms }));

/** Parado: a armadilha "respira" e balança; as folhas mexem. 4 quadros, 0,9 s em loop. */
export function plant3Idle(): Animation {
  return enemyAnim('plant', 'idle', 'Planta parada', true, frames([
    [{}, 240],
    [{ head: [-1, 0], open: 1, sway: -1 }, 220],
    [{ head: [0, -1], open: 1 }, 240],
    [{ head: [1, 0], sway: 1 }, 200],
  ]));
}

/** Ataque: recua e incha, estica o caule e cospe a semente (sai no quadro 4). 6 quadros, 0,67 s. */
export function plant3Attack(): Animation {
  return enemyAnim('plant', 'attack', 'Planta ataca (bote)', false, frames([
    [{ head: [3, -2], open: 1, sway: 1 }, 140],
    [{ head: [5, -3], sway: 1 }, 100],
    [{ head: [-6, 0], sway: -1 }, 60],
    [{ head: [-10, 1], open: 3, sway: -1, snap: true }, 150],
    [{ head: [-7, 1], open: 2 }, 110],
    [{ head: [-2, 0], open: 1 }, 110],
  ]));
}
/** Quadro em que a semente sai (o dano é quando ela chega no mago). */
export const PLANT3_ATTACK_HIT_FRAME = 3;

/** Semente dura cuspida pela planta, girando (2 quadros que se alternam). */
export function plant3Seed(): EnemyProjectile {
  const seed = (turn: boolean) => {
    const g = new PixelCanvas(8, 6);
    const rows = turn ? ['.ab.', 'abbA', '.bA.'] : ['.aab', 'abbA', '..A.'];
    g.stamp(rows, { a: c('bark', 2), b: c('bark', 3), A: c('moss', 3) }, 2, 1).outline(c('ink', 1));
    g.set(0, 3, c('forest', 4)); // rastro de seiva
    return g;
  };
  return { frames: [seed(false), seed(true)], fromX: -24, fromY: -20 };
}

/** Dano: a armadilha é jogada para trás e se abre. 3 quadros, 0,32 s. */
export function plant3Hurt(): Animation {
  return enemyAnim('plant', 'hurt', 'Planta recebe dano', false, frames([
    [{ head: [5, -1], open: 2, sway: 1 }, 90],
    [{ head: [3, 0], open: 1 }, 120],
    [{}, 110],
  ]));
}

/** Derrota: murcha, o caule cede e a armadilha cai no chão. 5 quadros, ~1,3 s; fica no último. */
export function plant3Death(): Animation {
  return enemyAnim('plant', 'death', 'Planta derrotada', false, frames([
    [{ head: [3, 1], open: 2 }, 100],
    [{ head: [-2, 5], open: 1, wilt: true }, 120],
    [{ head: [-6, 10], open: 1, wilt: true }, 140],
    [{ head: [-10, 15], wilt: true }, 160],
    [{ head: [-11, 16], wilt: true }, 800],
  ]));
}

export function plant3Animations(): Animation[] {
  return [plant3Idle(), plant3Attack(), plant3Hurt(), plant3Death()];
}
