/**
 * Janela flutuante do Pomodoro (18/12/2026): uma janelinha que fica por cima dos outros
 * programas, com o mago, o tempo, a fase e o botão Pausar/Continuar.
 *
 * Só no computador, onde o navegador tem a "Document Picture-in-Picture" (Chrome e Edge).
 * No celular o botão não aparece (decidido com o usuário: no iPhone o Safari congela a
 * página ao sair dele). O tempo continua vindo da hora real, no Foco; aqui é só a vista.
 */
import { mountMiniScene, type MiniSceneOptions } from './miniScene';

interface DocumentPip {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  readonly window: Window | null;
}

function pipApi(): DocumentPip | null {
  return (window as unknown as { documentPictureInPicture?: DocumentPip }).documentPictureInPicture ?? null;
}

/** O navegador permite? (computador com mouse e Chrome/Edge recentes) */
export function pipSupported(): boolean {
  return pipApi() !== null && window.matchMedia('(pointer: fine)').matches;
}

export interface PipView {
  clock: string;
  /** Quanto do Pomodoro já passou (0 a 1). */
  fraction: number;
  running: boolean;
}

export interface FocusPip {
  render(view: PipView): void;
  /** Pomodoro concluído: mostra o aviso e troca o botão por "Fechar". */
  renderDone(text: string): void;
  close(): void;
}

export interface FocusPipHandlers {
  onToggle(): void;
  /** Chamado a cada meio segundo pela própria janelinha (ela não sofre a lentidão de aba escondida). */
  onTick(): void;
  onClosed(): void;
}

/** Tamanho pedido (o navegador pode ajustar; a pessoa pode redimensionar). */
const PIP_SIZE = { width: 320, height: 330 };

export async function openFocusPip(scene: MiniSceneOptions, handlers: FocusPipHandlers): Promise<FocusPip | null> {
  const api = pipApi();
  if (!api) return null;
  const win = await api.requestWindow(PIP_SIZE);
  const doc = win.document;

  // Mesmo visual do jogo: copia os estilos, as fontes e as texturas (variáveis da raiz).
  for (const node of document.querySelectorAll('link[rel="stylesheet"], style')) doc.head.append(node.cloneNode(true));
  doc.documentElement.style.cssText = document.documentElement.style.cssText;
  doc.title = 'MARCOS · Foco';
  doc.body.className = 'pip';
  doc.body.innerHTML = `
    <main class="pip__main">
      <div class="arena pip__arena" aria-hidden="true"><canvas class="arena__scene" data-pip-scene></canvas></div>
      <p class="timer__clock pip__clock" data-pip-clock role="timer" aria-live="off"></p>
      <div class="timer__bar pip__bar"><div class="timer__fill" data-pip-fill></div></div>
      <div class="pip__row">
        <span class="timer__state pip__state" data-pip-state></span>
        <button type="button" class="btn btn--primary pip__toggle" data-pip-toggle></button>
      </div>
    </main>`;

  const q = <T extends HTMLElement>(sel: string) => doc.querySelector<T>(sel)!;
  const clockEl = q('[data-pip-clock]');
  const fillEl = q('[data-pip-fill]');
  const stateEl = q('[data-pip-state]');
  const toggleEl = q<HTMLButtonElement>('[data-pip-toggle]');
  // O mago usa o relógio de quadros da janelinha: continua animando com a principal minimizada.
  const mini = mountMiniScene(q<HTMLCanvasElement>('[data-pip-scene]'), { ...scene, raf: (cb) => win.requestAnimationFrame(cb) });

  let done = false;
  toggleEl.addEventListener('click', () => (done ? win.close() : handlers.onToggle()));
  const timer = win.setInterval(() => handlers.onTick(), 500);
  win.addEventListener(
    'pagehide',
    () => {
      win.clearInterval(timer);
      mini.stop();
      handlers.onClosed();
    },
    { once: true },
  );

  return {
    render(view) {
      clockEl.textContent = view.clock;
      fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, view.fraction))})`;
      stateEl.textContent = view.running ? 'Focando…' : 'Pausado';
      toggleEl.textContent = view.running ? 'Pausar' : 'Continuar';
      mini.setPaused(!view.running);
      doc.title = `${view.clock} · Foco`;
    },
    renderDone(text) {
      done = true;
      win.clearInterval(timer);
      clockEl.textContent = '00:00';
      fillEl.style.transform = 'scaleX(1)';
      stateEl.textContent = text;
      toggleEl.textContent = 'Fechar';
      mini.setPaused(true);
      doc.title = 'Pomodoro concluído!';
    },
    close() {
      win.close();
    },
  };
}
