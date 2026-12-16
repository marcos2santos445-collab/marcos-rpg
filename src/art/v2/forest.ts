/**
 * Bosque dos Iniciantes (v2.1, de dia, com influência da Gothicvania):
 * árvores retorcidas, várias camadas de profundidade, raios de luz,
 * chão laranja com pedras e uma faixa de grama viva por cima.
 *
 * Camadas (de trás para a frente): céu → serra distante → mata distante →
 * árvores retorcidas do meio → raios de luz → chão → decoração → moldura.
 * Regra: quanto mais longe, mais azul/roxo e apagado; a trilha onde os
 * personagens pisam é calma (pouco detalhe) para não competir com eles.
 *
 * Tamanho: 200×112. Os personagens pisam na linha y = GROUND_Y.
 */
import { PixelCanvas, seededRandom } from '../pixel';
import { P } from './palette';

export const FOREST_SIZE = { width: 200, height: 112 } as const;
export const GROUND_Y = 97;

interface TreeColors {
  trunk: string;
  trunkSh: string;
  trunkHi?: string;
  leaf: string;
  leafSh: string;
  leafHi?: string;
}

export function beginnerForest(seed = 11): PixelCanvas {
  const W = FOREST_SIZE.width;
  const H = FOREST_SIZE.height;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(seed);

  // ---------------------------------------------------------- céu (faixas com pontilhado)
  const bands: [number, string][] = [
    [0, P.skyTop],
    [16, P.sky],
    [34, P.skyLow],
    [48, P.skyGlow],
  ];
  for (let y = 0; y < 80; y++) {
    let c = bands[0][1];
    for (const [start, color] of bands) if (y >= start) c = color;
    g.span(y, 0, W - 1, c);
    const next = bands.find(([start]) => start > y && start - y <= 2);
    if (next) for (let x = y % 2; x < W; x += 2) g.set(x, y, next[1]);
  }
  // Nuvens altas, chapadas
  for (const [cx, cy, w] of [[40, 12, 26], [128, 8, 34], [176, 20, 18]] as const) cloud(g, cx, cy, w);

  // ---------------------------------------------------------- serra distante
  silhouette(g, W, (x) => 50 - Math.round(Math.sin(x * 0.035 + 1) * 6 + Math.sin(x * 0.09) * 3), 90, P.farHi, P.farHi);

  // ---------------------------------------------------------- mata distante (copas)
  const farTop: number[] = new Array(W).fill(64);
  for (let i = 0; i < 30; i++) {
    const cx = Math.floor(rnd() * (W + 20)) - 10;
    const r = 6 + Math.floor(rnd() * 7);
    const cy = 64 - Math.floor(rnd() * 6);
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || x >= W) continue;
      const top = Math.round(cy - Math.sqrt(r * r - (x - cx) * (x - cx)) * 0.75);
      farTop[x] = Math.min(farTop[x], top);
    }
  }
  silhouette(g, W, (x) => farTop[x], 90, P.far, P.farHi);
  // Troncos finos da mata distante
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(rnd() * W);
    for (let y = farTop[x] + 4; y < 86; y++) g.set(x, y, P.farSh);
  }

  // ---------------------------------------------------------- árvores retorcidas do meio
  const mid: TreeColors = { trunk: P.deep, trunkSh: P.midTreeSh, leaf: P.midTree, leafSh: P.midTreeSh, leafHi: P.midTreeHi };
  const trees: [number, number, number][] = [
    [30, 30, 1],
    [78, 40, -1],
    [118, 28, 1],
    [160, 36, -1],
    [194, 32, 1],
  ];
  for (const [x, top, lean] of trees) twistedTree(g, x, 88, top, lean, mid, rnd, 1);

  // ---------------------------------------------------------- raios de luz (pontilhado diagonal)
  // Só por cima das árvores do meio e da mata (no céu não aparece), bem espaçado.
  const lit = new Set<string>([P.midTree, P.midTreeSh, P.deep, P.far, P.farSh]);
  for (const [start, width] of [[104, 5], [150, 4]] as const) {
    for (let y = 20; y < 87; y++) {
      const x0 = start - Math.floor(y * 0.45);
      for (let k = 0; k < width; k++) {
        const x = x0 + k;
        const here = g.get(x, y);
        if (here && lit.has(here) && (x + y * 3) % 4 === 0) g.set(x, y, here === P.far || here === P.farSh ? P.farHi : P.far);
      }
    }
  }

  // ---------------------------------------------------------- chão
  // Terra laranja com pedras arredondadas (o "piso" do bosque)
  for (let x = 0; x < W; x++) {
    for (let y = 88; y < H; y++) g.set(x, y, y > 106 ? P.soilSh : P.soil);
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(rnd() * W);
    const y = 92 + Math.floor(rnd() * 18);
    const r = 1 + Math.floor(rnd() * 3);
    pebble(g, x, y, r);
  }
  // Trilha mais lisa onde os personagens pisam
  for (let y = 94; y < 103; y++) {
    const inset = y === 94 || y === 102 ? 2 : 0;
    for (let x = 30 + inset; x < W - 4 - inset; x++) g.set(x, y, y === 102 ? P.soilSh : P.soil);
  }
  for (let i = 0; i < 40; i++) g.set(30 + Math.floor(rnd() * (W - 36)), 95 + Math.floor(rnd() * 7), rnd() < 0.5 ? P.soilHi : P.soilSh);

  // Faixa de grama viva (borda serrilhada, como lâminas)
  for (let x = 0; x < W; x++) {
    const base = 88 + Math.round(Math.sin(x * 0.19) * 0.8);
    g.set(x, base, P.leafMid).set(x, base + 1, P.leafSh).set(x, base + 2, P.leafSh);
    if (x % 2 === 0) g.set(x, base + 3, P.soilDk);
    const blade = (x * 7 + Math.floor(x / 3)) % 5;
    if (blade < 3) g.set(x, base - 1, P.leaf);
    if (blade === 0) g.set(x, base - 2, P.leafHi);
    if (blade === 1 && x % 3 === 0) g.set(x, base - 3, P.leafHi);
  }

  // ---------------------------------------------------------- decoração
  log(g, 40, 85);
  bush(g, 92, 88, 7, rnd);
  bush(g, 182, 88, 9, rnd);
  rock(g, 126, 84, 5);
  mushrooms(g, 66, 84);
  mushrooms(g, 150, 84);
  for (let i = 0; i < 22; i++) {
    const x = 18 + Math.floor(rnd() * (W - 20));
    flower(g, x, 84 + Math.floor(rnd() * 3), [P.bone, P.pink, P.gold][i % 3]);
  }
  // Grama da frente (sombra)
  for (let x = 0; x < W; x++) {
    const top = 107 + Math.round(Math.sin(x * 0.3) + Math.sin(x * 0.11));
    for (let y = top; y < H; y++) g.set(x, y, y === top ? P.leafMid : P.leafDk);
    if ((x * 5) % 7 < 3) g.set(x, top - 1, P.leafSh);
  }

  // ---------------------------------------------------------- moldura: árvore retorcida grande à esquerda
  frontTree(g, rnd);
  hangingVines(g, W - 30, rnd);
  return g;
}

/** Preenche de cima (topo(x)) até `bottom`, com uma linha clara no topo. */
function silhouette(g: PixelCanvas, w: number, top: (x: number) => number, bottom: number, c: string, edge: string): void {
  for (let x = 0; x < w; x++) {
    const t = top(x);
    for (let y = t; y < bottom; y++) g.set(x, y, y === t ? edge : c);
  }
}

function cloud(g: PixelCanvas, cx: number, cy: number, w: number): void {
  for (let i = 0; i < w; i++) {
    const x = cx - Math.floor(w / 2) + i;
    const bump = Math.round(Math.sin((i / w) * Math.PI) * 3);
    for (let y = cy - bump; y <= cy + 1; y++) g.set(x, y, y === cy + 1 ? P.skyLow : P.white);
  }
}

/**
 * Árvore retorcida: tronco que serpenteia, raízes abertas, galhos curvos
 * e copas em tufos. `lean` = para que lado o tronco curva.
 */
function twistedTree(
  g: PixelCanvas,
  baseX: number,
  baseY: number,
  topY: number,
  lean: number,
  c: TreeColors,
  rnd: () => number,
  scale: number,
): void {
  const height = baseY - topY;
  const spine: [number, number][] = [];
  for (let y = baseY; y >= topY; y--) {
    const t = (baseY - y) / height; // 0 na base, 1 no topo
    const x = baseX + lean * Math.sin(t * Math.PI * 1.3) * 5 * scale + lean * t * 4 * scale;
    spine.push([x, y]);
  }
  // Tronco (mais grosso embaixo) e raízes
  for (const [x, y] of spine) {
    const t = (baseY - y) / height;
    const half = Math.max(1, Math.round((3.2 - t * 2) * scale));
    for (let dx = -half; dx <= half; dx++) {
      const col = dx >= half - Math.max(1, Math.round(scale * 0.8)) ? c.trunkSh : dx <= -half + 1 && c.trunkHi ? c.trunkHi : c.trunk;
      g.set(Math.round(x) + dx, y, col);
    }
    // Ranhuras da casca
    if (Math.round(y * 1.7) % 5 === 0) g.set(Math.round(x), y, c.trunkSh);
  }
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 6 * scale; i++) {
      const x = baseX + dir * (3 * scale + i);
      const y = baseY - Math.max(0, Math.round(3 * scale - i * 0.6));
      g.set(Math.round(x), y, c.trunkSh).set(Math.round(x), y + 1, c.trunk);
    }
  }
  // Galhos curvos com tufos nas pontas
  const branches = [0.45, 0.62, 0.78, 0.9];
  branches.forEach((at, i) => {
    const [sx, sy] = spine[Math.floor(at * (spine.length - 1))];
    const dir = i % 2 === 0 ? lean : -lean;
    const len = (9 + rnd() * 6) * scale;
    let px = sx;
    let py = sy;
    for (let k = 0; k < len; k++) {
      px += dir;
      py -= k < len * 0.5 ? 0.6 : 0.15;
      g.set(Math.round(px), Math.round(py), c.trunk);
      if (k < len * 0.4) g.set(Math.round(px), Math.round(py) + 1, c.trunkSh);
    }
    tuft(g, px, py - 2 * scale, (5 + rnd() * 3) * scale, c, rnd);
  });
  const [tx, ty] = spine[spine.length - 1];
  tuft(g, tx, ty, 8 * scale, c, rnd);
}

/** Tufo de folhas: vários "caroços" redondos; cada um com luz no alto à direita e sombra embaixo. */
function tuft(g: PixelCanvas, cx: number, cy: number, r: number, c: TreeColors, rnd: () => number): void {
  const blobs: [number, number, number][] = [
    [cx - r * 0.6, cy + r * 0.15, r * 0.65],
    [cx + r * 0.65, cy + r * 0.1, r * 0.7],
    [cx, cy, r * 0.85],
    [cx + r * 0.15, cy - r * 0.45, r * 0.6],
  ];
  for (const [bx, by, br] of blobs) {
    for (let y = Math.floor(by - br); y <= by + br; y++) {
      for (let x = Math.floor(bx - br * 1.15); x <= bx + br * 1.15; x++) {
        const nx = (x - bx) / (br * 1.15);
        const ny = (y - by) / br;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        if (d > 0.8 && rnd() < 0.35) continue;
        let col = c.leaf;
        if (ny > 0.35 || (nx < -0.6 && ny > -0.2)) col = c.leafSh;
        else if (c.leafHi && nx - ny > 0.75 && d < 0.85) col = c.leafHi;
        g.set(x, y, col);
      }
    }
  }
}

/** Árvore grande da frente, na borda esquerda: tronco grosso e ondulado, casca, oco, raízes e um galho com folhas. */
function frontTree(g: PixelCanvas, rnd: () => number): void {
  for (let y = 0; y < 106; y++) {
    const wob = Math.round(Math.sin(y * 0.11) * 2 + Math.sin(y * 0.29));
    const right = 13 + wob + (y > 90 ? Math.round((y - 90) * 0.8) : 0);
    const left = -2 + Math.round(Math.sin(y * 0.07));
    for (let x = left; x <= right; x++) {
      let col: string = P.wood;
      if (x <= left + 3) col = P.woodSh;
      else if (x >= right - 2) col = P.woodHi;
      if ((x * 3 + Math.floor(y / 3)) % 8 === 0 && x < right - 2) col = P.woodSh; // ranhuras
      g.set(x, y, col);
    }
    g.set(right + 1, y, P.outline);
  }
  // Oco no tronco
  g.stamp(['.oo.', 'oKKo', 'oKKo', 'oKKo', '.oo.'], { o: P.woodSh, K: P.soilDk }, 4, 58);
  // Musgo
  for (let y = 20; y < 104; y++) if (rnd() < 0.3) g.set(1 + Math.floor(rnd() * 3), y, P.leafMid);
  // Raízes
  for (const [len, drop] of [[16, 0], [11, 3], [7, 5]] as const) {
    for (let i = 0; i < len; i++) {
      const x = 14 + i;
      const y = 99 + drop + Math.round((i / len) * 4);
      g.set(x, y, P.wood).set(x, y + 1, P.woodSh).set(x, y - 1, P.outline);
    }
  }
  // Galho para a direita, com folhagem em cima (moldura)
  let bx = 12;
  let by = 34;
  for (let i = 0; i < 30; i++) {
    bx += 1;
    by -= i < 14 ? 1 : 0.3;
    const thick = i < 10 ? 2 : 1;
    for (let k = 0; k <= thick; k++) g.set(bx, Math.round(by) + k, k === thick ? P.woodSh : P.wood);
    g.set(bx, Math.round(by) - 1, P.outline);
  }
  const leaves: TreeColors = { trunk: P.wood, trunkSh: P.woodSh, leaf: P.leafMid, leafSh: P.leafSh, leafHi: P.leaf };
  tuft(g, 6, 2, 12, leaves, rnd);
  tuft(g, 30, 4, 10, leaves, rnd);
  tuft(g, 44, 9, 7, leaves, rnd);
}

function hangingVines(g: PixelCanvas, x: number, rnd: () => number): void {
  for (let y = 0; y < 10; y++) {
    for (let xx = x + y * 2; xx < 200; xx++) if (rnd() < 0.85) g.set(xx, y, (xx + y) % 6 === 0 ? P.leafMid : P.leafSh);
  }
  for (const vx of [x + 10, x + 17, x + 24]) {
    const len = 14 + (vx % 9);
    for (let y = 6; y < len; y++) g.set(vx + (Math.floor(y / 4) % 2), y, y === len - 1 ? P.leaf : P.leafSh);
  }
  void rnd;
}

function pebble(g: PixelCanvas, cx: number, cy: number, r: number): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r - 1; x <= r + 1; x++) {
      if ((x / (r + 1)) ** 2 + (y / r) ** 2 > 1) continue;
      const col = y === -r || (y < 0 && x > 0) ? P.soilHi : y === r ? P.soilDk : P.soilSh;
      g.set(cx + x, cy + y, col);
    }
  }
}

function log(g: PixelCanvas, x: number, y: number): void {
  g.stamp(
    [
      '.WWWWWWWWWWWWWw.',
      'oWwwwwwwwwwwwwwb',
      'OoWWWWWWWWWWWWwb',
      'ooWwwwwwwwwwwwwb',
      '.bbbbbbbbbbbbbb.',
    ],
    { W: P.woodHi, w: P.wood, b: P.woodSh, o: P.creamSh, O: P.cream },
    x,
    y,
  );
  g.dots([[x + 6, y - 1], [x + 7, y - 1], [x + 7, y - 2]], P.leafMid);
}

function bush(g: PixelCanvas, cx: number, by: number, r: number, rnd: () => number): void {
  for (let y = by - r; y <= by; y++) {
    for (let x = cx - r - 2; x <= cx + r + 2; x++) {
      const d = ((x - cx) / (r + 2)) ** 2 + ((y - by) / r) ** 2;
      if (d > 1) continue;
      if (d > 0.8 && rnd() < 0.4) continue;
      const lit = x - cx > -2 && y < by - r * 0.4;
      g.set(x, y, lit ? P.leaf : d > 0.6 ? P.leafSh : P.leafMid);
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = cx - r + Math.floor(rnd() * r * 2);
    g.set(x, by - Math.floor(rnd() * r * 0.8), P.leafHi);
  }
}

function rock(g: PixelCanvas, x: number, y: number, s: number): void {
  for (let r = 0; r < s; r++) {
    const w = s * 2 - Math.abs(r - s + 2);
    for (let i = 0; i < w; i++) {
      const xx = x + i - Math.floor(w / 2);
      const c = r === 0 || i > w - 3 ? P.stoneHi : r === s - 1 ? P.stoneDk : P.stone;
      g.set(xx, y + r, c);
    }
  }
  g.dots([[x - 2, y], [x - 1, y]], P.leafMid);
}

function mushrooms(g: PixelCanvas, x: number, y: number): void {
  // Cogumelinhos de cenário: marrons e pequenos, para não serem confundidos com o inimigo.
  g.stamp(['.cc..', 'cCCc.', '.s..c', '.s.cC', '....s'], { c: P.woodSh, C: P.woodHi, s: P.bone }, x, y);
}

function flower(g: PixelCanvas, x: number, y: number, c: string): void {
  g.set(x, y + 1, P.leafSh).set(x, y, c);
}
