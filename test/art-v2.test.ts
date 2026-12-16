import { describe, expect, it } from 'vitest';
import { type Animation, sheetInfo, toSheet } from '../src/art/v2/anim';
import { mushroomIdle, ratIdle, slimeAttack, slimeIdle } from '../src/art/v2/enemies';
import { FOREST_SIZE, beginnerForest } from '../src/art/v2/forest';
import {
  MAGE_ATTACK_HIT_FRAME,
  MAGE_CAST_RELEASE_FRAME,
  drawMageLayer,
  mageAnimations,
  mageAttack,
  mageCastCharge,
  mageCastRelease,
  mageDeath,
  mageDefend,
  mageHurt,
  mageIdle,
  mageWalk,
} from '../src/art/v2/mage';
import { PALETTE_COLORS } from '../src/art/v2/palette';
import type { PixelCanvas } from '../src/art/pixel';

const ANIMS: Animation[] = [...mageAnimations(), slimeIdle(), slimeAttack(), ratIdle(), mushroomIdle()];

function offPalette(pc: PixelCanvas): string[] {
  return [...new Set(pc.filled().map((p) => p.c))].filter((c) => !PALETTE_COLORS.has(c));
}

function lowestRow(pc: PixelCanvas): number {
  return Math.max(...pc.filled().map((p) => p.y));
}

describe('direção artística v2', () => {
  it('todo quadro usa só cores da paleta', () => {
    for (const anim of ANIMS) {
      anim.frames.forEach((f, i) => expect(offPalette(f.canvas), `${anim.name} quadro ${i + 1}`).toEqual([]));
    }
    expect(offPalette(beginnerForest())).toEqual([]);
  });

  it('os quadros de cada animação têm o mesmo tamanho', () => {
    for (const anim of ANIMS) {
      for (const f of anim.frames) {
        expect([f.canvas.width, f.canvas.height]).toEqual([anim.frameWidth, anim.frameHeight]);
        expect(f.ms).toBeGreaterThan(0);
      }
    }
  });

  it('com os pés no chão, o ponto mais baixo é a linha de origem (sem afundar nem flutuar)', () => {
    const grounded = [mageIdle(), mageWalk(), mageDefend(), mageHurt(), mageCastCharge(), slimeIdle(), ratIdle(), mushroomIdle()];
    for (const anim of grounded) {
      anim.frames.forEach((f, i) => expect(lowestRow(f.canvas), `${anim.name} quadro ${i + 1}`).toBe(anim.originY));
    }
    // A derrota termina com o mago deitado no chão
    const death = mageDeath();
    expect(lowestRow(death.frames[death.frames.length - 1].canvas)).toBe(death.originY);
  });

  it('o mago tem as 9 animações da Etapa 2, com nomes únicos', () => {
    const names = mageAnimations().map((a) => a.name.split('_')[2]);
    expect(names).toEqual(['idle', 'walk', 'attack', 'defend', 'hurt', 'charge', 'cast', 'victory', 'death']);
    expect(MAGE_CAST_RELEASE_FRAME).toBeLessThan(mageCastRelease().frames.length);
  });

  it('animações em loop começam e terminam na mesma pose base (sem "pulo" na emenda)', () => {
    // Compara só a metade de baixo (corpo e pés); os efeitos mudam de lugar de propósito.
    const lower = (c: Animation['frames'][number]['canvas']) => c.crop(0, 34, c.width, c.height - 34).bounds()!;
    for (const anim of mageAnimations().filter((a) => a.loop)) {
      const first = lower(anim.frames[0].canvas);
      const last = lower(anim.frames[anim.frames.length - 1].canvas);
      expect(Math.abs(first.x - last.x), anim.name).toBeLessThanOrEqual(1);
      expect(Math.abs(first.y + first.h - (last.y + last.h)), anim.name).toBe(0);
    }
  });

  it('nada encosta na borda do quadro (o contorno não é cortado)', () => {
    for (const anim of ANIMS) {
      anim.frames.forEach((f, i) => {
        const xs = f.canvas.filled().map((p) => p.x);
        const ys = f.canvas.filled().map((p) => p.y);
        expect(Math.min(...xs), `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(Math.max(...xs), `${anim.name} ${i + 1}`).toBeLessThan(anim.frameWidth - 1);
        expect(Math.min(...ys), `${anim.name} ${i + 1}`).toBeGreaterThan(0);
      });
    }
  });

  it('a folha é uma tira horizontal com os dados para o motor', () => {
    const anim = mageAttack();
    const sheet = toSheet(anim);
    expect([sheet.width, sheet.height]).toEqual([72 * 8, 56]);
    expect(sheetInfo(anim)).toMatchObject({
      image: 'mage_apprentice_attack.png',
      frames: 8,
      origin: { x: 36, y: 53 },
      loop: false,
    });
    expect(MAGE_ATTACK_HIT_FRAME).toBeLessThan(anim.frames.length);
  });

  it('o mago tem ~40 px de altura (≈3 cabeças sem o chapéu)', () => {
    const ys = mageIdle().frames[0].canvas.filled().map((p) => p.y);
    const height = Math.max(...ys) - Math.min(...ys) + 1;
    expect(height).toBeGreaterThanOrEqual(38);
    expect(height).toBeLessThanOrEqual(44);
  });

  it('nomes seguem personagem_variante_acao', () => {
    for (const anim of ANIMS) expect(anim.name).toMatch(/^[a-z]+_[a-z]+_[a-z]+$/);
  });

  it('cada camada do mago desenha alguma coisa', () => {
    for (const layer of ['corpo', 'cabelo', 'oculos', 'manto', 'chapeu', 'cajado'] as const) {
      expect(drawMageLayer(layer).filled().length, layer).toBeGreaterThan(0);
    }
  });

  it('o cenário tem o tamanho combinado e é sempre igual', () => {
    const a = beginnerForest();
    expect([a.width, a.height]).toEqual([FOREST_SIZE.width, FOREST_SIZE.height]);
    expect(a.toSvg()).toBe(beginnerForest().toSvg());
  });
});
