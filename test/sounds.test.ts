import { describe, expect, it } from 'vitest';
import { SOUNDS, SOUND_IDS, note, soundLength } from '../src/audio/sounds';
import { SOUND_KEY, setSoundOn, soundOn } from '../src/audio/settings';
import type { KeyValueStorage } from '../src/storage/save';

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('sons da batalha (amostra)', () => {
  it('converte notas para Hz', () => {
    expect(note('A4')).toBeCloseTo(440);
    expect(note('A5')).toBeCloseTo(880);
    expect(note('C4')).toBeCloseTo(261.63, 1);
    expect(() => note('H4')).toThrow();
  });

  it('tem os dez sons (oito da batalha e dois dos botões), todos com nome em português', () => {
    expect(SOUND_IDS).toHaveLength(10);
    for (const id of SOUND_IDS) expect(SOUNDS[id].label.length).toBeGreaterThan(3);
  });

  it('efeitos curtos e jingles de vitória e derrota abaixo de 1,6 s', () => {
    for (const id of SOUND_IDS) {
      const len = soundLength(SOUNDS[id]);
      const limit = id === 'vitoria' || id === 'derrota' ? 1.6 : 0.5;
      expect(len, id).toBeLessThanOrEqual(limit);
      expect(len, id).toBeGreaterThan(0.05);
    }
  });

  it('volumes e frequências dentro de limites seguros', () => {
    for (const id of SOUND_IDS) {
      for (const t of SOUNDS[id].tones) {
        expect(t.vol, id).toBeGreaterThan(0);
        expect(t.vol, id).toBeLessThanOrEqual(1);
        expect(t.at, id).toBeGreaterThanOrEqual(0);
        expect(t.dur, id).toBeGreaterThan(0.02);
        for (const f of [t.freq, t.to ?? t.freq]) {
          expect(f, id).toBeGreaterThanOrEqual(40);
          expect(f, id).toBeLessThanOrEqual(8000);
        }
      }
    }
  });

  it('a soma dos volumes ao mesmo tempo não passa de 1,6 (evita estouro)', () => {
    for (const id of SOUND_IDS) {
      const tones = SOUNDS[id].tones;
      for (const probe of tones.map((t) => t.at + 0.001)) {
        const sum = tones.filter((t) => t.at <= probe && probe < t.at + t.dur).reduce((s, t) => s + t.vol, 0);
        expect(sum, id).toBeLessThanOrEqual(1.6);
      }
    }
  });
});

describe('preferência de som', () => {
  it('começa ligado, desliga e liga de novo numa chave própria', () => {
    const s = memory();
    expect(soundOn(s)).toBe(true);
    setSoundOn(s, false);
    expect(soundOn(s)).toBe(false);
    expect(s.data.get(SOUND_KEY)).toBe('off');
    expect(s.data.has('marcos.save')).toBe(false);
    setSoundOn(s, true);
    expect(soundOn(s)).toBe(true);
  });
});

import { softLimit } from '../src/audio/player';

describe('limitador suave', () => {
  it('não mexe até 0,6, cresce sempre e nunca passa de 1', () => {
    expect(softLimit(0.3)).toBe(0.3);
    expect(softLimit(-0.6)).toBe(-0.6);
    let last = -Infinity;
    for (let x = -2; x <= 2; x += 0.01) {
      const y = softLimit(x);
      expect(Math.abs(y)).toBeLessThan(1);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });
});
