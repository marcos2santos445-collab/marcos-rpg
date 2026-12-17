/**
 * Tela Desejos: coisas que você quer conquistar, em blocos por categoria (17/12/2026).
 * Criar abre num cartão que sobe de baixo; a categoria é escolhida por fichas.
 * A lógica (recompensas, dinheiro, categorias) fica em productivity/wishes.ts.
 */
import { levelFromTotalXp } from '../game/progression/xp';
import {
  WISH_SIZES,
  addWish,
  WISH_CATEGORIES,
  categoryChoices,
  categoryLabel,
  cleanCategory,
  groupByCategory,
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

/** Última categoria escolhida no cartão ('' = Geral). Fica enquanto o app estiver aberto. */
let lastCategory = '';
/** Blocos de categoria recolhidos. */
const collapsedGroups = new Set<string>();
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
        <button type="button" class="link-btn" data-back>← Mago</button>
        <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong data-gold></strong></span>
      </header>
      <div>
        <h1 class="focus__title">Desejos</h1>
        <p class="focus__sub">O que você quer conquistar. Quanto maior a conquista, maior a recompensa.</p>
      </div>
      <p class="goals__cap" data-cap></p>

      <button type="button" class="btn btn--primary goals__new" data-new-wish>+ Novo desejo</button>

      <section class="wish-groups" aria-label="Desejos" aria-live="polite" data-list></section>

      <dialog class="sheet" aria-labelledby="wish-sheet-title" data-wish-sheet>
       <div class="sheet__inner">
        <div class="sheet__head">
          <h2 id="wish-sheet-title" class="sheet__title">Novo desejo</h2>
          <button type="button" class="link-btn" data-sheet-close>Fechar</button>
        </div>
      <form class="goal-form" data-form autocomplete="off">
        <label class="sr-only" for="wish-title">Novo desejo</label>
        <input id="wish-title" class="field" name="title" maxlength="${WISHES.maxTitleLength}"
               placeholder="Ex.: Celular novo" required />
        <div class="chips" role="radiogroup" aria-label="Tamanho da conquista" data-sizes></div>
        <p class="wish-form__hint" data-size-hint></p>
        <div class="wish-form__field">
          <span id="wish-cat-label">Categoria</span>
          <div class="cat-chips" role="radiogroup" aria-labelledby="wish-cat-label" data-form-cats></div>
        </div>
        <label class="wish-form__field">
          <span>Preço <small>(opcional)</small></span>
          <input class="field" name="price" inputmode="decimal" placeholder="R$ 0,00" />
        </label>
        <button type="submit" class="btn btn--primary">Adicionar desejo</button>
        <p class="goal-form__error" role="alert" data-error></p>
      </form>
       </div>
      </dialog>

      <dialog class="sheet" aria-labelledby="wish-detail-title" data-detail-sheet>
       <div class="sheet__inner">
        <div class="sheet__head">
          <h2 id="wish-detail-title" class="sheet__title wish-detail__title" data-detail-title></h2>
          <button type="button" class="link-btn" data-sheet-close>Fechar</button>
        </div>
        <div class="wish-detail" data-detail-body></div>
       </div>
      </dialog>

      <dialog class="sheet" aria-labelledby="cat-sheet-title" data-cat-sheet>
       <div class="sheet__inner">
        <div class="sheet__head">
          <h2 id="cat-sheet-title" class="sheet__title">Mover para…</h2>
          <button type="button" class="link-btn" data-sheet-close>Fechar</button>
        </div>
        <p class="entry-form__goal" data-cat-wish></p>
        <div class="cat-chips" role="radiogroup" aria-label="Categoria" data-move-cats></div>
       </div>
      </dialog>

      <div class="toast" role="status" aria-live="polite" data-toast></div>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const form = q<HTMLFormElement>('[data-form]');
  const sizesEl = q('[data-sizes]');
  const sizeHint = q('[data-size-hint]');
  const errorEl = q('[data-error]');
  const wishSheet = q<HTMLDialogElement>('[data-wish-sheet]');
  const catSheet = q<HTMLDialogElement>('[data-cat-sheet]');
  const detailSheet = q<HTMLDialogElement>('[data-detail-sheet]');
  const detailTitle = q('[data-detail-title]');
  const detailBody = q('[data-detail-body]');
  const formCats = q('[data-form-cats]');
  const moveCats = q('[data-move-cats]');
  const catWish = q('[data-cat-wish]');
  /** Categoria marcada no cartão de novo desejo, e categorias criadas agora (ainda sem desejo). */
  let formCategory = lastCategory;
  const newCategories: string[] = [];
  /** Desejo que está sendo movido de categoria. */
  let movingId: string | null = null;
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

  /** Fichas de categoria (Geral, prontas, criadas e "+ Nova"). */
  function catChips(selected: string): string {
    const all = [...categoryChoices(save.wishes)];
    for (const c of newCategories) if (!all.includes(c)) all.push(c);
    const hint = (c: string) => WISH_CATEGORIES.find((x) => x.name === c)?.hint;
    return [
      ...all.map((c) => {
        const on = c === selected;
        const h = hint(c);
        return `<button type="button" role="radio" aria-checked="${on}" class="chip cat-chip${on ? ' is-on' : ''}"
                  data-pick-cat="${escapeHtml(c)}">${escapeHtml(categoryLabel(c))}${h ? `<small>${h}</small>` : ''}</button>`;
      }),
      '<button type="button" class="chip cat-chip cat-chip--new" data-new-cat>+ Nova</button>',
    ].join('');
  }

  /** Pergunta o nome de uma categoria nova; devolve o nome limpo ou null. */
  function askNewCategory(): string | null {
    const answer = window.prompt('Nome da categoria nova (ex.: Esportes, Beleza).');
    if (answer === null || !answer.trim()) return null;
    try {
      const name = cleanCategory(answer, categoryChoices(save.wishes));
      if (name && !newCategories.includes(name)) newCategories.push(name);
      return name;
    } catch (err) {
      showToast((err as Error).message);
      return null;
    }
  }

  function openSheet(sheet: HTMLDialogElement): void {
    sheet.showModal();
    sheet.querySelector<HTMLInputElement>('input.field')?.focus();
  }

  function closeSheet(sheet: HTMLDialogElement): void {
    if (sheet.open) sheet.close();
  }

  /** Linha compacta (17/12/2026): tocar abre os detalhes; o presente é o "Consegui!". */
  function wishItem(w: Wish): string {
    const title = escapeHtml(w.title);
    const sizeLabel = WISH_SIZES.find((s) => s.id === w.size)!.label;
    const r = wishReward(w.size);
    if (w.doneAt !== null) {
      return `
        <article class="wish-row is-done">
          <button type="button" class="wish-row__main" data-open="${w.id}" aria-label="Detalhes de “${title}”">
            <span class="wish-row__title">${title}</span>
            <span class="wish-row__meta">${escapeHtml(categoryLabel(w.category))} · ${new Date(w.doneAt).toLocaleDateString('pt-BR')} · +${w.paid?.xp ?? 0} XP</span>
          </button>
          <span class="wish-row__icon">${ICONS.gift}</span>
        </article>`;
    }
    const pct = savedPercent(w);
    const money = pct === null ? '' : ` · ${formatMoney(w.savedCents)} de ${formatMoney(w.priceCents!)}`;
    return `
      <article class="wish-row">
        <button type="button" class="wish-row__main" data-open="${w.id}" aria-label="Detalhes de “${title}”">
          <span class="wish-row__title">${title}</span>
          <span class="wish-row__meta">${sizeLabel} · ${r.xp} XP${money}</span>
          ${pct === null ? '' : `<span class="wish-row__bar"><span style="transform:scaleX(${pct / 100})"></span></span>`}
        </button>
        <button type="button" class="btn btn--gold wish-row__done" data-done="${w.id}" aria-label="Consegui “${title}”!">${ICONS.gift}</button>
      </article>`;
  }

  /** Cartão de detalhes: dinheiro, categoria e as ações que antes ficavam na linha. */
  function openDetail(w: Wish): void {
    const sizeLabel = WISH_SIZES.find((s) => s.id === w.size)!.label;
    const r = wishReward(w.size);
    const pct = savedPercent(w);
    detailTitle.textContent = w.title;
    const done = w.doneAt !== null;
    detailBody.innerHTML = `
      <p class="goal__meta">${
        done
          ? `Conquistado em ${new Date(w.doneAt!).toLocaleDateString('pt-BR')} · +${w.paid?.xp ?? 0} XP · +${w.paid?.gold ?? 0} ouro`
          : `${sizeLabel} · ao conseguir: ${r.xp} XP e ${r.gold} ouro`
      }</p>
      <p class="wish-detail__line">Categoria:
        <button type="button" class="tag" data-cat="${w.id}">${escapeHtml(categoryLabel(w.category))}</button></p>
      ${
        done
          ? ''
          : pct === null
            ? `<p class="wish-detail__line">Sem preço. <button type="button" class="link-btn wish__money" data-price="${w.id}">+ preço</button></p>`
            : `<div class="goal__track wish__track" role="progressbar" aria-label="Guardado"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
                 <div class="goal__fill" style="transform:scaleX(${pct / 100})"></div>
               </div>
               <p class="wish__saved">${formatMoney(w.savedCents)} de
                 <button type="button" class="link-btn wish__price" data-price="${w.id}" aria-label="Mudar preço">${formatMoney(w.priceCents!)}</button> · ${pct}%</p>`
      }
      <div class="wish__actions">
        ${
          done
            ? `<button type="button" class="btn btn--secondary" data-undo="${w.id}">Desfazer</button>`
            : `${pct === null ? '' : `<button type="button" class="btn btn--secondary" data-saved="${w.id}">Guardei…</button>`}
               <button type="button" class="btn btn--gold" data-done="${w.id}">${ICONS.gift} Consegui!</button>`
        }
      </div>
      <button type="button" class="link-btn wish-detail__del" data-del="${w.id}">Apagar desejo</button>`;
    if (!detailSheet.open) detailSheet.showModal();
  }

  function render(): void {
    goldEl.textContent = save.gold.toLocaleString('pt-BR');
    q('[data-cap]').textContent = `XP de Ano, Vida e Desejos nesta semana: ${bigGoalXpThisWeek(save, Date.now())} / ${GOALS.weeklyXpCap}`;
    formCats.innerHTML = catChips(formCategory);

    const { pending, done } = splitWishes(save.wishes);
    const groups = groupByCategory(pending);
    listEl.innerHTML = `
      ${
        groups.length
          ? groups
              .map((g) => {
                const closed = collapsedGroups.has(g.category);
                const hint = WISH_CATEGORIES.find((c) => c.name === g.category)?.hint;
                return `
            <section class="wish-group" aria-label="${escapeHtml(g.label)}">
              <button type="button" class="wish-group__head" data-group="${escapeHtml(g.category)}" aria-expanded="${!closed}">
                <span class="wish-group__name">${escapeHtml(g.label)}${hint ? ` <small>${hint}</small>` : ''}</span>
                <span class="wish-group__count">${g.wishes.length} ${closed ? '▸' : '▾'}</span>
              </button>
              ${closed ? '' : `<div class="goal-list">${g.wishes.map(wishItem).join('')}</div>`}
            </section>`;
              })
              .join('')
          : `<div class="goal-empty">${ICONS.gift}<p>${
              save.wishes.length ? 'Nada pendente. Que tal um desejo novo?' : 'O que você quer conquistar? Um celular novo, um livro, uma viagem…'
            }</p></div>`
      }
      ${
        done.length
          ? `<button type="button" class="link-btn wish__done-toggle" data-show-done aria-expanded="${showDone}">
               ${showDone ? '▾' : '▸'} Conquistados (${done.length})</button>
             ${showDone ? `<div class="goal-list">${done.map(wishItem).join('')}</div>` : ''}`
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
        category: formCategory,
        priceCents: parseMoney(field('price').value),
        now: Date.now(),
      });
      errorEl.textContent = '';
      field('title').value = '';
      field('price').value = '';
      lastCategory = formCategory;
      closeSheet(wishSheet);
      commit(addWish(loadSave(storage), wish));
      showToast(`Desejo adicionado em ${categoryLabel(wish.category)}.`);
    } catch (err) {
      errorEl.textContent = (err as Error).message;
    }
  });

  q('[data-new-wish]').addEventListener('click', () => {
    errorEl.textContent = '';
    formCategory = lastCategory;
    formCats.innerHTML = catChips(formCategory);
    openSheet(wishSheet);
  });

  formCats.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const pick = target.closest<HTMLElement>('[data-pick-cat]');
    if (pick) formCategory = pick.dataset.pickCat ?? '';
    else if (target.closest('[data-new-cat]')) {
      const name = askNewCategory();
      if (name === null) return;
      formCategory = name;
    } else return;
    formCats.innerHTML = catChips(formCategory);
  });

  moveCats.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    let category: string | null = null;
    const pick = target.closest<HTMLElement>('[data-pick-cat]');
    if (pick) category = pick.dataset.pickCat ?? '';
    else if (target.closest('[data-new-cat]')) category = askNewCategory();
    if (category === null || !movingId) return;
    const current = loadSave(storage);
    const wish = current.wishes.find((w) => w.id === movingId);
    closeSheet(catSheet);
    if (!wish || wish.category === category) return;
    commit(setCategory(current, wish.id, category));
    showToast(`Movido para ${categoryLabel(category)}.`);
  });

  for (const sheet of [wishSheet, catSheet]) {
    // Tocar fora do cartão (no fundo escuro) fecha.
    sheet.addEventListener('click', (event) => {
      if (event.target === sheet || (event.target as HTMLElement).closest('[data-sheet-close]')) closeSheet(sheet);
    });
  }

  listEl.addEventListener('click', (event) => handleAction(event.target as HTMLElement));

  detailSheet.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target === detailSheet || target.closest('[data-sheet-close]')) return closeSheet(detailSheet);
    const id = target.closest<HTMLElement>('[data-done],[data-undo],[data-saved],[data-price],[data-cat],[data-del]');
    if (!id) return;
    // Dinheiro: atualiza e continua nos detalhes; o resto fecha o cartão antes.
    const staysOpen = id.hasAttribute('data-saved') || id.hasAttribute('data-price');
    if (!staysOpen) closeSheet(detailSheet);
    handleAction(target);
    if (staysOpen) {
      const w = save.wishes.find((x) => x.id === (id.dataset.saved ?? id.dataset.price));
      if (w) openDetail(w);
    }
  });

  function handleAction(target: HTMLElement): void {
    const now = Date.now();
    save = loadSave(storage);
    const pick = (attr: string) => target.closest<HTMLElement>(`[${attr}]`)?.getAttribute(attr) ?? null;
    const wishOf = (id: string | null) => save.wishes.find((w) => w.id === id);

    const openId = pick('data-open');
    if (openId) {
      const wish = wishOf(openId);
      if (wish) openDetail(wish);
      return;
    }

    const group = target.closest<HTMLElement>('[data-group]');
    if (group) {
      const c = group.dataset.group ?? '';
      if (collapsedGroups.has(c)) collapsedGroups.delete(c);
      else collapsedGroups.add(c);
      render();
      return;
    }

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
        movingId = wish.id;
        catWish.textContent = wish.title;
        moveCats.innerHTML = catChips(wish.category);
        catSheet.showModal();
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
  }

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
