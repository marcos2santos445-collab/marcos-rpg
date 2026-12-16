/**
 * Cenário do Bosque dos Iniciantes em pixel art, gerado por código.
 * Usa uma semente fixa: o desenho é sempre o mesmo.
 */
import { PixelCanvas, seededRandom } from './pixel';

const SKY = ['#17112f', '#1d1540', '#251b52', '#2e2163', '#3a2a74', '#4a3383'];

export function forestScene(width = 96, height = 56, seed = 7): PixelCanvas {
  const g = new PixelCanvas(width, height);
  const rand = seededRandom(seed);
  const horizon = Math.round(height * 0.64);
  const ground = horizon + 6;

  // Céu em faixas, com pontilhado na transição
  const band = Math.ceil(horizon / SKY.length);
  for (let y = 0; y < ground; y++) {
    const i = Math.min(SKY.length - 1, Math.floor(y / band));
    const next = SKY[Math.min(SKY.length - 1, i + 1)];
    const edge = (i + 1) * band - y <= 1;
    for (let x = 0; x < width; x++) g.set(x, y, edge && (x + y) % 2 === 0 ? next : SKY[i]);
  }

  // Estrelas
  for (let i = 0; i < Math.round(width / 3.5); i++) {
    const x = Math.floor(rand() * width);
    const y = Math.floor(rand() * horizon * 0.7);
    g.set(x, y, rand() < 0.3 ? '#fff6d0' : '#8f80c9');
  }

  // Lua
  const mx = Math.round(width * 0.8);
  const my = 9;
  for (let y = -4; y <= 4; y++) {
    for (let x = -4; x <= 4; x++) {
      if (x * x + y * y <= 17) g.set(mx + x, my + y, '#f6e7b0');
    }
  }
  g.dots([[mx + 1, my - 2], [mx + 2, my - 1], [mx - 2, my + 1], [mx - 1, my + 2]], '#e3cf8a');

  // Pinheiros de fundo (silhuetas)
  for (let x = -4; x < width + 4; x += 5 + Math.floor(rand() * 4)) {
    pine(g, x, horizon + 3, 9 + Math.floor(rand() * 8), '#221a45', '#2a2152');
  }
  // Pinheiros da frente
  for (let x = -2; x < width + 6; x += 9 + Math.floor(rand() * 6)) {
    pine(g, x, ground + 1, 14 + Math.floor(rand() * 9), '#173a33', '#20524a');
  }

  // Chão
  for (let y = ground; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let c = '#24432a';
      if (y === ground) c = '#4fa45c';
      else if (y === ground + 1) c = (x + y) % 3 === 0 ? '#3c8a4b' : '#357a42';
      else if (rand() < 0.08) c = '#1d3722';
      g.set(x, y, c);
    }
  }
  // Tufos de grama e flores
  for (let x = 0; x < width; x += 2 + Math.floor(rand() * 4)) g.set(x, ground - 1, '#4fa45c');
  for (let i = 0; i < Math.round(width / 10); i++) {
    const x = Math.floor(rand() * width);
    const y = ground + 2 + Math.floor(rand() * (height - ground - 3));
    g.set(x, y, rand() < 0.5 ? '#f4c95d' : '#e88a9a');
  }
  return g;
}

/** Pinheiro em três camadas, com a borda esquerda mais clara. */
function pine(g: PixelCanvas, cx: number, baseY: number, h: number, color: string, light: string): void {
  const top = baseY - h;
  g.rect(cx, baseY - 2, 1, 3, '#2a1d17');
  const tiers = 3;
  const tierH = Math.ceil(h / 2);
  for (let t = 0; t < tiers; t++) {
    const start = top + Math.floor((t * (h - tierH)) / (tiers - 1));
    for (let r = 0; r < tierH; r++) {
      const y = start + r;
      if (y >= baseY - 1) break;
      const half = Math.floor(((r + 1) / tierH) * (2 + t * 1.2 + h / 6));
      g.span(y, cx - half, cx + half, color);
      g.set(cx - half, y, light);
    }
  }
}
