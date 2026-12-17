/** Cartão da próxima batalha da campanha: aparece no Mago (atalho) e na Aventura. */
import { REGION2_NAME, describeEnemies, isUnlocked, nextBattle, regionOf } from '../game/combat/battles';
import { levelFromTotalXp } from '../game/progression/xp';
import type { SaveData } from '../storage/save';
import { enemyArt } from './art';

export function questCardHtml(save: SaveData): string {
  const battle = nextBattle(save.completedBattles);
  if (!battle) {
    return `
      <p class="eyebrow">${REGION2_NAME}</p>
      <h2 class="quest__title">Candeia dorme</h2>
      <p class="quest__foes">Você devolveu a coroa. O caminho continua numa próxima região.</p>`;
  }
  const foes = describeEnemies(battle);
  const open = isUnlocked(battle, levelFromTotalXp(save.totalXp).level);
  const region = regionOf(battle);
  return `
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
}

export function wireQuestCard(el: HTMLElement, onFight: (battleId: string) => void): void {
  el.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-fight]');
    if (btn?.dataset.fight) onFight(btn.dataset.fight);
  });
}
