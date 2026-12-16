import { ATTRIBUTE_LABELS, type Attributes } from '../core/balance';
import { mageAttributes, mageOutfit } from '../game/characters/mage';
import { REGION2_NAME, describeEnemies, isUnlocked, nextBattle, regionOf, scenePhase } from '../game/combat/battles';
import { levelFromTotalXp } from '../game/progression/xp';
import { dayKey, formatClock, isComplete, isRunning, remainingMs } from '../productivity/pomodoro';
import { TECHNIQUE_IDS } from '../game/skills/techniques';
import { SHOP_SPELL_IDS, spellShopOpen } from '../game/skills/spells';
import { pendingDiary, readableEntries } from '../game/story/bosque';
import { todaySummary } from '../productivity/goals';
import {
  backupFileName,
  exportBackup,
  importBackup,
  loadSave,
  newSave,
  writeSave,
  type KeyValueStorage,
} from '../storage/save';
import { ICONS, enemyArt } from './art';
import { soundToggleHtml, wireSoundToggle } from './soundToggle';
import { mountMiniScene } from './miniScene';

const STAT_ICONS: Partial<Record<keyof Attributes, string>> = {
  vida: ICONS.heart,
  mana: ICONS.mana,
  ataqueFisico: ICONS.sword,
  defesaFisica: ICONS.shield,
};

/** XP do botão de teste — equivale a um Pomodoro de 25 min (seção 6). Temporário. */
const TEST_XP_GRANT = 100;
/** As ferramentas de teste só aparecem rodando no computador (npm run dev), nunca no site publicado (16/12/2026). */
const SHOW_TEST_TOOLS = import.meta.env.DEV;


export interface HubNav {
  onFight(battleId: string): void;
  onFocus(): void;
  onGoals(): void;
  onShop(): void;
  onWishes(): void;
  /** Diário: páginas novas primeiro, depois o diário completo. */
  onJournal(): void;
}

export function mountHub(root: HTMLElement, storage: KeyValueStorage, nav: HubNav): void {
  let save = loadSave(storage);

  root.innerHTML = `
    <main class="hub">
      <header class="hub__top">
        <span class="brand">MARCOS</span>
        <div class="hub__top-right">
          <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong data-gold></strong></span>
          ${soundToggleHtml(storage)}
        </div>
      </header>

      <section class="hero" aria-label="Seu mago">
        <canvas class="hero__scene" data-hero-scene aria-hidden="true"></canvas>
        <div class="level-badge"><span>Nível</span><strong data-level></strong></div>
      </section>

      <section class="card" aria-label="Experiência">
        <div class="xp__row">
          <span class="xp__label">${ICONS.star} Experiência</span>
          <span class="xp__numbers" data-xp-numbers></span>
        </div>
        <div class="xp__bar" role="progressbar" aria-label="Progresso até o próximo nível"
             aria-valuemin="0" data-xp-bar>
          <div class="xp__fill" data-xp-fill></div>
        </div>
        <p class="xp__total" data-xp-total></p>
      </section>

      <section class="card card--focus" aria-label="Foco" data-focus></section>

      <section class="card card--focus" aria-label="Objetivos" data-goals></section>

      <section class="card card--focus" aria-label="Desejos">
        <p class="eyebrow">O que você quer conquistar</p>
        <div class="quest__row">
          <span class="quest__icon">${ICONS.gift}</span>
          <div>
            <h2 class="quest__title">Desejos</h2>
            <p class="quest__foes" data-wishes-note></p>
          </div>
          <button type="button" class="btn btn--primary quest__go" data-go-wishes>Abrir</button>
        </div>
      </section>

      <section class="card card--quest" aria-label="Campanha" data-quest></section>

      <section class="card journal-card" aria-label="Diário" data-journal></section>

      <section class="card" aria-label="Loja">
        <p class="eyebrow">Técnicas e magias</p>
        <div class="quest__row">
          <span class="quest__icon">${ICONS.sword}</span>
          <div>
            <h2 class="quest__title">Loja</h2>
            <p class="quest__foes" data-shop-note></p>
          </div>
          <button type="button" class="btn btn--gold quest__go" data-go-shop>Ver</button>
        </div>
      </section>

      <section class="card" aria-label="Atributos">
        <h2 class="card__title">Atributos</h2>
        <dl class="stats" data-stats></dl>
      </section>

      <section class="card" aria-label="Salvamento">
        <div class="quest__row">
          <span class="quest__icon">${ICONS.disk}</span>
          <div>
            <h2 class="quest__title">Salvamento</h2>
            <p class="quest__foes">Seu progresso fica só neste navegador. Guarde uma cópia em arquivo de vez em quando.</p>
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

  // O mago v3 parado no Bosque, no trecho da próxima batalha
  mountMiniScene(root.querySelector<HTMLCanvasElement>('[data-hero-scene]')!, {
    phase: scenePhase(save.completedBattles),
    mageX: 150,
    outfit: mageOutfit(save.completedBattles),
    // Aproxima no mago: recorte de 192×108 (mesma proporção da cena), com ele um pouco à esquerda
    view: { x: 70, y: 66, w: 192, h: 108 },
  });

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const levelEl = q('[data-level]');
  const xpNumbers = q('[data-xp-numbers]');
  const xpBar = q('[data-xp-bar]');
  const xpFill = q('[data-xp-fill]');
  const xpTotal = q('[data-xp-total]');
  const statsEl = q('[data-stats]');
  const questEl = q('[data-quest]');
  const focusEl = q('[data-focus]');
  const goldEl = q('[data-gold]');
  wireSoundToggle(root, storage);
  const goalsEl = q('[data-goals]');
  const shopNote = q('[data-shop-note]');
  const wishesNote = q('[data-wishes-note]');
  const journalEl = q('[data-journal]');
  const importFile = q<HTMLInputElement>('[data-import-file]');
  const toast = q('[data-toast]');
  let toastTimer: number | undefined;

  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('toast--show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('toast--show'), 2600);
  }

  function render(): void {
    const progress = levelFromTotalXp(save.totalXp);
    const attrs = mageAttributes(progress.level, save.completedBattles);
    const pct = (progress.xpIntoLevel / progress.xpForNext) * 100;

    levelEl.textContent = String(progress.level);
    xpNumbers.textContent = `${progress.xpIntoLevel} / ${progress.xpForNext}`;
    xpFill.style.transform = `scaleX(${pct / 100})`;
    xpBar.setAttribute('aria-valuemax', String(progress.xpForNext));
    xpBar.setAttribute('aria-valuenow', String(progress.xpIntoLevel));
    xpTotal.textContent = `${save.totalXp.toLocaleString('pt-BR')} XP acumulado`;
    goldEl.textContent = save.gold.toLocaleString('pt-BR');

    const now = Date.now();
    const active = save.activePomodoro;
    const todayMinutes = save.focusMinutesByDay[dayKey(now)] ?? 0;
    let status: string;
    let button: string;
    if (active && isComplete(active, now)) {
      status = 'Pomodoro concluído! Toque para receber a recompensa.';
      button = 'Receber';
    } else if (active) {
      status = `Em andamento: faltam ${formatClock(remainingMs(active, now))}${isRunning(active) ? '' : ' (pausado)'}.`;
      button = 'Continuar';
    } else {
      status = `Hoje: ${todayMinutes} min de foco.`;
      button = 'Focar';
    }
    focusEl.innerHTML = `
      <p class="eyebrow">Foco</p>
      <div class="quest__row">
        <span class="quest__icon">${ICONS.tomato}</span>
        <div>
          <h2 class="quest__title">Pomodoro</h2>
          <p class="quest__foes">${status}</p>
        </div>
        <button type="button" class="btn btn--primary quest__go" data-go-focus>${button}</button>
      </div>`;

    const today = todaySummary(save, now);
    goalsEl.innerHTML = `
      <p class="eyebrow">Tarefas e metas</p>
      <div class="quest__row">
        <span class="quest__icon">${ICONS.scroll}</span>
        <div>
          <h2 class="quest__title">Objetivos</h2>
          <p class="quest__foes">${
            today.total
              ? `Hoje: ${today.done} de ${today.total} concluídas.`
              : 'Dia, semana, mês, ano e vida.'
          }</p>
        </div>
        <button type="button" class="btn btn--primary quest__go" data-go-goals>Abrir</button>
      </div>`;

    const wishesDone = save.wishes.filter((w) => w.doneAt !== null).length;
    const wishesPending = save.wishes.length - wishesDone;
    wishesNote.textContent = save.wishes.length
      ? `${wishesPending} na lista · ${wishesDone} conquistado${wishesDone === 1 ? '' : 's'}.`
      : 'Celular novo, um livro, uma viagem…';

    const spellNote = save.ownedSpells.length
      ? ` · ${save.ownedSpells.length} de ${SHOP_SPELL_IDS.length} magias`
      : spellShopOpen(levelFromTotalXp(save.totalXp).level, save.completedBattles) ? ' · magias à venda!' : '';
    shopNote.textContent = save.ownedSkills.length || save.ownedSpells.length
      ? `Você tem ${save.ownedSkills.length} de ${TECHNIQUE_IDS.length} técnicas${spellNote}.`
      : `Gaste seu ouro em técnicas para a batalha${spellNote ? ' e em magias' : ''}.`;

    statsEl.innerHTML = (Object.keys(ATTRIBUTE_LABELS) as (keyof Attributes)[])
      .map(
        (key) => `
        <div class="stat">
          <dt>${STAT_ICONS[key] ?? ''}${ATTRIBUTE_LABELS[key]}</dt>
          <dd>${formatNumber(attrs[key])}</dd>
        </div>`,
      )
      .join('');

    const fresh = pendingDiary(progress.level, save.seenStory, save.completedBattles).length;
    const readable = readableEntries(progress.level, save.seenStory).length;
    journalEl.classList.toggle('journal-card--new', fresh > 0);
    journalEl.innerHTML = `
      <p class="eyebrow">${fresh > 0 ? 'Página nova' : 'História'}</p>
      <div class="quest__row">
        <span class="quest__icon">${ICONS.book}</span>
        <div>
          <h2 class="quest__title">Diário</h2>
          <p class="quest__foes">${
            fresh > 0
              ? fresh === 1 ? 'Há uma página nova no seu diário.' : `Há ${fresh} páginas novas no seu diário.`
              : readable > 0 ? 'Releia o que já aconteceu.' : 'A história começa na sua próxima batalha.'
          }</p>
        </div>
        <button type="button" class="btn ${fresh > 0 ? 'btn--gold' : 'btn--secondary'} quest__go" data-go-journal>${fresh > 0 ? 'Ler' : 'Abrir'}</button>
      </div>`;

    const battle = nextBattle(save.completedBattles);
    if (battle) {
      const foes = describeEnemies(battle);
      const open = isUnlocked(battle, levelFromTotalXp(save.totalXp).level);
      const region = regionOf(battle);
      questEl.innerHTML = `
        <p class="eyebrow">${region.name} · Batalha ${battle.number} de ${region.total}</p>
        <div class="quest__row">
          <span class="quest__icon quest__icon--foe">${enemyArt(battle.enemies[0])}</span>
          <div>
            <h2 class="quest__title">${battle.title}</h2>
            <p class="quest__foes">${open ? `Inimigos: ${foes}` : `${battle.waiting ?? ''} Você ainda não está pronto (nível ${battle.minLevel}).`.trim()}</p>
          </div>
          ${
            open
              ? `<button type="button" class="btn btn--primary quest__go" data-fight="${battle.id}">Lutar</button>`
              : `<button type="button" class="btn btn--secondary quest__go" disabled>Nível ${battle.minLevel}</button>`
          }
        </div>`;
    } else {
      questEl.innerHTML = `
        <p class="eyebrow">${REGION2_NAME}</p>
        <h2 class="quest__title">Candeia dorme</h2>
        <p class="quest__foes">Você devolveu a coroa. O caminho continua numa próxima região.</p>`;
    }
  }

  questEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-fight]');
    if (btn?.dataset.fight) nav.onFight(btn.dataset.fight);
  });

  focusEl.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-go-focus]')) nav.onFocus();
  });

  goalsEl.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-go-goals]')) nav.onGoals();
  });

  q('[data-go-shop]').addEventListener('click', () => nav.onShop());
  q('[data-go-wishes]').addEventListener('click', () => nav.onWishes());
  journalEl.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-go-journal]')) nav.onJournal();
  });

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
    save = imported;
    writeSave(storage, save);
    render();
    showToast('Progresso importado.');
  });

  if (SHOW_TEST_TOOLS) {
    root.querySelector('[data-add-xp]')?.addEventListener('click', () => {
      save = loadSave(storage);
      const before = levelFromTotalXp(save.totalXp).level;
      save = { ...save, totalXp: save.totalXp + TEST_XP_GRANT };
      writeSave(storage, save);
      render();
      const after = levelFromTotalXp(save.totalXp).level;
      if (after > before) showToast(`Subiu para o nível ${after}!`);
    });

    root.querySelector('[data-reset]')?.addEventListener('click', () => {
      if (!window.confirm('Zerar todo o progresso (XP, ouro, batalhas, Pomodoros, objetivos, técnicas e desejos)?')) return;
      save = newSave();
      writeSave(storage, save);
      render();
      showToast('Progresso zerado.');
    });
  }

  render();
}

function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
