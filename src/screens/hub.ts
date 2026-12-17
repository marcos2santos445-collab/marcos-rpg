/**
 * Aba do Mago (a primeira): o mago na cena, nível, experiência, atributos e a próxima batalha.
 * Até 17/12/2026 esta tela juntava tudo; agora Foco, Objetivos, Desejos e Aventura têm abas
 * próprias e salvamento e som ficam em Ajustes (a engrenagem).
 */
import { ATTRIBUTE_LABELS, type Attributes } from '../core/balance';
import { mageAttributes, mageOutfit } from '../game/characters/mage';
import { scenePhase } from '../game/combat/battles';
import { levelFromTotalXp } from '../game/progression/xp';
import { loadSave, type KeyValueStorage } from '../storage/save';
import { ICONS } from './art';
import { soundToggleHtml, wireSoundToggle } from './soundToggle';
import { mountMiniScene } from './miniScene';
import { questCardHtml, wireQuestCard } from './questCard';

const STAT_ICONS: Partial<Record<keyof Attributes, string>> = {
  vida: ICONS.heart,
  mana: ICONS.mana,
  ataqueFisico: ICONS.sword,
  defesaFisica: ICONS.shield,
};

export interface HubNav {
  onFight(battleId: string): void;
  onSettings(): void;
}

export function mountHub(root: HTMLElement, storage: KeyValueStorage, nav: HubNav): void {
  const save = loadSave(storage);
  const progress = levelFromTotalXp(save.totalXp);
  const attrs = mageAttributes(progress.level, save.completedBattles);
  const pct = (progress.xpIntoLevel / progress.xpForNext) * 100;

  root.innerHTML = `
    <main class="hub">
      <header class="hub__top">
        <span class="brand">MARCOS</span>
        <div class="hub__top-right">
          <span class="gold-pill" aria-label="Ouro">${ICONS.coin}<strong>${save.gold.toLocaleString('pt-BR')}</strong></span>
          ${soundToggleHtml(storage)}
          <button type="button" class="sound-toggle gear-btn" data-settings aria-label="Ajustes">${ICONS.gear}</button>
        </div>
      </header>

      <section class="hero" aria-label="Seu mago">
        <canvas class="hero__scene" data-hero-scene aria-hidden="true"></canvas>
        <div class="level-badge"><span>Nível</span><strong>${progress.level}</strong></div>
      </section>

      <section class="card" aria-label="Experiência">
        <div class="xp__row">
          <span class="xp__label">${ICONS.star} Experiência</span>
          <span class="xp__numbers">${progress.xpIntoLevel} / ${progress.xpForNext}</span>
        </div>
        <div class="xp__bar" role="progressbar" aria-label="Progresso até o próximo nível"
             aria-valuemin="0" aria-valuemax="${progress.xpForNext}" aria-valuenow="${progress.xpIntoLevel}">
          <div class="xp__fill" style="transform: scaleX(${pct / 100})"></div>
        </div>
        <p class="xp__total">${save.totalXp.toLocaleString('pt-BR')} XP acumulado</p>
      </section>

      <section class="card card--quest" aria-label="Próxima batalha" data-quest>${questCardHtml(save)}</section>

      <section class="card" aria-label="Atributos">
        <h2 class="card__title">Atributos</h2>
        <dl class="stats">${(Object.keys(ATTRIBUTE_LABELS) as (keyof Attributes)[])
          .map(
            (key) => `
          <div class="stat">
            <dt>${STAT_ICONS[key] ?? ''}${ATTRIBUTE_LABELS[key]}</dt>
            <dd>${formatNumber(attrs[key])}</dd>
          </div>`,
          )
          .join('')}</dl>
      </section>
    </main>`;

  // O mago v3 parado no Bosque, no trecho da próxima batalha
  mountMiniScene(root.querySelector<HTMLCanvasElement>('[data-hero-scene]')!, {
    phase: scenePhase(save.completedBattles),
    mageX: 150,
    outfit: mageOutfit(save.completedBattles),
    // Aproxima no mago: recorte de 192×108 (mesma proporção da cena), com ele um pouco à esquerda
    view: { x: 70, y: 66, w: 192, h: 108 },
  });

  wireSoundToggle(root, storage);
  wireQuestCard(root.querySelector<HTMLElement>('[data-quest]')!, nav.onFight);
  root.querySelector('[data-settings]')!.addEventListener('click', () => nav.onSettings());
}

function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
