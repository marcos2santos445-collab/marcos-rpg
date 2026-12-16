/**
 * O mago (direção artística v2.1), visto de lado e virado para a direita.
 *
 * SISTEMA MODULAR: o mago é montado em camadas (corpo, cabelo, barba,
 * acessório, manto, chapéu, cajado, efeitos). Cada animação é uma lista de
 * POSES; cada pose diz onde fica o tronco, a mão, o ângulo do cajado...
 * Trocar uma peça (ex.: o chapéu) não exige redesenhar as animações:
 * a peça nova é desenhada nas mesmas poses.
 *
 * Quadro: 72×56 pixels. Origem (pés) em x=36, y=53.
 * Altura: ~40 px com o chapéu (~3 cabeças sem o chapéu).
 * Traços do jogador (decididos em 11/12/2026): cabelo curto e escuro,
 * sem barba, óculos, pele morena.
 */
import { PixelCanvas } from '../pixel';
import type { Animation, Frame } from './anim';
import { P } from './palette';

export const MAGE_FRAME = { width: 72, height: 56, originX: 36, originY: 53 } as const;

/** O desenho base foi feito num quadro de 48 de largura; isto centraliza no de 72. */
const OX = 12;
/** Linha dos pés (última linha da bota). */
const FEET_Y = 52;
/** Comprimento do cajado acima da mão. */
const STAFF_UP = 22;

// ------------------------------------------------------------------ poses

export interface MagePose {
  /** Deslocamento do tronco, da cabeça e do chapéu. */
  body: [number, number];
  /** Deslocamento horizontal da parte de baixo do manto. */
  hem: number;
  /** Balanço do pano na barra do manto e nas pontas da corda (−1, 0, 1). */
  sway: number;
  /** Deslocamento x do pé de trás e do pé da frente. */
  feet: [number, number];
  /** Mão que segura o cajado (coordenadas do desenho base). */
  hand: [number, number];
  /** Ângulo do cajado em graus: 90 = em pé; 0 = apontando para a frente. */
  staff: number;
  /** Balanço da ponta do chapéu. */
  hatTip: number;
  /** Quanto do cajado fica abaixo da mão. Sem valor: vai até o chão. */
  staffDown?: number;
  /** Braço, mão e cajado atrás do corpo (golpe sendo preparado por trás da cabeça). */
  armBehind?: boolean;
  /** Pé de trás / da frente levantado (caminhada). */
  footLift?: [number, number];
  /** Pulo: o desenho inteiro sobe estes pixels. */
  jump?: number;
  /** Expressão do rosto. */
  face?: Face;
  /** Desenhar sem o cajado / sem o chapéu (queda). */
  noStaff?: boolean;
  noHat?: boolean;
  /** Efeito sem contorno e o passo dele (para animar). */
  fx?: 'smear' | 'impact' | 'ward' | 'charge' | 'burst' | 'sparkle';
  fxStep?: number;
}

export type Face = 'normal' | 'dor' | 'feliz' | 'nocaute';

const IDLE_POSE: MagePose = { body: [0, 0], hem: 0, sway: 0, feet: [0, 0], hand: [30, 40], staff: 90, hatTip: 0 };

// ------------------------------------------------------------------ peças

/** Cores do manto e do chapéu: trocar estas cores já cria uma variação (ex.: "Despertar arcano"). */
export interface ClothColors {
  hi: string;
  base: string;
  sh: string;
  dk: string;
  trim: string;
  trimSh: string;
  band: string;
}

const APPRENTICE_CLOTH: ClothColors = {
  hi: P.robeHi,
  base: P.robe,
  sh: P.robeSh,
  dk: P.robeDk,
  trim: P.cream,
  trimSh: P.creamSh,
  band: P.leather,
};

/** Conjunto de peças que formam o visual do mago. */
export interface MageLook {
  id: string;
  label: string;
  hair: 'curto';
  beard: null;
  accessory: 'oculos' | null;
  robe: 'aprendiz';
  hat: 'aprendiz';
  staff: 'galho';
  cape: null;
  cloth: ClothColors;
}

/** Nível 1–4: Aprendiz. */
export const APPRENTICE: MageLook = {
  id: 'apprentice',
  label: 'Aprendiz (nível 1–4)',
  hair: 'curto',
  beard: null,
  accessory: 'oculos',
  robe: 'aprendiz',
  hat: 'aprendiz',
  staff: 'galho',
  cape: null,
  cloth: APPRENTICE_CLOTH,
};

type Layer = (g: PixelCanvas, pose: MagePose, look: MageLook) => void;

/** Carimba um desenho em texto, deslocado. */
function put(g: PixelCanvas, rows: string[], pal: Record<string, string>, x: number, y: number) {
  g.stamp(rows, pal, x + OX, y);
}

const FACE = [
  '.sSSSSSSSS..',
  'ssSSSSSSSSS.',
  'ssSSKKKKKKK.',
  'ssSSSSSSSSS.',
  'ssSsSSSSSSSS',
  'ssSsSSSSSSSK',
  '.sSSSSSSSSS.',
  '..sSSSSssS..',
  '...sSSSSs...',
];

const HAIR_SHORT = [
  '.HHHHHHHHH..',
  'HHHHhHHhHHH.',
  'HHH.........',
  'HH..........',
  'HH..........',
  'HH..........',
  '.H..........',
];

const GLASSES = [
  '....FF.FF...',
  '..FFLWFLWF..',
  '....LeFLe...',
];

const HAT_APPRENTICE = [
  '....ddd............',
  '.....dRd...........',
  '.......dR..........',
  '.......dRr.........',
  '......dRRr.........',
  '......dRRRr........',
  '.....dRRRRr........',
  '.....dRRRRRr.......',
  '....dRRRRRRRr......',
  '....DbbbbbbbbbD....',
  '..dRRRRRRRRRRRRRr..',
  '...DDDDDDDDDDDDD...',
];

const ROBE_TOP = [
  '...dRRRRr....',
  '..dRRRRRRr...',
  '..dRRRRRRr...',
  '..dRRrRRRr...',
  '..dRRRRRRr...',
  '..dRRRRRRr...',
  '..DtTTTTTt...',
  '..dRRRRRRr...',
];

const ROBE_BOTTOM = [
  '..dRRRRRRRr....',
  '..dRRRRRdRRr...',
  '.dRRRRRRdRRr...',
  '.dRRRRRRdRRRr..',
  '.dRRRRRRdRRRr..',
  'dRRRRRRRdRRttr.',
  'dRRRRRRRRdRttRr',
  'dRRRRRRRRdRRRRr',
  'DtTTTTTTTTTTTTt',
];

const skin = { S: P.skin, s: P.skinSh, K: P.skinHi };

const layers: Record<string, Layer> = {
  feet(g, pose) {
    const [back, front] = pose.feet;
    const [liftB, liftF] = pose.footLift ?? [0, 0];
    put(g, ['.ll', 'lll'], { l: P.leatherSh }, 18 + back, FEET_Y - 1 - liftB);
    put(g, ['LLL.', 'LLLL'], { L: P.leather }, 24 + front, FEET_Y - 1 - liftF);
  },

  robe(g, pose, look) {
    const c = look.cloth;
    const pal = { R: c.base, r: c.hi, d: c.sh, D: c.dk, T: c.trim, t: c.trimSh };
    // Barra: as linhas de baixo balançam mais (pano solto).
    ROBE_BOTTOM.forEach((row, i) => {
      const wave = i >= 6 ? pose.sway : 0;
      put(g, [row], pal, 16 + pose.hem + wave, 42 + i);
    });
    const [bx, by] = pose.body;
    put(g, ROBE_TOP, pal, 17 + bx, 34 + by);
    // Pontas da corda do cinto, penduradas na frente
    const kx = 25 + bx + OX;
    const ky = 41 + by;
    g.set(kx, ky, c.trim).set(kx + pose.sway, ky + 1, c.trimSh).set(kx + pose.sway, ky + 2, c.trim);
  },

  head(g, pose) {
    const [bx, by] = pose.body;
    put(g, FACE, skin, 18 + bx, 25 + by);
    const at = (x: number, y: number, c: string) => g.set(x + bx + OX, y + by, c);
    const face = pose.face ?? 'normal';
    if (face !== 'normal') {
      at(24, 32, P.skin);
      at(25, 32, P.skin);
    }
    if (face === 'dor') at(24, 32, P.outline).set(25 + bx + OX, 32 + by, P.outline).set(25 + bx + OX, 33 + by, P.skinSh);
    if (face === 'feliz') {
      at(23, 31, P.skinSh);
      at(24, 32, P.skinSh);
      at(25, 32, P.skinSh);
      at(26, 31, P.skinSh);
    }
    if (face === 'nocaute') {
      at(23, 32, P.skinSh);
      at(24, 32, P.skinSh);
      at(25, 32, P.skinSh);
    }
  },

  hair(g, pose) {
    const [bx, by] = pose.body;
    put(g, HAIR_SHORT, { H: P.hair, h: P.hairHi }, 18 + bx, 25 + by);
  },

  accessory(g, pose, look) {
    if (look.accessory !== 'oculos') return;
    const [bx, by] = pose.body;
    put(g, GLASSES, { F: P.ink, L: P.lens, W: P.white, e: P.outline }, 18 + bx, 28 + by);
    const face = pose.face ?? 'normal';
    const at = (x: number, y: number, c: string) => g.set(x + bx + OX, y + by, c);
    if (face === 'dor' || face === 'nocaute') {
      // Olhos fechados com força: uma linha atrás de cada lente
      for (const x of [22, 23, 25, 26]) at(x, 30, P.ink);
    }
    if (face === 'feliz') {
      // Olhos sorrindo (arquinhos no alto da lente)
      for (const x of [22, 23, 25, 26]) at(x, 30, P.lens);
      at(22, 29, P.ink).set(23 + bx + OX, 29 + by, P.ink);
      at(25, 29, P.ink).set(26 + bx + OX, 29 + by, P.ink);
    }
  },

  hat(g, pose, look) {
    const c = look.cloth;
    const [bx, by] = pose.body;
    const rows = HAT_APPRENTICE.map((row, i) => {
      if (i > 3 || pose.hatTip === 0) return row;
      return pose.hatTip > 0 ? '.' + row.slice(0, -1) : row.slice(1) + '.';
    });
    put(g, rows, { R: c.base, r: c.hi, d: c.sh, D: c.dk, b: c.band }, 14 + bx, 13 + by);
  },

  arm(g, pose, look) {
    const c = look.cloth;
    const [bx, by] = pose.body;
    const [hx, hy] = pose.hand;
    const sx = 24 + bx + OX;
    const sy = 36 + by;
    g.line(sx, sy, hx - 1 + OX, hy, c.base);
    g.line(sx, sy + 1, hx - 1 + OX, hy + 1, c.sh);
    g.set(sx, sy - 1, c.hi).set(sx + 1, sy - 1, c.hi);
    g.set(hx - 1 + OX, hy, c.trim).set(hx - 1 + OX, hy + 1, c.trimSh);
  },

  hand(g, pose) {
    const [hx, hy] = pose.hand;
    put(g, ['SK', 'Ss'], skin, hx, hy);
  },
};

/** Ponto onde a mão segura o cajado (no quadro final). */
function pivot(pose: MagePose): [number, number] {
  return [pose.hand[0] + 1 + OX, pose.hand[1] + 1];
}

/** Cajado de galho com uma folha brotando (aprendiz). */
function drawStaff(g: PixelCanvas, pose: MagePose): void {
  const a = (pose.staff * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = -Math.sin(a);
  const [px, py] = pivot(pose);
  const down = pose.staffDown ?? FEET_Y - py;
  const top: [number, number] = [px + dx * STAFF_UP, py + dy * STAFF_UP];
  const bottom: [number, number] = [px - dx * down, py - dy * down];
  // Lado iluminado: direita (cajado em pé) ou em cima (cajado deitado).
  const [ox, oy] = Math.abs(dx) < 0.7 ? [1, 0] : [0, -1];
  g.line(bottom[0], bottom[1], top[0], top[1], P.wood);
  g.line(bottom[0] + ox, bottom[1] + oy, top[0] + ox, top[1] + oy, P.woodHi);
  // Nós na madeira
  const knot = (t: number) => g.set(Math.round(px + dx * t), Math.round(py + dy * t), P.woodSh);
  knot(9);
  if (down > 5) knot(-5);

  // Nó e folha no topo, girados junto com o cajado (u = ao longo, v = para o lado).
  const at = (u: number, v: number, c: string) =>
    g.set(Math.round(top[0] + dx * u - dy * v), Math.round(top[1] + dy * u + dx * v), c);
  at(0, -1, P.woodSh);
  at(0, 0, P.wood);
  at(0, 1, P.woodHi);
  at(0, 2, P.woodHi);
  at(1, 0, P.wood);
  at(1, 1, P.woodHi);
  at(2, 0, P.woodSh);
  at(1, -1, P.woodSh);
  at(2, -2, P.leafMid);
  at(3, -2, P.leaf);
  at(3, -3, P.leafHi);
  at(4, -3, P.leafHi);
}

/** Rastro do golpe (sem contorno): um arco claro atrás da ponta do cajado. */
function drawSmear(g: PixelCanvas, pose: MagePose): void {
  const [cx, cy] = pivot(pose);
  for (let deg = pose.staff + 10; deg <= pose.staff + 105; deg += 2.5) {
    const a = (deg * Math.PI) / 180;
    const far = deg - pose.staff > 65;
    for (const r of far ? [STAFF_UP] : [STAFF_UP - 1, STAFF_UP, STAFF_UP + 1]) {
      g.set(Math.round(cx + Math.cos(a) * r), Math.round(cy - Math.sin(a) * r), far ? P.stoneHi : P.white);
    }
  }
}

/** Estrela de impacto na ponta do cajado (sem contorno). */
function drawImpact(g: PixelCanvas, pose: MagePose): void {
  const a = (pose.staff * Math.PI) / 180;
  const [px, py] = pivot(pose);
  const tx = Math.round(px + Math.cos(a) * (STAFF_UP - 2));
  const ty = Math.round(py - Math.sin(a) * (STAFF_UP - 2));
  const star = ['...W...', '.W.W.W.', '..WSW..', 'WWSSSWW', '..WSW..', '.W.W.W.', '...W...'];
  g.stamp(star, { W: P.white, S: P.spark }, tx - 3, ty - 3);
}

/** Ponta do cajado (no quadro final), a uma distância da mão. */
function staffPoint(pose: MagePose, dist = STAFF_UP): [number, number] {
  const a = (pose.staff * Math.PI) / 180;
  const [px, py] = pivot(pose);
  return [Math.round(px + Math.cos(a) * dist), Math.round(py - Math.sin(a) * dist)];
}

/** Barreira de defesa: arco arcano na frente do mago (pisca entre dois desenhos). */
function drawWard(g: PixelCanvas, pose: MagePose): void {
  const cx = 37 + OX + pose.body[0];
  const cy = 39;
  const step = pose.fxStep ?? 0;
  for (let deg = -64; deg <= 64; deg += 2) {
    const a = (deg * Math.PI) / 180;
    const x = Math.round(cx + Math.cos(a) * 13);
    const y = Math.round(cy - Math.sin(a) * 15);
    g.set(x, y, P.arcaneHi).set(x - 1, y, P.arcane);
    // Brilho que corre pela barreira
    if (Math.abs(deg - (step * 40 - 40)) <= 6) g.set(x, y, P.white).set(x + 1, y, P.arcaneHi);
    // Pontas mais finas, pontilhadas
    if (Math.abs(deg) > 54 && (deg / 2) % 2 === 0) g.set(x - 1, y, P.arcaneHi);
  }
}

/** Energia se juntando na ponta do cajado. */
function drawCharge(g: PixelCanvas, pose: MagePose): void {
  const [tx, ty] = staffPoint(pose, STAFF_UP + 2);
  const step = pose.fxStep ?? 0;
  const r = [2, 3, 3, 2][step % 4];
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r + 1) continue;
      g.set(tx + x, ty + y, d <= 1 ? P.white : d <= r * r - 2 ? P.arcaneHi : P.arcane);
    }
  }
  // Faíscas que vêm de fora para dentro
  for (let i = 0; i < 4; i++) {
    const a = ((i * 90 + step * 25) * Math.PI) / 180;
    const dist = 7 - (step % 4);
    g.set(Math.round(tx + Math.cos(a) * dist), Math.round(ty - Math.sin(a) * dist), i % 2 ? P.arcaneHi : P.white);
  }
}

/** Disparo da magia: anel que se abre perto da ponta do cajado. */
function drawBurst(g: PixelCanvas, pose: MagePose): void {
  const [tx, ty] = staffPoint(pose, STAFF_UP - 3);
  const step = pose.fxStep ?? 0;
  const r = step === 0 ? 4 : 7;
  for (let deg = 0; deg < 360; deg += step === 0 ? 15 : 12) {
    const a = (deg * Math.PI) / 180;
    if (step === 1 && (deg / 12) % 2 === 1) continue;
    g.set(Math.round(tx + Math.cos(a) * r), Math.round(ty - Math.sin(a) * r), step === 0 ? P.white : P.arcaneHi);
  }
  if (step === 0) g.rect(tx - 1, ty - 1, 3, 3, P.white).set(tx, ty, P.arcaneHi);
}

/** Brilhinhos de vitória em volta da ponta do cajado. */
function drawSparkle(g: PixelCanvas, pose: MagePose): void {
  const [tx, ty] = staffPoint(pose, STAFF_UP + 1);
  const step = pose.fxStep ?? 0;
  const spots: [number, number][][] = [
    [[-6, -1], [5, -4], [3, 5]],
    [[-4, -5], [6, 1], [-5, 4]],
    [[0, -6], [-6, 2], [5, 4]],
  ];
  for (const [dx, dy] of spots[step % 3]) {
    const x = tx + dx;
    const y = ty + dy;
    g.set(x, y, P.white).set(x - 1, y, P.gold).set(x + 1, y, P.gold).set(x, y - 1, P.gold).set(x, y + 1, P.gold);
  }
}

/** Desenha um quadro do mago numa pose. */
export function drawMage(pose: MagePose, look: MageLook = APPRENTICE): PixelCanvas {
  const g = new PixelCanvas(MAGE_FRAME.width, MAGE_FRAME.height);
  const behind = pose.armBehind === true;
  const staff = !pose.noStaff;
  if (behind) {
    if (staff) drawStaff(g, pose);
    layers.arm(g, pose, look);
    layers.hand(g, pose, look);
  }
  layers.feet(g, pose, look);
  layers.robe(g, pose, look);
  layers.head(g, pose, look);
  layers.hair(g, pose, look);
  layers.accessory(g, pose, look);
  if (!pose.noHat) layers.hat(g, pose, look);
  if (!behind) {
    layers.arm(g, pose, look);
    if (staff) drawStaff(g, pose);
    layers.hand(g, pose, look);
  }
  g.outline(P.outline);
  if (pose.fx === 'smear') drawSmear(g, pose);
  if (pose.fx === 'impact') drawImpact(g, pose);
  if (pose.fx === 'ward') drawWard(g, pose);
  if (pose.fx === 'charge') drawCharge(g, pose);
  if (pose.fx === 'burst') drawBurst(g, pose);
  if (pose.fx === 'sparkle') drawSparkle(g, pose);
  if (pose.jump) return new PixelCanvas(g.width, g.height).blit(g, 0, -pose.jump);
  return g;
}

/**
 * Mago caído de costas (fim da animação de morte): o corpo é girado 90°
 * (sem perder pixels), o cajado fica deitado no chão e o chapéu cai ao lado.
 */
function drawFallen(look: MageLook, bounce: number): PixelCanvas {
  const frame = new PixelCanvas(MAGE_FRAME.width, MAGE_FRAME.height);
  // Cajado deitado e chapéu no chão (com contorno próprio)
  drawStaff(frame, { ...IDLE_POSE, hand: [21, FEET_Y - 3], staff: 0, staffDown: 6 });
  const c = look.cloth;
  frame.stamp(HAT_APPRENTICE, { R: c.base, r: c.hi, d: c.sh, D: c.dk, b: c.band }, 50, FEET_Y - HAT_APPRENTICE.length + 1);
  frame.outline(P.outline);
  // Corpo: pose em pé, de olhos fechados, sem cajado e sem chapéu, girado
  const standing = drawMage({ ...IDLE_POSE, face: 'nocaute', noStaff: true, noHat: true }, look);
  const b = standing.bounds()!;
  const lying = standing.crop(b.x, b.y, b.w, b.h).rotateLeft();
  frame.blit(lying, 12, MAGE_FRAME.originY - lying.height + 1 - bounce);
  return frame;
}

/** Só uma camada, para mostrar o sistema modular na demonstração. */
export function drawMageLayer(name: 'corpo' | 'cabelo' | 'oculos' | 'manto' | 'chapeu' | 'cajado', look = APPRENTICE) {
  const g = new PixelCanvas(MAGE_FRAME.width, MAGE_FRAME.height);
  const pose = IDLE_POSE;
  if (name === 'corpo') {
    layers.feet(g, pose, look);
    layers.head(g, pose, look);
    layers.hand(g, pose, look);
  }
  if (name === 'cabelo') layers.hair(g, pose, look);
  if (name === 'oculos') layers.accessory(g, pose, look);
  if (name === 'manto') {
    layers.robe(g, pose, look);
    layers.arm(g, pose, look);
  }
  if (name === 'chapeu') layers.hat(g, pose, look);
  if (name === 'cajado') drawStaff(g, pose);
  return g.outline(P.outline);
}

// ------------------------------------------------------------------ animações

function anim(name: string, label: string, loop: boolean, poses: [MagePose, number][], look: MageLook): Animation {
  const frames: Frame[] = poses.map(([pose, ms]) => ({ canvas: drawMage(pose, look), ms }));
  return {
    name: `mage_${look.id}_${name}`,
    label,
    loop,
    frames,
    frameWidth: MAGE_FRAME.width,
    frameHeight: MAGE_FRAME.height,
    originX: MAGE_FRAME.originX,
    originY: MAGE_FRAME.originY,
  };
}

const pose = (p: Partial<MagePose>): MagePose => ({ ...IDLE_POSE, ...p });

/** Respiração com pano solto: o tronco desce 1 pixel, a barra e a corda balançam. 6 quadros, ~0,9 s. */
export function mageIdle(look: MageLook = APPRENTICE): Animation {
  const breathe = (by: number, sway: number, hatTip: number) =>
    pose({ body: [0, by], hand: [30, 40 + by], sway, hatTip });
  return anim('idle', 'Parado (idle)', true, [
    [breathe(0, 0, 0), 170],
    [breathe(0, 1, -1), 140],
    [breathe(1, 1, -1), 170],
    [breathe(1, 0, 0), 170],
    [breathe(1, -1, 0), 140],
    [breathe(0, 0, 0), 120],
  ], look);
}

/**
 * Golpe de cajado: preparação → giro (com rastro) → impacto → acomodação.
 * 8 quadros, ~0,8 s. O impacto acontece no 5º quadro (é quando o dano aparece).
 */
export function mageAttack(look: MageLook = APPRENTICE): Animation {
  return anim('attack', 'Ataque físico (cajado)', false, [
    [pose({ body: [-1, 0], sway: 1, hand: [16, 31], staff: 118, hatTip: 1, staffDown: 6, armBehind: true }), 100],
    [pose({ body: [-2, 1], hem: -1, sway: 1, feet: [-1, 0], hand: [15, 33], staff: 140, hatTip: 1, staffDown: 6, armBehind: true }), 150],
    [pose({ body: [0, 0], sway: 0, hand: [25, 30], staff: 100, hatTip: 0, staffDown: 6, armBehind: true }), 50],
    [pose({ body: [1, 0], hem: 1, sway: -1, feet: [0, 1], hand: [30, 33], staff: 48, hatTip: -1, staffDown: 5, fx: 'smear' }), 50],
    [pose({ body: [2, 1], hem: 1, sway: -1, feet: [0, 2], hand: [30, 38], staff: -8, hatTip: -1, staffDown: 3, fx: 'impact' }), 150],
    [pose({ body: [2, 1], hem: 1, sway: 0, feet: [0, 2], hand: [30, 39], staff: -14, hatTip: 0, staffDown: 3 }), 110],
    [pose({ body: [1, 0], sway: 1, feet: [0, 1], hand: [30, 40], staff: 40, staffDown: 6 }), 90],
    [pose({ body: [0, 0], sway: 0, hand: [30, 40], staff: 78 }), 100],
  ], look);
}

/** Quadro em que o golpe acerta (para sincronizar o dano no inimigo). */
export const MAGE_ATTACK_HIT_FRAME = 4;

/** Caminhada no lugar (o jogo move o sprite). 6 quadros, 0,66 s em loop. */
export function mageWalk(look: MageLook = APPRENTICE): Animation {
  const step = (back: number, front: number, lift: [number, number], by: number, sway: number, hx: number, staff: number) =>
    pose({ body: [0, by], feet: [back, front], footLift: lift, hand: [hx, 40 + by], staff, staffDown: 7, sway, hatTip: by ? -1 : 0 });
  return anim('walk', 'Caminhada', true, [
    [step(-2, 2, [0, 0], 0, -1, 31, 84), 110],
    [step(-1, 1, [0, 0], 1, 0, 30, 86), 110],
    [step(0, 0, [1, 0], 0, 1, 30, 88), 110],
    [step(2, -2, [0, 0], 0, 1, 29, 92), 110],
    [step(1, -1, [0, 0], 1, 0, 30, 90), 110],
    [step(0, 0, [0, 1], 0, -1, 30, 87), 110],
  ], look);
}

/** Defesa: recua, ergue o cajado e abre uma barreira arcana. 5 quadros, 0,6 s. */
export function mageDefend(look: MageLook = APPRENTICE): Animation {
  const brace = (step: number) =>
    pose({ body: [-1, 1], hem: -1, feet: [-1, 0], hand: [32, 37], staff: 64, staffDown: 6, sway: 1, fx: 'ward', fxStep: step });
  return anim('defend', 'Defesa', false, [
    [pose({ body: [-1, 0], hand: [31, 38], staff: 72, staffDown: 7, sway: 1 }), 80],
    [brace(0), 100],
    [brace(1), 160],
    [brace(2), 160],
    [pose({ body: [0, 0], hand: [30, 40], staff: 82 }), 100],
  ], look);
}

/** Recebe dano: tranco para trás, careta e volta. 3 quadros, 0,33 s (o jogo pisca branco por cima). */
export function mageHurt(look: MageLook = APPRENTICE): Animation {
  return anim('hurt', 'Recebe dano', false, [
    [pose({ body: [-2, 0], hem: -1, sway: 1, hand: [30, 38], staff: 78, hatTip: 1, face: 'dor' }), 90],
    [pose({ body: [-1, 1], sway: 1, hand: [30, 39], staff: 84, hatTip: 1, face: 'dor' }), 130],
    [pose({ body: [0, 0], hand: [30, 40], staff: 90 }), 110],
  ], look);
}

/** Derrota: cambaleia, ajoelha e cai de costas; o chapéu sai voando. 5 quadros, ~1,3 s; fica no último. */
export function mageDeath(look: MageLook = APPRENTICE): Animation {
  const frames: Frame[] = [
    { canvas: drawMage(pose({ body: [-2, 0], hem: -1, sway: 1, hand: [30, 38], staff: 78, hatTip: 1, face: 'dor' }), look), ms: 100 },
    { canvas: drawMage(pose({ body: [-3, 2], hem: -1, sway: 1, feet: [-1, 0], hand: [24, 40], staff: 132, staffDown: 4, hatTip: 1, face: 'dor', armBehind: true }), look), ms: 150 },
    { canvas: drawMage(pose({ body: [-2, 5], sway: 1, hand: [24, 44], staff: 160, staffDown: 3, hatTip: 1, face: 'nocaute', armBehind: true }), look), ms: 170 },
    { canvas: drawFallen(look, 1), ms: 110 },
    { canvas: drawFallen(look, 0), ms: 800 },
  ];
  return {
    name: `mage_${look.id}_death`,
    label: 'Derrota (morte)',
    loop: false,
    frames,
    frameWidth: MAGE_FRAME.width,
    frameHeight: MAGE_FRAME.height,
    originX: MAGE_FRAME.originX,
    originY: MAGE_FRAME.originY,
  };
}

/** Preparação de magia: cajado erguido, energia se juntando na ponta. 4 quadros, 0,48 s em loop. */
export function mageCastCharge(look: MageLook = APPRENTICE): Animation {
  const charge = (step: number, sway: number, hatTip: number) =>
    pose({ body: [-1, 0], hand: [29, 36], staff: 92, staffDown: 8, sway, hatTip, fx: 'charge', fxStep: step });
  return anim('charge', 'Preparação de magia', true, [
    [charge(0, 1, -1), 120],
    [charge(1, 0, -1), 120],
    [charge(2, -1, 0), 120],
    [charge(3, 0, 0), 120],
  ], look);
}

/** Lançamento de magia: puxa o cajado e aponta para a frente; a magia sai no quadro 2. 5 quadros, 0,45 s. */
export function mageCastRelease(look: MageLook = APPRENTICE): Animation {
  return anim('cast', 'Lançamento de magia', false, [
    [pose({ body: [-1, 0], sway: 1, hand: [26, 34], staff: 112, staffDown: 6, hatTip: 1, armBehind: true, fx: 'charge', fxStep: 1 }), 70],
    [pose({ body: [1, 0], hem: 1, sway: -1, feet: [0, 1], hand: [31, 35], staff: 24, staffDown: 4, hatTip: -1, fx: 'burst', fxStep: 0 }), 60],
    [pose({ body: [2, 1], hem: 1, sway: -1, feet: [0, 2], hand: [31, 36], staff: 18, staffDown: 4, hatTip: -1, fx: 'burst', fxStep: 1 }), 110],
    [pose({ body: [1, 0], feet: [0, 1], hand: [31, 37], staff: 30, staffDown: 5 }), 110],
    [pose({ body: [0, 0], hand: [30, 40], staff: 76 }), 100],
  ], look);
}

/** Quadro em que a magia sai do cajado (o projétil começa aqui). */
export const MAGE_CAST_RELEASE_FRAME = 1;

/** Vitória: agacha, pula com o cajado no alto e comemora. 6 quadros, ~1 s; fica no último. */
export function mageVictory(look: MageLook = APPRENTICE): Animation {
  return anim('victory', 'Vitória', false, [
    [pose({ body: [0, 1], hand: [30, 41], staff: 88, face: 'feliz', sway: 1 }), 90],
    [pose({ body: [0, -1], jump: 3, footLift: [1, 1], hand: [33, 31], staff: 84, staffDown: 8, hatTip: 1, sway: 1, face: 'feliz' }), 90],
    [pose({ body: [0, -1], jump: 3, footLift: [1, 1], hand: [33, 31], staff: 84, staffDown: 8, hatTip: 1, face: 'feliz', fx: 'sparkle', fxStep: 0 }), 140],
    [pose({ body: [0, 1], hand: [33, 31], staff: 84, staffDown: 8, hatTip: -1, sway: -1, face: 'feliz' }), 90],
    [pose({ hand: [33, 30], staff: 84, staffDown: 8, face: 'feliz', fx: 'sparkle', fxStep: 1 }), 260],
    [pose({ hand: [33, 30], staff: 84, staffDown: 8, hatTip: -1, face: 'feliz', fx: 'sparkle', fxStep: 2 }), 260],
  ], look);
}

/** Todas as animações do mago, na ordem da demonstração. */
export function mageAnimations(look: MageLook = APPRENTICE): Animation[] {
  return [
    mageIdle(look),
    mageWalk(look),
    mageAttack(look),
    mageDefend(look),
    mageHurt(look),
    mageCastCharge(look),
    mageCastRelease(look),
    mageVictory(look),
    mageDeath(look),
  ];
}
