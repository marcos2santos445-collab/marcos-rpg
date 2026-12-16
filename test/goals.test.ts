import { describe, expect, it } from 'vitest';
import {
  addEntry,
  addGoal,
  findDuplicate,
  parseGoal,
  removeEntry,
  sortedEntries,
  unnamedCount,
  updateEntry,
  changeCount,
  completeGoal,
  deleteGoal,
  goalXpToday,
  bigGoalXpThisWeek,
  isVisible,
  newGoal,
  periodKey,
  todaySummary,
  uncompleteGoal,
  visibleGoals,
  type Difficulty,
  type Horizon,
} from '../src/productivity/goals';
import { newSave, type SaveData } from '../src/storage/save';

// Segunda-feira, 14/12/2026, 10:00 (horário local)
const NOW = new Date(2026, 11, 14, 10, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

function withGoal(horizon: Horizon, difficulty: Difficulty, target: number | null = null, id = 'g'): SaveData {
  return addGoal(newSave(), newGoal({ id, horizon, title: 'Teste', difficulty, target, now: NOW }));
}

describe('criar objetivo', () => {
  it('limpa espaços e guarda os dados', () => {
    const g = newGoal({ id: 'a', horizon: 'dia', title: '  Lavar   a louça ', difficulty: 'simples', now: NOW });
    expect(g).toMatchObject({ title: 'Lavar a louça', target: null, count: 0, doneAt: null });
  });

  it('recusa título vazio, longo demais ou meta inválida', () => {
    const base = { id: 'a', horizon: 'vida' as const, difficulty: 'epico' as const, now: NOW };
    expect(() => newGoal({ ...base, title: '   ' })).toThrow();
    expect(() => newGoal({ ...base, title: 'x'.repeat(81) })).toThrow();
    expect(() => newGoal({ ...base, title: 'Filmes', target: 1 })).toThrow();
    expect(() => newGoal({ ...base, title: 'Filmes', target: 2.5 })).toThrow();
  });
});

describe('concluir e desfazer', () => {
  it('paga pela dificuldade: simples 10/30, média 20/75, difícil 40/150, épico 100/400', () => {
    const table: [Difficulty, number, number][] = [
      ['simples', 10, 30],
      ['media', 20, 75],
      ['dificil', 40, 150],
      ['epico', 100, 400],
    ];
    for (const [d, xp, gold] of table) {
      const { save, reward } = completeGoal(withGoal('ano', d), 'g', NOW);
      expect(reward).toEqual({ xp, gold, capped: false });
      expect(save).toMatchObject({ totalXp: xp, gold });
    }
  });

  it('concluir de novo não paga duas vezes', () => {
    const first = completeGoal(withGoal('dia', 'media'), 'g', NOW).save;
    const second = completeGoal(first, 'g', NOW);
    expect(second.reward.xp).toBe(0);
    expect(second.save.totalXp).toBe(20);
  });

  it('desfazer devolve o XP, o ouro e o espaço no teto do dia', () => {
    const done = completeGoal(withGoal('dia', 'dificil'), 'g', NOW).save;
    expect(goalXpToday(done, NOW)).toBe(40);
    const undone = uncompleteGoal(done, 'g');
    expect(undone).toMatchObject({ totalXp: 0, gold: 0 });
    expect(goalXpToday(undone, NOW)).toBe(0);
    expect(undone.goals[0]).toMatchObject({ doneAt: null, paid: null });
  });

  it('apagar mantém a recompensa já recebida', () => {
    const done = completeGoal(withGoal('dia', 'simples'), 'g', NOW).save;
    const gone = deleteGoal(done, 'g');
    expect(gone.goals).toHaveLength(0);
    expect(gone.totalXp).toBe(10);
  });
});

describe('teto diário de 200 XP', () => {
  it('Dia, Semana e Mês param de pagar depois de 200 XP no dia', () => {
    let save = newSave();
    for (let i = 0; i < 6; i++) {
      save = addGoal(save, newGoal({ id: `d${i}`, horizon: 'semana', title: `T${i}`, difficulty: 'dificil', now: NOW }));
    }
    const rewards = [];
    for (let i = 0; i < 6; i++) {
      const r = completeGoal(save, `d${i}`, NOW);
      save = r.save;
      rewards.push(r.reward.xp);
    }
    expect(rewards).toEqual([40, 40, 40, 40, 40, 0]);
    expect(save.totalXp).toBe(200);
  });

  it('corta proporcionalmente quando passa do teto', () => {
    const save = { ...withGoal('mes', 'dificil'), goalXpByDay: { [periodKey('dia', NOW)]: 180 } };
    expect(completeGoal(save, 'g', NOW).reward).toEqual({ xp: 20, gold: 75, capped: true });
  });

  it('Ano e Vida não usam o teto do dia (têm o da semana)', () => {
    const save = { ...withGoal('vida', 'epico'), goalXpByDay: { [periodKey('dia', NOW)]: 200 } };
    expect(completeGoal(save, 'g', NOW).reward.xp).toBe(100);
  });

  it('no dia seguinte o teto recomeça', () => {
    const save = { ...withGoal('dia', 'simples'), goalXpByDay: { [periodKey('dia', NOW)]: 200 } };
    expect(completeGoal(save, 'g', NOW + DAY).reward.xp).toBe(10);
  });
});

describe('teto semanal de 200 XP para Ano e Vida (15/12/2026)', () => {
  function many(n: number, horizon: Horizon = 'vida'): SaveData {
    let save = newSave();
    for (let i = 0; i < n; i++) {
      save = addGoal(save, newGoal({ id: `v${i}`, horizon, title: `V${i}`, difficulty: 'epico', now: NOW }));
    }
    return save;
  }

  it('criar e concluir 13 épicos de uma vez rende só 200 XP na semana', () => {
    let save = many(13);
    const xp: number[] = [];
    for (let i = 0; i < 13; i++) {
      const r = completeGoal(save, `v${i}`, NOW);
      save = r.save;
      xp.push(r.reward.xp);
    }
    expect(xp).toEqual([100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(save.totalXp).toBe(200);
    expect(save.gold).toBe(800);
    expect(save.goals.every((g) => g.doneAt === NOW)).toBe(true);
    expect(bigGoalXpThisWeek(save, NOW)).toBe(200);
  });

  it('Ano e Vida dividem o mesmo teto e cortam o ouro na mesma proporção', () => {
    let save = addGoal(many(1, 'ano'), newGoal({ id: 'w', horizon: 'vida', title: 'W', difficulty: 'epico', now: NOW }));
    save = { ...save, bigGoalXpByWeek: { [periodKey('semana', NOW)]: 150 } };
    expect(completeGoal(save, 'v0', NOW).reward).toEqual({ xp: 50, gold: 200, capped: true });
  });

  it('não gasta o teto do dia, e o teto do dia não gasta o da semana', () => {
    let save = addGoal(many(1), newGoal({ id: 'd', horizon: 'dia', title: 'D', difficulty: 'dificil', now: NOW }));
    save = completeGoal(save, 'v0', NOW).save;
    save = completeGoal(save, 'd', NOW).save;
    expect(goalXpToday(save, NOW)).toBe(40);
    expect(bigGoalXpThisWeek(save, NOW)).toBe(100);
  });

  it('domingo ainda é a mesma semana; segunda-feira o teto recomeça', () => {
    const save = { ...many(2), bigGoalXpByWeek: { [periodKey('semana', NOW)]: 200 } };
    expect(completeGoal(save, 'v0', NOW + 6 * DAY).reward.xp).toBe(0);
    expect(completeGoal(save, 'v1', NOW + 7 * DAY).reward.xp).toBe(100);
  });

  it('desfazer devolve o espaço no teto da semana (e não mexe no do dia)', () => {
    const base = { ...many(1), goalXpByDay: { [periodKey('dia', NOW)]: 60 } };
    const done = completeGoal(base, 'v0', NOW + 2 * DAY).save;
    expect(bigGoalXpThisWeek(done, NOW)).toBe(100);
    const undone = uncompleteGoal(done, 'v0');
    expect(bigGoalXpThisWeek(undone, NOW)).toBe(0);
    expect(goalXpToday(undone, NOW)).toBe(60);
    expect(undone).toMatchObject({ totalXp: 0, gold: 0 });
  });

  it('contadores de Ano e Vida entram no mesmo teto', () => {
    let save = many(2);
    save = completeGoal(save, 'v0', NOW).save;
    save = completeGoal(save, 'v1', NOW).save;
    save = addGoal(save, newGoal({ id: 'c', horizon: 'vida', title: 'C', difficulty: 'epico', target: 10, now: NOW }));
    const r = changeCount(save, 'c', 10, NOW);
    expect(r.rewards.every((x) => x.xp === 0 && x.capped)).toBe(true);
  });
});

describe('contadores (ex.: 1.000 filmes)', () => {
  it('paga nos marcos de 10/25/50/75% (25% da recompensa) e 100% (cheia)', () => {
    let save = withGoal('vida', 'epico', 1000);
    const paid: (number | undefined)[] = [];
    for (const step of [99, 1, 150, 250, 250, 249, 1]) {
      const r = changeCount(save, 'g', step, NOW);
      save = r.save;
      paid.push(...r.rewards.map((x) => x.milestone));
    }
    expect(paid).toEqual([10, 25, 50, 75, 100]);
    // 4 marcos × 25 XP + 100 XP
    expect(save.totalXp).toBe(200);
    expect(save.gold).toBe(4 * 100 + 400);
    expect(save.goals[0].doneAt).toBe(NOW);
  });

  it('descer e subir de novo não paga o marco duas vezes', () => {
    let save = changeCount(withGoal('vida', 'media', 10), 'g', 1, NOW).save;
    save = changeCount(save, 'g', -1, NOW).save;
    const again = changeCount(save, 'g', 1, NOW);
    expect(again.rewards).toEqual([]);
    expect(again.save.goals[0].count).toBe(1);
  });

  it('não passa da meta nem fica negativo', () => {
    let save = changeCount(withGoal('ano', 'simples', 5), 'g', 99, NOW).save;
    expect(save.goals[0].count).toBe(5);
    save = changeCount(save, 'g', -99, NOW).save;
    expect(save.goals[0]).toMatchObject({ count: 0, doneAt: null });
  });

  it('meta de 10 ou mais pode passar vários marcos de uma vez', () => {
    const r = changeCount(withGoal('vida', 'dificil', 10), 'g', 3, NOW);
    expect(r.rewards.map((x) => x.milestone)).toEqual([10, 25]);
  });

  it('meta abaixo de 10 paga só nos 100%, como um objetivo comum (15/12/2026)', () => {
    let r = changeCount(withGoal('vida', 'epico', 2), 'g', 1, NOW);
    expect(r.rewards).toEqual([]);
    r = changeCount(r.save, 'g', 1, NOW);
    expect(r.rewards.map((x) => [x.milestone, x.xp])).toEqual([[100, 100]]);
    expect(r.save.totalXp).toBe(100);
  });

  it('meta 9 paga só nos 100%; meta 10 paga os marcos', () => {
    expect(changeCount(withGoal('ano', 'media', 9), 'g', 8, NOW).rewards).toEqual([]);
    expect(changeCount(withGoal('ano', 'media', 10), 'g', 8, NOW).rewards.map((x) => x.milestone)).toEqual([10, 25, 50, 75]);
  });

  it('contador não pode ser "marcado" e objetivo comum não usa +1', () => {
    expect(() => completeGoal(withGoal('vida', 'epico', 10), 'g', NOW)).toThrow();
    expect(() => changeCount(withGoal('dia', 'simples'), 'g', 1, NOW)).toThrow();
  });
});

describe('períodos e listas', () => {
  it('chaves de período', () => {
    expect(periodKey('dia', NOW)).toBe('2026-12-14');
    // 14/12/2026 é segunda-feira
    expect(periodKey('semana', NOW)).toBe('2026-12-14');
    expect(periodKey('semana', new Date(2026, 11, 20, 23).getTime())).toBe('2026-12-14');
    expect(periodKey('semana', new Date(2026, 11, 21).getTime())).toBe('2026-12-21');
    expect(periodKey('mes', NOW)).toBe('2026-12');
    expect(periodKey('ano', NOW)).toBe('2026');
    expect(periodKey('vida', NOW)).toBe('vida');
  });

  it('pendente continua aparecendo; concluído some quando o período vira', () => {
    const done = completeGoal(withGoal('dia', 'simples'), 'g', NOW).save.goals[0];
    expect(isVisible(done, NOW)).toBe(true);
    expect(isVisible(done, NOW + DAY)).toBe(false);
    const pending = withGoal('dia', 'simples').goals[0];
    expect(isVisible(pending, NOW + 30 * DAY)).toBe(true);
  });

  it('lista mostra pendentes antes dos concluídos e resume o dia', () => {
    let save = newSave();
    for (const id of ['a', 'b', 'c']) {
      save = addGoal(save, newGoal({ id, horizon: 'dia', title: id, difficulty: 'simples', now: NOW }));
    }
    save = completeGoal(save, 'a', NOW).save;
    expect(visibleGoals(save.goals, 'dia', NOW).map((g) => g.id)).toEqual(['b', 'c', 'a']);
    expect(todaySummary(save, NOW)).toEqual({ done: 1, total: 3 });
  });
});

describe('itens com nome nos contadores', () => {
  const entry = (id: string, name: string, extra: Partial<{ date: string; rating: number | null; comment: string }> = {}) => ({
    id,
    name,
    date: '2026-12-14',
    ...extra,
  });

  it('registrar com nome soma 1 e paga marcos como o +1', () => {
    const r = addEntry(withGoal('vida', 'dificil', 10), 'g', entry('e1', '  Matrix  ', { rating: 5, comment: 'Clássico' }), NOW);
    const goal = r.save.goals[0];
    expect(goal.count).toBe(1);
    expect(goal.entries[0]).toMatchObject({ name: 'Matrix', rating: 5, comment: 'Clássico', date: '2026-12-14' });
    expect(r.rewards.map((x) => x.milestone)).toEqual([10]);
  });

  it('nome é opcional: +… soma sem nome e a lista conta os sem nome', () => {
    let save = changeCount(withGoal('vida', 'epico', 1000), 'g', 98, NOW).save;
    save = addEntry(save, 'g', entry('e1', 'Akira'), NOW).save;
    const goal = save.goals[0];
    expect(goal.count).toBe(99);
    expect(unnamedCount(goal)).toBe(98);
  });

  it('valida nome, data, nota e comentário', () => {
    const save = withGoal('vida', 'simples', 10);
    expect(() => addEntry(save, 'g', entry('e', '   '), NOW)).toThrow('Escreva o nome.');
    expect(() => addEntry(save, 'g', entry('e', 'X', { date: '2026-02-30' }), NOW)).toThrow('Data inválida.');
    expect(() => addEntry(save, 'g', entry('e', 'X', { rating: 6 }), NOW)).toThrow();
    expect(() => addEntry(save, 'g', entry('e', 'X', { comment: 'a'.repeat(281) }), NOW)).toThrow();
    expect(() => addEntry(save, 'g', entry('e', 'x'.repeat(101)), NOW)).toThrow();
  });

  it('não registra além da meta', () => {
    const full = changeCount(withGoal('ano', 'simples', 3), 'g', 3, NOW).save;
    expect(() => addEntry(full, 'g', entry('e', 'X'), NOW)).toThrow('Esta meta já está completa.');
  });

  it('acha repetidos sem ligar para maiúsculas, acentos e espaços', () => {
    const save = addEntry(withGoal('vida', 'simples', 10), 'g', entry('e1', 'Pokémon'), NOW).save;
    expect(findDuplicate(save.goals[0], '  POKEMON ')?.id).toBe('e1');
    expect(findDuplicate(save.goals[0], 'Pokémon', 'e1')).toBeUndefined();
    expect(findDuplicate(save.goals[0], 'Digimon')).toBeUndefined();
  });

  it('editar muda os campos sem mexer no contador nem no XP', () => {
    const added = addEntry(withGoal('vida', 'simples', 10), 'g', entry('e1', 'Matrx'), NOW).save;
    const edited = updateEntry(added, 'g', 'e1', { name: 'Matrix', date: '2026-01-02', rating: 4, comment: 'ok' });
    expect(edited.goals[0].entries[0]).toMatchObject({ name: 'Matrix', date: '2026-01-02', rating: 4 });
    expect(edited.goals[0].count).toBe(1);
    expect(edited.totalXp).toBe(added.totalXp);
  });

  it('apagar um item tira 1 do contador e não paga o marco de novo', () => {
    let save = addEntry(withGoal('vida', 'simples', 10), 'g', entry('e1', 'A'), NOW).save;
    const xp = save.totalXp;
    save = removeEntry(save, 'g', 'e1', NOW);
    expect(save.goals[0]).toMatchObject({ count: 0, entries: [] });
    const again = addEntry(save, 'g', entry('e2', 'B'), NOW);
    expect(again.rewards).toEqual([]);
    expect(again.save.totalXp).toBe(xp);
  });

  it('−1 não apaga itens com nome (só os sem nome)', () => {
    let save = changeCount(withGoal('vida', 'simples', 10), 'g', 1, NOW).save;
    save = addEntry(save, 'g', entry('e1', 'A'), NOW).save;
    save = changeCount(save, 'g', -5, NOW).save;
    expect(save.goals[0].count).toBe(1);
    expect(save.goals[0].entries).toHaveLength(1);
  });

  it('lista os mais recentes primeiro', () => {
    let save = withGoal('vida', 'simples', 10);
    save = addEntry(save, 'g', entry('a', 'Antigo', { date: '2025-05-01' }), NOW).save;
    save = addEntry(save, 'g', entry('b', 'Novo', { date: '2026-12-01' }), NOW + 1).save;
    save = addEntry(save, 'g', entry('c', 'Meio', { date: '2026-01-01' }), NOW + 2).save;
    expect(sortedEntries(save.goals[0]).map((e) => e.name)).toEqual(['Novo', 'Meio', 'Antigo']);
  });

  it('ao carregar, itens inválidos são descartados e o contador cobre os itens', () => {
    const goal = parseGoal({
      id: 'g', horizon: 'vida', title: 'Filmes', difficulty: 'epico', target: 10, count: 0,
      entries: [{ id: 'a', name: 'Ok', date: '2026-12-01' }, { id: 'b', name: '', date: '2026-12-01' }, 'lixo'],
    });
    expect(goal?.entries.map((e) => e.name)).toEqual(['Ok']);
    expect(goal?.count).toBe(1);
  });
});
