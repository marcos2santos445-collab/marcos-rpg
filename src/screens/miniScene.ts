/**
 * Cena pequena com a arte v3, para o início (o mago parado no Bosque) e para o
 * Foco (o mago treinando contra o próximo inimigo enquanto o tempo corre).
 *
 * Só desenho: não mexe em save nem em regras. Para sozinha quando o <canvas>
 * sai da tela.
 */
import type { PixelCanvas } from '../art/pixel';
import type { Animation } from '../art/v2/anim';
import { paint } from '../art/v2/render';
import { effect3 } from '../art/v3/effects';
import { FOREST3_SIZE, GROUND3_Y, } from '../art/v3/forest';
import { campaignScene } from '../art/v3/campaign';
import { MAGE3_ATTACK_HIT_FRAME, mage3Animations, type Mage3Outfit } from '../art/v3/mage';
import { darken } from '../art/v3/palette';
import { foeAnimations } from './battleScene';

/** Toca uma animação; avisa a troca de quadro e o fim. */
class Clip {
  index = 0;
  private t = 0;
  private onEnd: (() => void) | null = null;
  private onFrame: ((i: number) => void) | null = null;
  constructor(public anim: Animation) {}
  play(anim: Animation, onEnd?: () => void, onFrame?: (i: number) => void): void {
    this.anim = anim;
    this.index = 0;
    this.t = 0;
    this.onEnd = onEnd ?? null;
    this.onFrame = onFrame ?? null;
  }
  get canvas(): PixelCanvas {
    return this.anim.frames[this.index].canvas;
  }
  tick(dt: number): void {
    this.t += dt;
    while (this.t >= this.anim.frames[this.index].ms) {
      this.t -= this.anim.frames[this.index].ms;
      if (this.index + 1 < this.anim.frames.length) {
        this.index++;
        this.onFrame?.(this.index);
      } else if (this.anim.loop) {
        this.index = 0;
      } else {
        const end = this.onEnd;
        this.onEnd = null;
        this.onFrame = null;
        end?.();
        return;
      }
    }
  }
}

export interface MiniSceneOptions {
  /** Número da campanha do cenário (Bosque 1–12, vila 13 em diante). */
  phase: number;
  /** x dos pés do mago na cena de 320 px. */
  mageX: number;
  /** Roupa do mago (padrão: a túnica franjada do Aprendiz). */
  outfit?: Mage3Outfit;
  /** Inimigo de treino (id do motor, ex.: "slime" ou "rato-1"); sem ele, só o mago. */
  foeId?: string;
  foeX?: number;
  /** Recorte da cena mostrado (para "aproximar a câmera"); sem ele, a cena inteira. */
  view?: { x: number; y: number; w: number; h: number };
  /** Relógio de quadros (padrão: o da janela principal). A janela flutuante passa o dela,
   *  que continua rodando mesmo com a janela principal minimizada. */
  raf?: (cb: FrameRequestCallback) => number;
}

export interface MiniScene {
  /** Pausado: tudo para no quadro em que está (Pomodoro pausado). */
  setPaused(paused: boolean): void;
  /** Para de desenhar de vez (ao sair da tela ou fechar a janela flutuante). */
  stop(): void;
}

/** Tempo entre um golpe e o seguinte no treino (ms). */
const SPAR_GAP_MS = 1100;

export function mountMiniScene(canvas: HTMLCanvasElement, opts: MiniSceneOptions): MiniScene {
  const view = opts.view ?? { x: 0, y: 0, ...{ w: FOREST3_SIZE.width, h: FOREST3_SIZE.height } };
  const raf = opts.raf ?? ((cb: FrameRequestCallback) => requestAnimationFrame(cb));
  let stopped = false;
  canvas.width = view.w;
  canvas.height = view.h;
  const ctx = canvas.getContext('2d')!;
  const mageAnims = mage3Animations(opts.outfit ?? 'franjas');
  const mageAnim = (action: string) => mageAnims.find((a) => a.name.endsWith(`_${action}`))!;
  const mage = new Clip(mageAnim('idle'));
  const foeArt = opts.foeId ? foeAnimations(opts.foeId) : null;
  const foe = foeArt ? new Clip(foeArt.anims[0]) : null;
  const foeX = opts.foeX ?? 214;

  // Cenário com as sombras no chão
  const bg = campaignScene(opts.phase);
  for (const [x, r] of [[opts.mageX, 9], ...(foe ? [[foeX, 11]] : [])] as [number, number][]) {
    for (let dx = -r; dx <= r; dx++) for (const dy of Math.abs(dx) < r - 2 ? [0, 1] : [0]) {
      const here = bg.get(x + dx, GROUND3_Y + dy);
      if (here) bg.set(x + dx, GROUND3_Y + dy, darken(here, 2));
    }
  }
  const bgImg = ctx.createImageData(FOREST3_SIZE.width, FOREST3_SIZE.height);
  paint(bgImg, bg);

  const fxs: { clip: Clip; x: number; y: number }[] = [];
  const impact = (x: number, y: number) => {
    const item = { clip: new Clip(effect3('impact')), x, y };
    fxs.push(item);
    item.clip.play(item.clip.anim, () => fxs.splice(fxs.indexOf(item), 1));
  };

  // Treino: o mago golpeia, o inimigo sente; depois o inimigo ataca e o mago sente. Sem números nem vida.
  let wait = SPAR_GAP_MS;
  let mageTurn = true;
  let busy = false;
  const spar = () => {
    if (!foe || !foeArt) return;
    busy = true;
    const done = () => {
      busy = false;
      wait = SPAR_GAP_MS;
      mageTurn = !mageTurn;
    };
    if (mageTurn) {
      mage.play(mageAnim('attack'), () => {
        mage.play(mageAnim('idle'));
        done();
      }, (i) => {
        if (i !== MAGE3_ATTACK_HIT_FRAME) return;
        impact(foeX - 6, GROUND3_Y - 10);
        foe.play(foeArt.anims[2], () => foe.play(foeArt.anims[0]));
      });
    } else {
      foe.play(foeArt.anims[1], () => {
        foe.play(foeArt.anims[0]);
        done();
      }, (i) => i === foeArt.hit && mage.play(mageAnim('hurt'), () => mage.play(mageAnim('idle'))));
    }
  };

  let paused = false;
  let last = performance.now();
  const tick = (now: number) => {
    if (!canvas.isConnected) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (!paused) {
      if (foe && !busy && (wait -= dt) <= 0) spar();
      mage.tick(dt);
      foe?.tick(dt);
      for (const f of [...fxs]) f.clip.tick(dt);
    }
    const img = new ImageData(new Uint8ClampedArray(bgImg.data), bgImg.width, bgImg.height);
    paint(img, mage.canvas, opts.mageX - mage.anim.originX, GROUND3_Y - mage.anim.originY);
    if (foe) paint(img, foe.canvas, foeX - foe.anim.originX, GROUND3_Y - foe.anim.originY);
    for (const f of fxs) paint(img, f.clip.canvas, f.x - f.clip.anim.originX, f.y - f.clip.anim.originY);
    ctx.putImageData(img, -view.x, -view.y, view.x, view.y, view.w, view.h);
    if (!stopped) raf(tick);
  };
  raf(tick);
  return { setPaused: (p) => (paused = p), stop: () => (stopped = true) };
}
