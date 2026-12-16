/**
 * Rato Selvagem — estilo v3 (natural, sem carinha).
 *
 * Um rato do mato, magro e arrepiado, olhando para a esquerda: pelo
 * marrom-acinzentado (mais claro no lombo, onde a luz bate), focinho fino,
 * orelha rosada, olho pequeno e escuro, rabo comprido e pelado.
 */
import type { PixelCanvas } from '../pixel';
import type { Animation } from '../v2/anim';
import { FLOOR, enemyAnim, enemyCanvas } from './enemy';
import { c } from './palette';

export interface RatPose {
  dx?: number;
  /** Altura do salto. */
  lift?: number;
  /** Respiração (0 ou 1): o corpo enche um pouco. */
  breath?: number;
  /** Agachado (0 a 2): corpo mais baixo e encolhido, pronto para pular. */
  crouch?: number;
  /** Corpo esticado no salto (px a mais de comprimento). */
  stretch?: number;
  /** Cabeça sobe (-) ou desce (+) — farejar, tranco. */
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
}

/** Cabeça olhando para a esquerda: N focinho, o olho, F pelo claro, f pelo, m queixo. */
const HEAD = ['......FFF..', '...FFFFFFf.', '..FFoFFFFff', 'NFFFFFFFfff', '.ffffffffff', '..mmmffff..'];
const HEAD_BITE = ['......FFF..', '...FFFFFFf.', '..FFoFFFFff', 'NFFFFFFFfff', 'xTxxfffffff', '.mmmmfff...'];
const EAR = ['.ee.', 'eEEe', 'eEe.'];

export function drawRat3(p: RatPose = {}): PixelCanvas {
  const g = enemyCanvas();
  const base = FLOOR - (p.lift ?? 0);
  const crouch = p.crouch ?? 0;
  const rx = 9 + (p.stretch ?? 0) + Math.round(crouch / 2);
  const ry = p.dead ? 4 : 5 - (crouch >= 2 ? 1 : 0) + (p.breath ?? 0) * 0.5;
  const cx = 35 + (p.dx ?? 0);
  const legH = p.dead ? 0 : crouch >= 1 ? 1 : 2;
  const bodyBottom = base - legH;
  const cy = bodyBottom - ry + 0.5;
  const legs = p.legs ?? 0;
  const fur = { F: c('rag', 4), f: c('rag', 3), m: c('rag', 2), o: c('ink', 0), N: c('skin', 3), x: c('ink', 2), T: c('trim', 3) };

  // Rabo (atrás de tudo): sai do traseiro, desce até perto do chão e ondula
  const tx = Math.round(cx + rx - 1);
  const ty = Math.round(cy + 1);
  for (let i = 0; i <= 11; i++) {
    const wave = p.dead ? 0 : Math.round(Math.sin(i * 0.5 + (p.tail ?? 0)) * 1.5);
    const y = Math.min(base, ty + Math.round(i * (p.dead ? 0.25 : 0.45)) - wave);
    g.set(tx + i, y, i < 8 ? c('skin', 2) : c('skin', 1));
    if (i < 4 && y + 1 <= base) g.set(tx + i, y + 1, c('skin', 1));
  }

  // Pata de trás (lado de lá)
  if (!p.dead) {
    const bx = Math.round(cx + 4) + (legs === 1 ? 1 : legs === 2 ? -1 : 0);
    for (let y = bodyBottom - 1; y <= base; y++) g.set(bx, y, c('rag', 1)).set(bx + 1, y, c('rag', 2));
    g.span(base, bx - 1, bx + 1, c('skin', 1));
  }

  // Corpo: elipse com o lombo mais alto atrás; pelo claro em cima, barriga escura
  for (let y = Math.floor(cy - ry - 2); y <= bodyBottom; y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const hump = 1 + 0.18 * nx; // traseiro mais alto
      const ny = (y - cy) / (ry * hump);
      if (nx * nx + ny * ny > 1) continue;
      const v = (ny + 1) / 2; // 0 no alto, 1 embaixo
      let col: string = p.dead ? (v < 0.4 ? c('trim', 1) : v < 0.7 ? c('rag', 3) : c('rag', 2)) : v < 0.3 ? c('rag', 4) : v < 0.68 ? c('rag', 3) : c('rag', 2);
      if (!p.dead && v < 0.62 && (x * 2 + y) % 7 === 0) col = c('rag', 2); // pelo arrepiado
      g.set(x, y, col);
    }
  }

  // Patas para cima (derrotado)
  if (p.dead) {
    const top = Math.round(cy - ry);
    for (const lx of [cx - 5, cx - 2, cx + 3, cx + 6]) g.set(Math.round(lx), top - 1, c('skin', 2)).set(Math.round(lx), top - 2, c('skin', 3));
  }

  // Cabeça e orelha
  const hx = Math.round(cx - rx - 7);
  const hy = Math.round(cy - 3 + (p.bob ?? 0) + (p.dead ? 1 : 0) + (crouch >= 2 ? 1 : 0));
  const head = (p.bite ? HEAD_BITE : HEAD).map((row) => (p.dazed || p.dead ? row.replace('o', 'm') : row));
  g.stamp(EAR, { e: c('rag', 3), E: c('skin', 3) }, hx + 6, hy - 2);
  g.stamp(head, fur, hx, hy);
  if (p.dazed || p.dead) g.set(hx + 3, hy + 2, c('rag', 1)); // olho fechado: risco
  g.set(hx + 1, hy + 2, c('trim', 2)); // bigode

  // Pata da frente (lado de cá)
  if (!p.dead) {
    const fx = Math.round(cx - rx + 3) + (legs === 1 ? -1 : legs === 2 ? 1 : 0);
    for (let y = bodyBottom - 1; y <= base; y++) g.set(fx, y, c('rag', 2)).set(fx + 1, y, c('rag', 3));
    g.span(base, fx - 1, fx + 1, c('skin', 2));
  }

  g.outline(c('ink', 1));
  return g;
}

const frames = (list: [RatPose, number][]) => list.map(([p, ms]) => ({ canvas: drawRat3(p), ms }));

/** Parado: respira, fareja e balança o rabo. 4 quadros, 0,8 s em loop. */
export function rat3Idle(): Animation {
  return enemyAnim('rat', 'idle', 'Rato parado', true, frames([
    [{ tail: 0 }, 200],
    [{ breath: 1, tail: 1 }, 200],
    [{ breath: 1, tail: 2, bob: 1 }, 200],
    [{ tail: 3 }, 200],
  ]));
}

/** Ataque: agacha, salta e morde (acerta no quadro 4), depois volta. 6 quadros, 0,64 s. */
export function rat3Attack(): Animation {
  return enemyAnim('rat', 'attack', 'Rato ataca (mordida)', false, frames([
    [{ crouch: 1, dx: 2, tail: 1 }, 120],
    [{ crouch: 2, dx: 3, tail: 2 }, 110],
    [{ stretch: 3, dx: -8, lift: 3, legs: 1, tail: 3, bob: -1 }, 60],
    [{ stretch: 2, dx: -13, legs: 2, bite: true, tail: 4 }, 150],
    [{ dx: -9, legs: 1, tail: 5 }, 100],
    [{ dx: -3, tail: 0 }, 100],
  ]));
}
/** Quadro em que a mordida acerta. */
export const RAT3_ATTACK_HIT_FRAME = 3;

/** Dano: tranco para trás com o olho fechado. 3 quadros, 0,32 s. */
export function rat3Hurt(): Animation {
  return enemyAnim('rat', 'hurt', 'Rato recebe dano', false, frames([
    [{ dx: 4, bob: -1, crouch: 1, dazed: true, tail: 2 }, 90],
    [{ dx: 2, dazed: true, tail: 1 }, 120],
    [{ tail: 0 }, 110],
  ]));
}

/** Derrota: cambaleia, desaba e fica caído de lado, patas para cima. 4 quadros, ~1,2 s; fica no último. */
export function rat3Death(): Animation {
  return enemyAnim('rat', 'death', 'Rato derrotado', false, frames([
    [{ dx: 3, bob: 1, crouch: 1, dazed: true }, 110],
    [{ dx: 3, bob: 2, crouch: 2, dazed: true }, 130],
    [{ dx: 3, dead: true, lift: 1 }, 140],
    [{ dx: 3, dead: true }, 800],
  ]));
}

export function rat3Animations(): Animation[] {
  return [rat3Idle(), rat3Attack(), rat3Hurt(), rat3Death()];
}
