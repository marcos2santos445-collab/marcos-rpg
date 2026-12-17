import { describe, expect, it } from 'vitest';
import {
  addGoal,
  completeGoal,
  doneOnDay,
  goalDay,
  isPlannedAhead,
  moveToToday,
  newGoal,
  parseGoal,
  pendingSince,
  plannedFor,
  shiftDay,
  todaySummary,
  visibleGoals,
} from '../src/productivity/goals';
import { newSave, type SaveData } from '../src/storage/save';

// 14/12/2026, 10h.
const NOW = new Date(2026, 11, 14, 10, 0).getTime();
const task = (id: string, plannedFor: string | null = null, now = NOW) =>
  newGoal({ id, horizon: 'dia', title: id, difficulty: 'simples', plannedFor, now });

describe('planejar o dia de amanhã', () => {
  it('shiftDay anda de dia em dia (meio-dia, sem problema de horário de verão)', () => {
    expect(new Date(shiftDay(NOW, 1)).getDate()).toBe(15);
    expect(new Date(shiftDay(NOW, -14)).getDate()).toBe(30);
    expect(new Date(shiftDay(NOW, 18)).getFullYear()).toBe(2027);
  });

  it('tarefa planejada não aparece em Hoje nem conta no resumo, mas aparece no dia dela', () => {
    const save = addGoal(addGoal(newSave(), task('hoje')), task('amanha', '2026-12-15'));
    expect(visibleGoals(save.goals, 'dia', NOW).map((g) => g.id)).toEqual(['hoje']);
    expect(todaySummary(save, NOW).total).toBe(1);
    expect(plannedFor(save.goals, '2026-12-15').map((g) => g.id)).toEqual(['amanha']);
    // No dia seguinte, ela entra em Hoje sozinha.
    expect(visibleGoals(save.goals, 'dia', shiftDay(NOW, 1)).map((g) => g.id)).toEqual(['hoje', 'amanha']);
  });

  it('só pode ser marcada no dia dela', () => {
    const save = addGoal(newSave(), task('amanha', '2026-12-15'));
    expect(isPlannedAhead(save.goals[0], NOW)).toBe(true);
    expect(() => completeGoal(save, 'amanha', NOW)).toThrow('outro dia');
    const next = completeGoal(save, 'amanha', shiftDay(NOW, 1));
    expect(next.reward.xp).toBe(10);
  });

  it('"Trazer para hoje" libera marcar já', () => {
    let save: SaveData = addGoal(newSave(), task('amanha', '2026-12-15'));
    save = moveToToday(save, 'amanha', NOW);
    expect(isPlannedAhead(save.goals[0], NOW)).toBe(false);
    expect(goalDay(save.goals[0])).toBe('2026-12-14');
    expect(completeGoal(save, 'amanha', NOW).reward.xp).toBe(10);
  });

  it('não planeja dia que passou; planejar para hoje é o mesmo que não planejar', () => {
    expect(() => task('x', '2026-12-13')).toThrow('passou');
    expect(task('x', '2026-12-14').plannedFor).toBeNull();
    expect(() => task('x', '2026-02-30')).toThrow('inválido');
    // Só tarefas (Dia) têm plano.
    expect(newGoal({ id: 'w', horizon: 'semana', title: 'W', difficulty: 'media', plannedFor: '2026-12-20', now: NOW }).plannedFor).toBeNull();
  });
});

describe('histórico dos dias anteriores', () => {
  it('mostra o que foi concluído em cada dia, na ordem', () => {
    let save: SaveData = addGoal(addGoal(addGoal(newSave(), task('a')), task('b')), task('c'));
    save = completeGoal(save, 'b', NOW + 1000).save;
    save = completeGoal(save, 'a', NOW + 2000).save;
    save = completeGoal(save, 'c', shiftDay(NOW, 1)).save;
    expect(doneOnDay(save.goals, '2026-12-14').map((g) => g.id)).toEqual(['b', 'a']);
    expect(doneOnDay(save.goals, '2026-12-15').map((g) => g.id)).toEqual(['c']);
    // Saem de Hoje quando o dia vira, mas continuam guardadas.
    expect(visibleGoals(save.goals, 'dia', shiftDay(NOW, 2))).toEqual([]);
    expect(save.goals).toHaveLength(3);
  });

  it('pendente de um dia anterior mostra desde quando', () => {
    const save = addGoal(newSave(), task('velha'));
    expect(pendingSince(save.goals[0], NOW)).toBeNull();
    expect(pendingSince(save.goals[0], shiftDay(NOW, 2))).toBe('2026-12-14');
  });

  it('save antigo: objetivo sem plano abre com plannedFor null; plano inválido é ignorado', () => {
    const base = { id: 'x', horizon: 'dia', title: 'X', difficulty: 'simples', createdAt: 1, target: null };
    expect(parseGoal(base)?.plannedFor).toBeNull();
    expect(parseGoal({ ...base, plannedFor: 'amanhã' })?.plannedFor).toBeNull();
    expect(parseGoal({ ...base, plannedFor: '2026-12-20' })?.plannedFor).toBe('2026-12-20');
    expect(parseGoal({ ...base, horizon: 'mes', plannedFor: '2026-12-20' })?.plannedFor).toBeNull();
  });
});
