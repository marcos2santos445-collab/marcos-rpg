import { describe, expect, it } from 'vitest';
import {
  addWish,
  categoriesInUse,
  categoryChoices,
  categoryLabel,
  cleanCategory,
  groupByCategory,
  completeWish,
  deleteWish,
  formatMoney,
  newWish,
  parseMoney,
  parseWish,
  savedPercent,
  setCategory,
  setPrice,
  setSaved,
  splitWishes,
  uncompleteWish,
  type WishSize,
} from '../src/productivity/wishes';
import { newSave, type SaveData } from '../src/storage/save';
import { addGoal, bigGoalXpThisWeek, completeGoal, goalXpToday, newGoal } from '../src/productivity/goals';

const NOW = new Date(2026, 11, 14, 10).getTime();

function withWish(size: WishSize = 'grande', priceCents: number | null = null, id = 'w'): SaveData {
  return addWish(newSave(), newWish({ id, title: 'Celular novo', size, priceCents, now: NOW }));
}

describe('dinheiro', () => {
  it('lê valores do jeito brasileiro (e alguns outros)', () => {
    expect(parseMoney('2500')).toBe(250000);
    expect(parseMoney('2.500')).toBe(250000);
    expect(parseMoney('2.500,90')).toBe(250090);
    expect(parseMoney('R$ 1.234.567,8')).toBe(123456780);
    expect(parseMoney('99,9')).toBe(9990);
    expect(parseMoney('99.90')).toBe(9990);
    expect(parseMoney('  ')).toBeNull();
  });

  it('recusa valores estranhos', () => {
    for (const bad of ['abc', '-10', '1,2,3', '2.50.0', '10,999', '1e5']) {
      expect(() => parseMoney(bad)).toThrow();
    }
    expect(() => parseMoney('999.999.999,00')).toThrow('Valor alto demais.');
  });

  it('mostra em reais', () => {
    expect(formatMoney(250090).replace(/\s/g, ' ')).toBe('R$ 2.500,90');
  });
});

describe('teto semanal de conquistas grandes: Ano, Vida e Desejos (15/12/2026)', () => {
  const DAY = 24 * 60 * 60 * 1000;
  function wishes(n: number, size: WishSize = 'sonho'): SaveData {
    let save = newSave();
    for (let i = 0; i < n; i++) save = addWish(save, newWish({ id: `w${i}`, title: `D${i}`, size, now: NOW }));
    return save;
  }

  it('criar e conquistar 5 Sonhos de uma vez rende só 200 XP e 800 de ouro na semana', () => {
    let save = wishes(5);
    const xp: number[] = [];
    for (let i = 0; i < 5; i++) {
      const r = completeWish(save, `w${i}`, NOW);
      save = r.save;
      xp.push(r.reward.xp);
    }
    expect(xp).toEqual([200, 0, 0, 0, 0]);
    expect(save).toMatchObject({ totalXp: 200, gold: 800 });
    expect(save.wishes.every((w) => w.doneAt === NOW)).toBe(true);
  });

  it('divide o teto com Ano e Vida, cortando o ouro na mesma proporção', () => {
    let save = addGoal(wishes(1, 'grande'), newGoal({ id: 'g', horizon: 'ano', title: 'G', difficulty: 'dificil', now: NOW }));
    save = { ...save, bigGoalXpByWeek: { '2026-12-14': 130 } };
    save = completeGoal(save, 'g', NOW).save; // 40 → 170
    const r = completeWish(save, 'w0', NOW);
    expect(r.reward).toEqual({ xp: 30, gold: 120, capped: true });
    expect(bigGoalXpThisWeek(r.save, NOW)).toBe(200);
    expect(goalXpToday(r.save, NOW)).toBe(0);
  });

  it('desfazer devolve o espaço à semana em que foi pago', () => {
    const later = NOW + 3 * DAY;
    const done = completeWish(wishes(1, 'grande'), 'w0', later).save;
    expect(bigGoalXpThisWeek(done, NOW)).toBe(100);
    const undone = uncompleteWish(done, 'w0');
    expect(bigGoalXpThisWeek(undone, NOW)).toBe(0);
    expect(undone).toMatchObject({ totalXp: 0, gold: 0 });
  });

  it('na segunda-feira seguinte o teto recomeça', () => {
    const save = { ...wishes(1), bigGoalXpByWeek: { '2026-12-14': 200 } };
    expect(completeWish(save, 'w0', NOW + 6 * DAY).reward.xp).toBe(0);
    expect(completeWish(save, 'w0', NOW + 7 * DAY).reward.xp).toBe(200);
  });
});

describe('desejos', () => {
  it('criar limpa o título e valida', () => {
    expect(newWish({ id: 'a', title: '  Celular   novo ', size: 'grande', now: NOW }).title).toBe('Celular novo');
    expect(() => newWish({ id: 'a', title: ' ', size: 'grande', now: NOW })).toThrow();
    expect(() => newWish({ id: 'a', title: 'x'.repeat(81), size: 'grande', now: NOW })).toThrow();
    expect(() => newWish({ id: 'a', title: 'X', size: 'grande', priceCents: 0, now: NOW })).toThrow();
  });

  it('"Consegui!" paga pelo tamanho: 20/50, 50/150, 100/400, 200/800', () => {
    const table: [WishSize, number, number][] = [
      ['pequena', 20, 50],
      ['media', 50, 150],
      ['grande', 100, 400],
      ['sonho', 200, 800],
    ];
    for (const [size, xp, gold] of table) {
      const { save, reward } = completeWish(withWish(size), 'w', NOW);
      expect(reward).toEqual({ xp, gold, capped: false });
      expect(save).toMatchObject({ totalXp: xp, gold });
    }
  });

  it('fica fora do teto diário de XP dos objetivos', () => {
    const save = { ...withWish('sonho'), goalXpByDay: { '2026-12-14': 200 } };
    expect(completeWish(save, 'w', NOW).reward.xp).toBe(200);
  });

  it('não paga duas vezes; desfazer devolve tudo', () => {
    const done = completeWish(withWish('grande'), 'w', NOW).save;
    expect(completeWish(done, 'w', NOW).reward).toEqual({ xp: 0, gold: 0, capped: false });
    const undone = uncompleteWish(done, 'w');
    expect(undone).toMatchObject({ totalXp: 0, gold: 0 });
    expect(undone.wishes[0]).toMatchObject({ doneAt: null, paid: null });
  });

  it('guardado e preço: percentual e limites', () => {
    let save = withWish('grande', 250000);
    save = setSaved(save, 'w', 80000);
    expect(savedPercent(save.wishes[0])).toBe(32);
    save = setSaved(save, 'w', 300000);
    expect(savedPercent(save.wishes[0])).toBe(100);
    expect(() => setSaved(save, 'w', -1)).toThrow();
    save = setPrice(save, 'w', null);
    expect(savedPercent(save.wishes[0])).toBeNull();
    expect(save.totalXp).toBe(0); // guardar dinheiro não dá XP
  });

  it('apagar mantém a recompensa recebida', () => {
    const done = completeWish(withWish('media'), 'w', NOW).save;
    const gone = deleteWish(done, 'w');
    expect(gone.wishes).toHaveLength(0);
    expect(gone.totalXp).toBe(50);
  });

  it('separa pendentes e conquistados', () => {
    let save = newSave();
    for (const [id, t] of [['a', 1], ['b', 2], ['c', 3]] as const) {
      save = addWish(save, newWish({ id, title: id, size: 'pequena', now: t }));
    }
    save = completeWish(save, 'a', 10).save;
    save = completeWish(save, 'c', 20).save;
    const { pending, done } = splitWishes(save.wishes);
    expect(pending.map((w) => w.id)).toEqual(['b']);
    expect(done.map((w) => w.id)).toEqual(['c', 'a']);
  });

  it('ao carregar, dados ruins são descartados', () => {
    expect(parseWish({ id: 'x', title: 'X', size: 'gigante' })).toBeNull();
    expect(parseWish({ id: 'x', title: 'X', size: 'media', priceCents: -5, savedCents: 'a' })).toMatchObject({
      priceCents: null,
      savedCents: 0,
      doneAt: null,
    });
  });
});

describe('subcategorias', () => {
  it('reaproveita a grafia já usada ou a sugerida (sem ligar para acentos e maiúsculas)', () => {
    let save = addWish(newSave(), newWish({ id: 'a', title: 'Zelda', size: 'media', category: 'jogos', now: 1 }));
    expect(save.wishes[0].category).toBe('Jogos');
    save = addWish(save, newWish({ id: 'b', title: 'Sofá', size: 'grande', category: 'Coisas da sala', now: 2 }));
    save = addWish(save, newWish({ id: 'c', title: 'Tapete', size: 'pequena', category: 'coisas  da SALA', now: 3 }));
    expect(save.wishes.map((w) => w.category)).toEqual(['Jogos', 'Coisas da sala', 'Coisas da sala']);
    expect(categoriesInUse(save.wishes)).toEqual(['Coisas da sala', 'Jogos']);
  });

  it('sem categoria é permitido e não aparece na lista de categorias', () => {
    const save = withWish();
    expect(save.wishes[0].category).toBe('');
    expect(categoriesInUse(save.wishes)).toEqual([]);
  });

  it('fichas: Geral, as prontas e depois as criadas pela pessoa', () => {
    const save = addWish(newSave(), newWish({ id: 'a', title: 'Bola', size: 'pequena', category: 'Esportes', now: 1 }));
    expect(categoryChoices(save.wishes)).toEqual(['', 'Roupas', 'Casa', 'Jogos', 'Livros', 'Eletrônicos', 'Viagens', 'Experiências', 'Esportes']);
    expect(categoryLabel('')).toBe('Geral');
  });

  it('"Geral" é o mesmo que sem categoria; "Itens para casa" antigo vira "Casa"', () => {
    expect(cleanCategory('geral')).toBe('');
    expect(cleanCategory('  ')).toBe('');
    expect(cleanCategory('Itens para CASA')).toBe('Casa');
    expect(cleanCategory('esportes')).toBe('Esportes');
    expect(parseWish({ id: 'x', title: 'Sofá', size: 'grande', category: 'Itens para casa' })?.category).toBe('Casa');
  });

  it('agrupa em blocos: prontas na ordem, criadas depois, Geral no fim, só blocos com desejos', () => {
    let save = newSave();
    const add = (id: string, category: string) =>
      (save = addWish(save, newWish({ id, title: id, size: 'media', category, now: save.wishes.length })));
    add('a', '');
    add('b', 'Livros');
    add('c', 'Esportes');
    add('d', 'Roupas');
    add('e', 'livros');
    const groups = groupByCategory(save.wishes);
    expect(groups.map((g) => g.label)).toEqual(['Roupas', 'Livros', 'Esportes', 'Geral']);
    expect(groups[1].wishes.map((w) => w.id)).toEqual(['b', 'e']);
  });

  it('trocar categoria e limite de tamanho', () => {
    const save = setCategory(withWish(), 'w', 'eletronicos');
    expect(save.wishes[0].category).toBe('Eletrônicos');
    expect(() => setCategory(save, 'w', 'x'.repeat(31))).toThrow();
  });
});
