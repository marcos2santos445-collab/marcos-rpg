/**
 * Mago Aprendiz — estilo v3 (aprovado em 14/12/2026).
 *
 * Proporção ~5 cabeças: cabeça de 10 px, 49 px da cabeça aos pés, ~63 px com o
 * chapéu. Visto em 3/4, virado para a direita. Luz de cima e da direita.
 * Rosto simples (só pele com luz e sombra, sem olhos/nariz/boca), como na referência.
 *
 * Quadro 100×88, origem (45, 85) = centro dos pés. O quadro é largo para caber
 * o cajado nos golpes. As peças (capa, botas, saia do manto, tronco, capa curta,
 * cabeça, chapéu, braço, cajado) são desenhadas separadas, numa POSE, para
 * manter o sistema modular por nível.
 *
 * Coordenadas "base": as mesmas da amostra (pés em y 68, corpo entre x 17 e 45).
 * A classe Pen soma o deslocamento do quadro (OX, OY) e o da pose.
 *
 * Quatro visuais com as MESMAS poses (15/12/2026):
 * - 'franjas' (nível 1, Aprendiz): sem chapéu, cabelo crespo volumoso, túnica
 *   rústica de pano com bordas desfiadas (decote em V, mangas curtas largas,
 *   costura franjada na frente, duas camadas até acima do joelho) e o galho
 *   bruto em forquilha como cajado (sem pedra e sem brilho).
 * - 'simples' (guardado): túnica lisa, calça e uma vara reta mais polida.
 * - 'trapos' (guardado): túnica gasta com remendos, corda na cintura, pernas
 *   enroladas em faixas, chapéu de pano e um galho bruto em forquilha.
 * - 'manto' (guardado): manto com capa, botas e cajado com cristal.
 */
import { PixelCanvas } from '../pixel';
import type { Animation, Frame } from '../v2/anim';
import { c, rimLight } from './palette';

const OX = 14;
const OY = 16;
/** Linha (base) da sola das botas. */
const GROUND = 68;
/** Distância da mão até o cristal do cajado. */
const STAFF_UP = 34;
/** Distância da mão até a ponta do cajado em cada visual (a vara simples é mais curta). */
const REACH: Record<'franjas' | 'simples' | 'trapos' | 'manto', number> = { franjas: STAFF_UP, simples: 26, trapos: STAFF_UP, manto: STAFF_UP };

export const MAGE3_FRAME = { width: 100, height: 88, originX: 31 + OX, originY: GROUND + 1 + OY } as const;

export type Mage3Outfit = 'franjas' | 'simples' | 'trapos' | 'manto';
/** Nome de cada visual nos arquivos e na demonstração. */
export const MAGE3_OUTFITS: Record<Mage3Outfit, { id: string; label: string }> = {
  franjas: { id: 'apprentice', label: 'Aprendiz: túnica franjada e galho bruto (nível 1)' },
  simples: { id: 'plain', label: 'Túnica lisa e vara reta (guardado)' },
  trapos: { id: 'tattered', label: 'Trapos, chapéu de pano e galho (depois do Rei Slime)' },
  manto: { id: 'adept', label: 'Manto e cajado de cristal (guardado)' },
};

export type Mage3Fx = 'smear' | 'impact' | 'ward' | 'charge' | 'burst' | 'sparkle';

export interface Mage3Pose {
  /** Deslocamento do tronco, cabeça, chapéu e braço (respiração, inclinação). */
  body: [number, number];
  /** A saia do manto inteira desloca este tanto na horizontal. */
  hem: number;
  /** Só a barra (parte de baixo) balança. */
  sway: number;
  /** Deslocamento horizontal da bota de trás e da da frente. */
  feet: [number, number];
  /** Bota de trás / da frente levantada (caminhada, pulo). */
  footLift?: [number, number];
  /** Onde a mão segura o cajado (coordenadas base). */
  hand: [number, number];
  /** Ângulo do cajado em graus (90 = em pé; 0 = apontando para a frente). */
  staff: number;
  /** Quanto o cajado passa abaixo da mão (se omitido, vai até o chão quando está em pé). */
  staffDown?: number;
  /** Ponta do chapéu balança (-1, 0, 1, 2). */
  hatTip: number;
  /** Brilho do cristal (0 a 2). */
  glow: number;
  /** Braço e cajado atrás do corpo (golpe preparado por trás da cabeça). */
  armBehind?: boolean;
  /** Pulo: o desenho inteiro sobe estes pixels. */
  jump?: number;
  noStaff?: boolean;
  noHat?: boolean;
  fx?: Mage3Fx;
  fxStep?: number;
  /** Comprimento da mão até a ponta do cajado (preenchido pelo visual). */
  reach?: number;
}

/** Mão em repouso: o braço desce colado ao corpo e o antebraço vem para a frente segurar o cajado. */
const REST: [number, number] = [41, 41];
export const IDLE3: Mage3Pose = { body: [0, 0], hem: 0, sway: 0, feet: [-1, 0], hand: REST, staff: 90, hatTip: 0, glow: 0 };
const pose = (p: Partial<Mage3Pose>): Mage3Pose => ({ ...IDLE3, ...p });

type Pal = Readonly<Record<string, string>>;

/** Pincel com deslocamento: desenha em coordenadas base. */
class Pen {
  constructor(
    readonly g: PixelCanvas,
    readonly dx = 0,
    readonly dy = 0,
  ) {}
  set(x: number, y: number, col: string): this {
    this.g.set(Math.round(x) + OX + this.dx, Math.round(y) + OY + this.dy, col);
    return this;
  }
  get(x: number, y: number): string | null {
    return this.g.get(Math.round(x) + OX + this.dx, Math.round(y) + OY + this.dy);
  }
  span(y: number, x0: number, x1: number, col: string): this {
    for (let x = x0; x <= x1; x++) this.set(x, y, col);
    return this;
  }
  spans(y0: number, ranges: readonly (readonly [number, number])[], col: string): this {
    ranges.forEach(([a, b], i) => this.span(y0 + i, a, b, col));
    return this;
  }
  rect(x: number, y: number, w: number, h: number, col: string): this {
    for (let yy = y; yy < y + h; yy++) this.span(yy, x, x + w - 1, col);
    return this;
  }
  stamp(rows: readonly string[], pal: Pal, x: number, y: number): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]];
        if (col) this.set(x + i, y + j, col);
      }
    });
    return this;
  }
  at(dx: number, dy: number): Pen {
    return new Pen(this.g, this.dx + dx, this.dy + dy);
  }
}

// ------------------------------------------------------------------ peças fixas (stamps)

/**
 * Cabeça simples, como na referência: o rosto é só pele com luz e sombra
 * (sem olhos, nariz ou boca desenhados). A aba do chapéu faz sombra na testa.
 */
const HEAD = [
  '..hhhhhhh...',
  '.hjjhhhhhh..',
  'hhjhhhhhsss.',
  'hhhhhsKKKKk.',
  'hhhhsKKKkkk.',
  'hhhsKKKKkkk.',
  'hhssKKKKKkk.',
  'hhsKKKKKKkk.',
  '.hsKKKKKKk..',
  '..sKKKKKs...',
  '...sssss....',
];
/**
 * Cabeça sem chapéu com cabelo crespo/cacheado volumoso: os cachos são pontinhos
 * de luz e sombra; a luz vem de cima e da direita.
 */
const HEAD_CURLY = [
  '.....hhhhhh.....',
  '...hhHhjHhjh....',
  '..hHhHjHHjHjh...',
  '.hdHhHhjHhjHjh..',
  '.hHdHhHhHjHhjHh.',
  'hdHhdHhHhHhjHhh.',
  'hHdHhdHhHhHhHjh.',
  'hdHhHdhHhHhHhHh.',
  'hHdhHhdhKKKKkk..',
  'hdHhHhsKKKKKkk..',
  'hhdHhhsKKKKKkk..',
  '.hdHhsKKKKKKkk..',
  '.hHdhsKKKKKKkk..',
  '..hdhsKKKKKKk...',
  '...h.sKKKKKs....',
  '......sssss.....',
];
/** Cabeça para os visuais com chapéu: os cachos aparecem atrás, por baixo da aba. */
const CURL = ['hH', 'Hd', 'dH', 'Hh'];
const HEAD_HAT_CURLY = HEAD.map((row, i) => {
  const back = i === 0 || i > 9 ? '..' : CURL[i % 4];
  const textured = [...row].map((ch, j) => (ch === 'h' ? ((i + j) % 3 === 0 ? 'H' : (i + j) % 5 === 0 ? 'd' : 'h') : ch)).join('');
  return back + textured;
});
const HEAD_PAL = { d: c('hair', 0), h: c('hair', 1), H: c('hair', 2), j: c('hair', 3), K: c('skin', 2), k: c('skin', 3), s: c('skin', 1) };
const POUCH = ['.nnn.', 'NnnnM', 'nnnnM', 'nNnnM', '.MMM.'];
const HAND = ['KKk', 'KKk', 'sKs'];

// ------------------------------------------------------------------ desenho de um quadro

export function drawMage3(pose0: Mage3Pose, outfit: Mage3Outfit = 'simples'): PixelCanvas {
  const p: Mage3Pose = { ...pose0, reach: REACH[outfit] };
  const g = new PixelCanvas(MAGE3_FRAME.width, MAGE3_FRAME.height);
  const pen = new Pen(g, 0, -(p.jump ?? 0));
  const [bx, by] = p.body;
  const upper = pen.at(bx, by);
  const robe = outfit === 'manto';
  const bare = outfit === 'simples';
  const hatless = outfit === 'franjas' || bare;
  const holdStaff = () => {
    if (!p.noStaff) STAFFS[outfit](pen, p);
    arm(pen, p, outfit);
  };

  if (p.armBehind) holdStaff();
  if (outfit === 'franjas') {
    bareLegs(pen, p);
    fringeSkirt(pen, p);
    fringeTunic(upper);
  } else if (bare) {
    plainLegs(pen, p);
    plainSkirt(pen, p);
    plainTunic(upper);
  } else if (robe) {
    cape(pen, p);
    boots(pen, p);
    skirt(pen, p);
    torso(upper);
    mantle(upper);
  } else {
    legs(pen, p);
    tunicSkirt(pen, p);
    tunic(upper);
    shawl(upper);
  }
  upper.rect(28, 30, 4, 2, c('skin', 1)); // pescoço
  if (hatless) upper.stamp(HEAD_CURLY, HEAD_PAL, 22, 15);
  else upper.stamp(HEAD_HAT_CURLY, HEAD_PAL, 23, 20);
  if (!p.noHat && !hatless) (robe ? hat : ragHat)(upper, p.hatTip);
  if (!p.armBehind) holdStaff();
  rimLight(g);
  g.outline(c('ink', 1));
  if (robe && !p.noStaff) crystal(pen, staffTip(p), p.glow);
  if (p.fx) effect(pen, p);
  return g;
}

/** O cajado de cada visual. */
const STAFFS: Record<Mage3Outfit, (pen: Pen, p: Mage3Pose) => void> = {
  franjas: (pen, p) => branch(pen, p),
  simples: (pen, p) => stick(pen, p),
  trapos: (pen, p) => branch(pen, p),
  manto: (pen, p) => staff(pen, p),
};

// ------------------------------------------------------------------ túnica franjada (nível 1)

/** Pernas de fora (a túnica para acima do joelho) e sapatos simples de couro. */
function bareLegs(pen: Pen, p: Mage3Pose): void {
  const [fb, ff] = p.feet;
  const [lb, lf] = p.footLift ?? [0, 0];
  const back = pen.at(fb, -lb);
  back.rect(25, 54, 3, 11, c('skin', 1));
  back.spans(65, [[25, 28], [24, 28], [24, 28], [24, 29]], c('leather', 0));
  const front = pen.at(ff, -lf);
  for (let y = 54; y <= 64; y++) for (let x = 33; x <= 35; x++) front.set(x, y, x === 33 ? c('skin', 1) : x === 35 ? c('skin', 3) : c('skin', 2));
  front.spans(65, [[33, 36], [33, 37], [33, 38], [33, 38]], c('leather', 2));
  front.span(66, 36, 37, c('leather', 3)).span(68, 33, 38, c('leather', 1));
}

/** Camada de baixo da túnica: um pouco mais escura, termina acima do joelho com a barra desfiada. */
function fringeSkirt(pen: Pen, p: Mage3Pose): void {
  for (let y = 48; y <= 58; y++) {
    const t = y - 48;
    const shift = p.hem + (y >= 52 ? p.sway : 0);
    const left = 24 - Math.round(t * 0.25) + shift;
    const right = 37 + Math.round(t * 0.3) + shift;
    for (let x = left; x <= right; x++) {
      const k = x - shift;
      if (y === 58 && k % 2 === 0) continue; // fios soltos na barra
      const u = (x - left) / (right - left);
      let col: string = u < 0.2 ? c('tunic', 1) : u > 0.82 ? c('tunic', 3) : c('tunic', 2);
      if (y >= 56) col = (k + y) % 2 ? c('tunic', 3) : c('tunic', 1); // barra desfiada
      if (y < 56 && x === right - 3) col = y % 2 ? c('tunic', 4) : c('tunic', 1); // abertura lateral desfiada
      pen.set(x, y, col);
    }
  }
  // rasgo em diagonal na saia (a perna aparece por baixo) e um pedaço faltando na barra
  const tear = pen.at(p.hem + p.sway, 0);
  tear.set(28, 52, c('tunic', 0)).set(29, 53, c('tunic', 0)).set(29, 54, c('skin', 1)).set(30, 55, c('skin', 1));
  tear.set(27, 52, c('tunic', 4)).set(28, 53, c('tunic', 4)).set(30, 54, c('tunic', 3)).set(31, 55, c('tunic', 3));
}

/**
 * Parte de cima da túnica, até o quadril: ombros largos, decote em V com borda
 * desfiada, costura franjada descendo pela frente e a barra franjada por cima da saia.
 */
function fringeTunic(u: Pen): void {
  const shoulders: Record<number, [number, number]> = { 30: [26, 34], 31: [24, 36] };
  for (let y = 30; y <= 48; y++) {
    const [x0, x1] = shoulders[y] ?? [24, 36];
    for (let x = x0; x <= x1; x++) {
      const t = (x - 24) / 12;
      u.set(x, y, t < 0.25 ? c('tunic', 2) : t > 0.85 ? c('tunic', 4) : c('tunic', 3));
    }
  }
  // decote em V (pele) com a borda desfiada
  u.span(32, 29, 31, c('skin', 2)).span(33, 30, 31, c('skin', 2)).set(30, 34, c('skin', 1));
  for (const [x, y] of [[28, 31], [33, 31], [28, 32], [32, 32], [29, 33], [32, 33], [29, 34], [31, 34], [30, 35]] as const) u.set(x, y, c('tunic', 5));
  // costura franjada descendo pela frente
  for (let y = 36; y <= 47; y++) {
    u.set(31, y, y % 2 ? c('tunic', 5) : c('tunic', 1));
    if (y % 3 === 0) u.set(32, y, c('tunic', 4));
    if (y % 4 === 1) u.set(30, y, c('tunic', 1));
  }
  // rasgos: um buraco no peito e um corte na lateral, com a borda mais clara
  u.rect(26, 39, 2, 2, c('tunic', 0)).set(26, 38, c('tunic', 4)).set(28, 40, c('tunic', 4)).set(27, 41, c('tunic', 1));
  u.set(35, 42, c('tunic', 0)).set(34, 43, c('tunic', 0)).set(35, 43, c('tunic', 1)).set(36, 41, c('tunic', 5));
  // barra franjada da parte de cima, caindo sobre a saia (com um pedaço arrancado)
  for (let x = 24; x <= 36; x++) {
    if (x >= 33 && x <= 34) {
      u.set(x, 47, c('tunic', 1)); // rasgo na barra: a camada de baixo aparece
      continue;
    }
    u.set(x, 48, c('tunic', 1));
    u.set(x, 49, x % 2 ? c('tunic', 4) : c('tunic', 2));
    if (x % 3 === 0) u.set(x, 50, c('tunic', 3));
  }
}

// ------------------------------------------------------------------ túnica lisa e vara reta (guardado)

/** Calça lisa de pano escuro e sapatos simples de couro. */
function plainLegs(pen: Pen, p: Mage3Pose): void {
  const [fb, ff] = p.feet;
  const [lb, lf] = p.footLift ?? [0, 0];
  const back = pen.at(fb, -lb);
  back.rect(25, 54, 3, 11, c('rag', 1));
  back.spans(65, [[25, 28], [24, 28], [24, 28], [24, 29]], c('leather', 0));
  const front = pen.at(ff, -lf);
  for (let y = 54; y <= 64; y++) for (let x = 33; x <= 35; x++) front.set(x, y, x === 35 ? c('rag', 3) : c('rag', 2));
  front.spans(65, [[33, 36], [33, 37], [33, 38], [33, 38]], c('leather', 2));
  front.span(66, 36, 37, c('leather', 3)).span(68, 33, 38, c('leather', 1));
}

/** Parte de baixo da túnica lisa, até o joelho, com a barra só um pouco irregular. */
function plainSkirt(pen: Pen, p: Mage3Pose): void {
  for (let y = 46; y <= 56; y++) {
    const t = y - 46;
    const shift = p.hem + (y >= 52 ? p.sway : 0);
    const left = 25 - Math.round(t * 0.2) + shift;
    const right = 36 + Math.round(t * 0.24) + shift;
    for (let x = left; x <= right; x++) {
      if (y === 56 && (x - shift) % 4 === 1) continue;
      const u = (x - left) / (right - left);
      let col: string = u < 0.2 ? c('rag', 2) : u > 0.82 ? c('rag', 4) : c('rag', 3);
      if (y > 49 && x === Math.round(left + 0.35 * (right - left))) col = c('rag', 2);
      pen.set(x, y, col);
    }
  }
}

/** Túnica lisa de pano, com ombros e um cordão fino na cintura. */
function plainTunic(u: Pen): void {
  const shoulders: Record<number, [number, number]> = { 30: [27, 33], 31: [25, 35] };
  for (let y = 30; y <= 45; y++) {
    const [x0, x1] = shoulders[y] ?? [24, 36];
    for (let x = x0; x <= x1; x++) {
      const t = (x - 24) / 12;
      u.set(x, y, t < 0.25 ? c('rag', 2) : t > 0.85 ? c('rag', 4) : c('rag', 3));
    }
  }
  u.span(32, 28, 31, c('rag', 2)); // sombra da gola
  u.span(44, 24, 36, c('rag', 1)); // cordão
}

/** Vara reta e simples: dois tons de madeira, ponta arredondada. Sem pedra nem brilho. */
function stick(pen: Pen, p: Mage3Pose): void {
  const a = (p.staff * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = -Math.sin(a);
  const nx = -uy;
  const ny = ux;
  const [hx, hy] = p.hand;
  const reach = p.reach ?? REACH.simples;
  const down = p.staffDown ?? (Math.sin(a) > 0.5 ? (GROUND - hy) / Math.sin(a) : 8);
  const put = (x: number, y: number, col: string) => Math.round(y) <= GROUND && pen.set(x, y, col);
  for (let t = -down; t <= reach; t += 0.5) {
    const wob = Math.sin(t * 0.15) * 0.5;
    const x = hx + ux * t + nx * wob;
    const y = hy + uy * t + ny * wob;
    put(x, y, c('wood', 1));
    put(x + nx, y + ny, t > reach - 1 ? c('wood', 2) : c('wood', 3));
  }
}

// ------------------------------------------------------------------ visual de trapos (guardado)

/** Pernas enroladas em faixas de pano; pés enrolados com sola de couro. */
function legs(pen: Pen, p: Mage3Pose): void {
  const [fb, ff] = p.feet;
  const [lb, lf] = p.footLift ?? [0, 0];
  const back = pen.at(fb, -lb);
  for (let y = 54; y <= 64; y++) for (let x = 25; x <= 27; x++) back.set(x, y, (y * 2 + x) % 5 === 0 ? c('rag', 1) : c('rag', 3));
  back.spans(65, [[25, 28], [24, 28], [24, 28], [24, 29]], c('leather', 0));
  const front = pen.at(ff, -lf);
  for (let y = 54; y <= 64; y++) {
    for (let x = 33; x <= 35; x++) front.set(x, y, (y * 2 + x) % 5 === 0 ? c('trim', 0) : x === 35 ? c('trim', 2) : c('trim', 1));
  }
  front.spans(65, [[33, 36], [33, 37], [33, 38]], c('trim', 1));
  front.set(33, 65, c('trim', 0)).set(34, 66, c('trim', 0)).span(66, 36, 37, c('trim', 2)).span(67, 37, 38, c('trim', 2));
  front.span(68, 33, 38, c('leather', 1));
}

/** Barra rasgada da túnica (cada coluna termina numa altura). */
const HEM = [0, 2, 1, 3, 1, 0, 2, 1, 3, 0, 2, 1, 0, 3, 2, 1];

/** Parte de baixo da túnica: até o joelho, com a barra esfarrapada e um remendo. */
function tunicSkirt(pen: Pen, p: Mage3Pose): void {
  for (let y = 46; y <= 58; y++) {
    const t = y - 46;
    const shift = p.hem + (y >= 52 ? p.sway : 0);
    const left = 25 - Math.round(t * 0.2) + shift;
    const right = 36 + Math.round(t * 0.24) + shift;
    for (let x = left; x <= right; x++) {
      const k = x - shift;
      if (y > 55 + HEM[((k % 16) + 16) % 16]) continue;
      const u = (x - left) / (right - left);
      let col: string = u < 0.2 ? c('rag', 1) : u > 0.82 ? c('rag', 3) : c('rag', 2);
      for (const f of [0.3, 0.64]) if (y > 48 && x === Math.round(left + f * (right - left))) col = c('rag', 1);
      pen.set(x, y, col);
    }
  }
  const patch = pen.at(p.hem, 0);
  patch.rect(31, 49, 3, 3, c('trim', 1)).set(31, 49, c('trim', 0)).set(33, 51, c('trim', 0)).set(32, 50, c('trim', 2));
}

/** Túnica de pano gasto: dobras, um remendo costurado, um rasgo e corda na cintura. */
function tunic(u: Pen): void {
  for (let y = 33; y <= 45; y++) {
    for (let x = 24; x <= 36; x++) {
      const t = (x - 24) / 12;
      let col: string = t < 0.25 ? c('rag', 1) : t > 0.85 ? c('rag', 3) : c('rag', 2);
      if (x === 29 && y > 36 && y % 3 !== 0) col = c('rag', 1);
      u.set(x, y, col);
    }
  }
  // remendo com pontos de costura
  u.rect(31, 37, 3, 3, c('trim', 1)).set(31, 37, c('trim', 2)).set(30, 38, c('rag', 1)).set(34, 38, c('rag', 2)).set(32, 40, c('rag', 2));
  // rasgo
  u.set(26, 41, c('rag', 0)).set(27, 42, c('rag', 0));
  // cinto de corda com nó e pontas soltas
  for (let x = 24; x <= 36; x++) u.set(x, 44, x % 2 ? c('trim', 1) : c('trim', 0));
  u.set(33, 44, c('trim', 2)).set(33, 45, c('trim', 1)).set(34, 46, c('trim', 1)).set(33, 47, c('trim', 0)).set(34, 48, c('trim', 1));
  // bolsinha de pano
  u.stamp(POUCH, { n: c('rag', 2), N: c('rag', 3), M: c('rag', 1) }, 25, 46);
}

/** Gola de pano nos ombros, com a borda desfiada e um capuz caído atrás do pescoço. */
function shawl(u: Pen): void {
  const rows: [number, number][] = [
    [27, 33],
    [25, 35],
    [24, 36],
    [24, 36],
    [25, 35],
  ];
  rows.forEach(([x0, x1], i) => {
    for (let x = x0; x <= x1; x++) {
      if (i === 4 && x % 3 === 0) continue; // borda desfiada
      const t = (x - x0) / Math.max(1, x1 - x0);
      u.set(x, 30 + i, t < 0.25 ? c('rag', 2) : t > 0.7 ? c('rag', 4) : c('rag', 3));
    }
  });
  for (let x = 26; x <= 34; x += 4) u.set(x, 35, c('rag', 3));
  u.spans(28, [[23, 26], [22, 26], [22, 25], [23, 25]], c('rag', 2));
  u.span(29, 22, 22, c('rag', 1)).span(30, 22, 22, c('rag', 1));
}

/** Chapéu de pano mole: a mesma silhueta pontuda, caída, com remendo e cordão. */
function ragHat(u: Pen, sway: number): void {
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 18 - Math.round(t * 13);
    const cx = 31 - Math.round(t * t * 10) + (t > 0.6 ? sway : 0);
    const half = Math.max(0, Math.round((1 - t) * 4.5));
    for (let x = cx - half; x <= cx + half; x++) {
      const v = half ? (x - (cx - half)) / (2 * half) : 0.5;
      const col: string = v < 0.3 ? c('rag', 1) : v > 0.72 ? c('rag', 3) : c('rag', 2);
      u.set(x, y, col);
      if (!u.get(x, y + 1)) u.set(x, y + 1, col);
    }
  }
  u.rect(29, 11, 3, 2, c('rag', 4)).set(28, 11, c('rag', 1)).set(31, 13, c('rag', 1)); // remendo
  for (let x = 27; x <= 35; x++) u.set(x, 17, x % 2 ? c('trim', 1) : c('trim', 0)); // cordão
  u.span(18, 24, 38, c('rag', 2)).span(19, 21, 40, c('rag', 2));
  u.span(18, 33, 38, c('rag', 3)).span(19, 35, 40, c('rag', 3));
  for (let x = 21; x <= 40; x++) if (x !== 25 && x !== 26 && x !== 34) u.set(x, 20, x < 23 || x > 37 ? c('rag', 1) : c('rag', 0)); // aba desfiada
}

/** Galho bruto: grosso, torto, com nós, um toco quebrado e a ponta em forquilha. Sem pedra nem brilho. */
function branch(pen: Pen, p: Mage3Pose): void {
  const a = (p.staff * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = -Math.sin(a);
  const nx = -uy; // lado iluminado
  const ny = ux;
  const [hx, hy] = p.hand;
  const down = p.staffDown ?? (Math.sin(a) > 0.5 ? (GROUND - hy) / Math.sin(a) : 8);
  const fork = STAFF_UP - 7;
  const at = (t: number): [number, number] => {
    const wob = Math.sin(t * 0.22 + 1) * 0.8;
    return [hx + ux * t + nx * wob, hy + uy * t + ny * wob];
  };
  for (let t = -down; t <= fork; t += 0.5) {
    const [x, y] = at(t);
    // nenhuma lasca do galho passa da linha do chão
    const put = (px: number, py: number, col: string) => Math.round(py) <= GROUND && pen.set(px, py, col);
    const knot = Math.round(t) % 9 === 4;
    put(x - nx, y - ny, c('wood', 0));
    put(x, y, c('wood', 1));
    put(x + nx, y + ny, knot ? c('wood', 3) : c('wood', 2));
    if (knot) put(x + nx * 2, y + ny * 2, c('wood', 2));
  }
  // toco de um galho quebrado
  const [sx, sy] = at(13);
  for (let k = 1; k <= 3; k++) pen.set(sx + nx * (1 + k) + ux * k * 0.8, sy + ny * (1 + k) + uy * k * 0.8, k === 3 ? c('wood', 3) : c('wood', 2));
  // forquilha: a ponta principal segue, um ramo curto abre para trás
  const [fx, fy] = at(fork);
  const prong = (deg: number, len: number) => {
    const r = a + (deg * Math.PI) / 180;
    const vx = Math.cos(r);
    const vy = -Math.sin(r);
    for (let k = 0; k <= len; k += 0.5) pen.set(fx + vx * k, fy + vy * k, c('wood', 1)).set(fx + vx * k + nx, fy + vy * k + ny, c('wood', 2));
  };
  prong(4, 7);
  prong(-34, 5);
}

// ------------------------------------------------------------------ visual de manto (próximos níveis)

function cape(pen: Pen, p: Mage3Pose): void {
  // Capa longa caindo atrás (aparece à esquerda do corpo); o topo segue os ombros.
  const [bx, by] = p.body;
  for (let y = 31 + by; y <= 63; y++) {
    const t = Math.max(0, (y - 31) / 32);
    const sway = y > 50 ? p.sway : 0;
    const left = 24 + Math.round(bx * (1 - t)) - Math.round(t * 7) + sway;
    for (let x = left; x <= 29 + bx; x++) {
      let col: string = x <= left + 1 ? c('robe', 1) : c('robe', 0);
      if (x === left + 3 && y > 40) col = c('robe', 1);
      pen.set(x, y, col);
    }
  }
  for (let x = 17 + p.sway; x <= 23; x += 3) pen.set(x, 64, c('robe', 0));
}

function boots(pen: Pen, p: Mage3Pose): void {
  const [fb, ff] = p.feet;
  const [lb, lf] = p.footLift ?? [0, 0];
  pen.at(fb, -lb).spans(65, [[25, 28], [24, 28], [24, 28], [24, 29]], c('leather', 0));
  const front = pen.at(ff, -lf);
  front.spans(65, [[33, 36], [33, 37], [33, 38], [33, 38]], c('leather', 2));
  front.span(66, 36, 37, c('leather', 3)).span(67, 37, 38, c('leather', 3)).span(68, 33, 38, c('leather', 1)).set(34, 65, c('leather', 3));
}

function skirt(pen: Pen, p: Mage3Pose): void {
  for (let y = 46; y <= 64; y++) {
    const t = y - 46;
    const shift = p.hem + (y >= 57 ? p.sway : 0);
    const left = 25 - Math.round(t * 0.22) + shift;
    const right = 36 + Math.round(t * 0.26) + shift;
    const o0 = right - 5 - Math.round(t * 0.08);
    const o1 = right - 2;
    for (let x = left; x <= right; x++) {
      const u = (x - left) / (right - left);
      let col: string;
      if (x >= o0 && x <= o1) {
        col = x === o1 ? c('leather', 3) : (x + Math.floor(y / 4)) % 4 === 0 ? c('leather', 1) : c('leather', 2);
      } else {
        col = u < 0.15 ? c('robe', 1) : u < 0.35 ? c('robe', 2) : c('robe', 3);
        for (const f of [0.28, 0.5]) {
          const fx = Math.round(left + f * (right - left));
          if (y > 48 && x === fx) col = c('robe', 1);
          if (y > 48 && x === fx + 1) col = c('robe', 4);
        }
        if (x > o1) col = c('robe', 4);
      }
      pen.set(x, y, col);
    }
    pen.set(o0 - 1, y, c('trim', 1));
    if (y >= 63) pen.span(y, left, o0 - 2, y === 63 ? c('trim', 1) : c('trim', 0));
  }
}

function torso(u: Pen): void {
  for (let y = 33; y <= 45; y++) {
    for (let x = 24; x <= 36; x++) {
      const t = (x - 24) / 12;
      let col: string = t < 0.2 ? c('robe', 1) : t < 0.45 ? c('robe', 2) : t > 0.85 ? c('robe', 4) : c('robe', 3);
      if (x >= 32 && x <= 34 && y >= 38 + (34 - x)) col = x === 34 ? c('leather', 3) : c('leather', 2);
      u.set(x, y, col);
    }
  }
  u.span(44, 24, 36, c('leather', 1)).span(45, 24, 36, c('leather', 0));
  u.set(33, 44, c('trim', 3)).set(34, 44, c('trim', 2)).set(33, 45, c('trim', 1));
  u.stamp(POUCH, { n: c('leather', 2), N: c('leather', 3), M: c('leather', 1) }, 25, 46);
}

function mantle(u: Pen): void {
  const rows: [number, number][] = [
    [27, 33],
    [25, 35],
    [24, 36],
    [23, 37],
    [23, 37],
    [23, 37],
    [24, 36],
    [25, 34],
  ];
  rows.forEach(([x0, x1], i) => {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      let col: string = t < 0.25 ? c('robe', 1) : t > 0.7 ? c('robe', 4) : c('robe', 3);
      if (i > 3 && (x === x0 + 4 || x === x0 + 8)) col = c('robe', 2);
      u.set(x, 30 + i, col);
    }
  });
  u.span(37, 25, 34, c('trim', 1));
  for (let x = 26; x <= 33; x += 2) u.set(x, 38, c('robe', 2));
  u.spans(28, [[23, 26], [21, 26], [21, 25], [22, 25], [23, 25]], c('robe', 2));
  u.span(29, 21, 22, c('robe', 1)).span(30, 21, 21, c('robe', 1));
  u.set(31, 31, c('trim', 3)).set(32, 31, c('trim', 2)).set(31, 32, c('trim', 1));
}

function hat(u: Pen, sway: number): void {
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 18 - Math.round(t * 13);
    const cx = 31 - Math.round(t * t * 8) + (t > 0.7 ? sway : 0);
    const half = Math.max(0, Math.round((1 - t) * 4.5));
    for (let x = cx - half; x <= cx + half; x++) {
      const v = half ? (x - (cx - half)) / (2 * half) : 0.5;
      let col: string = v < 0.3 ? c('robe', 1) : v > 0.72 ? c('robe', 3) : c('robe', 2);
      if (i === 6 && v > 0.25 && v < 0.6) col = c('robe', 1);
      u.set(x, y, col);
      if (!u.get(x, y + 1)) u.set(x, y + 1, col);
    }
  }
  u.span(16, 27, 35, c('leather', 2)).span(17, 27, 35, c('leather', 1)).set(33, 16, c('trim', 2));
  u.span(18, 24, 38, c('robe', 2)).span(19, 21, 40, c('robe', 2)).span(20, 21, 22, c('robe', 1));
  u.span(20, 38, 40, c('robe', 1)).span(20, 23, 37, c('robe', 0));
  u.span(18, 33, 38, c('robe', 3)).span(19, 35, 40, c('robe', 3));
}

/** Comprimento do braço (ombro → cotovelo) e do antebraço (cotovelo → mão). */
const UPPER_ARM = 7;
const FOREARM = 7;

/** Onde fica o cotovelo para a mão alcançar o ponto pedido (o cotovelo dobra para baixo). */
function elbow(sx: number, sy: number, hx: number, hy: number): [number, number] {
  const d = Math.min(Math.hypot(hx - sx, hy - sy) || 0.01, UPPER_ARM + FOREARM - 0.01);
  const base = Math.atan2(hy - sy, hx - sx);
  const k = Math.acos(Math.max(-1, Math.min(1, (UPPER_ARM ** 2 + d * d - FOREARM ** 2) / (2 * UPPER_ARM * d))));
  const e1: [number, number] = [sx + Math.cos(base + k) * UPPER_ARM, sy + Math.sin(base + k) * UPPER_ARM];
  const e2: [number, number] = [sx + Math.cos(base - k) * UPPER_ARM, sy + Math.sin(base - k) * UPPER_ARM];
  return e1[1] >= e2[1] ? e1 : e2;
}

/** Tubo arredondado de A até B (raio r0 → r1), sombreado com luz de cima e da direita. */
function limb(pen: Pen, ax: number, ay: number, bx: number, by: number, r0: number, r1: number, shade: (light: number) => string): void {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const px = ax + (bx - ax) * t;
    const py = ay + (by - ay) * t;
    const r = r0 + (r1 - r0) * t;
    for (let oy = -3; oy <= 3; oy++) {
      for (let ox = -3; ox <= 3; ox++) if (ox * ox + oy * oy <= r * r + 0.3) pen.set(px + ox, py + oy, shade(ox - oy));
    }
  }
}

const clothShade = (ramp: 'robe' | 'rag' | 'tunic') => (light: number) =>
  light > 1 ? c(ramp, 4) : light > -1 ? c(ramp, 3) : light > -2 ? c(ramp, 2) : c(ramp, 1);
const skinShade = (light: number) => (light > 0 ? c('skin', 3) : light > -2 ? c('skin', 2) : c('skin', 1));

/**
 * Braço em duas partes, com cotovelo: ombro → cotovelo → mão.
 * Trapos: manga rasgada até o meio do antebraço, pele e uma faixa no pulso.
 * Manto: manga larga até o pulso, com punho de acabamento.
 */
function arm(pen: Pen, p: Mage3Pose, outfit: Mage3Outfit): void {
  const [bx, by] = p.body;
  const sx = 34 + bx;
  const sy = 32 + by;
  const [hx, hy] = p.hand;
  const [ex, ey] = elbow(sx, sy, hx, hy);
  const len = Math.hypot(hx - ex, hy - ey) || 1;
  const ux = (hx - ex) / len;
  const uy = (hy - ey) / len;
  const wx = hx - ux * 2;
  const wy = hy - uy * 2;
  // Linha de sombra em volta do braço, para ele não se misturar com a roupa atrás
  const edge = () => (outfit === 'manto' ? c('robe', 0) : outfit === 'franjas' ? c('tunic', 0) : c('rag', 0));
  limb(pen, sx, sy, ex, ey, 2.5, 2.5, edge);
  limb(pen, ex, ey, wx, wy, 2.5, outfit === 'manto' ? 2.9 : 2.1, edge);
  if (outfit === 'franjas') {
    // manga curta e larga, terminando no meio do braço com a borda desfiada
    const mx = sx + (ex - sx) * 0.6;
    const my = sy + (ey - sy) * 0.6;
    limb(pen, sx, sy, mx, my, 3, 3.2, edge);
    limb(pen, ex, ey, wx, wy, 1.2, 1.2, skinShade);
    limb(pen, sx, sy, ex, ey, 1.5, 1.4, skinShade);
    limb(pen, sx, sy, mx, my, 2.2, 2.5, clothShade('tunic'));
    const al = Math.hypot(ex - sx, ey - sy) || 1;
    const ax = (ex - sx) / al;
    const ay = (ey - sy) / al;
    for (let k = -2; k <= 2; k++) pen.set(mx + ax * 2.5 - ay * k, my + ay * 2.5 + ax * k, k % 2 ? c('tunic', 4) : c('tunic', 2));
  } else if (outfit === 'manto') {
    limb(pen, sx, sy, ex, ey, 1.7, 1.8, clothShade('robe'));
    limb(pen, ex, ey, wx, wy, 1.8, 2.2, clothShade('robe'));
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const d = ox * ox + oy * oy;
        if (d > 5 || d < 2) continue;
        if (ox * ux + oy * uy > 0.6) pen.set(wx + ox, wy + oy, c('trim', 1));
      }
    }
  } else if (outfit === 'trapos') {
    limb(pen, ex, ey, wx, wy, 1.2, 1.2, skinShade);
    limb(pen, sx, sy, ex, ey, 1.7, 1.8, clothShade('rag'));
    limb(pen, ex, ey, ex + (wx - ex) * 0.4, ey + (wy - ey) * 0.4, 1.8, 1.6, clothShade('rag'));
    pen.set(wx, wy, c('rag', 4)).set(wx - uy, wy + ux, c('rag', 3)).set(wx + uy, wy - ux, c('rag', 4));
  } else {
    // simples: manga curta até o cotovelo, antebraço de fora
    limb(pen, ex, ey, wx, wy, 1.2, 1.2, skinShade);
    limb(pen, sx, sy, ex, ey, 1.7, 1.7, clothShade('rag'));
  }
  pen.stamp(HAND, { K: c('skin', 2), k: c('skin', 3), s: c('skin', 1) }, Math.round(hx) - 1, Math.round(hy) - 1);
}

/** Ponta do cajado (centro do cristal), em coordenadas base. */
function staffTip(p: Mage3Pose): [number, number] {
  const a = (p.staff * Math.PI) / 180;
  const reach = p.reach ?? STAFF_UP;
  return [p.hand[0] + Math.cos(a) * reach, p.hand[1] - Math.sin(a) * reach];
}

/** Galho torto: haste com nós, garras de madeira em volta do cristal e uma folhinha. */
function staff(pen: Pen, p: Mage3Pose): void {
  const a = (p.staff * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = -Math.sin(a);
  const nx = -uy; // lado iluminado
  const ny = ux;
  const [hx, hy] = p.hand;
  const down = p.staffDown ?? (Math.sin(a) > 0.5 ? (GROUND - hy) / Math.sin(a) : 8);
  for (let t = -down; t <= STAFF_UP - 3; t += 0.5) {
    const wob = Math.sin(t * 0.3) * 0.4;
    const x = hx + ux * t + nx * wob;
    const y = hy + uy * t + ny * wob;
    if (y > GROUND + 0.4) continue;
    const knot = Math.round(t) % 11 === 3;
    pen.set(x, y, c('wood', 2)).set(x + nx, y + ny, knot ? c('wood', 4) : c('wood', 3));
  }
  // Garras em volta do cristal (abertas para a ponta)
  const [cx, cy] = staffTip(p);
  for (let deg = 0; deg < 360; deg += 15) {
    const r = (deg * Math.PI) / 180;
    const vx = Math.cos(r);
    const vy = Math.sin(r);
    if (vx * ux + vy * uy > 0.55) continue; // abertura na ponta
    const lit = vx * nx + vy * ny > 0;
    pen.set(cx + vx * 3, cy + vy * 3, lit ? c('wood', 3) : c('wood', 2));
  }
  pen.set(cx - ux * 3.5, cy - uy * 3.5, c('wood', 3));
  // Folhinha presa ao lado
  const lx = cx + nx * 4 - ux * 2;
  const ly = cy + ny * 4 - uy * 2;
  pen.set(lx, ly, c('forest', 5)).set(lx + nx, ly + ny, c('forest', 4)).set(lx + ux, ly + uy, c('forest', 4));
}

function crystal(pen: Pen, [cx, cy]: [number, number], glow: number): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  pen.stamp(['.A.', 'ABa', 'Bba', '.a.'], { A: c('arcane', 3), B: c('arcane', 4), b: c('arcane', 2), a: c('arcane', 1) }, x - 1, y - 1);
  if (glow >= 1) for (const [dx, dy] of [[-3, 1], [3, 1], [0, -3], [0, 5]] as const) pen.set(x + dx, y + dy, c('arcane', 1));
  if (glow >= 2) {
    for (const [dx, dy] of [[-3, -2], [3, -2], [-2, 4], [2, 4]] as const) pen.set(x + dx, y + dy, c('arcane', 2));
    pen.set(x + 4, y - 3, c('arcane', 4));
  }
}

// ------------------------------------------------------------------ efeitos (sem contorno)

function effect(pen: Pen, p: Mage3Pose): void {
  const step = p.fxStep ?? 0;
  const [hx, hy] = p.hand;
  const [tx, ty] = staffTip(p);
  if (p.fx === 'smear') {
    // Rastro do golpe: arco atrás da ponta do cajado
    for (let deg = p.staff + 12; deg <= p.staff + 105; deg += 2) {
      const a = (deg * Math.PI) / 180;
      const fade = (deg - p.staff) / 105;
      const R = p.reach ?? STAFF_UP;
      for (const r of fade < 0.5 ? [R, R - 1, R - 2] : [R, R - 1]) {
        if (fade > 0.7 && (deg / 2) % 2 === 1) continue;
        pen.set(hx + Math.cos(a) * r, hy - Math.sin(a) * r, fade < 0.3 ? c('sun', 2) : fade < 0.6 ? c('sun', 1) : c('trim', 2));
      }
    }
  }
  if (p.fx === 'impact') {
    const x = Math.round(tx);
    const y = Math.round(ty);
    for (let k = 1; k <= 5; k++) {
      const col = k < 3 ? c('sun', 2) : k < 5 ? c('sun', 1) : c('sun', 0);
      pen.set(x + k, y, col).set(x - k, y, col).set(x, y + k, col).set(x, y - k, col);
      if (k <= 3) pen.set(x + k, y + k, col).set(x - k, y - k, col).set(x + k, y - k, col).set(x - k, y + k, col);
    }
    pen.rect(x - 1, y - 1, 3, 3, c('sun', 2));
  }
  if (p.fx === 'ward') {
    const cx = 52 + p.body[0];
    const cy = 46;
    for (let deg = -62; deg <= 62; deg += 2) {
      const a = (deg * Math.PI) / 180;
      const x = cx + Math.cos(a) * 13;
      const y = cy - Math.sin(a) * 19;
      pen.set(x, y, c('arcane', 3)).set(x - 1, y, c('arcane', 2));
      if (Math.abs(deg - (step * 40 - 40)) <= 8) pen.set(x, y, c('arcane', 4)).set(x + 1, y, c('arcane', 3));
      if (Math.abs(deg) > 52 && (deg / 2) % 2 === 0) pen.set(x - 1, y, c('arcane', 3));
    }
  }
  if (p.fx === 'charge') {
    const r = [2, 3, 4, 3][step % 4];
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = x * x + y * y;
        if (d > r * r + 1) continue;
        pen.set(tx + x, ty + y, d <= 1 ? c('arcane', 4) : d <= r * r - 3 ? c('arcane', 3) : c('arcane', 2));
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = ((i * 60 + step * 20) * Math.PI) / 180;
      const dist = 11 - (step % 4) * 2;
      pen.set(tx + Math.cos(a) * dist, ty - Math.sin(a) * dist, i % 2 ? c('arcane', 3) : c('arcane', 4));
    }
  }
  if (p.fx === 'burst') {
    const r = step === 0 ? 5 : 9;
    for (let deg = 0; deg < 360; deg += step === 0 ? 12 : 9) {
      if (step === 1 && (deg / 9) % 2 === 1) continue;
      const a = (deg * Math.PI) / 180;
      pen.set(tx + Math.cos(a) * r, ty - Math.sin(a) * r, step === 0 ? c('arcane', 4) : c('arcane', 3));
    }
    if (step === 0) pen.rect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3, c('arcane', 4));
  }
  if (p.fx === 'sparkle') {
    const spots: [number, number][][] = [
      [[-8, -2], [7, -6], [5, 7]],
      [[-6, -7], [8, 2], [-7, 6]],
      [[0, -9], [-8, 3], [7, 6]],
    ];
    for (const [dx, dy] of spots[step % 3]) {
      const x = Math.round(tx + dx);
      const y = Math.round(ty + dy);
      pen.set(x, y, c('sun', 2)).set(x - 1, y, c('sun', 1)).set(x + 1, y, c('sun', 1)).set(x, y - 1, c('sun', 1)).set(x, y + 1, c('sun', 1));
    }
  }
}

// ------------------------------------------------------------------ queda (fim da derrota)

/** Mago caído de costas: o corpo girado 90° (sem perder pixels), cajado e chapéu no chão. */
function drawFallen(bounce: number, outfit: Mage3Outfit): PixelCanvas {
  const frame = new PixelCanvas(MAGE3_FRAME.width, MAGE3_FRAME.height);
  const pen = new Pen(frame);
  const robe = outfit === 'manto';
  const lying = pose({ hand: [60, GROUND - 3], staff: 178, staffDown: 6, reach: REACH[outfit] });
  STAFFS[outfit](pen, lying);
  if (outfit === 'trapos' || robe) (robe ? hat : ragHat)(pen.at(42, 47), 2);
  rimLight(frame);
  frame.outline(c('ink', 1));
  if (robe) crystal(pen, staffTip(lying), 0);
  const standing = drawMage3(pose({ noStaff: true, noHat: true }), outfit);
  const b = standing.bounds()!;
  const body = standing.crop(b.x, b.y, b.w, b.h).rotateLeft();
  frame.blit(body, OX + 6, MAGE3_FRAME.originY - body.height + 1 - bounce);
  return frame;
}

// ------------------------------------------------------------------ animações

function anim(outfit: Mage3Outfit, action: string, label: string, loop: boolean, list: [Mage3Pose, number][]): Animation {
  return wrap(outfit, action, label, loop, list.map(([p, ms]) => ({ canvas: drawMage3(p, outfit), ms })));
}

function wrap(outfit: Mage3Outfit, action: string, label: string, loop: boolean, frames: Frame[]): Animation {
  return {
    name: `mage_${MAGE3_OUTFITS[outfit].id}_${action}`,
    label,
    loop,
    frames,
    frameWidth: MAGE3_FRAME.width,
    frameHeight: MAGE3_FRAME.height,
    originX: MAGE3_FRAME.originX,
    originY: MAGE3_FRAME.originY,
  };
}

/** Parado: respira, a ponta do chapéu e a barra balançam, o cristal pulsa. 6 quadros, ~1 s em loop. */
export function mage3Idle(outfit: Mage3Outfit = 'franjas'): Animation {
  return anim(outfit, 'idle', 'Parado', true, [
    [pose({}), 180],
    [pose({ glow: 1 }), 160],
    [pose({ body: [0, 1], hand: [41, 42], hatTip: -1, glow: 2 }), 180],
    [pose({ body: [0, 1], hand: [41, 42], hatTip: -1, sway: 1, glow: 1 }), 180],
    [pose({ body: [0, 1], hand: [41, 42], sway: 1 }), 160],
    [pose({}), 140],
  ]);
}

/** Caminhada no lugar (o jogo move o sprite). 6 quadros, 0,66 s em loop. */
export function mage3Walk(outfit: Mage3Outfit = 'franjas'): Animation {
  const step = (feet: [number, number], lift: [number, number], by: number, sway: number, staffA: number) =>
    pose({ body: [0, by], feet, footLift: lift, hand: [41, 41 + by], staff: staffA, sway, hatTip: by ? -1 : 0 });
  return anim(outfit, 'walk', 'Caminhada', true, [
    [step([-3, 3], [0, 0], 0, -1, 86), 110],
    [step([-1, 1], [0, 0], 1, 0, 88), 110],
    [step([0, 0], [2, 0], 0, 1, 90), 110],
    [step([3, -3], [0, 0], 0, 1, 93), 110],
    [step([1, -1], [0, 0], 1, 0, 91), 110],
    [step([0, 0], [0, 2], 0, -1, 88), 110],
  ]);
}

/** Golpe de cajado: prepara por trás da cabeça, gira com rastro e acerta no quadro 5. 8 quadros, 0,8 s. */
export function mage3Attack(outfit: Mage3Outfit = 'franjas'): Animation {
  return anim(outfit, 'attack', 'Golpe de cajado', false, [
    [pose({ body: [-1, 0], hand: [31, 37], staff: 140, staffDown: 8, armBehind: true, hatTip: 1, sway: 1 }), 100],
    [pose({ body: [-2, 0], hem: -1, hand: [29, 35], staff: 158, staffDown: 8, armBehind: true, hatTip: 1, sway: 1 }), 150],
    [pose({ body: [0, -1], hand: [32, 28], staff: 104, staffDown: 8, armBehind: true }), 50],
    [pose({ body: [2, 0], hem: 1, hand: [43, 33], staff: 48, staffDown: 8, hatTip: -1, sway: -1, fx: 'smear' }), 50],
    [pose({ body: [3, 1], hem: 1, feet: [0, 2], hand: [45, 39], staff: 6, staffDown: 8, hatTip: -1, sway: -1, fx: 'impact' }), 150],
    [pose({ body: [2, 1], hem: 1, feet: [0, 2], hand: [45, 41], staff: -6, staffDown: 8, sway: -1 }), 110],
    [pose({ body: [1, 0], feet: [0, 1], hand: [43, 43], staff: 40, staffDown: 8 }), 90],
    [pose({ hand: REST, staff: 80 }), 100],
  ]);
}
/** Quadro em que o golpe acerta (para sincronizar o dano no inimigo). */
export const MAGE3_ATTACK_HIT_FRAME = 4;

/** Defesa: recua, firma o cajado e abre uma barreira arcana. 5 quadros, 0,6 s. */
export function mage3Defend(outfit: Mage3Outfit = 'franjas'): Animation {
  const brace = (step: number) =>
    pose({ body: [-1, 1], hem: -1, feet: [-1, 0], hand: [43, 41], staff: 70, sway: 1, glow: 2, fx: 'ward', fxStep: step });
  return anim(outfit, 'defend', 'Defesa', false, [
    [pose({ body: [-1, 0], hand: [42, 43], staff: 78, sway: 1, glow: 1 }), 80],
    [brace(0), 100],
    [brace(1), 160],
    [brace(2), 160],
    [pose({ hand: REST, staff: 84, glow: 1 }), 100],
  ]);
}

/** Recebe dano: tranco para trás e volta. 3 quadros, 0,33 s (o jogo pisca branco por cima). */
export function mage3Hurt(outfit: Mage3Outfit = 'franjas'): Animation {
  return anim(outfit, 'hurt', 'Recebe dano', false, [
    [pose({ body: [-3, 0], hem: -1, sway: 1, hand: [38, 44], staff: 78, hatTip: 2 }), 90],
    [pose({ body: [-2, 1], sway: 1, hand: [39, 45], staff: 84, hatTip: 1 }), 130],
    [pose({}), 110],
  ]);
}

/** Preparação de magia: cajado erguido, energia crescendo na ponta. 4 quadros, 0,48 s em loop. */
export function mage3Charge(outfit: Mage3Outfit = 'franjas'): Animation {
  const charge = (step: number, sway: number, hatTip: number) =>
    pose({ body: [-1, 0], hand: [41, 39], staff: 92, sway, hatTip, glow: 2, fx: 'charge', fxStep: step });
  return anim(outfit, 'charge', 'Preparação de magia', true, [
    [charge(0, 1, -1), 120],
    [charge(1, 0, -1), 120],
    [charge(2, -1, 0), 120],
    [charge(3, 0, 0), 120],
  ]);
}

/** Lançamento de magia: aponta o cajado para a frente; a magia sai no quadro 2. 5 quadros, 0,45 s. */
export function mage3Cast(outfit: Mage3Outfit = 'franjas'): Animation {
  return anim(outfit, 'cast', 'Lançamento de magia', false, [
    [pose({ body: [-1, 0], sway: 1, hand: [33, 36], staff: 116, staffDown: 8, hatTip: 1, armBehind: true, glow: 2, fx: 'charge', fxStep: 1 }), 70],
    [pose({ body: [2, 0], hem: 1, sway: -1, feet: [0, 2], hand: [45, 40], staff: 22, staffDown: 6, hatTip: -1, glow: 2, fx: 'burst', fxStep: 0 }), 60],
    [pose({ body: [3, 1], hem: 1, sway: -1, feet: [0, 2], hand: [46, 41], staff: 16, staffDown: 6, hatTip: -1, glow: 1, fx: 'burst', fxStep: 1 }), 110],
    [pose({ body: [2, 0], feet: [0, 1], hand: [45, 42], staff: 30, staffDown: 7 }), 110],
    [pose({ hand: REST, staff: 78 }), 100],
  ]);
}
/** Quadro em que a magia sai do cajado (o projétil começa aqui). */
export const MAGE3_CAST_RELEASE_FRAME = 1;

/** Vitória: agacha, pula com o cajado no alto e comemora. 6 quadros, ~1 s; fica no último. */
export function mage3Victory(outfit: Mage3Outfit = 'franjas'): Animation {
  return anim(outfit, 'victory', 'Vitória', false, [
    [pose({ body: [0, 2], hand: [40, 47], staff: 88, sway: 1 }), 90],
    [pose({ body: [0, -1], jump: 4, footLift: [2, 2], hand: [42, 31], staff: 86, hatTip: 2, sway: 1, glow: 2 }), 90],
    [pose({ body: [0, -1], jump: 4, footLift: [2, 2], hand: [42, 31], staff: 86, hatTip: 2, glow: 2, fx: 'sparkle', fxStep: 0 }), 140],
    [pose({ body: [0, 2], hand: [42, 33], staff: 86, hatTip: -1, sway: -1, glow: 1 }), 90],
    [pose({ hand: [42, 31], staff: 86, glow: 2, fx: 'sparkle', fxStep: 1 }), 260],
    [pose({ hand: [42, 31], staff: 86, hatTip: -1, glow: 2, fx: 'sparkle', fxStep: 2 }), 260],
  ]);
}

/** Derrota: cambaleia, ajoelha e cai de costas; o chapéu sai e o cajado fica no chão. 5 quadros, ~1,3 s. */
export function mage3Death(outfit: Mage3Outfit = 'franjas'): Animation {
  return wrap(outfit, 'death', 'Derrota', false, [
    { canvas: drawMage3(pose({ body: [-3, 0], hem: -1, sway: 1, hand: [38, 44], staff: 78, hatTip: 2 }), outfit), ms: 100 },
    { canvas: drawMage3(pose({ body: [-4, 3], hem: -1, sway: 1, feet: [-1, 0], hand: [33, 46], staff: 128, staffDown: 6, hatTip: 2, armBehind: true }), outfit), ms: 150 },
    { canvas: drawMage3(pose({ body: [-3, 7], sway: 1, hand: [32, 52], staff: 158, staffDown: 4, hatTip: 2, armBehind: true }), outfit), ms: 170 },
    { canvas: drawFallen(1, outfit), ms: 110 },
    { canvas: drawFallen(0, outfit), ms: 800 },
  ]);
}

/** Todas as animações do mago, na ordem da demonstração. */
export function mage3Animations(outfit: Mage3Outfit = 'franjas'): Animation[] {
  return [mage3Idle, mage3Walk, mage3Attack, mage3Defend, mage3Hurt, mage3Charge, mage3Cast, mage3Victory, mage3Death].map((f) => f(outfit));
}
