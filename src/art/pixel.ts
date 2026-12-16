/**
 * Motor de pixel art: desenha numa grade de pixels e gera um SVG nítido.
 *
 * Os desenhos são feitos com retângulos e faixas horizontais, e o contorno é
 * calculado automaticamente. O SVG usa um <path> por cor, com os pixels vizinhos
 * da mesma cor agrupados, então fica leve mesmo para cenários inteiros.
 */

export type Color = string;

export class PixelCanvas {
  readonly width: number;
  readonly height: number;
  private readonly px: (Color | null)[];

  constructor(width: number, height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new Error(`Tamanho inválido: ${width}×${height}`);
    }
    this.width = width;
    this.height = height;
    this.px = new Array<Color | null>(width * height).fill(null);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): Color | null {
    return this.inside(x, y) ? this.px[y * this.width + x] : null;
  }

  /** Pinta um pixel (fora da grade é ignorado). */
  set(x: number, y: number, c: Color): this {
    if (this.inside(x, y)) this.px[y * this.width + x] = c;
    return this;
  }

  /** Pinta um pixel só se ele estiver vazio (útil para sombras "por baixo"). */
  under(x: number, y: number, c: Color): this {
    if (this.inside(x, y) && this.get(x, y) === null) this.set(x, y, c);
    return this;
  }

  /** Faixa horizontal de x0 até x1 (inclusive). */
  span(y: number, x0: number, x1: number, c: Color): this {
    for (let x = x0; x <= x1; x++) this.set(x, y, c);
    return this;
  }

  /** Várias faixas seguidas, uma por linha, a partir de y0. */
  spans(y0: number, ranges: readonly (readonly [number, number])[], c: Color): this {
    ranges.forEach(([x0, x1], i) => this.span(y0 + i, x0, x1, c));
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: Color): this {
    for (let yy = y; yy < y + h; yy++) this.span(yy, x, x + w - 1, c);
    return this;
  }

  /** Lista de pixels [x, y]. */
  dots(points: readonly (readonly [number, number])[], c: Color): this {
    for (const [x, y] of points) this.set(x, y, c);
    return this;
  }

  /**
   * Carimba um desenho em texto: cada caractere é uma cor da paleta;
   * "." e espaço são transparentes.
   */
  stamp(rows: readonly string[], palette: Readonly<Record<string, Color>>, ox = 0, oy = 0): this {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === '.' || ch === ' ') return;
        const c = palette[ch];
        if (!c) throw new Error(`Cor "${ch}" não está na paleta`);
        this.set(ox + x, oy + y, c);
      });
    });
    return this;
  }

  /** Recolore os pixels de uma cor dentro de uma condição. */
  recolor(from: Color, to: Color, where: (x: number, y: number) => boolean = () => true): this {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) === from && where(x, y)) this.set(x, y, to);
      }
    }
    return this;
  }

  /** Linha de pixels (Bresenham) de (x0, y0) até (x1, y1). Devolve os pontos pintados. */
  line(x0: number, y0: number, x1: number, y1: number, c: Color): [number, number][] {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - x);
    const dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1;
    const sy = y < ty ? 1 : -1;
    let err = dx + dy;
    const pts: [number, number][] = [];
    for (;;) {
      this.set(x, y, c);
      pts.push([x, y]);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
    return pts;
  }

  /** Copia por cima os pixels preenchidos de outra grade (camadas). */
  blit(src: PixelCanvas, ox = 0, oy = 0): this {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const c = src.get(x, y);
        if (c) this.set(ox + x, oy + y, c);
      }
    }
    return this;
  }

  /** Retângulo ocupado pelos pixels preenchidos (null se vazio). */
  bounds(): { x: number; y: number; w: number; h: number } | null {
    const pts = this.filled();
    if (!pts.length) return null;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
  }

  /** Recorte de uma região. */
  crop(x: number, y: number, w: number, h: number): PixelCanvas {
    const out = new PixelCanvas(w, h);
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const c = this.get(x + xx, y + yy);
        if (c) out.set(xx, yy, c);
      }
    }
    return out;
  }

  /** Gira 90° no sentido anti-horário (sem perder nenhum pixel). */
  rotateLeft(): PixelCanvas {
    const out = new PixelCanvas(this.height, this.width);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.get(x, y);
        if (c) out.set(y, this.width - 1 - x, c);
      }
    }
    return out;
  }

  /** Lista de pixels preenchidos (para testes e efeitos). */
  filled(): { x: number; y: number; c: Color }[] {
    const out: { x: number; y: number; c: Color }[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.get(x, y);
        if (c) out.push({ x, y, c });
      }
    }
    return out;
  }

  /** Contorno de 1 pixel em volta de tudo o que já foi desenhado (vizinhos em cruz). */
  outline(c: Color): this {
    const add: [number, number][] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== null) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
          add.push([x, y]);
        }
      }
    }
    return this.dots(add, c);
  }

  /** Cópia espelhada na horizontal (para virar o personagem de lado). */
  flipX(): PixelCanvas {
    const out = new PixelCanvas(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.get(x, y);
        if (c) out.set(this.width - 1 - x, y, c);
      }
    }
    return out;
  }

  /** Faixas horizontais da mesma cor: a base do SVG. */
  runs(): { x: number; y: number; w: number; c: Color }[] {
    const out: { x: number; y: number; w: number; c: Color }[] = [];
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const c = this.get(x, y);
        if (!c) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < this.width && this.get(x + w, y) === c) w++;
        out.push({ x, y, w, c });
        x += w;
      }
    }
    return out;
  }

  /**
   * SVG do desenho. O tamanho na tela vem do CSS: as variáveis --w e --h
   * (largura e altura em pixels de arte) permitem escalar todos os sprites
   * com o mesmo tamanho de pixel.
   */
  toSvg(opts: { className?: string; intrinsic?: boolean } = {}): string {
    const byColor = new Map<Color, string[]>();
    for (const r of this.runs()) {
      const list = byColor.get(r.c) ?? [];
      list.push(`M${r.x} ${r.y}h${r.w}v1h-${r.w}z`);
      byColor.set(r.c, list);
    }
    const paths = [...byColor].map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('');
    const cls = opts.className ? ` class="${opts.className}"` : '';
    const size = opts.intrinsic ? ` width="${this.width}" height="${this.height}"` : '';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}"${size}${cls}` +
      ` style="--w:${this.width};--h:${this.height}" shape-rendering="crispEdges"` +
      ` aria-hidden="true" focusable="false">${paths}</svg>`
    );
  }
}

/** Gerador de números pseudoaleatórios com semente: o mesmo cenário sempre. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** SVG pronto para usar como imagem de fundo no CSS. */
export function svgToCssUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
