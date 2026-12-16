import { describe, expect, it } from 'vitest';
import {
  CHAPTERS,
  DIARY,
  chaptersAfterVictories,
  chaptersBeforeBattle,
  pendingDiary,
  LETTER,
  needsLetterCutscene,
  readableEntries,
} from '../src/game/story/bosque';
import { BATTLES, CAMPAIGN, REGION2_BATTLES, campaignNumber, regionNameAt, scenePhase } from '../src/game/combat/battles';
import { SAVE_KEY, loadSave, markStorySeen, newSave, type KeyValueStorage } from '../src/storage/save';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

describe('história do Bosque: textos', () => {
  it('ids únicos e textos curtos (2 a 4 linhas)', () => {
    const all = [...CHAPTERS, ...DIARY];
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
    for (const e of all) {
      expect(e.lines.length).toBeGreaterThanOrEqual(2);
      expect(e.lines.length).toBeLessThanOrEqual(4);
      expect(e.phase).toBeGreaterThanOrEqual(1);
      expect(e.phase).toBeLessThanOrEqual(24); // Bosque 1–12, vila 13–24
    }
  });

  it('o bilhete do mestre explica por que não há magia no Bosque', () => {
    expect(CHAPTERS[0].lines.join(' ')).toContain('Não use o que você ainda não entende');
  });

  it('diário nos marcos 2 a 5 (Bosque) e 6 a 9 (vila, só depois do Rei)', () => {
    expect(DIARY.map((d) => d.level)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(DIARY.filter((d) => d.level >= 6).every((d) => d.after === 'bosque-12' && d.phase > 12)).toBe(true);
    expect(DIARY.filter((d) => d.level <= 5).every((d) => !d.after && d.phase <= 12)).toBe(true);
  });
});

describe('história do Bosque: quando aparece', () => {
  it('antes da batalha 1: prólogo e depois a Orla', () => {
    expect(chaptersBeforeBattle(1, []).map((c) => c.id)).toEqual(['prologo', 'orla']);
  });

  it('o que já foi lido não aparece de novo', () => {
    expect(chaptersBeforeBattle(1, ['prologo']).map((c) => c.id)).toEqual(['orla']);
    expect(chaptersBeforeBattle(1, ['prologo', 'orla'])).toEqual([]);
  });

  it('batalhas do meio de um trecho não abrem texto', () => {
    expect(chaptersBeforeBattle(2, ['prologo', 'orla'])).toEqual([]);
    expect(chaptersBeforeBattle(4, ['prologo', 'orla']).map((c) => c.id)).toEqual(['clareira']);
  });

  it('quem já tinha avançado lê o que perdeu antes da próxima batalha', () => {
    expect(chaptersBeforeBattle(5, []).map((c) => c.id)).toEqual(['prologo', 'orla', 'clareira']);
  });

  it('o epílogo só vem depois de vencer o Rei (batalha 12)', () => {
    expect(chaptersAfterVictories([1, 2, 3, 4, 5], [])).toEqual([]);
    expect(chaptersAfterVictories([12], []).map((c) => c.id)).toEqual(['epilogo']);
    expect(chaptersAfterVictories([12], ['epilogo'])).toEqual([]);
  });

  it('diário: libera pelo nível e some depois de lido', () => {
    expect(pendingDiary(1, [])).toEqual([]);
    expect(pendingDiary(3, []).map((d) => d.id)).toEqual(['diario-2', 'diario-3']);
    expect(pendingDiary(3, ['diario-2']).map((d) => d.id)).toEqual(['diario-3']);
  });

  it('para reler: só o que já foi lido, na ordem da história', () => {
    const ids = readableEntries(3, ['diario-2', 'orla', 'prologo', 'clareira']).map((e) => e.id);
    expect(ids).toEqual(['prologo', 'orla', 'diario-2', 'clareira']);
  });
});

describe('save: textos lidos', () => {
  it('marcar como lido grava, sem repetir e ignorando ids desconhecidos', () => {
    const storage = memoryStorage();
    markStorySeen(storage, ['prologo', 'orla']);
    markStorySeen(storage, ['orla', 'nao-existe']);
    expect(loadSave(storage).seenStory).toEqual(['prologo', 'orla']);
  });

  it('save antigo (sem o campo) começa sem nada lido', () => {
    const storage = memoryStorage({ [SAVE_KEY]: '{"version":6,"totalXp":170}' });
    expect(loadSave(storage)).toEqual({ ...newSave(), totalXp: 170 });
  });
});

describe('cutscene da carta', () => {
  it('aparece até ser vista, mesmo para quem já leu o Prólogo em texto', () => {
    expect(needsLetterCutscene([])).toBe(true);
    expect(needsLetterCutscene(['prologo', 'orla'])).toBe(true);
    expect(needsLetterCutscene(['carta'])).toBe(false);
  });

  it('a carta traz o bilhete do mestre e é assinada', () => {
    expect(LETTER.lines.join(' ')).toContain('Não use o que você ainda não entende');
    expect(LETTER.lines[LETTER.lines.length - 1]).toContain('mestre');
  });

  it('marcar a carta como vista fica no save', () => {
    const storage = memoryStorage();
    markStorySeen(storage, [LETTER.id, 'prologo']);
    expect(loadSave(storage).seenStory).toEqual(['carta', 'prologo']);
  });
});

describe('história da Região 2, A Vila Sob o Bosque (aprovada em 15/12/2026)', () => {
  it('um capítulo antes da primeira batalha de cada trecho: Poço (13), Ruas (16), Capela (19), Salão (22)', () => {
    const vila = CHAPTERS.filter((c) => c.id.startsWith('vila-') && c.beforeBattle !== undefined && c.beforeBattle < 24);
    expect(vila.map((c) => [c.title, c.beforeBattle])).toEqual([
      ['O Poço', 13],
      ['As Ruas de Baixo', 16],
      ['A Capela', 19],
      ['O Salão', 22],
    ]);
    // São os números da campanha das batalhas 1, 4, 7 e 10 da vila
    for (const c of vila) {
      const b = REGION2_BATTLES.find((x) => campaignNumber(x) === c.beforeBattle)!;
      expect([1, 4, 7, 10]).toContain(b.number);
    }
  });

  it('quem venceu o Bosque e leu tudo lê só o Poço antes da batalha 1 da vila', () => {
    const seenBosque = CHAPTERS.filter((c) => !c.id.startsWith('vila-')).map((c) => c.id);
    expect(chaptersBeforeBattle(13, seenBosque).map((c) => c.id)).toEqual(['vila-poco']);
    expect(chaptersBeforeBattle(16, [...seenBosque, 'vila-poco']).map((c) => c.id)).toEqual(['vila-ruas']);
  });

  it('o diário da vila espera o Rei: nível 6 ainda no Bosque não abre a página', () => {
    expect(pendingDiary(6, ['diario-2', 'diario-3', 'diario-4', 'diario-5'], []).map((d) => d.id)).toEqual([]);
    expect(pendingDiary(6, ['diario-2', 'diario-3', 'diario-4', 'diario-5'], ['bosque-12']).map((d) => d.id)).toEqual(['diario-6']);
  });

  it('a pista do mestre está no diário do nível 7', () => {
    expect(DIARY.find((d) => d.level === 7)!.lines.join(' ')).toContain('A letra parece a do mestre');
  });

  it('o diário relê tudo na ordem: o Bosque inteiro antes da vila', () => {
    const all = [...CHAPTERS, ...DIARY].map((e) => e.id);
    const order = readableEntries(9, all).map((e) => e.id);
    expect(order.indexOf('epilogo')).toBeLessThan(order.indexOf('vila-poco'));
    expect(order.indexOf('diario-5')).toBeLessThan(order.indexOf('diario-6'));
    expect(order.indexOf('vila-poco')).toBeLessThan(order.indexOf('diario-6'));
  });
});

describe('campanha: a vila vem depois do Rei', () => {
  it('números da campanha: Bosque 1–12, vila 13–24; o nome da região acompanha', () => {
    expect(CAMPAIGN.map(campaignNumber)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    expect(regionNameAt(12)).toBe('Bosque dos Iniciantes');
    expect(regionNameAt(13)).toBe('A Vila Sob o Bosque');
  });

  it('o cenário do início acompanha a próxima batalha; acabadas as batalhas, fica na vila', () => {
    expect(scenePhase([])).toBe(1);
    expect(scenePhase(BATTLES.map((b) => b.id))).toBe(13);
    expect(scenePhase(CAMPAIGN.map((b) => b.id))).toBe(24);
  });

  it('o chefe da vila: o cartão antes da 24 e o epílogo em duas páginas depois dela (Candeia, a coroa devolvida, as garras)', () => {
    const seenUntilSalao = CHAPTERS.filter((c) => (c.beforeBattle ?? 0) < 24 && (c.afterBattle ?? 0) < 24).map((c) => c.id);
    expect(chaptersBeforeBattle(24, seenUntilSalao).map((c) => c.id)).toEqual(['vila-coroa']);
    const won = CAMPAIGN.map(campaignNumber);
    expect(chaptersAfterVictories(won.slice(0, 23), seenUntilSalao)).toEqual([]);
    const pages = chaptersAfterVictories(won, [...seenUntilSalao, 'vila-coroa']);
    expect(pages.map((c) => c.id)).toEqual(['vila-epilogo', 'vila-candeia']);
    const text = pages.flatMap((c) => c.lines).join(' ');
    for (const bit of ['Aldo, senhor de Candeia', 'Você encaixa a coroa', 'marcas de garras']) expect(text).toContain(bit);
    expect(CHAPTERS.find((c) => c.id === 'vila-coroa')!.lines.join(' ')).toContain('anda pelo salão à noite');
  });

  it('o epílogo do Rei vem antes do Poço quando o jogador vai direto para a vila', () => {
    const seen = CHAPTERS.filter((c) => !c.id.startsWith('vila-') && c.id !== 'epilogo').map((c) => c.id);
    const won = BATTLES.map((b) => b.number);
    const pages = [...chaptersAfterVictories(won, seen), ...chaptersBeforeBattle(13, seen)].map((c) => c.id);
    expect(pages).toEqual(['epilogo', 'vila-poco']);
  });
});
