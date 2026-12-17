import { describe, expect, it } from 'vitest';
import { TABS, tabBarHtml } from '../src/screens/tabBar';
import { buttonSound } from '../src/screens/buttonSounds';

describe('barra de abas', () => {
  it('cinco abas, na ordem combinada, cada uma com ícone', () => {
    expect(TABS.map((t) => t.label)).toEqual(['Mago', 'Foco', 'Objetivos', 'Desejos', 'Aventura']);
    for (const t of TABS) expect(t.icon).toContain('<svg');
  });

  it.each(TABS.map((t) => t.id))('só a aba "%s" fica marcada quando é a atual', (id) => {
    const html = tabBarHtml(id);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`data-tab-go="${id}" aria-current="page"`));
  });

  it('as abas tocam o clique; as voltas novas tocam o som de voltar', () => {
    for (const t of TABS) expect(buttonSound(t.label, false)).toBe('clique');
    expect(buttonSound('← Mago', false)).toBe('voltar');
    expect(buttonSound('← Aventura', false)).toBe('voltar');
  });
});
