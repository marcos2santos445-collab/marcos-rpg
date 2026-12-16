/**
 * Motor do combate por turnos — só regras, sem tela. Cada função devolve um estado NOVO
 * (o anterior não é alterado), o que facilita testar e animar.
 *
 * Regras (seção 4 do documento mestre):
 * - Cada combatente age 1 vez por rodada; a velocidade só define a ordem.
 *   Empate de velocidade: o mago age primeiro.
 * - Atacar e Defender estão sempre disponíveis.
 * - Defender reduz o dano recebido até o próximo turno de quem defendeu.
 * - O mago recupera mana no início de cada turno próprio.
 * - Técnicas (loja) têm recarga contada nos turnos do próprio mago.
 * - Magias gastam mana e usam o Poder mágico (ignoram a defesa física).
 * - Chefes podem gerar ajudantes no lugar do ataque; se o chefe cai, eles fogem.
 * - Curandeiros (Fungo-Lanterna, Região 2): a cada `every` turnos próprios, se algum aliado
 *   estiver ferido, curam o mais ferido (em porcentagem) no lugar do ataque.
 * - Despertar arcano (só no Rei Slime): uma vez por luta, ver AWAKENING em balance.ts.
 * - Troca de fase (Dono da Coroa, Região 2): quando a vida chega a `hpFraction`, o chefe muda de
 *   atributos, para de gerar ajudantes e os que estão vivos desabam. O golpe que passaria desse
 *   ponto para nele: a segunda fase sempre acontece.
 * - Golpe avisado: a cada `every` turnos próprios, o inimigo passa o turno se preparando (o jogo
 *   avisa) e, no turno seguinte, ataca com `multiplier` × o ataque. Defender e a Barreira seguram.
 */
import { COMBAT } from '../../core/balance';
import { getSpell, isSpellId, type SpellId } from '../skills/spells';
import { getTechnique, type TechniqueId } from '../skills/techniques';
import { computeDamage } from './damage';

export type Side = 'player' | 'enemy';
export type Outcome = 'ongoing' | 'victory' | 'defeat';

export interface CombatStats {
  maxHp: number;
  maxMana: number;
  attack: number;
  defense: number;
  speed: number;
  /** Poder mágico (só o mago, por enquanto). */
  magic?: number;
  /** Resistência mágica (0 se não tiver). */
  resist?: number;
}

/** Técnica de cajado ou magia. */
export type SkillId = TechniqueId | SpellId;

/** Chefe que, a cada `every` turnos próprios, gera um ajudante no lugar do ataque (até `maxAlive` vivos). */
export interface SummonRule {
  every: number;
  maxAlive: number;
  minion: CombatantSetup;
}

/** Curandeiro: a cada `every` turnos próprios, cura `fraction` da vida máxima do aliado mais ferido (pode ser ele mesmo). */
export interface HealRule {
  every: number;
  fraction: number;
}

/** Golpe avisado: a cada `every` turnos próprios, prepara; no seguinte, bate com `multiplier` × o ataque. */
export interface ChargeRule {
  every: number;
  multiplier: number;
  /** O que o relato diz no aviso, depois do nome (ex.: "ergue o aro quebrado"). */
  warning?: string;
}

/** Troca de fase: com a vida em `hpFraction` ou menos, troca os atributos e passa a usar `charge`. */
export interface ShiftRule {
  hpFraction: number;
  /** Nome na segunda fase (se mudar). */
  name?: string;
  stats: Partial<Pick<CombatStats, 'attack' | 'defense' | 'speed' | 'resist'>>;
  charge?: ChargeRule;
}

/** Despertar arcano: quando acontece, quanto cura e que magia ensina. */
export interface AwakeningRule {
  playerHpFraction: number;
  enemyHpFraction: number;
  healFraction: number;
  spell: SpellId;
}

export interface CombatantSetup {
  id: string;
  name: string;
  stats: CombatStats;
  /** Técnicas e magias que o combatente pode usar (só o mago, por enquanto). */
  skills?: SkillId[];
  /** Só chefes: gera ajudantes. */
  summon?: SummonRule;
  /** Curandeiros: curam o aliado mais ferido no lugar do ataque. */
  heal?: HealRule;
  /** Golpe avisado desde o começo da luta. */
  charge?: ChargeRule;
  /** Só chefes: segunda fase. */
  shift?: ShiftRule;
}

export interface Combatant extends CombatStats {
  id: string;
  name: string;
  side: Side;
  hp: number;
  mana: number;
  defending: boolean;
  skills: SkillId[];
  /** Quantos turnos próprios já começaram (para contar recargas). */
  turnsTaken: number;
  /** Técnica → turno próprio a partir do qual pode ser usada de novo. */
  readyAt: Partial<Record<SkillId, number>>;
  summon?: SummonRule;
  heal?: HealRule;
  /** Quantos ajudantes este chefe já gerou. */
  summoned: number;
  /** Para ajudantes: o id de quem o gerou. */
  leaderId?: string;
  /** Ajudante que fugiu quando o chefe caiu (fica com vida 0, mas não "morreu"). */
  fled?: boolean;
  /** Barreira Arcana ativa: fração do dano que passa no próximo golpe (null = sem barreira). */
  barrier: number | null;
  charge?: ChargeRule;
  /** Turnos próprios contados para o golpe avisado (desde que a regra vale). */
  chargeTurns: number;
  /** Preparando o golpe avisado: o próximo turno dele é o golpe forte. */
  charging: boolean;
  shift?: ShiftRule;
  /** Já passou para a segunda fase. */
  shifted: boolean;
}

export interface BattleState {
  round: number;
  combatants: Combatant[];
  /** Ids na ordem de ação da rodada atual. */
  order: string[];
  turnIndex: number;
  log: string[];
  outcome: Outcome;
  /** Dano causado pela última ação, por alvo (para as animações). */
  lastHits: Record<string, number>;
  /** Vida recuperada na última ação, por combatente. */
  lastHeals: Record<string, number>;
  /** Ajudante gerado na última ação (para a animação). */
  lastSummoned: string | null;
  /** Ajudantes que fugiram na última ação. */
  lastFled: string[];
  /** Chefe que trocou de fase na última ação. */
  lastShift: string | null;
  /** Ajudantes que desabaram com a troca de fase. */
  lastCollapsed: string[];
  /** Regra do Despertar desta luta (null se não houver). */
  awakening: AwakeningRule | null;
  awakened: boolean;
  /** Só na ação que despertou: quanto de vida o mago recuperou. */
  lastAwakening: { healed: number; spell: SpellId } | null;
}

export interface BattleOptions {
  awakening?: AwakeningRule;
}

export type PlayerAction =
  | { type: 'attack'; targetId: string }
  | { type: 'defend' }
  | { type: 'skill'; skillId: SkillId; targetId?: string };

export function createBattle(player: CombatantSetup, enemies: CombatantSetup[], options: BattleOptions = {}): BattleState {
  const combatants = [toCombatant(player, 'player'), ...enemies.map((e) => toCombatant(e, 'enemy'))];
  const state: BattleState = {
    round: 1,
    combatants,
    order: computeOrder(combatants),
    turnIndex: 0,
    log: ['A batalha começou!'],
    outcome: 'ongoing',
    lastHits: {},
    lastHeals: {},
    lastSummoned: null,
    lastFled: [],
    lastShift: null,
    lastCollapsed: [],
    awakening: options.awakening ?? null,
    awakened: false,
    lastAwakening: null,
  };
  beginTurn(state);
  return state;
}

export function currentActor(state: BattleState): Combatant {
  return byId(state, state.order[state.turnIndex]);
}

export function isPlayerTurn(state: BattleState): boolean {
  return state.outcome === 'ongoing' && currentActor(state).side === 'player';
}

export function aliveEnemies(state: BattleState): Combatant[] {
  return state.combatants.filter((c) => c.side === 'enemy' && c.hp > 0);
}

/** Turnos próprios que ainda faltam para poder usar a técnica (0 = pronta). */
export function cooldownLeft(c: Combatant, skillId: SkillId): number {
  return Math.max(0, (c.readyAt[skillId] ?? 0) - c.turnsTaken);
}

export type EnemyMove = 'attack' | 'summon' | 'heal' | 'charge' | 'heavy';

/** O que o inimigo da vez vai fazer (a tela escolhe a animação antes). */
export function nextEnemyMove(state: BattleState): EnemyMove {
  const actor = currentActor(state);
  if (actor.side !== 'enemy') return 'attack';
  if (actor.heal && actor.turnsTaken % actor.heal.every === 0 && healTarget(state) !== null) return 'heal';
  if (actor.charging) return 'heavy';
  if (actor.charge && (actor.chargeTurns + 1) % actor.charge.every === 0) return 'charge';
  const rule = actor.summon;
  if (!rule) return 'attack';
  const alive = state.combatants.filter((c) => c.leaderId === actor.id && c.hp > 0).length;
  return actor.turnsTaken % rule.every === 0 && alive < rule.maxAlive ? 'summon' : 'attack';
}

/** Executa a ação escolhida pelo jogador no turno do mago. */
export function playerAction(previous: BattleState, action: PlayerAction): BattleState {
  const state = structuredClone(previous);
  const actor = currentActor(state);
  if (state.outcome !== 'ongoing' || actor.side !== 'player') {
    throw new Error('Não é o turno do mago.');
  }

  clearEvents(state);
  if (action.type === 'defend') {
    defend(state, actor);
  } else if (action.type === 'skill' && isSpellId(action.skillId)) {
    castSpell(state, actor, action.skillId, action.targetId);
  } else if (action.type === 'skill') {
    useSkill(state, actor, action.skillId as TechniqueId, action.targetId);
  } else {
    attack(state, actor, enemyTarget(state, action.targetId));
  }

  afterAction(state);
  endTurn(state);
  return state;
}

/**
 * Quem o curandeiro cura: o aliado vivo e ferido que perdeu a maior parte da vida (em porcentagem).
 * Empate: o primeiro da fila. Ninguém ferido: null.
 */
export function healTarget(state: BattleState): Combatant | null {
  let best: Combatant | null = null;
  for (const c of aliveEnemies(state)) {
    if (c.hp >= c.maxHp) continue;
    if (!best || c.hp / c.maxHp < best.hp / best.maxHp) best = c;
  }
  return best;
}

/** Executa o turno do inimigo atual: ataque básico, gerar um ajudante (chefes) ou curar (curandeiros). */
export function enemyStep(previous: BattleState): BattleState {
  const state = structuredClone(previous);
  const actor = currentActor(state);
  if (state.outcome !== 'ongoing' || actor.side !== 'enemy') {
    throw new Error('Não é o turno de um inimigo.');
  }
  const player = state.combatants.find((c) => c.side === 'player')!;
  clearEvents(state);
  const move = nextEnemyMove(state);
  if (actor.charge) actor.chargeTurns += 1;
  if (move === 'summon') summon(state, actor);
  else if (move === 'heal') healAlly(state, actor);
  else if (move === 'charge') {
    actor.charging = true;
    state.log.push(`${actor.name} ${actor.charge!.warning ?? 'se prepara'}. O próximo golpe vai ser forte.`);
  } else if (move === 'heavy') {
    actor.charging = false;
    attack(state, actor, player, actor.attack * actor.charge!.multiplier, 'dá o golpe forte em');
  } else attack(state, actor, player);
  afterAction(state);
  endTurn(state);
  return state;
}

// ---------------------------------------------------------------- internas

function toCombatant(setup: CombatantSetup, side: Side): Combatant {
  return {
    ...setup.stats,
    id: setup.id,
    name: setup.name,
    side,
    hp: setup.stats.maxHp,
    mana: setup.stats.maxMana,
    defending: false,
    skills: [...new Set(setup.skills ?? [])],
    turnsTaken: 0,
    readyAt: {},
    summon: setup.summon,
    heal: setup.heal,
    summoned: 0,
    barrier: null,
    charge: setup.charge,
    chargeTurns: 0,
    charging: false,
    shift: setup.shift,
    shifted: false,
  };
}

function clearEvents(state: BattleState): void {
  state.lastHits = {};
  state.lastHeals = {};
  state.lastSummoned = null;
  state.lastFled = [];
  state.lastShift = null;
  state.lastCollapsed = [];
  state.lastAwakening = null;
}

/** Depois de cada ação: troca de fase; ajudantes fogem se o chefe caiu; confere o Despertar. */
function afterAction(state: BattleState): void {
  for (const boss of state.combatants.filter((c) => c.shift && !c.shifted && c.hp > 0 && c.hp <= shiftFloor(c))) {
    shiftPhase(state, boss);
  }
  for (const leader of state.combatants.filter((c) => c.summon && c.hp <= 0)) {
    const minions = state.combatants.filter((c) => c.leaderId === leader.id && c.hp > 0);
    for (const m of minions) {
      m.hp = 0;
      m.fled = true;
      state.lastFled.push(m.id);
    }
    if (minions.length) state.log.push(`Sem o ${leader.name}, ${minions.length > 1 ? 'os ajudantes fogem' : `${minions[0].name} foge`}.`);
  }
  checkAwakening(state);
}

function checkAwakening(state: BattleState): void {
  const rule = state.awakening;
  if (!rule || state.awakened) return;
  const player = state.combatants.find((c) => c.side === 'player')!;
  // Só os inimigos do começo contam (não os ajudantes gerados).
  const bossLow = state.combatants.some(
    (c) => c.side === 'enemy' && !c.leaderId && c.hp > 0 && c.hp <= c.maxHp * rule.enemyHpFraction,
  );
  const playerLow = player.hp <= player.maxHp * rule.playerHpFraction;
  if (!bossLow && !playerLow) return;
  if (aliveEnemies(state).length === 0) return;

  state.awakened = true;
  const healed = Math.min(player.maxHp - player.hp, Math.round(player.maxHp * rule.healFraction));
  player.hp += healed;
  if (!player.skills.includes(rule.spell)) player.skills.push(rule.spell);
  state.lastAwakening = { healed, spell: rule.spell };
  state.log.push('Algo parado dentro de você desperta.');
  state.log.push(`${player.name} recupera ${healed} de vida e aprende ${getSpell(rule.spell).name}!`);
}

/** Vida em que a segunda fase começa (a armadura segura até aqui). */
function shiftFloor(c: Combatant): number {
  return Math.ceil(c.maxHp * c.shift!.hpFraction);
}

function shiftPhase(state: BattleState, boss: Combatant): void {
  const rule = boss.shift!;
  const oldName = boss.name;
  boss.shifted = true;
  Object.assign(boss, rule.stats);
  if (rule.name) boss.name = rule.name;
  boss.summon = undefined;
  if (rule.charge) {
    boss.charge = rule.charge;
    boss.chargeTurns = 0;
    boss.charging = false;
  }
  state.lastShift = boss.id;
  state.log.push(`A armadura do ${oldName} cai. De dentro, sai uma sombra.`);
  const minions = state.combatants.filter((c) => c.leaderId === boss.id && c.hp > 0);
  for (const m of minions) {
    m.hp = 0;
    state.lastCollapsed.push(m.id);
  }
  if (minions.length) state.log.push(minions.length > 1 ? 'Sem o senhor, as armaduras dos guardas desabam.' : `Sem o senhor, ${minions[0].name} desaba.`);
}

function summon(state: BattleState, actor: Combatant): void {
  const rule = actor.summon!;
  actor.summoned += 1;
  const n = actor.summoned;
  const minion = toCombatant(
    {
      ...rule.minion,
      id: `${rule.minion.id}-${actor.id}-${n}`,
      name: `${rule.minion.name} ${String.fromCharCode(64 + n)}`,
      stats: { ...rule.minion.stats },
    },
    'enemy',
  );
  minion.leaderId = actor.id;
  state.combatants.push(minion);
  state.lastSummoned = minion.id;
  state.log.push(`${actor.name} gera um ${rule.minion.name}!`);
}

function healAlly(state: BattleState, actor: Combatant): void {
  const target = healTarget(state)!;
  const healed = Math.min(target.maxHp - target.hp, Math.max(1, Math.round(target.maxHp * actor.heal!.fraction)));
  target.hp += healed;
  state.lastHeals[target.id] = healed;
  state.log.push(target === actor ? `${actor.name} se cura (+${healed}).` : `${actor.name} cura ${target.name} (+${healed}).`);
}

function castSpell(state: BattleState, actor: Combatant, spellId: SpellId, targetId?: string): void {
  if (!actor.skills.includes(spellId)) throw new Error('O mago não conhece esta magia.');
  const s = getSpell(spellId);
  if (actor.mana < s.manaCost) throw new Error('Mana insuficiente.');
  if (s.kind === 'barrier' && actor.barrier !== null) throw new Error('A barreira já está ativa.');
  // Seta: confere o alvo antes de gastar a mana.
  const bolt = s.kind === 'bolt' ? enemyTarget(state, targetId) : null;
  actor.mana -= s.manaCost;
  const power = (actor.magic ?? 0) * s.power;

  if (s.kind === 'area') {
    const targets = aliveEnemies(state);
    const parts = targets.map((target) => `${target.name} ${hit(state, target, power, target.resist ?? 0)}`);
    state.log.push(`${actor.name} usa ${s.name}: ${parts.join(', ')} de dano.`);
    for (const target of targets) if (target.hp === 0) state.log.push(`${target.name} foi derrotado!`);
  } else if (bolt) {
    const damage = hit(state, bolt, power, bolt.resist ?? 0);
    state.log.push(`${actor.name} usa ${s.name} em ${bolt.name}: ${damage} de dano.`);
    if (bolt.hp === 0) state.log.push(`${bolt.name} foi derrotado!`);
  } else if (s.kind === 'barrier') {
    actor.barrier = s.damageTaken;
    state.log.push(`${actor.name} ergue a ${s.name}.`);
  } else {
    const healed = Math.min(actor.maxHp - actor.hp, Math.round(actor.maxHp * s.heal));
    actor.hp += healed;
    if (healed > 0) state.lastHeals[actor.id] = healed;
    state.log.push(`${actor.name} usa ${s.name}: recupera ${healed} de vida.`);
  }
}

function byId(state: BattleState, id: string | undefined): Combatant {
  const found = state.combatants.find((c) => c.id === id);
  if (!found) throw new Error(`Combatente não encontrado: ${id}`);
  return found;
}

function computeOrder(combatants: Combatant[]): string[] {
  return combatants
    .filter((c) => c.hp > 0)
    .map((c, index) => ({ c, index }))
    .sort((a, b) => {
      if (b.c.speed !== a.c.speed) return b.c.speed - a.c.speed;
      if (a.c.side !== b.c.side) return a.c.side === 'player' ? -1 : 1;
      return a.index - b.index;
    })
    .map(({ c }) => c.id);
}

function enemyTarget(state: BattleState, targetId: string | undefined): Combatant {
  const target = state.combatants.find((c) => c.id === targetId);
  if (!target || target.side !== 'enemy' || target.hp <= 0) throw new Error('Alvo inválido.');
  return target;
}

/** Aplica o dano, registra para a animação e devolve quanto foi. */
function hit(state: BattleState, target: Combatant, attackValue: number, defense = target.defense): number {
  let damage = computeDamage(attackValue, defense, target.defending);
  if (target.barrier !== null) {
    // A Barreira Arcana segura o golpe e some.
    damage = Math.max(COMBAT.minDamage, Math.round(damage * target.barrier));
    target.barrier = null;
  }
  // Na primeira fase, a armadura segura o golpe que passaria da metade: a sombra sempre aparece.
  const floor = target.shift && !target.shifted ? shiftFloor(target) : 0;
  if (floor > 0 && target.hp > floor) damage = Math.min(damage, target.hp - floor);
  target.hp = Math.max(0, target.hp - damage);
  state.lastHits[target.id] = (state.lastHits[target.id] ?? 0) + damage;
  return damage;
}

function attack(state: BattleState, actor: Combatant, target: Combatant, value = actor.attack, verb = 'ataca'): void {
  const shielded = target.barrier !== null;
  const damage = hit(state, target, value);
  const note = shielded ? ' (a barreira segurou)' : target.defending ? ' (defendendo)' : '';
  state.log.push(`${actor.name} ${verb} ${target.name}: ${damage} de dano${note}.`);
  if (target.hp === 0) state.log.push(`${target.name} foi derrotado!`);
}

function useSkill(state: BattleState, actor: Combatant, skillId: TechniqueId, targetId?: string): void {
  if (!actor.skills.includes(skillId)) throw new Error('O mago não conhece esta técnica.');
  if (cooldownLeft(actor, skillId) > 0) throw new Error('Técnica em recarga.');
  const t = getTechnique(skillId);

  if (t.kind === 'strike') {
    const target = enemyTarget(state, targetId);
    const damage = hit(state, target, actor.attack * t.power);
    state.log.push(`${actor.name} usa ${t.name} em ${target.name}: ${damage} de dano.`);
    if (target.hp === 0) state.log.push(`${target.name} foi derrotado!`);
  } else if (t.kind === 'sweep') {
    const targets = aliveEnemies(state);
    const parts = targets.map((target) => `${target.name} ${hit(state, target, actor.attack * t.power)}`);
    state.log.push(`${actor.name} usa ${t.name}: ${parts.join(', ')} de dano.`);
    for (const target of targets) if (target.hp === 0) state.log.push(`${target.name} foi derrotado!`);
  } else {
    actor.defending = true;
    const healed = Math.min(actor.maxHp - actor.hp, Math.round(actor.maxHp * t.heal));
    actor.hp += healed;
    if (healed > 0) state.lastHeals[actor.id] = healed;
    state.log.push(`${actor.name} usa ${t.name}: defende e recupera ${healed} de vida.`);
  }

  actor.readyAt[skillId] = actor.turnsTaken + t.cooldown + 1;
}

function defend(state: BattleState, actor: Combatant): void {
  actor.defending = true;
  state.log.push(`${actor.name} se defende.`);
}

function beginTurn(state: BattleState): void {
  const actor = currentActor(state);
  actor.defending = false;
  actor.turnsTaken += 1;
  if (actor.side === 'player' && actor.maxMana > 0) {
    const regen = Math.round(actor.maxMana * COMBAT.manaRegenPerOwnTurn);
    actor.mana = Math.min(actor.maxMana, actor.mana + regen);
  }
}

function endTurn(state: BattleState): void {
  const playerAlive = state.combatants.some((c) => c.side === 'player' && c.hp > 0);
  if (!playerAlive) {
    state.outcome = 'defeat';
    return;
  }
  if (aliveEnemies(state).length === 0) {
    state.outcome = 'victory';
    return;
  }

  // Próximo combatente vivo nesta rodada; se acabou a rodada, começa outra.
  let next = state.turnIndex + 1;
  while (next < state.order.length && byId(state, state.order[next]).hp <= 0) next++;
  if (next < state.order.length) {
    state.turnIndex = next;
  } else {
    state.round += 1;
    state.order = computeOrder(state.combatants);
    state.turnIndex = 0;
    state.log.push(`— Rodada ${state.round} —`);
  }
  beginTurn(state);
}
