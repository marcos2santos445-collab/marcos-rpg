/**
 * Cena da roupa nova (camada de INTERFACE): o aprendiz estreia os Trapos na Clareira, depois do
 * epílogo do Rei Slime. A cena toca uma vez (~4,4 s), o mago fica parado de Trapos e aparece a
 * frase e o botão. "Pular" o tempo todo; ao terminar (ou pular) marca a cena como vista.
 * A arte fica em art/v3/outfitScene.ts; a frase em game/characters/mage.ts.
 */
import type { Animation } from '../art/v2/anim';
import { paint } from '../art/v2/render';
import { FOREST3_SIZE, GROUND3_Y } from '../art/v3/forest';
import { OUTFIT_SCENE3_FRAME, OUTFIT_SCENE3_STAGE, outfitScene3, outfitSceneBackdrop3, outfitSceneRest3 } from '../art/v3/outfitScene';
import { OUTFIT_TEXT } from '../game/characters/mage';
import { OUTFIT_SCENE } from '../game/story/bosque';
import { markStorySeen, type KeyValueStorage } from '../storage/save';
import { escapeHtml } from './art';
import './cutscene.css';

export interface OutfitCutsceneOptions {
  /** Texto do botão final. */
  finalLabel: string;
  onDone(): void;
}

export function mountOutfitCutscene(root: HTMLElement, storage: KeyValueStorage, opts: OutfitCutsceneOptions): void {
  const finish = () => {
    markStorySeen(storage, [OUTFIT_SCENE.id]);
    opts.onDone();
  };
  root.innerHTML = `
    <main class="cutscene cutscene--outfit" aria-label="Roupa nova">
      <button type="button" class="link-btn cutscene__skip" data-skip>Pular</button>
      <div class="cutscene__frame" aria-hidden="true">
        <canvas class="cutscene__scene" data-scene></canvas>
      </div>
      <p class="cutscene__caption cutscene__caption--wait" data-caption>${escapeHtml(OUTFIT_TEXT.trapos.scene)}</p>
      <div class="cutscene__actions cutscene__actions--wait" data-actions>
        <button type="button" class="btn btn--primary cutscene__next" data-go>${escapeHtml(opts.finalLabel)}</button>
      </div>
    </main>`;
  root.querySelector('[data-skip]')!.addEventListener('click', finish);
  root.querySelector('[data-go]')!.addEventListener('click', finish);
  const reveal = () => {
    root.querySelector('[data-caption]')?.classList.add('is-shown');
    root.querySelector('[data-actions]')?.classList.add('is-shown');
  };
  playOnceThenLoop(root.querySelector<HTMLCanvasElement>('[data-scene]')!, outfitScene3(), outfitSceneRest3(), reveal);
}

/** Toca `once` uma vez e depois `rest` em loop, sobre a Clareira; `settled` é chamado quando `once` acaba. */
function playOnceThenLoop(canvas: HTMLCanvasElement, once: Animation, rest: Animation, settled: () => void): void {
  const { view, mageX } = OUTFIT_SCENE3_STAGE;
  canvas.width = view.w;
  canvas.height = view.h;
  const ctx = canvas.getContext('2d')!;
  const bg = outfitSceneBackdrop3();
  const ox = mageX - OUTFIT_SCENE3_FRAME.originX;
  const oy = GROUND3_Y - OUTFIT_SCENE3_FRAME.originY;
  const compose = (anim: Animation) =>
    anim.frames.map((f) => {
      const img = ctx.createImageData(FOREST3_SIZE.width, FOREST3_SIZE.height);
      paint(img, bg);
      paint(img, f.canvas, ox, oy);
      return img;
    });
  const clips = [
    { anim: once, images: compose(once) },
    { anim: rest, images: compose(rest) },
  ];
  let clip = 0;
  let index = 0;
  let elapsed = 0;
  let last = performance.now();
  const show = () => ctx.putImageData(clips[clip].images[index], -view.x, -view.y, view.x, view.y, view.w, view.h);
  show();
  const tick = (now: number) => {
    if (!canvas.isConnected) return;
    elapsed += Math.min(250, now - last);
    last = now;
    let changed = false;
    while (elapsed >= clips[clip].anim.frames[index].ms) {
      elapsed -= clips[clip].anim.frames[index].ms;
      changed = true;
      if (index + 1 < clips[clip].anim.frames.length) index++;
      else if (clip === 0) {
        clip = 1;
        index = 0;
        settled();
      } else index = 0;
    }
    if (changed) show();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
