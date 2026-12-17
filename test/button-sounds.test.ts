import { describe, expect, it } from 'vitest';
import { buttonSound, isBackLabel } from '../src/screens/buttonSounds';

describe('sons dos botões', () => {
  it.each(['← Início', '  ← Início', 'Voltar ao início', 'Voltar ao diário'])('"%s" toca o som de voltar', (t) => {
    expect(isBackLabel(t)).toBe(true);
    expect(buttonSound(t, false)).toBe('voltar');
  });

  it.each(['Lutar', 'Focar', 'Abrir', 'Próxima batalha', 'Para a batalha', 'Voltagem'])('"%s" toca o clique', (t) => {
    expect(buttonSound(t, false)).toBe('clique');
  });

  it('botão com som próprio fica calado', () => {
    expect(buttonSound('Atacar', true)).toBeNull();
    expect(buttonSound('← Início', true)).toBeNull();
  });
});
