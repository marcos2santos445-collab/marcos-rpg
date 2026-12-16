/**
 * Cena curta da primeira roupa (15/12/2026): depois do Rei Slime, na Clareira, o aprendiz se abaixa
 * junto à poça que sobrou do Rei, puxa um pano velho, some numa nuvem de poeira e reaparece de
 * Trapos, com o chapéu de pano; ajeita o chapéu e ergue o galho.
 *
 * Só desenho: os quadros têm o mago, a poça, o pano e a poeira; o cenário fica por conta da tela
 * (o da batalha 12 do Bosque). Usa as poses que o mago já tem.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { IDLE3, MAGE3_FRAME, drawMage3, type Mage3Outfit, type Mage3Pose } from './mage';
import { campaignScene } from './campaign';
import { GROUND3_Y } from './forest';
import { c, darken } from './palette';

/** Quadro da cena: o mago, e a poça à frente dele. Origem nos pés do mago. */
export const OUTFIT_SCENE3_FRAME = { width: 150, height: 100, originX: 50, originY: 96 } as const;
const FX = OUTFIT_SCENE3_FRAME.originX;
const FLOOR = OUTFIT_SCENE3_FRAME.originY - 1;
/** Centro da poça (à frente do mago) e o raio. */
const PUDDLE = { x: FX + 22, rx: 15 };

const pose = (p: Partial<Mage3Pose>): Mage3Pose => ({ ...IDLE3, ...p });
/** Abaixado, as duas poses: segurando o galho e esticando a mão para a poça. */
const CROUCH = pose({ body: [0, 2], hand: [40, 47], staff: 88, sway: 1 });
const REACH = pose({ body: [1, 4], hem: 1, hand: [47, 53], staff: 70, staffDown: 4, hatTip: 2, sway: 1 });

const noise = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;

/** A poça do Rei: gosma verde-escura, rasa, com bolhas; `rag` = o pano ainda dentro dela. */
function puddle(g: PixelCanvas, rag: boolean): void {
  // Gosma rasa e brilhante, com um montinho no meio (o que sobrou do corpo do Rei)
  for (let y = FLOOR - 4; y <= FLOOR; y++) {
    const ry = [0.35, 0.6, 0.85, 1, 0.95][y - (FLOOR - 4)];
    const half = Math.round(PUDDLE.rx * ry);
    for (let x = PUDDLE.x - half; x <= PUDDLE.x + half; x++) {
      const edge = Math.abs(x - PUDDLE.x) >= half - 1;
      const top = y <= FLOOR - 3;
      g.set(x, y, edge ? c('slime', 1) : top ? c('slime', 4) : y === FLOOR ? c('slime', 1) : noise(x, y) < 25 ? c('slime', 4) : c('slime', 3));
    }
  }
  // Bolhas e o brilho
  g.set(PUDDLE.x + 8, FLOOR - 4, c('slime', 3)).set(PUDDLE.x + 9, FLOOR - 5, c('slime', 4));
  g.set(PUDDLE.x - 9, FLOOR - 3, c('slime', 4));
  g.set(PUDDLE.x + 1, FLOOR - 4, c('slime', 5)).set(PUDDLE.x + 2, FLOOR - 4, c('slime', 5));
  if (rag) {
    // A ponta do pano saindo da gosma
    for (const [x, y, k] of [[-2, -3, 2], [-1, -3, 3], [0, -4, 3], [1, -3, 2], [-1, -2, 1], [0, -2, 2], [1, -2, 1], [2, -2, 1]] as const) {
      g.set(PUDDLE.x - 7 + x, FLOOR + y - 1, c('rag', k + 1));
    }
  }
}

/** O pano velho pendurado na mão (x, y), pingando gosma. `drip` alterna a gota. */
function heldRag(g: PixelCanvas, x: number, y: number, drip: number): void {
  // Pano velho (cinza-acastanhado, mais claro que a túnica), aberto para a frente, com a barra desfiada
  for (let dy = 0; dy < 12; dy++) {
    const w = dy < 2 ? 3 : dy < 5 ? 5 : 6;
    for (let dx = 0; dx < w; dx++) {
      if (dy > 9 && (dx + dy) % 2) continue;
      g.set(x + dx, y + dy, dx === 0 ? c('rag', 3) : dy % 4 === 0 ? c('rag', 5) : c('rag', 4));
    }
  }
  // Gosma escorrendo e a gota
  g.set(x + 2, y + 6, c('slime', 3)).set(x + 4, y + 9, c('slime', 4)).set(x + 3, y + 10, c('slime', 3));
  g.set(x + 4, y + 13 + drip, c('slime', 4));
}

/** Nuvem de poeira em volta do mago: 0 = cheia, 1 = abrindo, 2 = fiapos. Bolotas redondas com luz em cima. */
function dust(g: PixelCanvas, step: 0 | 1 | 2): void {
  const cx = FX + 2;
  const cy = FLOOR - 26;
  const PUFFS: [number, number, number][] = [
    [0, 0, 13], [-9, 9, 10], [9, 8, 10], [-6, -12, 9], [7, -11, 9], [0, 19, 9], [-11, -2, 8], [12, -1, 8], [0, -22, 6],
  ];
  const spread = [1, 1.35, 1.8][step];
  const shrink = [1, 0.72, 0.38][step];
  PUFFS.forEach(([dx, dy, r], i) => {
    if (step === 2 && i % 2) return;
    const px = cx + dx * spread;
    const py = Math.min(FLOOR - 2, cy + dy * spread);
    const rr = r * shrink;
    for (let y = Math.floor(py - rr); y <= py + rr; y++) {
      for (let x = Math.floor(px - rr); x <= px + rr; x++) {
        const d = Math.hypot(x - px, y - py) / rr;
        if (d > 1 || y > FLOOR) continue;
        // Luz vindo de cima à esquerda: poeira cor de terra clara, mais escura embaixo
        const l = Math.hypot((x - px) / rr + 0.35, (y - py) / rr + 0.45);
        const col = l < 0.45 ? c('rag', 5) : l < 0.9 ? c('rag', 4) : l < 1.2 ? c('dirt', 5) : c('dirt', 4);
        g.set(x, y, col);
      }
    }
  });
}

interface Shot {
  outfit: Mage3Outfit;
  pose: Mage3Pose;
  rag?: 'puddle' | 'hand';
  drip?: number;
  dust?: 0 | 1 | 2;
  ms: number;
}

const layer = () => new PixelCanvas(OUTFIT_SCENE3_FRAME.width, OUTFIT_SCENE3_FRAME.height);

function drawShot(s: Shot): PixelCanvas {
  const g = layer();
  // A poça numa camada contornada (a gosma verde some na grama sem a linha escura)
  const pool = layer();
  puddle(pool, s.rag === 'puddle');
  g.blit(pool.outline(c('ink', 1)));
  g.blit(drawMage3(s.pose, s.outfit), FX - MAGE3_FRAME.originX, OUTFIT_SCENE3_FRAME.originY - MAGE3_FRAME.originY);
  if (s.rag === 'hand') {
    // A mão, em coordenadas do quadro do mago (o pincel soma 14, 16), mais o deslocamento do quadro
    const hx = s.pose.hand[0] + 14 + FX - MAGE3_FRAME.originX;
    const hy = s.pose.hand[1] + 16 + OUTFIT_SCENE3_FRAME.originY - MAGE3_FRAME.originY;
    const cloth = layer();
    heldRag(cloth, hx + 3, hy - 1, s.drip ?? 0);
    g.blit(cloth.outline(c('ink', 1)));
  }
  if (s.dust !== undefined) {
    const cloud = layer();
    dust(cloud, s.dust);
    g.blit(cloud.outline(c('dirt', 2)));
  }
  return g;
}

/**
 * A cena: parado, abaixa, puxa o pano da poça, poeira, reaparece de Trapos abaixado, levanta,
 * ajeita o chapéu e ergue o galho (com o brilho da vitória). ~4,4 s; fica no último quadro.
 */
export function outfitScene3(): Animation {
  const shots: Shot[] = [
    { outfit: 'franjas', pose: pose({}), ms: 700 },
    { outfit: 'franjas', pose: CROUCH, rag: 'puddle', ms: 260 },
    { outfit: 'franjas', pose: REACH, rag: 'puddle', ms: 380 },
    { outfit: 'franjas', pose: CROUCH, rag: 'hand', drip: 0, ms: 300 },
    { outfit: 'franjas', pose: { ...CROUCH, body: [0, 1], hand: [41, 44] }, rag: 'hand', drip: 1, ms: 420 },
    { outfit: 'franjas', pose: CROUCH, dust: 0, ms: 160 },
    { outfit: 'trapos', pose: CROUCH, dust: 0, ms: 220 },
    { outfit: 'trapos', pose: CROUCH, dust: 1, ms: 180 },
    { outfit: 'trapos', pose: CROUCH, dust: 2, ms: 180 },
    { outfit: 'trapos', pose: CROUCH, ms: 220 },
    { outfit: 'trapos', pose: pose({ hatTip: 2 }), ms: 200 },
    { outfit: 'trapos', pose: pose({ hatTip: -1, body: [0, 1] }), ms: 200 },
    { outfit: 'trapos', pose: pose({ hatTip: 1 }), ms: 220 },
    { outfit: 'trapos', pose: pose({ body: [0, 2], hand: [42, 33], staff: 86, hatTip: -1, sway: -1 }), ms: 120 },
    { outfit: 'trapos', pose: pose({ hand: [42, 31], staff: 86, fx: 'sparkle', fxStep: 1 }), ms: 260 },
    { outfit: 'trapos', pose: pose({ hand: [42, 31], staff: 86, hatTip: -1, fx: 'sparkle', fxStep: 2 }), ms: 500 },
  ];
  return {
    name: 'outfit_trapos_scene',
    label: 'Cena: o aprendiz acha os Trapos',
    loop: false,
    frames: shots.map((s) => ({ canvas: drawShot(s), ms: s.ms })),
    frameWidth: OUTFIT_SCENE3_FRAME.width,
    frameHeight: OUTFIT_SCENE3_FRAME.height,
    originX: OUTFIT_SCENE3_FRAME.originX,
    originY: OUTFIT_SCENE3_FRAME.originY,
  };
}

/** Onde o mago fica na Clareira (x dos pés) e o recorte 16:9 mostrado (da cena de 320×180). */
export const OUTFIT_SCENE3_STAGE = { mageX: 150, view: { x: 70, y: 66, w: 192, h: 108 } } as const;

/** O cenário da cena: a Clareira (batalha 12 do Bosque), com a sombra no chão onde o mago fica. */
export function outfitSceneBackdrop3(): PixelCanvas {
  const bg = campaignScene(12);
  const { mageX } = OUTFIT_SCENE3_STAGE;
  for (let dx = -9; dx <= 9; dx++) {
    for (const dy of Math.abs(dx) < 7 ? [0, 1] : [0]) {
      const here = bg.get(mageX + dx, GROUND3_Y + dy);
      if (here) bg.set(mageX + dx, GROUND3_Y + dy, darken(here, 2));
    }
  }
  return bg;
}

/** Depois da cena: o mago de Trapos parado, com a poça ao lado (em loop, atrás da frase). */
export function outfitSceneRest3(): Animation {
  const idle = [pose({}), pose({ body: [0, 1], hand: [41, 42], hatTip: -1 }), pose({ body: [0, 1], hand: [41, 42], hatTip: -1, sway: 1 }), pose({})];
  return {
    name: 'outfit_trapos_rest',
    label: 'Cena: de Trapos, parado',
    loop: true,
    frames: idle.map((p, i) => ({ canvas: drawShot({ outfit: 'trapos', pose: p, ms: 0 }), ms: [260, 220, 220, 260][i] })),
    frameWidth: OUTFIT_SCENE3_FRAME.width,
    frameHeight: OUTFIT_SCENE3_FRAME.height,
    originX: OUTFIT_SCENE3_FRAME.originX,
    originY: OUTFIT_SCENE3_FRAME.originY,
  };
}
