/**
 * Parâmetros de balanceamento do MARCOS — TODOS os números do jogo ficam aqui.
 *
 * Todos os valores abaixo são PROVISÓRIOS (ver MARCOS_DOCUMENTO_MESTRE.md,
 * seções 5 e 6) e serão ajustados em testes de balanceamento.
 */

/** Os sete atributos do mago (seção 5 do documento mestre). */
export interface Attributes {
  vida: number;
  mana: number;
  ataqueFisico: number;
  poderMagico: number;
  defesaFisica: number;
  resistenciaMagica: number;
  velocidade: number;
}

export const ATTRIBUTE_LABELS: Record<keyof Attributes, string> = {
  vida: 'Vida',
  mana: 'Mana',
  ataqueFisico: 'Ataque físico',
  poderMagico: 'Poder mágico',
  defesaFisica: 'Defesa física',
  resistenciaMagica: 'Resistência mágica',
  velocidade: 'Velocidade',
};

/** Valores no nível 1. */
export const BASE_ATTRIBUTES: Attributes = {
  vida: 100,
  mana: 20,
  ataqueFisico: 10,
  poderMagico: 5,
  defesaFisica: 5,
  resistenciaMagica: 5,
  velocidade: 10,
};

/** Ganho automático a cada nível acima do 1. */
export const ATTRIBUTE_GAIN_PER_LEVEL: Attributes = {
  vida: 10,
  mana: 3,
  ataqueFisico: 2,
  poderMagico: 2,
  defesaFisica: 1,
  resistenciaMagica: 1,
  velocidade: 0.5,
};

/**
 * XP necessário para passar do nível n ao próximo:
 * XP_next(n) = base + linear * (n - 1) + quadratic * (n - 1)^2
 */
export const XP_CURVE = {
  base: 200,
  linear: 50,
  quadratic: 10,
};

/**
 * Regras numéricas do combate (seção 4 do documento mestre, decididas em 04/12/2026).
 * dano = ataque × damageScale ÷ (damageScale + defesa), arredondado, mínimo minDamage.
 */
export const COMBAT = {
  damageScale: 50,
  minDamage: 1,
  /** Multiplicador do dano recebido por quem está defendendo (0.5 = metade). */
  defendDamageMultiplier: 0.5,
  /** Fração da mana máxima recuperada no início de cada turno do mago (arredondada). */
  manaRegenPerOwnTurn: 0.05,
};

/**
 * Pomodoro (seção 9 do documento mestre, regras decididas em 11/12/2026).
 * Recompensas = tabela da seção 6 (provisórias).
 */
export const POMODORO = {
  options: [
    // Ouro subiu de 10/20 para 25/50 em 15/12/2026 (para a loja de magias).
    { id: 'p25', minutes: 25, xp: 100, gold: 25 },
    { id: 'p50', minutes: 50, xp: 200, gold: 50 },
  ],
  /** Minutos de foco por dia que ainda dão recompensa (8 h). */
  dailyRewardCapMinutes: 8 * 60,
};

/*
 * Batalhas NÃO pagam XP nem ouro (decidido em 15/12/2026): o poder vem só da
 * vida real (Pomodoro, objetivos, hábitos). Vencer dá o que é do jogo: avançar
 * no mapa, a história e, no chefe, a magia. (Substitui a "primeira vitória" de 14/12.)
 */

/**
 * Magias (era arcana) — decididas em 14/12/2026. Não são vendidas: a primeira
 * desperta na luta contra o Rei Slime (exige nível 5 e o Rei vencido para ficar).
 * - power: multiplicador do Poder mágico · manaCost: mana gasta a cada uso.
 * - Magia ignora a defesa física (os inimigos ainda não têm resistência mágica).
 */
export const SPELLS = {
  /** Aprendida no Despertar (Rei Slime); não é vendida. power = multiplicador do poder mágico, em todos. */
  'pulso-arcano': { power: 3, manaCost: 10 },
  // Loja de magias (decidida em 15/12/2026). Abre com o nível 5 e o Rei Slime vencido.
  /** Um inimigo: power × poder mágico. */
  'seta-arcana': { power: 2.2, manaCost: 6, price: 300, minLevel: 5 },
  /** O próximo golpe recebido causa só damageTaken do dano (dura até ser usada). */
  'barreira-arcana': { damageTaken: 0.25, manaCost: 8, price: 400, minLevel: 6 },
  /** Recupera heal da vida máxima. */
  'cura-arcana': { heal: 0.25, manaCost: 12, price: 500, minLevel: 7 },
} as const;

/**
 * Roupas que o mago acha (decidido em 15/12/2026): ao vencer a batalha, ele passa a usar a roupa e
 * ganha o bônus nos atributos, para sempre. Os Trapos vêm do Rei Slime: +1 de defesa física (o que
 * ele ganha de defesa em um nível), que não muda a escada aprovada da vila nem o chefe dela.
 */
export const OUTFIT_FINDS: readonly { outfit: 'trapos'; afterBattle: string; bonus: Partial<Attributes> }[] = [
  { outfit: 'trapos', afterBattle: 'bosque-12', bonus: { defesaFisica: 1 } },
];

/** Quando a loja de magias abre: nível mínimo e batalha que precisa estar vencida (o Rei Slime). */
export const SPELL_SHOP = { minLevel: 5, afterBattle: 'bosque-12' };

/**
 * Despertar arcano (luta contra o Rei Slime, decidido em 14/12/2026). Acontece uma
 * vez, no primeiro destes momentos: a vida do mago cai a playerHpFraction ou menos
 * (inclusive um golpe que o derrubaria), ou a do chefe cai a enemyHpFraction ou menos.
 * O mago recupera healFraction da vida máxima e aprende a magia da batalha.
 */
export const AWAKENING = {
  playerHpFraction: 0.3,
  enemyHpFraction: 0.35,
  healFraction: 0.3,
};

/**
 * Técnicas de cajado vendidas na loja (era física, níveis 1–5) — decididas em 14/12/2026.
 * Sem mana: só recarga, contada nos turnos do próprio mago.
 * - power: multiplicador do Ataque físico (dano) · heal: fração da vida máxima recuperada.
 * - cooldown: turnos do mago em que a técnica fica indisponível depois de usada.
 */
export const TECHNIQUES = {
  'golpe-forte': { power: 1.5, cooldown: 2, price: 60, minLevel: 1 },
  varredura: { power: 0.6, cooldown: 3, price: 150, minLevel: 2 },
  'postura-firme': { heal: 0.15, cooldown: 4, price: 250, minLevel: 3 },
} as const;

/**
 * Objetivos (Dia, Semana, Mês, Ano, Vida) — regras decididas em 14/12/2026.
 * Recompensa pela dificuldade (tabela da seção 6, mais o nível "épico").
 */
export const GOALS = {
  rewards: {
    simples: { xp: 10, gold: 30 },
    media: { xp: 20, gold: 75 },
    dificil: { xp: 40, gold: 150 },
    epico: { xp: 100, gold: 400 },
  },
  /** Contadores (ex.: 1.000 filmes) pagam ao passar estes percentuais. */
  counterMilestones: [10, 25, 50, 75, 100],
  /** Fração da recompensa paga em cada marco intermediário; o de 100% paga a recompensa cheia. */
  counterMilestoneShare: 0.25,
  /** Marcos intermediários só para metas a partir disto; abaixo, o contador paga só nos 100% (15/12/2026). */
  counterMilestonesMinTarget: 10,
  /** XP de objetivos por dia que ainda dá recompensa (vale para Dia, Semana e Mês). */
  dailyXpCap: 200,
  cappedHorizons: ['dia', 'semana', 'mes'] as readonly string[],
  /** XP por semana (segunda a domingo) somando Ano, Vida e Desejos — "conquistas grandes" (15/12/2026). */
  weeklyXpCap: 200,
  weeklyCappedHorizons: ['ano', 'vida'] as readonly string[],
  maxTitleLength: 80,
  /** Itens com nome dos contadores (ex.: nome do filme e comentário). */
  maxEntryNameLength: 100,
  maxEntryCommentLength: 280,
  maxCounterTarget: 1_000_000,
};

/**
 * Lista de desejos (coisas que você quer conquistar/comprar) — decidida em 14/12/2026.
 * Recompensa pelo tamanho da conquista, paga ao marcar "Consegui!". Fora do teto diário,
 * mas dentro do teto semanal de conquistas grandes (GOALS.weeklyXpCap), junto com Ano e Vida.
 * Sonho baixou de 250/1.000 para 200/800 em 15/12/2026, para caber no teto.
 */
export const WISHES = {
  rewards: {
    pequena: { xp: 20, gold: 50 },
    media: { xp: 50, gold: 150 },
    grande: { xp: 100, gold: 400 },
    sonho: { xp: 200, gold: 800 },
  },
  maxTitleLength: 80,
  maxCategoryLength: 30,
  /** Maior valor aceito em preço/guardado: R$ 100 milhões (em centavos). */
  maxMoneyCents: 10_000_000_000,
};

/**
 * Hábitos (decididos em 17/12/2026): pagam cheio nas primeiras vezes e caem aos poucos
 * conforme o hábito se firma. Conta as vezes feitas, não a sequência: falhar um dia não zera nada.
 * - Vezes 1 a fullUntil: recompensa cheia.
 * - Depois, cai em linha reta até floorShare na vez floorAt (66 = média de dias para um
 *   hábito se firmar, segundo estudos) e fica nesse piso para sempre.
 * - Teto próprio por dia (separado do teto dos objetivos). Provisório: 100 XP = 5 hábitos novos.
 */
export const HABITS = {
  reward: { xp: 20, gold: 50 },
  fullUntil: 21,
  floorAt: 66,
  floorShare: 0.3,
  dailyXpCap: 100,
  maxTitleLength: 60,
};

/**
 * Teto técnico para os cálculos (o nível máximo de design ainda não foi definido).
 * Serve só para evitar laços infinitos com valores absurdos.
 */
export const LEVEL_CAP = 999;
