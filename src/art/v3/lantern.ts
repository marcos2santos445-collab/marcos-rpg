/**
 * Fungo-Lanterna — estilo v3, Região 2 (vila enterrada), 15/12/2026.
 *
 * O fungo que acende as paredes da vila: um chapéu em forma de sino, alto e fino,
 * que brilha azul-esverdeado por dentro (a luz sai por baixo, pelas lamelas), num
 * talo pálido e curvo que nasce de um toco de madeira podre com musgo. Dois
 * fungos menores crescem junto. Um halo frio pontilhado envolve o chapéu.
 * Sem carinha. Olha (e se inclina) para a esquerda.
 *
 * É FIXO (enraizado), como o Cogumelo e a Planta: ataca de longe soltando uma
 * nuvem de esporos que brilham, e o dano acontece quando ela chega no mago.
 * Também tem a animação de CURAR: o chapéu acende, pulsa e solta faíscas de luz.
 */
import { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { ENEMY3_FRAME, FLOOR, enemyAnim, enemyCanvas, type EnemyProjectile } from './enemy';
import { c } from './palette';

export interface LanternPose {
  /** Inclinação do chapéu (negativo = para a frente/esquerda). */
  sway?: number;
  /** Talo encolhido (+) ou esticado (-). */
  squash?: number;
  /** Brilho: -2 (apagado) a 2 (aceso ao máximo). */
  glow?: number;
  /** Nuvem de esporos saindo do chapéu (0, 1, 2 = espalhando). */
  spores?: number;
  /** Faíscas de cura subindo (fase 0, 1, 2…). */
  motes?: number;
  /** Talo dobrando na derrota (px no topo, para a frente). */
  droop?: number;
  /** Caído: o chapéu no chão, apagado. */
  fallen?: boolean;
}

const G = (i: number) => c('glow', Math.max(0, Math.min(5, i)));

/** Talo curvo e fino (Bezier de 3 pontos), pálido, com a borda da direita mais escura. */
function stalk(g: PixelCanvas, p0: [number, number], p1: [number, number], p2: [number, number], w: number): void {
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = Math.round(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]);
    const y = Math.round(u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]);
    for (let k = 0; k < w; k++) g.set(x + k, y, k === w - 1 ? c('glass', 1) : c('glass', 2));
  }
}

/** Chapéu em sino (olhando para a esquerda), brilhando por dentro; `b` desloca o brilho. */
function bell(g: PixelCanvas, cx: number, bottom: number, half: number, height: number, b: number, sway: number): void {
  for (let r = 0; r < height; r++) {
    const t = r / (height - 1); // 0 na boca, 1 no topo
    // Sino: laterais quase retas, topo arredondado e a boca um pouco aberta
    const w = Math.max(1, Math.round(half * (1 - 0.8 * t ** 2.6)) + (r === 0 ? 1 : 0));
    const y = bottom - r;
    const off = Math.round(sway * t);
    for (let x = cx - w; x <= cx + w; x++) {
      const u = (x - (cx - w)) / Math.max(1, 2 * w); // 0 na esquerda
      let i = 3; // miolo aceso
      if (t > 0.65) i = 2; // topo mais fechado
      if (u > 0.78) i -= 1; // lado de lá, na sombra
      if (u < 0.3 && t > 0.2 && t < 0.7) i += 1; // reflexo forte
      if (r === 0) i = 5; // a boca do sino: a luz sai daqui
      if (r === 1 && (x + r) % 2 === 0) i = 4; // lamelas
      if (r > 1 && (x * 3 + r * 5) % 13 === 0) i -= 1; // veios
      g.set(x + off, y, G(i + b));
    }
  }
}

/** Fungo pequeno do pé (sem halo). */
function little(g: PixelCanvas, x: number, base: number, h: number, half: number, b: number): void {
  for (let y = base - h + 2; y <= base; y++) g.set(x, y, c('glass', 2));
  for (let r = 0; r < Math.max(2, half); r++) {
    const w = Math.max(0, half - r);
    g.span(base - h + 1 - r, x - w, x + w, G((r === 0 ? 4 : 3) + b));
  }
}

export function drawLantern3(p: LanternPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const cx = ENEMY3_FRAME.originX;
  const base = FLOOR;
  const b = p.glow ?? 0;
  const sway = p.sway ?? 0;

  // Toco de madeira podre, com musgo (de onde o fungo nasce)
  for (let y = base - 3; y <= base; y++) {
    for (let x = cx - 6; x <= cx + 6; x++) {
      if (y === base - 3 && (x === cx - 6 || x === cx + 6)) continue;
      g.set(x, y, x > cx + 2 ? c('bark', 1) : (x + y) % 4 === 0 ? c('bark', 3) : c('bark', 2));
    }
  }
  g.span(base - 3, cx - 5, cx + 1, c('moss', 2));
  g.set(cx - 3, base - 4, c('moss', 3)).set(cx - 2, base - 4, c('moss', 2)).set(cx + 3, base - 3, c('moss', 1));

  if (p.fallen) {
    // Talo quebrado em pé; o chapéu tombado no chão à frente, quase apagado
    for (let y = base - 7; y <= base - 3; y++) g.set(cx - 1, y, c('glass', 1)).set(cx, y, c('glass', 1));
    for (let r = 0; r < 5; r++) {
      const w = 5 - r;
      g.span(base - r, cx - 16 - w + r, cx - 10 + w - r, r === 0 ? G(1 + b) : G(Math.max(0, 1 + b - (r > 2 ? 1 : 0))));
    }
    little(g, cx + 4, base - 4, 4, 2, b);
    g.outline(c('ink', 1));
    return g;
  }

  // Fungo pequeno de trás
  little(g, cx + 4, base - 4, 6, 3, b - 1);

  // Talo principal: sai do toco, curva e sobe; o chapéu se inclina para a frente
  const h = 19 - (p.squash ?? 0);
  const droop = p.droop ?? 0;
  const top: [number, number] = [cx - 2 + sway - droop, base - 3 - h + Math.round(droop * 0.8)];
  stalk(g, [cx, base - 3], [cx + 3, base - 3 - h * 0.55], top, 2);

  // Chapéu em sino
  const half = 6;
  const capH = 10;
  bell(g, top[0], top[1], half, capH, b, Math.round(sway / 2));

  // Fungo pequeno da frente
  little(g, cx - 5, base - 3, 4, 2, b);

  g.outline(c('ink', 1));

  // Halo frio em volta do chapéu (luz, sem contorno): pontos esparsos, mais densos perto
  // do chapéu e mais abaixo (a luz sai pela boca). Maior e mais denso quanto mais aceso.
  if (b > -2) {
    const hx = top[0];
    const hy = top[1] - capH / 2 + 2;
    const rad = 9 + Math.max(0, b) * 2;
    for (let y = Math.max(2, Math.round(hy - rad)); y <= Math.round(hy + rad); y++) {
      for (let x = hx - rad - 2; x <= hx + rad + 2; x++) {
        if (g.get(x, y)) continue;
        const d = Math.hypot((x - hx) / 1.2, y - hy) / rad;
        if (d > 1) continue;
        const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        const keep = (hash % 100) / 100 < (1 - d) * (0.35 + 0.15 * b) + (y > hy ? 0.05 : 0);
        if (!keep) continue;
        g.set(x, y, d < 0.55 && b >= 0 ? G(2) : G(1));
      }
    }
  }
  // Luz que cai da boca do sino no chão (risquinhos claros)
  if (b >= 0) for (const dx of [-3, 0, 3]) if (!g.get(top[0] + dx, base + 1)) g.set(top[0] + dx, base + 1, G(2 + b));

  // Esporos: nuvem azulada saindo da boca do sino para a frente
  if (p.spores !== undefined) {
    const s = p.spores;
    const sy = top[1] + 2;
    const puffs: [number, number][] = [[-9, 0], [-12, -2], [-11, 3], [-15, 1], [-8, -4], [-17, -2], [-14, 5], [-19, 2]];
    puffs.forEach(([px, py], i) => {
      if (i > 3 + s * 2) return;
      const x = top[0] + px - s * 3;
      const y = sy + py + (i % 2 ? s : -s);
      g.set(x, y, i % 3 === 0 ? G(5) : G(4));
      if (s < 2) g.set(x + 1, y, G(3)).set(x, y + 1, G(2));
    });
  }

  // Faíscas de cura subindo do chapéu
  if (p.motes !== undefined) {
    const m = p.motes;
    const seeds: [number, number][] = [[-6, 0], [5, -2], [-1, -4], [8, 2], [-9, 3]];
    seeds.forEach(([sx, sy], i) => {
      const y = top[1] - capH - 1 + sy - m * 3 - (i % 2) * 2;
      const x = top[0] + sx + ((m + i) % 2);
      if (y < 1) return;
      g.set(x, y, G(5));
      if ((m + i) % 2 === 0) g.set(x, y + 1, G(3));
    });
  }
  return g;
}

const frames = (list: [LanternPose, number][]) => list.map(([p, ms]) => ({ canvas: drawLantern3(p), ms }));
const anim = (action: string, label: string, loop: boolean, list: [LanternPose, number][]): Animation => ({
  ...enemyAnim('lantern', action, label, loop, frames(list)),
  // Nome no padrão da região: lantern_village_<ação>
  name: `lantern_village_${action}`,
});

/** Parado: o chapéu balança devagar e a luz pulsa. 4 quadros, 1,2 s em loop. */
export function lantern3Idle(): Animation {
  return anim('idle', 'Fungo-Lanterna parado', true, [
    [{}, 320],
    [{ sway: -1, glow: 1 }, 280],
    [{ sway: -1 }, 320],
    [{ sway: 1, squash: 1, glow: -1 }, 280],
  ]);
}

/** Ataque: recolhe, se inclina e sopra uma nuvem de esporos (sai no quadro 4). 6 quadros, ~0,7 s. */
export function lantern3Attack(): Animation {
  return anim('attack', 'Fungo-Lanterna ataca (esporos)', false, [
    [{ sway: 2, squash: 2 }, 150],
    [{ sway: 3, squash: 3, glow: 1 }, 110],
    [{ sway: -2, squash: -1, glow: 2 }, 70],
    [{ sway: -4, glow: 1, spores: 0 }, 150],
    [{ sway: -3, spores: 1 }, 120],
    [{ sway: -1, spores: 2 }, 100],
  ]);
}
/** Quadro em que a nuvem de esporos sai (o dano é quando ela chega no mago). */
export const LANTERN3_ATTACK_HIT_FRAME = 3;

/** Nuvem de esporos brilhantes que voa até o mago (2 quadros que se alternam). */
export function lantern3Spores(): EnemyProjectile {
  const SHAPES = [
    ['...o..o.....', '..oaao.o.o..', '.oaWWaaao...', 'oaWWWWWaao.o', '.aaWWWaWaao.', 'o.aaWaaaao..', '..o.aao.o...', '....o.......'],
    ['..o....o....', '.o.oaao..o..', '..oaWWaao...', '.oaWWWWWaa.o', 'oaaWaWWWao..', '..aaaaWao.o.', '.o..oao.....', '......o.....'],
  ];
  const puff = (shift: number) => new PixelCanvas(12, 8).stamp(SHAPES[shift], { o: G(2), a: G(3), W: G(5) }, 0, 0);
  return { frames: [puff(0), puff(1)], fromX: -14, fromY: -24 };
}

/** Curar: o chapéu acende, pulsa e solta faíscas de luz para cima. 5 quadros, ~0,8 s. */
export function lantern3Heal(): Animation {
  return anim('heal', 'Fungo-Lanterna cura', false, [
    [{ squash: 1, glow: 1 }, 140],
    [{ squash: -1, glow: 2, motes: 0 }, 160],
    [{ glow: 2, motes: 1 }, 170],
    [{ sway: -1, glow: 1, motes: 2 }, 170],
    [{ motes: 3 }, 160],
  ]);
}

/** Dano: o chapéu tomba para trás e a luz falha. 3 quadros, 0,32 s. */
export function lantern3Hurt(): Animation {
  return anim('hurt', 'Fungo-Lanterna recebe dano', false, [
    [{ sway: 4, squash: 1, glow: -2 }, 90],
    [{ sway: 2, glow: -1 }, 120],
    [{}, 110],
  ]);
}

/** Derrota: a luz falha, o talo dobra e o chapéu cai no chão, apagado. 5 quadros, ~1,3 s; fica no último. */
export function lantern3Death(): Animation {
  return anim('death', 'Fungo-Lanterna derrotado', false, [
    [{ sway: 3, glow: -2 }, 100],
    [{ sway: 1, glow: 1, droop: 2 }, 110],
    [{ glow: -2, droop: 5, squash: 2 }, 140],
    [{ glow: -2, droop: 8, squash: 5 }, 140],
    [{ fallen: true, glow: -2 }, 800],
  ]);
}

/** As 4 animações de sempre (parado, ataque, dano, derrota). A de curar fica à parte. */
export function lantern3Animations(): Animation[] {
  return [lantern3Idle(), lantern3Attack(), lantern3Hurt(), lantern3Death()];
}
