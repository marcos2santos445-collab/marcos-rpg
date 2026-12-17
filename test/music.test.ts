import { describe, expect, it } from 'vitest';
import { BATTLE_THEME, HUB_THEME, STEPS_PER_BAR, barCount, loopLength, songTones, stepLength, type Song } from '../src/audio/music';

const SONGS: Song[] = [BATTLE_THEME, HUB_THEME];

describe('músicas', () => {
  it.each(SONGS.map((s) => [s.title, s] as const))('%s: todos os compassos têm 16 passos e todos os trilhos o mesmo tamanho', (_, song) => {
    const bars = barCount(song);
    for (const track of song.tracks) {
      expect(track.bars.length, track.label).toBe(bars);
      for (const bar of track.bars) expect(bar.trim().split(/\s+/).length).toBe(STEPS_PER_BAR);
    }
  });

  it.each(SONGS.map((s) => [s.title, s] as const))('%s: notas válidas, dentro da volta e em frequências agradáveis', (_, song) => {
    const tones = songTones(song);
    const length = loopLength(song);
    expect(tones.length).toBeGreaterThan(50);
    for (const t of tones) {
      expect(Number.isFinite(t.freq)).toBe(true);
      expect(t.at).toBeGreaterThanOrEqual(0);
      // Nenhuma nota passa do fim da volta (senão encavala com a próxima).
      expect(t.at + t.dur).toBeLessThanOrEqual(length + 1e-9);
      expect(t.vol).toBeGreaterThan(0);
      expect(t.vol).toBeLessThanOrEqual(0.6);
      if (t.wave !== 'noise') {
        expect(t.freq).toBeGreaterThanOrEqual(40);
        expect(t.freq).toBeLessThanOrEqual(2100);
      }
    }
  });

  it('tema da batalha: volta de 10 a 20 segundos', () => {
    expect(loopLength(BATTLE_THEME)).toBeGreaterThan(10);
    expect(loopLength(BATTLE_THEME)).toBeLessThan(20);
  });

  it('tema do início: mais lento que o da batalha, volta de 15 a 25 segundos', () => {
    expect(HUB_THEME.bpm).toBeLessThan(BATTLE_THEME.bpm);
    expect(loopLength(HUB_THEME)).toBeGreaterThan(15);
    expect(loopLength(HUB_THEME)).toBeLessThan(25);
    expect(HUB_THEME.tracks.some((t) => t.wave === 'drums')).toBe(false);
  });

  it('o traço segura a nota: uma nota seguida de 3 traços dura 4 passos', () => {
    const song: Song = { title: 't', bpm: 120, tracks: [{ label: 'm', wave: 'pulse', vol: 0.3, bars: ['A4 - - - . . . . C5 . . . . . . .'] }] };
    const [a, c] = songTones(song);
    const step = stepLength(song);
    expect(a.dur).toBeCloseTo(4 * step - 0.012, 6);
    expect(c.at).toBeCloseTo(8 * step, 6);
    expect(c.dur).toBeCloseTo(step - 0.012, 6);
  });

  it('compasso com número errado de passos dá erro claro', () => {
    const song: Song = { title: 't', bpm: 120, tracks: [{ label: 'm', wave: 'pulse', vol: 0.3, bars: ['A4 - -'] }] };
    expect(() => songTones(song)).toThrow(/16/);
  });
});
