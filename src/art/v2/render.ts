/**
 * Desenha uma grade de pixels num <canvas> do navegador (1 pixel de arte = 1 pixel do canvas).
 * O tamanho na tela vem do CSS, sempre em múltiplos inteiros e com
 * `image-rendering: pixelated` (vizinho mais próximo, sem borrar).
 */
import type { PixelCanvas } from '../pixel';

const rgbaCache = new Map<string, [number, number, number, number]>();

export function parseColor(c: string): [number, number, number, number] {
  const hit = rgbaCache.get(c);
  if (hit) return hit;
  let out: [number, number, number, number];
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) {
    const n = parseInt(m[1], 16);
    out = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  } else {
    const r = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(c);
    if (!r) throw new Error(`Cor não reconhecida: ${c}`);
    out = [Number(r[1]), Number(r[2]), Number(r[3]), Math.round(Number(r[4]) * 255)];
  }
  rgbaCache.set(c, out);
  return out;
}

/** Pinta a grade dentro de um ImageData (respeitando transparência parcial). */
export function paint(img: ImageData, pc: PixelCanvas, ox = 0, oy = 0): void {
  for (const p of pc.filled()) {
    const x = p.x + ox;
    const y = p.y + oy;
    if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
    const i = (y * img.width + x) * 4;
    const [r, g, b, a] = parseColor(p.c);
    if (a === 255) {
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    } else {
      const k = a / 255;
      img.data[i] = Math.round(r * k + img.data[i] * (1 - k));
      img.data[i + 1] = Math.round(g * k + img.data[i + 1] * (1 - k));
      img.data[i + 2] = Math.round(b * k + img.data[i + 2] * (1 - k));
      img.data[i + 3] = Math.max(img.data[i + 3], a);
    }
  }
}

/** Cria um <canvas> com o desenho, já ampliado pelo CSS. */
export function toCanvas(pc: PixelCanvas, scale: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = pc.width;
  c.height = pc.height;
  c.style.width = `${pc.width * scale}px`;
  c.style.height = `${pc.height * scale}px`;
  draw(c, pc);
  return c;
}

/** Redesenha um canvas existente com outra grade do mesmo tamanho. */
export function draw(c: HTMLCanvasElement, pc: PixelCanvas): void {
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(pc.width, pc.height);
  paint(img, pc);
  ctx.putImageData(img, 0, 0);
}

/** PNG (data URL) do desenho em tamanho real. */
export function toPngUrl(pc: PixelCanvas): string {
  const c = document.createElement('canvas');
  c.width = pc.width;
  c.height = pc.height;
  draw(c, pc);
  return c.toDataURL('image/png');
}
