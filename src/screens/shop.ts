/**
 * Loja: técnicas de cajado (era física) e magias arcanas (abrem com o nível 5 e o Rei Slime vencido).
 * As regras de compra ficam em game/skills/techniques.ts e game/skills/spells.ts.
 */
import { SPELL_SHOP } from '../core/balance';
import { levelFromTotalXp } from '../game/progression/xp';
import { SHOP_SPELL_IDS, buySpell, canBuySpell, getSpell, spellEffectText, spellShopOpen, type SpellId } from '../game/skills/spells';
import { TECHNIQUE_IDS, buyTechnique, canBuy, effectText, getTechnique, type TechniqueId } from '../game/skills/techniques';
import { loadSave, writeSave, type KeyValueStorage } from '../storage/save';
import { ICONS } from './art';

export interface ShopNav {
  onExit(): void;
}

/** O que a loja precisa saber de cada item para desenhar o cartão. */
interface ItemView {
  kind: 'tech' | 'spell';
  id: string;
  name: string;
  description: string;
  effect: string;
  price: number;
  minLevel: number;
  check: 'ok' | 'owned' | 'closed' | 'level' | 'gold';
}

export function mountShop(root: HTMLElement, storage: KeyValueStorage, nav: ShopNav): void {
  let save = loadSave(storage);

  root.innerHTML = `
    <main class="goals shop">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Aventura</button>
        <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong data-gold></strong></span>
      </header>
      <div>
        <h1 class="focus__title">Loja</h1>
        <p class="focus__sub">Compradas uma vez, ficam com você e aparecem nas batalhas.</p>
      </div>
      <h2 class="eyebrow shop__section">Técnicas de cajado</h2>
      <section class="shop__list" data-list="tech"></section>
      <h2 class="eyebrow shop__section">Magias arcanas</h2>
      <p class="shop__intro" data-spell-intro></p>
      <section class="shop__list" data-list="spell"></section>
      <div class="toast" role="status" aria-live="polite" data-toast></div>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const goldEl = q('[data-gold]');
  const techEl = q('[data-list="tech"]');
  const spellEl = q('[data-list="spell"]');
  const spellIntro = q('[data-spell-intro]');
  const toast = q('[data-toast]');
  let toastTimer: number | undefined;

  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('toast--show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('toast--show'), 2600);
  }

  function card(item: ItemView): string {
    const { check } = item;
    const button =
      check === 'owned'
        ? `<span class="shop__owned">${ICONS.check} ${item.kind === 'spell' ? 'Aprendida' : 'Comprada'}</span>`
        : check === 'closed'
          ? `<button type="button" class="btn btn--ghost shop__buy" disabled>Fechada</button>`
          : check === 'level'
            ? `<button type="button" class="btn btn--ghost shop__buy" disabled>Nível ${item.minLevel}</button>`
            : `<button type="button" class="btn btn--gold shop__buy" data-buy="${item.id}" data-kind="${item.kind}" ${check === 'gold' ? 'disabled' : ''}>
                 ${ICONS.coin} ${item.price}</button>`;
    const note = check === 'gold' ? `<p class="shop__note">Faltam ${item.price - save.gold} de ouro.</p>` : '';
    return `
      <article class="card shop__item${check === 'owned' ? ' is-owned' : ''}${check === 'closed' ? ' is-closed' : ''}">
        <div class="shop__head">
          <h2 class="quest__title">${item.name}</h2>
          ${button}
        </div>
        <p class="shop__desc">${item.description}</p>
        <p class="goal__meta">${item.effect}</p>
        ${note}
      </article>`;
  }

  function render(): void {
    const level = levelFromTotalXp(save.totalXp).level;
    goldEl.textContent = save.gold.toLocaleString('pt-BR');

    techEl.innerHTML = TECHNIQUE_IDS.map((id) => {
      const t = getTechnique(id);
      return card({
        kind: 'tech', id, name: t.name, description: t.description, effect: effectText(t),
        price: t.price, minLevel: t.minLevel, check: canBuy(t, save.ownedSkills, level, save.gold),
      });
    }).join('');

    const open = spellShopOpen(level, save.completedBattles);
    spellIntro.textContent = open
      ? 'Magias gastam mana em vez de recarga. A mana volta aos poucos a cada turno.'
      : `Abrem quando você vencer o Rei Slime, no fim do Bosque (nível ${SPELL_SHOP.minLevel}).`;
    spellEl.innerHTML = SHOP_SPELL_IDS.map((id) => {
      const s = getSpell(id);
      return card({
        kind: 'spell', id, name: s.name, description: s.description, effect: spellEffectText(s),
        price: s.price ?? 0, minLevel: s.minLevel ?? 0,
        check: canBuySpell(s, save.ownedSpells, level, save.gold, save.completedBattles),
      });
    }).join('');
  }

  q('[data-back]').addEventListener('click', () => nav.onExit());

  root.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-buy]');
    if (!btn || btn.disabled) return;
    const isSpell = btn.dataset.kind === 'spell';
    const item = isSpell ? getSpell(btn.dataset.buy as SpellId) : getTechnique(btn.dataset.buy as TechniqueId);
    if (!window.confirm(`Comprar ${item.name} por ${item.price} de ouro?`)) return;
    save = loadSave(storage);
    try {
      const level = levelFromTotalXp(save.totalXp).level;
      save = isSpell ? buySpell(save, item.id as SpellId, level) : buyTechnique(save, item.id as TechniqueId, level);
      writeSave(storage, save);
      showToast(`${item.name} aprendida!`);
    } catch (err) {
      showToast((err as Error).message);
    }
    render();
  });

  render();
}
