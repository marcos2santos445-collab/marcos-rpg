import { describe, expect, it } from 'vitest';
import { PixelCanvas, seededRandom, svgToCssUrl } from '../src/art/pixel';
import { forestScene } from '../src/art/scene';
import { mageSprite, ratSprite, slimeSprite } from '../src/art/sprites';

describe('PixelCanvas', () => {
  it('pinta pixels e ignora o que está fora da grade', () => {
    const g = new PixelCanvas(3, 2).set(1, 1, '#f00').set(5, 5, '#0f0').set(-1, 0, '#0f0');
    expect(g.get(1, 1)).toBe('#f00');
    expect(g.runs()).toEqual([{ x: 1, y: 1, w: 1, c: '#f00' }]);
  });

  it('rejeita tamanho inválido', () => {
    expect(() => new PixelCanvas(0, 4)).toThrow();
    expect(() => new PixelCanvas(2.5, 4)).toThrow();
  });

  it('junta pixels vizinhos da mesma cor numa faixa só', () => {
    const g = new PixelCanvas(6, 1).span(0, 0, 2, '#a').span(0, 3, 4, '#b');
    expect(g.runs()).toEqual([
      { x: 0, y: 0, w: 3, c: '#a' },
      { x: 3, y: 0, w: 2, c: '#b' },
    ]);
  });

  it('carimba desenho em texto e recusa cor desconhecida', () => {
    const g = new PixelCanvas(3, 2).stamp(['A.A', '.B.'], { A: '#a', B: '#b' });
    expect([g.get(0, 0), g.get(1, 0), g.get(1, 1)]).toEqual(['#a', null, '#b']);
    expect(() => new PixelCanvas(2, 1).stamp(['Z'], {})).toThrow();
  });

  it('contorno cerca o desenho em cruz, sem as diagonais', () => {
    const g = new PixelCanvas(3, 3).set(1, 1, '#a').outline('#k');
    expect(g.get(1, 0)).toBe('#k');
    expect(g.get(0, 1)).toBe('#k');
    expect(g.get(0, 0)).toBeNull();
    expect(g.get(1, 1)).toBe('#a');
  });

  it('under só pinta onde está vazio', () => {
    const g = new PixelCanvas(2, 1).set(0, 0, '#a').under(0, 0, '#s').under(1, 0, '#s');
    expect([g.get(0, 0), g.get(1, 0)]).toEqual(['#a', '#s']);
  });

  it('espelha na horizontal', () => {
    const g = new PixelCanvas(3, 1).set(0, 0, '#a').flipX();
    expect([g.get(0, 0), g.get(2, 0)]).toEqual([null, '#a']);
  });

  it('gera SVG com um caminho por cor e o tamanho em pixels de arte', () => {
    const svg = new PixelCanvas(4, 2).span(0, 0, 1, '#a').set(3, 1, '#a').set(2, 0, '#b').toSvg();
    expect(svg).toContain('viewBox="0 0 4 2"');
    expect(svg).toContain('--w:4;--h:2');
    expect(svg).toContain('<path fill="#a" d="M0 0h2v1h-2zM3 1h1v1h-1z"/>');
    expect(svg.match(/<path/g)).toHaveLength(2);
  });

  it('SVG vira url de CSS sem caracteres soltos', () => {
    const url = svgToCssUrl('<svg a="1"></svg>');
    expect(url.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(url).not.toContain('<');
  });
});

describe('sorteio com semente', () => {
  it('a mesma semente dá a mesma sequência', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});

describe('arte do jogo', () => {
  it('sprites cabem na grade: nas bordas só pode haver contorno ou nada (nada cortado)', () => {
    const outlines = new Set(['#1a1230', '#10301a', '#24180f']);
    for (const g of [mageSprite(), slimeSprite(), ratSprite()]) {
      const edge: (string | null)[] = [];
      for (let y = 0; y < g.height; y++) edge.push(g.get(0, y), g.get(g.width - 1, y));
      for (let x = 0; x < g.width; x++) edge.push(g.get(x, 0));
      expect(edge.every((c) => c === null || outlines.has(c))).toBe(true);
    }
  });

  it('o cenário é sempre igual e preenche a grade toda', () => {
    const a = forestScene();
    const b = forestScene();
    expect(a.toSvg()).toBe(b.toSvg());
    for (let y = 0; y < a.height; y++) {
      for (let x = 0; x < a.width; x++) expect(a.get(x, y)).not.toBeNull();
    }
  });
});
