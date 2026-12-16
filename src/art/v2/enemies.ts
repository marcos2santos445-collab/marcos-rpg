/**
 * Inimigos do Bosque dos Iniciantes (direção artística v2).
 * Todos virados para a ESQUERDA (o mago fica à esquerda da tela).
 *
 * Quadro: 32×32 pixels. Origem (pés) em x=16, y=31.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from './anim';
import { flash } from './anim';
import { P } from './palette';

export const ENEMY_FRAME = { width: 32, height: 32, originX: 16, originY: 31 } as const;

function frameInfo() {
  return {
    frameWidth: ENEMY_FRAME.width,
    frameHeight: ENEMY_FRAME.height,
    originX: ENEMY_FRAME.originX,
    originY: ENEMY_FRAME.originY,
  };
}

// ------------------------------------------------------------------ Slime

/**
 * Slime do bosque: gelatina verde com uma folha engolida boiando dentro.
 * Desenhado por fórmula para poder esticar e achatar (squash & stretch).
 */
export function drawSlime(w = 18, h = 12, lean = 0): PixelCanvas {
  const g = new PixelCanvas(ENEMY_FRAME.width, ENEMY_FRAME.height);
  const cx = 16;
  const bottom = 30;
  const top = bottom - h + 1;
  const half = w / 2;
  const rows: [number, number][] = [];
  for (let y = top; y <= bottom; y++) {
    const k = (y - top + 0.8) / (h - 0.2); // 0 em cima, 1 embaixo
    const t = Math.min(1, k);
    let hw = half * Math.pow(1 - Math.pow(1 - t, 2.2), 1 / 2.2);
    if (y === bottom) hw += 0.6; // a base escorre um pouco
    const shift = Math.round(lean * (1 - t));
    const x0 = Math.round(cx - hw) + shift;
    const x1 = Math.round(cx + hw) - 1 + shift;
    rows.push([x0, x1]);
    for (let x = x0; x <= x1; x++) {
      let c: string = P.slime;
      const fromLeft = x - x0;
      const fromRight = x1 - x;
      if (y === bottom) c = P.slimeDk;
      else if (y >= bottom - 2 || fromLeft < 2) c = P.slimeSh;
      else if (fromRight < 2 && y >= bottom - 4) c = P.slimeSh;
      else if (k < 0.45 && fromRight < 3 && x > cx) c = P.slimeHi;
      g.set(x, y, c);
    }
  }
  // Brilho (luz vindo de cima, à direita)
  const r1 = rows[2] ?? rows[0];
  g.set(r1[1] - 3, top + 2, P.white).set(r1[1] - 4, top + 2, P.white).set(r1[1] - 3, top + 3, P.slimeHi);

  // Folha engolida
  const lx = cx + 2 + Math.round(lean / 2);
  const ly = bottom - 5;
  g.dots([[lx, ly], [lx + 1, ly - 1]], P.leafMid).dots([[lx + 2, ly - 1], [lx + 1, ly]], P.leaf).set(lx - 1, ly + 1, P.slimeDk);
  g.set(lx + 4, ly - 3, P.slimeHi).set(lx - 3, ly - 1, P.slimeHi);

  // Olhos e boca (virados para a esquerda)
  const ey = top + Math.round(h * 0.4);
  const ex = cx - 6 + Math.round(lean * 0.6);
  for (const x of [ex, ex + 4]) {
    g.rect(x, ey, 2, 2, P.outline).set(x, ey, P.white);
  }
  g.span(ey + 3, ex + 2, ex + 3, P.slimeDk);

  return g.outline(P.outline);
}

/** Respira: achata e estica. 4 quadros, 0,8 s. */
export function slimeIdle(): Animation {
  const sizes: [number, number, number][] = [
    [18, 12, 0],
    [20, 11, 0],
    [18, 12, 0],
    [16, 13, 0],
  ];
  return {
    name: 'slime_forest_idle',
    label: 'Slime · parado',
    loop: true,
    ...frameInfo(),
    frames: sizes.map(([w, h, l]) => ({ canvas: drawSlime(w, h, l), ms: 200 })),
  };
}

/** Ataque: encolhe, salta para a esquerda esticado e volta. */
export function slimeAttack(): Animation {
  const g = (w: number, h: number, lean: number, dx: number) => {
    const s = drawSlime(w, h, lean);
    const out = new PixelCanvas(ENEMY_FRAME.width, ENEMY_FRAME.height);
    return out.blit(s, dx, 0);
  };
  return {
    name: 'slime_forest_attack',
    label: 'Slime · ataque',
    loop: false,
    ...frameInfo(),
    frames: [
      { canvas: g(21, 9, 0, 0), ms: 140 },
      { canvas: g(14, 15, -3, -2), ms: 80 },
      { canvas: g(20, 11, -2, -3), ms: 160 },
      { canvas: g(18, 12, 0, -1), ms: 120 },
    ],
  };
}

// ------------------------------------------------------------------ Rato

const RAT_BODY = [
  '........sFF.............',
  '.......sFppF............',
  '.......sFppF.....HHH....',
  '......sFFFFFHHHHHHHHHH..',
  '.....FFFFFFFHHHHHHHHHHH.',
  '...FFFeWFFFFFFFHHHHHHHHF',
  '..FFFFFFFFFFFFFFFFFHHHFs',
  'PFFFFFFFFFFFFFFFFFFFFFFs',
  '.sBBFFsFFFFFFFFFFFFFFsss',
  '...s.ssFsFFFFFFFFFFsss..',
  '.....ps...ssssss..sps...',
  '....pp...........pp.....',
];

/**
 * Rato selvagem: pequeno e arisco, orelha rasgada, rabo comprido.
 * `breath` sobe as costas; `tail` escolhe a curva do rabo; `nose` mexe o focinho.
 */
export function drawRat(breath = 0, tail = 0, nose = 0, dx = 0): PixelCanvas {
  const g = new PixelCanvas(ENEMY_FRAME.width, ENEMY_FRAME.height);
  const pal = { F: P.fur, H: P.furHi, s: P.furSh, p: P.pink, P: P.pink, e: P.outline, W: P.white, B: P.bone };
  const ox = 2 + dx;
  const oy = 19;
  g.stamp(RAT_BODY, pal, ox, oy);
  if (breath) g.span(oy + 2, ox + 13, ox + 21, P.furHi); // costas sobem 1 pixel
  if (nose) g.set(ox, oy + 7, P.fur).set(ox, oy + 6, P.pink);
  // Orelha rasgada (um "dente" na borda)
  g.set(ox + 8, oy, P.furSh);
  const tails: [number, number][][] = [
    [[24, 26], [25, 25], [26, 24], [26, 23], [27, 22], [28, 21], [28, 20]],
    [[24, 26], [25, 25], [26, 25], [27, 24], [28, 23], [29, 22], [29, 21]],
    [[24, 26], [25, 26], [26, 25], [27, 24], [27, 23], [28, 22], [29, 22]],
  ];
  g.dots(tails[tail % tails.length].map(([x, y]) => [x + dx, y] as [number, number]), P.pink);
  return g.outline(P.outline);
}

/** Fareja e balança o rabo. 4 quadros, 0,72 s. */
export function ratIdle(): Animation {
  const f: [number, number, number][] = [
    [0, 0, 0],
    [1, 1, 1],
    [1, 2, 0],
    [0, 1, 1],
  ];
  return {
    name: 'rat_wild_idle',
    label: 'Rato · parado',
    loop: true,
    ...frameInfo(),
    frames: f.map(([b, t, n]) => ({ canvas: drawRat(b, t, n), ms: 180 })),
  };
}

// ------------------------------------------------------------------ Cogumelo

const MUSHROOM_CAP = [
  '........ccccc.......',
  '......cccccCCcc.....',
  '....cccWWccccCCc....',
  '...ccccWWcccccCCc...',
  '..cccccccccccccCcc..',
  '.KcccccccccWWccccc..',
  '.KKcccccccWWWcccccK.',
  'KKKKcccccccccccKKKK.',
  '.KKKKKKKKKKKKKKKKK..',
  '...gGgGgGgGgGgGg....',
];

const MUSHROOM_STEM = [
  '.....sbbbbbbbBs.....',
  '.....sebbbbebBs.....',
  '.....sbebbebbBs.....',
  '.....sbebbebbBs.....',
  '.....sbbmmbbbBs.....',
  '....sbbmbbmbbbBs....',
  '....sbbbbbbbbbBs....',
  '...ssbbbbbbbbbss....',
  '...ss..sbbs...ss....',
];

/**
 * Cogumelo selvagem: chapéu vermelho com verrugas creme, cara emburrada
 * no "pé" e raízes no lugar das pernas. `squash` = −1 estica, +1 achata.
 */
export function drawMushroom(squash = 0, tilt = 0, dx = 0): PixelCanvas {
  const g = new PixelCanvas(ENEMY_FRAME.width, ENEMY_FRAME.height);
  const ox = 6 + dx;
  const stemTop = 22;
  const stemPal = { s: P.creamSh, b: P.cream, B: P.bone, e: P.outline, W: P.white, m: P.outline };
  g.stamp(MUSHROOM_STEM, stemPal, ox, stemTop);
  if (squash < 0) g.stamp([MUSHROOM_STEM[0]], stemPal, ox, stemTop - 1);
  const capPal = { c: P.cap, C: P.capHi, K: P.capSh, W: P.bone, g: P.creamSh, G: P.cream };
  g.stamp(MUSHROOM_CAP, capPal, ox + tilt, 12 + squash);
  // Musgo no chapéu
  g.dots([[ox + 4 + tilt, 14 + squash], [ox + 5 + tilt, 13 + squash]], P.leafMid).set(ox + 5 + tilt, 14 + squash, P.leaf);
  return g.outline(P.outline);
}

/** Quica no lugar, emburrado. 4 quadros, 0,8 s. */
export function mushroomIdle(): Animation {
  const f: [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 0],
    [-1, 1],
  ];
  return {
    name: 'mushroom_wild_idle',
    label: 'Cogumelo · parado',
    loop: true,
    ...frameInfo(),
    frames: f.map(([sq, t]) => ({ canvas: drawMushroom(sq, t), ms: 200 })),
  };
}

/** Quadro de dano: pisca branco (vale para qualquer inimigo). */
export function hurtFrame(src: PixelCanvas): PixelCanvas {
  return flash(src, P.outline, P.white);
}
