import { describe, expect, it } from 'vitest';
import {
  computeReward,
  dayKey,
  elapsedMs,
  finishPomodoro,
  formatClock,
  getOption,
  isComplete,
  pauseSession,
  remainingMs,
  resumeSession,
  startSession,
} from '../src/productivity/pomodoro';
import { newSave, type SaveData } from '../src/storage/save';

const MIN = 60_000;
// 11/12/2026 às 10:00 no horário local
const T0 = new Date(2026, 11, 11, 10, 0, 0).getTime();
const p25 = getOption('p25')!;
const p50 = getOption('p50')!;

function saveWith(extra: Partial<SaveData>): SaveData {
  return { ...newSave(), ...extra };
}

describe('opções', () => {
  it('25 min = 100 XP + 25 ouro; 50 min = 200 XP + 50 ouro (ouro revisto em 15/12/2026)', () => {
    expect(p25).toMatchObject({ minutes: 25, xp: 100, gold: 25 });
    expect(p50).toMatchObject({ minutes: 50, xp: 200, gold: 50 });
  });
});

describe('cronômetro pela hora real', () => {
  it('conta o tempo decorrido', () => {
    const s = startSession('p25', T0);
    expect(elapsedMs(s, T0 + 10 * MIN)).toBe(10 * MIN);
    expect(remainingMs(s, T0 + 10 * MIN)).toBe(15 * MIN);
  });

  it('termina aos 25 minutos', () => {
    const s = startSession('p25', T0);
    expect(isComplete(s, T0 + 25 * MIN - 1)).toBe(false);
    expect(isComplete(s, T0 + 25 * MIN)).toBe(true);
  });

  it('não passa da duração, mesmo horas depois', () => {
    const s = startSession('p25', T0);
    expect(elapsedMs(s, T0 + 300 * MIN)).toBe(25 * MIN);
  });

  it('tempo pausado não conta', () => {
    let s = startSession('p25', T0);
    s = pauseSession(s, T0 + 10 * MIN);
    // 2 horas pausado
    expect(elapsedMs(s, T0 + 130 * MIN)).toBe(10 * MIN);
    s = resumeSession(s, T0 + 130 * MIN);
    expect(elapsedMs(s, T0 + 135 * MIN)).toBe(15 * MIN);
    expect(isComplete(s, T0 + 145 * MIN)).toBe(true);
  });

  it('pausar duas vezes não estraga a conta', () => {
    let s = startSession('p25', T0);
    s = pauseSession(s, T0 + 5 * MIN);
    s = pauseSession(s, T0 + 50 * MIN);
    expect(elapsedMs(s, T0 + 60 * MIN)).toBe(5 * MIN);
  });

  it('formata o relógio', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(61_500)).toBe('01:02');
    expect(formatClock(-5)).toBe('00:00');
  });
});

describe('teto diário de 8 h', () => {
  it('recompensa cheia abaixo do teto', () => {
    expect(computeReward(p25, 0)).toEqual({ xp: 100, gold: 25, focusMinutes: 25, rewardedMinutes: 25, capped: false });
  });

  it('sem recompensa depois de 8 h no dia', () => {
    expect(computeReward(p25, 480)).toMatchObject({ xp: 0, gold: 0, capped: true });
  });

  it('proporcional quando o Pomodoro ultrapassa o teto', () => {
    // faltam 10 min para as 8 h: 10/25 da recompensa
    expect(computeReward(p25, 470)).toMatchObject({ xp: 40, gold: 10, rewardedMinutes: 10, capped: true });
  });
});

describe('finishPomodoro', () => {
  it('não faz nada se ainda não terminou', () => {
    const save = saveWith({ activePomodoro: startSession('p25', T0) });
    expect(finishPomodoro(save, T0 + 24 * MIN)).toBeNull();
  });

  it('entrega XP e ouro, registra o dia e limpa o Pomodoro', () => {
    const save = saveWith({ totalXp: 50, gold: 5, activePomodoro: startSession('p25', T0) });
    const result = finishPomodoro(save, T0 + 30 * MIN)!;
    expect(result.reward).toMatchObject({ xp: 100, gold: 25 });
    expect(result.save).toMatchObject({
      totalXp: 150,
      gold: 30,
      activePomodoro: null,
      pomodorosCompleted: 1,
      focusMinutesByDay: { '2026-12-11': 25 },
    });
  });

  it('conta no dia em que o foco terminou, mesmo se o app só abriu no dia seguinte', () => {
    const lateNight = new Date(2026, 11, 11, 23, 50).getTime();
    const save = saveWith({ activePomodoro: startSession('p25', lateNight) });
    const nextMorning = new Date(2026, 11, 12, 9, 0).getTime();
    const result = finishPomodoro(save, nextMorning)!;
    // terminou às 00:15 do dia 12
    expect(Object.keys(result.save.focusMinutesByDay)).toEqual(['2026-12-12']);
  });

  it('respeita o teto com os minutos já feitos no dia', () => {
    const save = saveWith({
      activePomodoro: startSession('p50', T0),
      focusMinutesByDay: { [dayKey(T0)]: 480 },
    });
    const result = finishPomodoro(save, T0 + 50 * MIN)!;
    expect(result.reward).toMatchObject({ xp: 0, gold: 0, capped: true });
    expect(result.save.focusMinutesByDay[dayKey(T0)]).toBe(530);
  });
});
