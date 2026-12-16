/**
 * Cutscene da carta (camada de INTERFACE): o começo do jogo.
 *   1. A torre ao amanhecer, animada, com o aprendiz lendo a carta.
 *   2. O close da carta, com o texto do mestre surgindo linha a linha.
 * Tem "Pular" o tempo todo. Ao terminar (ou pular), marca a carta e o Prólogo
 * como vistos. Os textos ficam em game/story/bosque.ts; a arte em art/v3/tower.ts.
 */
import type { Animation } from '../art/v2/anim';
import { paint, toPngUrl } from '../art/v2/render';
import { LETTER3_SIZE, letterParchment, towerAnimation } from '../art/v3/tower';
import { LETTER } from '../game/story/bosque';
import { markStorySeen, type KeyValueStorage } from '../storage/save';
import { escapeHtml } from './art';
import './cutscene.css';

/**
 * Recorte da torre mostrado (16:9): da cadeira do mestre até a janela, para o
 * aprendiz não ficar pequeno no celular.
 */
const TOWER_VIEW = { x: 40, y: 26, w: 256, h: 144 } as const;

export interface CutsceneOptions {
  /** Texto do botão final. */
  finalLabel: string;
  onDone(): void;
}

export function mountLetterCutscene(root: HTMLElement, storage: KeyValueStorage, opts: CutsceneOptions): void {
  const finish = () => {
    markStorySeen(storage, [LETTER.id, 'prologo']);
    opts.onDone();
  };

  function showTower(): void {
    root.innerHTML = `
      <main class="cutscene" aria-label="Cena de abertura">
        <button type="button" class="link-btn cutscene__skip" data-skip>Pular</button>
        <div class="cutscene__frame" aria-hidden="true">
          <canvas class="cutscene__scene" data-tower></canvas>
        </div>
        <p class="cutscene__caption">${escapeHtml(LETTER.caption)}</p>
        <div class="cutscene__actions">
          <button type="button" class="btn btn--primary cutscene__next" data-read>Ler a carta</button>
        </div>
      </main>`;
    playLoop(root.querySelector<HTMLCanvasElement>('[data-tower]')!, towerAnimation(), TOWER_VIEW);
    root.querySelector('[data-skip]')!.addEventListener('click', finish);
    const read = root.querySelector<HTMLButtonElement>('[data-read]')!;
    read.addEventListener('click', showLetter);
  }

  function showLetter(): void {
    const { width, height } = LETTER3_SIZE;
    const last = LETTER.lines.length - 1;
    root.innerHTML = `
      <main class="cutscene cutscene--letter" aria-label="A carta do mestre">
        <button type="button" class="link-btn cutscene__skip" data-skip>Pular</button>
        <article class="letter" style="--lw:${width};--lh:${height};background-image:url('${toPngUrl(letterParchment())}')">
          <div class="letter__text">
            ${LETTER.lines
              .map(
                (line, i) =>
                  `<p class="letter__line ${i === 0 ? 'letter__line--hello' : ''} ${i === last ? 'letter__line--sign' : ''}" style="--i:${i}">${escapeHtml(line)}</p>`,
              )
              .join('')}
          </div>
        </article>
        <div class="cutscene__actions cutscene__actions--late" style="--i:${LETTER.lines.length}">
          <button type="button" class="btn btn--primary cutscene__next" data-go>${escapeHtml(opts.finalLabel)}</button>
        </div>
      </main>`;
    root.querySelector('[data-skip]')!.addEventListener('click', finish);
    const go = root.querySelector<HTMLButtonElement>('[data-go]')!;
    go.addEventListener('click', finish);
    window.scrollTo(0, 0);
  }

  showTower();
}

/** Toca uma animação em loop num <canvas> (só o recorte `view`); para sozinha quando o canvas sai da tela. */
function playLoop(canvas: HTMLCanvasElement, anim: Animation, view: { x: number; y: number; w: number; h: number }): void {
  canvas.width = view.w;
  canvas.height = view.h;
  const ctx = canvas.getContext('2d')!;
  const images = anim.frames.map((f) => {
    const img = ctx.createImageData(anim.frameWidth, anim.frameHeight);
    paint(img, f.canvas);
    return img;
  });
  let index = 0;
  let elapsed = 0;
  let last = performance.now();
  const show = (img: ImageData) => ctx.putImageData(img, -view.x, -view.y, view.x, view.y, view.w, view.h);
  show(images[0]);
  const tick = (now: number) => {
    if (!canvas.isConnected) return;
    elapsed += now - last;
    last = now;
    let changed = false;
    while (elapsed >= anim.frames[index].ms) {
      elapsed -= anim.frames[index].ms;
      index = (index + 1) % anim.frames.length;
      changed = true;
    }
    if (changed) show(images[index]);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
