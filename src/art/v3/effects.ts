/**
 * Efeitos de combate — estilo v3 (Etapa 5, primeira parte).
 *
 * Regras (DIRECAO_ARTISTICA, seção 4): efeitos NÃO têm contorno e podem ser bem
 * claros, para "acenderem" na tela. As cores arcanas (violeta) ficam só para a
 * magia arcana. Tudo determinístico.
 *
 * Cada efeito é uma animação com a sua própria origem, que diz onde ele é preso:
 *   - 'hit'    → no ponto do golpe (peito do alvo): impacto
 *   - 'feet'   → nos pés do alvo: explosão, cura, fogo, gelo, raio, veneno, arcano
 *   - 'front'  → nos pés de quem se protege, com a barreira à frente: escudo
 *   - 'travel' → voa da mão até o alvo (em loop): projétil
 * São só desenhos: não mudam nenhuma regra do combate.
 */
import { PixelCanvas, seededRandom } from '../pixel';
import type { Animation } from '../v2/anim';
import { c } from './palette';

export type Effect3Id = 'impact' | 'explosion' | 'projectile' | 'shield' | 'heal' | 'fire' | 'ice' | 'lightning' | 'poison' | 'arcane';
export type Effect3Anchor = 'hit' | 'feet' | 'front' | 'travel';

export interface Effect3Info {
  id: Effect3Id;
  name: string;
  anchor: Effect3Anchor;
}

export const EFFECTS3: readonly Effect3Info[] = [
  { id: 'impact', name: 'Impacto', anchor: 'hit' },
  { id: 'explosion', name: 'Explosão', anchor: 'feet' },
  { id: 'projectile', name: 'Projétil', anchor: 'travel' },
  { id: 'shield', name: 'Escudo', anchor: 'front' },
  { id: 'heal', name: 'Cura', anchor: 'feet' },
  { id: 'fire', name: 'Fogo', anchor: 'feet' },
  { id: 'ice', name: 'Gelo', anchor: 'feet' },
  { id: 'lightning', name: 'Raio', anchor: 'feet' },
  { id: 'poison', name: 'Veneno', anchor: 'feet' },
  { id: 'arcane', name: 'Arcano', anchor: 'feet' },
];

type Rnd = () => number;

/** Pinta só dentro do quadro, deixando 1 pixel livre na borda (nada fica cortado). */
function put(g: PixelCanvas, x: number, y: number, col: string): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 1 || y < 1 || x > g.width - 2 || y > g.height - 2) return;
  g.set(x, y, col);
}

function fx(id: string, label: string, loop: boolean, w: number, h: number, ox: number, oy: number, frames: [PixelCanvas, number][]): Animation {
  return {
    name: `fx_${id}`,
    label,
    loop,
    frames: frames.map(([canvas, ms]) => ({ canvas, ms })),
    frameWidth: w,
    frameHeight: h,
    originX: ox,
    originY: oy,
  };
}

/** Bola irregular: cor por distância relativa (0 no centro, 1 na borda). */
function ball(g: PixelCanvas, cx: number, cy: number, r: number, rnd: Rnd, color: (d: number) => string | null, ragged = 0.25): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d > 1) continue;
      if (d > 1 - ragged && rnd() < 0.45) continue;
      const col = color(d);
      if (col) put(g, x, y, col);
    }
  }
}

/** Brilho em cruz (+) de tamanho 1 ou 2. */
function glint(g: PixelCanvas, x: number, y: number, size: number, core: string, arm: string): void {
  put(g, x, y, core);
  for (let k = 1; k <= size; k++) {
    const col = k === size ? arm : core;
    put(g, x + k, y, col);
    put(g, x - k, y, col);
    put(g, x, y + k, col);
    put(g, x, y - k, col);
  }
}

// ------------------------------------------------------------------ impacto

/** Faísca de impacto: estrela que abre, se solta em lascas e some. 4 quadros, 0,23 s. */
export function fx3Impact(): Animation {
  const W = 32;
  const C = 16;
  const rays = (len: number, from: number, core: string, tip: string, diag: number) => {
    const g = new PixelCanvas(W, W);
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4 + 0.2;
      const l = a % 2 ? len * diag : len;
      for (let i = from; i <= l; i++) put(g, C + Math.cos(ang) * i, C + Math.sin(ang) * i, i > l - 2 ? tip : core);
    }
    return g;
  };
  const f0 = rays(3, 0, c('sun', 2), c('sun', 1), 0.6);
  glint(f0, C, C, 1, c('sun', 2), c('sun', 2));
  const f1 = rays(8, 0, c('sun', 2), c('fungus', 5), 0.6);
  ball(f1, C, C, 3, () => 1, () => c('sun', 2), 0);
  const f2 = rays(11, 6, c('sun', 1), c('fungus', 4), 0.7);
  const f3 = new PixelCanvas(W, W);
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4 + 0.6;
    put(f3, C + Math.cos(ang) * 12, C + Math.sin(ang) * 12, a % 2 ? c('fungus', 4) : c('sun', 0));
  }
  return fx('impact', 'Impacto', false, W, W, C, C, [[f0, 40], [f1, 60], [f2, 60], [f3, 70]]);
}

// ------------------------------------------------------------------ explosão

/** Explosão: clarão, bola de fogo, fumaça que sobe e some. 6 quadros, 0,5 s. */
export function fx3Explosion(): Animation {
  const W = 56;
  const H = 56;
  const cx = 28;
  const ground = 52;
  const frame = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    const rnd = seededRandom(300 + k);
    const cy = ground - 12 - k * 2;
    if (k === 0) ball(g, cx, ground - 10, 5, rnd, (d) => (d < 0.5 ? c('sun', 2) : c('sun', 1)), 0);
    if (k === 1 || k === 2) {
      const r = k === 1 ? 10 : 14;
      ball(g, cx, cy, r, rnd, (d) => (d < 0.3 ? c('sun', 2) : d < 0.5 ? c('sun', 1) : d < 0.72 ? c('fungus', 4) : d < 0.88 ? c('fungus', 3) : c('fungus', 2)));
    }
    if (k >= 3) {
      // Fumaça: coluna de bolos cinza-amarronzados que sobe e se abre; fogo morrendo embaixo
      const puffs: [number, number, number][] = [[0, 0, 7], [-6, -6, 5], [6, -7, 5], [-2, -13, 5], [4, -18, 4], [-4, -22, 3]];
      const rise = (k - 3) * 5;
      for (const [dx, dy, r0] of puffs) {
        const r = r0 + (k - 3) - (k === 5 ? 2 : 0);
        const px = cx + dx * (1 + (k - 3) * 0.25);
        const py = cy + 2 + dy - rise;
        ball(g, px, py, r, rnd, (d) => (k === 5 && (Math.round(px) + Math.round(py) + Math.round(d * 9)) % 2 ? null : d < 0.45 && dy < -5 ? c('rag', 4) : d < 0.7 ? c('rag', 3) : c('rag', 2)), 0.4);
      }
      if (k === 3) ball(g, cx, cy + 4, 6, rnd, (d) => (d < 0.4 ? c('sun', 1) : d < 0.7 ? c('fungus', 4) : c('fungus', 3)));
      if (k === 4) ball(g, cx, cy + 8, 3, rnd, () => c('fungus', 3));
    }
    // Brasas e lascas voando
    if (k >= 1) {
      for (let i = 0; i < 10; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = 8 + k * 4 + rnd() * 4;
        put(g, cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist * 0.8, i % 3 ? c('fungus', 4) : c('sun', 1));
      }
    }
    // Chão queimado
    if (k >= 1) for (let x = cx - 10 - k; x <= cx + 10 + k; x++) if ((x + k) % 3) put(g, x, ground, c('bark', 1));
    return g;
  };
  return fx('explosion', 'Explosão', false, W, H, cx, ground, [
    [frame(0), 50], [frame(1), 70], [frame(2), 80], [frame(3), 90], [frame(4), 100], [frame(5), 110],
  ]);
}

// ------------------------------------------------------------------ projétil

/** Projétil de energia: bola clara com rastro, que pulsa (3 quadros em loop). Voa para a direita. */
export function fx3Projectile(): Animation {
  const W = 26;
  const H = 12;
  const hx = 19;
  const hy = 6;
  const frame = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    // Rastro: pontos que ficam para trás e apagam
    for (let i = 1; i <= 14; i++) {
      const y = hy + Math.round(Math.sin((i + k * 2) * 0.9) * (i > 6 ? 1 : 0));
      if ((i + k) % 3 === 0) continue;
      put(g, hx - 3 - i, y, i < 5 ? c('sun', 1) : i < 10 ? c('sun', 0) : c('trim', 2));
    }
    ball(g, hx, hy, 3.6 + (k === 1 ? 0.6 : 0), () => 1, (d) => (d < 0.45 ? c('sun', 2) : d < 0.8 ? c('sun', 1) : c('sun', 0)), 0);
    // Faíscas em volta, mudando de lugar
    const sparks: [number, number][] = [[2, -4], [-3, 4], [4, 3], [-1, -5]];
    const [sx, sy] = sparks[k % sparks.length];
    put(g, hx + sx, hy + sy, c('sun', 2));
    return g;
  };
  return fx('projectile', 'Projétil', true, W, H, hx, hy, [[frame(0), 70], [frame(1), 70], [frame(2), 70]]);
}

// ------------------------------------------------------------------ escudo

/**
 * Escudo mágico: uma barreira curva de vidro aparece na frente do personagem,
 * brilha e some. 6 quadros, 0,51 s. Origem nos pés de quem se protege.
 */
export function fx3Shield(): Animation {
  const W = 34;
  const H = 66;
  const ox = 6;
  const oy = 63;
  const mid = oy - 28;
  const frame = (height: number, fill: boolean, shine: number | null, fade: boolean): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    const half = height / 2;
    for (let y = Math.ceil(mid - half); y <= mid + half; y++) {
      const t = (y - mid) / Math.max(1, half);
      const bulge = Math.round(6 * (1 - t * t));
      const front = ox + 16 + bulge; // borda da frente, curva para fora
      const back = ox + 12 + Math.round(bulge * 0.5);
      if (fade && y % 2) continue;
      put(g, front, y, c('glass', 2));
      put(g, front - 1, y, c('water', 5));
      if (fill) {
        for (let x = back; x < front - 1; x++) if ((x + y) % 2 === 0) put(g, x, y, c('water', 4));
      }
      if (shine !== null && Math.abs(y - shine) < 3) for (let x = back; x < front; x++) put(g, x, y, Math.abs(y - shine) < 1 ? c('sun', 2) : c('glass', 2));
    }
    return g;
  };
  return fx('shield', 'Escudo', false, W, H, ox, oy, [
    [frame(16, false, null, false), 50],
    [frame(36, true, null, false), 50],
    [frame(54, true, mid - 18, false), 80],
    [frame(54, true, mid, false), 120],
    [frame(54, true, mid + 18, false), 120],
    [frame(54, false, null, true), 90],
  ]);
}

// ------------------------------------------------------------------ cura

/** Cura: anel claro no chão e brilhos verdes e dourados subindo pelo corpo. 6 quadros, 0,72 s. */
export function fx3Heal(): Animation {
  const W = 40;
  const H = 66;
  const cx = 20;
  const ground = 63;
  const rnd = seededRandom(77);
  const motes = Array.from({ length: 18 }, () => ({ x: cx - 13 + Math.floor(rnd() * 27), y: ground - 4 - Math.floor(rnd() * 24), big: rnd() < 0.45, gold: rnd() < 0.55 }));
  const frame = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    // Anel no chão
    if (k < 5) {
      const rx = 8 + k * 2;
      for (let a = 0; a < 48; a++) {
        const ang = (a / 48) * Math.PI * 2;
        if ((a + k) % 2) continue;
        put(g, cx + Math.cos(ang) * rx, ground - 1 + Math.sin(ang) * 2.5, k > 3 ? c('forest', 6) : c('forest', 8));
      }
    }
    // Faixas de luz subindo pelo corpo
    if (k >= 1 && k <= 4) {
      for (const [dx, len] of [[-9, 14], [-3, 22], [4, 18], [10, 12]] as const) {
        const top = ground - 6 - k * 6 - (dx === -3 ? 6 : 0);
        for (let i = 0; i < len; i++) if ((i + k) % 3 !== 0) put(g, cx + dx, top + i, i < 3 ? c('sun', 2) : i < len / 2 ? c('forest', 8) : c('forest', 7));
      }
    }
    // Brilhos subindo (cada quadro um pouco mais alto)
    for (const m of motes) {
      const y = m.y - k * 7;
      if (y < 2) continue;
      if (k === 5 && (m.x + y) % 2) continue;
      if (m.big) glint(g, m.x, y, m.gold ? 2 : 1, m.gold ? c('sun', 2) : c('forest', 8), m.gold ? c('sun', 1) : c('forest', 8));
      else put(g, m.x, y, m.gold ? c('sun', 2) : c('forest', 8));
    }
    return g;
  };
  return fx('heal', 'Cura', false, W, H, cx, ground, [
    [frame(0), 100], [frame(1), 120], [frame(2), 120], [frame(3), 120], [frame(4), 130], [frame(5), 130],
  ]);
}

// ------------------------------------------------------------------ fogo

/** Fogo: chamas sobem dos pés do alvo, tremem e viram brasa e fumaça. 6 quadros, 0,62 s. */
export function fx3Fire(): Animation {
  const W = 36;
  const H = 46;
  const cx = 18;
  const ground = 43;
  const tongues: [number, number][] = [[-8, 0.55], [-4, 0.85], [0, 1], [4, 0.8], [8, 0.5]];
  const frame = (height: number, k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    const rnd = seededRandom(500 + k);
    for (const [dx, scale] of tongues) {
      const h = height * scale * (0.85 + rnd() * 0.3);
      const sway = (rnd() - 0.5) * 3;
      for (let i = 0; i < h; i++) {
        const t = i / h; // 0 na base, 1 na ponta
        const half = Math.max(0, Math.round(4 * (1 - t) * (1 - t * 0.3)));
        const x0 = cx + dx + Math.round(sway * t * t);
        for (let k2 = -half; k2 <= half; k2++) {
          const edge = Math.abs(k2) / Math.max(1, half);
          let col: string = c('fungus', 3);
          if (t < 0.45 && edge < 0.5) col = c('sun', 1);
          else if (t < 0.7 && edge < 0.7) col = c('fungus', 4);
          if (t < 0.2 && edge < 0.3) col = c('sun', 2);
          if (edge > 0.85 || t > 0.85) col = c('fungus', 2);
          put(g, x0 + k2, ground - 1 - i, col);
        }
      }
    }
    return g;
  };
  const embers = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    const rnd = seededRandom(600 + k);
    for (let i = 0; i < 9; i++) put(g, cx - 10 + rnd() * 20, ground - 6 - rnd() * 20 - k * 4, i % 3 ? c('fungus', 4) : c('sun', 1));
    for (let i = 0; i < 5; i++) ball(g, cx - 6 + i * 3, ground - 14 - k * 5 - (i % 2) * 3, 2.5, rnd, () => (k === 5 ? c('rag', 2) : c('rag', 3)), 0.4);
    for (let x = cx - 9; x <= cx + 9; x += 2) put(g, x, ground - 1, c('fungus', 2));
    return g;
  };
  return fx('fire', 'Fogo', false, W, H, cx, ground, [
    [frame(8, 0), 70], [frame(18, 1), 90], [frame(30, 2), 110], [frame(26, 3), 110], [embers(4), 110], [embers(5), 120],
  ]);
}

// ------------------------------------------------------------------ gelo

/** Gelo: geada no chão, cristais pontudos sobem em volta do alvo e se quebram. 6 quadros, 0,7 s. */
export function fx3Ice(): Animation {
  const W = 44;
  const H = 46;
  const cx = 22;
  const ground = 43;
  const spikes: [number, number, number][] = [[-14, 10, 3], [-8, 18, 4], [-1, 26, 5], [6, 20, 4], [13, 12, 3]];
  const frost = (g: PixelCanvas, rx: number, dither: boolean) => {
    for (let x = cx - rx; x <= cx + rx; x++) {
      if (dither && x % 2) continue;
      put(g, x, ground - 1, c('water', 4));
      if (Math.abs(x - cx) < rx - 3 && x % 3 === 0) put(g, x, ground - 2, c('glass', 2));
    }
  };
  const crystals = (grow: number, sparkle: boolean): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    frost(g, 17, false);
    for (const [dx, h0, w0] of spikes) {
      const h = Math.round(h0 * grow);
      for (let i = 0; i < h; i++) {
        const half = Math.round(w0 * (1 - i / h));
        for (let k = -half; k <= half; k++) {
          let col: string = k < 0 ? c('water', 3) : k === 0 ? c('water', 5) : c('water', 4);
          if (k === half && half > 0) col = c('glass', 2);
          if (i > h - 3) col = c('glass', 2);
          put(g, cx + dx + k + Math.round(dx * 0.12 * (i / Math.max(1, h)) * 3), ground - 2 - i, col);
        }
      }
    }
    if (sparkle) {
      glint(g, cx - 1, ground - 26, 2, c('sun', 2), c('glass', 2));
      glint(g, cx - 8, ground - 15, 1, c('sun', 2), c('glass', 2));
    }
    return g;
  };
  const shatter = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    frost(g, 17, k === 5);
    const rnd = seededRandom(700);
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI * (0.1 + rnd() * 0.8);
      const dist = (k === 4 ? 9 : 15) + rnd() * 5;
      const x = cx + Math.cos(ang) * dist * 1.2;
      const y = ground - 12 + Math.sin(ang) * dist * 0.9 + (k - 4) * 6;
      put(g, x, y, i % 2 ? c('glass', 2) : c('water', 5));
      if (i % 3 === 0) put(g, x + 1, y + 1, c('water', 4));
    }
    return g;
  };
  const start = new PixelCanvas(W, H);
  frost(start, 9, false);
  return fx('ice', 'Gelo', false, W, H, cx, ground, [
    [start, 70], [crystals(0.45, false), 70], [crystals(1, false), 110], [crystals(1, true), 160], [shatter(4), 90], [shatter(5), 110],
  ]);
}

// ------------------------------------------------------------------ raio

/** Raio: cai do alto em zigue-zague, pisca e deixa faíscas no chão. 5 quadros, 0,31 s. */
export function fx3Lightning(): Animation {
  const W = 44;
  const H = 128;
  const cx = 22;
  const ground = 125;
  const path = (seed: number): [number, number][] => {
    const rnd = seededRandom(seed);
    const pts: [number, number][] = [];
    let x = cx + 4;
    for (let y = 2; y <= ground - 1; y += 7) {
      pts.push([x, y]);
      x = Math.max(cx - 8, Math.min(cx + 8, x + Math.round((rnd() - 0.5) * 10)));
    }
    pts.push([cx, ground - 1]);
    return pts;
  };
  const bolt = (g: PixelCanvas, pts: [number, number][], thick: boolean) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s <= n; s++) {
        const x = Math.round(x0 + ((x1 - x0) * s) / n);
        const y = Math.round(y0 + ((y1 - y0) * s) / n);
        if (thick) {
          put(g, x - 1, y, c('glass', 2));
          put(g, x + 1, y, c('sun', 1));
        }
        put(g, x, y, c('sun', 2));
      }
    }
  };
  const flash = (g: PixelCanvas, rx: number) => {
    for (let x = cx - rx; x <= cx + rx; x++) {
      put(g, x, ground - 1, Math.abs(x - cx) < rx / 2 ? c('sun', 2) : c('sun', 1));
      if (Math.abs(x - cx) < rx - 2) put(g, x, ground - 2, c('sun', 1));
    }
  };
  const sparks = (g: PixelCanvas, k: number) => {
    const rnd = seededRandom(800 + k);
    for (let i = 0; i < 8; i++) put(g, cx - 12 + rnd() * 24, ground - 2 - rnd() * (6 + k * 3), i % 2 ? c('sun', 2) : c('sun', 1));
  };
  const f0 = new PixelCanvas(W, H);
  for (const [x, y] of path(11)) put(f0, x, y, c('sun', 0));
  const f1 = new PixelCanvas(W, H);
  const main = path(11);
  bolt(f1, main, true);
  // Galhos do raio
  for (const i of [3, 8, 12]) {
    const [bx, by] = main[i] ?? main[1];
    bolt(f1, [[bx, by], [bx + (i % 2 ? 6 : -6), by + 6], [bx + (i % 2 ? 9 : -9), by + 13]], false);
  }
  flash(f1, 12);
  const f2 = new PixelCanvas(W, H);
  bolt(f2, path(23), false);
  flash(f2, 8);
  sparks(f2, 2);
  const f3 = new PixelCanvas(W, H);
  for (const [x, y] of path(23)) if (y % 2) put(f3, x, y, c('sun', 0));
  sparks(f3, 3);
  const f4 = new PixelCanvas(W, H);
  sparks(f4, 4);
  for (let x = cx - 6; x <= cx + 6; x += 2) put(f4, x, ground - 1, c('bark', 1));
  return fx('lightning', 'Raio', false, W, H, cx, ground, [[f0, 40], [f1, 60], [f2, 50], [f3, 70], [f4, 90]]);
}

// ------------------------------------------------------------------ veneno

/** Veneno: nuvem roxa nos pés e bolhas verdes que sobem e estouram, com gotas. 6 quadros, 0,72 s. */
export function fx3Poison(): Animation {
  const W = 38;
  const H = 46;
  const cx = 19;
  const ground = 43;
  const rnd0 = seededRandom(900);
  const bubbles = Array.from({ length: 8 }, () => ({ x: cx - 11 + Math.floor(rnd0() * 22), y: ground - 4 - Math.floor(rnd0() * 10), r: rnd0() < 0.4 ? 2 : 1, speed: 4 + Math.floor(rnd0() * 3) }));
  const frame = (k: number): PixelCanvas => {
    const g = new PixelCanvas(W, H);
    const rnd = seededRandom(950 + k);
    // Nuvem baixa que ondula
    const spread = 6 + Math.min(k, 3) * 3;
    for (let i = 0; i < 7; i++) {
      const px = cx - spread + (i * spread * 2) / 6;
      const py = ground - 3 - Math.abs(Math.sin(i + k)) * 3;
      ball(g, px, py, 3.5, rnd, (d) => (k === 5 && (Math.round(px) + i) % 2 ? null : d < 0.5 ? c('robe', 4) : c('robe', 3)), 0.45);
    }
    // Bolhas subindo; estouram no topo
    for (const b of bubbles) {
      const y = b.y - k * b.speed;
      if (y < 4) continue;
      if (y < 12) {
        glint(g, b.x, y, 1, c('slime', 5), c('slime', 4)); // estouro
        continue;
      }
      if (b.r === 2) {
        for (const [dx, dy] of [[-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]] as const) put(g, b.x + dx, y + dy, c('slime', 4));
        put(g, b.x - 1, y - 1, c('slime', 5));
      } else {
        put(g, b.x, y, c('slime', 4));
        put(g, b.x, y - 1, c('slime', 5));
      }
    }
    // Gotas verdes pingando
    for (let i = 0; i < 3; i++) {
      const x = cx - 8 + i * 8;
      const y = ground - 20 + ((k * 5 + i * 7) % 16);
      put(g, x, y, c('slime', 5));
      put(g, x, y + 1, c('slime', 4));
    }
    return g;
  };
  return fx('poison', 'Veneno', false, W, H, cx, ground, [
    [frame(0), 100], [frame(1), 120], [frame(2), 120], [frame(3), 120], [frame(4), 130], [frame(5), 130],
  ]);
}

// ------------------------------------------------------------------ arcano

/** Arcano: círculo de runas se desenha no chão, sobe uma coluna de luz violeta com faíscas e some. 6 quadros, 0,74 s. */
export function fx3Arcane(): Animation {
  const W = 56;
  const H = 66;
  const cx = 28;
  const ground = 63;
  const circle = (g: PixelCanvas, part: number, fade: boolean) => {
    const n = 64;
    for (let a = 0; a < n * part; a++) {
      const ang = (a / n) * Math.PI * 2 - Math.PI / 2;
      if (fade && a % 2) continue;
      put(g, cx + Math.cos(ang) * 20, ground - 4 + Math.sin(ang) * 4.5, c('arcane', 3));
      // anel de dentro, com marcas de runa
      if (a % 2 === 0) put(g, cx + Math.cos(ang) * 14, ground - 4 + Math.sin(ang) * 3, c('arcane', 2));
      if (a % 8 === 0 && part >= 1) {
        put(g, cx + Math.cos(ang) * 17, ground - 4 + Math.sin(ang) * 3.7, c('arcane', 4));
        put(g, cx + Math.cos(ang) * 17, ground - 5 + Math.sin(ang) * 3.7, c('arcane', 3));
      }
    }
  };
  const pillar = (g: PixelCanvas, height: number, strong: boolean) => {
    for (let y = ground - 4; y > ground - 4 - height; y--) {
      const t = (ground - 4 - y) / height;
      const half = Math.round(12 * (1 - t * 0.4));
      for (let x = cx - half; x <= cx + half; x++) {
        const edge = Math.abs(x - cx) / half;
        if (edge > 0.7 && (x + y) % 2) continue;
        if (!strong && (x + y) % 2) continue;
        put(g, x, y, edge < 0.25 && strong ? c('arcane', 4) : edge < 0.6 ? c('arcane', 3) : c('arcane', 2));
      }
    }
  };
  const motes = (g: PixelCanvas, k: number) => {
    const rnd = seededRandom(1000 + k);
    for (let i = 0; i < 10; i++) {
      const x = cx - 18 + rnd() * 36;
      const y = ground - 8 - rnd() * 30 - k * 4;
      if (i % 3 === 0) glint(g, x, y, 1, c('arcane', 4), c('arcane', 3));
      else put(g, x, y, i % 2 ? c('arcane', 3) : c('arcane', 4));
    }
  };
  const f0 = new PixelCanvas(W, H);
  circle(f0, 0.35, false);
  const f1 = new PixelCanvas(W, H);
  circle(f1, 0.75, false);
  const f2 = new PixelCanvas(W, H);
  circle(f2, 1, false);
  pillar(f2, 20, false);
  const f3 = new PixelCanvas(W, H);
  circle(f3, 1, false);
  pillar(f3, 54, true);
  motes(f3, 3);
  const f4 = new PixelCanvas(W, H);
  circle(f4, 1, false);
  pillar(f4, 54, false);
  motes(f4, 4);
  const f5 = new PixelCanvas(W, H);
  circle(f5, 1, true);
  motes(f5, 5);
  return fx('arcane', 'Arcano', false, W, H, cx, ground, [[f0, 80], [f1, 80], [f2, 90], [f3, 160], [f4, 160], [f5, 170]]);
}

const BUILD: Record<Effect3Id, () => Animation> = {
  impact: fx3Impact,
  explosion: fx3Explosion,
  projectile: fx3Projectile,
  shield: fx3Shield,
  heal: fx3Heal,
  fire: fx3Fire,
  ice: fx3Ice,
  lightning: fx3Lightning,
  poison: fx3Poison,
  arcane: fx3Arcane,
};

export function effect3(id: Effect3Id): Animation {
  return BUILD[id]();
}

export function effect3Animations(): Animation[] {
  return EFFECTS3.map((e) => BUILD[e.id]());
}
