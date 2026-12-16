/**
 * Cogumelo Selvagem — estilo v3 (natural, sem carinha).
 *
 * Um cogumelo grande do mato que se move aos pulos: chapéu vermelho-ferrugem
 * com pintas claras e lamelas escuras por baixo, talo grosso e fibroso,
 * raízes finas agarradas ao chão. Ataca soltando uma nuvem de esporos.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas, type EnemyProjectile } from './enemy';
import { c } from './palette';

export interface MushroomPose {
  dx?: number;
  lift?: number;
  /** Achatado (+) ou esticado (-): o talo encolhe/estica e o chapéu alarga/estreita. */
  squash?: number;
  /** Chapéu inclinado para a esquerda (-) ou direita (+). */
  tilt?: number;
  /** Talo dobrado (murchando), em px no topo. */
  bend?: number;
  /** Caído: talo quebrado e o chapéu no chão. */
  fallen?: boolean;
  /** Nuvem de esporos (0, 1, 2 = espalhando). */
  spores?: number;
}

/** Pintas claras no chapéu (relativas ao centro do topo do chapéu). */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [-6, 3, 2],
  [2, 2, 1],
  [6, 5, 1],
  [-2, 5, 1],
];
/** Colunas da borda do chapéu que estão rasgadas (relativas ao centro). */
const RAGGED = new Set([-9, -4, 5, 8]);

function cap(g: PixelCanvas, cx: number, bottom: number, half: number, height: number): void {
  // Lamelas por baixo (escuras, em listras)
  for (let x = cx - half + 2; x <= cx + half - 2; x++) g.set(x, bottom, x % 2 ? c('fungus', 0) : c('fungus', 1));
  for (let r = 1; r <= height; r++) {
    const t = r / height; // 0 na borda, 1 no topo
    // Chapéu largo e achatado, um pouco mais alto atrás (assimétrico, como os do mato)
    const w = Math.round(half * Math.sqrt(Math.max(0, 1 - t * t * 0.95)));
    const y = bottom - r;
    for (let x = cx - w; x <= cx + w + (t < 0.5 ? 1 : 0); x++) {
      if (r === 1 && RAGGED.has(x - cx)) continue; // borda rasgada
      const u = (x - (cx - w)) / Math.max(1, 2 * w);
      let col: string = c('fungus', 2);
      if (u < 0.22 || r === 1) col = c('fungus', 1);
      if (t > 0.5 && u > 0.5) col = c('fungus', 3);
      if (t > 0.8 && u > 0.6) col = c('fungus', 4);
      if (r > 1 && (x * 3 + r) % 11 === 0) col = c('fungus', 1); // manchas
      g.set(x, y, col);
    }
  }
  const top = bottom - height;
  // Verrugas claras e irregulares (pano velho de véu que sobrou)
  for (const [sx, sy, size] of SPOTS) {
    const x = cx + sx;
    const y = top + sy;
    if (!g.get(x, y) || y >= bottom - 1) continue;
    g.set(x, y, c('trim', 2));
    if (size > 1 && g.get(x + 1, y)) g.set(x + 1, y, c('trim', 1));
  }
}

export function drawMushroom3(p: MushroomPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const cx = ENEMY3_FRAME.originX + (p.dx ?? 0);
  const base = FLOOR - (p.lift ?? 0);
  const squash = p.squash ?? 0;
  const bend = p.bend ?? 0;

  if (p.fallen) {
    // Talo quebrado em pé, chapéu tombado no chão à frente
    for (let y = base - 3; y <= base; y++) for (let x = cx - 4; x <= cx + 3; x++) g.set(x, y, x < cx - 1 ? c('trim', 1) : c('trim', 2));
    g.span(base - 4, cx - 3, cx + 2, c('trim', 3)).set(cx - 1, base - 4, c('trim', 1));
    cap(g, cx - 12, base, 10, 6);
    g.outline(c('ink', 1));
    return g;
  }

  // Raízes finas agarradas ao chão
  for (const [x0, dir] of [[cx - 5, -1], [cx + 4, 1]] as const) {
    for (let k = 0; k < 3; k++) g.set(x0 + dir * k, base, k === 2 ? c('bark', 3) : c('bark', 4));
  }
  // Talo: grosso, um pouco mais largo na base, fibroso
  const stalkH = 12 - squash;
  for (let r = 0; r < stalkH; r++) {
    const y = base - r;
    const off = Math.round(bend * (r / stalkH) ** 2);
    const half = r < 2 ? 5 : 4;
    for (let x = cx - half; x < cx + half; x++) {
      const u = (x - (cx - half)) / (2 * half - 1);
      let col: string = u < 0.3 ? c('trim', 1) : u > 0.75 ? c('trim', 3) : c('trim', 2);
      if (r % 3 === 1 && x === cx - 1) col = c('trim', 1); // fibras
      if (r < 2) col = x < cx ? c('dirt', 3) : c('dirt', 4); // terra grudada na base
      g.set(x + off, y, col);
    }
  }
  // Anel (resto do véu) pendurado no talo, logo abaixo do chapéu
  if (stalkH >= 8) {
    const ry = base - stalkH + 3;
    const off = Math.round(bend * ((stalkH - 3) / stalkH) ** 2);
    for (let x = cx - 5; x <= cx + 4; x++) g.set(x + off, ry, x < cx - 1 ? c('trim', 1) : c('trim', 2));
    g.set(cx - 5 + off, ry + 1, c('trim', 1)).set(cx + 3 + off, ry + 1, c('trim', 1));
  }
  // Chapéu
  const capBottom = base - stalkH;
  cap(g, cx + (p.tilt ?? 0) + bend, capBottom, 12 + Math.max(0, squash), 9 - Math.max(0, Math.floor(squash / 2)) + Math.max(0, -squash));
  g.outline(c('ink', 1));

  // Esporos (efeito, sem contorno): nuvem saindo para a frente
  if (p.spores !== undefined) {
    const s = p.spores;
    const sy = capBottom - 2;
    const puffs: [number, number][] = [
      [-15, 0], [-18, -3], [-17, 3], [-21, 1], [-13, -4], [-23, -2], [-20, 5], [-25, 2],
    ];
    puffs.forEach(([px, py], i) => {
      if (i > 3 + s * 2) return;
      const x = cx + px - s * 3;
      const y = sy + py + (i % 2 ? s : -s);
      const col = i % 3 === 0 ? c('fungus', 5) : c('trim', 3);
      g.set(x, y, col);
      if (s < 2) g.set(x + 1, y, c('trim', 2)).set(x, y + 1, c('trim', 2));
      if (s === 0 && i % 2 === 0) g.set(x - 1, y, c('fungus', 4)).set(x, y - 1, c('fungus', 4));
    });
  }
  return g;
}

const frames = (list: [MushroomPose, number][]) => list.map(([p, ms]) => ({ canvas: drawMushroom3(p), ms }));

/** Parado: o chapéu balança e o talo respira. 4 quadros, 0,88 s em loop. */
export function mushroom3Idle(): Animation {
  return enemyAnim('mushroom', 'idle', 'Cogumelo parado', true, frames([
    [{}, 240],
    [{ squash: 1, tilt: 1 }, 200],
    [{}, 240],
    [{ tilt: -1 }, 200],
  ]));
}

/** Ataque: agacha, pula para a frente e solta esporos (acertam no quadro 4). 6 quadros, 0,63 s. */
export function mushroom3Attack(): Animation {
  return enemyAnim('mushroom', 'attack', 'Cogumelo ataca (esporos)', false, frames([
    [{ squash: 3, tilt: 1 }, 140],
    [{ squash: -2, lift: 6 }, 70],
    [{ lift: 3, tilt: -2 }, 60],
    [{ squash: 3, tilt: -4, spores: 0 }, 140],
    [{ squash: 1, tilt: -2, spores: 1 }, 120],
    [{ spores: 2 }, 100],
  ]));
}
/** Quadro em que a nuvem de esporos sai (o dano é quando ela chega no mago). */
export const MUSHROOM3_ATTACK_HIT_FRAME = 3;

/** Nuvem de esporos que voa até o mago (2 quadros que se alternam). */
export function mushroom3Spores(): EnemyProjectile {
  // Nuvem irregular de pó: miolo claro, borda rosada e grãos soltos em volta
  const SHAPES = [
    ['...o..o.....', '..oaao.o.o..', '.oaWWaaao...', 'oaWWWWWaao.o', '.aaWWWaWaao.', 'o.aaWaaaao..', '..o.aao.o...', '....o.......'],
    ['..o....o....', '.o.oaao..o..', '..oaWWaao...', '.oaWWWWWaa.o', 'oaaWaWWWao..', '..aaaaWao.o.', '.o..oao.....', '......o.....'],
  ];
  const puff = (shift: number) =>
    new PixelCanvas(12, 8).stamp(SHAPES[shift], { o: c('fungus', 4), a: c('fungus', 5), W: c('trim', 3) }, 0, 0);
  return { frames: [puff(0), puff(1)], fromX: -16, fromY: -18 };
}

/** Dano: o chapéu tomba para trás e volta. 3 quadros, 0,32 s. */
export function mushroom3Hurt(): Animation {
  return enemyAnim('mushroom', 'hurt', 'Cogumelo recebe dano', false, frames([
    [{ dx: 2, tilt: 3, squash: 1 }, 90],
    [{ dx: 1, tilt: 2 }, 120],
    [{}, 110],
  ]));
}

/** Derrota: murcha, o talo dobra e o chapéu cai no chão. 5 quadros, ~1,3 s; fica no último. */
export function mushroom3Death(): Animation {
  return enemyAnim('mushroom', 'death', 'Cogumelo derrotado', false, frames([
    [{ tilt: 2, squash: 1 }, 100],
    [{ bend: -2, tilt: -2, squash: 1 }, 120],
    [{ bend: -4, tilt: -5, squash: 2 }, 140],
    [{ bend: -6, tilt: -8, squash: 4 }, 120],
    [{ fallen: true }, 800],
  ]));
}

export function mushroom3Animations(): Animation[] {
  return [mushroom3Idle(), mushroom3Attack(), mushroom3Hurt(), mushroom3Death()];
}
