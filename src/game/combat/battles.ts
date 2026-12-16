/**
 * Batalhas da campanha, em ordem (documento mestre, seção 8).
 * Batalhas decididas em 04/12 (1), 08/12 (2–3), 14/12 (12) e 15/12/2026 (4–11, a "escada").
 * A 12 é o Rei Slime: pede nível 5 e ensina a primeira magia (Despertar arcano).
 */
import { AWAKENING } from '../../core/balance';
import { ENEMIES, type EnemyDef, type EnemyId } from '../enemies/catalog';
import type { SpellId } from '../skills/spells';
import type { BattleOptions, CombatantSetup } from './battle';

export const REGION_NAME = 'Bosque dos Iniciantes';
/** Fases planejadas da região (a última é o chefe). */
export const REGION_TOTAL = 12;

export interface BattleDef {
  id: string;
  number: number;
  title: string;
  enemies: EnemyId[];
  /** Nível mínimo do mago para lutar (só chefes de região). */
  minLevel?: number;
  /** Nível para o qual a batalha foi pensada (degrau da escada; não trava a batalha). */
  level?: number;
  /** Magia que desperta nesta luta e fica com o mago depois da vitória. */
  teaches?: SpellId;
  /** Chefes: o que o cartão do início diz enquanto o mago não tem o nível (ex.: "O Rei não se mexe."). */
  waiting?: string;
}

export const BATTLES: BattleDef[] = [
  { id: 'bosque-01', number: 1, title: 'Slime solitário', enemies: ['slime'] },
  { id: 'bosque-02', number: 2, title: 'Rato solitário', enemies: ['rato'] },
  { id: 'bosque-03', number: 3, title: 'Dois slimes', enemies: ['slime', 'slime'] },
  // Escada (15/12/2026): 1–3 no nível 1; a cada 3 batalhas, pede 1 nível a mais.
  // Parede 1 (nível 2)
  { id: 'bosque-04', number: 4, title: 'Ninho de ratos', enemies: ['rato', 'rato', 'slime'] },
  { id: 'bosque-05', number: 5, title: 'Matilha', enemies: ['rato', 'rato', 'rato'] },
  { id: 'bosque-06', number: 6, title: 'Cogumelo e ratos', enemies: ['cogumelo', 'rato', 'rato'] },
  // Parede 2 (nível 3)
  { id: 'bosque-07', number: 7, title: 'Jardim faminto', enemies: ['planta', 'planta', 'planta'] },
  { id: 'bosque-08', number: 8, title: 'Canteiro', enemies: ['cogumelo', 'planta', 'planta'] },
  { id: 'bosque-09', number: 9, title: 'Esporos', enemies: ['cogumelo', 'cogumelo', 'planta'] },
  // Parede 3 (nível 4)
  { id: 'bosque-10', number: 10, title: 'Gravetos vivos', enemies: ['graveto', 'graveto', 'slime'] },
  { id: 'bosque-11', number: 11, title: 'Guardiões do Bosque', enemies: ['graveto', 'graveto', 'planta'] },
  // Chefe (nível 5)
  { id: 'bosque-12', number: 12, title: 'O Rei Slime', enemies: ['rei'], minLevel: 5, teaches: 'pulso-arcano', waiting: 'O Rei não se mexe.' },
];

/**
 * Região 2, a vila enterrada (escada aprovada em 15/12/2026; docs/PROPOSTA_REGIAO_2.md, seção 6).
 * Cada trecho apresenta um inimigo novo: 1–3 vencem no nível 5 (logo depois do Rei); 4–6 pedem o 6
 * (entra o Fungo); 7–9 pedem o 7 (entra a Sentinela); 10–11 pedem o 8. O chefe (12), o Dono da Coroa,
 * pede nível 9 (etapa 8, 15/12/2026; regra e números na seção 9 da proposta).
 * Na campanha desde a etapa 7 (15/12/2026): vem logo depois do Rei Slime.
 */
/** Nome da região no jogo (decidido em 15/12/2026). */
export const REGION2_NAME = 'A Vila Sob o Bosque';
/** Fases da região (a 12 é o chefe). */
export const REGION2_TOTAL = 12;
export const REGION2_BATTLES: BattleDef[] = [
  // O Poço (nível 5)
  { id: 'vila-01', number: 1, title: 'Raiz no poço', level: 5, enemies: ['raiz'] },
  { id: 'vila-02', number: 2, title: 'Ratos do porão', level: 5, enemies: ['porao', 'porao'] },
  { id: 'vila-03', number: 3, title: 'O fundo do poço', level: 5, enemies: ['raiz', 'porao'] },
  // As Ruas de Baixo (nível 6): entra o Fungo-Lanterna
  { id: 'vila-04', number: 4, title: 'Luz azul', level: 6, enemies: ['fungo', 'raiz', 'raiz'] },
  { id: 'vila-05', number: 5, title: 'Rua das lamparinas', level: 6, enemies: ['fungo', 'raiz', 'porao'] },
  { id: 'vila-06', number: 6, title: 'Jardim de esporos', level: 6, enemies: ['fungo', 'fungo', 'porao'] },
  // A Capela (nível 7): entra a Sentinela Oca
  { id: 'vila-07', number: 7, title: 'O guarda da porta', level: 7, enemies: ['sentinela', 'raiz'] },
  { id: 'vila-08', number: 8, title: 'Sino calado', level: 7, enemies: ['sentinela', 'porao', 'porao'] },
  { id: 'vila-09', number: 9, title: 'Nave tomada', level: 7, enemies: ['sentinela', 'raiz', 'raiz'] },
  // O Salão (nível 8)
  { id: 'vila-10', number: 10, title: 'Guarda do salão', level: 8, enemies: ['sentinela', 'sentinela', 'porao'] },
  { id: 'vila-11', number: 11, title: 'Vigília', level: 8, enemies: ['sentinela', 'sentinela', 'fungo'] },
  // Chefe (nível 9)
  { id: 'vila-12', number: 12, title: 'O Dono da Coroa', enemies: ['coroa'], minLevel: 9, waiting: 'Alguém espera no salão.' },
];

/** A campanha inteira, em ordem: o Bosque e depois a vila. */
export const CAMPAIGN: BattleDef[] = [...BATTLES, ...REGION2_BATTLES];

/** Uma batalha de qualquer região, pelo id. */
export function findBattle(id: string): BattleDef | undefined {
  return CAMPAIGN.find((b) => b.id === id);
}

const inRegion2 = (battle: Pick<BattleDef, 'id'>) => REGION2_BATTLES.some((b) => b.id === battle.id);

/** As batalhas da mesma região desta, o nome e quantas fases ela terá. */
export function regionOf(battle: Pick<BattleDef, 'id'>): { name: string; battles: BattleDef[]; total: number } {
  return inRegion2(battle)
    ? { name: REGION2_NAME, battles: REGION2_BATTLES, total: REGION2_TOTAL }
    : { name: REGION_NAME, battles: BATTLES, total: REGION_TOTAL };
}

/**
 * Número da batalha na campanha inteira: o Bosque vai de 1 a 12 e a vila continua de 13 em diante
 * (a batalha 1 da vila é a 13). A história e os cenários usam este número.
 */
export function campaignNumber(battle: Pick<BattleDef, 'id' | 'number'>): number {
  return inRegion2(battle) ? REGION_TOTAL + battle.number : battle.number;
}

/** Nome da região de um número da campanha (para as páginas da história). */
export function regionNameAt(campaignNo: number): string {
  return campaignNo > REGION_TOTAL ? REGION2_NAME : REGION_NAME;
}

/** Cenário do início: o da próxima batalha; sem próxima, o da última vencida. */
export function scenePhase(completed: readonly string[]): number {
  const next = nextBattle(completed);
  if (next) return campaignNumber(next);
  const done = CAMPAIGN.filter((b) => completed.includes(b.id));
  return done.length ? campaignNumber(done[done.length - 1]) : 1;
}

/** O mago tem nível para esta batalha? */
export function isUnlocked(battle: Pick<BattleDef, 'minLevel'>, level: number): boolean {
  return level >= (battle.minLevel ?? 1);
}

/** Magias que o mago já sabe: as das batalhas vencidas que ensinam. */
export function knownSpells(completed: readonly string[]): SpellId[] {
  return CAMPAIGN.filter((b) => b.teaches && completed.includes(b.id)).map((b) => b.teaches!);
}

/** Regras especiais da batalha (o Despertar, se ela ensina uma magia). */
export function battleOptions(battle: BattleDef): BattleOptions {
  return battle.teaches ? { awakening: { ...AWAKENING, spell: battle.teaches } } : {};
}

/** Resumo dos inimigos para mostrar ao jogador, ex.: "Rato, 2× Slime". */
export function describeEnemies(battle: BattleDef): string {
  const counts = new Map<EnemyId, number>();
  for (const id of battle.enemies) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts]
    .map(([id, n]) => (n > 1 ? `${n}× ${ENEMIES[id].name}` : ENEMIES[id].name))
    .join(', ');
}

/** Próxima batalha ainda não vencida, na campanha inteira (o mapa só avança). */
export function nextBattle(completed: readonly string[]): BattleDef | undefined {
  return CAMPAIGN.find((b) => !completed.includes(b.id));
}

/** Monta os inimigos da batalha, com ids e nomes únicos quando houver repetidos (Slime A, Slime B…). */
export function buildEnemySetups(battle: BattleDef): CombatantSetup[] {
  const totals = new Map<EnemyId, number>();
  for (const id of battle.enemies) totals.set(id, (totals.get(id) ?? 0) + 1);

  const seen = new Map<EnemyId, number>();
  return battle.enemies.map((enemyId) => {
    const def = ENEMIES[enemyId];
    const n = (seen.get(enemyId) ?? 0) + 1;
    seen.set(enemyId, n);
    const repeated = (totals.get(enemyId) ?? 0) > 1;
    const setup: CombatantSetup = {
      id: `${enemyId}-${n}`,
      name: repeated ? `${def.name} ${String.fromCharCode(64 + n)}` : def.name,
      stats: { ...def.stats },
    };
    const rule = (def as { summon?: { every: number; maxAlive: number; minion: string } }).summon;
    if (rule) {
      const m = ENEMIES[rule.minion as EnemyId];
      setup.summon = { every: rule.every, maxAlive: rule.maxAlive, minion: { id: m.id, name: m.name, stats: { ...m.stats } } };
    }
    const heal = (def as { heal?: { every: number; fraction: number } }).heal;
    if (heal) setup.heal = { ...heal };
    const extra = def as EnemyDef;
    if (extra.charge) setup.charge = { ...extra.charge };
    if (extra.shift) setup.shift = { ...extra.shift, stats: { ...extra.shift.stats }, charge: extra.shift.charge && { ...extra.shift.charge } };
    return setup;
  });
}
