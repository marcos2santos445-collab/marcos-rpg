/**
 * Cutscene da carta (proposta aprovada em 14/12/2026): o interior da torre ao
 * amanhecer, com o aprendiz lendo a carta do mestre.
 *
 * Visual aprovado em 14/12/2026. Animação leve em loop: a chama tremula, a
 * poeira flutua no feixe de luz e o aprendiz respira.
 * Mesmo tamanho do Bosque (320×180) e mesma paleta v3.
 */
import { PixelCanvas, seededRandom } from '../pixel';
import type { Animation } from '../v2/anim';
import { FOREST3_SIZE, GROUND3_Y, bosquePhase } from './forest';
import { IDLE3, MAGE3_FRAME, drawMage3 } from './mage';
import { c, darken, lighten } from './palette';

export const TOWER3_SIZE = FOREST3_SIZE;
/** Onde o chão de tábuas começa. */
const FLOOR_Y = 132;
/** Janela em arco (o Bosque aparece por ela). */
const WIN = { x0: 224, x1: 282, y0: 26, y1: 104 } as const;
/** Mesa do mestre. */
const TABLE = { x0: 84, x1: 160, top: 112 } as const;
/** Pés do aprendiz. */
export const TOWER3_MAGE_X = 200;

type Rnd = () => number;

/** Quadros do loop (8 × 200 ms = 1,6 s). */
const TOWER3_STEPS = 8;
const TOWER3_FRAME_MS = 200;
/** Respiração: o tronco desce 1 pixel no meio do ciclo. */
const BREATH = [0, 0, 0, 1, 1, 1, 1, 0];
/** Chama: três formatos que se alternam sem padrão óbvio. */
const FLAME_STEP = [0, 1, 2, 1, 0, 2, 1, 2];

/** Um quadro parado da cena (o primeiro do loop). */
export function towerInterior(): PixelCanvas {
  return towerFrame(towerBackdrop(), 0);
}

/** A cena animada da carta, em loop. */
export function towerAnimation(): Animation {
  const bg = towerBackdrop();
  return {
    name: 'cutscene_tower_letter',
    label: 'Torre: o aprendiz lê a carta',
    frameWidth: TOWER3_SIZE.width,
    frameHeight: TOWER3_SIZE.height,
    originX: 0,
    originY: 0,
    loop: true,
    frames: Array.from({ length: TOWER3_STEPS }, (_, i) => ({ canvas: towerFrame(bg, i), ms: TOWER3_FRAME_MS })),
  };
}

/** Tudo que não se mexe: parede, chão, janela, móveis e o cajado. */
function towerBackdrop(): PixelCanvas {
  const { width: W, height: H } = TOWER3_SIZE;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(31);
  stoneWall(g, W, rnd);
  floor(g, W, H, rnd);
  window_(g);
  shelf(g, rnd);
  cobweb(g);
  chair(g);
  table(g);
  leaningStaff(g);
  return g;
}

function towerFrame(bg: PixelCanvas, step: number): PixelCanvas {
  const { width: W, height: H } = TOWER3_SIZE;
  const g = new PixelCanvas(W, H).blit(bg);
  apprentice(g, BREATH[step % TOWER3_STEPS]);
  lightBeam(g);
  dust(g, step);
  flame(g, FLAME_STEP[step % TOWER3_STEPS]);
  vignette(g, W, H);
  return g;
}

// ------------------------------------------------------------------ parede e chão

function stoneWall(g: PixelCanvas, W: number, rnd: Rnd): void {
  g.rect(0, 0, W, FLOOR_Y, c('rag', 1));
  const rowH = 9;
  for (let row = 0; row * rowH < FLOOR_Y; row++) {
    const y = row * rowH;
    let x = -(row % 2) * 9 - Math.floor(rnd() * 6);
    while (x < W) {
      const w = 13 + Math.floor(rnd() * 10);
      const face = rnd() < 0.3 ? c('rag', 3) : c('rag', 2);
      g.rect(x + 1, y + 1, w - 1, rowH - 1, face);
      g.span(y + 1, x + 1, x + w - 2, lighten(face)); // aresta de cima pega luz
      g.span(y + rowH - 1, x + 2, x + w - 1, darken(face)); // sombra embaixo
      // marcas e lascas
      if (rnd() < 0.45) g.set(x + 3 + Math.floor(rnd() * (w - 6)), y + 3 + Math.floor(rnd() * 4), darken(face));
      if (rnd() < 0.2) g.set(x + 2 + Math.floor(rnd() * (w - 4)), y + 4, darken(face, 2));
      x += w;
    }
  }
  // umidade escorrendo e musgo nas juntas de baixo
  for (let i = 0; i < 7; i++) {
    const x = 8 + Math.floor(rnd() * (W - 16));
    const len = 6 + Math.floor(rnd() * 14);
    const y0 = 10 + Math.floor(rnd() * 40);
    for (let y = y0; y < y0 + len; y++) if ((y + x) % 3) { const h = g.get(x, y); if (h) g.set(x, y, darken(h)); }
  }
  for (let x = 0; x < W; x++) {
    if (rnd() < 0.35) g.set(x, FLOOR_Y - 1, c('moss', 0));
    if (rnd() < 0.12) g.set(x, FLOOR_Y - 2, c('moss', 1));
  }
  // rodapé escuro
  g.span(FLOOR_Y - 1, 0, W - 1, c('bark', 1));
}

function floor(g: PixelCanvas, W: number, H: number, rnd: Rnd): void {
  for (let y = FLOOR_Y; y < H; y++) {
    const band = Math.floor((y - FLOOR_Y) / 6); // tábuas mais largas perto de quem olha
    const base = band % 2 === 0 ? c('wood', 1) : c('wood', 2);
    g.span(y, 0, W - 1, base);
  }
  // linhas entre as tábuas e emendas
  let y = FLOOR_Y;
  let h = 5;
  while (y < H) {
    g.span(y, 0, W - 1, c('wood', 0));
    for (let x = Math.floor(rnd() * 40); x < W; x += 36 + Math.floor(rnd() * 40)) {
      for (let k = 1; k < h && y + k < H; k++) g.set(x, y + k, c('wood', 0));
    }
    // veios
    for (let i = 0; i < 10; i++) {
      const vx = Math.floor(rnd() * W);
      const vy = y + 2 + Math.floor(rnd() * Math.max(1, h - 3));
      if (vy < H) g.span(vy, vx, vx + 3 + Math.floor(rnd() * 6), darken(g.get(vx, vy) ?? c('wood', 1)));
    }
    y += h + 1;
    h += 1;
  }
  // tapete gasto embaixo do aprendiz
  for (let yy = 141; yy < 158; yy++) {
    const inset = Math.floor((158 - yy) / 4);
    for (let x = 170 + inset; x < 236 - inset; x++) {
      const border = yy === 141 || yy === 157 || x === 170 + inset || x === 235 - inset;
      const stripe = (yy - 141) % 6 === 2;
      g.set(x, yy, border ? c('fungus', 0) : stripe ? c('dirt', 3) : (x + yy) % 7 === 0 ? c('fungus', 0) : c('fungus', 1));
    }
  }
}

// ------------------------------------------------------------------ janela com o Bosque

function inArch(x: number, y: number): boolean {
  const { x0, x1, y0, y1 } = WIN;
  if (x < x0 || x > x1 || y > y1) return false;
  const r = (x1 - x0) / 2;
  const cx = x0 + r;
  const topCenter = y0 + r;
  if (y >= topCenter) return y >= y0;
  return (x - cx) ** 2 + (y - topCenter) ** 2 <= r * r;
}

function window_(g: PixelCanvas): void {
  const { x0, x1, y0, y1 } = WIN;
  // vão fundo na pedra (o recuo)
  for (let y = y0 - 5; y <= y1 + 4; y++) {
    for (let x = x0 - 5; x <= x1 + 5; x++) {
      const near = !inArch(x, y) && (inArch(x + 4, y + 4) || inArch(x - 4, y + 4) || inArch(x, y + 5) || inArch(x + 4, y) || inArch(x - 4, y));
      if (near) g.set(x, y, x < (x0 + x1) / 2 ? c('rag', 0) : c('rag', 1));
    }
  }
  // o Bosque lá fora, mais claro (amanhecer)
  const forest = bosquePhase(1);
  const ox = 132 - x0;
  const oy = 46 - y0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inArch(x, y)) continue;
      const col = forest.get(x + ox, y + oy) ?? c('haze', 3);
      g.set(x, y, lighten(col, y < y0 + 24 ? 2 : 1));
    }
  }
  // névoa da manhã na parte de cima
  for (let y = y0; y < y0 + 30; y++) {
    for (let x = x0; x <= x1; x++) {
      if (inArch(x, y) && (x + y) % 2 === 0) g.set(x, y, c('haze', 5));
    }
  }
  // caixilho de madeira em cruz
  const mx = Math.round((x0 + x1) / 2);
  for (let y = y0; y <= y1; y++) if (inArch(mx, y)) g.rect(mx - 1, y, 2, 1, c('wood', 1));
  g.span(64, x0, x1, c('wood', 1));
  g.span(65, x0, x1, c('wood', 0));
  // parapeito de pedra
  g.rect(x0 - 7, y1 + 1, x1 - x0 + 15, 4, c('rag', 3));
  g.span(y1 + 1, x0 - 7, x1 + 7, c('rag', 4));
  g.span(y1 + 4, x0 - 7, x1 + 7, c('rag', 1));
  // um vasinho de planta seca no parapeito
  g.rect(x1 - 12, y1 - 4, 6, 5, c('dirt', 3));
  g.span(y1 - 4, x1 - 13, x1 - 6, c('dirt', 4));
  g.dots([[x1 - 10, y1 - 6], [x1 - 9, y1 - 8], [x1 - 11, y1 - 9], [x1 - 8, y1 - 10], [x1 - 9, y1 - 5]], c('moss', 1));
}

// ------------------------------------------------------------------ móveis

function shelf(g: PixelCanvas, rnd: Rnd): void {
  const x0 = 12;
  const x1 = 70;
  const top = 30;
  // fundo escuro e laterais
  g.rect(x0, top, x1 - x0, FLOOR_Y - top, c('bark', 1));
  g.rect(x0 - 3, top - 3, 4, FLOOR_Y - top + 3, c('wood', 2));
  g.rect(x1 - 1, top - 3, 4, FLOOR_Y - top + 3, c('wood', 2));
  g.span(top - 3, x0 - 3, x1 + 2, c('wood', 3));
  g.rect(x0 - 3, top - 4, x1 - x0 + 6, 1, c('wood', 1));
  const shelves = [56, 82, 108, FLOOR_Y - 1];
  for (const sy of shelves) {
    g.span(sy, x0, x1 - 1, c('wood', 3));
    g.span(sy + 1, x0, x1 - 1, c('wood', 1));
  }
  const BOOK = [c('leather', 2), c('leather', 3), c('fungus', 0), c('fungus', 1), c('robe', 2), c('moss', 1), c('tunic', 2)];
  let prev = top;
  shelves.forEach((sy, si) => {
    let x = x0 + 1;
    // um vão vazio em cada prateleira: livros que o mestre levou
    const gapAt = x0 + 10 + Math.floor(rnd() * 30);
    while (x < x1 - 3) {
      if (Math.abs(x - gapAt) < 6) { x += 12; continue; }
      if (si === 1 && x > x0 + 38) {
        bottle(g, x + 2, sy - 1, rnd);
        x += 7;
        continue;
      }
      const w = 3 + Math.floor(rnd() * 3);
      const h = Math.min(sy - prev - 4, 12 + Math.floor(rnd() * 9));
      const col = BOOK[Math.floor(rnd() * BOOK.length)];
      const leaning = rnd() < 0.15;
      for (let yy = 0; yy < h; yy++) {
        const shift = leaning ? Math.floor(yy / 5) : 0;
        g.span(sy - 1 - yy, x + shift, x + shift + w - 1, col);
        g.set(x + shift, sy - 1 - yy, lighten(col));
      }
      g.span(sy - h, x, x + w - 1, darken(col)); // topo do livro
      if (h > 8) g.span(sy - 1 - Math.floor(h / 3), x + 1, x + w - 2, c('trim', 1)); // título
      x += w + (rnd() < 0.2 ? 1 : 0);
    }
    prev = sy;
  });
}

function bottle(g: PixelCanvas, x: number, base: number, rnd: Rnd): void {
  const h = 6 + Math.floor(rnd() * 3);
  g.rect(x - 2, base - h + 3, 5, h - 3, c('glass', 1));
  g.rect(x - 1, base - h, 3, 3, c('glass', 1));
  g.set(x - 1, base - h + 4, c('glass', 2));
  g.span(base - h, x - 1, x + 1, c('dirt', 3)); // rolha
  g.rect(x - 1, base - 3, 3, 2, c('moss', 1)); // resto de líquido
}

function cobweb(g: PixelCanvas): void {
  const col = c('haze', 4);
  for (let i = 0; i < 18; i++) {
    g.set(i, 0, col);
    g.set(0, i, col);
    if (i < 14) g.set(i, i, col);
  }
  for (const r of [5, 10, 15]) for (let k = 0; k <= r; k += 2) g.set(k, r - k, col);
}

function chair(g: PixelCanvas): void {
  // a cadeira do mestre, afastada e vazia
  const x = 66;
  g.rect(x, 96, 3, 55, c('wood', 2)); // encosto e perna de trás
  g.rect(x + 1, 96, 1, 55, c('wood', 3));
  for (const yy of [102, 109]) g.span(yy, x, x + 14, c('wood', 2));
  g.rect(x, 124, 20, 3, c('wood', 3)); // assento
  g.span(124, x, x + 19, c('wood', 4));
  g.rect(x + 17, 127, 3, 24, c('wood', 2)); // perna da frente
  g.rect(x + 3, 127, 2, 22, c('wood', 1));
  g.span(151, x - 1, x + 21, c('bark', 1)); // sombra
}

function table(g: PixelCanvas): void {
  const { x0, x1, top } = TABLE;
  // sombra no chão
  for (let x = x0 - 2; x <= x1 + 6; x++) for (let y = 150; y < 154; y++) { const h = g.get(x, y); if (h && (x + y) % 2 === 0) g.set(x, y, darken(h)); }
  // tampo
  g.rect(x0, top, x1 - x0, 3, c('wood', 3));
  g.span(top, x0, x1 - 1, c('wood', 4));
  g.rect(x0, top + 3, x1 - x0, 3, c('wood', 1));
  // pernas
  for (const lx of [x0 + 3, x1 - 7]) {
    g.rect(lx, top + 6, 4, 152 - top - 6, c('wood', 2));
    g.rect(lx, top + 6, 1, 152 - top - 6, c('wood', 3));
  }
  g.span(top + 22, x0 + 7, x1 - 8, c('wood', 1)); // travessa
  // vela quase no fim, com cera escorrida
  const vx = 98;
  g.rect(vx, top - 5, 4, 5, c('trim', 3));
  g.set(vx, top - 5, c('trim', 2));
  g.dots([[vx - 1, top - 1], [vx + 4, top - 2], [vx + 4, top - 1], [vx - 2, top - 1]], c('trim', 2));
  g.set(vx + 2, top - 6, c('ink', 2)); // pavio (a chama é desenhada em cada quadro)
  // brilho quente fraco em volta da vela
  for (let y = top - 18; y < top; y++) {
    for (let x = vx - 14; x < vx + 18; x++) {
      const d = (x - vx - 2) ** 2 + (y - top + 8) ** 2;
      const h = g.get(x, y);
      if (h && d < 150 && d > 6 && (x + y) % 2 === 0) g.set(x, y, lighten(h));
    }
  }
  // tinteiro e pena
  g.rect(112, top - 4, 5, 4, c('ink', 2));
  g.span(top - 4, 112, 116, c('glass', 0));
  g.line(115, top - 5, 121, top - 14, c('trim', 3));
  g.line(116, top - 5, 122, top - 13, c('trim', 2));
  // envelope aberto e um livro fechado
  g.rect(126, top - 2, 12, 2, c('trim', 2));
  g.span(top - 3, 127, 136, c('trim', 3));
  g.line(126, top - 2, 131, top - 1, c('trim', 1));
  g.rect(142, top - 4, 12, 4, c('leather', 2));
  g.span(top - 4, 142, 153, c('leather', 3));
  g.span(top - 2, 143, 153, c('trim', 2));
}

function leaningStaff(g: PixelCanvas): void {
  // o cajado que o mestre deixou, encostado na mesa
  const pts = g.line(164, 151, 156, 70, c('wood', 3));
  for (const [x, y] of pts) {
    g.set(x - 1, y, c('ink', 1));
    g.set(x + 1, y, c('wood', 2));
    g.set(x + 2, y, c('ink', 1));
    if (y % 9 === 0) g.set(x + 1, y, c('wood', 1)); // nós
  }
  g.line(157, 76, 151, 68, c('wood', 3));
  g.line(157, 74, 160, 66, c('wood', 2));
  g.dots([[150, 67], [161, 65], [160, 64]], c('moss', 2)); // folhinha
}

// ------------------------------------------------------------------ o aprendiz

/** Vela na mesa: pavio em (CANDLE.x, CANDLE.y). */
const CANDLE = { x: 100, y: TABLE.top - 6 } as const;

function flame(g: PixelCanvas, shape: number): void {
  const { x, y } = CANDLE;
  const SHAPES: [number, number][][] = [
    [[0, -1], [0, -2], [-1, -2], [0, -3]],
    [[0, -1], [0, -2], [1, -2], [0, -3], [1, -4]],
    [[0, -1], [0, -2], [-1, -1], [0, -3], [-1, -3]],
  ];
  for (const [dx, dy] of SHAPES[shape]) g.set(x + dx, y + dy, c('fungus', 4));
  g.set(x, y - 2, c('sun', 2)); // miolo claro
}

function apprentice(g: PixelCanvas, breath = 0): void {
  // segura a carta na altura do peito, sem o cajado; respira (o tronco desce 1 px)
  const hand: [number, number] = [45, 37 + breath];
  const mage = drawMage3({ ...IDLE3, body: [0, breath], noStaff: true, hand }, 'franjas');
  const ox = TOWER3_MAGE_X - MAGE3_FRAME.originX;
  const oy = GROUND3_Y - MAGE3_FRAME.originY;
  // sombra no tapete
  for (let x = TOWER3_MAGE_X - 14; x < TOWER3_MAGE_X + 14; x++) for (const y of [151, 152]) { const h = g.get(x, y); if (h) g.set(x, y, darken(h, 2)); }
  g.blit(mage, ox, oy);
  // a carta: pergaminho um pouco dobrado, com as linhas escritas, na mão à frente do peito
  const lx = TOWER3_MAGE_X + 2;
  const ly = GROUND3_Y - 44 + breath;
  g.rect(lx, ly, 9, 11, c('trim', 3));
  g.span(ly, lx, lx + 8, c('trim', 2));
  g.rect(lx + 8, ly + 1, 1, 10, c('trim', 1));
  for (const yy of [2, 4, 6, 8]) g.span(ly + yy, lx + 1, lx + (yy === 8 ? 4 : 6), c('rag', 3));
  g.span(ly + 11, lx, lx + 8, c('ink', 1));
  g.rect(lx - 1, ly, 1, 11, c('ink', 1));
  g.rect(lx + 9, ly, 1, 11, c('ink', 1));
  g.span(ly - 1, lx, lx + 8, c('ink', 1));
  // dedos por cima da carta
  g.dots([[lx + 1, ly + 7], [lx + 1, ly + 8], [lx + 2, ly + 8]], c('skin', 3));
}

// ------------------------------------------------------------------ luz

/** Inclinação do feixe: pixels para a esquerda a cada pixel para baixo. */
const SLOPE = 1.6;

/** Feixe de luz da janela até o chão. */
function lightBeam(g: PixelCanvas): void {
  // de cada ponto da janela, a luz desce para a esquerda
  const slope = SLOPE;
  const H = TOWER3_SIZE.height;
  for (let y = WIN.y0 + 10; y < H; y++) {
    for (let x = 0; x < TOWER3_SIZE.width; x++) {
      // volta pela diagonal até a altura do parapeito e vê se cai dentro da janela
      const back = WIN.y1 - y;
      const sx = x - back * slope;
      const inside = y > WIN.y1 ? sx > WIN.x0 + 4 && sx < WIN.x1 - 4 : false;
      if (!inside) continue;
      const h = g.get(x, y);
      if (!h) continue;
      const onFloor = y >= FLOOR_Y;
      if (onFloor) g.set(x, y, (x + y) % 2 === 0 ? lighten(h, 2) : lighten(h));
      else if ((x + y) % 4 === 0) g.set(x, y, lighten(h));
    }
  }
}

/** Poeira no feixe: cada grão sobe e desce devagar, sem sair do lugar (loop perfeito). */
const DRIFT = [0, 0, 1, 1, 1, 1, 0, 0];
function dust(g: PixelCanvas, step: number): void {
  const rnd = seededRandom(77);
  for (let i = 0; i < 12; i++) {
    const y0 = WIN.y1 + 4 + Math.floor(rnd() * (FLOOR_Y - WIN.y1 - 8));
    const t0 = rnd();
    const phase = Math.floor(rnd() * TOWER3_STEPS);
    const y = y0 + DRIFT[(step + phase) % TOWER3_STEPS];
    const x = Math.round(WIN.x0 + 8 + t0 * (WIN.x1 - WIN.x0 - 16) + (y - WIN.y1) * SLOPE * -1);
    const h = g.get(x, y);
    if (h) g.set(x, y, lighten(h, 3));
  }
}

function vignette(g: PixelCanvas, W: number, H: number): void {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x - W * 0.6) / (W * 0.6);
      const ny = (y - H * 0.6) / (H * 0.62);
      const d = nx * nx * 0.9 + ny * ny;
      const here = g.get(x, y);
      if (!here || d < 0.55) continue;
      const steps = d > 1.1 ? 2 : d > 0.8 || (x + y) % 2 === 0 ? 1 : 0;
      if (steps) g.set(x, y, darken(here, steps));
    }
  }
}

// ------------------------------------------------------------------ close da carta

export const LETTER3_SIZE = { width: 120, height: 150 } as const;

/**
 * O pergaminho da carta em close (o texto vai por cima, em HTML). Papel velho
 * com bordas gastas, uma dobra em cruz, manchas e o lacre de cera partido.
 */
export function letterParchment(): PixelCanvas {
  const { width: W, height: H } = LETTER3_SIZE;
  const g = new PixelCanvas(W, H);
  const rnd = seededRandom(5);
  // bordas irregulares: cada linha tem um recuo pequeno à esquerda e à direita
  const left: number[] = [];
  const right: number[] = [];
  let l = 2;
  let r = 2;
  for (let y = 0; y < H; y++) {
    if (rnd() < 0.35) l = Math.max(1, Math.min(4, l + (rnd() < 0.5 ? -1 : 1)));
    if (rnd() < 0.35) r = Math.max(1, Math.min(4, r + (rnd() < 0.5 ? -1 : 1)));
    left.push(l);
    right.push(r);
  }
  const top = (x: number) => 2 + ((x * 7) % 5 === 0 ? 1 : 0) + (x % 13 === 0 ? 1 : 0);
  const bottom = (x: number) => H - 3 - ((x * 5) % 7 === 0 ? 1 : 0);
  for (let y = 0; y < H; y++) {
    for (let x = left[y]; x < W - right[y]; x++) {
      if (y < top(x) || y > bottom(x)) continue;
      // cantos dobrados (cortados)
      if (x + y < 8 || W - x + (H - y) < 10) continue;
      g.set(x, y, c('trim', 3));
    }
  }
  // tom mais escuro perto das bordas (papel velho)
  for (const p of g.filled()) {
    const edge = Math.min(p.x - left[p.y], W - right[p.y] - 1 - p.x, p.y - top(p.x), bottom(p.x) - p.y);
    if (edge < 2) g.set(p.x, p.y, c('trim', 1));
    else if (edge < 5 && (p.x + p.y) % 2 === 0) g.set(p.x, p.y, c('trim', 2));
  }
  // dobra em cruz
  const fy = Math.floor(H / 2);
  const fx = Math.floor(W / 2);
  for (let x = 0; x < W; x++) {
    if (g.get(x, fy)) g.set(x, fy, c('trim', 2));
    if (g.get(x, fy + 1) && x % 2 === 0) g.set(x, fy + 1, c('trim', 2));
  }
  for (let y = 0; y < H; y++) if (g.get(fx, y) && y % 2 === 0) g.set(fx, y, c('trim', 2));
  // manchas de umidade
  for (let i = 0; i < 6; i++) {
    const cx = 10 + Math.floor(rnd() * (W - 20));
    const cy = 10 + Math.floor(rnd() * (H - 20));
    const rad = 3 + Math.floor(rnd() * 5);
    for (let y = cy - rad; y <= cy + rad; y++) {
      for (let x = cx - rad; x <= cx + rad; x++) {
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        const h = g.get(x, y);
        if (h && d <= rad * rad && (x + y) % 2 === 0) g.set(x, y, darken(h));
      }
    }
  }
  // lacre de cera partido no alto
  const sx = fx;
  const sy = 9;
  for (let y = -4; y <= 4; y++) {
    for (let x = -5; x <= 5; x++) {
      if (x * x + y * y > 20) continue;
      if (Math.abs(x - y * 0.4) < 0.8) continue; // a rachadura
      g.set(sx + x, sy + y, x * x + y * y > 12 ? c('fungus', 1) : c('fungus', 2));
    }
  }
  g.dots([[sx - 2, sy - 2], [sx + 2, sy - 1]], c('fungus', 3));
  g.outline(c('ink', 1));
  return g;
}
