// Músicas do jogo, compostas do zero em chiptune (8 bits), como os efeitos.
// Aqui só ficam os dados e a conversão das partituras em notas; quem toca em
// loop é o player.ts.
//
// Partitura: cada compasso é um texto com 16 passos (semicolcheias),
// separados por espaço:
//   'A4'  toca a nota      '-'  segura a nota anterior      '.'  silêncio
// Na bateria (ruído): 'K' bumbo, 'S' caixa, 'h' chimbal.
import { note, type Tone } from './sounds';

export interface Track {
  label: string;
  wave: 'pulse' | 'triangle' | 'drums';
  duty?: 0.125 | 0.25 | 0.5;
  vol: number;
  /** 'hold' segura as notas longas (melodia); 'pluck' some aos poucos. */
  env?: 'pluck' | 'hold';
  bars: string[];
}

export interface Song {
  title: string;
  bpm: number;
  tracks: Track[];
}

export const STEPS_PER_BAR = 16;

/** Duração de um passo (semicolcheia), em segundos. */
export const stepLength = (song: Song) => 60 / song.bpm / 4;

/** Quantos compassos a música tem (o maior trilho manda). */
export const barCount = (song: Song) => Math.max(...song.tracks.map((t) => t.bars.length));

/** Duração de uma volta inteira da música, em segundos. */
export const loopLength = (song: Song) => barCount(song) * STEPS_PER_BAR * stepLength(song);

function drum(kind: string, at: number, vol: number): Tone[] {
  if (kind === 'K')
    return [
      { wave: 'triangle', at, dur: 0.11, freq: 150, to: 45, vol },
      { wave: 'noise', at, dur: 0.05, freq: 900, to: 200, vol: vol * 0.5 },
    ];
  if (kind === 'S') return [{ wave: 'noise', at, dur: 0.1, freq: 4200, to: 1800, vol: vol * 0.8 }];
  if (kind === 'h') return [{ wave: 'noise', at, dur: 0.03, freq: 8000, vol: vol * 0.35 }];
  throw new Error(`Batida inválida: ${kind}`);
}

/** Converte a música inteira em notas (uma volta), com tempos a partir de 0. */
export function songTones(song: Song): Tone[] {
  const step = stepLength(song);
  const tones: Tone[] = [];
  for (const track of song.tracks) {
    // Junta os compassos num trilho só, para uma nota poder atravessar a barra.
    const steps = track.bars.flatMap((bar, i) => {
      const parts = bar.trim().split(/\s+/);
      if (parts.length !== STEPS_PER_BAR) throw new Error(`${track.label}, compasso ${i + 1}: ${parts.length} passos (precisa de 16)`);
      return parts;
    });
    for (let i = 0; i < steps.length; i++) {
      const token = steps[i];
      if (token === '-' || token === '.') continue;
      const at = i * step;
      if (track.wave === 'drums') {
        tones.push(...drum(token, at, track.vol));
        continue;
      }
      let len = 1;
      while (i + len < steps.length && steps[i + len] === '-') len++;
      tones.push({
        wave: track.wave,
        at,
        // Um respiro curto no fim de cada nota, para as repetidas não grudarem.
        dur: Math.max(0.03, len * step - 0.012),
        freq: note(token),
        vol: track.vol,
        duty: track.duty,
        env: track.env,
      });
    }
  }
  return tones.sort((a, b) => a.at - b.at);
}

// ------------------------------------------------------------------ músicas

/**
 * Tema da batalha (amostra de 17/12/2026). Lá menor, 132 batidas por minuto,
 * 8 compassos (cerca de 14,5 s por volta). Acordes Lá menor, Fá, Sol e Mi,
 * duas vezes; a segunda metade sobe a melodia. Tenso, mas sem pressa.
 */
export const BATTLE_THEME: Song = {
  title: 'Tema da batalha',
  bpm: 132,
  tracks: [
    {
      label: 'Melodia',
      wave: 'pulse',
      duty: 0.25,
      vol: 0.32,
      env: 'hold',
      bars: [
        'E5 - - - A5 - - - G5 - E5 - D5 - E5 -',
        'C5 - - - - - A4 - C5 - D5 - C5 - A4 -',
        'B4 - - - D5 - - - G5 - - - F5 - D5 -',
        'E5 - - - - - - - G#4 - B4 - D5 - E5 -',
        'A5 - - - G5 - E5 - C6 - - - B5 - A5 -',
        'A5 - - - - - F5 - G5 - A5 - G5 - F5 -',
        'G5 - - - D5 - - - B4 - D5 - G5 - F5 -',
        'E5 - - - - - - - - - - - . . . .',
      ],
    },
    {
      label: 'Arpejo',
      wave: 'pulse',
      duty: 0.125,
      vol: 0.1,
      bars: [
        'A4 C5 E5 C5 A4 C5 E5 C5 A4 C5 E5 C5 A4 C5 E5 C5',
        'F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4',
        'G4 B4 D5 B4 G4 B4 D5 B4 G4 B4 D5 B4 G4 B4 D5 B4',
        'E4 G#4 B4 G#4 E4 G#4 B4 G#4 E4 G#4 B4 G#4 E4 G#4 B4 G#4',
        'A4 C5 E5 C5 A4 C5 E5 C5 A4 C5 E5 C5 A4 C5 E5 C5',
        'F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4 F4 A4 C5 A4',
        'G4 B4 D5 B4 G4 B4 D5 B4 G4 B4 D5 B4 G4 B4 D5 B4',
        'E4 G#4 B4 G#4 E4 G#4 B4 G#4 E4 G#4 B4 G#4 E4 G#4 B4 G#4',
      ],
    },
    {
      label: 'Baixo',
      wave: 'triangle',
      vol: 0.55,
      bars: [
        'A2 - A3 - A2 - A3 - A2 - A3 - A2 - A3 -',
        'F2 - F3 - F2 - F3 - F2 - F3 - F2 - F3 -',
        'G2 - G3 - G2 - G3 - G2 - G3 - G2 - G3 -',
        'E2 - E3 - E2 - E3 - E2 - E3 - G#2 - B2 -',
        'A2 - A3 - A2 - A3 - A2 - A3 - A2 - A3 -',
        'F2 - F3 - F2 - F3 - F2 - F3 - F2 - F3 -',
        'G2 - G3 - G2 - G3 - G2 - G3 - G2 - G3 -',
        'E2 - E3 - E2 - E3 - E2 - - - E2 - B2 -',
      ],
    },
    {
      label: 'Bateria',
      wave: 'drums',
      vol: 0.5,
      bars: [
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . S . S . S S',
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . h K S . h .',
        'K . h . S . h . K . S . S S S S',
      ],
    },
  ],
};

/**
 * Tema do início (17/12/2026). Ré menor, 88 batidas por minuto, 8 compassos
 * (cerca de 21,8 s por volta), sem bateria. Calmo e um pouco melancólico,
 * no tom da história: Ré menor, Si bemol, Fá e Dó; na volta, Sol menor e Lá
 * levam de novo ao começo.
 */
export const HUB_THEME: Song = {
  title: 'Tema do início',
  bpm: 88,
  tracks: [
    {
      label: 'Melodia',
      wave: 'pulse',
      duty: 0.125,
      vol: 0.28,
      env: 'hold',
      bars: [
        'A4 - - - - - D5 - F5 - - - E5 - D5 -',
        'D5 - - - - - - - . . A#4 - C5 - D5 -',
        'C5 - - - - - A4 - C5 - - - F5 - - -',
        'E5 - - - - - - - - - - - . . . .',
        'F5 - - - - - E5 - D5 - - - A5 - - -',
        'G5 - - - - - F5 - D5 - - - . . . .',
        'D5 - - - - - E5 - F5 - - - G5 - - -',
        'E5 - - - - - - - C#5 - - - - - - -',
      ],
    },
    {
      label: 'Arpejo',
      wave: 'pulse',
      duty: 0.25,
      vol: 0.08,
      bars: [
        'D4 - A4 - D5 - A4 - F4 - A4 - D5 - A4 -',
        'A#3 - F4 - A#4 - F4 - D4 - F4 - A#4 - F4 -',
        'F3 - C4 - F4 - C4 - A3 - C4 - F4 - C4 -',
        'C4 - G4 - C5 - G4 - E4 - G4 - C5 - G4 -',
        'D4 - A4 - D5 - A4 - F4 - A4 - D5 - A4 -',
        'A#3 - F4 - A#4 - F4 - D4 - F4 - A#4 - F4 -',
        'G3 - D4 - G4 - D4 - A#3 - D4 - G4 - D4 -',
        'A3 - E4 - A4 - E4 - C#4 - E4 - A4 - E4 -',
      ],
    },
    {
      label: 'Baixo',
      wave: 'triangle',
      vol: 0.5,
      env: 'hold',
      bars: [
        'D2 - - - - - - - D3 - - - - - - -',
        'A#1 - - - - - - - A#2 - - - - - - -',
        'F2 - - - - - - - F3 - - - - - - -',
        'C2 - - - - - - - C3 - - - - - - -',
        'D2 - - - - - - - D3 - - - - - - -',
        'A#1 - - - - - - - A#2 - - - - - - -',
        'G2 - - - - - - - G3 - - - - - - -',
        'A2 - - - - - - - A1 - - - - - - -',
      ],
    },
  ],
};
