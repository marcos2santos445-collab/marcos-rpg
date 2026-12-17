/**
 * Telas da história (camada de INTERFACE): as páginas que aparecem antes das
 * batalhas e no diário, e o diário completo para reler.
 *
 * Os textos e as regras de quando aparecem ficam em game/story/bosque.ts.
 * Aqui só se mostra e se marca como lido.
 */
import { levelFromTotalXp } from '../game/progression/xp';
import { LETTER, OUTFIT_SCENE, readableEntries, type StoryEntry } from '../game/story/bosque';
import { regionNameAt } from '../game/combat/battles';
import { loadSave, markStorySeen, type KeyValueStorage } from '../storage/save';
import { escapeHtml } from './art';
import { mountMiniScene } from './miniScene';
import { mageOutfit } from '../game/characters/mage';
import './story.css';

/** Recorte da cena atrás do texto (mesma proporção da cena de 320×180). */
const STORY_VIEW = { x: 70, y: 66, w: 192, h: 108 };

export interface StoryOptions {
  /** Texto do botão da última página (ex.: "Para a batalha"). */
  finalLabel: string;
  onDone(): void;
}

/** Mostra as páginas uma a uma; cada página é marcada como lida ao aparecer. */
export function mountStory(
  root: HTMLElement,
  storage: KeyValueStorage,
  entries: readonly StoryEntry[],
  opts: StoryOptions,
): void {
  if (entries.length === 0) {
    opts.onDone();
    return;
  }
  let index = 0;

  function show(): void {
    const entry = entries[index];
    markStorySeen(storage, [entry.id]);
    const last = index === entries.length - 1;
    const diary = entry.kind === 'diario';

    root.innerHTML = `
      <main class="story ${diary ? 'story--diary' : ''}">
        <div class="story__frame" aria-hidden="true">
          <canvas class="story__scene" data-story-scene></canvas>
        </div>
        <article class="story__page" aria-labelledby="story-title">
          <p class="eyebrow story__eyebrow">${diary ? 'Diário do mago' : escapeHtml(regionNameAt(entry.phase))}${
            entries.length > 1 ? ` · ${index + 1} de ${entries.length}` : ''
          }</p>
          <h1 class="story__title" id="story-title">${escapeHtml(entry.title)}</h1>
          ${entry.lines
            .map((line, i) => `<p class="story__line" style="--i:${i}">${escapeHtml(line)}</p>`)
            .join('')}
        </article>
        <div class="story__actions">
          <button type="button" class="btn btn--primary story__next" data-next>${
            last ? escapeHtml(opts.finalLabel) : 'Continuar'
          }</button>
        </div>
      </main>`;

    mountMiniScene(root.querySelector<HTMLCanvasElement>('[data-story-scene]')!, {
      phase: entry.phase,
      mageX: 150,
      outfit: mageOutfit(loadSave(storage).completedBattles),
      view: STORY_VIEW,
    });

    const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
    next.addEventListener('click', () => {
      if (last) opts.onDone();
      else {
        index++;
        show();
        window.scrollTo(0, 0);
      }
    });
    next.focus({ preventScroll: true });
  }

  show();
}

export interface JournalNav {
  onExit(): void;
  /** Rever a cena da carta do mestre. */
  onReplayLetter(): void;
  onReplayOutfit(): void;
}

/** O diário completo: tudo que já foi lido, para reler. */
export function mountJournal(root: HTMLElement, storage: KeyValueStorage, nav: JournalNav): void {
  const save = loadSave(storage);
  const level = levelFromTotalXp(save.totalXp).level;
  const entries = readableEntries(level, save.seenStory);

  root.innerHTML = `
    <main class="goals journal">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Aventura</button>
      </header>
      <div>
        <h1 class="focus__title">Diário</h1>
        <p class="focus__sub">O que você já viveu até aqui.</p>
      </div>
      ${save.seenStory.includes(LETTER.id) ? '<button type="button" class="btn btn--secondary journal__replay" data-replay>Rever a carta do mestre</button>' : ''}
      ${save.seenStory.includes(OUTFIT_SCENE.id) ? '<button type="button" class="btn btn--secondary journal__replay" data-replay-outfit>Rever a roupa nova</button>' : ''}
      ${
        entries.length
          ? entries
              .map(
                (e) => `
        <article class="card journal__entry ${e.kind === 'diario' ? 'journal__entry--diary' : ''}">
          <p class="eyebrow">${e.kind === 'diario' ? 'Diário do mago' : 'História'}</p>
          <h2 class="quest__title">${escapeHtml(e.title)}</h2>
          ${e.lines.map((l) => `<p class="journal__line">${escapeHtml(l)}</p>`).join('')}
        </article>`,
              )
              .join('')
          : '<p class="focus__warn">Ainda não há nada escrito. A história começa na sua próxima batalha.</p>'
      }
    </main>`;

  root.querySelector('[data-back]')!.addEventListener('click', () => nav.onExit());
  root.querySelector('[data-replay]')?.addEventListener('click', () => nav.onReplayLetter());
  root.querySelector('[data-replay-outfit]')?.addEventListener('click', () => nav.onReplayOutfit());
}
