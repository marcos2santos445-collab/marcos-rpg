/**
 * Rei Slime — chefe do Bosque, estilo v3 (natural, sem rosto).
 *
 * Caminho escolhido pelo usuário em 14/12/2026 ("coroa engolida"): um slime
 * cerca de 3× maior que o comum, mais escuro e denso, com musgo crescendo em
 * cima. Dentro da gosma translúcida flutua uma coroa velha e enferrujada que ele
 * engoliu (é ela que o faz "Rei"), junto com restos maiores: ossinhos, um galho,
 * pedras e uma folha. Na superfície crescem brotos de gosma que se soltam e
 * viram slimes pequenos. Olha para a esquerda.
 *
 * Animações: parado, ataque (pulo e esmagada), gerar slimes (um broto incha,
 * se solta e cai como um slime comum), dano e derrota (derrete numa poça, solta
 * slimes pequenos que fogem e deixa a coroa no chão). São só desenhos: não
 * mudam regras do combate.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME } from './enemy';
import { c } from './palette';
import { drawSlime3 } from './slime';

/** Quadro do chefe: maior que o dos inimigos comuns, com folga à esquerda para o pulo e o slime que ele solta. */
export const KING3_FRAME = { width: 128, height: 72, originX: 72, originY: 69 } as const;
const FLOOR = KING3_FRAME.originY - 1;

export interface KingPose {
  w: number;
  h: number;
  /** Inclinação do topo (negativo = para a frente). */
  lean?: number;
  /** A coroa sobe e desce dentro da gosma. */
  crownDy?: number;
  /** Tamanho dos brotos (0 a 3). */
  bud?: number;
  /** Fase das bolhas que sobem por dentro. */
  bubbles?: number;
  /** Deslocamento horizontal do corpo todo. */
  dx?: number;
  /** Altura do pulo (0 = no chão). */
  lift?: number;
  /** Gotas que espirram (relativas ao centro da base). */
  drops?: readonly (readonly [number, number])[];
  /** Broto grande do lado da frente (gerar slimes), raio em pixels. */
  bigBud?: number;
  /** Slime comum que se soltou dele: posição em relação à origem do Rei. */
  spawn?: { x: number; w: number; h: number; lift?: number; lean?: number };
  /** Slimes pequenos fugindo (derrota): [x, w, h, lift]. */
  minis?: readonly (readonly [number, number, number, number])[];
  /** Coroa solta, fora da gosma (derrota): x e altura da base acima do chão. */
  crownOut?: { x: number; up: number };
  /** Brilho arcano em volta da coroa (Despertar arcano): 0 a 2. */
  glow?: number;
}

const CROWN = [
  '.y.......y.......y..',
  '.gy.....ygy.....yg..',
  '.ggy...yggg.y..ygg..',
  '.gggy.ygRgggyy.ggg..',
  '.gggggggggggggggggg.',
  '.GGGGGGGGGGGGGGGGGG.',
  '.dRdddGdddRdddGddRd.',
  '.GGGGGGGGGGGGGGGGGG.',
  '..rr...........rr...',
];
const crownColor = (ch: string) =>
  ch === 'y' ? c('sun', 1) : ch === 'g' ? c('sun', 0) : ch === 'G' ? c('trim', 2) : ch === 'd' ? c('trim', 1) : ch === 'R' ? c('fungus', 2) : c('dirt', 5);

/** Desenha a coroa (inclinada `tilt` pixels por pixel de largura) com a função de pintar dada. */
function paintCrown(put: (x: number, y: number, col: string) => void, x0: number, y0: number, tilt: number): void {
  CROWN.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch !== '.') put(x0 + rx, y0 + ry + Math.round(rx * tilt), crownColor(ch));
    });
  });
  // Ferrugem (manchas), uma ponta quebrada e um brilho velho
  for (const [dx, dy] of [[4, 5], [5, 6], [11, 7], [15, 8], [8, 5]] as const) put(x0 + dx, y0 + dy + Math.round(dx * tilt), c('dirt', 5));
  put(x0 + 17, y0 + 3 + Math.round(17 * tilt), c('slime', 2));
  put(x0 + 2, y0 + 1, c('sun', 2));
}

/** Cola um slime comum (o mesmo desenho do inimigo) no quadro do Rei. */
function pasteSlime(g: PixelCanvas, x: number, w: number, h: number, lift = 0, lean = 0): void {
  const s = drawSlime3(w, h, lean, 0, lift);
  const ox = KING3_FRAME.originX + x - ENEMY3_FRAME.originX;
  const oy = KING3_FRAME.originY - ENEMY3_FRAME.originY;
  for (let y = 0; y < s.height; y++) for (let sx = 0; sx < s.width; sx++) {
    const col = s.get(sx, y);
    if (col) g.set(ox + sx, oy + y, col);
  }
}

export function drawKingSlime3(p: KingPose): PixelCanvas {
  const { width: W, height: H } = KING3_FRAME;
  const g = new PixelCanvas(W, H);
  const cx = KING3_FRAME.originX + (p.dx ?? 0);
  const lift = p.lift ?? 0;
  const bottom = FLOOR - lift;
  const { w, h } = p;
  const lean = p.lean ?? 0;
  const top = bottom - h + 1;
  const rows: { x0: number; x1: number }[] = [];

  // Poça espalhada no chão em volta da base (só quando está no chão)
  if (lift === 0) for (let x = cx - w / 2 - 5; x <= cx + w / 2 + 4; x++) g.set(Math.round(x), bottom, (Math.round(x) % 3) ? c('slime', 1) : c('slime', 2));

  // Corpo: massa pesada que cede e se espalha no chão (ondula de leve nas laterais)
  for (let y = top; y <= bottom; y++) {
    const t = (bottom - y) / h; // 0 embaixo, 1 no alto
    const wob = Math.round(Math.sin(y * 0.55) * 0.8);
    const half = (w / 2) * Math.pow(Math.max(0, 1 - t ** 2.6), 0.55) + (t < 0.1 ? (lift > 0 ? -2 - Math.round((0.1 - t) * 30) : 2) : 0) + (t > 0.15 && t < 0.8 ? wob : 0);
    const shift = Math.round(lean * t);
    const x0 = Math.round(cx - half) + shift;
    const x1 = Math.round(cx + half) + shift;
    rows[y] = { x0, x1 };
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0);
      // Escuro e denso: quase tudo nos dois tons de baixo; a luz só no ombro direito
      let col: string = c('slime', 2);
      const dith = (x + y) % 2 === 0;
      if (u < 0.22 || t < 0.2 || ((u < 0.28 || t < 0.26) && dith)) col = c('slime', 1);
      if (u < 0.08 && t > 0.2) col = c('slime', 0);
      if ((t > 0.5 && u > 0.6) || (t > 0.46 && u > 0.54 && dith)) col = c('slime', 3);
      if ((x === x1 || x === x1 - 1) && t > 0.35) col = c('slime', 3); // borda translúcida
      if (x === x1 && t > 0.55) col = c('slime', 4);
      g.set(x, y, col);
    }
  }
  const inside = (x: number, y: number, pad = 2) => {
    const r = rows[y];
    return !!r && x >= r.x0 + pad && x <= r.x1 - pad;
  };
  /** Pinta algo "engolido" (só onde é corpo). Embaixo, a gosma cobre um pixel sim, outro não. */
  const sunk = (x: number, y: number, col: string, murk = true) => {
    if (!inside(x, y)) return;
    g.set(x, y, murk && (x + y) % 2 === 0 && y > bottom - h * 0.25 ? c('slime', 1) : col);
  };
  // Restos engolidos (somem quando ele derrete)
  const by = bottom - Math.round(h * 0.26);
  if (h >= 26) {
  // Caveirinha de bicho e costelas
  g.stamp(['.bbb.', 'bBBBb', 'BkBkB', 'bBBBb', '.b.b.'], { b: c('trim', 2), B: c('trim', 3), k: c('slime', 0) }, cx - 21, by - 5);
  for (let i = 0; i < 4; i++) {
    const bx = cx - 14 + i * 3;
    for (let k = 0; k < 5; k++) sunk(bx + (k > 2 ? 1 : 0), by - 4 + k, k === 0 ? c('trim', 3) : c('trim', 2), false);
  }
  for (let x = cx - 15; x <= cx - 3; x++) sunk(x, by - 5, c('trim', 1), false);
  // Galho atravessado
  for (let i = 0; i < 18; i++) sunk(cx + 2 + i, by - 4 + Math.round(i * 0.35), i % 5 === 0 ? c('bark', 5) : c('bark', 4), false);
  sunk(cx + 11, by - 2, c('bark', 4), false);
  sunk(cx + 12, by - 3, c('bark', 4), false);
  sunk(cx + 13, by - 4, c('forest', 4), false);
  // Pedras no fundo
  for (const [sx, sy] of [[cx - 2, by + 6], [cx + 16, by + 7]] as const) {
    for (let dy = -2; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 3) continue;
      sunk(sx + dx, sy + dy, dy < 0 ? c('haze', 4) : c('haze', 3));
    }
  }
  // Folha
  for (const [dx, dy] of [[0, 0], [1, -1], [2, -1], [1, 0], [2, 0], [3, -1], [3, -2], [4, -2]] as const) sunk(cx + 18 + dx, by - 13 + dy, c('forest', 5), false);
  }

  // Coroa velha e enferrujada, inclinada, no alto do corpo — o destaque
  const crownX = cx - 13 + Math.round(lean * 0.6);
  const crownY = top + Math.round(h * 0.2) + (p.crownDy ?? 0);
  if (!p.crownOut && p.glow) {
    // Luz difusa dentro da gosma: violeta pontilhado que vai rareando; a gosma continua aparecendo
    const gx = crownX + 10;
    const gy = crownY + 5;
    const rx = 12 + p.glow * 2;
    const ry = 7 + p.glow;
    for (let y = gy - ry; y <= gy + ry; y++) for (let x = gx - rx; x <= gx + rx; x++) {
      const d = ((x - gx) / rx) ** 2 + ((y - gy) / ry) ** 2;
      if (d > 1) continue;
      const dith = (x + y) % 2 === 0;
      const sparse = (x + 2 * y) % 4 === 0;
      if (d < 0.3 && dith) sunk(x, y, p.glow > 1 ? c('sun', 1) : c('arcane', 4), false);
      else if (d < 0.6 && dith) sunk(x, y, c('arcane', 3), false);
      else if (sparse) sunk(x, y, d < 0.8 ? c('arcane', 3) : c('arcane', 2), false);
    }
  }
  if (!p.crownOut) paintCrown((x, y, col) => sunk(x, y, col, false), crownX, crownY, 0.22);
  if (!p.crownOut && p.glow) {
    // As pedras da coroa acendem
    for (const dx of [2, 8, 15]) sunk(crownX + dx, crownY + 6 + Math.round(dx * 0.22), c('arcane', 4), false);
  }

  // Bolhas subindo por dentro
  const ph = p.bubbles ?? 0;
  for (const [bx, base] of [[cx - 24, 10], [cx + 8, 4], [cx + 20, 14], [cx - 6, 18], [cx + 2, 26]] as const) {
    const y = bottom - ((base + ph * 4) % Math.max(8, h - 8)) - 4;
    sunk(bx, y, c('slime', 3), false);
    sunk(bx + 1, y - 1, c('slime', 4), false);
  }

  // Musgo: tufos no alto (não pontos espalhados)
  const mossTuft = (x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) {
      g.set(x + i, y, i % 2 ? c('moss', 2) : c('moss', 3));
      if (i > 0 && i < n - 1) g.set(x + i, y - 1, i % 2 ? c('moss', 3) : c('moss', 1));
    }
    g.set(x + Math.floor(n / 2), y - 2, c('moss', 4));
  };
  const L = Math.round(lean);
  mossTuft(cx - 12 + L, top + 2, 6);
  mossTuft(cx - 2 + L, top, 8);
  mossTuft(cx + 9 + L, top + 2, 5);
  g.set(cx + 1 + L, top - 3, c('moss', 4)).set(cx + 2 + L, top - 4, c('forest', 5));

  // Brilho molhado no ombro direito
  const hx = cx + Math.round(w * 0.2) + Math.round(lean * 0.8);
  const hy = top + 6;
  if (h >= 14) g.span(hy, hx, hx + 3, c('slime', 5)).span(hy + 1, hx + 3, hx + 5, c('slime', 4)).set(hx + 6, hy + 3, c('slime', 4)).set(hx - 2, hy + 1, c('slime', 4));

  // Brotos: bolotas que crescem na superfície e vão virar slimes pequenos
  const bud = p.bud ?? 1;
  const budAt = (yFrac: number, side: -1 | 1, size: number) => {
    const y = bottom - Math.round(h * yFrac);
    const r = rows[y];
    if (!r || size <= 0) return;
    const bx = side < 0 ? r.x0 - size + 1 : r.x1 + size - 1;
    for (let dy = -size; dy <= size; dy++) for (let dx = -size; dx <= size; dx++) {
      if (dx * dx + dy * dy > size * size + 1) continue;
      g.set(bx + dx, y + dy, dy > 0 ? c('slime', 2) : c('slime', 3));
    }
    g.set(bx + 1, y - size + 1, c('slime', 5));
  };
  if (h >= 20) {
    budAt(0.35, -1, p.bigBud ? 0 : 1 + bud);
    budAt(0.55, 1, bud);
    budAt(0.18, 1, Math.max(0, bud - 1));
  }
  // Broto grande (gerar slimes): incha do lado da frente, quase se soltando
  if (p.bigBud) {
    const r0 = p.bigBud;
    const y = bottom - Math.round(h * 0.3);
    const row = rows[y];
    if (row) {
      const bx = row.x0 - r0 + 2;
      for (let dy = -r0; dy <= r0; dy++) for (let dx = -r0; dx <= r0; dx++) {
        if (dx * dx + dy * dy > r0 * r0 + 1) continue;
        const col = dy > r0 / 3 ? c('slime', 2) : dx < -r0 / 2 ? c('slime', 2) : c('slime', 3);
        g.set(bx + dx, y + dy, col);
      }
      g.span(y - r0 + 2, bx - 1, bx + 1, c('slime', 5)).set(bx - 2, y - r0 + 3, c('slime', 4));
      g.set(bx + 1, y + 1, c('slime', 1)).set(bx - 1, y + 2, c('slime', 1));
    }
  }
  // Gotas espirradas
  for (const [ddx, ddy] of p.drops ?? []) g.set(cx + ddx, FLOOR + ddy, c('slime', 3)).set(cx + ddx + 1, FLOOR + ddy, c('slime', 4)).set(cx + ddx, FLOOR + ddy + 1, c('slime', 2));

  // Gosma escorrendo
  for (const dx of [-w / 2 + 3, -6, w / 2 - 6]) {
    const x = Math.round(cx + dx);
    const r = rows[bottom - 3];
    if (r && x > r.x0 && x < r.x1) g.set(x, bottom - 1, c('slime', 3)).set(x, bottom, c('slime', 3));
  }

  g.outline(c('slime', 0));

  // Por cima do contorno: o slime que se soltou, os pequenos que fogem e a coroa solta
  if (p.spawn) pasteSlime(g, p.spawn.x, p.spawn.w, p.spawn.h, p.spawn.lift ?? 0, p.spawn.lean ?? 0);
  for (const [x, mw, mh, ml] of p.minis ?? []) pasteSlime(g, x, mw, mh, ml);
  if (p.crownOut) {
    const tmp = new PixelCanvas(26, 18);
    paintCrown((x, y, col) => tmp.set(x, y, col), 2, 2, 0.1);
    tmp.outline(c('ink', 1));
    const ox = KING3_FRAME.originX + p.crownOut.x - 12;
    const oy = FLOOR - p.crownOut.up - 13;
    for (let y = 0; y < tmp.height; y++) for (let x = 0; x < tmp.width; x++) {
      const col = tmp.get(x, y);
      if (col) g.set(ox + x, oy + y, col);
    }
  }
  return g;
}

const kingAnim = (action: string, label: string, loop: boolean, poses: [KingPose, number][]): Animation => ({
  name: `king_slime_${action}`,
  label,
  loop,
  frames: poses.map(([pose, ms]) => ({ canvas: drawKingSlime3(pose), ms })),
  frameWidth: KING3_FRAME.width,
  frameHeight: KING3_FRAME.height,
  originX: KING3_FRAME.originX,
  originY: KING3_FRAME.originY,
});

/** Parado: respira pesado, a coroa sobe e desce lá dentro, bolhas sobem e os brotos incham. 4 quadros, 1,2 s em loop. */
export function kingSlime3Idle(): Animation {
  return kingAnim('idle', 'Rei Slime parado', true, [
    [{ w: 66, h: 44, crownDy: 0, bud: 1, bubbles: 0 }, 320],
    [{ w: 69, h: 42, lean: 1, crownDy: 1, bud: 2, bubbles: 1 }, 280],
    [{ w: 66, h: 44, crownDy: 0, bud: 2, bubbles: 2 }, 320],
    [{ w: 63, h: 46, lean: -1, crownDy: -1, bud: 1, bubbles: 3 }, 280],
  ]);
}

/** Ataque (esmagada): afunda, estica, pula para a frente e cai por cima (acerta no quadro 3). 7 quadros, ~0,8 s. */
export function kingSlime3Attack(): Animation {
  const splash = [[-40, -3], [-44, -8], [-36, -12], [-30, -5], [16, -6], [22, -2], [-48, -1]] as const;
  return kingAnim('attack', 'Rei Slime ataca (esmagada)', false, [
    [{ w: 74, h: 38, lean: 2, crownDy: 2, bubbles: 1 }, 170],
    [{ w: 58, h: 51, lean: 4, crownDy: -2, bud: 2, bubbles: 2 }, 110],
    [{ w: 60, h: 46, lean: -4, dx: -9, lift: 10, crownDy: -1, bubbles: 3 }, 90],
    [{ w: 84, h: 30, lean: -3, dx: -18, crownDy: 3, drops: splash, bubbles: 0 }, 160],
    [{ w: 74, h: 38, lean: -1, dx: -15, crownDy: 1, drops: [[-46, -1], [20, -1]] }, 110],
    [{ w: 68, h: 42, dx: -7, bubbles: 1 }, 100],
    [{ w: 66, h: 44, bud: 1 }, 100],
  ]);
}
/** Quadro em que a esmagada acerta. */
export const KING3_ATTACK_HIT_FRAME = 3;

/** Onde cai o slime que ele gera, em relação à origem do Rei (o slime comum fica parado ali). */
export const KING3_SPAWN_DX = -52;

/**
 * Gerar slimes: um broto incha do lado da frente, se solta, pula e cai como um
 * slime comum (o último quadro é igual ao slime parado, para trocar sem pulo).
 * 6 quadros, ~0,85 s.
 */
export function kingSlime3Summon(): Animation {
  return kingAnim('summon', 'Rei Slime gera um slime', false, [
    [{ w: 68, h: 42, bigBud: 3, bubbles: 1 }, 150],
    [{ w: 64, h: 46, lean: 2, bigBud: 5, crownDy: -1, bubbles: 2 }, 150],
    [{ w: 62, h: 47, lean: 3, bigBud: 7, crownDy: -1, bubbles: 3 }, 170],
    [{ w: 70, h: 41, lean: -2, crownDy: 1, spawn: { x: -42, w: 18, h: 17, lift: 9, lean: -2 }, drops: [[-36, -10], [-33, -14]] }, 110],
    [{ w: 67, h: 43, spawn: { x: KING3_SPAWN_DX, w: 30, h: 11 } }, 120],
    [{ w: 66, h: 44, bud: 1, spawn: { x: KING3_SPAWN_DX, w: 24, h: 15 } }, 160],
  ]);
}

/** Dano: espremido e empurrado para trás, a coroa chacoalha lá dentro, depois volta. 3 quadros, ~0,33 s. */
export function kingSlime3Hurt(): Animation {
  return kingAnim('hurt', 'Rei Slime recebe dano', false, [
    [{ w: 60, h: 48, lean: 4, dx: 4, crownDy: -2, drops: [[30, -22], [34, -14], [-30, -6]] }, 90],
    [{ w: 72, h: 40, lean: 2, dx: 2, crownDy: 2 }, 130],
    [{ w: 66, h: 44, bud: 1 }, 110],
  ]);
}

/**
 * Derrota: treme, derrete numa poça grande, solta slimes pequenos que fogem
 * para os lados e deixa a coroa velha caída no chão. 6 quadros, ~1,7 s; fica no último.
 */
export function kingSlime3Death(): Animation {
  return kingAnim('death', 'Rei Slime derrotado', false, [
    [{ w: 62, h: 47, lean: 3, dx: 2, crownDy: -2, bubbles: 2 }, 120],
    [{ w: 74, h: 36, lean: -1, crownDy: 3, bubbles: 3, drops: [[-40, -4], [38, -6]] }, 150],
    [{ w: 84, h: 24, crownOut: { x: -6, up: 16 }, minis: [[-34, 12, 8, 3], [32, 12, 8, 4]] }, 160],
    [{ w: 90, h: 13, crownOut: { x: -6, up: 6 }, minis: [[-46, 12, 8, 0], [44, 12, 8, 0]], drops: [[-50, -2], [48, -3]] }, 170],
    [{ w: 92, h: 7, crownOut: { x: -6, up: 2 }, minis: [[-58, 12, 8, 3], [46, 10, 9, 2]] }, 170],
    [{ w: 92, h: 4, crownOut: { x: -6, up: 1 } }, 900],
  ]);
}

/**
 * Despertar arcano: a coroa engolida brilha lá dentro, como se respondesse à
 * magia do aprendiz. 4 quadros, 0,8 s em loop (só nesse momento da luta).
 */
export function kingSlime3Awaken(): Animation {
  return kingAnim('awaken', 'Rei Slime: a coroa brilha (Despertar)', true, [
    [{ w: 66, h: 44, crownDy: 0, bud: 1, bubbles: 0, glow: 1 }, 200],
    [{ w: 65, h: 45, crownDy: -1, bud: 1, bubbles: 1, glow: 2 }, 200],
    [{ w: 64, h: 46, crownDy: -1, bud: 1, bubbles: 2, glow: 2 }, 200],
    [{ w: 65, h: 45, crownDy: 0, bud: 1, bubbles: 3, glow: 1 }, 200],
  ]);
}

export function kingSlime3Animations(): Animation[] {
  return [kingSlime3Idle(), kingSlime3Attack(), kingSlime3Summon(), kingSlime3Hurt(), kingSlime3Death()];
}
