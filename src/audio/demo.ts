// Prévia dos sons (só em `npm run dev`, endereço /som.html). Não entra no site.
import '@fontsource/jersey-10/latin-400.css';
import { playSound } from './player';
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
    <h1>Sons da batalha</h1>
    <p class="lead">Oito efeitos compostos do zero no código, no estilo chiptune (8 bits), para combinar com a pixel art.
      Nenhum arquivo de áudio: o navegador sintetiza na hora. <strong>Já estão no jogo, na batalha.</strong></p>
  </header>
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
  paintToggle();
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
  body { margin: 0; background: #120f1f; color: #ece8f7; font: 15px/1.5 system-ui, sans-serif; }
  #demo { max-width: 860px; margin: 0 auto; padding: 24px 16px 64px; }
  h1, h2, .eyebrow, button { font-family: 'Jersey 10', system-ui, sans-serif; font-weight: 400; letter-spacing: .02em; }
  h1 { font-size: 44px; margin: 0 0 8px; line-height: 1; }
  h2 { font-size: 30px; margin: 0 0 8px; }
  .eyebrow { margin: 0 0 4px; color: #f4c95d; font-size: 20px; }
  .lead, .note { color: #a49cc4; margin: 0 0 12px; max-width: 64ch; }
  .lead strong { color: #ece8f7; }
  header { margin-bottom: 24px; }
  .block { background: #1c1733; box-shadow: 0 0 0 3px #0b0818; padding: 20px; margin: 0 3px 24px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
  button { font-size: 22px; padding: 6px 16px 8px; border: 0; background: #7b61ff; color: #fff; cursor: pointer;
    box-shadow: inset 0 -3px 0 #5236d9, 0 0 0 3px #0b0818; }
  button:active { transform: translateY(2px); box-shadow: inset 0 -1px 0 #5236d9, 0 0 0 3px #0b0818; }
  button small { display: block; font-size: 15px; opacity: .7; }
  button:focus-visible { outline: 3px dashed #f4c95d; outline-offset: 4px; }
  .toggle.is-off { background: #2a2348; color: #a49cc4; box-shadow: inset 0 -3px 0 #1c1733, 0 0 0 3px #0b0818; }
  .status { min-height: 1.5em; color: #f4c95d; margin: 12px 0 0; }
  </style>`,
);
