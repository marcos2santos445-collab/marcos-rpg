// Botão de som ligado/desligado (início e batalha). A escolha fica em
// src/audio/settings.ts, numa chave própria, fora do save.
import { toPngUrl } from '../art/v2/render';
import { ui3Icon } from '../art/v3/ui';
import { playSound, refreshMusic } from '../audio/player';
import { setSoundOn, soundOn } from '../audio/settings';
import type { KeyValueStorage } from '../storage/save';

let cache: { sound: string; mute: string } | null = null;
const icons = () => (cache ??= { sound: toPngUrl(ui3Icon('sound')), mute: toPngUrl(ui3Icon('mute')) });

/** HTML do botão; depois chame `wireSoundToggle` para ligar o clique. */
export function soundToggleHtml(storage: KeyValueStorage, extraClass = ''): string {
  const src = soundOn(storage) ? icons().sound : icons().mute;
  return `<button type="button" class="sound-toggle ${extraClass}" data-sound-toggle><img src="${src}" alt="" /></button>`;
}

export function wireSoundToggle(root: ParentNode, storage: KeyValueStorage): void {
  const btn = root.querySelector<HTMLButtonElement>('[data-sound-toggle]');
  if (!btn) return;
  const img = btn.querySelector('img')!;
  const paint = () => {
    const on = soundOn(storage);
    img.src = on ? icons().sound : icons().mute;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Som ligado (toque para desligar)' : 'Som desligado (toque para ligar)');
    btn.title = on ? 'Som ligado' : 'Som desligado';
  };
  paint();
  btn.addEventListener('click', () => {
    const on = !soundOn(storage);
    setSoundOn(storage, on);
    paint();
    refreshMusic();
    // Ao ligar, um toque curto confirma que o som está saindo.
    if (on) playSound('defesa', 0, storage);
  });
}
