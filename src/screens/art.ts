/**
 * Ponte entre a pixel art e as telas: SVGs prontos para colocar no HTML.
 * Desde a Etapa 6 (14/12/2026) tudo vem da arte v3 (src/art/v3).
 * O tamanho do pixel é definido no CSS pela variável --px (ou --icon-px) de cada lugar.
 */
import { ui3Icon, type Ui3Icon } from '../art/v3/ui';
import { foeAnimations } from './battleScene';

const icon = (id: Ui3Icon) => ui3Icon(id).toSvg({ className: 'sprite icon' });

export const ICONS = {
  heart: icon('heart'),
  mana: icon('mana'),
  coin: icon('coin'),
  sword: icon('sword'),
  shield: icon('shield'),
  tomato: icon('tomato'),
  star: icon('star'),
  scroll: icon('scroll'),
  check: icon('check'),
  disk: icon('disk'),
  gift: icon('gift'),
  book: icon('book'),
  hat: icon('hat'),
  gear: icon('gear'),
};

/** Escapa texto digitado pelo jogador antes de colocar no HTML. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

/**
 * Retratinho de um inimigo (v3): recorte de 20×18 no alto do corpo, como na
 * ordem dos turnos da batalha. O id vem do catálogo (ex.: "slime-1").
 */
export function enemyArt(enemyId: string): string {
  const frame = foeAnimations(enemyId).anims[0].frames[0].canvas;
  const b = frame.bounds()!;
  const x0 = Math.max(0, b.x + Math.floor(b.w / 2) - 10);
  return frame.crop(x0, b.y, 20, 18).toSvg({ className: 'sprite' });
}

/** Estrelinhas que saltam na vitória (posições fixas, animadas no CSS). */
export function starBurst(count = 8): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const dx = Math.round(Math.cos(angle) * 120);
    const dy = Math.round(Math.sin(angle) * 90);
    return `<span class="burst" style="--dx:${dx}px;--dy:${dy}px;--i:${i}">${ICONS.star}</span>`;
  }).join('');
}
