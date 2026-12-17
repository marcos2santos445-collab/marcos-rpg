/**
 * Tela de Objetivos, com um seletor no topo (17/12/2026): Hábitos | Objetivos.
 * Objetivos tem as abas Hoje, Semana, Mês, Ano e Vida. Criar abre num cartão que sobe de baixo.
 * A lógica (recompensas, teto, contadores) fica em productivity/goals.ts e productivity/habits.ts.
 */
import { GOALS, HABITS } from '../core/balance';
import { levelFromTotalXp } from '../game/progression/xp';
import {
  bigGoalXpThisWeek,
  DIFFICULTIES,
  HORIZONS,
  addEntry,
  addGoal,
  baseReward,
  changeCount,
  completeGoal,
  deleteGoal,
  doneOnDay,
  findDuplicate,
  moveToToday,
  pendingSince,
  plannedFor,
  shiftDay,
  goalXpToday,
  newGoal,
  normalizeName,
  removeEntry,
  sortedEntries,
  uncompleteGoal,
  unnamedCount,
  updateEntry,
  visibleGoals,
  type GoalEntry,
  type Difficulty,
  type Goal,
  type GoalReward,
  type Horizon,
} from '../productivity/goals';
import { dayKey } from '../productivity/pomodoro';
import {
  EVERY_DAY,
  WEEKDAYS,
  addHabit,
  checkHabit,
  daysLabel,
  deleteHabit,
  doneOn,
  habitXpToday,
  habitsForToday,
  habitsNotToday,
  newHabit,
  nextReward,
  streak,
  uncheckHabit,
  type Habit,
  type HabitReward,
} from '../productivity/habits';
import { loadSave, writeSave, type KeyValueStorage, type SaveData } from '../storage/save';
import { ICONS, escapeHtml } from './art';

/** Dificuldade sugerida ao abrir cada aba (dá para trocar). */
const DEFAULT_DIFFICULTY: Record<Horizon, Difficulty> = {
  dia: 'simples',
  semana: 'media',
  mes: 'dificil',
  ano: 'epico',
  vida: 'epico',
};

const EMPTY_TEXT: Record<Horizon, string> = {
  dia: 'Nenhuma tarefa para hoje. O que você quer resolver?',
  semana: 'Nenhum objetivo para esta semana ainda.',
  mes: 'Nenhum objetivo para este mês ainda.',
  ano: 'Quais são as metas do ano?',
  vida: 'Metas grandes, como “Assistir 1.000 filmes”. Marque “Contador” para acompanhar o número.',
};

/** Complemento do botão "+ Novo objetivo …" em cada aba. */
const NEW_LABEL: Record<Horizon, string> = {
  dia: 'para hoje',
  semana: 'da semana',
  mes: 'do mês',
  ano: 'do ano',
  vida: 'de vida',
};

const PERIOD_HINT: Record<Horizon, string> = {
  dia: 'Concluídos somem amanhã; pendentes continuam aqui.',
  semana: 'A semana vai de segunda a domingo.',
  mes: 'Concluídos somem quando o mês vira.',
  ano: 'Concluídos somem quando o ano vira.',
  vida: 'Contadores com meta de 10 ou mais pagam em 10, 25, 50 e 75%; todos pagam o prêmio cheio em 100%.',
};

/** Última aba aberta (fica enquanto o app estiver aberto). */
let currentTab: Horizon = 'dia';
/** Dia mostrado na aba Hoje, em dias a partir de hoje (−1 = ontem, 1 = amanhã). */
let viewOffset = 0;
const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** "Hoje · qua 17/12", "Amanhã · qui 18/12", "seg 15/12". */
function dayTitle(offset: number, now: number): { name: string; date: string } {
  const d = new Date(shiftDay(now, offset));
  const date = `${WEEKDAY_SHORT[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  const name = offset === 0 ? 'Hoje' : offset === 1 ? 'Amanhã' : offset === -1 ? 'Ontem' : '';
  return { name, date };
}

/** Parte aberta no seletor do topo (também fica enquanto o app estiver aberto). */
let currentSection: 'habitos' | 'objetivos' = 'habitos';
/** Contadores com a lista aberta. */
const openLists = new Set<string>();

/** AAAA-MM-DD → DD/MM/AAAA */
function formatDay(day: string): string {
  const [y, m, d] = day.split('-');
  return `${d}/${m}/${y}`;
}

export interface GoalsNav {
  onExit(): void;
}

export function mountGoals(root: HTMLElement, storage: KeyValueStorage, nav: GoalsNav): void {
  let save = loadSave(storage);
  viewOffset = 0; // ao abrir a tela, sempre hoje
  let difficulty: Difficulty = DEFAULT_DIFFICULTY[currentTab];
  let isCounter = false;

  root.innerHTML = `
    <main class="goals">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Mago</button>
        <span class="eyebrow">Objetivos</span>
      </header>

      <div class="segmented" role="tablist" aria-label="O que ver">
        <button type="button" role="tab" class="segmented__btn" data-section="habitos">Hábitos</button>
        <button type="button" role="tab" class="segmented__btn" data-section="objetivos">Objetivos</button>
      </div>

      <section class="habits-view" aria-label="Hábitos" data-habits></section>

      <div class="objectives-view" data-objectives>
      <nav class="tabs" role="tablist" aria-label="Horizonte">
        ${HORIZONS.map(
          (h) => `<button type="button" role="tab" class="tab" data-tab="${h.id}">${h.label}</button>`,
        ).join('')}
      </nav>

      <div class="day-nav" data-day-nav></div>
      <p class="goals__cap" data-cap></p>

      <button type="button" class="btn btn--primary goals__new" data-new-goal></button>

      <section class="goal-list" aria-live="polite" data-list></section>
      <p class="focus__note" data-hint></p>
      </div>

      <dialog class="sheet" aria-labelledby="goal-sheet-title" data-goal-sheet>
       <div class="sheet__inner">
        <div class="sheet__head">
          <h2 id="goal-sheet-title" class="sheet__title" data-goal-sheet-title>Novo objetivo</h2>
          <button type="button" class="link-btn" data-sheet-close>Fechar</button>
        </div>
      <form class="goal-form" data-form autocomplete="off">
        <label class="sr-only" for="goal-title">Novo objetivo</label>
        <input id="goal-title" class="field" name="title" maxlength="${GOALS.maxTitleLength}"
               placeholder="Novo objetivo…" required />
        <div class="chips" role="radiogroup" aria-label="Dificuldade" data-difficulty></div>
        <div class="goal-form__row">
          <label class="check">
            <input type="checkbox" data-counter />
            <span>Contador</span>
          </label>
          <label class="goal-form__target" data-target-wrap hidden>
            <span>Meta</span>
            <input class="field field--num" type="number" inputmode="numeric" min="2"
                   max="${GOALS.maxCounterTarget}" step="1" value="100" data-target />
          </label>
          <button type="submit" class="btn btn--primary goal-form__add">Adicionar</button>
        </div>
        <p class="goal-form__error" role="alert" data-error></p>
      </form>
       </div>
      </dialog>

      <dialog class="sheet" aria-labelledby="habit-sheet-title" data-habit-sheet>
       <div class="sheet__inner">
        <div class="sheet__head">
          <h2 id="habit-sheet-title" class="sheet__title">Novo hábito</h2>
          <button type="button" class="link-btn" data-sheet-close>Fechar</button>
        </div>
        <div data-habit-sheet-body></div>
       </div>
      </dialog>

      <div class="toast" role="status" aria-live="polite" data-toast></div>

      <dialog class="entry-dialog" aria-labelledby="entry-title" data-dialog>
        <form class="entry-form" data-entry-form novalidate>
          <h2 id="entry-title" class="entry-form__title" data-dialog-title>Registrar</h2>
          <p class="entry-form__goal" data-dialog-goal></p>
          <label class="entry-form__field">
            <span>Nome</span>
            <input class="field" name="name" maxlength="${GOALS.maxEntryNameLength}" autocomplete="off"
                   placeholder="Ex.: Cidade de Deus" />
          </label>
          <label class="entry-form__field">
            <span>Data</span>
            <input class="field" type="date" name="date" />
          </label>
          <div class="entry-form__field">
            <span id="entry-rating">Nota <small>(opcional)</small></span>
            <div class="stars" role="radiogroup" aria-labelledby="entry-rating" data-stars>
              ${[1, 2, 3, 4, 5]
                .map((n) => `<button type="button" class="star" role="radio" aria-checked="false" data-star="${n}"
                                aria-label="${n} de 5">${ICONS.star}</button>`)
                .join('')}
            </div>
          </div>
          <label class="entry-form__field">
            <span>Comentário <small>(opcional)</small></span>
            <textarea class="field" name="comment" rows="3" maxlength="${GOALS.maxEntryCommentLength}"></textarea>
          </label>
          <p class="focus__warn" data-dup hidden></p>
          <p class="goal-form__error" role="alert" data-entry-error></p>
          <div class="entry-form__actions">
            <button type="submit" class="btn btn--primary" data-save>Registrar</button>
            <button type="button" class="btn btn--secondary" data-noname>+1 sem nome</button>
            <button type="button" class="btn btn--ghost" data-cancel>Cancelar</button>
          </div>
        </form>
      </dialog>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const tabsEl = q('.tabs');
  const capEl = q('[data-cap]');
  const form = q<HTMLFormElement>('[data-form]');
  const titleInput = q<HTMLInputElement>('#goal-title');
  const chipsEl = q('[data-difficulty]');
  const counterBox = q<HTMLInputElement>('[data-counter]');
  const targetWrap = q('[data-target-wrap]');
  const targetInput = q<HTMLInputElement>('[data-target]');
  const errorEl = q('[data-error]');
  const listEl = q('[data-list]');
  const hintEl = q('[data-hint]');
  const habitsEl = q('[data-habits]');
  const objectivesEl = q('[data-objectives]');
  const sectionEl = q('.segmented');
  const newGoalBtn = q<HTMLButtonElement>('[data-new-goal]');
  const dayNavEl = q('[data-day-nav]');
  const goalSheet = q<HTMLDialogElement>('[data-goal-sheet]');
  const goalSheetTitle = q('[data-goal-sheet-title]');
  const habitSheet = q<HTMLDialogElement>('[data-habit-sheet]');
  const habitSheetBody = q('[data-habit-sheet-body]');
  /** Campos do cartão de hábito novo (mantidos ao trocar os dias). */
  let habitDays = new Set<number>(EVERY_DAY);
  let habitTitle = '';
  let habitError = '';
  const toast = q('[data-toast]');
  const dialog = q<HTMLDialogElement>('[data-dialog]');
  const entryForm = q<HTMLFormElement>('[data-entry-form]');
  const dialogTitle = q('[data-dialog-title]');
  const dialogGoal = q('[data-dialog-goal]');
  const starsEl = q('[data-stars]');
  const dupEl = q('[data-dup]');
  const entryError = q('[data-entry-error]');
  const saveBtn = q<HTMLButtonElement>('[data-save]');
  const noNameBtn = q<HTMLButtonElement>('[data-noname]');
  const field = (name: string) => entryForm.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
  let toastTimer: number | undefined;
  /** O que a janela de registro está fazendo agora. */
  let dialogState: { goalId: string; entryId: string | null; rating: number | null; dupOk: boolean } | null = null;

  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('toast--show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('toast--show'), 2800);
  }

  /** Grava, redesenha e avisa a recompensa (e se subiu de nível). */
  function commit(next: SaveData, rewards: GoalReward[] = []): void {
    const before = levelFromTotalXp(save.totalXp).level;
    save = next;
    writeSave(storage, save);
    render();
    const after = levelFromTotalXp(save.totalXp).level;
    const xp = rewards.reduce((s, r) => s + r.xp, 0);
    const gold = rewards.reduce((s, r) => s + r.gold, 0);
    const milestone = rewards.at(-1)?.milestone;
    // Ano e Vida têm teto semanal (junto com Desejos); as outras abas, teto diário.
    const weekly = GOALS.weeklyCappedHorizons.includes(currentTab);
    if (after > before) showToast(`Subiu para o nível ${after}!`);
    else if (rewards.length && xp === 0) showToast(`Concluído! Limite de XP ${weekly ? 'da semana (Ano, Vida e Desejos)' : 'do dia'} já atingido.`);
    else if (xp > 0) {
      const prefix = milestone && milestone < 100 ? `Marco de ${milestone}%! ` : '';
      const capped = rewards.some((r) => r.capped) ? (weekly ? ' (limite da semana)' : ' (limite do dia)') : '';
      showToast(`${prefix}+${xp} XP · +${gold} ouro${capped}`);
    }
  }

  function renderChips(): void {
    chipsEl.innerHTML = DIFFICULTIES.map((d) => {
      const r = baseReward(d.id);
      const on = d.id === difficulty;
      return `<button type="button" role="radio" aria-checked="${on}" class="chip${on ? ' is-on' : ''}"
                data-diff="${d.id}">${d.label}<small>${r.xp} XP</small></button>`;
    }).join('');
  }

  function rewardText(goal: Goal): string {
    const r = baseReward(goal.difficulty);
    const label = DIFFICULTIES.find((d) => d.id === goal.difficulty)!.label;
    return `${label} · ${r.xp} XP · ${r.gold} ouro`;
  }

  /** Tarefa planejada (não dá para marcar ainda) ou do histórico (só para ver). */
  function dayGoalItem(goal: Goal, mode: 'future' | 'past'): string {
    const title = escapeHtml(goal.title);
    if (mode === 'past') {
      const at = new Date(goal.doneAt!).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return `
        <article class="goal is-done goal--history">
          <span class="goal__check" aria-hidden="true">${ICONS.check}</span>
          <div class="goal__body">
            <p class="goal__title">${title}</p>
            <p class="goal__meta">Concluída às ${at}${goal.paid ? ` · +${goal.paid.xp} XP · +${goal.paid.gold} ouro` : ''}</p>
          </div>
        </article>`;
    }
    return `
      <article class="goal goal--planned">
        <span class="goal__check goal__check--planned" aria-hidden="true"></span>
        <div class="goal__body">
          <p class="goal__title">${title}</p>
          <p class="goal__meta">${rewardText(goal)}</p>
          <button type="button" class="link-btn goal__move" data-move-today="${goal.id}">Trazer para hoje</button>
        </div>
        <button type="button" class="goal__del" data-del="${goal.id}" aria-label="Apagar “${title}”">×</button>
      </article>`;
  }

  function goalItem(goal: Goal): string {
    const title = escapeHtml(goal.title);
    const done = goal.doneAt !== null;
    const remove = `<button type="button" class="goal__del" data-del="${goal.id}"
                      aria-label="Apagar “${title}”">×</button>`;
    const since = pendingSince(goal, Date.now());
    const sinceText = since ? ` · desde ${since.slice(8, 10)}/${since.slice(5, 7)}` : '';

    if (goal.target === null) {
      return `
        <article class="goal${done ? ' is-done' : ''}">
          <button type="button" class="goal__check" role="checkbox" aria-checked="${done}"
                  data-toggle="${goal.id}" aria-label="${done ? 'Desmarcar' : 'Concluir'} “${title}”">
            ${done ? ICONS.check : ''}
          </button>
          <div class="goal__body">
            <p class="goal__title">${title}</p>
            <p class="goal__meta">${rewardText(goal)}${sinceText}</p>
          </div>
          ${remove}
        </article>`;
    }

    const pct = Math.min(100, (goal.count / goal.target) * 100);
    const marks = GOALS.counterMilestones
      .filter((m) => m < 100)
      .map((m) => `<span class="goal__mark${goal.milestonesPaid.includes(m) ? ' is-paid' : ''}" style="left:${m}%"></span>`)
      .join('');
    return `
      <article class="goal goal--counter${done ? ' is-done' : ''}">
        <div class="goal__body">
          <p class="goal__title">${title}</p>
          <p class="goal__meta">${rewardText(goal)} ao completar</p>
          <div class="goal__track" role="progressbar" aria-label="Progresso de “${title}”"
               aria-valuemin="0" aria-valuemax="${goal.target}" aria-valuenow="${goal.count}">
            <div class="goal__fill" style="transform:scaleX(${pct / 100})"></div>
            ${marks}
          </div>
          <div class="goal__counter">
            <strong class="goal__count">${goal.count.toLocaleString('pt-BR')} / ${goal.target.toLocaleString('pt-BR')}</strong>
            <button type="button" class="btn btn--ghost goal__step" data-step="-1" data-id="${goal.id}"
                    aria-label="Menos 1 sem nome" ${unnamedCount(goal) === 0 ? 'disabled' : ''}>−1</button>
            <button type="button" class="btn btn--secondary goal__step" data-step="many" data-id="${goal.id}"
                    aria-label="Somar vários" ${done ? 'disabled' : ''}>+…</button>
            <button type="button" class="btn btn--primary goal__step" data-add-entry="${goal.id}"
                    aria-label="Registrar mais 1" ${done ? 'disabled' : ''}>+1</button>
          </div>
          <p class="goal__next">${nextMilestoneText(goal)}</p>
          ${entriesBlock(goal)}
        </div>
        ${remove}
      </article>`;
  }

  function entryItem(goalId: string, e: GoalEntry): string {
    const name = escapeHtml(e.name);
    const rating = e.rating ? `<span class="entry__rating">${ICONS.star}${e.rating}</span>` : '';
    const comment = e.comment ? `<span class="entry__comment">${escapeHtml(e.comment)}</span>` : '';
    return `
      <li class="entry" data-name="${escapeHtml(normalizeName(e.name))}">
        <button type="button" class="entry__main" data-edit-entry="${e.id}" data-goal="${goalId}"
                aria-label="Editar “${name}”">
          <span class="entry__name">${name}</span>
          <span class="entry__meta">${formatDay(e.date)}${rating}</span>
          ${comment}
        </button>
        <button type="button" class="goal__del" data-del-entry="${e.id}" data-goal="${goalId}"
                aria-label="Apagar “${name}” da lista">×</button>
      </li>`;
  }

  function entriesBlock(goal: Goal): string {
    if (goal.target === null) return '';
    const open = openLists.has(goal.id);
    const named = goal.entries.length;
    const toggle = `<button type="button" class="link-btn entries__toggle" data-list-toggle="${goal.id}"
                      aria-expanded="${open}">${open ? '▾' : '▸'} Lista (${named})</button>`;
    if (!open) return toggle;
    const unnamed = unnamedCount(goal);
    const search =
      named > 5
        ? `<input class="field entries__search" type="search" placeholder="Buscar na lista…"
                  aria-label="Buscar na lista" data-search="${goal.id}" />`
        : '';
    const items = sortedEntries(goal).map((e) => entryItem(goal.id, e)).join('');
    return `
      ${toggle}
      <div class="entries">
        ${search}
        ${named ? `<ul class="entries__list">${items}</ul>` : '<p class="entries__empty">Nenhum item com nome ainda. Toque em +1 para registrar.</p>'}
        ${unnamed ? `<p class="entries__unnamed">+ ${unnamed.toLocaleString('pt-BR')} sem nome</p>` : ''}
      </div>`;
  }

  // ---------------------------------------------------------- janela de registro
  function paintStars(): void {
    const rating = dialogState?.rating ?? null;
    for (const btn of starsEl.querySelectorAll<HTMLElement>('[data-star]')) {
      const on = rating !== null && Number(btn.dataset.star) <= rating;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-checked', String(Number(btn.dataset.star) === rating));
    }
  }

  function openEntryDialog(goalId: string, entryId: string | null): void {
    const goal = save.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const entry = entryId ? goal.entries.find((e) => e.id === entryId) : undefined;
    dialogState = { goalId, entryId: entry?.id ?? null, rating: entry?.rating ?? null, dupOk: false };
    dialogTitle.textContent = entry ? 'Editar item' : 'Registrar +1';
    dialogGoal.textContent = goal.title;
    field('name').value = entry?.name ?? '';
    field('date').value = entry?.date ?? dayKey(Date.now());
    field('comment').value = entry?.comment ?? '';
    saveBtn.textContent = entry ? 'Salvar' : 'Registrar';
    noNameBtn.hidden = Boolean(entry);
    dupEl.hidden = true;
    entryError.textContent = '';
    paintStars();
    dialog.showModal();
    field('name').focus();
  }

  function closeEntryDialog(): void {
    dialogState = null;
    if (dialog.open) dialog.close();
  }

  function nextMilestoneText(goal: Goal): string {
    if (goal.target === null || goal.doneAt !== null) return 'Meta completa!';
    const next = GOALS.counterMilestones.find((m) => !goal.milestonesPaid.includes(m));
    if (next === undefined) return '';
    const at = Math.ceil((next * goal.target) / 100);
    const share = next === 100 ? 'recompensa cheia' : `+${Math.round(baseReward(goal.difficulty).xp * GOALS.counterMilestoneShare)} XP`;
    return `Próximo marco: ${next}% (${at.toLocaleString('pt-BR')}) · ${share}`;
  }

  // ---------------------------------------------------------- hábitos (só no Hoje)
  function habitItem(habit: Habit, now: number): string {
    const title = escapeHtml(habit.title);
    const done = doneOn(habit, dayKey(now));
    const s = streak(habit, now);
    const paid = habit.log.at(-1);
    const reward = nextReward(habit);
    const top = done && paid ? `Feito hoje · +${paid.xp} XP · +${paid.gold} ouro` : `Vale ${reward.xp} XP · ${reward.gold} ouro`;
    const times = habit.log.length;
    const bottom = [
      daysLabel(habit),
      s > 1 ? `${s} seguidos` : '',
      times ? `feito ${times} ${times === 1 ? 'vez' : 'vezes'}` : 'novo',
    ].filter(Boolean).join(' · ');
    return `
      <article class="goal habit${done ? ' is-done' : ''}">
        <button type="button" class="goal__check" role="checkbox" aria-checked="${done}"
                data-habit-toggle="${habit.id}" aria-label="${done ? 'Desmarcar' : 'Feito hoje:'} “${title}”">
          ${done ? ICONS.check : ''}
        </button>
        <div class="goal__body">
          <p class="goal__title">${title}</p>
          <p class="goal__meta">${top}</p>
          <p class="habit__info">${bottom}</p>
        </div>
        <button type="button" class="goal__del" data-habit-del="${habit.id}" aria-label="Apagar o hábito “${title}”">×</button>
      </article>`;
  }

  function habitForm(): string {
    const all = habitDays.size === 7;
    const chip = (on: boolean, attr: string, label: string) =>
      `<button type="button" class="chip habit-day${on ? ' is-on' : ''}" aria-pressed="${on}" ${attr}>${label}</button>`;
    return `
      <form class="habit-form" data-habit-form autocomplete="off">
        <label class="sr-only" for="habit-title">Novo hábito</label>
        <input id="habit-title" class="field" maxlength="${HABITS.maxTitleLength}" placeholder="Ex.: Beber 2 litros de água"
               value="${escapeHtml(habitTitle)}" data-habit-title />
        <div class="habit-days" role="group" aria-label="Dias">
          ${chip(all, 'data-habit-all', 'Todo dia')}
          ${WEEKDAYS.map((w) => chip(habitDays.has(w.id), `data-habit-day="${w.id}"`, w.short)).join('')}
        </div>
        <p class="goal-form__error" role="alert">${escapeHtml(habitError)}</p>
        <div class="habit-form__actions">
          <button type="submit" class="btn btn--primary">Criar hábito</button>
          <button type="button" class="btn btn--ghost" data-habit-cancel>Cancelar</button>
        </div>
      </form>`;
  }

  function renderHabitSheet(): void {
    habitSheetBody.innerHTML = habitForm();
  }

  function renderHabits(now: number): void {
    const today = habitsForToday(save.habits, now);
    const other = habitsNotToday(save.habits, now);
    const doneCount = today.filter((h) => doneOn(h, dayKey(now))).length;
    habitsEl.innerHTML = `
      <p class="goals__cap">XP de hábitos hoje: ${habitXpToday(save, now)} / ${HABITS.dailyXpCap}</p>
      <button type="button" class="btn btn--primary goals__new" data-habit-new>+ Novo hábito</button>
      ${
        save.habits.length
          ? ''
          : `<div class="goal-empty">${ICONS.check}<p>O que você quer fazer todo dia (ou em alguns dias da semana)? As primeiras vezes valem mais.</p></div>`
      }
      ${
        today.length
          ? `<h2 class="habits__group">Hoje <small>${doneCount} de ${today.length}</small></h2>
             <div class="goal-list">${today.map((h) => habitItem(h, now)).join('')}</div>`
          : save.habits.length
            ? '<p class="habits__empty">Nenhum hábito para hoje.</p>'
            : ''
      }
      ${
        other.length
          ? `<h2 class="habits__group">Outros dias</h2>
             <div class="goal-list">${other.map(otherHabitItem).join('')}</div>`
          : ''
      }
      ${save.habits.length ? '<p class="focus__note">As 21 primeiras vezes valem mais; depois a recompensa cai até a 66ª e fica fixa.</p>' : ''}`;
  }

  /** Hábito que não vale hoje: só para ver e apagar. */
  function otherHabitItem(habit: Habit): string {
    const title = escapeHtml(habit.title);
    const times = habit.log.length;
    return `
      <article class="goal habit habit--off">
        <div class="goal__body">
          <p class="goal__title">${title}</p>
          <p class="habit__info">${daysLabel(habit)} · ${times ? `feito ${times} ${times === 1 ? 'vez' : 'vezes'}` : 'novo'}</p>
        </div>
        <button type="button" class="goal__del" data-habit-del="${habit.id}" aria-label="Apagar o hábito “${title}”">×</button>
      </article>`;
  }

  function habitToast(reward: HabitReward, levelBefore: number): void {
    const after = levelFromTotalXp(save.totalXp).level;
    if (after > levelBefore) showToast(`Subiu para o nível ${after}!`);
    else if (reward.xp === 0 && reward.capped) showToast('Feito! Limite de XP de hábitos de hoje já atingido.');
    else if (reward.xp > 0) showToast(`+${reward.xp} XP · +${reward.gold} ouro${reward.capped ? ' (limite de hábitos do dia)' : ''}`);
  }

  /** "Novo objetivo para hoje", "Nova tarefa para amanhã", "Nova tarefa para sex 19/12"… */
  function newGoalLabel(): string {
    if (currentTab !== 'dia' || viewOffset <= 0) return `Novo objetivo ${NEW_LABEL[currentTab]}`;
    return viewOffset === 1 ? 'Nova tarefa para amanhã' : `Nova tarefa para ${dayTitle(viewOffset, Date.now()).date}`;
  }

  function render(): void {
    const now = Date.now();
    for (const btn of sectionEl.querySelectorAll<HTMLElement>('[data-section]')) {
      const on = btn.dataset.section === currentSection;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', String(on));
    }
    habitsEl.hidden = currentSection !== 'habitos';
    objectivesEl.hidden = currentSection !== 'objetivos';
    if (currentSection === 'habitos') renderHabits(now);
    const isDay = currentTab === 'dia';
    const viewDay = dayKey(shiftDay(now, isDay ? viewOffset : 0));
    const mode = !isDay || viewOffset === 0 ? 'today' : viewOffset > 0 ? 'future' : 'past';
    newGoalBtn.textContent = `+ ${newGoalLabel()}`;
    newGoalBtn.hidden = mode === 'past';
    dayNavEl.hidden = !isDay;
    if (isDay) {
      const t = dayTitle(viewOffset, now);
      dayNavEl.innerHTML = `
        <button type="button" class="day-nav__arrow" data-day-shift="-1" aria-label="Dia anterior">‹</button>
        <button type="button" class="day-nav__label" data-day-today ${viewOffset === 0 ? 'disabled' : ''}
                aria-label="${viewOffset === 0 ? 'Hoje' : 'Voltar para hoje'}">
          ${t.name ? `<strong>${t.name}</strong>` : ''}<span>${t.date}</span>
          ${viewOffset === 0 ? '' : '<small>toque para voltar a hoje</small>'}
        </button>
        <button type="button" class="day-nav__arrow" data-day-shift="1" aria-label="Próximo dia">›</button>`;
    }

    for (const btn of tabsEl.querySelectorAll<HTMLElement>('[data-tab]')) {
      const on = btn.dataset.tab === currentTab;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', String(on));
    }

    const usedToday = goalXpToday(save, now);
    capEl.textContent = mode === 'past'
      ? `XP de objetivos nesse dia: ${save.goalXpByDay[viewDay] ?? 0} / ${GOALS.dailyXpCap}`
      : mode === 'future'
        ? 'Planejando: as tarefas aparecem em Hoje quando o dia chegar.'
        : GOALS.cappedHorizons.includes(currentTab)
      ? `XP de objetivos hoje: ${usedToday} / ${GOALS.dailyXpCap}`
      : `XP de Ano, Vida e Desejos nesta semana: ${bigGoalXpThisWeek(save, now)} / ${GOALS.weeklyXpCap}`;

    renderChips();
    targetWrap.hidden = !isCounter;

    if (mode === 'future' || mode === 'past') {
      const list = mode === 'future' ? plannedFor(save.goals, viewDay) : doneOnDay(save.goals, viewDay);
      listEl.innerHTML = list.length
        ? list.map((g) => dayGoalItem(g, mode)).join('')
        : `<div class="goal-empty">${ICONS.scroll}<p>${
            mode === 'future' ? 'Nada planejado para esse dia ainda.' : 'Nenhuma tarefa concluída nesse dia.'
          }</p></div>`;
      hintEl.textContent =
        mode === 'future'
          ? 'Tarefas planejadas só podem ser marcadas no dia delas. Quer fazer antes? Use "Trazer para hoje".'
          : 'Histórico: o que você concluiu nesse dia. As pendentes continuam em Hoje.';
      return;
    }
    const list = visibleGoals(save.goals, currentTab, now);
    listEl.innerHTML = list.length
      ? list.map(goalItem).join('')
      : `<div class="goal-empty">${ICONS.scroll}<p>${EMPTY_TEXT[currentTab]}</p></div>`;
    hintEl.textContent = PERIOD_HINT[currentTab];
  }

  // ---------------------------------------------------------- eventos
  q('[data-back]').addEventListener('click', () => nav.onExit());

  habitsEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const toggle = target.closest<HTMLElement>('[data-habit-toggle]');
    if (toggle) {
      const now = Date.now();
      const id = toggle.dataset.habitToggle!;
      const current = loadSave(storage);
      const habit = current.habits.find((h) => h.id === id);
      if (!habit) return;
      const levelBefore = levelFromTotalXp(current.totalXp).level;
      if (doneOn(habit, dayKey(now))) {
        commit(uncheckHabit(current, id, now));
      } else {
        const result = checkHabit(current, id, now);
        commit(result.save);
        habitToast(result.reward, levelBefore);
      }
      return;
    }
    const del = target.closest<HTMLElement>('[data-habit-del]');
    if (del) {
      const habit = save.habits.find((h) => h.id === del.dataset.habitDel);
      if (!habit) return;
      if (!window.confirm(`Apagar o hábito “${habit.title}”? O XP e o ouro já recebidos continuam com você.`)) return;
      commit(deleteHabit(loadSave(storage), habit.id));
      return;
    }
    if (target.closest('[data-habit-new]')) openSheet(habitSheet);
  });

  habitSheet.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-habit-cancel]')) return closeSheet(habitSheet);
    const all = target.closest('[data-habit-all]');
    const day = target.closest<HTMLElement>('[data-habit-day]');
    if (all || day) {
      habitTitle = habitSheet.querySelector<HTMLInputElement>('[data-habit-title]')?.value ?? habitTitle;
      if (all) habitDays = habitDays.size === 7 ? new Set() : new Set(EVERY_DAY);
      else {
        const d = Number(day!.dataset.habitDay);
        if (habitDays.has(d)) habitDays.delete(d);
        else habitDays.add(d);
      }
      renderHabitSheet();
    }
  });

  habitSheet.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = habitSheet.querySelector<HTMLInputElement>('[data-habit-title]');
    habitTitle = input?.value ?? '';
    try {
      const habit = newHabit({ id: makeId(), title: habitTitle, days: [...habitDays], now: Date.now() });
      closeSheet(habitSheet);
      commit(addHabit(loadSave(storage), habit));
      showToast('Hábito criado.');
    } catch (err) {
      habitError = (err as Error).message;
      renderHabitSheet();
      habitSheet.querySelector<HTMLInputElement>('[data-habit-title]')?.focus();
    }
  });

  // ---------------------------------------------------------- cartões que sobem de baixo
  function openSheet(sheet: HTMLDialogElement): void {
    if (sheet === habitSheet) {
      habitTitle = '';
      habitDays = new Set(EVERY_DAY);
      habitError = '';
      renderHabitSheet();
    } else {
      errorEl.textContent = '';
      goalSheetTitle.textContent = newGoalLabel();
    }
    sheet.showModal();
    sheet.querySelector<HTMLInputElement>('input.field')?.focus();
  }

  function closeSheet(sheet: HTMLDialogElement): void {
    if (sheet.open) sheet.close();
  }

  for (const sheet of [goalSheet, habitSheet]) {
    // Tocar fora do cartão (no fundo escuro) fecha.
    sheet.addEventListener('click', (event) => {
      if (event.target === sheet || (event.target as HTMLElement).closest('[data-sheet-close]')) closeSheet(sheet);
    });
  }

  newGoalBtn.addEventListener('click', () => openSheet(goalSheet));

  dayNavEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const shift = target.closest<HTMLElement>('[data-day-shift]');
    if (shift) viewOffset += Number(shift.dataset.dayShift);
    else if (target.closest('[data-day-today]')) viewOffset = 0;
    else return;
    render();
  });

  sectionEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-section]');
    const section = btn?.dataset.section as typeof currentSection | undefined;
    if (!section || section === currentSection) return;
    currentSection = section;
    render();
  });

  tabsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-tab]');
    if (!btn?.dataset.tab || btn.dataset.tab === currentTab) return;
    currentTab = btn.dataset.tab as Horizon;
    viewOffset = 0;
    difficulty = DEFAULT_DIFFICULTY[currentTab];
    errorEl.textContent = '';
    render();
  });

  chipsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-diff]');
    if (!btn?.dataset.diff) return;
    difficulty = btn.dataset.diff as Difficulty;
    renderChips();
  });

  counterBox.addEventListener('change', () => {
    isCounter = counterBox.checked;
    targetWrap.hidden = !isCounter;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const goal = newGoal({
        id: makeId(),
        horizon: currentTab,
        title: titleInput.value,
        difficulty,
        target: isCounter ? Number(targetInput.value) : null,
        plannedFor: currentTab === 'dia' && viewOffset > 0 ? dayKey(shiftDay(Date.now(), viewOffset)) : null,
        now: Date.now(),
      });
      errorEl.textContent = '';
      titleInput.value = '';
      closeSheet(goalSheet);
      commit(addGoal(loadSave(storage), goal));
    } catch (err) {
      errorEl.textContent = (err as Error).message;
    }
  });

  starsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-star]');
    if (!btn || !dialogState) return;
    const n = Number(btn.dataset.star);
    dialogState.rating = dialogState.rating === n ? null : n; // tocar de novo tira a nota
    paintStars();
  });

  field('name').addEventListener('input', () => {
    if (!dialogState) return;
    dialogState.dupOk = false;
    dupEl.hidden = true;
    saveBtn.textContent = dialogState.entryId ? 'Salvar' : 'Registrar';
  });

  entryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!dialogState) return;
    const now = Date.now();
    save = loadSave(storage);
    const goal = save.goals.find((g) => g.id === dialogState!.goalId);
    if (!goal) return closeEntryDialog();
    const input = {
      name: field('name').value,
      date: field('date').value,
      rating: dialogState.rating,
      comment: field('comment').value,
    };
    try {
      if (dialogState.entryId) {
        const next = updateEntry(save, goal.id, dialogState.entryId, input);
        closeEntryDialog();
        commit(next);
        showToast('Item atualizado.');
        return;
      }
      const dup = findDuplicate(goal, input.name);
      if (dup && !dialogState.dupOk) {
        dialogState.dupOk = true;
        dupEl.textContent = `Você já registrou “${dup.name}” em ${formatDay(dup.date)}. Contar de novo?`;
        dupEl.hidden = false;
        saveBtn.textContent = 'Contar de novo';
        return;
      }
      const { save: next, rewards } = addEntry(save, goal.id, { ...input, id: makeId() }, now);
      closeEntryDialog();
      commit(next, rewards);
      if (!rewards.length) showToast(`“${input.name.trim()}” registrado.`);
    } catch (err) {
      entryError.textContent = (err as Error).message;
    }
  });

  noNameBtn.addEventListener('click', () => {
    if (!dialogState) return;
    save = loadSave(storage);
    const { save: next, rewards } = changeCount(save, dialogState.goalId, 1, Date.now());
    closeEntryDialog();
    commit(next, rewards);
    if (!rewards.length) showToast('+1 registrado.');
  });

  q('[data-cancel]').addEventListener('click', closeEntryDialog);
  dialog.addEventListener('close', () => (dialogState = null));

  // Busca na lista: só esconde itens, sem redesenhar (não perde o foco).
  listEl.addEventListener('input', (event) => {
    const input = (event.target as HTMLElement).closest<HTMLInputElement>('[data-search]');
    if (!input) return;
    const term = normalizeName(input.value); // ignora acentos e maiúsculas
    const list = input.closest('.entries');
    for (const li of list?.querySelectorAll<HTMLElement>('.entry') ?? []) {
      li.hidden = Boolean(term) && !(li.dataset.name ?? '').includes(term);
    }
  });

  listEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const now = Date.now();
    save = loadSave(storage);

    const listToggle = target.closest<HTMLElement>('[data-list-toggle]');
    if (listToggle?.dataset.listToggle) {
      const id = listToggle.dataset.listToggle;
      if (openLists.has(id)) openLists.delete(id);
      else openLists.add(id);
      render();
      return;
    }

    const addBtn = target.closest<HTMLElement>('[data-add-entry]');
    if (addBtn?.dataset.addEntry) return openEntryDialog(addBtn.dataset.addEntry, null);

    const editBtn = target.closest<HTMLElement>('[data-edit-entry]');
    if (editBtn?.dataset.editEntry && editBtn.dataset.goal) {
      return openEntryDialog(editBtn.dataset.goal, editBtn.dataset.editEntry);
    }

    const delEntry = target.closest<HTMLElement>('[data-del-entry]');
    if (delEntry?.dataset.delEntry && delEntry.dataset.goal) {
      const goal = save.goals.find((g) => g.id === delEntry.dataset.goal);
      const entry = goal?.entries.find((e) => e.id === delEntry.dataset.delEntry);
      if (!goal || !entry) return;
      if (!window.confirm(`Apagar “${entry.name}” da lista? O contador volta 1.`)) return;
      commit(removeEntry(save, goal.id, entry.id, now));
      showToast('Item apagado.');
      return;
    }

    const move = target.closest<HTMLElement>('[data-move-today]');
    if (move?.dataset.moveToday) {
      commit(moveToToday(save, move.dataset.moveToday, now));
      showToast('Trazida para hoje.');
      return;
    }

    const toggle = target.closest<HTMLElement>('[data-toggle]');
    if (toggle?.dataset.toggle) {
      const id = toggle.dataset.toggle;
      const goal = save.goals.find((g) => g.id === id);
      if (!goal) return;
      if (goal.doneAt === null) {
        const { save: next, reward } = completeGoal(save, id, now);
        commit(next, [reward]);
      } else {
        const paid = goal.paid ?? { xp: 0, gold: 0 };
        commit(uncompleteGoal(save, id));
        if (paid.xp > 0 || paid.gold > 0) showToast(`Desmarcado: −${paid.xp} XP e −${paid.gold} ouro.`);
      }
      return;
    }

    const step = target.closest<HTMLElement>('[data-step]');
    if (step?.dataset.id) {
      let delta = Number(step.dataset.step);
      if (step.dataset.step === 'many') {
        const answer = window.prompt('Quantos somar sem nome? (use um número negativo para tirar)', '5');
        if (answer === null) return;
        delta = Math.trunc(Number(answer.replace(',', '.')));
        if (!Number.isFinite(delta) || delta === 0) return;
      }
      const { save: next, rewards } = changeCount(save, step.dataset.id, delta, now);
      commit(next, rewards);
      return;
    }

    const del = target.closest<HTMLElement>('[data-del]');
    if (del?.dataset.del) {
      const goal = save.goals.find((g) => g.id === del.dataset.del);
      if (!goal) return;
      if (!window.confirm(`Apagar “${goal.title}”? O XP e o ouro já recebidos continuam com você.`)) return;
      commit(deleteGoal(save, goal.id));
      showToast('Objetivo apagado.');
    }
  });

  render();
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
