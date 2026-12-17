/**
 * Texturas da interface (escolhidas em 17/12/2026: pedra no fundo e veios de
 * madeira nos cartões e botões; as tábuas ficaram de reserva). Desenhadas em pixel, com as
 * cores da arte v3, e todas emendam sem costura (o que sai por um lado entra
 * pelo outro), para repetir no fundo, nos cartões e nos botões.
 */
import { PixelCanvas, seededRandom, type Color } from '../pixel';
import { c, darken, lighten } from './palette';

type Rnd = () => number;

/** Pinta dando a volta nas bordas, para a textura emendar com a vizinha. */
function wrap(g: PixelCanvas, x: number, y: number, col: Color): void {
  g.set(((x % g.width) + g.width) % g.width, ((y % g.height) + g.height) % g.height, col);
}

/** Veios de madeira numa faixa: riscos horizontais que às vezes descem um pixel. */
function grainRuns(rnd: Rnd, w: number, h: number, put: (x: number, y: number, light: boolean) => void, density = 1): void {
  for (let y = 0; y < h; y++) {
    if (rnd() > 0.75 * density) continue;
    let x = Math.floor(rnd() * w);
    const runs = rnd() < 0.55 ? 1 : 2;
    for (let k = 0; k < runs; k++) {
      const len = 4 + Math.floor(rnd() * 14);
      const light = rnd() < 0.22;
      let dy = 0;
      for (let i = 0; i < len; i++) {
        if (i > 2 && rnd() < 0.08) dy = dy === 0 ? 1 : 0;
        put(x + i, y + dy, light);
      }
      x += len + 3 + Math.floor(rnd() * 14);
    }
  }
}

/**
 * Veios transparentes (escuro de tinta e claro de pergaminho, com pouca
 * força), para pôr por cima de qualquer cartão ou botão: a cor de baixo
 * continua a mesma, só ganha o desenho da madeira.
 */
export function grainOverlay(w = 48, h = 24, seed = 11): PixelCanvas {
  const g = new PixelCanvas(w, h);
  const rnd = seededRandom(seed);
  const dark = 'rgba(13, 11, 10, 0.2)';
  const light = 'rgba(232, 217, 192, 0.06)';
  grainRuns(rnd, w, h, (x, y, isLight) => wrap(g, x, y, isLight ? light : dark));
  // dois nós de madeira
  for (let k = 0; k < 2; k++) {
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0]] as const) wrap(g, x + dx, y + dy, dark);
    wrap(g, x, y, 'rgba(13, 11, 10, 0.35)');
  }
  return g;
}

/** Fundo de tábuas escuras pregadas (como o assoalho e as mesas da torre). */
export function planksBackground(seed = 5): PixelCanvas {
  const W = 64;
  const H = 64;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(seed);
  const tones = [c('ink', 1), c('ink', 2), c('bark', 1)];
  const plankH = 8;
  for (let row = 0; row < H / plankH; row++) {
    const y0 = row * plankH;
    for (let x = 0; x < W; x++) wrap(g, x, y0, c('ink', 0)); // fresta entre as tábuas
    let x = Math.floor(rnd() * W);
    const end = x + W;
    while (x < end) {
      const len = Math.min(22 + Math.floor(rnd() * 26), end - x);
      const base = tones[Math.floor(rnd() * tones.length)];
      for (let i = 0; i < len; i++) {
        for (let y = 1; y < plankH; y++) wrap(g, x + i, y0 + y, base);
        if (i > 0) wrap(g, x + i, y0 + 1, lighten(base)); // aresta de cima pega luz
      }
      // emenda entre duas tábuas, com um prego de cada lado
      for (let y = 1; y < plankH; y++) wrap(g, x, y0 + y, c('ink', 0));
      if (len > 8) {
        wrap(g, x + 2, y0 + 3, c('bark', 4));
        wrap(g, x + 2, y0 + 4, c('ink', 0));
        wrap(g, x + len - 2, y0 + 3, c('bark', 4));
        wrap(g, x + len - 2, y0 + 4, c('ink', 0));
      }
      // veios dentro da tábua
      if (len > 10) grainRuns(rnd, len - 6, plankH - 3, (gx, gy, light) => wrap(g, x + 3 + (gx % (len - 6)), y0 + 2 + Math.min(gy, plankH - 3), light ? lighten(base) : darken(base)), 0.9);
      x += len;
    }
  }
  return g;
}

/** Fundo de parede de pedra escura (a mesma da torre do mestre, bem mais apagada). */
export function stoneBackground(seed = 3): PixelCanvas {
  const W = 64;
  const H = 64;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(seed);
  const faces = [c('ink', 1), c('rag', 0), c('ink', 2)];
  const rowH = 8;
  g.rect(0, 0, W, H, c('ink', 0));
  for (let row = 0; row < H / rowH; row++) {
    const y0 = row * rowH;
    let x = Math.floor(rnd() * W);
    const end = x + W;
    while (x < end) {
      const w = Math.min(10 + Math.floor(rnd() * 12), end - x);
      const face = faces[Math.floor(rnd() * faces.length)];
      for (let i = 1; i < w; i++) {
        for (let y = 1; y < rowH; y++) wrap(g, x + i, y0 + y, face);
        wrap(g, x + i, y0 + 1, lighten(face)); // aresta de cima pega luz
        if (i > 1) wrap(g, x + i, y0 + rowH - 1, darken(face)); // sombra embaixo
      }
      // lascas e marcas
      if (rnd() < 0.6) wrap(g, x + 2 + Math.floor(rnd() * Math.max(1, w - 4)), y0 + 3 + Math.floor(rnd() * 3), darken(face));
      if (rnd() < 0.25) wrap(g, x + 2 + Math.floor(rnd() * Math.max(1, w - 4)), y0 + 4, lighten(face));
      x += w;
    }
  }
  // musgo bem escuro em algumas juntas
  for (let i = 0; i < 10; i++) wrap(g, Math.floor(rnd() * W), Math.floor(rnd() / rowH * H) * rowH, c('moss', 0));
  return g;
}

/**
 * Moldura grande (N×N, fatia de 4 px) com veios de madeira no miolo, para os
 * painéis e botões da batalha. O miolo emenda sem costura, então o CSS pode
 * repetir em vez de esticar.
 */
function texturedFrame(N: number, face: Color, top: Color, bottom: Color, seed: number, innerTop?: Color, density = 0.8): PixelCanvas {
  const g = new PixelCanvas(N, N);
  const rnd = seededRandom(seed);
  g.rect(1, 1, N - 2, N - 2, face);
  // veios só no miolo (dentro da fatia de 4 px), dando a volta nele
  const inner = N - 8;
  grainRuns(rnd, inner, inner, (x, y, light) => {
    const px = 4 + (((x % inner) + inner) % inner);
    const py = 4 + (((y % inner) + inner) % inner);
    g.set(px, py, light ? lighten(face) : darken(face));
  }, density);
  const ink = c('ink', 1);
  for (let i = 2; i < N - 2; i++) g.set(i, 0, ink).set(i, N - 1, ink).set(0, i, ink).set(N - 1, i, ink);
  g.set(1, 1, ink).set(N - 2, 1, ink).set(1, N - 2, ink).set(N - 2, N - 2, ink);
  for (let i = 2; i < N - 2; i++) g.set(i, 1, top).set(1, i, top).set(i, N - 2, bottom).set(N - 2, i, bottom);
  if (innerTop) for (let i = 3; i < N - 3; i++) g.set(i, 2, innerTop);
  return g;
}

/** Painel da batalha com veios (mesmas cores do painel liso de ui.ts). */
export function panelFrameTex3(): PixelCanvas {
  const g = texturedFrame(36, c('bark', 2), c('bark', 4), c('bark', 1), 21, c('trim', 1));
  // o painel liso tem a lateral esquerda um tom abaixo da de cima
  for (let i = 2; i < 34; i++) g.set(1, i, c('bark', 3));
  return g;
}

/** Botão da batalha com veios: 'up' (solto), 'down' (apertado) e 'off' (desligado). */
export function buttonFrameTex3(state: 'up' | 'down' | 'off'): PixelCanvas {
  const face = state === 'off' ? c('rag', 2) : c('tunic', 3);
  const light = state === 'off' ? c('rag', 3) : c('tunic', 5);
  const dark = state === 'off' ? c('rag', 1) : c('tunic', 1);
  const [top, bottom] = state === 'down' ? [dark, light] : [light, dark];
  // Menos veios que o painel: o texto do botão precisa ler fácil.
  const g = texturedFrame(36, face, top, bottom, 31, undefined, 0.35);
  if (state !== 'down') for (let i = 2; i < 34; i++) g.set(i, 33, bottom);
  return g;
}
