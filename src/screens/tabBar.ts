/**
 * Barra de abas (escolhida em 17/12/2026): embaixo no celular, na lateral no computador.
 * As cinco telas principais ficam a um toque; batalha, história, Loja, Diário e Ajustes
 * abrem por cima, sem a barra.
 */
import { ICONS } from './art';

export type TabId = 'mago' | 'foco' | 'objetivos' | 'desejos' | 'aventura';

export const TABS: readonly { id: TabId; label: string; icon: string }[] = [
  { id: 'mago', label: 'Mago', icon: ICONS.hat },
  { id: 'foco', label: 'Foco', icon: ICONS.tomato },
  { id: 'objetivos', label: 'Objetivos', icon: ICONS.scroll },
  { id: 'desejos', label: 'Desejos', icon: ICONS.gift },
  { id: 'aventura', label: 'Aventura', icon: ICONS.sword },
];

export function tabBarHtml(active: TabId): string {
  return `
    <nav class="tabbar" aria-label="Telas do jogo">
      ${TABS.map(
        (t) => `<button type="button" class="tabbar__item" data-tab-go="${t.id}"${
          t.id === active ? ' aria-current="page"' : ''
        }>${t.icon}<span>${t.label}</span></button>`,
      ).join('')}
    </nav>`;
}

/**
 * Coloca a barra depois da tela já montada em `app`. Tocar na aba atual não faz nada.
 * A próxima tela, ao trocar o conteúdo de `app`, leva a barra junto.
 */
export function mountTabBar(app: HTMLElement, active: TabId, onSelect: (tab: TabId) => void): void {
  app.classList.add('app--tabs');
  app.insertAdjacentHTML('beforeend', tabBarHtml(active));
  app.querySelector('.tabbar')!.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-tab-go]');
    const tab = btn?.dataset.tabGo as TabId | undefined;
    if (tab && tab !== active) onSelect(tab);
  });
}

/** Telas sem barra (batalha, história, Loja, Diário, Ajustes). */
export function clearTabBar(app: HTMLElement): void {
  app.classList.remove('app--tabs');
}
