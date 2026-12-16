/**
 * História do Bosque dos Iniciantes (proposta aprovada em 14/12/2026:
 * docs/PROPOSTA_HISTORIA_E_RITMO.md). Tom sério e melancólico.
 * Desde 15/12/2026 também a da Região 2, A Vila Sob o Bosque (textos aprovados:
 * docs/PROPOSTA_REGIAO_2.md, seção 7).
 *
 * Os números de batalha são os da CAMPANHA: o Bosque vai de 1 a 12 e a vila
 * continua de 13 em diante (veja `campaignNumber`). `phase` usa o mesmo número
 * para o cenário atrás do texto.
 *
 * Só textos e regras de quando aparecem. Não mexe em combate nem em XP.
 * O que já foi lido fica no save (`seenStory`), pelo id.
 */

export interface StoryEntry {
  id: string;
  kind: 'capitulo' | 'diario';
  title: string;
  lines: string[];
  /** Número da campanha do cenário atrás do texto (Bosque 1–12, vila 13 em diante). */
  phase: number;
}

export interface Chapter extends StoryEntry {
  kind: 'capitulo';
  /** Aparece antes desta batalha (número da campanha)… */
  beforeBattle?: number;
  /** …ou depois de vencer esta. */
  afterBattle?: number;
}

export interface DiaryEntry extends StoryEntry {
  kind: 'diario';
  /** Liberada ao chegar neste nível. */
  level: number;
  /** …e só depois de vencer esta batalha (id), se houver. */
  after?: string;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'prologo',
    kind: 'capitulo',
    title: 'Prólogo',
    phase: 1,
    beforeBattle: 1,
    lines: [
      'A torre está em silêncio desde que o mestre partiu.',
      'Na mesa ficaram o cajado de madeira e um bilhete:',
      '"Atravesse o Bosque. Não use o que você ainda não entende."',
      'Lá fora, o Bosque parece mais perto do que ontem.',
    ],
  },
  {
    id: 'orla',
    kind: 'capitulo',
    title: 'A Orla',
    phase: 1,
    beforeBattle: 1,
    lines: [
      'Os slimes e os ratos já não fogem de gente.',
      'Alguma coisa no Bosque está com fome.',
    ],
  },
  {
    id: 'clareira',
    kind: 'capitulo',
    title: 'A Clareira dos Cogumelos',
    phase: 4,
    beforeBattle: 4,
    lines: [
      'Debaixo do musgo há cercas, um poço, a soleira de uma casa.',
      'Houve uma vila aqui.',
      'Ninguém se lembra do nome.',
    ],
  },
  {
    id: 'raizes',
    kind: 'capitulo',
    title: 'As Raízes Fundas',
    phase: 7,
    beforeBattle: 7,
    lines: [
      'As plantas crescem sobre ossos.',
      'Entre as árvores, algo grande se arrasta.',
      'Dentro dele, brilha um ouro velho.',
    ],
  },
  {
    id: 'coracao',
    kind: 'capitulo',
    title: 'O Coração do Bosque',
    phase: 10,
    beforeBattle: 10,
    lines: ['Os galhos se levantam sozinhos.', 'O próprio Bosque não quer que você passe.'],
  },
  {
    id: 'rei',
    kind: 'capitulo',
    title: 'O Rei Slime',
    phase: 12,
    beforeBattle: 12,
    lines: [
      'Ele não é um vilão.',
      'É tudo o que a vila perdeu, juntado num corpo só.',
      'E usa a coroa de alguém.',
    ],
  },
  {
    id: 'epilogo',
    kind: 'capitulo',
    title: 'Epílogo',
    phase: 12,
    afterBattle: 12,
    lines: [
      'O Rei se desfaz. A coroa fica na lama, fria.',
      'Por dentro, uma inscrição gasta: um nome que você não conhece.',
      'O mestre sabia?',
    ],
  },
  // ---- Região 2: A Vila Sob o Bosque (campanha 13 em diante)
  {
    id: 'vila-poco',
    kind: 'capitulo',
    title: 'O Poço',
    phase: 13,
    beforeBattle: 13,
    lines: [
      'O poço da Clareira não tem água.',
      'Tem degraus.',
      'Lá embaixo, uma rua de pedra continua de onde o Bosque parou.',
    ],
  },
  {
    id: 'vila-ruas',
    kind: 'capitulo',
    title: 'As Ruas de Baixo',
    phase: 16,
    beforeBattle: 16,
    lines: [
      'As casas estão inteiras. Mesas postas, camas feitas.',
      'Nas paredes, os fungos acendem quando você passa,',
      'como se alguém ainda precisasse de luz.',
    ],
  },
  {
    id: 'vila-capela',
    kind: 'capitulo',
    title: 'A Capela',
    phase: 19,
    beforeBattle: 19,
    lines: [
      'O sino está no chão, rachado.',
      'Na porta, uma armadura monta guarda.',
      'Não há ninguém dentro dela. Ela não sabe disso.',
    ],
  },
  {
    id: 'vila-salao',
    kind: 'capitulo',
    title: 'O Salão',
    phase: 22,
    beforeBattle: 22,
    lines: [
      'No salão da vila, as cadeiras estão viradas para um trono vazio.',
      'Em cada encosto, um nome riscado.',
      'A coroa no seu bolso está quente.',
    ],
  },
  // Chefe e epílogo da vila (escolhas e textos aprovados em 15/12/2026; o epílogo em duas páginas, de até 4 linhas)
  {
    id: 'vila-coroa',
    kind: 'capitulo',
    title: 'O Dono da Coroa',
    phase: 24,
    beforeBattle: 24,
    lines: [
      'A armadura que anda pelo salão à noite para diante de você.',
      'Pela fenda do elmo, uma brasa procura alguma coisa.',
      'Ela estende a mão para o seu bolso.',
    ],
  },
  {
    id: 'vila-epilogo',
    kind: 'capitulo',
    title: 'Epílogo',
    phase: 24,
    afterBattle: 24,
    lines: [
      'A sombra se desfaz. O aro cai sobre a armadura, apagado.',
      'Por dentro da coroa, o nome gasto agora se lê inteiro: Aldo, senhor de Candeia.',
      'Você encaixa a coroa no lugar vazio. Serve.',
      'Nas paredes, os fungos se apagam, um por um.',
    ],
  },
  {
    id: 'vila-candeia',
    kind: 'capitulo',
    title: 'Candeia',
    phase: 24,
    afterBattle: 24,
    lines: ['Candeia pode dormir.', 'Nas portas do salão, marcas de garras.', 'De fora para dentro.'],
  },
];

export const DIARY: DiaryEntry[] = [
  {
    id: 'diario-2',
    kind: 'diario',
    title: 'Nível 2',
    phase: 2,
    level: 2,
    lines: ['O cajado pesa menos hoje.', 'Ou eu pesei mais.'],
  },
  {
    id: 'diario-3',
    kind: 'diario',
    title: 'Nível 3',
    phase: 5,
    level: 3,
    lines: [
      'Sonhei com a torre.',
      'O lugar do mestre na mesa continuava arrumado,',
      'como se ele fosse voltar para o jantar.',
    ],
  },
  {
    id: 'diario-4',
    kind: 'diario',
    title: 'Nível 4',
    phase: 8,
    level: 4,
    lines: ['Contei os dias desde que ele partiu.', 'Depois parei de contar.'],
  },
  {
    id: 'diario-5',
    kind: 'diario',
    title: 'Nível 5',
    phase: 11,
    level: 5,
    lines: [
      'Sinto algo parado dentro de mim, esperando.',
      'O mestre disse para não usar.',
      'Ainda.',
    ],
  },
  // ---- Região 2: só depois do Rei (quem sobe de nível ainda no Bosque lê ao descer o poço)
  {
    id: 'diario-6',
    kind: 'diario',
    title: 'Nível 6',
    phase: 14,
    level: 6,
    after: 'bosque-12',
    lines: ['Lá embaixo não tem dia nem noite.', 'Conto o tempo pelas lamparinas que se apagam.'],
  },
  {
    id: 'diario-7',
    kind: 'diario',
    title: 'Nível 7',
    phase: 17,
    level: 7,
    after: 'bosque-12',
    // A pista do mestre (aprovada em 15/12/2026): liga o mestre à vila sem responder nada.
    lines: ['Numa das casas, um caderno aberto na mesa.', 'A letra parece a do mestre.', 'Não pode ser.'],
  },
  {
    id: 'diario-8',
    kind: 'diario',
    title: 'Nível 8',
    phase: 20,
    level: 8,
    after: 'bosque-12',
    lines: ['Usei a magia sem pensar hoje.', 'O mestre disse para não usar o que eu não entendo.', 'Ainda não entendo.'],
  },
  {
    id: 'diario-9',
    kind: 'diario',
    title: 'Nível 9',
    phase: 23,
    level: 9,
    after: 'bosque-12',
    lines: ['Alguém anda pelo salão à noite.', 'Procura alguma coisa.', 'Acho que sei o quê.'],
  },
];

/**
 * A carta do mestre: a cutscene do começo do jogo (aprovada em 14/12/2026).
 * Aparece uma vez, na primeira abertura, e substitui a página de texto do Prólogo.
 */
export const LETTER = {
  id: 'carta',
  /** Legenda da cena na torre, antes da carta. */
  caption: 'A torre está em silêncio desde que o mestre partiu.',
  lines: [
    'Aprendiz,',
    'Precisei partir. Não me procure na torre.',
    'Atravesse o Bosque. Não use o que você ainda não entende.',
    'Deixo o cajado. Ele conhece o caminho.',
    '— Seu mestre',
  ],
} as const;

/** A cutscene da carta ainda não foi vista. */
export function needsLetterCutscene(seen: readonly string[]): boolean {
  return !seen.includes(LETTER.id);
}

/**
 * Cena curta em que o mago estreia a roupa achada (15/12/2026): a dos Trapos, que vem depois do
 * epílogo do Rei Slime, uma vez só (também para quem já tinha vencido o Rei). Dá para rever no Diário.
 */
export const OUTFIT_SCENE = { id: 'cena-trapos', outfit: 'trapos' } as const;

/** A cena da roupa ainda não foi vista e o mago já está com ela. */
export function needsOutfitScene(outfit: string, seen: readonly string[]): boolean {
  return outfit === OUTFIT_SCENE.outfit && !seen.includes(OUTFIT_SCENE.id);
}

const ALL: StoryEntry[] = [...CHAPTERS, ...DIARY];

export function isStoryId(id: unknown): id is string {
  return typeof id === 'string' && (id === LETTER.id || id === OUTFIT_SCENE.id || ALL.some((e) => e.id === id));
}

/**
 * Capítulos ainda não lidos que abrem antes desta batalha, na ordem. Inclui os
 * de trechos anteriores que ficaram para trás (quem já tinha passado da batalha
 * 1 quando a história entrou no jogo lê o prólogo antes da próxima luta).
 */
export function chaptersBeforeBattle(battleNumber: number, seen: readonly string[]): Chapter[] {
  return CHAPTERS.filter(
    (c) => c.beforeBattle !== undefined && c.beforeBattle <= battleNumber && !seen.includes(c.id),
  );
}

/** Capítulos ainda não lidos que fecham alguma batalha já vencida (ex.: epílogo). */
export function chaptersAfterVictories(completedNumbers: readonly number[], seen: readonly string[]): Chapter[] {
  return CHAPTERS.filter(
    (c) => c.afterBattle !== undefined && completedNumbers.includes(c.afterBattle) && !seen.includes(c.id),
  );
}

/** Páginas do diário liberadas pelo nível (e pela batalha, se pedir) e ainda não lidas. */
export function pendingDiary(level: number, seen: readonly string[], completed: readonly string[] = []): DiaryEntry[] {
  return DIARY.filter((d) => d.level <= level && (!d.after || completed.includes(d.after)) && !seen.includes(d.id));
}

/**
 * Tudo que já pode ser relido, na ordem da história: capítulos lidos e páginas
 * do diário liberadas, intercaladas pela ordem em que costumam aparecer.
 */
export function readableEntries(level: number, seen: readonly string[]): StoryEntry[] {
  const chapters = CHAPTERS.filter((c) => seen.includes(c.id));
  const diary = DIARY.filter((d) => d.level <= level && seen.includes(d.id));
  return [...chapters, ...diary].sort((a, b) => a.phase - b.phase || order(a) - order(b));
}

function order(e: StoryEntry): number {
  return ALL.indexOf(e);
}
