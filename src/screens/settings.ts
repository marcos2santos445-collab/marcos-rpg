/**
 * Ajustes (a engrenagem no Mago): som, salvamento em arquivo e, só no computador,
 * as ferramentas de teste. Saíram do início em 17/12/2026.
 */
import { levelFromTotalXp } from '../game/progression/xp';
import {
  backupFileName,
  exportBackup,
  importBackup,
  loadSave,
  newSave,
  writeSave,
  type KeyValueStorage,
} from '../storage/save';
import { ICONS } from './art';
import { cloudCardHtml, wireCloudCard } from './cloudPanel';
import { soundToggleHtml, wireSoundToggle } from './soundToggle';

/** XP do botão de teste — equivale a um Pomodoro de 25 min (seção 6). Temporário. */
const TEST_XP_GRANT = 100;
/** As ferramentas de teste só aparecem rodando no computador (npm run dev), nunca no site publicado (16/12/2026). */
const SHOW_TEST_TOOLS = import.meta.env.DEV;

export interface SettingsNav {
  onExit(): void;
}

export function mountSettings(root: HTMLElement, storage: KeyValueStorage, nav: SettingsNav): () => void {
  root.innerHTML = `
    <main class="goals settings">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Mago</button>
      </header>
      <div>
        <h1 class="focus__title">Ajustes</h1>
      </div>

      <section class="card" aria-label="Som">
        <div class="quest__row">
          <div>
            <h2 class="quest__title">Som e música</h2>
            <p class="quest__foes">Liga e desliga os efeitos e as músicas do jogo.</p>
          </div>
          ${soundToggleHtml(storage)}
        </div>
      </section>

      ${cloudCardHtml()}

      <section class="card" aria-label="Salvamento">
        <div class="quest__row">
          <span class="quest__icon">${ICONS.disk}</span>
          <div>
            <h2 class="quest__title">Salvamento</h2>
            <p class="quest__foes">Seu progresso fica neste navegador (e na nuvem, se você entrar). Uma cópia em arquivo também é boa ideia de vez em quando.</p>
          </div>
        </div>
        <div class="backup__actions">
          <button type="button" class="btn btn--secondary" data-export>Exportar</button>
          <button type="button" class="btn btn--ghost" data-import>Importar</button>
          <input type="file" accept="application/json,.json" hidden data-import-file />
        </div>
      </section>

      ${
        SHOW_TEST_TOOLS
          ? `<section class="card card--dev" aria-label="Ferramentas de teste">
        <h2 class="card__title">Ferramentas de teste <small>(só no computador)</small></h2>
        <p class="dev__hint">Atalhos para testar sem esperar um Pomodoro. Não aparecem no site publicado.</p>
        <div class="dev__actions">
          <button type="button" class="btn btn--primary" data-add-xp>+${TEST_XP_GRANT} XP</button>
          <button type="button" class="btn btn--ghost" data-reset>Zerar progresso</button>
        </div>
      </section>`
          : ''
      }

      <div class="toast" role="status" aria-live="polite" data-toast></div>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const importFile = q<HTMLInputElement>('[data-import-file]');
  const toast = q('[data-toast]');
  let toastTimer: number | undefined;

  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('toast--show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('toast--show'), 2600);
  }

  wireSoundToggle(root, storage);
  const stopCloud = wireCloudCard(root, showToast);
  q('[data-back]').addEventListener('click', () => nav.onExit());

  q('[data-export]').addEventListener('click', () => {
    const now = Date.now();
    const blob = new Blob([exportBackup(loadSave(storage), now)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(now);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Cópia salva em arquivo.');
  });

  q('[data-import]').addEventListener('click', () => importFile.click());

  importFile.addEventListener('change', async () => {
    const file = importFile.files?.[0];
    importFile.value = '';
    if (!file) return;
    const imported = importBackup(await file.text());
    if (!imported) {
      showToast('Esse arquivo não é um salvamento do MARCOS.');
      return;
    }
    const level = levelFromTotalXp(imported.totalXp).level;
    const ok = window.confirm(
      `Trocar o progresso atual por este arquivo?\n\nNo arquivo: nível ${level}, ${imported.gold} de ouro, ` +
        `${imported.goals.length} objetivos.\nO progresso atual será substituído.`,
    );
    if (!ok) return;
    writeSave(storage, imported);
    showToast('Progresso importado.');
  });

  if (SHOW_TEST_TOOLS) {
    root.querySelector('[data-add-xp]')?.addEventListener('click', () => {
      const save = loadSave(storage);
      const before = levelFromTotalXp(save.totalXp).level;
      writeSave(storage, { ...save, totalXp: save.totalXp + TEST_XP_GRANT });
      const after = levelFromTotalXp(save.totalXp + TEST_XP_GRANT).level;
      showToast(after > before ? `Subiu para o nível ${after}!` : `+${TEST_XP_GRANT} XP`);
    });

    root.querySelector('[data-reset]')?.addEventListener('click', () => {
      if (!window.confirm('Zerar todo o progresso (XP, ouro, batalhas, Pomodoros, objetivos, técnicas e desejos)?')) return;
      writeSave(storage, newSave());
      showToast('Progresso zerado.');
    });
  }

  return stopCloud;
}
