/**
 * Tela de Objetivos: abas Hoje, Semana, Mês, Ano e Vida.
 * A lógica (recompensas, teto, contadores) fica em productivity/goals.ts.
 */
import { GOALS } from '../core/balance';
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
  findDuplicate,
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

const PERIOD_HINT: Record<Horizon, string> = {
  dia: 'Concluídos somem amanhã; pendentes continuam aqui.',
  semana: 'A semana vai de segunda a domingo.',
  mes: 'Concluídos somem quando o mês vira.',
  ano: 'Concluídos somem quando o ano vira.',
  vida: 'Contadores com meta de 10 ou mais pagam em 10, 25, 50 e 75%; todos pagam o prêmio cheio em 100%.',
};

/** Última aba aberta (fica enquanto o app estiver aberto). */
let currentTab: Horizon = 'dia';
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
  let difficulty: Difficulty = DEFAULT_DIFFICULTY[currentTab];
  let isCounter = false;

  root.innerHTML = `
    <main class="goals">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Início</button>
        <span class="eyebrow">Objetivos</span>
      </header>

      <nav class="tabs" role="tablist" aria-label="Horizonte">
        ${HORIZONS.map(
          (h) => `<button type="button" role="tab" class="tab" data-tab="${h.id}">${h.label}</button>`,
        ).join('')}
      </nav>

      <p class="goals__cap" data-cap></p>

      <form class="card goal-form" data-form autocomplete="off">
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

      <section class="goal-list" aria-live="polite" data-list></section>
      <p class="focus__note" data-hint></p>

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

  function goalItem(goal: Goal): string {
    const title = escapeHtml(goal.title);
    const done = goal.doneAt !== null;
    const remove = `<button type="button" class="goal__del" data-del="${goal.id}"
                      aria-label="Apagar “${title}”">×</button>`;

    if (goal.target === null) {
      return `
        <article class="goal${done ? ' is-done' : ''}">
          <button type="button" class="goal__check" role="checkbox" aria-checked="${done}"
                  data-toggle="${goal.id}" aria-label="${done ? 'Desmarcar' : 'Concluir'} “${title}”">
            ${done ? ICONS.check : ''}
          </button>
          <div class="goal__body">
            <p class="goal__title">${title}</p>
            <p class="goal__meta">${rewardText(goal)}</p>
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

  function render(): void {
    const now = Date.now();
    for (const btn of tabsEl.querySelectorAll<HTMLElement>('[data-tab]')) {
      const on = btn.dataset.tab === currentTab;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', String(on));
    }

    const usedToday = goalXpToday(save, now);
    capEl.textContent = GOALS.cappedHorizons.includes(currentTab)
      ? `XP de objetivos hoje: ${usedToday} / ${GOALS.dailyXpCap}`
      : `XP de Ano, Vida e Desejos nesta semana: ${bigGoalXpThisWeek(save, now)} / ${GOALS.weeklyXpCap}`;

    renderChips();
    targetWrap.hidden = !isCounter;

    const list = visibleGoals(save.goals, currentTab, now);
    listEl.innerHTML = list.length
      ? list.map(goalItem).join('')
      : `<div class="goal-empty">${ICONS.scroll}<p>${EMPTY_TEXT[currentTab]}</p></div>`;
    hintEl.textContent = PERIOD_HINT[currentTab];
  }

  // ---------------------------------------------------------- eventos
  q('[data-back]').addEventListener('click', () => nav.onExit());

  tabsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-tab]');
    if (!btn?.dataset.tab || btn.dataset.tab === currentTab) return;
    currentTab = btn.dataset.tab as Horizon;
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
        now: Date.now(),
      });
      errorEl.textContent = '';
      titleInput.value = '';
      commit(addGoal(loadSave(storage), goal));
      titleInput.focus();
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
