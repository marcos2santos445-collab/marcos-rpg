/**
 * Rato do Porão — estilo v3, Região 2 (vila enterrada), 15/12/2026.
 *
 * Primo do Rato Selvagem que cresceu no escuro dos porões: maior, mais pesado e
 * corcunda, pelo cinza-chumbo frio (as rampas de pedra), com o lombo eriçado, uma
 * falha de pelo no flanco, orelha rasgada, garras claras e um rabo grosso e torto.
 * O olho é pequeno e escuro, com um pontinho da luz âmbar das lamparinas.
 * Sem carinha. Olha para a esquerda.
 *
 * Desenho próprio (não mexe em rat.ts): o Rato do Bosque continua igual.
 */
import type { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { FLOOR, enemyAnim, enemyCanvas } from './enemy';
import { c } from './palette';

export interface CellarRatPose {
  dx?: number;
  /** Altura do salto. */
  lift?: number;
  /** Respiração (0 ou 1): o corpo enche um pouco. */
  breath?: number;
  /** Agachado (0 a 2): corpo mais baixo e encolhido, pronto para pular. */
  crouch?: number;
  /** Corpo esticado no salto (px a mais de comprimento). */
  stretch?: number;
  /** Cabeça sobe (-) ou desce (+). */
  bob?: number;
  /** Fase do balanço do rabo. */
  tail?: number;
  /** Passada das patas (0, 1, 2). */
  legs?: number;
  /** Boca aberta (mordida). */
  bite?: boolean;
  /** Olho fechado (atordoado/derrotado). */
  dazed?: boolean;
  /** Caído de lado, patas para cima. */
  dead?: boolean;
  /** Pelo do lombo mais arrepiado (ameaça). */
  bristle?: boolean;
}

/** Cabeça olhando para a esquerda: N focinho, g brilho da lamparina, o olho, F pelo claro, f pelo, m queixo, T dente. */
const HEAD = ['.......FFF...', '....FFFFFFFf.', '..FFgoFFFFfff', '.FFFFFFFFFfff', 'NFFFFFFFFffff', '.ffffffffffff', '..mmmmffff...'];
const HEAD_BITE = ['.......FFF...', '....FFFFFFFf.', '..FFgoFFFFfff', '.FFFFFFFFFfff', 'NFFFFFFFFffff', 'xTxTxffffffff', '.mmmmmfff....'];
/** Orelha rasgada (o dente no alto). */
const EAR = ['.e.e.', 'eEeEe', 'eEEEe', '.eEe.'];

export function drawCellarRat3(p: CellarRatPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const base = FLOOR - (p.lift ?? 0);
  const crouch = p.crouch ?? 0;
  const rx = 11 + (p.stretch ?? 0) + Math.round(crouch / 2);
  const ry = p.dead ? 5 : 6.5 - (crouch >= 2 ? 1 : 0) + (p.breath ?? 0) * 0.5;
  const cx = 34 + (p.dx ?? 0);
  const legH = p.dead ? 0 : crouch >= 1 ? 1 : 2;
  const bodyBottom = base - legH;
  const cy = bodyBottom - ry + 0.5;
  const legs = p.legs ?? 0;
  const eyeless = p.dazed || p.dead;
  const fur = {
    F: c('stone', 4),
    f: c('stone', 3),
    m: c('stone', 2),
    o: c('ink', 0),
    g: c('lamp', 3),
    N: c('skin', 2),
    x: c('ink', 2),
    T: c('trim', 3),
  };

  // Rabo grosso e torto (atrás de tudo): desce até o chão e se arrasta
  const tx = Math.round(cx + rx - 1);
  const ty = Math.round(cy + 1);
  for (let i = 0; i <= 12; i++) {
    const wave = p.dead ? 0 : Math.round(Math.sin(i * 0.45 + (p.tail ?? 0)) * 1.5);
    const kink = i > 6 && i < 9 ? -1 : 0; // o rabo tem uma dobra (já quebrou)
    const y = Math.min(base, ty + Math.round(i * (p.dead ? 0.3 : 0.55)) - wave + kink);
    g.set(tx + i, y, i < 9 ? c('skin', 1) : c('skin', 0));
    if (i < 7 && y + 1 <= base) g.set(tx + i, y + 1, c('skin', 0));
  }

  // Pata de trás (lado de lá)
  if (!p.dead) {
    const bx = Math.round(cx + 5) + (legs === 1 ? 1 : legs === 2 ? -1 : 0);
    for (let y = bodyBottom - 2; y <= base; y++) g.set(bx, y, c('stone', 1)).set(bx + 1, y, c('stone', 2));
    g.span(base, bx - 1, bx + 2, c('skin', 1));
  }

  // Corpo: corcunda alta atrás; pelo claro no lombo, barriga escura
  const top = new Map<number, number>();
  for (let y = Math.floor(cy - ry - 3); y <= bodyBottom; y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const hump = 1 + 0.25 * nx; // traseiro bem mais alto (corcunda)
      const ny = (y - cy) / (ry * hump);
      if (nx * nx + ny * ny > 1) continue;
      if (!top.has(x)) top.set(x, y);
      const v = (ny + 1) / 2;
      let col: string = p.dead
        ? v < 0.4 ? c('stone', 6) : v < 0.7 ? c('stone', 4) : c('stone', 3)
        : v < 0.28 ? c('stone', 4) : v < 0.66 ? c('stone', 3) : c('stone', 2);
      if (!p.dead && v < 0.6 && (x * 3 + y) % 7 === 0) col = c('stone', 2); // pelo sujo, em tufos
      if (!p.dead && v < 0.12 && (x + y) % 2 === 0) col = c('stone', 5); // brilho frio no alto do lombo
      g.set(x, y, col);
    }
  }

  // Lombo eriçado: tufos espetados ao longo das costas
  if (!p.dead) {
    const spikes = p.bristle ? 2 : 1;
    for (const [x, y] of top) {
      if (x < cx - rx * 0.4 || x > cx + rx * 0.85 || (x + (p.tail ?? 0)) % 3 !== 0) continue;
      for (let k = 1; k <= spikes; k++) g.set(x + (k === 2 ? 1 : 0), y - k, c('stone', 3));
    }
  }

  // Falha de pelo no flanco (pele aparecendo) e uma cicatriz
  if (!p.dead) {
    const fx = Math.round(cx + 2);
    const fy = Math.round(cy);
    g.set(fx, fy, c('skin', 1)).set(fx + 1, fy, c('skin', 2)).set(fx + 1, fy + 1, c('skin', 1)).set(fx + 2, fy + 1, c('skin', 1));
    g.set(fx - 5, fy - 2, c('stone', 6)).set(fx - 4, fy - 1, c('stone', 6)).set(fx - 3, fy, c('stone', 6));
  }

  // Patas para cima (derrotado)
  if (p.dead) {
    const t0 = Math.round(cy - ry);
    for (const lx of [cx - 6, cx - 2, cx + 4, cx + 7]) g.set(Math.round(lx), t0 - 1, c('skin', 1)).set(Math.round(lx), t0 - 2, c('trim', 1));
  }

  // Cabeça e orelha
  const hx = Math.round(cx - rx - 8);
  const hy = Math.round(cy - 4 + (p.bob ?? 0) + (p.dead ? 1 : 0) + (crouch >= 2 ? 1 : 0));
  const head = (p.bite ? HEAD_BITE : HEAD).map((row) => (eyeless ? row.replace('g', 'F').replace('o', 'm') : row));
  g.stamp(EAR, { e: c('stone', 3), E: c('skin', 2) }, hx + 7, hy - 3);
  g.stamp(head, fur, hx, hy);
  if (eyeless) g.set(hx + 4, hy + 2, c('stone', 1)).set(hx + 5, hy + 2, c('stone', 1)); // olho fechado: risco
  g.set(hx + 1, hy + 3, c('trim', 1)).set(hx + 2, hy + 5, c('trim', 1)); // bigodes

  // Pata da frente (lado de cá), com garras claras
  if (!p.dead) {
    const fx = Math.round(cx - rx + 4) + (legs === 1 ? -1 : legs === 2 ? 1 : 0);
    for (let y = bodyBottom - 2; y <= base; y++) g.set(fx, y, c('stone', 2)).set(fx + 1, y, c('stone', 3));
    g.span(base, fx - 1, fx + 1, c('skin', 2));
    g.set(fx - 2, base, c('trim', 2));
  }

  g.outline(c('ink', 1));
  return g;
}

const frames = (list: [CellarRatPose, number][]) => list.map(([p, ms]) => ({ canvas: drawCellarRat3(p), ms }));
const anim = (action: string, label: string, loop: boolean, list: [CellarRatPose, number][]): Animation => ({
  ...enemyAnim('cellarRat', action, label, loop, frames(list)),
  // Nome no padrão da região: cellarRat_village_<ação>
  name: `cellarRat_village_${action}`,
});

/** Parado: respira pesado, o rabo se arrasta e o lombo arrepia. 4 quadros, 0,8 s em loop. */
export function cellarRat3Idle(): Animation {
  return anim('idle', 'Rato do Porão parado', true, [
    [{ tail: 0 }, 200],
    [{ breath: 1, tail: 1 }, 200],
    [{ breath: 1, tail: 2, bob: 1, bristle: true }, 200],
    [{ tail: 3 }, 200],
  ]);
}

/** Ataque: agacha, salta e morde (acerta no quadro 4), depois volta. 6 quadros, 0,64 s. */
export function cellarRat3Attack(): Animation {
  return anim('attack', 'Rato do Porão ataca (mordida)', false, [
    [{ crouch: 1, dx: 2, tail: 1, bristle: true }, 120],
    [{ crouch: 2, dx: 3, tail: 2, bristle: true }, 110],
    [{ stretch: 2, dx: -5, lift: 3, legs: 1, tail: 3, bob: -1 }, 60],
    [{ stretch: 2, dx: -8, legs: 2, bite: true, tail: 4 }, 150],
    [{ dx: -6, legs: 1, tail: 5 }, 100],
    [{ dx: -2, tail: 0 }, 100],
  ]);
}
/** Quadro em que a mordida acerta. */
export const CELLAR_RAT3_ATTACK_HIT_FRAME = 3;

/** Dano: tranco para trás com o olho fechado. 3 quadros, 0,32 s. */
export function cellarRat3Hurt(): Animation {
  return anim('hurt', 'Rato do Porão recebe dano', false, [
    [{ dx: 4, bob: -1, crouch: 1, dazed: true, tail: 2, bristle: true }, 90],
    [{ dx: 2, dazed: true, tail: 1 }, 120],
    [{ tail: 0 }, 110],
  ]);
}

/** Derrota: cambaleia, desaba e fica caído de lado, patas para cima. 4 quadros, ~1,2 s; fica no último. */
export function cellarRat3Death(): Animation {
  return anim('death', 'Rato do Porão derrotado', false, [
    [{ dx: 3, bob: 1, crouch: 1, dazed: true }, 110],
    [{ dx: 3, bob: 2, crouch: 2, dazed: true }, 130],
    [{ dx: 3, dead: true, lift: 1 }, 140],
    [{ dx: 3, dead: true }, 800],
  ]);
}

export function cellarRat3Animations(): Animation[] {
  return [cellarRat3Idle(), cellarRat3Attack(), cellarRat3Hurt(), cellarRat3Death()];
}
