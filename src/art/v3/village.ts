/**
 * Região 2: a vila enterrada — AMOSTRA v3 (15/12/2026).
 *
 * Embaixo do Bosque, a vila que a floresta engoliu continua inteira: ruas de
 * pedra, casas com vigas, a capela com o sino. Raízes descem do teto de terra
 * e atravessam os telhados. Não há céu: a luz vem das lamparinas (âmbar) e dos
 * fungos das paredes (azulado).
 *
 * Camadas, de trás para a frente:
 *   1. teto de terra e escuro da caverna, com uma névoa fria ao fundo
 *   2. casas distantes e a capela com o sino
 *   3. raízes que descem do teto e entram nos telhados
 *   4. casas do lado (esquerda com porta, janela acesa e lamparina; direita com o telhado rompido)
 *   5. rua de pedra (onde se luta), com musgo nas frestas
 *   6. luz das lamparinas e dos fungos, poeira no ar
 *   7. moldura da frente (raiz grossa à esquerda, entulho e barril quebrado à direita) e vinheta
 * Mesmo quadro do Bosque: 320×180, pés na linha y 152, caminho da luta livre.
 */
import { PixelCanvas, seededRandom } from '../pixel';
import { FIGHT_LANE, FOREST3_SIZE } from './forest';
import { c, darken, lighten } from './palette';

type Rnd = () => number;

/** Onde a rua começa (o pé das casas). */
export const VILLAGE_STREET_TOP = 126;

/** Lamparinas acesas: [x, y, raio da luz]. */
const LAMPS: readonly [number, number, number][] = [
  [62, 92, 34],
  [292, 86, 26],
];

export function buriedVillage(variant = 1): PixelCanvas {
  const W = FOREST3_SIZE.width;
  const H = FOREST3_SIZE.height;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(53);
  const detail = seededRandom(100 + variant * 17);

  cave(g, W, rnd);
  farHouses(g, rnd);
  chapel(g, 186);
  ceilingRoots(g, W, rnd);
  leftHouse(g);
  rightHouse(g, W);
  street(g, W, H, rnd);
  for (const [x, y, r] of LAMPS) lampLight(g, x, y, r);
  lantern(g, LAMPS[0][0], LAMPS[0][1]);
  lampPost(g, LAMPS[1][0], LAMPS[1][1]);
  fungi(g, detail);
  dust(g, detail);
  frontRoot(g, H);
  rubble(g, detail);
  vignette(g, W, H);
  return g;
}

// ------------------------------------------------------------------ ajudantes

/** Raiz curva (Bezier de 3 pontos) que afina de w0 para w1; a cor depende do lado e do ponto. */
function rootPath(
  g: PixelCanvas,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  w0: number,
  w1: number,
  col: (side: number, t: number) => string,
): void {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const n = Math.max(2, Math.ceil(len * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const w = Math.max(1, Math.round(w0 + (w1 - w0) * t));
    for (let k = -Math.floor(w / 2); k <= Math.floor((w - 1) / 2); k++) {
      g.set(Math.round(x + k), Math.round(y), col(k < 0 ? -1 : k > 0 ? 1 : 0, t));
    }
  }
}

const rootCol = (dark: number) => (side: number) =>
  side < 0 ? c('bark', Math.max(0, dark - 1)) : side > 0 ? c('bark', Math.min(5, dark + 1)) : c('bark', dark);

/** Pinta só onde já há um tom escuro (para halos de luz não cobrirem o que é claro). */
function isDark(col: string | null): boolean {
  return col === null || [c('stone', 0), c('stone', 1), c('stone', 2), c('ink', 0), c('ink', 1), c('ink', 2), c('dirt', 0), c('dirt', 1), c('bark', 0), c('bark', 1)].includes(col);
}

const inLane = (x: number, y: number) => x >= FIGHT_LANE.x0 && x <= FIGHT_LANE.x1 && y >= FIGHT_LANE.y0 && y <= FIGHT_LANE.y1;

// ------------------------------------------------------------------ 1. teto e caverna

function cave(g: PixelCanvas, W: number, rnd: Rnd): void {
  // Borda de baixo do teto de terra, irregular (torrões pendurados).
  const edge: number[] = [];
  let e = 22;
  for (let x = 0; x < W; x++) {
    e += (rnd() - 0.5) * 2.4;
    e = Math.max(16, Math.min(30, e));
    edge.push(Math.round(e + (x % 23 < 3 ? 3 : 0)));
  }
  for (let y = 0; y < VILLAGE_STREET_TOP; y++) {
    for (let x = 0; x < W; x++) {
      if (y < edge[x]) {
        const deep = y < edge[x] - 6;
        g.set(x, y, deep ? ((x * 7 + y * 3) % 11 === 0 ? c('dirt', 1) : c('dirt', 0)) : (x + y) % 3 === 0 ? c('dirt', 2) : c('dirt', 1));
      } else if (y === edge[x]) {
        g.set(x, y, c('ink', 1));
      } else {
        // Escuro da caverna; mais para baixo, uma névoa fria (pedra 1 pontilhada).
        const fog = y > 92 ? ((x + y) % 2 === 0 ? c('stone', 1) : c('stone', 0)) : y > 70 && (x + y) % 4 === 0 ? c('stone', 1) : c('stone', 0);
        g.set(x, y, fog);
      }
    }
  }
  // Pedrinhas e raizinhas presas no teto
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rnd() * W);
    const y = Math.floor(rnd() * 16);
    g.set(x, y, rnd() < 0.5 ? c('stone', 3) : c('bark', 2));
  }
}

// ------------------------------------------------------------------ 2. casas do fundo e capela

/** Casa distante: parede de pedra apagada, vigas, telhado em ponta e janelas escuras (algumas acesas). */
function farHouse(g: PixelCanvas, x0: number, w: number, h: number, lit: boolean, rnd: Rnd): void {
  const base = VILLAGE_STREET_TOP;
  const top = base - h;
  for (let y = top; y < base; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const mortar = (y - top) % 5 === 4 || (x - x0 + ((Math.floor((y - top) / 5) % 2) * 3)) % 7 === 0;
      g.set(x, y, mortar ? c('stone', 1) : c('stone', 2));
    }
  }
  // Vigas (enxaimel) na metade de cima
  for (const x of [x0, x0 + Math.floor(w / 2), x0 + w - 1]) for (let y = top; y < top + Math.floor(h / 2); y++) g.set(x, y, c('bark', 1));
  g.span(top + Math.floor(h / 2), x0, x0 + w - 1, c('bark', 1));
  // Telhado em ponta, com telhas faltando
  const peak = Math.floor(w / 2) + 3;
  for (let i = 0; i < peak; i++) {
    const y = top - 1 - i;
    const xa = x0 - 2 + i;
    const xb = x0 + w + 1 - i;
    if (xa > xb) break;
    for (let x = xa; x <= xb; x++) {
      const hole = rnd() < 0.07;
      g.set(x, y, hole ? c('stone', 0) : (x + i) % 3 === 0 ? c('dirt', 1) : c('dirt', 2));
    }
    g.set(xa, y, c('ink', 1)).set(xb, y, c('ink', 1));
  }
  // Janela (acesa ou escura) e porta
  const wx = x0 + 3;
  const wy = top + 4;
  g.rect(wx, wy, 4, 4, lit ? c('lamp', 2) : c('ink', 0));
  if (lit) g.set(wx + 1, wy + 1, c('lamp', 3)).set(wx + 2, wy + 1, c('lamp', 3));
  g.span(wy + 2, wx, wx + 3, c('bark', 1)).set(wx + 2, wy, c('bark', 1)).set(wx + 2, wy + 3, c('bark', 1));
  const dx = x0 + w - 8;
  g.rect(dx, base - 9, 5, 9, c('ink', 0));
  g.span(base - 10, dx - 1, dx + 5, c('stone', 3));
}

function farHouses(g: PixelCanvas, rnd: Rnd): void {
  for (const [x, w, h, lit] of [
    [74, 26, 30, false],
    [104, 22, 24, true],
    [130, 28, 34, false],
    [226, 24, 28, true],
    [252, 20, 22, false],
  ] as const) {
    farHouse(g, x, w, h, lit, rnd);
  }
}

/** Capela: nave de pedra e torre com o sino de bronze, mais alta que as casas. */
function chapel(g: PixelCanvas, x0: number): void {
  const base = VILLAGE_STREET_TOP;
  // Nave
  const w = 36;
  const top = base - 34;
  for (let y = top; y < base; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const row = Math.floor((y - top) / 4);
      const mortar = (y - top) % 4 === 3 || (x - x0 + (row % 2) * 4) % 8 === 0;
      g.set(x, y, mortar ? c('stone', 1) : x > x0 + w - 6 ? c('stone', 3) : c('stone', 2));
    }
  }
  // Porta em arco
  for (let y = base - 14; y < base; y++) {
    const half = y < base - 11 ? Math.round(Math.sqrt(Math.max(0, 9 - (base - 11 - y) ** 2))) : 3;
    g.span(y, x0 + 15 - half, x0 + 15 + half, c('ink', 0));
  }
  // Rosácea (janela redonda) apagada
  g.stamp(['.oo.', 'oabo', 'obao', '.oo.'], { o: c('stone', 3), a: c('glow', 0), b: c('ink', 0) }, x0 + 13, top + 6);
  // Telhado da nave
  for (let i = 0; i < 12; i++) g.span(top - 1 - i, x0 - 2 + i * 2, x0 + w + 1 - i * 2, i % 2 ? c('dirt', 1) : c('dirt', 2));
  // Torre
  const tx = x0 + w - 4;
  const tw = 16;
  const tt = base - 82;
  for (let y = tt; y < base - 30; y++) {
    for (let x = tx; x < tx + tw; x++) {
      const mortar = (y - tt) % 4 === 3 || (x - tx + (Math.floor((y - tt) / 4) % 2) * 3) % 6 === 0;
      g.set(x, y, mortar ? c('stone', 1) : x > tx + tw - 4 ? c('stone', 3) : c('stone', 2));
    }
  }
  // Abertura do sino e o sino de bronze (velho, com um brilho de lamparina)
  g.rect(tx + 4, tt + 6, 8, 11, c('ink', 0));
  g.stamp(
    ['..oo..', '.oabo.', '.oabbo', 'oaabbo', 'oaaabo', 'oooooo', '..ll..'],
    { o: c('ink', 1), a: c('trim', 0), b: c('trim', 1), l: c('lamp', 2) },
    tx + 5,
    tt + 8,
  );
  g.set(tx + 8, tt + 10, c('lamp', 4));
  // Telhado pontudo da torre, torto
  for (let i = 0; i < 14; i++) {
    const half = Math.max(0, 9 - Math.floor(i * 0.7));
    g.span(tt - 1 - i, tx + 7 - half + (i > 9 ? 1 : 0), tx + 8 + half + (i > 9 ? 1 : 0), i % 3 === 0 ? c('dirt', 1) : c('dirt', 2));
  }
}

// ------------------------------------------------------------------ 3. raízes do teto

function ceilingRoots(g: PixelCanvas, W: number, rnd: Rnd): void {
  // Raízes grossas que descem e entram nos telhados
  const big: [number, number, number, number, number][] = [
    // x de cima, x do meio, y do meio, x de baixo, y de baixo
    [96, 88, 40, 90, 74],
    [150, 160, 46, 150, 88],
    [204, 212, 30, 200, 42],
    [246, 236, 50, 240, 96],
  ];
  for (const [xa, xm, ym, xb, yb] of big) {
    rootPath(g, [xa, 10], [xm, ym], [xb, yb], 5, 2, rootCol(2));
  }
  // Raizinhas finas penduradas, balançando no ar
  for (let i = 0; i < 26; i++) {
    const x = 70 + Math.floor(rnd() * (W - 110));
    const len = 8 + Math.floor(rnd() * 26);
    const y0 = 18 + Math.floor(rnd() * 8);
    rootPath(g, [x, y0], [x + (rnd() - 0.5) * 8, y0 + len / 2], [x + (rnd() - 0.5) * 6, y0 + len], 1, 1, () => (rnd() < 0.3 ? c('bark', 3) : c('bark', 2)));
  }
}

// ------------------------------------------------------------------ 4. casas do lado

function stoneWall(g: PixelCanvas, x0: number, x1: number, y0: number, y1: number, lightSide: 'left' | 'right'): void {
  for (let y = y0; y < y1; y++) {
    const row = Math.floor((y - y0) / 6);
    for (let x = x0; x <= x1; x++) {
      const bx = (x - x0 + (row % 2) * 5) % 10;
      const mortar = (y - y0) % 6 === 5 || bx === 0;
      const edgeLight = (lightSide === 'right' && bx === 9) || (y - y0) % 6 === 0;
      g.set(x, y, mortar ? c('stone', 1) : edgeLight ? c('stone', 4) : (x * 3 + y) % 13 === 0 ? c('stone', 2) : c('stone', 3));
    }
  }
}

/** Casa da esquerda: porta entreaberta, janela acesa e a lamparina pendurada. */
function leftHouse(g: PixelCanvas): void {
  const base = VILLAGE_STREET_TOP + 2;
  stoneWall(g, 0, 56, 52, base, 'right');
  // Vigas
  for (let y = 52; y < base; y++) g.set(56, y, c('bark', 2)).set(55, y, c('bark', 1));
  g.span(52, 0, 58, c('bark', 2));
  g.span(53, 0, 58, c('bark', 1));
  g.span(74, 0, 56, c('bark', 2));
  // Beiral do telhado, quebrado
  for (let i = 0; i < 8; i++) g.span(51 - i, 0, 62 - i * 3, i % 2 ? c('dirt', 1) : c('dirt', 2));
  g.span(51, 59, 62, c('ink', 1));
  // Porta entreaberta (escuro lá dentro)
  g.rect(18, 96, 15, base - 96, c('ink', 0));
  for (let y = 96; y < base; y++) g.set(31, y, c('wood', 2)).set(32, y, c('wood', 3)).set(33, y, c('wood', 1));
  g.span(95, 17, 34, c('stone', 5));
  g.set(30, 112, c('lamp', 1));
  // Janela acesa
  g.rect(40, 80, 12, 11, c('lamp', 3));
  for (let y = 81; y < 90; y++) for (let x = 41; x < 51; x++) if ((x + y) % 3 === 0) g.set(x, y, c('lamp', 4));
  g.span(85, 40, 51, c('bark', 1));
  for (let y = 80; y < 91; y++) g.set(45, y, c('bark', 1));
  g.span(79, 39, 52, c('bark', 2));
  g.span(91, 39, 52, c('stone', 5));
  // Suporte da lamparina
  g.span(84, 56, 63, c('ink', 1));
  g.set(62, 85, c('ink', 1)).set(62, 86, c('ink', 1));
}

/** Lamparina de ferro pendurada, acesa. */
function lantern(g: PixelCanvas, x: number, y: number): void {
  g.stamp(
    ['.ooo.', 'oaaao', 'obcbo', 'obcbo', 'oaaao', '.ooo.'],
    { o: c('ink', 1), a: c('stone', 3), b: c('lamp', 4), c: c('lamp', 5) },
    x - 2,
    y - 3,
  );
}

/** Poste com lamparina, do lado direito. */
function lampPost(g: PixelCanvas, x: number, y: number): void {
  for (let yy = y + 3; yy < VILLAGE_STREET_TOP + 6; yy++) g.set(x, yy, c('ink', 1)).set(x + 1, yy, c('stone', 2));
  lantern(g, x, y);
}

/** Casa da direita: o telhado rompido por uma raiz grossa que desce do teto. */
function rightHouse(g: PixelCanvas, W: number): void {
  const base = VILLAGE_STREET_TOP + 2;
  stoneWall(g, 268, W - 1, 60, base, 'left');
  for (let y = 60; y < base; y++) g.set(268, y, c('bark', 2)).set(269, y, c('bark', 1));
  g.span(60, 266, W - 1, c('bark', 2));
  // Telhado afundado
  for (let i = 0; i < 9; i++) g.span(59 - i, 262 + i * 2 + (i > 4 ? 6 : 0), W - 1, i % 2 ? c('dirt', 1) : c('dirt', 2));
  // Janela escura com a moldura torta
  g.rect(282, 84, 12, 12, c('ink', 0));
  g.span(83, 281, 294, c('bark', 2));
  g.span(96, 281, 295, c('stone', 5));
  // Raiz grossa que entra pelo telhado e desce pela parede até a rua
  rootPath(g, [300, 8], [282, 44], [296, 70], 9, 6, rootCol(2));
  rootPath(g, [296, 70], [306, 100], [300, VILLAGE_STREET_TOP + 4], 6, 4, rootCol(2));
  rootPath(g, [298, 72], [276, 78], [272, 92], 3, 1, rootCol(3));
}

// ------------------------------------------------------------------ 5. rua de pedra

function street(g: PixelCanvas, W: number, H: number, rnd: Rnd): void {
  // Meio-fio na beira das casas
  g.span(VILLAGE_STREET_TOP, 0, W - 1, c('stone', 4));
  g.span(VILLAGE_STREET_TOP + 1, 0, W - 1, c('stone', 2));
  let y = VILLAGE_STREET_TOP + 2;
  let row = 0;
  while (y < H) {
    // As pedras ficam maiores perto da "câmera"
    const h = Math.min(8, 3 + Math.floor((y - VILLAGE_STREET_TOP) / 9));
    let x = -((row * 7) % 11);
    while (x < W) {
      // Pedras gastas e irregulares: largura variada, cantos arredondados, algumas afundadas
      const w = h + 2 + Math.floor(rnd() * (h + 3));
      const sunk = rnd() < 0.2;
      for (let yy = y; yy < Math.min(H, y + h); yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
          const mortar = yy === y + h - 1 || xx === x + w - 1;
          const corner = (xx === x || xx === x + w - 2) && (yy === y || yy === y + h - 2);
          let col: string = sunk ? c('stone', 1) : c('stone', 2);
          if (mortar || corner) col = (xx + yy) % 5 === 0 ? c('moss', 1) : c('dirt', 1);
          else if (yy === y && !sunk) col = c('stone', 3);
          else if (xx === x && !sunk && (xx + yy) % 2 === 0) col = c('stone', 3);
          g.set(xx, yy, col);
        }
      }
      x += w;
    }
    y += h;
    row++;
  }
  // Terra que desceu do teto e cobriu partes da rua
  for (let i = 0; i < 9; i++) {
    const px = Math.floor(rnd() * W);
    const py = VILLAGE_STREET_TOP + 4 + Math.floor(rnd() * (H - VILLAGE_STREET_TOP - 4));
    const r = 5 + Math.floor(rnd() * 9);
    for (let yy = py - 2; yy <= py + 2; yy++) {
      for (let xx = px - r; xx <= px + r; xx++) {
        const d = ((xx - px) / r) ** 2 + ((yy - py) / 2.5) ** 2;
        if (d > 1 || (d > 0.6 && (xx + yy) % 2 === 0)) continue;
        g.set(xx, yy, (xx * 5 + yy) % 7 === 0 ? c('dirt', 3) : c('dirt', 2));
      }
    }
  }
  // Tufos de musgo nas frestas (fora do caminho da luta ficam maiores)
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * W);
    const yy = VILLAGE_STREET_TOP + 3 + Math.floor(rnd() * (H - VILLAGE_STREET_TOP - 3));
    if (g.get(x, yy) !== c('dirt', 1)) continue;
    g.set(x, yy, c('moss', 2));
    if (!inLane(x, yy)) g.set(x, yy - 1, c('moss', 3));
  }
}

// ------------------------------------------------------------------ 6. luz e poeira

/** Luz âmbar: clareia em volta da lamparina (paredes e rua) e acende um halo no escuro. */
function lampLight(g: PixelCanvas, lx: number, ly: number, r: number): void {
  for (let y = Math.max(0, ly - r); y < Math.min(g.height, ly + r * 2); y++) {
    for (let x = Math.max(0, lx - r * 1.6); x < Math.min(g.width, lx + r * 1.6); x++) {
      // Elipse mais larga embaixo (a luz se espalha na rua)
      const below = y > ly;
      const d = ((x - lx) / (r * (below ? 1.6 : 1))) ** 2 + ((y - ly) / (r * (below ? 1.9 : 1))) ** 2;
      if (d > 1) continue;
      const here = g.get(Math.round(x), y);
      if (!here) continue;
      const steps = d < 0.25 ? 2 : d < 0.6 || (Math.round(x) + y) % 2 === 0 ? 1 : 0;
      if (steps) g.set(Math.round(x), y, lighten(here, steps));
    }
  }
  // Halo âmbar bem perto da chama, só onde está escuro
  for (let y = ly - 8; y <= ly + 8; y++) {
    for (let x = lx - 8; x <= lx + 8; x++) {
      const d = Math.hypot(x - lx, y - ly);
      if (d < 4 || d > 8 || !isDark(g.get(x, y))) continue;
      if ((x + y) % 2 === 0) g.set(x, y, d < 6 ? c('lamp', 1) : c('lamp', 0));
    }
  }
}

/** Fungos azulados nas paredes e raízes, com um halo frio. */
function fungi(g: PixelCanvas, rnd: Rnd): void {
  const spots: [number, number][] = [
    [8, 118], [12, 70], [36, 60], [276, 104], [312, 114], [86, 114], [150, 108], [240, 112], [204, 118], [118, 118], [298, 100],
  ];
  for (const [x0, y0] of spots) {
    const x = x0 + Math.floor(rnd() * 3) - 1;
    const y = y0 + Math.floor(rnd() * 3) - 1;
    // Halo frio no escuro em volta
    for (let yy = y - 5; yy <= y + 5; yy++) {
      for (let xx = x - 6; xx <= x + 6; xx++) {
        const d = Math.hypot(xx - x, (yy - y) * 1.2);
        if (d < 2 || d > 6 || !isDark(g.get(xx, yy))) continue;
        if ((xx + yy) % 2 === 0) g.set(xx, yy, d < 4 ? c('glow', 1) : c('glow', 0));
      }
    }
    // Três chapeuzinhos com brilho
    g.stamp(['.ab..', 'abcb.', '.d.ab', '.d.bc', '...d.'], { a: c('glow', 3), b: c('glow', 4), c: c('glow', 5), d: c('glow', 2) }, x - 2, y - 2);
  }
}

/** Poeira dourada boiando na luz das lamparinas. */
function dust(g: PixelCanvas, rnd: Rnd): void {
  for (const [lx, ly, r] of LAMPS) {
    for (let i = 0; i < 10; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 6 + rnd() * r * 0.8;
      const x = Math.round(lx + Math.cos(a) * d);
      const y = Math.round(ly + Math.sin(a) * d * 0.8);
      if (y < 30 || inLane(x, y)) continue;
      g.set(x, y, rnd() < 0.5 ? c('lamp', 4) : c('lamp', 5));
    }
  }
}

// ------------------------------------------------------------------ 7. moldura da frente

/** Raiz grossa e escura na beira esquerda, descendo do teto até se espalhar na rua. */
function frontRoot(g: PixelCanvas, H: number): void {
  const dark = (side: number) => (side > 0 ? c('bark', 2) : side < 0 ? c('bark', 0) : c('bark', 1));
  rootPath(g, [6, 0], [16, 70], [8, H], 12, 9, dark);
  rootPath(g, [10, 150], [26, 160], [44, H], 5, 2, dark);
  rootPath(g, [12, 120], [30, 128], [40, 142], 4, 1, dark);
  // Fungos na raiz da frente
  g.stamp(['ab', 'bc'], { a: c('glow', 3), b: c('glow', 4), c: c('glow', 5) }, 16, 96);
}

/** Entulho no canto direito: pedras soltas, um barril partido e uma telha. */
function rubble(g: PixelCanvas, rnd: Rnd): void {
  // Barril partido
  const bx = 284;
  const by = 166;
  for (let y = by - 12; y <= by; y++) {
    const bulge = y > by - 9 && y < by - 3 ? 1 : 0;
    for (let x = bx - 6 - bulge; x <= bx + 6 + bulge; x++) {
      if (y < by - 8 && x > bx + 1 - (by - 8 - y)) continue; // a parte de cima quebrada
      const hoop = y === by - 2 || y === by - 9;
      g.set(x, y, hoop ? c('stone', 2) : x < bx - 3 ? c('wood', 1) : x > bx + 3 ? c('wood', 3) : c('wood', 2));
    }
  }
  // Pedras soltas
  for (const [x, y, r] of [[266, 172, 4], [306, 160, 5], [300, 175, 3]] as const) {
    for (let yy = y - r; yy <= y; yy++) {
      for (let xx = x - r - 1; xx <= x + r + 1; xx++) {
        const d = ((xx - x) / (r + 1)) ** 2 + ((yy - y) / r) ** 2;
        if (d > 1) continue;
        g.set(xx, yy, d > 0.7 ? c('ink', 2) : xx > x ? c('stone', 4) : c('stone', 3));
      }
    }
  }
  // Telha caída
  g.stamp(['.aab', 'aabb', 'oooo'], { a: c('fungus', 1), b: c('fungus', 2), o: c('ink', 2) }, 274 + Math.floor(rnd() * 4), 176);
}

function vignette(g: PixelCanvas, W: number, H: number): void {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x - W / 2) / (W / 2);
      const ny = (y - H * 0.6) / (H * 0.6);
      const d = nx * nx * 0.8 + ny * ny;
      const here = g.get(x, y);
      if (!here || d < 0.65) continue;
      const steps = d > 1.1 ? 2 : d > 0.85 || (x + y) % 2 === 0 ? 1 : 0;
      if (steps) g.set(x, y, darken(here, steps));
    }
  }
}
