import { afterEach, describe, expect, it } from 'vitest';
import { pipSupported } from '../src/screens/focusPip';

const g = globalThis as unknown as { window?: unknown };

function fakeWindow(opts: { api: boolean; finePointer: boolean }): void {
  g.window = {
    ...(opts.api ? { documentPictureInPicture: { requestWindow: async () => ({}), window: null } } : {}),
    matchMedia: (q: string) => ({ matches: q === '(pointer: fine)' && opts.finePointer }),
  };
}

afterEach(() => {
  delete g.window;
});

describe('janela flutuante do Pomodoro: quando aparece', () => {
  it('computador com Chrome/Edge (API e mouse): aparece', () => {
    fakeWindow({ api: true, finePointer: true });
    expect(pipSupported()).toBe(true);
  });

  it('navegador sem a API (Safari, Firefox, celular): não aparece', () => {
    fakeWindow({ api: false, finePointer: true });
    expect(pipSupported()).toBe(false);
  });

  it('tela de toque (tablet ou celular com a API): não aparece', () => {
    fakeWindow({ api: true, finePointer: false });
    expect(pipSupported()).toBe(false);
  });
});
