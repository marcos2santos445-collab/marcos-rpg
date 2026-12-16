/**
 * Sentinela Oca — estilo v3, Região 2 (vila enterrada), 15/12/2026.
 * Redesenhada no mesmo dia no TAMANHO DO MAGO (~57 px), a pedido do usuário.
 *
 * A armadura do guarda da vila, que continua de pé sem ninguém dentro. Ferro frio
 * (rampa de pedra) com ferrugem escorrendo dos rebites, musgo nos ombros e no elmo,
 * o que sobrou da sobreveste de pano, um escudo redondo de tábuas com aro de ferro
 * amassado e uma espada enferrujada. O elmo é oco: pela fenda do visor só se vê
 * escuro, com um brilho azulado de fungo lá dentro. Sem rosto. Olha para a esquerda.
 *
 * Anda até o mago devagar e golpeia de cima para baixo. Na derrota, desmonta em
 * peças no chão e uma SOMBRA sobe de dentro da armadura e se desfaz no ar.
 *
 * Usa um quadro próprio, maior que o dos inimigos comuns (como o Rei Slime).
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { c } from './palette';

/** Quadro da Sentinela: 96×72, origem (centro dos pés) em (56, 69). */
export const SENTINEL3_FRAME = { width: 96, height: 72, originX: 56, originY: 69 } as const;
const FLOOR = SENTINEL3_FRAME.originY - 1;

type Pt = [number, number];

export interface SentinelPose {
  dx?: number;
  /** Inclinação do tronco (negativo = para a frente/esquerda). */
  lean?: number;
  /** Passada (-1, 0, 1). */
  step?: number;
  /** O corpo afunda (dobrando os joelhos), em px. */
  sink?: number;
  /** Mão da espada e ponta da lâmina (relativas à origem). */
  sword?: { hand: Pt; tip: Pt };
  /** O elmo pula (tranco), em px para cima. */
  helmJolt?: number;
  /** Brilho do fungo dentro do elmo apagado. */
  dark?: boolean;
  /** Faíscas no golpe (ferro na pedra). */
  sparks?: boolean;
  /** Desmontada: 1 = caindo aos pedaços, 2 = peças no chão. */
  pile?: 1 | 2;
  /** A sombra saindo da armadura: quanto subiu (0 a 1) e quanto já se desfez (0 a 3). */
  shadow?: { rise: number; fade: number };
}

const SWORD_REST = { hand: [13, -26] as Pt, tip: [17, -5] as Pt };

/** Ferro: s(i) com i de 0 (sombra) a 7 (brilho). */
const s = (i: number) => c('stone', Math.max(0, Math.min(7, i)));

function blob(g: PixelCanvas, cx: number, cy: number, rx: number, ry: number, col: (nx: number, ny: number) => string): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 1 || y > FLOOR) continue;
      g.set(x, y, col(nx, ny));
    }
  }
}

/** Linha grossa (w px) com a cor por ponto (t de 0 a 1, k = coluna). */
function thick(g: PixelCanvas, a: Pt, b: Pt, w: number, col: (t: number, k: number) => string): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = Math.round(a[0] + (b[0] - a[0]) * t);
    const y = Math.round(a[1] + (b[1] - a[1]) * t);
    for (let k = 0; k < w; k++) if (y <= FLOOR) g.set(x + k, y, col(t, k));
  }
}

/** Espada enferrujada: cabo de couro com pomo, guarda larga, lâmina clara com ferrugem. */
function sword(g: PixelCanvas, hand: Pt, tip: Pt): void {
  const dx = tip[0] - hand[0];
  const dy = tip[1] - hand[1];
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  // Pomo (atrás da mão)
  const px = Math.round(hand[0] - ux * 3);
  const py = Math.round(hand[1] - uy * 3);
  if (py <= FLOOR) g.set(px, py, s(5)).set(px + 1, py, s(4));
  thick(g, hand, tip, 2, (t, k) => {
    if (t < 0.1) return c('leather', 2 + k); // cabo
    if (t > 0.38 && t < 0.46 && k === 1) return c('fungus', 2); // ferrugem
    if (t > 0.7 && t < 0.8 && k === 0) return c('fungus', 1);
    if (t > 0.93) return s(5);
    return k === 0 ? s(6) : s(4);
  });
  // Guarda: perpendicular à lâmina
  const gx = hand[0] + ux * 3;
  const gy = hand[1] + uy * 3;
  for (let k = -3; k <= 4; k++) {
    const y = Math.round(gy + ux * k);
    if (y <= FLOOR) g.set(Math.round(gx - uy * k), y, Math.abs(k) === 3 || k === 4 ? s(3) : s(5));
  }
}

/** Escudo redondo de tábuas com aro de ferro amassado, umbo, rachadura e musgo. */
function shield(g: PixelCanvas, cx: number, cy: number, rx = 9, ry = 10): void {
  blob(g, cx, cy, rx, ry, (nx, ny) => {
    const d = nx * nx + ny * ny;
    if (d > 0.78) return nx < -0.2 && ny < 0.3 ? s(5) : s(3); // aro
    if (d > 0.7) return s(2);
    if (ny > 0.4 && Math.round(nx * 12 + ny * 5) % 3 === 0) return c('moss', 2); // musgo embaixo
    if (ny > 0.55 && nx < 0.2) return c('moss', 1);
    const plank = Math.floor((nx + 1) * 3);
    const edge = Math.abs((nx + 1) * 3 - Math.round((nx + 1) * 3)) < 0.12;
    if (edge) return c('wood', 1);
    return plank % 2 ? c('wood', 2) : nx < -0.3 && ny < 0 ? c('wood', 4) : c('wood', 3);
  });
  // Umbo de ferro no meio
  blob(g, cx, cy, 2.2, 2.2, (nx, ny) => (nx < 0 && ny < 0 ? s(7) : nx + ny > 0.6 ? s(3) : s(5)));
  // Amassado no aro e rachadura nas tábuas
  g.set(cx - rx + 1, cy - 4, c('wood', 1)).set(cx - rx + 2, cy - 4, s(2));
  for (let k = 0; k < 5; k++) g.set(cx + 3 + (k % 2), cy - 7 + k, c('wood', 0));
  g.set(cx + 4, cy + 4, c('fungus', 1)).set(cx + 5, cy + 5, c('fungus', 2));
}

/** A sombra que sai da armadura: fumaça escura com cabeça e ombros, sem rosto, e uma borda fria. */
function shadowWisp(g: PixelCanvas, ax: number, ay: number, rise: number, fade: number): void {
  const H = Math.round(46 * rise);
  if (H < 3) return;
  // Ao se desfazer, a sombra sobe e se solta das peças (sem passar do topo do quadro)
  const lift = Math.max(0, Math.min(Math.round(fade * 4), ay - H - 6));
  for (let y = ay - H - lift; y <= ay - lift; y++) {
    const t = (ay - lift - y) / H; // 0 embaixo, 1 no topo
    // Largura: cauda fina, ombros, pescoço, cabeça
    let w: number;
    if (t < 0.45) w = 1 + t * 6;
    else if (t < 0.72) w = 4 + (t - 0.45) * 14;
    else if (t < 0.8) w = 2.5;
    else w = 3.6 * Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.11) ** 2));
    if (w <= 0.3) continue;
    const xc = ax + Math.round(Math.sin(t * 5 + fade) * (1 - t) * 3) - Math.round(t * 2);
    for (let x = Math.floor(xc - w - 1); x <= Math.ceil(xc + w + 1); x++) {
      const d = Math.abs(x - xc) / w;
      if (d > 1.25) continue;
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      // Desfazendo: some aos poucos, de baixo e das bordas para dentro
      if ((hash % 100) / 100 < fade * 0.28 + (fade > 0 ? (1 - t) * 0.3 : 0)) continue;
      if (g.get(x, y) && d > 0.6) continue;
      let col: string;
      // Borda fria (o mesmo azul do brilho que havia no elmo), para a sombra se recortar do escuro
      if (d > 1) col = (x + y) % 2 ? c('glow', 2) : c('glow', 1);
      else if (d > 0.82) col = c('glow', 1);
      else if (d > 0.6) col = c('ink', 1);
      else col = c('ink', 0);
      g.set(x, y, col);
    }
  }
  // Fiapos soltos em volta
  for (let i = 0; i < 6; i++) {
    const x = ax + ((i * 37) % 13) - 6;
    const y = ay - lift - Math.round(H * (0.2 + (i % 5) * 0.15)) - ((i * 11) % 4);
    if (!g.get(x, y)) g.set(x, y, i % 2 ? c('glow', 1) : c('glow', 2));
  }
}

/** Peças no chão (derrota): elmo rolado, peitoral oco e grevas deitados, escudo e espada. 1 = ainda caindo. */
function drawPile(g: PixelCanvas, cx: number, stage: 1 | 2): Pt {
  const base = FLOOR;
  const falling = stage === 1;
  // Espada caída atrás
  sword(g, [cx + 10, base - 2], [cx + (falling ? 27 : 32), base]);
  // Grevas (pernas vazias) deitadas
  thick(g, [cx + 6, base - 4], [cx + 22, base - 2], 4, (t, k) => (t > 0.45 && t < 0.6 ? s(6) : k === 0 ? s(5) : k === 3 ? s(2) : s(4)));
  g.span(base, cx + 18, cx + 26, s(3));
  // Peitoral oco: meio de pé (caindo) ou deitado; a abertura do pescoço é escura
  const bx = cx + 1;
  const by = falling ? base - 9 : base - 5;
  if (falling) blob(g, bx, by, 9, 7, (nx, ny) => (nx < -0.3 ? s(5) : ny > 0.55 ? s(2) : nx > 0.5 ? s(3) : s(4)));
  else blob(g, bx, by, 12, 5, (nx, ny) => (ny < -0.35 ? s(5) : nx > 0.45 ? s(3) : ny > 0.6 ? s(2) : s(4)));
  // Faixa da sobreveste rasgada por cima
  for (let x = bx - 3; x <= bx + 3; x++) for (let y = by - 2; y <= by + 2; y++) if ((x + y) % 5) g.set(x, y, (x + y) % 3 ? c('rag', 1) : c('rag', 2));
  g.set(bx - 6, by - 1, c('fungus', 2)).set(bx - 5, by, c('fungus', 1)).set(bx + 5, by - 3, c('moss', 3)).set(bx + 6, by - 3, c('moss', 2));
  const neck: Pt = [bx - 1, by - (falling ? 7 : 5)];
  g.span(neck[1], neck[0] - 3, neck[0] + 3, c('ink', 0));
  g.span(neck[1] + 1, neck[0] - 2, neck[0] + 2, c('ink', 0));
  // Escudo: tombando (de pé, inclinado) ou deitado à frente
  if (falling) shield(g, cx - 13, base - 9, 8, 9);
  else blob(g, cx - 15, base - 2, 10, 3, (nx, ny) => (Math.abs(nx) > 0.85 || ny < -0.5 ? s(4) : nx < -0.2 ? c('wood', 3) : c('wood', 2)));
  // Elmo: caindo (no ar) ou rolado no chão, a fenda virada para cima, apagada
  const hx = falling ? cx - 24 : cx - 30;
  const hy = falling ? base - 16 : base - 5;
  blob(g, hx, hy, 6, 5.5, (nx, ny) => (ny < -0.4 && nx < 0.3 ? s(6) : nx > 0.35 ? s(3) : s(5)));
  g.span(Math.round(hy) - 1, hx - 3, hx + 2, c('ink', 0));
  g.set(hx + 3, Math.round(hy) - 5, c('moss', 3)).set(hx + 4, Math.round(hy) - 5, c('moss', 2));
  g.outline(c('ink', 1));
  return neck;
}

export function drawSentinel3(p: SentinelPose = {}): PixelCanvas {
  const g = new PixelCanvas(SENTINEL3_FRAME.width, SENTINEL3_FRAME.height);
  const cx = SENTINEL3_FRAME.originX + (p.dx ?? 0);
  const base = FLOOR;

  if (p.pile) {
    const neck = drawPile(g, cx, p.pile);
    if (p.shadow) shadowWisp(g, neck[0], neck[1] - 1, p.shadow.rise, p.shadow.fade);
    return g;
  }

  const lean = p.lean ?? 0;
  const step = p.step ?? 0;
  const sink = p.sink ?? 0;
  // Alturas (de baixo para cima): pernas ~20, saiote 5, peito 17, elmo 12
  const hip = base - 21 + sink;
  const waist = hip - 5;
  const chest = waist - 17;
  const neckY = chest - 1;
  // O tronco se inclina: quanto mais alto, mais desloca
  const at = (y: number) => cx + Math.round(lean * ((hip - y) / 40));

  // ---- perna de trás
  const backX = cx + 2 - step * 2;
  const backKnee: Pt = [backX + (sink > 0 ? 4 : 1), hip + 10 - Math.round(sink / 3)];
  thick(g, [backX, hip], backKnee, 5, (_t, k) => (k >= 3 ? s(1) : s(2)));
  thick(g, backKnee, [backX + 1, base - 2], 5, (_t, k) => (k >= 3 ? s(1) : s(2)));
  g.span(base, backX - 2, backX + 5, s(2)).span(base - 1, backX - 1, backX + 5, s(2));

  // ---- braço e espada (atrás do corpo quando não está golpeando)
  const swd = p.sword ?? SWORD_REST;
  const hand: Pt = [cx + swd.hand[0], base + 1 + swd.hand[1]];
  const tip: Pt = [cx + swd.tip[0], base + 1 + swd.tip[1]];
  const front = hand[0] < cx - 4; // golpeando à frente: fica por cima de tudo
  const shoulderBack: Pt = [at(chest + 3) + 8, chest + 3];
  const elbow: Pt = [Math.round((shoulderBack[0] + hand[0]) / 2) + (front ? 0 : 2), Math.round((shoulderBack[1] + hand[1]) / 2) + 1];
  const drawArm = () => {
    thick(g, shoulderBack, elbow, 3, (_t, k) => (k === 0 ? s(4) : s(3)));
    thick(g, elbow, hand, 3, (_t, k) => (k === 0 ? s(5) : s(3)));
    g.set(elbow[0], elbow[1], s(6));
    sword(g, hand, tip);
    // Manopla
    g.set(hand[0], hand[1], s(4)).set(hand[0] + 1, hand[1], s(3)).set(hand[0], hand[1] + 1, s(3)).set(hand[0] + 1, hand[1] + 1, c('leather', 2));
  };
  if (!front) drawArm();

  // ---- saiote de placas (tassets): lâminas sobrepostas
  for (let y = waist; y <= hip; y++) {
    const r = y - waist;
    const x0 = at(y) - 8 - Math.floor(r / 2);
    const x1 = at(y) + 7 + Math.floor(r / 2);
    for (let x = x0; x <= x1; x++) {
      let col = r % 2 === 0 ? s(5) : s(4);
      if (x > x1 - 4) col = s(3);
      if ((x - x0) % 6 === 5) col = s(2);
      g.set(x, y, col);
    }
  }

  // ---- peitoral: aresta clara no meio, lado de cá iluminado
  for (let y = chest; y < waist; y++) {
    const r = (y - chest) / (waist - chest); // 0 em cima
    const half = Math.round(9 - Math.max(0, r - 0.5) * 5);
    const mid = at(y);
    for (let x = mid - half; x <= mid + half; x++) {
      const u = (x - (mid - half)) / (2 * half);
      let col = u < 0.25 ? s(5) : u > 0.72 ? s(3) : s(4);
      if (u < 0.12 && r > 0.15 && r < 0.6) col = s(6); // reflexo
      if (x === mid - 1 || (x === mid - 2 && r < 0.4)) col = s(6); // aresta
      if (u > 0.9) col = s(2);
      g.set(x, y, col);
    }
  }
  // Cinto de couro com fivela
  const belt = waist - 2;
  for (let x = at(belt) - 8; x <= at(belt) + 8; x++) g.set(x, belt, c('leather', 2)).set(x, belt + 1, c('leather', 1));
  g.set(at(belt) - 2, belt, c('trim', 2)).set(at(belt) - 1, belt, c('trim', 3)).set(at(belt) - 2, belt + 1, c('trim', 1));
  // Rebites e ferrugem escorrendo
  for (const [rx, ry] of [[-6, 3], [5, 3], [-5, 10], [6, 9]] as const) {
    const x = at(chest + ry) + rx;
    g.set(x, chest + ry, s(7));
    for (let k = 1; k <= 3; k++) if (chest + ry + k < belt) g.set(x, chest + ry + k, k === 1 ? c('fungus', 2) : c('fungus', 1));
  }

  // ---- sobreveste rasgada (o pano do guarda), do cinto até os joelhos
  for (let y = belt + 2; y <= hip + 9; y++) {
    const mid = at(y) - 1;
    const r = y - belt - 2;
    for (let x = mid - 3; x <= mid + 3; x++) {
      if (y > hip + 4 && (x * 7 + y * 3) % 5 === 0) continue; // barra rasgada
      if (y > hip + 7 && Math.abs(x - mid) > 1 + (x % 2)) continue;
      g.set(x, y, x === mid - 3 ? c('rag', 2) : r % 4 === 0 ? c('rag', 0) : c('rag', 1));
    }
  }

  // ---- ombreiras com musgo por cima
  const shY = chest + 2;
  blob(g, at(shY) + 9, shY, 5, 4, (_nx, ny) => (ny < -0.5 ? c('moss', 2) : ny > 0.3 ? s(2) : s(3)));
  blob(g, at(shY) - 9, shY, 6, 4, (nx, ny) => (ny < -0.45 ? c('moss', 3) : ny > 0.35 ? s(3) : nx < -0.1 ? s(5) : s(4)));
  g.span(shY + 3, at(shY) - 14, at(shY) - 5, s(2)); // borda da lâmina de baixo
  // Musgo pendurado da ombreira
  for (const [mx, len] of [[-14, 4], [-12, 2], [-6, 3]] as const) {
    for (let k = 0; k < len; k++) g.set(at(shY) + mx, shY + 1 + k, k === len - 1 ? c('moss', 1) : c('moss', 2));
  }

  // ---- gola oca: só escuro, com fiapos de musgo saindo
  const nx0 = at(neckY);
  g.span(neckY, nx0 - 4, nx0 + 3, c('ink', 0));
  g.span(neckY - 1, nx0 - 3, nx0 + 2, c('ink', 0));
  g.set(nx0 + 2, neckY - 2, c('moss', 3)).set(nx0 + 3, neckY - 3, c('moss', 2));

  // ---- elmo (balde arredondado), fenda do visor virada para a esquerda
  const hy = neckY - 2 - (p.helmJolt ?? 0); // base do elmo
  const hx = at(hy) - 1;
  const HH = 12;
  for (let r = 0; r < HH; r++) {
    const y = hy - r;
    const half = r > 8 ? 5 - (r - 8) * (r - 8 > 1 ? 2 : 1) : 5;
    for (let x = hx - half; x <= hx + half + (r < 9 ? 1 : 0); x++) {
      const u = (x - (hx - half)) / (2 * half + 1);
      let col = u < 0.3 ? s(6) : u > 0.72 ? s(3) : s(5);
      if (r === 0) col = s(3);
      if (r === 4 && u > 0.3) col = s(4); // dobra da viseira
      g.set(x, y, col);
    }
  }
  // Fenda dos olhos (escuro) com o brilho do fungo lá dentro, e os respiros
  g.span(hy - 7, hx - 5, hx + 1, c('ink', 0));
  g.span(hy - 6, hx - 5, hx - 2, c('ink', 0));
  if (!p.dark) g.set(hx - 3, hy - 7, c('glow', 4)).set(hx - 2, hy - 7, c('glow', 3)).set(hx - 3, hy - 6, c('glow', 2));
  for (const [ax, ay] of [[-4, -3], [-2, -3], [-4, -2], [-2, -1]] as const) g.set(hx + ax, hy + ay, s(1));
  g.set(hx + 3, hy - 9, s(2)).set(hx + 4, hy - 8, s(2)); // amassado
  g.set(hx - 4, hy - 10, s(7)); // brilho
  // Musgo e um broto no topo
  g.span(hy - HH, hx - 1, hx + 2, c('moss', 3));
  g.set(hx, hy - HH - 1, c('moss', 2)).set(hx + 1, hy - HH - 1, c('moss', 3)).set(hx + 2, hy - HH - 2, c('moss', 4));

  // ---- perna da frente
  const frontX = cx - 8 + step * 2;
  const frontKnee: Pt = [frontX - (sink > 0 ? 3 : 0), hip + 10 - Math.round(sink / 3)];
  thick(g, [frontX + 1, hip], frontKnee, 5, (_t, k) => (k === 0 ? s(5) : k === 4 ? s(3) : s(4)));
  thick(g, frontKnee, [frontX, base - 2], 5, (_t, k) => (k === 0 ? s(5) : k === 4 ? s(3) : s(4)));
  blob(g, frontKnee[0] + 2, frontKnee[1], 3, 2.4, (nx, ny) => (nx < 0 && ny < 0.3 ? s(7) : s(5))); // joelheira
  // Pé de ferro com bico para a frente
  g.span(base, frontX - 4, frontX + 4, s(3)).span(base - 1, frontX - 3, frontX + 4, s(5)).set(frontX - 5, base, s(4));

  // ---- escudo na frente do corpo
  shield(g, at(chest + 10) - 11, chest + 11);

  if (front) drawArm();

  g.outline(c('ink', 1));

  if (p.sparks) {
    for (const [dx, dy] of [[-2, -2], [-5, -1], [-1, -5], [-6, -4], [1, -3], [-3, -7]] as const) {
      const y = Math.min(base, tip[1] + dy);
      g.set(tip[0] + dx, y, dx % 2 ? c('sun', 2) : c('lamp', 4));
    }
  }
  return g;
}

function anim(action: string, label: string, loop: boolean, list: [SentinelPose, number][]): Animation {
  return {
    name: `sentinel_village_${action}`,
    label,
    loop,
    frames: list.map(([p, ms]) => ({ canvas: drawSentinel3(p), ms })),
    frameWidth: SENTINEL3_FRAME.width,
    frameHeight: SENTINEL3_FRAME.height,
    originX: SENTINEL3_FRAME.originX,
    originY: SENTINEL3_FRAME.originY,
  };
}

/** Parada: range de leve, o elmo balança e o brilho lá dentro pisca. 4 quadros, 1,3 s em loop. */
export function sentinel3Idle(): Animation {
  return anim('idle', 'Sentinela Oca parada', true, [
    [{}, 360],
    [{ lean: -1, sword: { hand: [13, -26], tip: [18, -5] } }, 300],
    [{ lean: -2, helmJolt: 1, dark: true }, 160],
    [{ sword: { hand: [13, -27], tip: [16, -6] } }, 480],
  ]);
}

/** Ataque: ergue a espada, avança um passo e golpeia de cima para baixo (acerta no quadro 4). 6 quadros, ~0,8 s. */
export function sentinel3Attack(): Animation {
  return anim('attack', 'Sentinela Oca ataca (golpe de espada)', false, [
    [{ lean: 2, sword: { hand: [10, -40], tip: [20, -56] } }, 160],
    [{ lean: 3, step: 1, sword: { hand: [4, -48], tip: [16, -64] } }, 150],
    [{ dx: -4, lean: -3, step: -1, sword: { hand: [-10, -46], tip: [-24, -58] } }, 70],
    [{ dx: -7, lean: -6, step: -1, sink: 2, sword: { hand: [-15, -30], tip: [-38, -6] }, sparks: true }, 180],
    [{ dx: -6, lean: -5, sink: 2, sword: { hand: [-14, -28], tip: [-35, -3] } }, 140],
    [{ dx: -2, lean: -1, sword: { hand: [8, -27], tip: [14, -6] } }, 120],
  ]);
}
/** Quadro em que o golpe acerta. */
export const SENTINEL3_ATTACK_HIT_FRAME = 3;

/** Dano: tranco com estalo de ferro, o elmo pula e o brilho falha. 3 quadros, ~0,33 s. */
export function sentinel3Hurt(): Animation {
  return anim('hurt', 'Sentinela Oca recebe dano', false, [
    [{ dx: 3, lean: 5, helmJolt: 2, dark: true }, 90],
    [{ dx: 1, lean: 3 }, 120],
    [{}, 120],
  ]);
}

/**
 * Derrota: o brilho apaga, os joelhos dobram, a armadura desmonta no chão e uma
 * sombra sobe de dentro dela e se desfaz no ar. 9 quadros, ~2,3 s; fica no último (só as peças).
 */
export function sentinel3Death(): Animation {
  return anim('death', 'Sentinela Oca derrotada (a sombra sai)', false, [
    [{ dx: 2, lean: 5, helmJolt: 1, dark: true }, 120],
    [{ dx: 2, lean: 2, sink: 4, dark: true, sword: { hand: [15, -18], tip: [22, -1] } }, 150],
    [{ dx: 2, lean: -3, sink: 9, dark: true, sword: { hand: [16, -14], tip: [27, 0] } }, 150],
    [{ pile: 1, shadow: { rise: 0.25, fade: 0 } }, 140],
    [{ pile: 2, shadow: { rise: 0.65, fade: 0 } }, 220],
    [{ pile: 2, shadow: { rise: 1, fade: 0 } }, 360],
    [{ pile: 2, shadow: { rise: 1, fade: 1.5 } }, 220],
    [{ pile: 2, shadow: { rise: 1, fade: 3 } }, 200],
    [{ pile: 2 }, 800],
  ]);
}

export function sentinel3Animations(): Animation[] {
  return [sentinel3Idle(), sentinel3Attack(), sentinel3Hurt(), sentinel3Death()];
}
