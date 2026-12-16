/**
 * Trecho do Bosque dos Iniciantes — AMOSTRA v3.
 *
 * Mata fechada de dia: quase não se vê o céu, a luz entra em manchas pela copa.
 * Camadas, de trás para a frente:
 *   1. fundo verde-escuro com névoa (mais claro perto do "horizonte")
 *   2. troncos distantes apagados
 *   3. copa escura com frestas de luz
 *   4. troncos do meio (casca, musgo pendurado, fungos, raízes)
 *   5. folhagem baixa e riacho
 *   6. chão de terra com tufos de grama e manchas de sol (onde a luta acontece)
 *   7. moldura da frente (árvore grande à esquerda, raízes, grama escura) e vinheta
 * Tudo determinístico (mesma semente = mesmo desenho).
 */
import { PixelCanvas, seededRandom } from '../pixel';
import { c, darken, lighten } from './palette';

export const FOREST3_SIZE = { width: 320, height: 180 } as const;
/** Linha onde os pés dos personagens tocam o chão. */
export const GROUND3_Y = 152;

type Rnd = () => number;

export function deepForest(seed = 7): PixelCanvas {
  const W = FOREST3_SIZE.width;
  const H = FOREST3_SIZE.height;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(seed);

  backdrop(g, W, rnd);
  for (let i = 0; i < 16; i++) farTrunk(g, 8 + i * 20 + Math.floor(rnd() * 12), 3 + Math.floor(rnd() * 5), rnd);
  canopy(g, W, rnd);
  for (const [x, w] of [[96, 12], [178, 16], [250, 10]] as const) midTree(g, x, w, rnd);
  undergrowth(g, W, rnd);
  stream(g, W, rnd);
  ground(g, W, H, rnd);
  sunPatches(g);
  frontTree(g, rnd);
  rightTree(g, W, rnd);
  frontGrass(g, W, H, rnd);
  fireflies(g, rnd);
  vignette(g, W, H);
  return g;
}

// ------------------------------------------------------------------ camadas

function backdrop(g: PixelCanvas, W: number, rnd: Rnd): void {
  // Faixas: escuro no alto (copa), névoa mais clara perto do chão distante.
  const bands: [number, string][] = [
    [0, c('forest', 1)],
    [30, c('forest', 2)],
    [62, c('haze', 0)],
    [86, c('haze', 1)],
    [104, c('haze', 2)],
  ];
  for (let y = 0; y < 128; y++) {
    let col = bands[0][1];
    let next = col;
    let t = 0;
    for (let i = 0; i < bands.length; i++) {
      if (y >= bands[i][0]) {
        col = bands[i][1];
        next = bands[i + 1]?.[1] ?? col;
        const end = bands[i + 1]?.[0] ?? 128;
        t = (y - bands[i][0]) / (end - bands[i][0]);
      }
    }
    for (let x = 0; x < W; x++) {
      // Pontilhado ordenado na transição entre faixas
      const dither = t > 0.66 && (x + y) % 2 === 0;
      g.set(x, y, dither ? next : col);
    }
  }
  // Frestas de luz no alto: manchas irregulares (céu visto por entre as folhas)
  for (let i = 0; i < 7; i++) {
    const cx = 20 + Math.floor(rnd() * (W - 40));
    const cy = 6 + Math.floor(rnd() * 16);
    for (let k = 0; k < 14; k++) {
      const x = cx + Math.floor(rnd() * 9) - 4;
      const y = cy + Math.floor(rnd() * 5) - 2;
      g.set(x, y, k < 4 ? c('haze', 4) : c('haze', 3));
    }
  }
  // Névoa clara logo acima do riacho (separa o fundo da frente)
  for (let y = 108; y < 124; y++) {
    for (let x = 0; x < W; x++) {
      if ((x + y) % 2 === 0 || y > 114) {
        const here = g.get(x, y);
        if (here) g.set(x, y, lighten(here));
      }
    }
  }
}

function farTrunk(g: PixelCanvas, x: number, w: number, rnd: Rnd): void {
  const lean = (rnd() - 0.5) * 0.08;
  for (let y = 10; y < 124; y++) {
    const xx = Math.round(x + (y - 10) * lean);
    const flare = y > 112 ? Math.floor((y - 112) / 3) : 0;
    for (let k = -flare; k < w + flare; k++) {
      const col = k === w - 1 + flare ? c('haze', 2) : y > 96 ? c('haze', 1) : c('forest', 3);
      g.set(xx + k, y, col);
    }
  }
}

interface CanopyLook {
  /** Profundidade mínima e variação das massas de folha (padrão 18 e 26). */
  depth?: [number, number];
  /** Trecho sem copa (clareira), em x. */
  gap?: [number, number];
}

function canopy(g: PixelCanvas, W: number, rnd: Rnd, look: CanopyLook = {}): void {
  const [dMin, dRange] = look.depth ?? [18, 26];
  // Massa de folhas escuras penduradas no alto, com bordas recortadas
  for (let x = -10; x < W + 10; x += 7) {
    let depth = dMin + Math.floor(rnd() * dRange);
    const r = 6 + Math.floor(rnd() * 6);
    if (look.gap && x > look.gap[0] && x < look.gap[1]) depth = Math.min(depth, 4 + Math.floor(Math.abs(x - (look.gap[0] + look.gap[1]) / 2) / 6));
    blob(g, x, depth, r + 3, r, (dx, dy) => (dy < -r * 0.3 && dx > 0 ? c('forest', 3) : dy > r * 0.4 ? c('forest', 0) : c('forest', 2)), rnd);
    // Pontas de folha caindo (tufos irregulares)
    for (let k = 0; k < 3; k++) {
      const lx = x - r + Math.floor(rnd() * r * 2);
      const len = 1 + Math.floor(rnd() * 4);
      for (let i = 0; i < len; i++) g.set(lx + (i % 2), depth + r - 1 + i, i === len - 1 ? c('forest', 3) : c('forest', 1));
    }
  }
  // Textura de folhas: pontinhos claros na parte de cima das massas
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(rnd() * W);
    const y = Math.floor(rnd() * 56);
    const here = g.get(x, y);
    if (here === c('forest', 2) || here === c('forest', 3)) g.set(x, y, lighten(here)).set(x + 1, y + 1, darken(here));
  }
  // Galhos atravessando a copa
  for (let i = 0; i < 5; i++) {
    let bx = Math.floor(rnd() * W);
    let by = 8 + Math.floor(rnd() * 20);
    const dir = rnd() < 0.5 ? -1 : 1;
    for (let s = 0; s < 40; s++) {
      bx += dir;
      if (rnd() < 0.35) by += rnd() < 0.5 ? 1 : -1;
      g.set(bx, by, c('bark', 1)).set(bx, by + 1, c('bark', 0));
    }
  }
}

function midTree(g: PixelCanvas, x0: number, w: number, rnd: Rnd): void {
  const base = 132;
  for (let y = 0; y < base; y++) {
    const wob = Math.round(Math.sin(y * 0.07 + x0) * 1.5);
    const flare = y > base - 16 ? Math.floor(((y - (base - 16)) ** 1.6) / 4) : 0;
    const left = x0 + wob - flare;
    const right = x0 + wob + w + flare;
    for (let x = left; x <= right; x++) {
      const u = (x - left) / Math.max(1, right - left);
      let col: string = u < 0.22 ? c('bark', 1) : u > 0.8 ? c('bark', 3) : c('bark', 2);
      // Sulcos verticais da casca
      if ((x * 7 + Math.floor(y / 5) * 3) % 9 === 0 && u > 0.2 && u < 0.85) col = c('bark', 1);
      if (u > 0.9 && (y + x) % 3 !== 0) col = c('bark', 4);
      g.set(x, y, col);
    }
    // Musgo na face de trás (esquerda) do tronco
    if (y > 20 && rnd() < 0.5) g.set(left + Math.floor(rnd() * 3), y, rnd() < 0.5 ? c('moss', 1) : c('moss', 2));
  }
  // Raízes que se espalham
  for (const dir of [-1, 1]) {
    for (let r = 0; r < 2; r++) {
      let rx = dir < 0 ? x0 - 6 : x0 + w + 6;
      let ry = base - 6 + r * 3;
      for (let s = 0; s < 14 + r * 4; s++) {
        rx += dir;
        if (s % 3 === 0) ry += 1;
        g.set(rx, ry, c('bark', 2)).set(rx, ry + 1, c('bark', 1)).set(rx, ry - 1, c('bark', 3));
      }
    }
  }
  // Musgo pendurado dos galhos
  for (let k = 0; k < 6; k++) {
    const mx = x0 - 6 + Math.floor(rnd() * (w + 12));
    const my = 26 + Math.floor(rnd() * 30);
    const len = 8 + Math.floor(rnd() * 18);
    for (let i = 0; i < len; i++) {
      const sx = mx + Math.round(Math.sin(i * 0.5) * 0.8);
      g.set(sx, my + i, i < len - 3 ? c('moss', 2) : c('moss', 1));
      if (i % 3 === 0) g.set(sx + 1, my + i, c('moss', 3));
    }
  }
  // Fungos de prateleira no tronco (acento quente)
  for (let k = 0; k < 3; k++) {
    const fy = 70 + k * 9 + Math.floor(rnd() * 5);
    const fx = x0 + w - 1 + Math.round(Math.sin(fy * 0.07 + x0) * 1.5);
    g.span(fy, fx, fx + 4 - k, c('fungus', 3)).span(fy + 1, fx, fx + 3 - k, c('fungus', 2)).set(fx + 1, fy - 1, c('fungus', 4));
  }
}

function undergrowth(g: PixelCanvas, W: number, rnd: Rnd): void {
  // Samambaias e arbustos escuros atrás do riacho
  for (let x = -4; x < W + 4; x += 5) {
    const h = 6 + Math.floor(rnd() * 10);
    const cy = 124 - Math.floor(rnd() * 4);
    fern(g, x, cy, h, rnd);
  }
}

function fern(g: PixelCanvas, x: number, baseY: number, h: number, rnd: Rnd): void {
  for (let i = 0; i < h; i++) {
    const y = baseY - i;
    const lean = Math.round((i * i) / (h * 3));
    const leaf = Math.max(1, Math.round((h - i) / 3));
    const tone = i > h * 0.6 ? c('forest', 5) : i > h * 0.3 ? c('forest', 4) : c('forest', 3);
    g.set(x + lean, y, tone);
    if (i % 2 === 0) {
      for (let k = 1; k <= leaf; k++) {
        g.set(x + lean + k, y + (k > 1 ? 1 : 0), tone);
        g.set(x + lean - k, y + (k > 1 ? 1 : 0), darken(tone));
      }
    }
  }
  if (rnd() < 0.3) g.set(x, baseY - h, c('forest', 6));
}

interface StreamLook {
  /** Linha de cima e de baixo da água (padrão 124 e 134). */
  top?: number;
  bottom?: number;
  /** Rampa da água: riacho ('water') ou lago de gosma ('slime'). */
  ramp?: 'water' | 'slime';
}

function stream(g: PixelCanvas, W: number, rnd: Rnd, look: StreamLook = {}): void {
  const t0 = look.top ?? 124;
  const b0 = look.bottom ?? 134;
  const ramp = look.ramp ?? 'water';
  for (let x = 0; x < W; x++) {
    const top = t0 + Math.round(Math.sin(x * 0.03) * 2 + Math.sin(x * 0.11));
    const bottom = b0 + Math.round(Math.sin(x * 0.05 + 1) * 2);
    for (let y = top; y <= bottom; y++) {
      let col: string = y < top + 2 ? c(ramp, 1) : c(ramp, 2);
      if (y === top) col = c('dirt', 1);
      g.set(x, y, col);
    }
    // Reflexos em traços horizontais
    if (rnd() < 0.18) {
      const ry = top + 3 + Math.floor(rnd() * Math.max(1, bottom - top - 4));
      const len = 2 + Math.floor(rnd() * 5);
      g.span(ry, x, x + len, c(ramp, 3));
      if (rnd() < 0.3) g.set(x + 1, ry, c(ramp, 4));
    }
  }
}

function ground(g: PixelCanvas, W: number, H: number, rnd: Rnd, top0 = 135): void {
  const shift = top0 - 135;
  for (let x = 0; x < W; x++) {
    const top = top0 + Math.round(Math.sin(x * 0.05 + 1) * 2);
    for (let y = top; y < H; y++) {
      // Caminho mais claro (onde se luta) entre y 144 e 158
      const onPath = y >= 144 && y <= 158;
      let col: string = onPath ? c('dirt', 3) : c('dirt', 2);
      const n = rnd();
      if (n < 0.08) col = darken(col);
      else if (n > 0.95) col = lighten(col);
      if (y === top) col = c('dirt', 4);
      g.set(x, y, col);
    }
  }
  // Pedrinhas e marcas no caminho
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(rnd() * W);
    const y = 142 + Math.floor(rnd() * 32);
    g.set(x, y, c('dirt', 5)).set(x + 1, y, c('dirt', 4)).set(x, y + 1, c('dirt', 1));
  }
  // Tufos de grama espalhados (fora do meio do caminho)
  // Massas de grama (mais cheias perto do riacho e nas bordas; o caminho fica livre)
  const masses: [number, number, number, number][] = [
    [44, 141, 14, 4], [128, 140, 18, 4], [172, 142, 10, 3], [262, 141, 20, 5], [306, 143, 12, 4],
    [150, 170, 16, 5], [60, 172, 12, 4], [250, 174, 18, 5], [118, 163, 8, 3], [290, 160, 10, 3],
  ];
  for (const [mx, my, rx, ry] of masses) grassPatch(g, mx, my < 150 ? my + shift : my, rx, ry, rnd);
  // Faixa de grama na margem do riacho
  for (let x = 0; x < W; x += 3) grassTuft(g, x + Math.floor(rnd() * 3), 139 + shift + Math.floor(rnd() * 4), 4 + Math.floor(rnd() * 4), rnd);
  // Moitas espalhadas (fora do meio do caminho)
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(rnd() * W);
    const y = 142 + Math.floor(rnd() * 36);
    if (y > 146 && y < 158 && rnd() < 0.85) continue;
    grassTuft(g, x, y, 3 + Math.floor(rnd() * 5), rnd);
  }
}

/** Massa de grama: base escura, lâminas por cima, luz no alto à direita. */
function grassPatch(g: PixelCanvas, cx: number, cy: number, rx: number, ry: number, rnd: Rnd): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const d = nx * nx + ny * ny;
      if (d > 1 || (d > 0.8 && rnd() < 0.5)) continue;
      let col: string = c('forest', 3);
      if (ny < -0.2) col = c('forest', 4);
      if (ny < -0.5 && nx > -0.3) col = c('forest', 5);
      if (ny > 0.5) col = c('forest', 2);
      if (rnd() < 0.12) col = darken(col);
      g.set(x, y, col);
    }
  }
  // Lâminas saindo do topo
  for (let x = Math.floor(cx - rx + 1); x <= cx + rx - 1; x++) {
    if (rnd() < 0.35) continue;
    const nx = (x - cx) / rx;
    const top = Math.round(cy - ry * Math.sqrt(Math.max(0, 1 - nx * nx)));
    const len = 1 + Math.floor(rnd() * 4);
    for (let i = 1; i <= len; i++) g.set(x + (i > 2 ? Math.sign(nx || 1) : 0), top - i, i === len ? c('forest', 6) : c('forest', 5));
  }
  // Sombra no chão logo abaixo
  g.span(Math.round(cy + ry) + 1, Math.round(cx - rx + 2), Math.round(cx + rx - 2), c('dirt', 1));
}

function grassTuft(g: PixelCanvas, x: number, y: number, h: number, rnd: Rnd): void {
  for (let b = -3; b <= 3; b++) {
    const len = h - Math.abs(b) + Math.floor(rnd() * 2);
    for (let i = 0; i < len; i++) {
      const tone = i > len - 2 ? c('forest', 6) : i > len / 2 ? c('forest', 5) : c('forest', 4);
      g.set(x + b + (i > 1 ? Math.sign(b) : 0), y - i, tone);
    }
  }
  g.span(y + 1, x - 3, x + 3, c('dirt', 1));
}

/** Manchas de sol: clareia o que já está desenhado, dentro de elipses e de faixas diagonais. */
const SUN_PATCHES: [number, number, number, number][] = [
  [96, 152, 26, 6],
  [212, 153, 30, 7],
  [154, 160, 18, 5],
  [270, 168, 14, 4],
];

function sunPatches(g: PixelCanvas, patches = SUN_PATCHES, rays: readonly number[] = [250, 132, 200]): void {
  for (const [cx, cy, rx, ry] of patches) {
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        const here = g.get(x, y);
        if (!here || d > 1) continue;
        if (d > 0.6 && (x + y) % 2) continue;
        g.set(x, y, lighten(here, d < 0.25 ? 3 : d < 0.6 ? 2 : 1));
      }
    }
  }
  // Raios de luz diagonais, bem discretos (pontilhado), da copa até o chão
  for (const sx of rays) {
    for (let y = 30; y < 150; y++) {
      const x0 = sx - Math.floor((y - 30) * 0.3);
      for (let k = 0; k < 5; k++) {
        if ((x0 + k + y * 3) % 3 !== 0) continue;
        const here = g.get(x0 + k, y);
        if (here) g.set(x0 + k, y, lighten(here));
      }
    }
  }
}

function frontTree(g: PixelCanvas, rnd: Rnd): void {
  for (let y = 0; y < 172; y++) {
    const wob = Math.round(Math.sin(y * 0.05) * 2 + Math.sin(y * 0.17));
    const flare = y > 140 ? Math.floor(((y - 140) ** 1.5) / 3) : 0;
    const right = 26 + wob + flare;
    for (let x = -1; x <= right; x++) {
      const u = (x + 1) / (right + 1);
      let col: string = u > 0.86 ? c('bark', 3) : u > 0.5 ? c('bark', 2) : c('bark', 1);
      if ((x * 5 + Math.floor(y / 4) * 7) % 11 === 0 && u < 0.85) col = c('bark', 0);
      if (u > 0.93 && y % 4 !== 0) col = c('bark', 4);
      g.set(x, y, col);
    }
    if (rnd() < 0.55) g.set(2 + Math.floor(rnd() * 8), y, y % 7 < 3 ? c('moss', 2) : c('moss', 1));
  }
  // Raízes grossas por cima do chão
  for (const [len, drop, thick] of [[44, 0, 3], [30, 6, 2], [22, 12, 2]] as const) {
    for (let i = 0; i < len; i++) {
      const x = 24 + i;
      const y = 150 + drop + Math.round((i / len) ** 1.4 * 10);
      for (let t = 0; t < thick; t++) g.set(x, y + t, t === 0 ? c('bark', 3) : c('bark', 1));
      g.set(x, y - 1, c('bark', 4));
    }
  }
  // Musgo pendurado de um galho que entra na cena
  for (let x = 20; x < 70; x++) {
    const y = 14 + Math.round(Math.sin(x * 0.12) * 2) + Math.floor((x - 20) / 10);
    g.set(x, y, c('bark', 2)).set(x, y + 1, c('bark', 1)).set(x, y - 1, c('bark', 3));
    if (x % 4 === 0) {
      const len = 6 + Math.floor(rnd() * 16);
      for (let i = 0; i < len; i++) g.set(x + (i % 5 === 4 ? 1 : 0), y + 2 + i, i % 3 ? c('moss', 2) : c('moss', 3));
    }
  }
}

function rightTree(g: PixelCanvas, W: number, rnd: Rnd): void {
  for (let y = 0; y < 150; y++) {
    const left = W - 14 + Math.round(Math.sin(y * 0.06) * 2) - (y > 128 ? Math.floor((y - 128) / 2) : 0);
    for (let x = left; x < W; x++) {
      const u = (x - left) / (W - left);
      g.set(x, y, u < 0.25 ? c('bark', 1) : u < 0.6 ? c('bark', 2) : c('bark', 0));
    }
    if (rnd() < 0.3) g.set(left + 1, y, c('moss', 2));
  }
}

function frontGrass(g: PixelCanvas, W: number, H: number, rnd: Rnd): void {
  for (let x = 0; x < W; x += 2) {
    const h = 3 + Math.floor(rnd() * 7);
    for (let i = 0; i < h; i++) {
      const tone = i > h - 2 ? c('forest', 4) : c('forest', 2);
      g.set(x + (i > h / 2 ? 1 : 0), H - 1 - i, tone);
    }
  }
}

function fireflies(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 10; i++) {
    const x = 40 + Math.floor(rnd() * 260);
    const y = 70 + Math.floor(rnd() * 60);
    g.set(x, y, c('sun', 1));
  }
}

/** Vinheta: escurece as bordas um ou dois passos na rampa (com pontilhado na transição). */
function vignette(g: PixelCanvas, W: number, H: number): void {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x - W / 2) / (W / 2);
      const ny = (y - H * 0.55) / (H * 0.6);
      const d = nx * nx * 0.8 + ny * ny;
      const here = g.get(x, y);
      if (!here || d < 0.7) continue;
      const steps = d > 1.15 ? 2 : d > 0.85 || (x + y) % 2 === 0 ? 1 : 0;
      if (steps) g.set(x, y, darken(here, steps));
    }
  }
}

// ------------------------------------------------------------------ trechos do Bosque (Etapa 4)

/**
 * Os 4 trechos do Bosque dos Iniciantes (decididos em 14/12/2026):
 *   - trilha: Trilha da Entrada (fases 1–3) — mata mais aberta e clara, flores, placa de madeira
 *   - riacho: Beira do Riacho (fases 4–6) — riacho largo, pedras com musgo, taboas, cogumelinhos
 *   - mata:   Mata Fechada (fases 7–10) — a mata da amostra, com cipós, tronco caído e folhas no chão
 *   - toca:   Toca do Rei Slime (fases 11–12) — clareira com feixe de luz, lago e poças de gosma
 * O desenho grande de cada trecho é sempre o mesmo; os detalhes pequenos (flores,
 * pedras, cipós, poças) mudam de fase para fase. O caminho onde se luta fica livre.
 */
export type ForestZone = 'trilha' | 'riacho' | 'mata' | 'toca';

export const FOREST_ZONES: readonly { id: ForestZone; name: string; phases: readonly number[] }[] = [
  { id: 'trilha', name: 'Trilha da Entrada', phases: [1, 2, 3] },
  { id: 'riacho', name: 'Beira do Riacho', phases: [4, 5, 6] },
  { id: 'mata', name: 'Mata Fechada', phases: [7, 8, 9, 10] },
  { id: 'toca', name: 'Toca do Rei Slime', phases: [11, 12] },
];

/** Trecho de uma fase do Bosque (1 a 12). */
export function zoneOfPhase(phase: number): ForestZone {
  const zone = FOREST_ZONES.find((z) => z.phases.includes(phase));
  if (!zone) throw new Error('Fase fora do Bosque: ' + phase);
  return zone.id;
}

/** Faixa onde os personagens lutam: nada alto pode ser desenhado aqui. */
export const FIGHT_LANE = { x0: 60, x1: 262, y0: 138, y1: 160 } as const;

/** Cenário de uma fase do Bosque (1 a 12). */
export function bosquePhase(phase: number): PixelCanvas {
  return bosqueZone(zoneOfPhase(phase), phase);
}

/** Cenário de um trecho; \`variant\` muda só os detalhes pequenos. */
export function bosqueZone(zone: ForestZone, variant = 1): PixelCanvas {
  const W = FOREST3_SIZE.width;
  const H = FOREST3_SIZE.height;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(ZONE_SEED[zone]);
  const deco = seededRandom(ZONE_SEED[zone] * 97 + variant * 13);

  if (zone === 'trilha') {
    backdrop(g, W, rnd);
    brighten(g, 0, 126, 2); // mata mais aberta: entra mais luz
    skyHole(g, 40, 300, 34);
    for (let i = 0; i < 10; i++) farTrunk(g, 14 + i * 32 + Math.floor(rnd() * 14), 3 + Math.floor(rnd() * 4), rnd);
    brighten(g, 10, 124, 1); // troncos do fundo bem apagados pela luz
    canopy(g, W, rnd, { depth: [-2, 10] });
    for (const [x, w] of [[118, 10], [236, 13]] as const) midTree(g, x, w, rnd);
    undergrowth(g, W, rnd);
    meadow(g, W, rnd);
    ground(g, W, H, rnd);
    widePath(g, W);
    sunPatches(g, [[100, 152, 30, 7], [214, 153, 34, 7], [156, 162, 22, 6], [272, 166, 18, 5], [40, 160, 16, 4]], [270, 150, 210, 90]);
    signpost(g, 288, 150);
    flowers(g, 46 + Math.floor(deco() * 10), deco);
    frontTree(g, rnd);
    frontGrass(g, W, H, rnd);
    butterflies(g, deco);
  } else if (zone === 'riacho') {
    backdrop(g, W, rnd);
    for (let i = 0; i < 16; i++) farTrunk(g, 8 + i * 20 + Math.floor(rnd() * 12), 3 + Math.floor(rnd() * 5), rnd);
    canopy(g, W, rnd, { depth: [14, 22] });
    for (const [x, w] of [[84, 12], [262, 10]] as const) midTree(g, x, w, rnd);
    undergrowth(g, W, rnd);
    stream(g, W, rnd, { top: 117, bottom: 139 });
    ground(g, W, H, rnd, 140);
    streamStones(g, deco);
    reeds(g, deco);
    sunPatches(g, SUN_PATCHES, [240, 140]);
    mushroomsOnBank(g, deco);
    frontTree(g, rnd);
    rightTree(g, W, rnd);
    frontGrass(g, W, H, rnd);
    fireflies(g, deco);
  } else if (zone === 'mata') {
    backdrop(g, W, rnd);
    darkenAll(g, 0, 128, 1); // mata fechada: menos luz
    for (let i = 0; i < 16; i++) farTrunk(g, 8 + i * 20 + Math.floor(rnd() * 12), 3 + Math.floor(rnd() * 5), rnd);
    canopy(g, W, rnd, { depth: [22, 30] });
    for (const [x, w] of [[96, 12], [178, 16], [250, 10]] as const) midTree(g, x, w, rnd);
    undergrowth(g, W, rnd);
    fallenLog(g, 120 + Math.floor(deco() * 60), 117, 46 + Math.floor(deco() * 16));
    stream(g, W, rnd);
    ground(g, W, H, rnd);
    leafLitter(g, deco);
    sunPatches(g, [[96, 152, 20, 5], [212, 153, 24, 6], [154, 160, 14, 4]], [200]);
    frontTree(g, rnd);
    rightTree(g, W, rnd);
    vines(g, 3 + Math.floor(deco() * 3), deco);
    frontGrass(g, W, H, rnd);
    fireflies(g, deco);
  } else {
    backdrop(g, W, rnd);
    skyHole(g, 118, 226, 40);
    for (let i = 0; i < 14; i++) farTrunk(g, 8 + i * 23 + Math.floor(rnd() * 12), 3 + Math.floor(rnd() * 5), rnd);
    canopy(g, W, rnd, { depth: [18, 26], gap: [120, 220] });
    for (const [x, w] of [[70, 13], [262, 11]] as const) midTree(g, x, w, rnd);
    gooOnTrunk(g, 70, 13, deco);
    gooOnTrunk(g, 262, 11, deco);
    undergrowth(g, W, rnd);
    stream(g, W, rnd, { top: 123, bottom: 134, ramp: 'slime' });
    ground(g, W, H, rnd);
    fallenLog(g, 112 + Math.floor(deco() * 30), 135, 54);
    gooBlobs(g, deco);
    slimePuddles(g, deco);
    lightShaft(g, 170);
    frontTree(g, rnd);
    rightTree(g, W, rnd);
    frontGrass(g, W, H, rnd);
    bubbles(g, deco);
  }
  vignette(g, W, H);
  return g;
}

const ZONE_SEED: Record<ForestZone, number> = { trilha: 11, riacho: 23, mata: 7, toca: 41 };

// ------------------------------------------------------------------ decoração dos trechos

const inLane = (x: number, y: number, pad = 0) =>
  x >= FIGHT_LANE.x0 - pad && x <= FIGHT_LANE.x1 + pad && y >= FIGHT_LANE.y0 && y <= FIGHT_LANE.y1;

function brighten(g: PixelCanvas, y0: number, y1: number, steps: number): void {
  for (let y = y0; y < y1; y++) for (let x = 0; x < g.width; x++) {
    const here = g.get(x, y);
    if (here) g.set(x, y, lighten(here, steps));
  }
}

function darkenAll(g: PixelCanvas, y0: number, y1: number, steps: number): void {
  for (let y = y0; y < y1; y++) for (let x = 0; x < g.width; x++) {
    const here = g.get(x, y);
    if (here && (x + y) % 2 === 0) g.set(x, y, darken(here, steps));
  }
}

/** Céu claro aparecendo por uma abertura da copa (desenhado antes dela). */
function skyHole(g: PixelCanvas, x0: number, x1: number, depth: number): void {
  for (let y = 0; y < depth; y++) {
    for (let x = x0; x < x1; x++) {
      const edge = Math.min(x - x0, x1 - x, depth - y);
      if (edge < 6 && (x + y) % 2) continue;
      g.set(x, y, edge < 3 ? c('haze', 3) : y < depth * 0.5 ? c('haze', 5) : c('haze', 4));
    }
  }
}

/** Montinhos de gosma parados na margem, como slimes dormindo (Toca). */
function gooBlobs(g: PixelCanvas, rnd: Rnd): void {
  const spots: [number, number][] = [[30, 142], [282, 143], [196, 139]];
  for (const [sx, sy] of spots) {
    const cx = sx + Math.floor(rnd() * 6);
    const rx = 4 + Math.floor(rnd() * 3);
    for (let y = sy - 3; y <= sy; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - sy) / 3.5) ** 2;
      if (d > 1) continue;
      g.set(x, y, y === sy ? c('slime', 1) : d < 0.3 && y < sy - 1 ? c('slime', 4) : c('slime', 3));
    }
    g.set(cx - 1, sy - 3, c('slime', 5)).set(cx - 2, sy - 2, c('slime', 5));
  }
}

/** Campo de grama no lugar do riacho (Trilha da Entrada). */
function meadow(g: PixelCanvas, W: number, rnd: Rnd): void {
  for (let x = 0; x < W; x++) {
    const top = 122 + Math.round(Math.sin(x * 0.04) * 2);
    for (let y = top; y < 138; y++) g.set(x, y, y < top + 2 ? c('forest', 4) : (x + y) % 5 === 0 ? c('forest', 2) : c('forest', 3));
  }
  for (let x = 0; x < W; x += 4) grassTuft(g, x + Math.floor(rnd() * 3), 128 + Math.floor(rnd() * 8), 3 + Math.floor(rnd() * 4), rnd);
}

/** Trilha batida mais clara e larga onde se luta. */
function widePath(g: PixelCanvas, W: number): void {
  for (let x = 0; x < W; x++) {
    const top = 145 + Math.round(Math.sin(x * 0.04) * 1.5);
    const bottom = 158 + Math.round(Math.sin(x * 0.06 + 2) * 1.5);
    for (let y = top; y <= bottom; y++) {
      const here = g.get(x, y);
      if (here && here.startsWith('#') && (here === c('dirt', 3) || here === c('dirt', 2))) g.set(x, y, (x * 3 + y) % 13 === 0 ? c('dirt', 3) : c('dirt', 4));
    }
  }
}

/** Placa rústica de madeira, sem texto (só um entalhe de seta). */
function signpost(g: PixelCanvas, x: number, base: number): void {
  for (let y = base - 24; y <= base; y++) g.set(x, y, c('wood', 2)).set(x + 1, y, c('wood', 3)).set(x + 2, y, c('wood', 1));
  g.rect(x - 9, base - 22, 20, 7, c('wood', 3));
  g.span(base - 22, x - 9, x + 10, c('wood', 4)).span(base - 16, x - 9, x + 10, c('wood', 1));
  g.set(x - 10, base - 21, c('wood', 2)).set(x - 10, base - 18, c('wood', 2)).set(x + 11, base - 20, c('wood', 2));
  // Entalhe de seta apontando para dentro da mata
  g.span(base - 19, x - 5, x + 4, c('wood', 1)).set(x + 3, base - 20, c('wood', 1)).set(x + 3, base - 18, c('wood', 1)).set(x + 2, base - 21, c('wood', 1)).set(x + 2, base - 17, c('wood', 1));
  g.set(x - 6, base - 20, c('moss', 3)).set(x - 7, base - 20, c('moss', 2));
  grassTuft(g, x + 1, base + 1, 4, () => 0.5);
}

/** Florzinhas do mato (cores quentes e claras, pequenas). */
function flowers(g: PixelCanvas, n: number, rnd: Rnd): void {
  const tones = [c('sun', 1), c('sun', 2), c('fungus', 5), c('fungus', 4), c('trim', 3)];
  for (let i = 0; i < n; i++) {
    const x = 4 + Math.floor(rnd() * (g.width - 8));
    const y = 126 + Math.floor(rnd() * 52);
    if (inLane(x, y, 4) && y > 143 && y < 159) continue;
    const col = tones[Math.floor(rnd() * tones.length)];
    g.set(x, y + 1, c('forest', 4)).set(x, y, col);
    if (rnd() < 0.5) g.set(x - 1, y, col).set(x + 1, y, col).set(x, y - 1, col).set(x, y, c('sun', 0));
  }
}

function butterflies(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 3; i++) {
    const x = 50 + Math.floor(rnd() * 220);
    const y = 80 + Math.floor(rnd() * 40);
    const col = i % 2 ? c('sun', 1) : c('fungus', 5);
    g.set(x, y, col).set(x + 2, y, col).set(x + 1, y + 1, c('bark', 1));
  }
}

/** Pedra arredondada (cinza esverdeado), com musgo no alto. */
function stone(g: PixelCanvas, cx: number, cy: number, rx: number, ry: number, wet: boolean): void {
  for (let y = cy - ry; y <= cy; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d > 1) continue;
      let col: string = c('haze', 3);
      if ((x - cx) / rx < -0.3 || y > cy - 1) col = c('haze', 2);
      if ((x - cx) / rx > 0.2 && (y - cy) / ry < -0.4) col = c('haze', 4);
      if ((y - cy) / ry < -0.7) col = (x + y) % 2 ? c('moss', 3) : c('moss', 2);
      if (d > 0.72) col = c('ink', 2);
      g.set(x, y, col);
    }
  }
  g.span(cy + 1, cx - rx + 1, cx + rx - 1, wet ? c('water', 4) : c('dirt', 1));
}

function streamStones(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 6; i++) {
    const cx = 10 + Math.floor(rnd() * 300);
    const cy = 124 + Math.floor(rnd() * 12);
    stone(g, cx, cy, 3 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 2), true);
  }
  // Pedras grandes na margem, fora da faixa de luta
  stone(g, 300, 150, 10, 6, false);
  stone(g, 290, 152, 5, 3, false);
  if (rnd() < 0.6) stone(g, 40, 168, 7, 4, false);
}

/** Taboas na beira da água. */
function reeds(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 9; i++) {
    const x = 6 + Math.floor(rnd() * 308);
    const base = 117 + Math.floor(rnd() * 4);
    const h = 10 + Math.floor(rnd() * 9);
    for (let k = 0; k < h; k++) g.set(x + (k > h - 4 ? 1 : 0), base - k, k % 4 === 0 ? c('forest', 5) : c('forest', 4));
    if (rnd() < 0.6) {
      const top = base - h;
      g.set(x + 1, top + 1, c('dirt', 3)).set(x + 1, top + 2, c('dirt', 4)).set(x + 1, top + 3, c('dirt', 3)).set(x + 2, top + 2, c('dirt', 2));
    }
  }
}

function mushroomsOnBank(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 4; i++) {
    let x = 20 + Math.floor(rnd() * 280);
    const y = 141 + Math.floor(rnd() * 3);
    if (x > 70 && x < 250) x = x < 160 ? 30 + i * 6 : 266 + i * 5;
    g.set(x, y, c('trim', 2)).set(x, y - 1, c('trim', 2));
    g.span(y - 2, x - 1, x + 1, c('fungus', 2)).set(x, y - 3, c('fungus', 3)).set(x - 1, y - 2, c('fungus', 1));
  }
}

/** Tronco caído deitado, com anéis na ponta e musgo em cima. */
function fallenLog(g: PixelCanvas, x0: number, y: number, len: number): void {
  for (let x = x0; x < x0 + len; x++) {
    for (let k = 0; k < 6; k++) {
      let col: string = k === 0 ? c('bark', 3) : k < 3 ? c('bark', 2) : k < 5 ? c('bark', 1) : c('bark', 0);
      if ((x * 7 + k * 3) % 11 === 0 && k > 0 && k < 5) col = c('bark', 1);
      g.set(x, y + k, col);
    }
    if ((x + y) % 3 !== 0) g.set(x, y - 1, (x * 5) % 7 < 3 ? c('moss', 3) : c('moss', 2));
  }
  // Ponta cortada com anéis
  const ex = x0 + len;
  g.stamp(['.aa.', 'abba', 'abca', 'abba', '.aa.', '....'], { a: c('wood', 2), b: c('wood', 3), c: c('wood', 4) }, ex - 1, y);
}

/** Cipós grossos descendo da copa, com folhas. */
function vines(g: PixelCanvas, n: number, rnd: Rnd): void {
  for (let i = 0; i < n; i++) {
    let x = 40 + Math.floor(rnd() * 240);
    const len = 40 + Math.floor(rnd() * 50);
    for (let y = 20; y < 20 + len; y++) {
      if (y % 6 === 0) x += rnd() < 0.5 ? -1 : 1;
      g.set(x, y, c('moss', 1)).set(x + 1, y, c('moss', 2));
      if (y % 7 === 0) g.set(x + 2, y, c('forest', 4)).set(x + 3, y - 1, c('forest', 5));
      if (y % 9 === 4) g.set(x - 1, y, c('forest', 4)).set(x - 2, y - 1, c('forest', 3));
    }
  }
}

/** Folhas secas espalhadas no chão (fora do meio do caminho). */
function leafLitter(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rnd() * g.width);
    const y = 140 + Math.floor(rnd() * 38);
    const col = [c('fungus', 2), c('dirt', 4), c('moss', 3)][i % 3];
    g.set(x, y, col).set(x + 1, y, darken(col));
  }
}

/** Gosma escorrendo do tronco (Toca do Rei Slime). */
function gooOnTrunk(g: PixelCanvas, x0: number, w: number, rnd: Rnd): void {
  for (let k = 0; k < 4; k++) {
    const x = x0 + 1 + Math.floor(rnd() * (w - 1));
    const y0 = 60 + Math.floor(rnd() * 40);
    const len = 6 + Math.floor(rnd() * 14);
    for (let i = 0; i < len; i++) g.set(x, y0 + i, i === len - 1 ? c('slime', 4) : c('slime', 3));
    g.set(x + 1, y0, c('slime', 4)).set(x, y0 + len, c('slime', 2));
  }
}

/** Poças de gosma no chão, achatadas, longe dos pés dos personagens. */
function slimePuddles(g: PixelCanvas, rnd: Rnd): void {
  const spots: [number, number, number][] = [[42, 162, 13], [292, 162, 12], [150, 169, 16], [232, 173, 11], [80, 175, 9]];
  for (const [sx, sy, r] of spots) {
    const cx = sx + Math.floor(rnd() * 6) - 3;
    const rx = r + Math.floor(rnd() * 3);
    for (let y = sy - 3; y <= sy + 3; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - sy) / 3.5) ** 2;
      if (d > 1) continue;
      g.set(x, y, d > 0.75 ? c('slime', 1) : d > 0.5 ? c('slime', 2) : y < sy ? c('slime', 4) : c('slime', 3));
    }
    g.span(sy - 1, cx - 2, cx + 1, c('slime', 5));
  }
}

function bubbles(g: PixelCanvas, rnd: Rnd): void {
  for (let i = 0; i < 8; i++) {
    const x = 10 + Math.floor(rnd() * 300);
    const y = 124 + Math.floor(rnd() * 8);
    g.set(x, y, c('slime', 5)).set(x + 1, y - 1, c('slime', 4));
  }
}

/** Feixe de luz forte entrando pela clareira até o chão. */
function lightShaft(g: PixelCanvas, cx: number): void {
  for (let y = 0; y < 170; y++) {
    const half = 18 + Math.floor(y * 0.22);
    const x0 = cx - half + Math.floor(y * 0.12);
    for (let x = x0; x <= x0 + half * 2; x++) {
      const edge = Math.min(x - x0, x0 + half * 2 - x);
      if (edge < 4 && (x + y) % 2) continue;
      const here = g.get(x, y);
      if (here) g.set(x, y, lighten(here, edge < 4 ? 1 : y > 136 ? 2 : (x + y) % 2 ? 2 : 1));
    }
  }
}

// ------------------------------------------------------------------ ajudantes

/** Elipse com borda recortada; a cor de cada pixel vem de `color(dx, dy)`. */
function blob(g: PixelCanvas, cx: number, cy: number, rx: number, ry: number, color: (dx: number, dy: number) => string, rnd?: Rnd): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d > 1) continue;
      if (rnd && d > 0.75 && rnd() < 0.4) continue;
      g.set(x, y, color(x - cx, y - cy));
    }
  }
}
