// Efeitos sonoros do jogo, compostos do zero em estilo chiptune (8 bits).
// Aqui só ficam os dados (notas, tempos e volumes). Quem toca é o player.ts.

/** Formas de onda: pulso (quadrada com largura variável), triângulo e ruído. */
export type Wave = 'pulse' | 'triangle' | 'noise';

export interface Tone {
  wave: Wave;
  /** Início em segundos, contado do começo do som. */
  at: number;
  /** Duração em segundos. */
  dur: number;
  /** Frequência inicial em Hz (no ruído, é o corte do filtro). */
  freq: number;
  /** Frequência final, para deslizar (opcional). */
  to?: number;
  /** Volume de 0 a 1 (antes do volume geral). */
  vol: number;
  /** Largura do pulso (só para 'pulse'): 0.125, 0.25 ou 0.5. */
  duty?: 0.125 | 0.25 | 0.5;
  /** 'pluck' some aos poucos (padrão); 'hold' segura até o fim. */
  env?: 'pluck' | 'hold';
}

export interface SoundDef {
  label: string;
  tones: Tone[];
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Frequência de uma nota, como 'A4' (440 Hz) ou 'C#5'. */
export function note(name: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (!m) throw new Error(`Nota inválida: ${name}`);
  const semis = NAMES.indexOf(m[1]) + (Number(m[2]) + 1) * 12;
  return 440 * 2 ** ((semis - 69) / 12);
}

/** Notas em sequência, uma depois da outra, com o mesmo timbre. */
function seq(names: string[], start: number, step: number, base: Omit<Tone, 'at' | 'freq' | 'dur'> & { dur?: number }): Tone[] {
  return names.map((n, i) => ({ ...base, at: start + i * step, dur: base.dur ?? step, freq: note(n) }));
}

export const SOUND_IDS = ['golpe', 'magia', 'dano', 'defesa', 'cura', 'inimigoCai', 'vitoria', 'derrota', 'clique', 'voltar'] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export const SOUNDS: Record<SoundId, SoundDef> = {
  // O galho acerta: pancada seca de ruído grave com um baque que cai de tom.
  golpe: {
    label: 'Golpe do cajado',
    tones: [
      { wave: 'noise', at: 0, dur: 0.1, freq: 4500, to: 900, vol: 0.8 },
      { wave: 'pulse', at: 0, dur: 0.12, freq: 330, to: 120, vol: 0.6, duty: 0.5 },
    ],
  },
  // Magia: arpejo rápido subindo, com um brilho agudo no fim.
  magia: {
    label: 'Lançar magia',
    tones: [
      ...seq(['E5', 'G#5', 'B5', 'E6'], 0, 0.045, { wave: 'pulse', vol: 0.55, duty: 0.25 }),
      { wave: 'triangle', at: 0.18, dur: 0.22, freq: note('E6'), to: note('B6'), vol: 0.6 },
      { wave: 'noise', at: 0.16, dur: 0.14, freq: 7000, to: 3000, vol: 0.2 },
    ],
  },
  // O mago apanha: tom que despenca com um chiado curto.
  dano: {
    label: 'Mago leva dano',
    tones: [
      { wave: 'pulse', at: 0, dur: 0.22, freq: 560, to: 180, vol: 0.7, duty: 0.25 },
      { wave: 'noise', at: 0, dur: 0.08, freq: 4000, vol: 0.55 },
    ],
  },
  // Defesa: o golpe bate no cajado erguido, um "tim" metálico curto.
  defesa: {
    label: 'Defender',
    tones: [
      { wave: 'noise', at: 0, dur: 0.05, freq: 5000, vol: 0.55 },
      { wave: 'pulse', at: 0, dur: 0.16, freq: note('A5'), vol: 0.45, duty: 0.125 },
      { wave: 'triangle', at: 0, dur: 0.22, freq: note('E6'), vol: 0.55 },
    ],
  },
  // Cura: arpejo suave e mais lento, subindo.
  cura: {
    label: 'Recuperar vida',
    tones: [
      ...seq(['G4', 'B4', 'D5', 'G5'], 0, 0.08, { wave: 'triangle', vol: 0.55, dur: 0.14 }),
      ...seq(['D5', 'G5'], 0.04, 0.16, { wave: 'pulse', vol: 0.15, duty: 0.5, dur: 0.12 }),
    ],
  },
  // Inimigo derrotado: tom que cai até sumir e um sopro de poeira.
  inimigoCai: {
    label: 'Inimigo derrotado',
    tones: [
      { wave: 'pulse', at: 0, dur: 0.32, freq: 760, to: 150, vol: 0.65, duty: 0.25 },
      { wave: 'noise', at: 0.12, dur: 0.25, freq: 1400, to: 300, vol: 0.55 },
    ],
  },
  // Vitória: chamada curta subindo e uma nota longa, com baixo de triângulo.
  vitoria: {
    label: 'Vitória',
    tones: [
      ...seq(['D5', 'F#5', 'A5'], 0, 0.11, { wave: 'pulse', vol: 0.4, duty: 0.25, dur: 0.1 }),
      ...seq(['G5', 'B5'], 0.42, 0.11, { wave: 'pulse', vol: 0.4, duty: 0.25, dur: 0.1 }),
      { wave: 'pulse', at: 0.66, dur: 0.6, freq: note('D6'), vol: 0.4, duty: 0.25, env: 'hold' },
      { wave: 'triangle', at: 0, dur: 0.33, freq: note('D3'), vol: 0.6 },
      { wave: 'triangle', at: 0.42, dur: 0.22, freq: note('G3'), vol: 0.6 },
      { wave: 'triangle', at: 0.66, dur: 0.6, freq: note('D3'), vol: 0.6, env: 'hold' },
    ],
  },
  // Derrota: frase lenta descendo, em tom menor, terminando grave.
  derrota: {
    label: 'Derrota',
    tones: [
      ...seq(['A4', 'G4', 'F4'], 0, 0.26, { wave: 'pulse', vol: 0.35, duty: 0.5, dur: 0.24 }),
      { wave: 'pulse', at: 0.78, dur: 0.7, freq: note('E4'), to: note('D#4'), vol: 0.35, duty: 0.5, env: 'hold' },
      ...seq(['D3', 'A2'], 0, 0.39, { wave: 'triangle', vol: 0.55, dur: 0.36 }),
      { wave: 'triangle', at: 0.78, dur: 0.7, freq: note('A2'), vol: 0.55, env: 'hold' },
    ],
  },
  // Botões: curtos e baixos, para não cansar. Clique: dois bipes rápidos subindo.
  clique: {
    label: 'Clique de botão',
    tones: [
      { wave: 'pulse', at: 0, dur: 0.03, freq: note('A5'), vol: 0.3, duty: 0.25 },
      { wave: 'pulse', at: 0.03, dur: 0.035, freq: note('E6'), vol: 0.25, duty: 0.25 },
    ],
  },
  // Voltar: o mesmo bipe, descendo.
  voltar: {
    label: 'Voltar',
    tones: [
      { wave: 'pulse', at: 0, dur: 0.03, freq: note('E6'), vol: 0.25, duty: 0.25 },
      { wave: 'pulse', at: 0.03, dur: 0.035, freq: note('A5'), vol: 0.3, duty: 0.25 },
    ],
  },
};

/** Duração total de um som, em segundos. */
export function soundLength(def: SoundDef): number {
  return Math.max(...def.tones.map((t) => t.at + t.dur));
}
