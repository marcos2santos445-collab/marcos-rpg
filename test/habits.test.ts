import { describe, expect, it } from 'vitest';
import { HABITS } from '../src/core/balance';
import {
  addHabit,
  checkHabit,
  daysLabel,
  deleteHabit,
  habitsForToday,
  habitsNotToday,
  isDueOn,
  newHabit,
  nextReward,
  rewardForTime,
  rewardShare,
  streak,
  uncheckHabit,
  type Habit,
} from '../src/productivity/habits';
import { newSave, type SaveData } from '../src/storage/save';

// 14/12/2026 é uma segunda-feira.
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();
const MON = at(14);

function withHabit(days: number[] = [0, 1, 2, 3, 4, 5, 6], createdAt = at(1)): { save: SaveData; habit: Habit } {
  const habit = newHabit({ id: 'h', title: '  Ler   10 páginas ', days, now: createdAt });
  return { save: addHabit(newSave(), habit), habit };
}

describe('recompensa dos hábitos', () => {
  it('cheia nas primeiras 21 vezes, cai até 30% na 66ª e fica no piso', () => {
    expect(rewardShare(1)).toBe(1);
    expect(rewardShare(HABITS.fullUntil)).toBe(1);
    expect(rewardShare(HABITS.fullUntil + 1)).toBeLessThan(1);
    expect(rewardShare(HABITS.floorAt)).toBeCloseTo(HABITS.floorShare);
    expect(rewardShare(500)).toBeCloseTo(HABITS.floorShare);
    expect(rewardForTime(1)).toEqual({ xp: 20, gold: 50 });
    expect(rewardForTime(66)).toEqual({ xp: 6, gold: 15 });
  });

  it('nunca sobe conforme as vezes aumentam', () => {
    for (let n = 1; n < 100; n++) expect(rewardShare(n + 1)).toBeLessThanOrEqual(rewardShare(n));
  });
});

describe('criar hábitos', () => {
  it('limpa o título e ordena os dias', () => {
    const h = newHabit({ id: 'a', title: '  Correr  cedo ', days: [5, 1, 3, 3], now: 1 });
    expect(h.title).toBe('Correr cedo');
    expect(h.days).toEqual([1, 3, 5]);
    expect(daysLabel(h)).toBe('Seg, Qua, Sex');
    expect(daysLabel({ days: [0, 1, 2, 3, 4, 5, 6] })).toBe('Todo dia');
  });

  it('recusa título vazio, longo demais ou sem dias', () => {
    expect(() => newHabit({ id: 'a', title: '  ', days: [1], now: 1 })).toThrow('Escreva');
    expect(() => newHabit({ id: 'a', title: 'x'.repeat(HABITS.maxTitleLength + 1), days: [1], now: 1 })).toThrow();
    expect(() => newHabit({ id: 'a', title: 'Correr', days: [], now: 1 })).toThrow('dia');
  });

  it('só aparece hoje nos dias escolhidos', () => {
    const { habit } = withHabit([1, 3, 5]);
    expect(isDueOn(habit, MON)).toBe(true);
    expect(isDueOn(habit, at(15))).toBe(false);
    expect(habitsForToday([habit], at(15))).toEqual([]);
    expect(habitsNotToday([habit], at(15))).toEqual([habit]);
  });
});

describe('marcar e desmarcar', () => {
  it('paga uma vez por dia e conta a vez', () => {
    const { save } = withHabit();
    const first = checkHabit(save, 'h', MON);
    expect(first.reward).toEqual({ xp: 20, gold: 50, capped: false });
    expect(first.save.totalXp).toBe(20);
    expect(first.save.gold).toBe(50);
    expect(first.save.habitXpByDay['2026-12-14']).toBe(20);
    const again = checkHabit(first.save, 'h', at(14, 20));
    expect(again.reward.xp).toBe(0);
    expect(again.save.totalXp).toBe(20);
  });

  it('desmarcar devolve XP, ouro e o espaço no teto', () => {
    const { save } = withHabit();
    const done = checkHabit(save, 'h', MON).save;
    const undone = uncheckHabit(done, 'h', MON);
    expect(undone.totalXp).toBe(0);
    expect(undone.gold).toBe(0);
    expect(undone.habitXpByDay['2026-12-14']).toBe(0);
    expect(undone.habits[0].log).toEqual([]);
  });

  it('não marca em dia que o hábito não vale', () => {
    const { save } = withHabit([1]);
    expect(() => checkHabit(save, 'h', at(15))).toThrow();
  });

  it('a recompensa cai com as vezes feitas, não com a sequência', () => {
    let { save } = withHabit();
    for (let d = 1; d <= 25; d += 2) save = checkHabit(save, 'h', new Date(2026, 9, d).getTime()).save; // dias pulados
    for (let d = 1; d <= 30; d++) save = checkHabit(save, 'h', new Date(2026, 10, d).getTime()).save;
    const habit = save.habits[0];
    expect(habit.log).toHaveLength(43);
    expect(nextReward(habit)).toEqual(rewardForTime(44));
  });

  it('teto diário próprio: o sexto hábito novo do dia não passa de 100 XP', () => {
    let save = newSave();
    for (let i = 0; i < 6; i++) save = addHabit(save, newHabit({ id: `h${i}`, title: `Hábito ${i}`, days: [1], now: 1 }));
    const rewards = [];
    for (let i = 0; i < 6; i++) {
      const r = checkHabit(save, `h${i}`, MON);
      save = r.save;
      rewards.push(r.reward);
    }
    expect(save.habitXpByDay['2026-12-14']).toBe(HABITS.dailyXpCap);
    expect(rewards[5]).toEqual({ xp: 0, gold: 0, capped: true });
    expect(save.totalXp).toBe(HABITS.dailyXpCap);
    // O teto dos objetivos é outro e não foi tocado.
    expect(save.goalXpByDay).toEqual({});
  });

  it('apagar mantém o que já foi recebido', () => {
    const { save } = withHabit();
    const done = checkHabit(save, 'h', MON).save;
    const gone = deleteHabit(done, 'h');
    expect(gone.habits).toEqual([]);
    expect(gone.totalXp).toBe(20);
  });
});

describe('sequência', () => {
  it('conta dias seguidos; hoje ainda não feito não quebra', () => {
    let { save } = withHabit();
    for (const d of [11, 12, 13]) save = checkHabit(save, 'h', at(d)).save;
    expect(streak(save.habits[0], MON)).toBe(3);
    save = checkHabit(save, 'h', MON).save;
    expect(streak(save.habits[0], MON)).toBe(4);
    expect(streak(save.habits[0], at(16))).toBe(0); // pulou o dia 15
  });

  it('dias fora da escolha não quebram a sequência', () => {
    let { save } = withHabit([1, 3, 5]); // seg, qua, sex
    for (const d of [9, 11, 14]) save = checkHabit(save, 'h', at(d)).save; // qua, sex, seg
    expect(streak(save.habits[0], at(15))).toBe(3); // terça não conta
  });

  it('não conta antes de o hábito existir', () => {
    const { habit } = withHabit([0, 1, 2, 3, 4, 5, 6], MON);
    expect(streak(habit, at(15))).toBe(0);
  });
});
