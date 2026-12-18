import { POMODORO } from '../core/balance';
import { nextBattle, scenePhase } from '../game/combat/battles';
import { levelFromTotalXp } from '../game/progression/xp';
import {
  POMODORO_OPTIONS,
  dayKey,
  elapsedMs,
  finishPomodoro,
  formatClock,
  isComplete,
  isRunning,
  pauseSession,
  remainingMs,
  resumeSession,
  startSession,
  type PomodoroReward,
} from '../productivity/pomodoro';
import { loadSave, writeSave, type KeyValueStorage } from '../storage/save';
import { ICONS, starBurst } from './art';
import { mountMiniScene, type MiniScene, type MiniSceneOptions } from './miniScene';
import { openFocusPip, pipSupported, type FocusPip } from './focusPip';
import { mageOutfit } from '../game/characters/mage';

export interface FocusNav {
  onExit(): void;
}

const TICK_MS = 500;
const BASE_TITLE = 'MARCOS RPG';

/** Para tocar o aviso sonoro é preciso um toque do usuário antes; guardamos o contexto aqui. */
let audio: AudioContext | null = null;

/** Devolve a limpeza (relógio e avisos), para quando se troca de aba sem passar pelo "voltar". */
export function mountFocus(root: HTMLElement, storage: KeyValueStorage, nav: FocusNav): () => void {
  let tick: number | undefined;
  let arena: MiniScene | null = null;
  /** Janela flutuante aberta (só no computador). */
  let pip: FocusPip | null = null;
  let sceneOpts: MiniSceneOptions | null = null;

  root.innerHTML = `
    <main class="focus">
      <header class="focus__top">
        <button type="button" class="link-btn" data-back>← Mago</button>
        <span class="eyebrow">Foco</span>
      </header>
      <section class="focus__body" data-body></section>
    </main>`;

  const body = root.querySelector<HTMLElement>('[data-body]')!;
  const main = root.querySelector<HTMLElement>('main')!;

  function closePip(): void {
    pip?.close();
    pip = null;
  }

  function stopArena(): void {
    arena?.stop();
    arena = null;
  }

  function dispose(): void {
    window.clearInterval(tick);
    closePip();
    stopArena();
    document.removeEventListener('visibilitychange', onVisibility);
    document.title = BASE_TITLE;
  }

  function leave(): void {
    dispose();
    nav.onExit();
  }

  /** Com o Pomodoro rodando, a barra de abas some (só a volta fica). */
  function setRunning(running: boolean): void {
    main.classList.toggle('focus--running', running);
  }

  function onVisibility(): void {
    if (!document.hidden) update();
  }

  root.querySelector('[data-back]')!.addEventListener('click', leave);
  document.addEventListener('visibilitychange', onVisibility);

  // ------------------------------------------------------------ telas

  function showChoose(): void {
    closePip();
    stopArena();
    window.clearInterval(tick);
    setRunning(false);
    document.title = BASE_TITLE;
    const save = loadSave(storage);
    const today = save.focusMinutesByDay[dayKey(Date.now())] ?? 0;
    const cap = POMODORO.dailyRewardCapMinutes;
    const capReached = today >= cap;

    body.innerHTML = `
      <h1 class="focus__title">Pomodoro</h1>
      <p class="focus__sub">Escolha a duração. A recompensa chega quando o tempo de foco terminar.</p>
      <div class="options">
        ${POMODORO_OPTIONS.map(
          (o) => `
          <button type="button" class="option" data-start="${o.id}">
            ${ICONS.tomato}
            <span class="option__time">${o.minutes}<small>min</small></span>
            <span class="option__reward">+${o.xp} XP · +${o.gold} ouro</span>
          </button>`,
        ).join('')}
      </div>
      <p class="focus__today">Hoje: <strong>${formatMinutes(today)}</strong> de foco ·
        recompensa até ${formatMinutes(cap)} por dia</p>
      ${
        capReached
          ? '<p class="focus__warn">Você já chegou ao limite de hoje: o Pomodoro funciona, mas sem XP nem ouro.</p>'
          : ''
      }
      ${notifyButton()}`;

    body.querySelectorAll<HTMLButtonElement>('[data-start]').forEach((btn) =>
      btn.addEventListener('click', () => {
        unlockAudio();
        const s = loadSave(storage);
        s.activePomodoro = startSession(btn.dataset.start!, Date.now());
        writeSave(storage, s);
        showRunning();
      }),
    );
    bindNotify();
  }

  function showRunning(): void {
    const save = loadSave(storage);
    const session = save.activePomodoro;
    if (!session) return showChoose();
    setRunning(true);
    const next = nextBattle(save.completedBattles);
    const foeId = next?.enemies[0] ?? 'slime';

    body.innerHTML = `
      <div class="arena" aria-hidden="true">
        <canvas class="arena__scene" data-arena></canvas>
      </div>
      <div class="timer">
        <p class="timer__clock" data-clock role="timer" aria-live="off"></p>
        <div class="timer__bar"><div class="timer__fill" data-fill></div></div>
        <p class="timer__state" data-state></p>
      </div>
      <div class="actions__row">
        <button type="button" class="btn btn--primary" data-toggle></button>
        <button type="button" class="btn btn--ghost" data-cancel>Cancelar</button>
      </div>
      <p class="focus__note">Pode sair desta tela ou minimizar: o tempo continua contando.</p>
      ${
        pipSupported()
          ? '<button type="button" class="link-btn focus__notify" data-pip>Abrir janela flutuante</button>'
          : ''
      }
      ${notifyButton()}`;

    // O mago treina contra o próximo inimigo enquanto o tempo corre (só desenho).
    sceneOpts = {
      phase: scenePhase(save.completedBattles),
      mageX: 124,
      outfit: mageOutfit(save.completedBattles),
      foeId,
      foeX: 184,
      // Aproxima nos dois (recorte de 192×108, mesma proporção da cena)
      view: { x: 58, y: 66, w: 192, h: 108 },
    };
    stopArena();
    arena = mountMiniScene(body.querySelector<HTMLCanvasElement>('[data-arena]')!, sceneOpts);

    body.querySelector('[data-toggle]')!.addEventListener('click', togglePause);

    body.querySelector('[data-pip]')?.addEventListener('click', async () => {
      if (pip) return closePip();
      try {
        pip = await openFocusPip(sceneOpts!, {
          onToggle: togglePause,
          onTick: update,
          onClosed: () => {
            pip = null;
            pipButtonText();
          },
        });
      } catch {
        pip = null; // o navegador recusou (ex.: sem o toque do usuário)
      }
      pipButtonText();
      update();
    });

    body.querySelector('[data-cancel]')!.addEventListener('click', () => {
      if (!window.confirm('Cancelar este Pomodoro? O tempo feito não dá recompensa.')) return;
      const s = loadSave(storage);
      s.activePomodoro = null;
      writeSave(storage, s);
      showChoose();
    });
    bindNotify();

    window.clearInterval(tick);
    tick = window.setInterval(update, TICK_MS);
    update();
  }

  function togglePause(): void {
    unlockAudio();
    const s = loadSave(storage);
    if (!s.activePomodoro) return showChoose();
    const now = Date.now();
    s.activePomodoro = isRunning(s.activePomodoro)
      ? pauseSession(s.activePomodoro, now)
      : resumeSession(s.activePomodoro, now);
    writeSave(storage, s);
    update();
  }

  function pipButtonText(): void {
    const btn = body.querySelector<HTMLElement>('[data-pip]');
    if (btn) btn.textContent = pip ? 'Fechar janela flutuante' : 'Abrir janela flutuante';
  }

  function showDone(reward: PomodoroReward, levelBefore: number, levelAfter: number): void {
    window.clearInterval(tick);
    stopArena();
    // A janelinha fica com o aviso até a pessoa fechar.
    pip?.renderDone(reward.xp > 0 ? `Concluído! +${reward.xp} XP` : 'Concluído!');
    pip = null;
    setRunning(false);
    document.title = BASE_TITLE;
    const gained = reward.xp > 0 || reward.gold > 0;
    body.innerHTML = `
      <div class="done">
        <div class="result__burst" aria-hidden="true">${starBurst()}</div>
        <h1 class="done__title">Pomodoro concluído!</h1>
        <p class="done__minutes">${reward.focusMinutes} minutos de foco</p>
        ${gained ? `<p class="done__reward">+${reward.xp} XP · +${reward.gold} ouro</p>` : ''}
        ${
          reward.capped
            ? `<p class="focus__warn">${
                gained
                  ? 'Parte da recompensa passou do limite de 8 h de hoje.'
                  : 'Você já passou do limite de 8 h de hoje, então este não deu XP nem ouro.'
              }</p>`
            : ''
        }
        ${levelAfter > levelBefore ? `<p class="done__level">Subiu para o nível ${levelAfter}!</p>` : ''}
        <div class="done__actions">
          <button type="button" class="btn btn--primary" data-again>Outro Pomodoro</button>
          <button type="button" class="btn btn--ghost" data-home>Voltar ao Mago</button>
        </div>
      </div>`;
    body.querySelector('[data-again]')!.addEventListener('click', showChoose);
    body.querySelector('[data-home]')!.addEventListener('click', leave);
  }

  // ------------------------------------------------------------ relógio

  function update(): void {
    const save = loadSave(storage);
    const session = save.activePomodoro;
    if (!session) return;
    const now = Date.now();

    if (isComplete(session, now)) {
      const levelBefore = levelFromTotalXp(save.totalXp).level;
      const result = finishPomodoro(save, now);
      if (!result) return;
      writeSave(storage, result.save);
      alertFinished(result.reward);
      showDone(result.reward, levelBefore, levelFromTotalXp(result.save.totalXp).level);
      return;
    }

    const clock = body.querySelector<HTMLElement>('[data-clock]');
    if (!clock) return;
    const running = isRunning(session);
    const left = formatClock(remainingMs(session, now));
    clock.textContent = left;
    body.querySelector<HTMLElement>('[data-fill]')!.style.transform =
      `scaleX(${elapsedMs(session, now) / session.durationMs})`;
    body.querySelector<HTMLElement>('[data-state]')!.textContent = running ? 'Focando…' : 'Pausado';
    body.querySelector<HTMLElement>('[data-toggle]')!.textContent = running ? 'Pausar' : 'Continuar';
    arena?.setPaused(!running);
    pip?.render({ clock: left, fraction: elapsedMs(session, now) / session.durationMs, running });
    document.title = `${left} · Foco — MARCOS`;
  }

  // ------------------------------------------------------------ avisos

  function notifyButton(): string {
    if (!('Notification' in window) || Notification.permission !== 'default') return '';
    return '<button type="button" class="link-btn focus__notify" data-notify>Avisar com notificação quando terminar</button>';
  }

  function bindNotify(): void {
    body.querySelector('[data-notify]')?.addEventListener('click', async (e) => {
      await Notification.requestPermission();
      (e.target as HTMLElement).remove();
    });
  }

  if (loadSave(storage).activePomodoro) showRunning();
  else showChoose();
  return dispose;
}

function unlockAudio(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    audio = null;
  }
}

function alertFinished(reward: PomodoroReward): void {
  // Som curto (duas notas), se o navegador permitir.
  if (audio) {
    const now = audio.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = audio!.createOscillator();
      const gain = audio!.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.25 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.25 + 0.22);
      osc.connect(gain).connect(audio!.destination);
      osc.start(now + i * 0.25);
      osc.stop(now + i * 0.25 + 0.25);
    });
  }
  navigator.vibrate?.([200, 100, 200]);

  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    const text = reward.xp > 0 ? `+${reward.xp} XP · +${reward.gold} ouro` : 'Tempo de foco concluído.';
    const show = async () => {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification('Pomodoro concluído!', { body: text, icon: './icons/icon-192.png' });
      else new Notification('Pomodoro concluído!', { body: text, icon: './icons/icon-192.png' });
    };
    show().catch(() => undefined);
  }
}

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
