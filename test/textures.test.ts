import { describe, expect, it } from 'vitest';
import { PALETTE_V3 } from '../src/art/v3/palette';
import { buttonFrameTex3, grainOverlay, panelFrameTex3, planksBackground, stoneBackground } from '../src/art/v3/textures';
import type { PixelCanvas } from '../src/art/pixel';

const full = (g: PixelCanvas) => g.filled().length === g.width * g.height;
const onlyPalette = (g: PixelCanvas) => g.filled().every((p) => PALETTE_V3.has(p.c));

describe('texturas da interface', () => {
  it.each([
    ['pedra', stoneBackground()],
    ['tábuas', planksBackground()],
  ])('fundo de %s: 64×64, sem buracos e só com cores da paleta', (_, g) => {
    expect([g.width, g.height]).toEqual([64, 64]);
    expect(full(g)).toBe(true);
    expect(onlyPalette(g)).toBe(true);
  });

  it('fundo de pedra é escuro (para os cartões se destacarem)', () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
    };
    const px = stoneBackground().filled();
    const avg = px.reduce((s, p) => s + lum(p.c), 0) / px.length;
    expect(avg).toBeLessThan(lum('#2e231c')); // mais escuro que um cartão
  });

  it('veios: só traços transparentes e fracos, para não apagar a cor de baixo', () => {
    const g = grainOverlay();
    const px = g.filled();
    expect(px.length).toBeGreaterThan(20);
    expect(px.length).toBeLessThan(g.width * g.height * 0.6);
    for (const p of px) {
      const m = /^rgba\(\d+, \d+, \d+, ([\d.]+)\)$/.exec(p.c);
      expect(m, p.c).not.toBeNull();
      expect(Number(m![1])).toBeLessThanOrEqual(0.35);
    }
  });

  it.each([
    ['painel', panelFrameTex3()],
    ['botão solto', buttonFrameTex3('up')],
    ['botão apertado', buttonFrameTex3('down')],
    ['botão desligado', buttonFrameTex3('off')],
  ])('moldura de %s: 36×36, cantos recortados e só cores da paleta', (_, g) => {
    expect([g.width, g.height]).toEqual([36, 36]);
    expect(onlyPalette(g)).toBe(true);
    for (const [x, y] of [[0, 0], [35, 0], [0, 35], [35, 35]]) expect(g.get(x, y)).toBeNull();
  });
});
