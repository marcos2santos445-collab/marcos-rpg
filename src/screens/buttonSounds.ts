// Sons dos botões do jogo inteiro: um "tic" ao tocar e um "tic" descendo nos
// botões de voltar. Um ouvinte só, no documento, em vez de um por tela.
import { playSound } from '../audio/player';
import type { SoundId } from '../audio/sounds';
import type { KeyValueStorage } from '../storage/save';

/**
 * Botões que já têm som próprio e ficam sem clique: o de som (toca a
 * confirmação dele) e as ações da batalha (o golpe, a magia ou a defesa
 * tocam no impacto).
 */
export const SILENT_BUTTONS = '[data-sound-toggle], [data-attack], [data-defend], [data-skill]';

/** "← Início", "Voltar ao início", "Voltar ao diário"... tocam o som de voltar. */
export function isBackLabel(text: string): boolean {
  const t = text.trim();
  return t.startsWith('←') || /^voltar\b/i.test(t);
}

/** Qual som um botão toca, pelo texto dele (null = nenhum). */
export function buttonSound(text: string, silent: boolean): SoundId | null {
  if (silent) return null;
  return isBackLabel(text) ? 'voltar' : 'clique';
}

export function installButtonSounds(storage: KeyValueStorage): void {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.('button, input[type="checkbox"]');
    if (!(el instanceof HTMLElement) || (el as HTMLButtonElement).disabled) return;
    const id = buttonSound(el.textContent ?? '', el.matches(SILENT_BUTTONS));
    if (id) playSound(id, 0, storage);
  });
}
