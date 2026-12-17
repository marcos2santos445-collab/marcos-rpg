/** Aba da Aventura: a campanha (próxima batalha), o Diário e a Loja. */
import { TECHNIQUE_IDS } from '../game/skills/techniques';
import { SHOP_SPELL_IDS, spellShopOpen } from '../game/skills/spells';
import { pendingDiary, readableEntries } from '../game/story/bosque';
import { levelFromTotalXp } from '../game/progression/xp';
import { loadSave, type KeyValueStorage } from '../storage/save';
import { ICONS } from './art';
import { questCardHtml, wireQuestCard } from './questCard';

export interface AdventureNav {
  onFight(battleId: string): void;
  onShop(): void;
  /** Diário: páginas novas primeiro, depois o diário completo. */
  onJournal(): void;
}

export function mountAdventure(root: HTMLElement, storage: KeyValueStorage, nav: AdventureNav): void {
  const save = loadSave(storage);
  const level = levelFromTotalXp(save.totalXp).level;

  const fresh = pendingDiary(level, save.seenStory, save.completedBattles).length;
  const readable = readableEntries(level, save.seenStory).length;
  const journalNote =
    fresh > 0
      ? fresh === 1 ? 'Há uma página nova no seu diário.' : `Há ${fresh} páginas novas no seu diário.`
      : readable > 0 ? 'Releia o que já aconteceu.' : 'A história começa na sua próxima batalha.';

  const spellNote = save.ownedSpells.length
    ? ` · ${save.ownedSpells.length} de ${SHOP_SPELL_IDS.length} magias`
    : spellShopOpen(level, save.completedBattles) ? ' · magias à venda!' : '';
  const shopNote =
    save.ownedSkills.length || save.ownedSpells.length
      ? `Você tem ${save.ownedSkills.length} de ${TECHNIQUE_IDS.length} técnicas${spellNote}.`
      : `Gaste seu ouro em técnicas para a batalha${spellNote ? ' e em magias' : ''}.`;

  root.innerHTML = `
    <main class="goals adventure">
      <header class="focus__top">
        <span class="eyebrow">Aventura</span>
        <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong>${save.gold.toLocaleString('pt-BR')}</strong></span>
      </header>
      <div>
        <h1 class="focus__title">Aventura</h1>
        <p class="focus__sub">A campanha do mago, a história até aqui e a loja.</p>
      </div>

      <section class="card card--quest" aria-label="Campanha" data-quest>${questCardHtml(save)}</section>

      <section class="card journal-card ${fresh > 0 ? 'journal-card--new' : ''}" aria-label="Diário">
        <p class="eyebrow">${fresh > 0 ? 'Página nova' : 'História'}</p>
        <div class="quest__row">
          <span class="quest__icon">${ICONS.book}</span>
          <div>
            <h2 class="quest__title">Diário</h2>
            <p class="quest__foes">${journalNote}</p>
          </div>
          <button type="button" class="btn ${fresh > 0 ? 'btn--gold' : 'btn--secondary'} quest__go" data-go-journal>${fresh > 0 ? 'Ler' : 'Abrir'}</button>
        </div>
      </section>

      <section class="card" aria-label="Loja">
        <p class="eyebrow">Técnicas e magias</p>
        <div class="quest__row">
          <span class="quest__icon">${ICONS.sword}</span>
          <div>
            <h2 class="quest__title">Loja</h2>
            <p class="quest__foes">${shopNote}</p>
          </div>
          <button type="button" class="btn btn--gold quest__go" data-go-shop>Ver</button>
        </div>
      </section>
    </main>`;

  wireQuestCard(root.querySelector<HTMLElement>('[data-quest]')!, nav.onFight);
  root.querySelector('[data-go-journal]')!.addEventListener('click', () => nav.onJournal());
  root.querySelector('[data-go-shop]')!.addEventListener('click', () => nav.onShop());
}
