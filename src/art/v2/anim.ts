/**
 * Formato das animações da direção artística v2.
 *
 * Cada animação vira UMA folha (spritesheet) em tira horizontal:
 * todos os quadros com o mesmo tamanho, lado a lado, da esquerda para a direita.
 * Esse formato é o mais simples de carregar em qualquer motor
 * (Canvas do navegador, Flame, Godot, Phaser...).
 */
import { PixelCanvas } from '../pixel';

export interface Frame {
  canvas: PixelCanvas;
  /** Tempo do quadro na tela, em milissegundos. */
  ms: number;
}

export interface Animation {
  /** Nome do arquivo: <personagem>_<variante>_<ação>, em minúsculas. Ex.: mage_apprentice_idle */
  name: string;
  /** Rótulo para pessoas. */
  label: string;
  frameWidth: number;
  frameHeight: number;
  /** Ponto de origem (âncora): centro dos pés, onde o personagem "pisa" no chão. */
  originX: number;
  originY: number;
  loop: boolean;
  frames: Frame[];
}

/** Junta os quadros numa tira horizontal (a folha que vai virar PNG). */
export function toSheet(anim: Animation): PixelCanvas {
  const sheet = new PixelCanvas(anim.frameWidth * anim.frames.length, anim.frameHeight);
  anim.frames.forEach((f, i) => sheet.blit(f.canvas, i * anim.frameWidth, 0));
  return sheet;
}

/** Dados que acompanham o PNG (para o motor saber cortar e animar). */
export function sheetInfo(anim: Animation) {
  return {
    image: `${anim.name}.png`,
    frameWidth: anim.frameWidth,
    frameHeight: anim.frameHeight,
    frames: anim.frames.length,
    durationsMs: anim.frames.map((f) => f.ms),
    origin: { x: anim.originX, y: anim.originY },
    loop: anim.loop,
  };
}

/** Quadro de "levou dano": tudo branco, menos o contorno. */
export function flash(src: PixelCanvas, outline: string, color: string): PixelCanvas {
  const out = new PixelCanvas(src.width, src.height);
  for (const p of src.filled()) out.set(p.x, p.y, p.c === outline ? outline : color);
  return out;
}

/** Duração total de uma animação, em ms. */
export function totalMs(anim: Animation): number {
  return anim.frames.reduce((s, f) => s + f.ms, 0);
}
