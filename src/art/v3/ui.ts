/**
 * Interface de batalha — estilo v3 (Etapa 5, segunda parte).
 *
 * Formato MISTO (escolhido em 14/12/2026): o que é do combate fica dentro da cena
 * (barrinha de vida sobre cada um, números de dano e cura, seta de alvo, ícones
 * de estado); o resto fica em painéis com cantos de pixel embaixo (ordem dos
 * turnos, vida e mana do mago, ações e relato).
 *
 * Aqui só ficam as PEÇAS desenhadas em pixel. Quem monta a tela é a interface
 * (a prévia em /arte.html e, na Etapa 6, a tela de batalha do jogo).
 */
import { PixelCanvas } from '../pixel';
import { c } from './palette';

// ------------------------------------------------------------------ ícones

/** Ícones 9×9 dos painéis (contorno escuro, luz no alto). */
export type Ui3Icon = 'heart' | 'mana' | 'sword' | 'shield' | 'star' | 'coin' | 'tomato' | 'gift' | 'check' | 'scroll' | 'disk' | 'book' | 'sound' | 'mute' | 'hat' | 'gear';

const ICON_ART: Record<Ui3Icon, { rows: string[]; colors: Record<string, string> }> = {
  heart: {
    rows: ['.oo...oo.', 'oaao.oabo', 'oaaaoaaao', 'oaaaaaaao', '.oaaaaao.', '..odaado.', '...odao..', '....oo...', '.........'],
    colors: { o: c('ink', 1), a: c('fungus', 3), b: c('fungus', 5), d: c('fungus', 2) },
  },
  mana: {
    rows: ['....o....', '...oao...', '..oabao..', '.oaabaao.', 'oaaaaaaao', 'oaaaaaado', '.oaaaado.', '..ooooo..', '.........'],
    colors: { o: c('ink', 1), a: c('water', 3), b: c('water', 5), d: c('water', 2) },
  },
  sword: {
    rows: ['.......oo', '......obo', '.....oao.', '.o..oao..', '.oooao...', '..oco....', '.ocoo....', 'oco..o...', 'oo.......'],
    colors: { o: c('ink', 1), a: c('glass', 2), b: c('sun', 2), c: c('wood', 3) },
  },
  shield: {
    rows: ['ooooooooo', 'oabbbbbao', 'oabcccbao', 'oabcbcbao', 'oabcccbao', '.oabbbao.', '..oabao..', '...oao...', '....o....'],
    colors: { o: c('ink', 1), a: c('wood', 2), b: c('wood', 3), c: c('trim', 2) },
  },
  star: {
    rows: ['....o....', '...oao...', 'ooooaoooo', 'oaabbbaao', '.oaabaao.', '..oaaao..', '.oaaoaao.', '.oao.oao.', '.oo...oo.'],
    colors: { o: c('ink', 1), a: c('sun', 1), b: c('sun', 2) },
  },
  coin: {
    rows: ['..ooooo..', '.oabbbao.', 'oabaaabao', 'oabaoabao', 'oabaoabao', 'oabaaabao', '.oaaaaao.', '..ooooo..', '.........'],
    colors: { o: c('ink', 1), a: c('sun', 0), b: c('sun', 2) },
  },
  tomato: {
    rows: ['...ogo...', '.oogggoo.', 'oaabgbaao', 'oabaaaaao', 'oaaaaaaao', 'oaaaaaado', '.oaaaado.', '..ooooo..', '.........'],
    colors: { o: c('ink', 1), a: c('fungus', 3), b: c('fungus', 5), d: c('fungus', 2), g: c('forest', 5) },
  },
  /** Presente (Desejos): caixa de madeira com fita vermelha. */
  gift: {
    rows: ['..oo.oo..', '.oro.oro.', '..orrro..', 'ooooroooo', 'oaaaraaao', 'ooooroooo', '.obbrbbo.', '.obbrbbo.', '.ooooooo.'],
    colors: { o: c('ink', 1), a: c('wood', 4), b: c('wood', 3), r: c('fungus', 3) },
  },
  /** Visto (feito / comprado). */
  check: {
    rows: ['.......oo', '......oao', '.....oao.', 'oo..oao..', 'oaooao...', '.oaaao...', '..oao....', '...o.....', '.........'],
    colors: { o: c('ink', 1), a: c('forest', 6) },
  },
  /** Pergaminho (missões e listas). */
  scroll: {
    rows: ['.oooooo..', 'obaaaaao.', 'oboddoao.', '.oaaaaao.', '.oaddaao.', '.oaaaaao.', '.oadddaoo', '.oaaaaabo', '..oooooo.'],
    colors: { o: c('ink', 1), a: c('trim', 3), b: c('trim', 1), d: c('rag', 3) },
  },
  /** Disquete (backup). */
  disk: {
    rows: ['ooooooooo', 'oaobbboao', 'oaobbdoao', 'oaoooooao', 'oaaaaaaao', 'oaccccc ao', 'oaccccc ao', 'oaccccc ao', 'ooooooooo'].map((r) => r.replace(' ', '')),
    colors: { o: c('ink', 1), a: c('robe', 3), b: c('glass', 2), c: c('trim', 3), d: c('ink', 2) },
  },
  /** Livro de capa de couro (diário do mago). */
  book: {
    rows: ['.oooooooo', 'osaaaaaao', 'osabbbbao', 'osaagaaao', 'osaaaaaao', 'osaaaaaao', 'osaaaaaao', 'osppppppo', '.oooooooo'],
    colors: { o: c('ink', 1), s: c('leather', 1), a: c('leather', 3), b: c('trim', 1), g: c('sun', 0), p: c('trim', 3) },
  },
  /** Alto-falante com duas ondas (som ligado). */
  sound: {
    rows: ['...o.....', '..oo...w.', 'ooaao...w', 'oaaao.w.w', 'oaaao.w.w', 'oaaao.w.w', 'ooaao...w', '..oo...w.', '...o.....'],
    colors: { o: c('ink', 1), a: c('trim', 2), w: c('sun', 1) },
  },
  /** Chapéu de mago (aba do Mago). */
  hat: {
    rows: ['....oo...', '...oabo..', '...oabo..', '..oaabo..', '..oaaabo.', '.otttttto', 'oaaaaaaao', 'ooooooooo', '.........'],
    colors: { o: c('ink', 1), a: c('robe', 3), b: c('robe', 5), t: c('trim', 2) },
  },
  /** Engrenagem de ferro (ajustes). */
  gear: {
    rows: ['...ooo...', '.ooobooo.', '.oaabaao.', 'ooaaoaaoo', 'obbo.obbo', 'ooaaoaaoo', '.oaaaaao.', '.ooobooo.', '...ooo...'],
    colors: { o: c('ink', 1), a: c('stone', 5), b: c('stone', 7) },
  },
  /** Alto-falante com um X vermelho (som desligado). */
  mute: {
    rows: ['...o.....', '..oo.....', 'ooaao....', 'oaaaor..r', 'oaaao.rr.', 'oaaao.rr.', 'ooaaor..r', '..oo.....', '...o.....'],
    colors: { o: c('ink', 1), a: c('trim', 2), r: c('fungus', 3) },
  },
};

export const UI3_ICONS: readonly Ui3Icon[] = ['heart', 'mana', 'sword', 'shield', 'star', 'coin', 'tomato', 'gift', 'check', 'scroll', 'disk', 'book', 'sound', 'mute', 'hat', 'gear'];

export function ui3Icon(id: Ui3Icon): PixelCanvas {
  const { rows, colors } = ICON_ART[id];
  return new PixelCanvas(9, 9).stamp(rows, colors, 0, 0);
}

/** Estados (efeitos ativos) previstos no documento mestre. Ícones 7×7 para a cena e os painéis. */
export type Status3 = 'defending' | 'barrier' | 'poison' | 'burn' | 'stun' | 'slow' | 'strong' | 'weak';

export const STATUS3: readonly { id: Status3; name: string }[] = [
  { id: 'defending', name: 'Defendendo' },
  { id: 'barrier', name: 'Barreira Arcana' },
  { id: 'poison', name: 'Envenenado' },
  { id: 'burn', name: 'Queimando' },
  { id: 'stun', name: 'Atordoado' },
  { id: 'slow', name: 'Lento' },
  { id: 'strong', name: 'Fortalecido' },
  { id: 'weak', name: 'Enfraquecido' },
];

const STATUS_ART: Record<Status3, { rows: string[]; colors: Record<string, string> }> = {
  defending: { rows: ['ooooooo', 'oabbbao', 'oabcbao', 'oabcbao', '.oabao.', '..oao..', '...o...'], colors: { o: c('ink', 1), a: c('wood', 2), b: c('wood', 3), c: c('trim', 3) } },
  // Escudo arcano (Barreira Arcana, 15/12/2026): o mesmo contorno do Defendendo, em violeta, com brilho no centro.
  barrier: { rows: ['ooooooo', 'oabbbao', 'oabcbao', 'oacccao', '.oabao.', '..oao..', '...o...'], colors: { o: c('ink', 1), a: c('arcane', 1), b: c('arcane', 2), c: c('arcane', 4) } },
  poison: { rows: ['...o...', '..oao..', '.oaabo.', 'oaaaabo', 'oaaaaao', '.oaaao.', '..ooo..'], colors: { o: c('ink', 1), a: c('robe', 4), b: c('slime', 5) } },
  burn: { rows: ['...o...', '..oao..', '.oaoao.', 'oabaabo', 'oabbbao', '.oabao.', '..ooo..'], colors: { o: c('ink', 1), a: c('fungus', 3), b: c('sun', 1) } },
  stun: { rows: ['.o...o.', 'oao.oao', '.oaoao.', '..oao..', '.oaoao.', 'oao.oao', '.o...o.'], colors: { o: c('ink', 1), a: c('sun', 2) } },
  slow: { rows: ['.ooooo.', 'oaaaaao', 'oaobaao', 'oaobbao', 'oaaaaao', 'oaaaaao', '.ooooo.'], colors: { o: c('ink', 1), a: c('water', 4), b: c('glass', 2) } },
  strong: { rows: ['...o...', '..oao..', '.oaaao.', 'ooaaaoo', '..oao..', '..oao..', '..ooo..'], colors: { o: c('ink', 1), a: c('fungus', 4) } },
  weak: { rows: ['..ooo..', '..oao..', '..oao..', 'ooaaaoo', '.oaaao.', '..oao..', '...o...'], colors: { o: c('ink', 1), a: c('water', 3) } },
};

export function status3Icon(id: Status3): PixelCanvas {
  const { rows, colors } = STATUS_ART[id];
  return new PixelCanvas(7, 7).stamp(rows, colors, 0, 0);
}

// ------------------------------------------------------------------ dentro da cena

/** Barrinha de vida (ou mana) que fica sobre cada personagem. Segmentada, com contorno. */
export function miniBar3(value: number, max: number, kind: 'hp' | 'mana' = 'hp', width = 22): PixelCanvas {
  const g = new PixelCanvas(width, 5);
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const inner = width - 2;
  const filled = value > 0 ? Math.max(1, Math.round(inner * ratio)) : 0;
  const low = ratio <= 0.3;
  const fill = kind === 'mana' ? [c('water', 3), c('water', 5)] : low ? [c('fungus', 2), c('fungus', 4)] : [c('fungus', 3), c('fungus', 5)];
  g.rect(0, 0, width, 5, c('ink', 1));
  for (let x = 0; x < inner; x++) {
    const on = x < filled;
    const seg = (x + 1) % 4 === 0 && x < inner - 1; // divisória a cada 4 pixels
    g.set(1 + x, 1, on ? fill[1] : c('ink', 2));
    g.set(1 + x, 2, on ? fill[0] : c('ink', 2));
    g.set(1 + x, 3, on ? (seg ? fill[0] : c(kind === 'mana' ? 'water' : 'fungus', kind === 'mana' ? 2 : 1)) : c('ink', 2));
    if (seg) g.set(1 + x, on ? 3 : 2, c('ink', 1));
  }
  return g;
}

/** Fonte de números 3×5 (para dano e cura na cena). */
const DIGITS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '-': ['...', '...', '###', '...', '...'],
  '+': ['...', '.#.', '###', '.#.', '...'],
};

/**
 * Número que salta sobre quem levou dano (claro) ou foi curado (verde).
 * Desenhado em dobro (cada pixel da fonte vira 2×2) para ler bem no celular,
 * com contorno de 1 pixel para ler em qualquer fundo.
 */
export function damageNumber3(text: string, kind: 'damage' | 'heal' = 'damage', scale = 2): PixelCanvas {
  const chars = [...text].filter((ch) => DIGITS[ch]);
  const step = 4 * scale;
  const g = new PixelCanvas(chars.length * step + 3, 5 * scale + 4);
  const [top, bottom] = kind === 'heal' ? [c('forest', 8), c('forest', 6)] : [c('sun', 2), c('sun', 1)];
  chars.forEach((ch, i) => {
    DIGITS[ch].forEach((row, y) => {
      [...row].forEach((px, x) => {
        if (px !== '#') return;
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
          g.set(2 + i * step + x * scale + dx, 2 + y * scale + dy, y < 2 ? top : bottom);
        }
      });
    });
  });
  return g.outline(c('ink', 1));
}

/** Seta que aponta o alvo escolhido (2 quadros, sobe e desce). */
export function targetArrow3(frame: 0 | 1): PixelCanvas {
  const g = new PixelCanvas(9, 8);
  g.stamp(['aaaaaaa', '.abbba.', '..aba..', '...a...'], { a: c('sun', 1), b: c('sun', 2) }, 1, 1 + frame);
  return g.outline(c('ink', 1));
}

// ------------------------------------------------------------------ molduras dos painéis

/**
 * Moldura de painel 12×12 para "border-image" (fatia de 4 px): cantos de pixel,
 * borda de madeira escura e um fio claro por dentro.
 */
export function panelFrame3(): PixelCanvas {
  const g = new PixelCanvas(12, 12);
  g.rect(1, 1, 10, 10, c('bark', 2));
  g.rect(2, 2, 8, 8, c('ink', 2));
  // Borda com cantos cortados
  for (let i = 2; i < 10; i++) g.set(i, 0, c('ink', 1)).set(i, 11, c('ink', 1)).set(0, i, c('ink', 1)).set(11, i, c('ink', 1));
  g.set(1, 1, c('ink', 1)).set(10, 1, c('ink', 1)).set(1, 10, c('ink', 1)).set(10, 10, c('ink', 1));
  for (let i = 2; i < 10; i++) g.set(i, 1, c('bark', 4)).set(1, i, c('bark', 3)).set(i, 10, c('bark', 1)).set(10, i, c('bark', 1));
  for (let i = 3; i < 9; i++) g.set(i, 2, c('trim', 1));
  return g;
}

/** Moldura de botão 12×12 (fatia de 4 px). Afundado = luz embaixo e sombra em cima. */
export function buttonFrame3(state: 'up' | 'down' | 'off'): PixelCanvas {
  const g = new PixelCanvas(12, 12);
  const face = state === 'off' ? c('rag', 2) : c('tunic', 3);
  const light = state === 'off' ? c('rag', 3) : c('tunic', 5);
  const dark = state === 'off' ? c('rag', 1) : c('tunic', 1);
  g.rect(1, 1, 10, 10, face);
  for (let i = 2; i < 10; i++) g.set(i, 0, c('ink', 1)).set(i, 11, c('ink', 1)).set(0, i, c('ink', 1)).set(11, i, c('ink', 1));
  g.set(1, 1, c('ink', 1)).set(10, 1, c('ink', 1)).set(1, 10, c('ink', 1)).set(10, 10, c('ink', 1));
  const [topCol, bottomCol] = state === 'down' ? [dark, light] : [light, dark];
  for (let i = 2; i < 10; i++) {
    g.set(i, 1, topCol).set(1, i, topCol);
    g.set(i, 10, bottomCol).set(10, i, bottomCol);
    if (state !== 'down') g.set(i, 9, bottomCol);
  }
  return g;
}
