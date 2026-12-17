// Liga as texturas em pixel da interface (escolhidas em 17/12/2026): parede de
// pedra da torre no fundo e veios de madeira nos cartões e botões. Os desenhos
// ficam em src/art/v3/textures.ts; aqui só viram variáveis do CSS.
import { toPngUrl } from '../art/v2/render';
import { grainOverlay, stoneBackground } from '../art/v3/textures';

/** Escurece as bordas da tela por cima da pedra, para o meio ficar em destaque. */
const SHADE = 'radial-gradient(ellipse at 50% 35%, rgba(13, 11, 10, 0) 30%, rgba(13, 11, 10, 0.65) 100%)';

export function applyTextures(root: HTMLElement = document.documentElement): void {
  // Desenhos pequenos, ampliados 3× pelo CSS (sem borrar).
  root.style.setProperty('--bg-texture', `url(${toPngUrl(stoneBackground())})`);
  root.style.setProperty('--bg-texture-size', '192px 192px');
  root.style.setProperty('--bg-shade', SHADE);
  root.style.setProperty('--tex-grain', `url(${toPngUrl(grainOverlay())})`);
  root.style.setProperty('--tex-grain-size', '144px 72px');
}
