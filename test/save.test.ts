import { describe, expect, it } from 'vitest';
import {
  SAVE_KEY,
  backupFileName,
  exportBackup,
  importBackup,
  loadSave,
  newSave,
  recordVictory,
  writeSave,
  type KeyValueStorage,
  type SaveData,
} from '../src/storage/save';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const full: SaveData = {
  version: 11,
  totalXp: 730,
  gold: 40,
  completedBattles: ['bosque-01'],
  activePomodoro: { optionId: 'p25', durationMs: 1_500_000, elapsedBeforeMs: 60_000, runningSince: null },
  focusMinutesByDay: { '2026-12-11': 75 },
  pomodorosCompleted: 3,
  goals: [
    {
      id: 'g1',
      horizon: 'vida',
      title: 'Assistir 1.000 filmes',
      difficulty: 'epico',
      createdAt: 1,
      target: 1000,
      count: 120,
      milestonesPaid: [10],
      entries: [
        { id: 'e1', name: 'Matrix', date: '2026-12-13', rating: 5, comment: 'Revi no cinema.', createdAt: 2 },
        { id: 'e2', name: 'Akira', date: '2026-12-14', rating: null, comment: '', createdAt: 3 },
      ],
      doneAt: null,
      paid: null,
      plannedFor: null,
    },
    {
      id: 'g2',
      horizon: 'dia',
      title: 'Ir ao banco',
      difficulty: 'simples',
      createdAt: 4,
      target: null,
      count: 0,
      milestonesPaid: [],
      entries: [],
      doneAt: null,
      paid: null,
      plannedFor: '2026-12-15',
    },
  ],
  goalXpByDay: { '2026-12-14': 30 },
  bigGoalXpByWeek: { '2026-12-14': 100 },
  ownedSkills: ['golpe-forte'],
  ownedSpells: ['seta-arcana'],
  wishes: [
    {
      id: 'w1',
      title: 'Celular novo',
      size: 'grande',
      category: 'Eletrônicos',
      priceCents: 250000,
      savedCents: 80000,
      createdAt: 5,
      doneAt: null,
      paid: null,
    },
  ],
  seenStory: ['prologo', 'orla'],
  habits: [
    {
      id: 'h1',
      title: 'Ler 10 páginas',
      createdAt: 6,
      days: [1, 3, 5],
      log: [{ day: '2026-12-14', xp: 20, gold: 50 }],
    },
  ],
  habitXpByDay: { '2026-12-14': 20 },
};

describe('backup em arquivo', () => {
  it('exportar e importar devolve o mesmo progresso', () => {
    const text = exportBackup(full, Date.UTC(2026, 11, 14));
    expect(JSON.parse(text).app).toBe('marcos-rpg');
    expect(importBackup(text)).toEqual(full);
  });

  it('aceita o save "puro" copiado do navegador', () => {
    expect(importBackup(JSON.stringify(full))).toEqual(full);
  });

  it('recusa arquivos que não são do MARCOS', () => {
    expect(importBackup('não é json')).toBeNull();
    expect(importBackup('[1,2,3]')).toBeNull();
    expect(importBackup('{"nome":"outra coisa"}')).toBeNull();
    expect(importBackup('{"app":"outro-app","save":{}}')).toBeNull();
  });

  it('dados ruins dentro do backup são limpos', () => {
    const text = JSON.stringify({ app: 'marcos-rpg', save: { totalXp: -9, goals: [{ id: 'x' }, 'lixo'] } });
    expect(importBackup(text)).toEqual(newSave());
  });

  it('nome do arquivo leva a data', () => {
    expect(backupFileName(new Date(2026, 11, 4).getTime())).toBe('marcos-backup-2026-12-04.json');
  });
});

describe('salvamento local', () => {
  it('sem save, começa do zero', () => {
    expect(loadSave(memoryStorage())).toEqual(newSave());
  });

  it('o que foi salvo volta igual ao reabrir', () => {
    const storage = memoryStorage();
    writeSave(storage, full);
    expect(loadSave(storage)).toEqual(full);
  });

  it('save v1 (só XP) continua funcionando', () => {
    const storage = memoryStorage({ [SAVE_KEY]: '{"version":1,"totalXp":300}' });
    expect(loadSave(storage)).toEqual({ ...newSave(), totalXp: 300 });
  });

  it('save v2 (XP + batalhas) continua funcionando', () => {
    const storage = memoryStorage({
      [SAVE_KEY]: '{"version":2,"totalXp":120,"completedBattles":["bosque-01"]}',
    });
    expect(loadSave(storage)).toEqual({ ...newSave(), totalXp: 120, completedBattles: ['bosque-01'] });
  });

  it('save corrompido não quebra o jogo', () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: '{isso não é json' }))).toEqual(newSave());
  });

  it('números inválidos voltam para zero', () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: '{"totalXp":-5}' })).totalXp).toBe(0);
    expect(loadSave(memoryStorage({ [SAVE_KEY]: '{"totalXp":"abc","gold":-1}' }))).toEqual(newSave());
  });

  it('lista de batalhas inválida é ignorada', () => {
    const storage = memoryStorage({ [SAVE_KEY]: '{"totalXp":10,"completedBattles":[1,"a","a",null]}' });
    expect(loadSave(storage).completedBattles).toEqual(['a']);
  });

  it('Pomodoro ativo malformado é descartado', () => {
    const storage = memoryStorage({
      [SAVE_KEY]: '{"activePomodoro":{"optionId":"p25","durationMs":-1,"elapsedBeforeMs":0,"runningSince":null}}',
    });
    expect(loadSave(storage).activePomodoro).toBeNull();
  });

  it('dias de foco inválidos são ignorados', () => {
    const storage = memoryStorage({
      [SAVE_KEY]: '{"focusMinutesByDay":{"2026-12-11":50,"ontem":25,"2026-12-10":-3}}',
    });
    expect(loadSave(storage).focusMinutesByDay).toEqual({ '2026-12-11': 50 });
  });
});

describe('recordVictory', () => {
  it('registra a vitória e mantém o resto', () => {
    const storage = memoryStorage();
    writeSave(storage, { ...full, completedBattles: [] });
    recordVictory(storage, 'bosque-01');
    expect(loadSave(storage)).toEqual({ ...full, completedBattles: ['bosque-01'] });
  });

  it('vencer de novo não duplica', () => {
    const storage = memoryStorage();
    recordVictory(storage, 'bosque-01');
    recordVictory(storage, 'bosque-01');
    expect(loadSave(storage).completedBattles).toEqual(['bosque-01']);
  });

  it('vencer não paga XP nem ouro; diz se foi a primeira vitória', () => {
    const storage = memoryStorage();
    writeSave(storage, { ...full, totalXp: 300, gold: 50 });
    const first = recordVictory(storage, 'bosque-09');
    const again = recordVictory(storage, 'bosque-09');
    expect(first.first).toBe(true);
    expect(again.first).toBe(false);
    expect(loadSave(storage)).toMatchObject({ totalXp: 300, gold: 50 });
  });
});

describe('hábitos no save (v10)', () => {
  it('save antigo (v9) abre sem hábitos', () => {
    const storage = memoryStorage({ [SAVE_KEY]: '{"version":9,"totalXp":50}' });
    const save = loadSave(storage);
    expect(save.version).toBe(11);
    expect(save.habits).toEqual([]);
    expect(save.habitXpByDay).toEqual({});
  });

  it('hábitos estragados são descartados; dias repetidos e inválidos são limpos', () => {
    const storage = memoryStorage({
      [SAVE_KEY]: JSON.stringify({
        habits: [
          { id: 'a', title: 'Correr', days: [5, 1, 1, 9], log: [{ day: '2026-12-14', xp: 20, gold: 50 }, { day: '2026-12-14', xp: 5, gold: 5 }, { day: 'ontem' }] },
          { id: 'b', title: '', days: [1] },
          { id: 'c', title: 'Sem dias', days: [] },
          'lixo',
        ],
      }),
    });
    const habits = loadSave(storage).habits;
    expect(habits.map((h) => h.id)).toEqual(['a']);
    expect(habits[0].days).toEqual([1, 5]);
    expect(habits[0].log).toEqual([{ day: '2026-12-14', xp: 20, gold: 50 }]);
  });
});
