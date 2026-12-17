// Prévia dos sons (só em `npm run dev`, endereço /som.html). Não entra no site.
import '@fontsource/jersey-10/latin-400.css';
import { BATTLE_THEME, HUB_THEME, loopLength, type Song } from './music';
import { currentMusic, playMusic, playSound, stopMusic } from './player';
import { setSoundOn, soundOn } from './settings';
import { SOUNDS, SOUND_IDS, soundLength, type SoundId } from './sounds';

const root = document.getElementById('demo')!;

/** Uma luta de mentira, para ouvir os sons em sequência. */
const SEQUENCE: { id: SoundId; wait: number; text: string }[] = [
  { id: 'golpe', wait: 650, text: 'O mago bate com o galho.' },
  { id: 'dano', wait: 650, text: 'O slime revida.' },
  { id: 'defesa', wait: 650, text: 'O mago se defende.' },
  { id: 'magia', wait: 750, text: 'O mago lança uma magia.' },
  { id: 'cura', wait: 750, text: 'O mago recupera vida.' },
  { id: 'inimigoCai', wait: 750, text: 'O slime cai.' },
  { id: 'vitoria', wait: 1600, text: 'Vitória!' },
];

root.innerHTML = `
  <header>
    <p class="eyebrow">MARCOS RPG · Amostra de sons (16/12/2026)</p>
    <h1>Sons do jogo</h1>
    <p class="lead">Efeitos da batalha e dos botões, compostos do zero no código, no estilo chiptune (8 bits), para combinar com a pixel art.
      Nenhum arquivo de áudio: o navegador sintetiza na hora. <strong>Já estão no jogo.</strong></p>
  </header>
  <section class="block block--new">
    <p class="eyebrow">Músicas · 17/12/2026 · já no jogo</p>
    <h2>Músicas</h2>
    <p class="note"><strong>Batalha:</strong> Lá menor, tensa mas sem pressa (volta de ${loopLength(BATTLE_THEME).toFixed(1).replace('.', ',')} s), com bateria.
      <strong>Início:</strong> Ré menor, calma e um pouco melancólica (volta de ${loopLength(HUB_THEME).toFixed(1).replace('.', ',')} s), sem bateria.
      As duas se repetem sem emenda. Use “Golpe por cima” para ouvir os efeitos junto.</p>
    <div class="row">
      <button type="button" data-music="battle">Tocar a da batalha</button>
      <button type="button" data-music="hub">Tocar a do início</button>
      <button type="button" class="ghost" data-hit>Golpe por cima</button>
    </div>
  </section>
  <section class="block">
    <h2>Ouça um por um</h2>
    <div class="grid">
      ${SOUND_IDS.map(
        (id) => `<button type="button" data-play="${id}">${SOUNDS[id].label}<small>${soundLength(SOUNDS[id]).toFixed(2).replace('.', ',')} s</small></button>`,
      ).join('')}
    </div>
  </section>
  <section class="block">
    <h2>Numa luta</h2>
    <p class="note">Os sons em sequência, no ritmo aproximado de uma batalha.</p>
    <button type="button" data-seq>Tocar a luta</button>
    <p class="status" data-status aria-live="polite"></p>
  </section>
  <section class="block">
    <h2>Som ligado ou desligado</h2>
    <p class="note">A escolha fica guardada no navegador, separada do progresso (não entra no backup). No jogo, o botão fica
      no topo da tela de batalha e da tela inicial.</p>
    <button type="button" class="toggle" data-toggle></button>
  </section>
`;

const SONGS: Record<string, { song: Song; name: string }> = { battle: { song: BATTLE_THEME, name: 'a da batalha' }, hub: { song: HUB_THEME, name: 'a do início' } };
const musicBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-music]')];
const paintMusic = () => {
  for (const b of musicBtns) {
    const { song, name } = SONGS[b.dataset.music!];
    const on = currentMusic() === song;
    b.textContent = on ? `Parar ${name}` : `Tocar ${name}`;
    b.setAttribute('aria-pressed', String(on));
  }
};
for (const b of musicBtns)
  b.addEventListener('click', () => {
    const { song } = SONGS[b.dataset.music!];
    if (currentMusic() === song) stopMusic();
    else playMusic(song);
    paintMusic();
  });
root.querySelector('[data-hit]')!.addEventListener('click', () => playSound('golpe'));

const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!;
const status = root.querySelector<HTMLElement>('[data-status]')!;

function paintToggle(): void {
  const on = soundOn(localStorage);
  toggle.textContent = on ? '🔊 Som ligado' : '🔇 Som desligado';
  toggle.classList.toggle('is-off', !on);
  toggle.setAttribute('aria-pressed', String(on));
}
paintToggle();

toggle.addEventListener('click', () => {
  setSoundOn(localStorage, !soundOn(localStorage));
  if (!soundOn(localStorage)) stopMusic();
  paintToggle();
  paintMusic();
});

root.querySelectorAll<HTMLButtonElement>('[data-play]').forEach((b) =>
  b.addEventListener('click', () => playSound(b.dataset.play as SoundId)),
);

let running = false;
root.querySelector('[data-seq]')!.addEventListener('click', async () => {
  if (running) return;
  running = true;
  for (const step of SEQUENCE) {
    status.textContent = step.text;
    playSound(step.id);
    await new Promise((r) => setTimeout(r, step.wait));
  }
  status.textContent = '';
  running = false;
});

document.head.insertAdjacentHTML(
  'beforeend',
  `<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #120e0c; color: #e8d9c0; font: 15px/1.5 system-ui, sans-serif; }
  #demo { max-width: 860px; margin: 0 auto; padding: 24px 16px 64px; }
  h1, h2, .eyebrow, button { font-family: 'Jersey 10', system-ui, sans-serif; font-weight: 400; letter-spacing: .02em; }
  h1 { font-size: 44px; margin: 0 0 8px; line-height: 1; }
  h2 { font-size: 30px; margin: 0 0 8px; }
  .eyebrow { margin: 0 0 4px; color: #f2c868; font-size: 20px; }
  .lead, .note { color: #b09b80; margin: 0 0 12px; max-width: 64ch; }
  .lead strong { color: #e8d9c0; }
  header { margin-bottom: 24px; }
  .block { background: #2e231c; box-shadow: 0 0 0 3px #0d0b0a; padding: 20px; margin: 0 3px 24px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
  button { font-size: 22px; padding: 6px 16px 8px; border: 0; background: #80613f; color: #f4ecd8; cursor: pointer;
    box-shadow: inset 0 -3px 0 #5c4330, 0 0 0 3px #0d0b0a; }
  button:active { transform: translateY(2px); box-shadow: inset 0 -1px 0 #5c4330, 0 0 0 3px #0d0b0a; }
  button small { display: block; font-size: 15px; opacity: .7; }
  button:focus-visible { outline: 3px dashed #f2c868; outline-offset: 4px; }
  .toggle.is-off { background: #43342a; color: #b09b80; box-shadow: inset 0 -3px 0 #2e231c, 0 0 0 3px #0d0b0a; }
  .row { display: flex; flex-wrap: wrap; gap: 12px; }
  .block--new { box-shadow: 0 0 0 3px #f2c868; }
  button.ghost { background: #43342a; box-shadow: inset 0 -3px 0 #2e231c, 0 0 0 3px #0d0b0a; }
  .note strong { color: #e8d9c0; }
  .status { min-height: 1.5em; color: #f2c868; margin: 12px 0 0; }
  </style>`,
);
