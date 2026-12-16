/**
 * Catálogo de inimigos — os números de balanceamento dos inimigos ficam TODOS aqui.
 * Valores provisórios (ver documento mestre, seção 8).
 */
import type { ChargeRule, CombatStats, ShiftRule } from '../combat/battle';

export interface EnemyDef {
  id: string;
  name: string;
  stats: CombatStats;
  /** Só chefes: a cada `every` turnos dele, gera um `minion` (id do catálogo) no lugar do ataque, até `maxAlive` vivos. */
  summon?: { every: number; maxAlive: number; minion: string };
  /** Curandeiros: a cada `every` turnos dele, se algum aliado estiver ferido, cura `fraction` da vida máxima do mais ferido. */
  heal?: { every: number; fraction: number };
  /** Golpe avisado desde o começo da luta. */
  charge?: ChargeRule;
  /** Só chefes: segunda fase (troca de atributos, os ajudantes desabam, pode ganhar o golpe avisado). */
  shift?: ShiftRule;
}

/**
 * Regra de cura do Fungo-Lanterna (Região 2, decidida em 15/12/2026): no 2º, 4º, 6º… turno dele,
 * cura 25% da vida máxima do aliado mais ferido (pode ser ele mesmo); se ninguém estiver ferido, ataca.
 * Usada pelo Fungo-Lanterna (`fungo`, abaixo).
 */
export const FUNGO_LANTERNA_HEAL = { every: 2, fraction: 0.25 } as const;

export const ENEMIES = {
  /** Batalha 1, versão introdutória (decidida em 04/12/2026). */
  slime: {
    id: 'slime',
    name: 'Slime',
    stats: { maxHp: 30, maxMana: 0, attack: 6, defense: 2, speed: 8 },
  },
  /** Rápido e frágil: age antes do mago nível 1 (decidido em 08/12/2026). */
  rato: {
    id: 'rato',
    name: 'Rato',
    stats: { maxHp: 22, maxMana: 0, attack: 8, defense: 1, speed: 12 },
  },
  /** Lento e resistente; ataca com esporos (decidido em 14/12/2026). */
  cogumelo: {
    id: 'cogumelo',
    name: 'Cogumelo',
    stats: { maxHp: 48, maxMana: 0, attack: 7, defense: 3, speed: 6 },
  },
  /** Frágil, mas bate forte com sementes (decidido em 14/12/2026). */
  planta: {
    id: 'planta',
    name: 'Planta',
    stats: { maxHp: 28, maxMana: 0, attack: 9, defense: 1, speed: 9 },
  },
  /** O mais duro do Bosque antes do Rei (decidido em 14/12/2026). */
  graveto: {
    id: 'graveto',
    name: 'Graveto',
    stats: { maxHp: 45, maxMana: 0, attack: 9, defense: 5, speed: 7 },
  },
  /*
   * Região 2 (vila enterrada). Números decididos pela simulação e aprovados em 15/12/2026
   * (docs/PROPOSTA_REGIAO_2.md, seção 6; a escada está testada em test/region2-battles.test.ts).
   * A resistência mágica existe para o Pulso Arcano não resolver tudo sozinho.
   */
  /** A régua da região: as raízes que invadiram as casas. */
  raiz: {
    id: 'raiz',
    name: 'Raiz Rastejante',
    stats: { maxHp: 80, maxMana: 0, attack: 16, defense: 10, speed: 9, resist: 30 },
  },
  /** Rápido e frágil: age antes do mago dos níveis 5 a 8; cai com dois Pulsos. */
  porao: {
    id: 'porao',
    name: 'Rato do Porão',
    stats: { maxHp: 45, maxMana: 0, attack: 16, defense: 4, speed: 15, resist: 10 },
  },
  /** Fixo, ataca de longe com esporos e cura o aliado mais ferido; dura o bastante para a cura pesar. */
  fungo: {
    id: 'fungo',
    name: 'Fungo-Lanterna',
    stats: { maxHp: 90, maxMana: 0, attack: 14, defense: 5, speed: 8, resist: 30 },
    heal: FUNGO_LANTERNA_HEAL,
  },
  /**
   * A armadura vazia do guarda. Defesa física altíssima (o cajado quase não passa) e nenhuma
   * resistência mágica (a magia passa inteira): ensina a usar magia.
   */
  sentinela: {
    id: 'sentinela',
    name: 'Sentinela Oca',
    stats: { maxHp: 215, maxMana: 0, attack: 22, defense: 50, speed: 7, resist: 0 },
  },
  /**
   * O guarda que o Dono da Coroa chama (desenho da Sentinela Oca): mais fraco que a Sentinela das
   * batalhas comuns: um Pulso Arcano no nível 9 derruba. Só aparece na luta do chefe (aprovado em 15/12/2026).
   */
  guarda: {
    id: 'guarda',
    name: 'Guarda Oco',
    stats: { maxHp: 60, maxMana: 0, attack: 12, defense: 50, speed: 7, resist: 0 },
  },
  /**
   * Chefe da vila (Região 2, batalha 12; regra escolhida em 15/12/2026). Fase 1, de armadura:
   * o cajado quase não passa e chama um guarda a cada 2 turnos. Com 30% da vida, a armadura cai e
   * sai a sombra: resiste à magia, os guardas desabam e, a cada 3 turnos, ergue o aro quebrado do elmo
   * (o aviso; a coroa de verdade está com o mago) e no turno seguinte dá um golpe de 8× o ataque. Números aprovados em 15/12/2026 (simulação em test/crown-rules.test.ts).
   */
  coroa: {
    id: 'coroa',
    name: 'Dono da Coroa',
    stats: { maxHp: 500, maxMana: 0, attack: 14, defense: 50, speed: 8, resist: 0 },
    summon: { every: 2, maxAlive: 2, minion: 'guarda' },
    shift: {
      hpFraction: 0.3,
      stats: { attack: 8, defense: 0, speed: 10, resist: 150 },
      charge: { every: 3, multiplier: 8, warning: 'ergue o aro quebrado' },
    },
  },
  /** Chefe do Bosque (batalha 12, decidido em 14/12/2026): lento, pesado e gera slimes. */
  rei: {
    id: 'rei',
    name: 'Rei Slime',
    stats: { maxHp: 220, maxMana: 0, attack: 16, defense: 4, speed: 6 },
    summon: { every: 3, maxAlive: 2, minion: 'slime' },
  },
} satisfies Record<string, EnemyDef>;

export type EnemyId = keyof typeof ENEMIES;
