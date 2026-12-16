/**
 * Tela Desejos: coisas que você quer conquistar, com subcategorias.
 * A lógica (recompensas, dinheiro, categorias) fica em productivity/wishes.ts.
 */
import { levelFromTotalXp } from '../game/progression/xp';
import {
  WISH_SIZES,
  addWish,
  categoriesInUse,
  categorySuggestions,
  completeWish,
  deleteWish,
  formatMoney,
  newWish,
  parseMoney,
  savedPercent,
  setCategory,
  setPrice,
  setSaved,
  splitWishes,
  uncompleteWish,
  wishReward,
  type Wish,
  type WishSize,
} from '../productivity/wishes';
import { GOALS, WISHES } from '../core/balance';
import { bigGoalXpThisWeek } from '../productivity/goals';
import { loadSave, writeSave, type KeyValueStorage, type SaveData } from '../storage/save';
import { ICONS, escapeHtml, starBurst } from './art';

/** Filtro de categoria escolhido ('' = todas). Fica enquanto o app estiver aberto. */
let currentFilter = '';
let showDone = false;

export interface WishesNav {
  onExit(): void;
}

export function mountWishes(root: HTMLElement, storage: KeyValueStorage, nav: WishesNav): void {
  let save = loadSave(storage);
  let size: WishSize = 'media';

  root.innerHTML = `
    <main class="goals wishes">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Início</button>
        <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong data-gold></strong></span>
      </header>
      <div>
        <h1 class="focus__title">Desejos</h1>
        <p class="focus__sub">O que você quer conquistar. Quanto maior a conquista, maior a recompensa.</p>
      </div>
      <p class="goals__cap" data-cap></p>

      <form class="card goal-form" data-form autocomplete="off">
        <label class="sr-only" for="wish-title">Novo desejo</label>
        <input id="wish-title" class="field" name="title" maxlength="${WISHES.maxTitleLength}"
               placeholder="Ex.: Celular novo" required />
        <div class="chips" role="radiogroup" aria-label="Tamanho da conquista" data-sizes></div>
        <p class="wish-form__hint" data-size-hint></p>
        <div class="wish-form__row">
          <label class="wish-form__field">
            <span>Categoria</span>
            <input class="field" name="category" list="wish-categories" maxlength="${WISHES.maxCategoryLength}"
                   placeholder="Ex.: Jogos" />
          </label>
          <label class="wish-form__field">
            <span>Preço <small>(opcional)</small></span>
            <input class="field" name="price" inputmode="decimal" placeholder="R$ 0,00" />
          </label>
        </div>
        <datalist id="wish-categories" data-suggestions></datalist>
        <button type="submit" class="btn btn--primary">Adicionar desejo</button>
        <p class="goal-form__error" role="alert" data-error></p>
      </form>

      <nav class="filters" aria-label="Filtrar por categoria" data-filters></nav>
      <section class="goal-list" aria-label="Desejos" aria-live="polite" data-list></section>
      <div class="toast" role="status" aria-live="polite" data-toast></div>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const form = q<HTMLFormElement>('[data-form]');
  const sizesEl = q('[data-sizes]');
  const sizeHint = q('[data-size-hint]');
  const suggestionsEl = q('[data-suggestions]');
  const errorEl = q('[data-error]');
  const filtersEl = q('[data-filters]');
  const listEl = q('[data-list]');
  const goldEl = q('[data-gold]');
  const toast = q('[data-toast]');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  let toastTimer: number | undefined;

  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('toast--show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('toast--show'), 2800);
  }

  function commit(next: SaveData): number | null {
    const before = levelFromTotalXp(save.totalXp).level;
    save = next;
    writeSave(storage, save);
    render();
    const after = levelFromTotalXp(save.totalXp).level;
    return after > before ? after : null;
  }

  function renderSizes(): void {
    sizesEl.innerHTML = WISH_SIZES.map((s) => {
      const r = wishReward(s.id);
      const on = s.id === size;
      return `<button type="button" role="radio" aria-checked="${on}" class="chip${on ? ' is-on' : ''}"
                data-size="${s.id}">${s.label}<small>${r.xp} XP</small></button>`;
    }).join('');
    const current = WISH_SIZES.find((s) => s.id === size)!;
    const r = wishReward(size);
    sizeHint.textContent = `${current.hint} · ao conseguir: ${r.xp} XP e ${r.gold} ouro`;
  }

  function wishItem(w: Wish): string {
    const title = escapeHtml(w.title);
    const sizeLabel = WISH_SIZES.find((s) => s.id === w.size)!.label;
    const r = wishReward(w.size);
    const tag = `<button type="button" class="tag" data-cat="${w.id}" aria-label="Trocar categoria de “${title}”">${
      w.category ? escapeHtml(w.category) : '+ categoria'
    }</button>`;
    const remove = `<button type="button" class="goal__del" data-del="${w.id}" aria-label="Apagar “${title}”">×</button>`;

    if (w.doneAt !== null) {
      return `
        <article class="goal wish is-done">
          <span class="wish__icon">${ICONS.gift}</span>
          <div class="goal__body">
            <p class="goal__title">${title}</p>
            <p class="goal__meta">Conquistado em ${new Date(w.doneAt).toLocaleDateString('pt-BR')} · +${w.paid?.xp ?? 0} XP</p>
            <div class="wish__tags">${tag}<button type="button" class="link-btn wish__undo" data-undo="${w.id}">Desfazer</button></div>
          </div>
          ${remove}
        </article>`;
    }

    const pct = savedPercent(w);
    const money =
      pct === null
        ? `<button type="button" class="link-btn wish__money" data-price="${w.id}">+ preço</button>`
        : `
          <div class="goal__track wish__track" role="progressbar" aria-label="Guardado para “${title}”"
               aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
            <div class="goal__fill" style="transform:scaleX(${pct / 100})"></div>
          </div>
          <p class="wish__saved">${formatMoney(w.savedCents)} de
            <button type="button" class="link-btn wish__price" data-price="${w.id}"
                    aria-label="Mudar preço">${formatMoney(w.priceCents!)}</button> · ${pct}%</p>`;
    return `
      <article class="goal wish">
        <div class="goal__body">
          <p class="goal__title">${title}</p>
          <p class="goal__meta">${sizeLabel} · ${r.xp} XP · ${r.gold} ouro</p>
          <div class="wish__tags">${tag}</div>
          ${money}
          <div class="wish__actions">
            ${pct === null ? '' : `<button type="button" class="btn btn--secondary" data-saved="${w.id}">Guardei…</button>`}
            <button type="button" class="btn btn--gold" data-done="${w.id}">${ICONS.gift} Consegui!</button>
          </div>
        </div>
        ${remove}
      </article>`;
  }

  function render(): void {
    goldEl.textContent = save.gold.toLocaleString('pt-BR');
    q('[data-cap]').textContent = `XP de Ano, Vida e Desejos nesta semana: ${bigGoalXpThisWeek(save, Date.now())} / ${GOALS.weeklyXpCap}`;
    suggestionsEl.innerHTML = categorySuggestions(save.wishes)
      .map((c) => `<option value="${escapeHtml(c)}"></option>`)
      .join('');

    const categories = categoriesInUse(save.wishes);
    if (currentFilter && !categories.includes(currentFilter)) currentFilter = '';
    const { pending, done } = splitWishes(save.wishes);
    const count = (c: string) => pending.filter((w) => w.category === c).length;
    filtersEl.hidden = categories.length === 0;
    filtersEl.innerHTML = [
      `<button type="button" class="tab${currentFilter ? '' : ' is-on'}" data-filter="" aria-pressed="${!currentFilter}">Todas</button>`,
      ...categories.map(
        (c) => `<button type="button" class="tab${c === currentFilter ? ' is-on' : ''}" data-filter="${escapeHtml(c)}"
                   aria-pressed="${c === currentFilter}">${escapeHtml(c)} <small>${count(c)}</small></button>`,
      ),
    ].join('');

    filtersEl.querySelector('.tab.is-on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    const match = (w: Wish) => !currentFilter || w.category === currentFilter;
    const shownPending = pending.filter(match);
    const shownDone = done.filter(match);
    listEl.innerHTML = `
      ${
        shownPending.length
          ? shownPending.map(wishItem).join('')
          : `<div class="goal-empty">${ICONS.gift}<p>${
              save.wishes.length ? 'Nada pendente aqui.' : 'O que você quer conquistar? Um celular novo, um livro, uma viagem…'
            }</p></div>`
      }
      ${
        shownDone.length
          ? `<button type="button" class="link-btn wish__done-toggle" data-show-done aria-expanded="${showDone}">
               ${showDone ? '▾' : '▸'} Conquistados (${shownDone.length})</button>
             ${showDone ? shownDone.map(wishItem).join('') : ''}`
          : ''
      }`;
  }

  // ---------------------------------------------------------- eventos
  q('[data-back]').addEventListener('click', () => nav.onExit());

  sizesEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-size]');
    if (!btn?.dataset.size) return;
    size = btn.dataset.size as WishSize;
    renderSizes();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const wish = newWish({
        id: makeId(),
        title: field('title').value,
        size,
        category: field('category').value || currentFilter,
        priceCents: parseMoney(field('price').value),
        now: Date.now(),
      });
      errorEl.textContent = '';
      field('title').value = '';
      field('price').value = '';
      commit(addWish(loadSave(storage), wish));
      field('category').value = currentFilter; // fica a categoria do filtro aberto (ou vazio)
      showToast('Desejo adicionado.');
      field('title').focus();
    } catch (err) {
      errorEl.textContent = (err as Error).message;
    }
  });

  filtersEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-filter]');
    if (!btn) return;
    currentFilter = btn.dataset.filter ?? '';
    render();
  });

  listEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const now = Date.now();
    save = loadSave(storage);
    const pick = (attr: string) => target.closest<HTMLElement>(`[${attr}]`)?.getAttribute(attr) ?? null;
    const wishOf = (id: string | null) => save.wishes.find((w) => w.id === id);

    if (target.closest('[data-show-done]')) {
      showDone = !showDone;
      render();
      return;
    }

    const doneId = pick('data-done');
    if (doneId) {
      const wish = wishOf(doneId);
      if (!wish || !window.confirm(`Você conseguiu “${wish.title}”? Parabéns!`)) return;
      const { save: next, reward } = completeWish(save, doneId, now);
      const level = commit(next);
      showToast(
        level
          ? `Subiu para o nível ${level}!`
          : reward.xp === 0
            ? 'Conquista! Limite de XP da semana (Ano, Vida e Desejos) já atingido.'
            : `Conquista! +${reward.xp} XP · +${reward.gold} ouro${reward.capped ? ' (limite da semana)' : ''}`,
      );
      celebrate();
      return;
    }

    const undoId = pick('data-undo');
    if (undoId) {
      const wish = wishOf(undoId);
      if (!wish) return;
      const paid = wish.paid ?? { xp: 0, gold: 0 };
      commit(uncompleteWish(save, undoId));
      showToast(`Desfeito: −${paid.xp} XP e −${paid.gold} ouro.`);
      return;
    }

    const savedId = pick('data-saved');
    const priceId = pick('data-price');
    const catId = pick('data-cat');
    try {
      if (savedId) {
        const wish = wishOf(savedId);
        if (!wish) return;
        const answer = window.prompt('Quanto você já guardou no total? (R$)', (wish.savedCents / 100).toLocaleString('pt-BR'));
        if (answer === null) return;
        commit(setSaved(save, savedId, parseMoney(answer) ?? 0));
        return;
      }
      if (priceId) {
        const wish = wishOf(priceId);
        if (!wish) return;
        const current = wish.priceCents ? (wish.priceCents / 100).toLocaleString('pt-BR') : '';
        const answer = window.prompt('Preço estimado (R$). Deixe vazio para tirar o preço.', current);
        if (answer === null) return;
        commit(setPrice(save, priceId, parseMoney(answer)));
        return;
      }
      if (catId) {
        const wish = wishOf(catId);
        if (!wish) return;
        const hint = categorySuggestions(save.wishes).slice(0, 6).join(', ');
        const answer = window.prompt(`Categoria (ex.: ${hint}). Vazio = sem categoria.`, wish.category);
        if (answer === null) return;
        commit(setCategory(save, catId, answer));
        return;
      }
    } catch (err) {
      showToast((err as Error).message);
      return;
    }

    const delId = pick('data-del');
    if (delId) {
      const wish = wishOf(delId);
      if (!wish) return;
      if (!window.confirm(`Apagar “${wish.title}”?${wish.doneAt ? ' O XP e o ouro recebidos continuam com você.' : ''}`)) return;
      commit(deleteWish(save, delId));
      showToast('Desejo apagado.');
    }
  });

  function celebrate(): void {
    const burst = document.createElement('div');
    burst.className = 'wish__burst';
    burst.setAttribute('aria-hidden', 'true');
    burst.innerHTML = starBurst(10);
    root.querySelector('main')!.append(burst);
    window.setTimeout(() => burst.remove(), 1600);
  }

  renderSizes();
  render();
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
