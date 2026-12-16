import { describe, expect, it } from 'vitest';
import { BASE_ATTRIBUTES } from '../src/core/balance';
import { attributesAtLevel } from '../src/game/characters/mage';

describe('attributesAtLevel — seção 5', () => {
  it('nível 1 usa os valores base', () => {
    expect(attributesAtLevel(1)).toEqual(BASE_ATTRIBUTES);
  });

  it('nível 2 aplica um ganho automático', () => {
    expect(attributesAtLevel(2)).toEqual({
      vida: 110,
      mana: 23,
      ataqueFisico: 12,
      poderMagico: 7,
      defesaFisica: 6,
      resistenciaMagica: 6,
      velocidade: 10.5,
    });
  });

  it('nível 10 aplica nove ganhos', () => {
    const a = attributesAtLevel(10);
    expect(a.vida).toBe(190);
    expect(a.mana).toBe(47);
    expect(a.velocidade).toBe(14.5);
  });

  it('não altera os valores base originais', () => {
    attributesAtLevel(30);
    expect(BASE_ATTRIBUTES.vida).toBe(100);
  });
});
