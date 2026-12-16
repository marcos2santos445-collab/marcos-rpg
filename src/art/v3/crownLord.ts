/**
 * Dono da Coroa, de armadura (fase 1 do chefe da vila) — estilo v3, Região 2, 15/12/2026.
 * AMOSTRA para aprovação: só as animações parado e ataque.
 *
 * O último senhor da vila, que continua de pé no salão. Maior que o mago e que a Sentinela.
 * Refeito no mesmo dia mais GASTO e ABANDONADO, a pedido do usuário (a primeira versão parecia
 * "chefe de luxo"): ferro escuro amassado e enferrujado, sem ouro; um manto desbotado, sujo e
 * esfarrapado, com furos e tiras soltas; a sobreveste de pano puído com o brasão da vila (uma
 * coroa) quase apagado; musgo e raízes tomando a armadura. O único metal amarelado que sobrou é o
 * aro do elmo, de latão escurecido, torto e com os dentes quebrados: o lugar da coroa, vazio.
 * Pela fenda do visor, uma brasa âmbar fraca: é a sombra lá dentro. Segura um espadão velho com
 * as duas mãos; parado, apoia a ponta no chão. Olha para a esquerda.
 *
 * Quadro próprio, maior que o da Sentinela.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import type { EnemyProjectile } from './enemy';
import { c, rimLight } from './palette';

/** Quadro do Dono da Coroa: 120×96, origem (centro dos pés) em (74, 93). */
export const CROWN_LORD3_FRAME = { width: 120, height: 96, originX: 74, originY: 93 } as const;
const FLOOR = CROWN_LORD3_FRAME.originY - 1;

type Pt = [number, number];

export interface CrownLordPose {
  dx?: number;
  /** Inclinação do tronco (negativo = para a frente/esquerda). */
  lean?: number;
  /** Passada (-1, 0, 1). */
  step?: number;
  /** O corpo afunda (dobrando os joelhos), em px. */
  sink?: number;
  /** Mãos (no cabo) e ponta do espadão, relativas à origem. */
  sword?: { hand: Pt; tip: Pt };
  /** O manto balança: -1, 0 ou 1. */
  sway?: number;
  /** A brasa no visor: 0 apagada, 1 normal, 2 forte. */
  ember?: 0 | 1 | 2;
  /** O elmo pula (tranco), em px para cima. */
  helmJolt?: number;
  /** Faíscas no golpe (ferro na pedra). */
  sparks?: boolean;
  /** A armadura desmontada: 1 = caindo aos pedaços, 2 = peças no chão. */
  pile?: 1 | 2;
  /** A sombra sobre as peças (fase 2). */
  shadow?: LordShadowPose;
}

/** A sombra do Dono da Coroa, que sai pela gola da armadura caída. */
export interface LordShadowPose {
  /** Quanto já subiu (0 a 1). */
  rise: number;
  /** Ondulação da fumaça (fase da onda). */
  sway?: number;
  /** Brasa dos olhos: 1 normal, 2 forte. */
  eyes?: 1 | 2;
  /** O aro quebrado: na cabeça (0) ou subindo até ela (0 a 1, enquanto a sombra sai). */
  ring?: number;
  /** Inclinação do alto do corpo, em px (negativo = para a esquerda, na direção do mago). */
  lean?: number;
  /** Braço da frente esticado para a frente (0 a 1): o ataque de longe. */
  reach?: number;
  /** Braço da frente erguido segurando o aro acima da cabeça (0 a 1): o aviso. */
  raise?: number;
  /** O aro aceso: 0 apagado, 1 aceso, 2 forte. */
  ringGlow?: 0 | 1 | 2;
  /** A fumaça se espalha (dano), 0 a 1: furos e os olhos falham. */
  scatter?: number;
  /** Derrota: a sombra se desfaz (0 a 3) e o aro cai nas peças. */
  fade?: number;
}

/** Parado: as mãos no cabo, a ponta apoiada no chão à frente. */
const SWORD_REST = { hand: [-14, -37] as Pt, tip: [-18, -1] as Pt };

/** Ferro enegrecido: s(i) de 0 (sombra) a 7 (brilho). */
const s = (i: number) => c('stone', Math.max(0, Math.min(7, i)));
/** Latão escurecido (só o aro do elmo). */
const brass = (i: number) => (i <= 0 ? c('trim', 0) : i === 1 ? c('trim', 1) : c('lamp', 2));
/** Ferrugem. */
const rust = (i: number) => (i <= 0 ? c('fungus', 0) : i === 1 ? c('fungus', 1) : c('dirt', 4));
/** Pano desbotado e sujo: um vermelho apagado misturado com o pano cru. */
const cloth = (i: number) => [c('rag', 0), c('fungus', 0), c('rag', 1), c('rag', 2), c('rag', 3)][Math.max(0, Math.min(4, i))];
/** Ferrugem e pano não ganham luz de recorte (viravam pontinhos vermelhos vivos). */
const NO_RIM: ReadonlySet<string> = new Set([c('fungus', 0), c('fungus', 1), c('dirt', 4), c('rag', 0), c('rag', 1), c('rag', 2)]);
/** Mancha pseudoaleatória fixa (o mesmo pixel sempre dá o mesmo valor). */
const noise = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;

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

/** Espadão velho: pomo e guarda de ferro, cabo de couro gasto, lâmina com dentes e ferrugem. */
function greatsword(g: PixelCanvas, hand: Pt, tip: Pt): void {
  const dx = tip[0] - hand[0];
  const dy = tip[1] - hand[1];
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  // Cabo (atrás das mãos) e pomo
  const butt: Pt = [Math.round(hand[0] - ux * 6), Math.round(hand[1] - uy * 6)];
  thick(g, butt, hand, 2, (t, k) => (t < 0.4 && k === 1 ? c('leather', 0) : c('leather', 1 + (k === 0 ? 1 : 0))));
  blob(g, butt[0] - ux * 1.5, butt[1] - uy * 1.5, 1.6, 1.6, (nx, ny) => (nx < 0 && ny < 0 ? s(5) : s(2)));
  // Lâmina: começa depois da guarda
  const from: Pt = [Math.round(hand[0] + ux * 4), Math.round(hand[1] + uy * 4)];
  thick(g, from, tip, 3, (t, k) => {
    if (t > 0.95) return k === 1 ? s(5) : s(4); // ponta
    if ((t > 0.3 && t < 0.35 && k === 2) || (t > 0.62 && t < 0.66 && k === 0)) return s(1); // dentes na lâmina
    if ((t > 0.2 && t < 0.27) || (t > 0.5 && t < 0.56 && k > 0) || (t > 0.8 && t < 0.84 && k === 1)) return rust(k === 1 ? 1 : 2); // ferrugem
    if (k === 1 && t < 0.75) return s(3); // sulco do meio
    return k === 0 ? s(6) : k === 1 ? s(5) : s(3);
  });
  // Guarda larga, perpendicular à lâmina
  const gx = hand[0] + ux * 3;
  const gy = hand[1] + uy * 3;
  for (let k = -5; k <= 5; k++) {
    const x = Math.round(gx - uy * k);
    const y = Math.round(gy + ux * k);
    if (k === 5) continue; // uma ponta da guarda quebrada
    if (y <= FLOOR) g.set(x, y, k === 3 ? rust(1) : Math.abs(k) >= 4 ? s(2) : k < 0 ? s(5) : s(3));
  }
}

/**
 * O aro quebrado do elmo (latão escurecido, torto, dois tocos de dente e o do meio arrancado), com o
 * centro em (x, y). Aceso (o aviso do golpe forte): o latão brilha âmbar, com um halo e faíscas.
 */
function brokenRing(g: PixelCanvas, x: number, y: number, glow: 0 | 1 | 2 = 0): void {
  const b = (i: number) => (glow === 0 ? brass(i) : c('lamp', Math.min(5, i + 2 + glow)));
  if (glow > 0) {
    // Halo pontilhado em volta
    for (let a = 0; a < 16; a++) {
      const r = glow === 2 ? 8 : 7;
      const hx = Math.round(x + Math.cos((a / 16) * Math.PI * 2) * r);
      const hy = Math.round(y - 1 + Math.sin((a / 16) * Math.PI * 2) * (r - 2));
      if ((a + glow) % 2 === 0 && hy <= FLOOR && !g.get(hx, hy)) g.set(hx, hy, c('lamp', glow === 2 ? 3 : 2));
    }
  }
  for (let k = -5; k <= 5; k++) {
    const sag = k > 2 ? 1 : 0;
    g.set(x + k, y + sag, k < -2 ? b(2) : glow === 0 && noise(k + 9, 1) < 35 ? rust(1) : b(1));
    g.set(x + k, y - 1 + sag, k < -2 ? b(1) : b(0));
  }
  g.set(x - 4, y - 2, b(1)).set(x - 4, y - 3, b(2));
  g.set(x - 1, y - 2, b(0));
  g.set(x + 4, y - 1, b(0)).set(x + 5, y - 2, b(1));
  g.set(x + 1, y - 2, c('ink', 1));
  if (glow === 2) for (const [dx, dy] of [[-7, -5], [6, -6], [-2, -8], [8, 1], [-9, 0]] as const) if (!g.get(x + dx, y + dy)) g.set(x + dx, y + dy, c('lamp', 5));
}

/**
 * Peças no chão: o manto esfarrapado aberto, o espadão caído atrás, as grevas, o peitoral deitado
 * (a gola escura virada para cima: é por ela que a sombra sai), a ombreira e o elmo rolado, vazio
 * (sem a brasa e sem o aro). 1 = ainda caindo. Devolve a gola.
 */
function drawLordPile(g: PixelCanvas, cx: number, stage: 1 | 2): Pt {
  const base = FLOOR;
  const falling = stage === 1;
  // Manto aberto no chão, com tiras e furos
  for (let y = base - (falling ? 6 : 3); y <= base; y++) {
    for (let x = cx - 8; x <= cx + 26; x++) {
      if (noise(Math.floor(x / 2), y) < 22) continue;
      if (x > cx + 20 && (x * 3 + y) % 4 === 0) continue;
      g.set(x, y, noise(x, y) < 25 ? cloth(2) : (x + y) % 5 === 0 ? cloth(0) : cloth(1));
    }
  }
  // Espadão caído atrás
  greatsword(g, [cx + 14, base - 4], [cx + (falling ? 36 : 40), base]);
  // Grevas (pernas vazias) deitadas
  thick(g, [cx + 6, base - 5], [cx + 22, base - 3], 5, (t, k) => (t > 0.45 && t < 0.6 ? s(5) : k === 0 ? s(4) : k === 4 ? s(1) : noise(Math.round(t * 30), k) < 15 ? rust(1) : s(3)));
  // Peitoral: meio de pé (caindo) ou deitado
  const bx = cx;
  const by = falling ? base - 10 : base - 6;
  if (falling) blob(g, bx, by, 11, 8, (nx, ny) => (nx < -0.3 ? s(5) : ny > 0.55 ? s(1) : nx > 0.5 ? s(2) : s(3)));
  else blob(g, bx, by, 13, 6, (nx, ny) => (ny < -0.35 ? s(5) : nx > 0.45 ? s(2) : ny > 0.6 ? s(1) : noise(Math.round(nx * 12), Math.round(ny * 6)) < 12 ? rust(1) : s(3)));
  // A sobreveste puída por cima, com o brasão quase apagado
  for (let x = bx - 4; x <= bx + 3; x++) for (let y = by - 2; y <= by + 3; y++) if ((x * 3 + y) % 5) g.set(x, y, noise(x, y) < 25 ? cloth(2) : cloth(1));
  g.set(bx - 1, by, c('trim', 0)).set(bx + 1, by, c('rag', 3)).set(bx, by + 1, c('trim', 0));
  g.set(bx + 8, by - 3, c('moss', 3)).set(bx + 9, by - 3, c('moss', 2)).set(bx - 9, by - 1, rust(1)).set(bx - 8, by, rust(0));
  const neck: Pt = [bx - 2, by - (falling ? 8 : 6)];
  g.span(neck[1], neck[0] - 4, neck[0] + 3, c('ink', 0));
  g.span(neck[1] + 1, neck[0] - 3, neck[0] + 2, c('ink', 0));
  // Ombreira caída, com a raiz e o musgo
  blob(g, cx - 15, base - (falling ? 7 : 3), 7, falling ? 4 : 3, (nx, ny) => (ny < -0.4 ? s(5) : nx > 0.3 ? s(2) : s(3)));
  g.set(cx - 18, base - (falling ? 10 : 6), c('bark', 4)).set(cx - 16, base - (falling ? 11 : 7), c('bark', 3)).set(cx - 13, base - (falling ? 10 : 6), c('moss', 3));
  // Elmo: caindo (no ar) ou rolado no chão, a fenda virada para cima, vazio
  const hx = falling ? cx - 26 : cx - 32;
  const hy = falling ? base - 18 : base - 6;
  blob(g, hx, hy, 6.5, 6, (nx, ny) => (ny < -0.4 && nx < 0.3 ? s(5) : nx > 0.35 ? s(2) : noise(Math.round(nx * 9), Math.round(ny * 9)) < 12 ? rust(1) : s(3)));
  g.span(Math.round(hy) - 1, hx - 4, hx + 2, c('ink', 0));
  g.set(hx - 1, Math.round(hy), c('ink', 0)).set(hx - 1, Math.round(hy) + 1, c('ink', 0));
  g.set(hx + 3, Math.round(hy) - 5, c('moss', 3)).set(hx + 4, Math.round(hy) - 5, c('moss', 2));
  rimLight(g, NO_RIM);
  g.outline(c('ink', 1));
  return neck;
}

/**
 * A sombra: fumaça escura que sobe pela gola, com ombros largos, braços compridos pendurados até
 * quase o chão e dedos de fumaça, a cabeça sem rosto com a brasa dos olhos e o aro quebrado torto
 * na cabeça. A borda é âmbar apagado (a brasa), para se recortar do fundo escuro.
 */
function drawLordShadow(g: PixelCanvas, ax: number, ay: number, sp: LordShadowPose): void {
  const fade = sp.fade ?? 0;
  const scatter = sp.scatter ?? 0;
  const H = Math.round(60 * sp.rise);
  // Ao se desfazer, a sombra sobe e se solta das peças (sem passar do topo do quadro)
  const lift = Math.max(0, Math.min(Math.round(fade * 5), ay - H - 8));
  const by = ay - lift; // embaixo da sombra
  const ringOnPile = fade >= 1;
  if (H >= 4) {
    const wave = sp.sway ?? 0;
    const lean = sp.lean ?? 0;
    const top = by - H;
    const xcAt = (t: number) => ax + Math.round(Math.sin(t * 4 + wave) * (1 - t) * 3) - Math.round(t * 4) + Math.round(lean * t);
    const widthAt = (t: number) => {
      if (t < 0.45) return 2 + t * 14;
      if (t < 0.74) return 8.3 + (t - 0.45) * 13;
      if (t < 0.8) return 3.5;
      return 5 * Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.11) ** 2));
    };
    // Furos: no dano a fumaça se espalha; na derrota some de baixo e das bordas para dentro
    const holed = (x: number, y: number, t: number, d: number) =>
      noise(x, y) / 100 < scatter * 0.3 * d + fade * 0.27 + (fade > 0 ? (1 - t) * 0.3 : 0);
    const put = (x: number, y: number, d: number, t: number) => {
      if (y > FLOOR || holed(x, y, t, d)) return;
      if (g.get(x, y) && d > 0.6) return; // não cobre as peças com a borda
      let col: string;
      if (d > 1) col = (x + y) % 2 ? c('lamp', 1) : c('ink', 2);
      else if (d > 0.84) col = (x + y) % 3 ? c('lamp', 1) : c('lamp', 0);
      else if (d > 0.6) col = c('ink', 1);
      else col = c('ink', 0);
      g.set(x, y, col);
    };
    for (let y = top; y <= by; y++) {
      const t = (by - y) / H;
      const w = widthAt(t);
      if (w <= 0.3) continue;
      const xc = xcAt(t) + (scatter > 0 && (y & 3) === 0 ? Math.round(scatter * 2) : 0);
      for (let x = Math.floor(xc - w - 1); x <= Math.ceil(xc + w + 1); x++) {
        const d = Math.abs(x - xc) / w;
        if (d > 1.25) continue;
        if (d > 1 && noise(x, y) < 45) continue;
        put(x, y, d, t);
      }
    }
    // Braços compridos. O de trás fica pendurado; o da frente pende, estica para a frente (ataque) ou ergue o aro (aviso).
    let ringHand: Pt | null = null;
    if (sp.rise >= 0.6) {
      const ts = 0.72;
      const sy = Math.round(by - ts * H);
      const sx = xcAt(ts);
      const len = Math.round(H * 0.5);
      const reach = sp.reach ?? 0;
      const raise = sp.raise ?? 0;
      for (const side of [1, -1] as const) {
        const from: Pt = [sx + side * 11, sy + 1];
        let to: Pt;
        if (side === 1) to = [sx + 13, sy + len];
        else {
          const hang: Pt = [sx - 16, sy + len];
          const fwd: Pt = [sx - 44, sy - 2];
          const up: Pt = [sx - 7, sy - 22];
          to = [
            Math.round(hang[0] + (fwd[0] - hang[0]) * reach + (up[0] - hang[0]) * raise),
            Math.round(hang[1] + (fwd[1] - hang[1]) * reach + (up[1] - hang[1]) * raise),
          ];
        }
        const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 2);
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const x = Math.round(from[0] + (to[0] - from[0]) * t + Math.sin(t * 3 + wave) * 1.2);
          const y = Math.round(from[1] + (to[1] - from[1]) * t);
          const w = t < 0.3 ? 3 : t < 0.85 ? 2 : 1;
          // Braço na horizontal: engrossa na vertical; pendurado: na horizontal
          const flat = Math.abs(to[1] - from[1]) < Math.abs(to[0] - from[0]);
          for (let k = -w; k <= w; k++) put(flat ? x : x + k, flat ? y + k : y, Math.abs(k) / (w + 0.01), 0.6);
        }
        // Dedos: para baixo (pendurado), para a frente (esticado) ou em volta do aro (erguido)
        const fingers: [number, number][] =
          side === -1 && reach > 0.5 ? [[-2, -2], [-3, 0], [-2, 2]] : side === -1 && raise > 0.5 ? [[-2, -2], [0, -3], [2, -2]] : [[-2, 2], [0, 3], [2, 2]];
        for (const [fx, fy] of fingers) {
          put(to[0] + fx, to[1] + fy, 0.7, 0.6);
          put(to[0] + Math.sign(fx) + fx, to[1] + fy + Math.sign(fy), 0.9, 0.6);
        }
        if (side === -1 && raise > 0.5) ringHand = [to[0], to[1] - 4];
      }
    }
    // Fiapos soltos em volta (mais na derrota)
    for (let i = 0; i < 8 + Math.round(fade * 4); i++) {
      const x = ax + ((i * 37) % 23) - 11;
      const y = by - Math.round(H * (0.15 + (i % 6) * 0.13)) - ((i * 11) % 4) - Math.round(fade * (i % 3));
      if (!g.get(x, y) && y <= FLOOR && y > 0) g.set(x, y, i % 2 ? c('lamp', 1) : c('ink', 2));
    }
    if (sp.rise >= 0.85) {
      // Cabeça: os olhos (brasa), que falham no dano e apagam na derrota
      const hc = xcAt(0.9);
      const hy = Math.round(by - 0.9 * H);
      const strong = (sp.eyes ?? 1) === 2;
      if (scatter < 0.6 && fade < 1.5) {
        g.set(hc - 3, hy, c('lamp', strong ? 5 : fade > 0 ? 2 : 4)).set(hc - 1, hy, c('lamp', strong ? 4 : fade > 0 ? 1 : 3));
        if (strong) g.set(hc - 4, hy, c('lamp', 2)).set(hc - 3, hy + 1, c('lamp', 2));
      }
      if (ringHand) brokenRing(g, ringHand[0], ringHand[1], sp.ringGlow ?? 0);
      else if (!ringOnPile) brokenRing(g, hc, Math.round(hy - 4 + (sp.ring ?? 0) * 12), sp.ringGlow ?? 0);
    }
  }
  // Na derrota, o aro cai nas peças, apagado
  if (ringOnPile) brokenRing(g, ax - 6, Math.min(FLOOR, ay + 3));
}

export function drawCrownLord3(p: CrownLordPose = {}): PixelCanvas {
  const g = new PixelCanvas(CROWN_LORD3_FRAME.width, CROWN_LORD3_FRAME.height);
  const cx = CROWN_LORD3_FRAME.originX + (p.dx ?? 0);
  const base = FLOOR;

  if (p.pile) {
    const neck = drawLordPile(g, cx, p.pile);
    if (p.shadow) drawLordShadow(g, neck[0], neck[1] - 1, p.shadow);
    return g;
  }
  const lean = p.lean ?? 0;
  const step = p.step ?? 0;
  const sink = p.sink ?? 0;
  const sway = p.sway ?? 0;
  const ember = p.ember ?? 1;
  // Alturas (de baixo para cima): pernas ~27, saiote 6, peito 23, elmo 15 e o aro
  const hip = base - 27 + sink;
  const waist = hip - 6;
  const chest = waist - 23;
  const neckY = chest - 1;
  // O tronco se inclina: quanto mais alto, mais desloca
  const at = (y: number) => cx + Math.round(lean * ((hip - y) / 44));

  // ---- manto (atrás de tudo): desbotado e sujo, com furos e a barra em tiras de comprimentos diferentes
  const capeTop = chest + 1;
  for (let y = capeTop; y <= base; y++) {
    const r = (y - capeTop) / (base - capeTop);
    const x0 = at(y) - 5;
    const x1 = at(y) + 11 + Math.round(r * 7) + Math.round(sway * r * 3);
    for (let x = x0; x <= x1; x++) {
      // Tiras: cada faixa de 3 px termina numa altura diferente (nenhuma chega ao chão)
      const strip = Math.floor((x - x0 + 30) / 3);
      const ends = base - 3 - ((strip * 7) % 11);
      if (y > ends) continue;
      // Furos no pano
      if (r > 0.3 && noise(Math.floor(x / 2), Math.floor(y / 2)) < 6) continue;
      let col = cloth(1);
      const fold = (x - x0 + Math.round(r * 4)) % 5;
      if (fold === 0) col = cloth(0);
      else if (fold === 2 && r > 0.25) col = cloth(3);
      if (noise(x, y) < 18) col = cloth(2); // manchas de sujeira e mofo
      if (r < 0.12) col = cloth(0); // sombra nos ombros
      if (x >= x1) col = cloth(2); // a borda, mais gasta
      g.set(x, y, col);
    }
  }

  // ---- perna de trás
  const backX = cx + 2 - step * 2;
  const backKnee: Pt = [backX + (sink > 0 ? 4 : 1), hip + 13 - Math.round(sink / 3)];
  thick(g, [backX, hip], backKnee, 6, (_t, k) => (k >= 4 ? s(0) : s(1)));
  thick(g, backKnee, [backX + 1, base - 2], 6, (_t, k) => (k >= 4 ? s(0) : s(1)));
  g.span(base, backX - 2, backX + 6, s(1)).span(base - 1, backX - 1, backX + 6, s(1));

  // ---- saiote de placas (tassets): uma lâmina caiu, as outras com ferrugem
  for (let y = waist; y <= hip + 2; y++) {
    const r = y - waist;
    const x0 = at(y) - 10 - Math.floor(r / 2);
    const x1 = at(y) + 9 + Math.floor(r / 2);
    for (let x = x0; x <= x1; x++) {
      let col = r % 3 === 2 ? s(2) : s(3);
      if (x > x1 - 5) col = s(1);
      if ((x - x0) % 7 === 6) col = s(1);
      if (r >= 4 && x - x0 > 3 && x - x0 < 9) continue; // a lâmina que caiu
      if (y === hip + 2 && noise(x, y) < 40) col = rust(1);
      g.set(x, y, col);
    }
  }

  // ---- peitoral: ferro escuro, amassado, com a aresta no meio
  for (let y = chest; y < waist; y++) {
    const r = (y - chest) / (waist - chest); // 0 em cima
    const half = Math.round(11 - Math.max(0, r - 0.45) * 6);
    const mid = at(y);
    for (let x = mid - half; x <= mid + half; x++) {
      const u = (x - (mid - half)) / (2 * half);
      let col = u < 0.22 ? s(5) : u > 0.7 ? s(2) : s(3);
      if (u < 0.1 && r > 0.15 && r < 0.6) col = s(6); // reflexo
      if (x === mid - 2) col = s(5); // aresta
      if (u > 0.9) col = s(1);
      g.set(x, y, col);
    }
  }
  // Gola de ferro, amassado no peito e ferrugem escorrendo dos rebites
  for (let x = at(chest) - 7; x <= at(chest) + 6; x++) g.set(x, chest, x < at(chest) - 2 ? s(4) : s(2));
  g.set(at(chest + 6) - 6, chest + 6, s(1)).set(at(chest + 7) - 5, chest + 7, s(1)).set(at(chest + 6) - 5, chest + 5, s(6));
  for (const [rx, ry] of [[-8, 3], [6, 3], [-7, 13], [7, 12]] as const) {
    const x = at(chest + ry) + rx;
    g.set(x, chest + ry, s(5));
    for (let k = 1; k <= 3; k++) g.set(x, chest + ry + k, k === 1 ? rust(1) : rust(0));
  }
  // Musgo na gola
  g.set(at(chest) + 3, chest, c('moss', 2)).set(at(chest) + 4, chest, c('moss', 3)).set(at(chest) + 4, chest + 1, c('moss', 1));

  // ---- sobreveste: pano puído do cinto até os joelhos, rasgada de um lado, com o brasão quase apagado
  const belt = waist - 2;
  for (let y = belt - 9; y <= hip + 11; y++) {
    const mid = at(y) - 2;
    const w = y < belt ? 4 : 5;
    for (let x = mid - w; x <= mid + w; x++) {
      if (y > hip + 5 && (x * 7 + y * 3) % 4 === 0) continue; // barra puída
      if (y > hip + 2 && x > mid + 1 && y - hip > (mid + w - x) * 2) continue; // rasgo na diagonal
      let col = (x - mid + 9) % 4 === 0 ? cloth(0) : cloth(1);
      if (x === mid - w) col = cloth(2);
      if (noise(x, y) < 15) col = cloth(2);
      g.set(x, y, col);
    }
  }
  // Brasão: uma coroa bordada, desbotada e com pontos faltando
  const ex = at(belt + 4) - 2;
  const ey = belt + 4;
  const EMBLEM = ['g...g', 'gg.gg', 'g.ggg', 'ggg.g'];
  EMBLEM.forEach((row, ry) => [...row].forEach((ch, rx) => {
    if (ch !== '.') g.set(ex - 2 + rx, ey + ry, rx < 2 ? c('trim', 0) : c('rag', 3));
  }));
  // Cinto de couro gasto com fivela de ferro, e a ponta solta pendurada
  for (let x = at(belt) - 10; x <= at(belt) + 9; x++) g.set(x, belt, c('leather', 1)).set(x, belt + 1, c('leather', 0));
  g.set(at(belt) - 3, belt, s(4)).set(at(belt) - 2, belt, s(3)).set(at(belt) - 3, belt + 1, s(2));
  for (let k = 2; k <= 6; k++) g.set(at(belt) - 4 + (k > 4 ? 1 : 0), belt + k, c('leather', 1));

  // ---- ombreira de trás
  const shY = chest + 2;
  blob(g, at(shY) + 10, shY, 6, 4.5, (_nx, ny) => (ny > 0.45 ? rust(0) : ny < -0.4 ? s(3) : s(1)));

  // ---- braço de trás: cruza à frente do peito até o cabo
  const swd = p.sword ?? SWORD_REST;
  const hand: Pt = [cx + swd.hand[0], base + 1 + swd.hand[1]];
  const tip: Pt = [cx + swd.tip[0], base + 1 + swd.tip[1]];
  const hand2: Pt = [hand[0] + 1, hand[1] + 3]; // a outra mão, logo abaixo no cabo
  const shoulderB: Pt = [at(shY) + 8, shY + 2];
  const elbowB: Pt = [Math.round((shoulderB[0] + hand2[0]) / 2) + 2, Math.round((shoulderB[1] + hand2[1]) / 2) + 3];
  thick(g, shoulderB, elbowB, 4, (_t, k) => (k === 0 ? s(2) : s(1)));
  thick(g, elbowB, hand2, 4, (_t, k) => (k === 0 ? s(3) : s(1)));

  // ---- gola: só escuro (não há pescoço)
  const nx0 = at(neckY);
  g.span(neckY, nx0 - 4, nx0 + 3, c('ink', 0));

  // ---- elmo fechado, um pouco cônico; fenda em T com a brasa; aro de ouro com os dentes quebrados
  const hy = neckY - 1 - (p.helmJolt ?? 0); // base do elmo
  const hx = at(hy) - 1;
  const HH = 13;
  for (let r = 0; r < HH; r++) {
    const y = hy - r;
    const half = r < 2 ? 7 : 6;
    for (let x = hx - half; x <= hx + half; x++) {
      const u = (x - (hx - half)) / (2 * half);
      let col = u < 0.28 ? s(5) : u > 0.7 ? s(2) : s(3);
      if (u < 0.12 && r > 2 && r < 8) col = s(6);
      if (r === 0) col = s(1);
      if (r === 1) col = s(2); // borda de baixo do elmo
      if (noise(x, y) < 9) col = rust(1); // ferrugem
      if (r === 5 && x > hx + 1 && x < hx + 5) col = s(1); // amassado
      g.set(x, y, col);
    }
  }
  // Fenda em T: horizontal na altura dos olhos, vertical até a boca
  g.span(hy - 8, hx - 6, hx + 2, c('ink', 0));
  for (let y = hy - 8; y <= hy - 3; y++) g.set(hx - 3, y, c('ink', 0)).set(hx - 2, y, c('ink', 0));
  // Respiros
  for (const [ax, ay] of [[-6, -5], [-6, -3], [-5, -4]] as const) g.set(hx + ax, hy + ay, s(1));
  // A brasa lá dentro
  if (ember > 0) {
    g.set(hx - 4, hy - 8, c('lamp', ember === 2 ? 4 : 3)).set(hx - 3, hy - 8, c('lamp', ember === 2 ? 3 : 2));
    if (ember === 2) g.set(hx - 5, hy - 8, c('lamp', 2)).set(hx - 4, hy - 7, c('lamp', 2));
  }
  // Aro de latão escurecido em volta do alto do elmo, torto: dois tocos de dente e o do meio arrancado (o lugar da coroa)
  for (let x = hx - 6; x <= hx + 6; x++) g.set(x, hy - 11 + (x > hx + 2 ? 1 : 0), x < hx - 3 ? brass(1) : brass(0));
  brokenRing(g, hx, hy - 11);
  // Musgo no alto do elmo
  g.span(hy - 12, hx + 2, hx + 3, c('moss', 3));
  g.set(hx + 3, hy - 13, c('moss', 2));

  // ---- perna da frente
  const frontX = cx - 9 + step * 2;
  const frontKnee: Pt = [frontX - (sink > 0 ? 3 : 0), hip + 13 - Math.round(sink / 3)];
  thick(g, [frontX + 1, hip + 2], frontKnee, 6, (_t, k) => (k === 0 ? s(4) : k >= 4 ? s(1) : s(2)));
  thick(g, frontKnee, [frontX, base - 2], 6, (_t, k) => (k === 0 ? s(4) : k >= 4 ? s(1) : s(2)));
  blob(g, frontKnee[0] + 2, frontKnee[1], 3.4, 2.6, (nx, ny) => (nx < 0 && ny < 0.3 ? s(5) : nx > 0.4 ? rust(1) : s(3))); // joelheira
  g.span(base, frontX - 5, frontX + 5, s(1)).span(base - 1, frontX - 4, frontX + 5, s(3)).set(frontX - 6, base, s(2));

  // ---- ombreira da frente, em lâminas amassadas e enferrujadas, com a raiz enrolada nela
  blob(g, at(shY) - 10, shY, 8, 5, (nx, ny) => (ny > 0.5 ? s(1) : ny < -0.45 ? s(5) : noise(Math.round(nx * 9), Math.round(ny * 9)) < 20 ? rust(1) : nx < -0.2 ? s(4) : s(2)));
  g.span(shY + 4, at(shY) - 17, at(shY) - 4, s(1));
  g.span(shY + 5, at(shY) - 16, at(shY) - 9, rust(0)); // a lâmina de baixo, meio solta
  g.set(at(shY) - 17, shY + 6, rust(0));
  const root: Pt[] = [[-17, 2], [-15, -2], [-12, -4], [-8, -4], [-5, -2], [-4, 1], [-6, 3]];
  root.forEach(([rx, ry], i) => {
    const x = at(shY) + rx;
    const y = shY + ry;
    g.set(x, y, i % 2 ? c('bark', 3) : c('bark', 4)).set(x, y + 1, c('bark', 2));
  });
  g.set(at(shY) - 14, shY - 4, c('moss', 3)).set(at(shY) - 13, shY - 5, c('moss', 4)).set(at(shY) - 16, shY + 4, c('moss', 2));
  // Musgo pendurado da ombreira
  for (const [mx, len] of [[-15, 4], [-11, 2], [-7, 3]] as const) {
    for (let k = 0; k < len; k++) g.set(at(shY) + mx, shY + 6 + k, k === len - 1 ? c('moss', 1) : c('moss', 2));
  }

  // ---- espadão e braço da frente (por cima de tudo)
  greatsword(g, hand, tip);
  const shoulderF: Pt = [at(shY) - 9, shY + 3];
  const elbowF: Pt = [Math.round((shoulderF[0] + hand[0]) / 2) - 2, Math.round((shoulderF[1] + hand[1]) / 2) + 2];
  thick(g, shoulderF, elbowF, 4, (_t, k) => (k === 0 ? s(5) : k === 3 ? s(2) : s(3)));
  thick(g, elbowF, hand, 4, (_t, k) => (k === 0 ? s(5) : k === 3 ? s(2) : s(3)));
  g.set(elbowF[0], elbowF[1], s(5)).set(elbowF[0] + 1, elbowF[1], rust(1)); // cotoveleira
  // Manoplas sobre o cabo
  for (const [mx, my] of [hand, hand2]) {
    g.set(mx - 1, my, s(4)).set(mx, my, s(4)).set(mx + 1, my, s(3)).set(mx - 1, my + 1, s(3)).set(mx, my + 1, s(2)).set(mx + 1, my + 1, s(2));
    g.set(mx - 2, my, s(2));
  }

  rimLight(g, NO_RIM);
  g.outline(c('ink', 1));

  if (p.sparks) {
    for (const [dx, dy] of [[-2, -2], [-5, -1], [-1, -5], [-7, -4], [2, -3], [-4, -8], [-9, -2]] as const) {
      const y = Math.min(base, tip[1] + dy);
      g.set(tip[0] + dx, y, dx % 2 ? c('sun', 2) : c('lamp', 4));
    }
  }
  return g;
}

function anim(action: string, label: string, loop: boolean, list: [CrownLordPose, number][]): Animation {
  return {
    name: `crownlord_village_${action}`,
    label,
    loop,
    frames: list.map(([p, ms]) => ({ canvas: drawCrownLord3(p), ms })),
    frameWidth: CROWN_LORD3_FRAME.width,
    frameHeight: CROWN_LORD3_FRAME.height,
    originX: CROWN_LORD3_FRAME.originX,
    originY: CROWN_LORD3_FRAME.originY,
  };
}

/** Parado: apoiado no espadão, respira devagar, o manto balança e a brasa no visor pulsa. 4 quadros, ~1,8 s em loop. */
export function crownLord3Idle(): Animation {
  return anim('idle', 'Dono da Coroa parado (apoiado no espadão)', true, [
    [{}, 520],
    [{ sink: 1, sway: 1, ember: 2 }, 420],
    [{ sink: 1, sway: 1, sword: { hand: [-14, -36], tip: [-18, -1] } }, 380],
    [{ sway: -1, ember: 1 }, 480],
  ]);
}

/** Ataque: arranca o espadão do chão, ergue com as duas mãos e desce num golpe (acerta no quadro 4). 6 quadros, ~1 s. */
export function crownLord3Attack(): Animation {
  return anim('attack', 'Dono da Coroa ataca (golpe de espadão)', false, [
    [{ lean: 2, sway: 1, sword: { hand: [-7, -53], tip: [-13, -12] } }, 160],
    [{ lean: 4, sway: 1, ember: 2, sword: { hand: [2, -66], tip: [16, -88] } }, 200],
    [{ dx: -5, lean: -2, step: -1, sway: -1, ember: 2, sword: { hand: [-15, -63], tip: [-38, -82] } }, 80],
    [{ dx: -10, lean: -7, step: -1, sink: 3, sway: -1, ember: 2, sword: { hand: [-23, -40], tip: [-54, -4] }, sparks: true }, 200],
    [{ dx: -9, lean: -6, sink: 3, sword: { hand: [-22, -38], tip: [-51, -2] } }, 160],
    [{ dx: -3, lean: -1, sword: { hand: [-15, -47], tip: [-20, -2] } }, 140],
  ]);
}
/** Quadro em que o golpe acerta. */
export const CROWN_LORD3_ATTACK_HIT_FRAME = 3;

/** Dano (de armadura): tranco de ferro, o elmo pula e a brasa falha. 3 quadros, ~0,36 s. */
export function crownLord3Hurt(): Animation {
  return anim('hurt', 'Dono da Coroa recebe dano', false, [
    [{ dx: 3, lean: 5, helmJolt: 2, ember: 0, sway: 1, sword: { hand: [-12, -36], tip: [-14, -1] } }, 100],
    [{ dx: 1, lean: 3, sway: 1 }, 130],
    [{}, 130],
  ]);
}

/**
 * Troca de fase: a brasa acende forte, os joelhos dobram, a armadura desmonta no chão e a sombra
 * sobe pela gola, com o aro quebrado subindo junto até a cabeça dela. Termina na sombra parada.
 * 9 quadros, ~2,6 s.
 */
export function crownLord3Fall(): Animation {
  return anim('fall', 'Dono da Coroa: a armadura cai e a sombra sai', false, [
    [{ dx: 3, lean: 5, helmJolt: 2, ember: 2, sway: 1 }, 160],
    [{ dx: 2, lean: 2, sink: 5, ember: 2, sway: 1, sword: { hand: [-10, -30], tip: [-6, -1] } }, 180],
    [{ dx: 2, lean: -3, sink: 11, ember: 1, sway: -1, sword: { hand: [-6, -24], tip: [4, 0] } }, 180],
    [{ pile: 1, shadow: { rise: 0.2 } }, 160],
    [{ pile: 2, shadow: { rise: 0.45, sway: 0.5 } }, 220],
    [{ pile: 2, shadow: { rise: 0.7, sway: 1 } }, 260],
    [{ pile: 2, shadow: { rise: 0.9, sway: 1.5, ring: 0.6 } }, 300],
    [{ pile: 2, shadow: { rise: 1, sway: 2, ring: 0.2, eyes: 2 } }, 420],
    [{ pile: 2, shadow: { rise: 1, eyes: 1 } }, 700],
  ]);
}

/** Sombra parada (fase 2), sobre as peças: a fumaça ondula, os braços balançam e a brasa dos olhos pulsa. 4 quadros, ~1,6 s em loop. */
export function crownShadow3Idle(): Animation {
  return anim('shadow_idle', 'Sombra do Dono da Coroa parada (sobre a armadura)', true, [
    [{ pile: 2, shadow: { rise: 1, sway: 0 } }, 420],
    [{ pile: 2, shadow: { rise: 0.98, sway: 1, eyes: 2 } }, 380],
    [{ pile: 2, shadow: { rise: 0.97, sway: 2 } }, 380],
    [{ pile: 2, shadow: { rise: 0.99, sway: 3 } }, 420],
  ]);
}

/** De armadura: parado, ataque, dano e a troca de fase (a "derrota" da armadura, que termina na sombra). */
export function crownLord3Animations(): Animation[] {
  return [crownLord3Idle(), crownLord3Attack(), crownLord3Hurt(), crownLord3Fall()];
}

const SH = (p: Partial<LordShadowPose>): CrownLordPose => ({ pile: 2, shadow: { ...p, rise: p.rise ?? 1 } });

/** Ataque de longe: recua, junta a fumaça e estica o braço da frente, soltando o sopro de sombra (sai no quadro 4). 6 quadros, ~0,9 s. */
export function crownShadow3Attack(): Animation {
  return anim('shadow_attack', 'Sombra ataca de longe (sopro de sombra)', false, [
    [SH({ lean: 4, sway: 0.5 }), 150],
    [SH({ lean: 6, sway: 1, eyes: 2 }), 170],
    [SH({ lean: -4, reach: 0.55, eyes: 2 }), 80],
    [SH({ lean: -8, reach: 1, eyes: 2 }), 200],
    [SH({ lean: -5, reach: 0.6, sway: 1 }), 150],
    [SH({ lean: -1, reach: 0.15, sway: 0.5 }), 140],
  ]);
}
/** Quadro em que o sopro de sombra sai. */
export const CROWN_SHADOW3_ATTACK_HIT_FRAME = 3;

/** Aviso: tira o aro quebrado da cabeça e ergue acima dela; o aro acende. 4 quadros, ~0,8 s (depois fica em "pronta"). */
export function crownShadow3Charge(): Animation {
  return anim('shadow_charge', 'Sombra ergue o aro quebrado (aviso do golpe forte)', false, [
    [SH({ raise: 0.3, lean: 2 }), 160],
    [SH({ raise: 0.7, lean: 3, sway: 1 }), 180],
    [SH({ raise: 1, lean: 3, sway: 1.5, ringGlow: 1, eyes: 2 }), 200],
    [SH({ raise: 1, lean: 4, sway: 2, ringGlow: 2, eyes: 2 }), 260],
  ]);
}

/** Pronta para o golpe: segura o aro aceso no alto, que pulsa (em loop até o golpe forte). 2 quadros, ~0,6 s. */
export function crownShadow3Charged(): Animation {
  return anim('shadow_charged', 'Sombra segura o aro aceso (pronta para o golpe forte)', true, [
    [SH({ raise: 1, lean: 4, sway: 2, ringGlow: 2, eyes: 2 }), 300],
    [SH({ raise: 1, lean: 3, sway: 2.6, ringGlow: 1, eyes: 2 }), 300],
  ]);
}

/** Golpe forte: desce o aro aceso e solta uma onda de sombra grande (sai no quadro 3); o aro volta para a cabeça. 6 quadros, ~1 s. */
export function crownShadow3Heavy(): Animation {
  return anim('shadow_heavy', 'Sombra: golpe forte (onda de sombra)', false, [
    [SH({ raise: 1, lean: 6, sway: 2, ringGlow: 2, eyes: 2 }), 180],
    [SH({ raise: 0.6, reach: 0.3, lean: -2, ringGlow: 2, eyes: 2 }), 90],
    [SH({ reach: 1, lean: -10, ringGlow: 2, eyes: 2 }), 260],
    [SH({ reach: 0.8, lean: -8, ringGlow: 1 }), 200],
    [SH({ reach: 0.35, lean: -3, sway: 1 }), 160],
    [SH({ sway: 0.5 }), 140],
  ]);
}
/** Quadro em que a onda de sombra sai. */
export const CROWN_SHADOW3_HEAVY_HIT_FRAME = 2;

/** Dano: a fumaça se espalha, recua e os olhos falham. 3 quadros, ~0,35 s. */
export function crownShadow3Hurt(): Animation {
  return anim('shadow_hurt', 'Sombra recebe dano', false, [
    [SH({ scatter: 1, lean: 5, sway: 1 }), 100],
    [SH({ scatter: 0.5, lean: 2, sway: 0.5 }), 130],
    [SH({ scatter: 0.15 }), 120],
  ]);
}

/**
 * Derrota: a fumaça se espalha, o aro cai nas peças, e a sombra sobe e se desfaz no ar até sumir.
 * 8 quadros, ~2,4 s; fica no último (as peças, com o aro apagado em cima).
 */
export function crownShadow3Death(): Animation {
  return anim('shadow_death', 'Sombra derrotada (se desfaz; o aro cai nas peças)', false, [
    [SH({ scatter: 1, lean: 5, sway: 1 }), 140],
    [SH({ scatter: 0.6, lean: 3, fade: 0.5, sway: 1.5 }), 200],
    [SH({ fade: 1, sway: 2 }), 220],
    [SH({ rise: 0.97, fade: 1.6, sway: 2.5 }), 240],
    [SH({ rise: 0.94, fade: 2.2, sway: 3 }), 240],
    [SH({ rise: 0.9, fade: 2.7, sway: 3.5 }), 220],
    [SH({ rise: 0.85, fade: 3.2, sway: 4 }), 200],
    [SH({ rise: 0, fade: 3 }), 900],
  ]);
}

/** Desenha um sopro de sombra (fumaça escura com borda âmbar e um rastro para trás). */
function shadowPuff(w: number, h: number, shift: number, core: boolean): PixelCanvas {
  const g = new PixelCanvas(w, h);
  const cx = Math.round(w * 0.35);
  const cy = Math.floor(h / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Cabeça redonda à esquerda e o rastro afinando para a direita
      const t = Math.max(0, (x - cx) / (w - cx));
      const ry = (h / 2) * (x < cx ? Math.sqrt(Math.max(0, 1 - ((cx - x) / (cx + 0.5)) ** 2)) : 1 - t * 0.85);
      const dy = Math.abs(y - cy + Math.round(Math.sin(x * 0.7 + shift) * t * 1.5));
      if (dy > ry) continue;
      if (x > cx && noise(x + shift * 7, y) < t * 60) continue; // rastro desfiado
      const d = dy / Math.max(0.5, ry);
      let col = d > 0.75 || x < 2 ? c('lamp', 1) : d > 0.45 ? c('ink', 1) : c('ink', 0);
      // A brasa do aro no meio da onda: um losango âmbar, mais claro no centro
      const k = Math.abs(x - cx + 1) + Math.abs(y - cy) * 1.6;
      if (core && k < 4.5) col = k < 1.6 ? c('lamp', 4) : k < 3 ? c('lamp', 3) : (x + y + shift) % 2 ? c('lamp', 2) : col;
      g.set(x, y, col);
    }
  }
  return g;
}

/** O sopro de sombra do ataque comum: sai da mão esticada e voa até o mago. */
export function crownShadow3Bolt(): EnemyProjectile {
  return { frames: [shadowPuff(17, 10, 0, false), shadowPuff(17, 10, 2, false)], fromX: -52, fromY: -58 };
}

/** A onda de sombra do golpe forte: maior, com a brasa do aro no meio. */
export function crownShadow3Wave(): EnemyProjectile {
  return { frames: [shadowPuff(26, 16, 0, true), shadowPuff(26, 16, 2, true), shadowPuff(26, 16, 4, true)], fromX: -56, fromY: -58 };
}

/** A sombra (fase 2): parada, ataque de longe, dano e derrota (o aviso e o golpe forte são à parte). */
export function crownShadow3Animations(): Animation[] {
  return [crownShadow3Idle(), crownShadow3Attack(), crownShadow3Hurt(), crownShadow3Death()];
}
