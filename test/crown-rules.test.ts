import { describe, expect, it } from 'vitest';
import {
  createBattle,
  currentActor,
  enemyStep,
  isPlayerTurn,
  nextEnemyMove,
  playerAction,
  type BattleState,
  type CombatantSetup,
} from '../src/game/combat/battle';
import { buildEnemySetups, type BattleDef } from '../src/game/combat/battles';
import { computeDamage } from '../src/game/combat/damage';
import { ENEMIES } from '../src/game/enemies/catalog';
import { mageCombatSetup } from '../src/game/characters/mage';

/**
 * Regras do chefe da vila (escolhidas em 15/12/2026): troca de fase e golpe avisado.
 * Aqui os números são de mentira, só para conferir as regras; os do Dono da Coroa
 * são testados à parte, depois de aprovados.
 */
const mage = (over: Partial<CombatantSetup['stats']> = {}): CombatantSetup => ({
  id: 'mago',
  name: 'Mago',
  stats: { maxHp: 1000, maxMana: 100, attack: 50, defense: 0, speed: 20, magic: 20, resist: 0, ...over },
  skills: ['pulso-arcano', 'barreira-arcana'],
});
const guard: CombatantSetup = { id: 'guarda', name: 'Guarda', stats: { maxHp: 500, maxMana: 0, attack: 5, defense: 0, speed: 1 } };
const boss = (over: Partial<CombatantSetup> = {}): CombatantSetup => ({
  id: 'chefe',
  name: 'Chefe',
  stats: { maxHp: 100, maxMana: 0, attack: 10, defense: 0, speed: 5, resist: 0 },
  summon: { every: 1, maxAlive: 2, minion: guard },
  shift: { hpFraction: 0.5, name: 'Sombra', stats: { defense: 7, resist: 40, attack: 12 }, charge: { every: 3, multiplier: 3 } },
  ...over,
});
const get = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id)!;

/** Passa os turnos dos inimigos até ser a vez do mago. */
function enemiesUntilMage(s: BattleState): BattleState {
  for (let guard = 0; guard < 50 && s.outcome === 'ongoing' && !isPlayerTurn(s); guard++) s = enemyStep(s);
  return s;
}

describe('troca de fase (Dono da Coroa)', () => {
  it('na metade da vida troca os atributos e o nome, e o golpe que passaria da metade para nela', () => {
    let s = createBattle(mage({ attack: 500 }), [boss()]);
    s = playerAction(s, { type: 'attack', targetId: 'chefe' });
    const b = get(s, 'chefe');
    expect(b.hp).toBe(50);
    expect(s.lastHits.chefe).toBe(50);
    expect(s.lastShift).toBe('chefe');
    expect(b).toMatchObject({ shifted: true, name: 'Sombra', defense: 7, resist: 40, attack: 12, speed: 5 });
    expect(s.outcome).toBe('ongoing');
    expect(s.log.join(' ')).toContain('De dentro, sai uma sombra');
  });

  it('a troca acontece uma vez só, e na segunda fase o golpe passa normalmente', () => {
    let s = createBattle(mage({ attack: 500 }), [boss()]);
    s = playerAction(s, { type: 'attack', targetId: 'chefe' });
    s = enemiesUntilMage(s);
    s = playerAction(s, { type: 'attack', targetId: 'chefe' });
    expect(s.lastShift).toBeNull();
    expect(get(s, 'chefe').hp).toBe(0);
    expect(s.outcome).toBe('victory');
  });

  it('para de chamar guardas e os que estão vivos desabam (não fogem)', () => {
    let s = createBattle(mage({ attack: 20, speed: 1 }), [boss({ stats: { maxHp: 100, maxMana: 0, attack: 1, defense: 0, speed: 5, resist: 0 } })]);
    // O chefe age primeiro e chama um guarda a cada turno (every 1) até ter 2.
    s = enemiesUntilMage(s);
    s = playerAction(s, { type: 'defend' });
    s = enemiesUntilMage(s);
    const guards = () => s.combatants.filter((c) => c.leaderId === 'chefe');
    expect(guards().filter((g) => g.hp > 0)).toHaveLength(2);
    // Três golpes de 20 tiram 60: a vida para em 50 e a fase troca.
    for (let i = 0; i < 3 && !get(s, 'chefe').shifted; i++) {
      s = playerAction(s, { type: 'attack', targetId: 'chefe' });
      if (!get(s, 'chefe').shifted) s = enemiesUntilMage(s);
    }
    expect(get(s, 'chefe').shifted).toBe(true);
    expect(s.lastCollapsed).toHaveLength(2);
    expect(guards().every((g) => g.hp === 0 && !g.fled)).toBe(true);
    expect(get(s, 'chefe').summon).toBeUndefined();
    expect(s.log.join(' ')).toContain('as armaduras dos guardas desabam');
  });

  it('a área (Pulso Arcano) também para na metade', () => {
    let s = createBattle(mage({ magic: 200 }), [boss()]);
    s = playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
    expect(get(s, 'chefe').hp).toBe(50);
    expect(get(s, 'chefe').shifted).toBe(true);
  });
});

describe('golpe avisado', () => {
  /** Leva o chefe direto para a segunda fase e anota o que ele faz em cada turno. */
  function movesAfterShift(n: number, action: Parameters<typeof playerAction>[1] = { type: 'defend' }) {
    let s = createBattle(mage({ attack: 500 }), [boss({ summon: undefined })]);
    s = playerAction(s, { type: 'attack', targetId: 'chefe' });
    const moves: string[] = [];
    const mageTurnsBetween: number[] = [];
    let sinceCharge = -1;
    for (let guard = 0; guard < 200 && moves.length < n; guard++) {
      if (isPlayerTurn(s)) {
        if (sinceCharge >= 0) sinceCharge++;
        s = playerAction(s, action);
      } else {
        const m = nextEnemyMove(s);
        moves.push(m);
        if (m === 'charge') sinceCharge = 0;
        if (m === 'heavy') mageTurnsBetween.push(sinceCharge);
        s = enemyStep(s);
      }
    }
    return { moves, mageTurnsBetween, s };
  }

  it('a cada 3 turnos dele: prepara num turno e bate forte no seguinte', () => {
    const { moves } = movesAfterShift(8);
    expect(moves).toEqual(['attack', 'attack', 'charge', 'heavy', 'attack', 'charge', 'heavy', 'attack']);
  });

  it('o mago sempre tem exatamente um turno entre o aviso e o golpe', () => {
    expect(movesAfterShift(10).mageTurnsBetween).toEqual([1, 1, 1]);
  });

  it('o aviso não causa dano e fica marcado no chefe (para a tela mostrar)', () => {
    let s = createBattle(mage({ attack: 500, speed: 1 }), [boss({ summon: undefined, shift: undefined, charge: { every: 1, multiplier: 3 } })]);
    expect(nextEnemyMove(s)).toBe('charge');
    s = enemyStep(s);
    expect(s.lastHits).toEqual({});
    expect(get(s, 'chefe').charging).toBe(true);
    expect(s.log.at(-1)).toContain('se prepara. O próximo golpe vai ser forte');
  });

  it('o golpe forte vale multiplier × o ataque; Defender corta pela metade; a Barreira deixa passar 25%', () => {
    const hitWith = (action: Parameters<typeof playerAction>[1]) => {
      let s = createBattle(mage({ speed: 1, defense: 10 }), [boss({ summon: undefined, shift: undefined, charge: { every: 1, multiplier: 3 } })]);
      s = enemyStep(s); // prepara
      s = playerAction(s, action);
      expect(nextEnemyMove(s)).toBe('heavy');
      s = enemyStep(s);
      expect(get(s, 'chefe').charging).toBe(false);
      return s.lastHits.mago;
    };
    const full = computeDamage(30, 10, false);
    expect(hitWith({ type: 'attack', targetId: 'chefe' })).toBe(full);
    expect(hitWith({ type: 'defend' })).toBe(computeDamage(30, 10, true));
    expect(hitWith({ type: 'skill', skillId: 'barreira-arcana' })).toBe(Math.round(full * 0.25));
  });

  it('o catálogo leva as regras para a batalha', () => {
    const def = { id: 'teste', number: 99, title: 'Teste', enemies: ['coroa'] } as unknown as BattleDef;
    const [setup] = buildEnemySetups(def);
    expect(setup.shift).toEqual(ENEMIES.coroa.shift);
    expect(setup.shift).not.toBe(ENEMIES.coroa.shift);
    expect(setup.summon?.minion.id).toBe('guarda');
    const s = createBattle(mage(), [setup]);
    expect(currentActor(s).id).toBe('mago');
  });
});

describe('Dono da Coroa: números aprovados em 15/12/2026', () => {
  const CROWN = { id: 'teste-coroa', number: 99, title: 'Teste', enemies: ['coroa'] } as unknown as BattleDef;
  type Mode = 'ignora' | 'atento' | 'loja';

  /**
   * Joga a luta do chefe. Todos usam o Pulso Arcano sempre que têm mana na armadura e o cajado sem mana.
   * 'ignora' segue assim na sombra e não liga para o aviso; 'atento' usa o cajado na sombra e se defende
   * quando ela ergue o aro quebrado; 'loja' é o atento com a Barreira Arcana no aviso e o Golpe Forte.
   */
  function playCrown(level: number, mode: Mode) {
    const m = mageCombatSetup(level);
    m.skills = mode === 'loja' ? ['pulso-arcano', 'barreira-arcana', 'golpe-forte'] : ['pulso-arcano'];
    let s = createBattle(m, buildEnemySetups(CROWN));
    const heavy: number[] = [];
    let guardHits = 0;
    for (let g = 0; g < 2000 && s.outcome === 'ongoing'; g++) {
      if (isPlayerTurn(s)) {
        const me = get(s, 'mago');
        const b = get(s, 'coroa-1');
        const pulse = () => playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
        const staff = () => playerAction(s, { type: 'attack', targetId: 'coroa-1' });
        if (mode === 'ignora' || !b.shifted) s = me.mana >= 10 ? pulse() : staff();
        else if (b.charging)
          s = mode === 'loja' && me.mana >= 8 && me.barrier === null ? playerAction(s, { type: 'skill', skillId: 'barreira-arcana' }) : playerAction(s, { type: 'defend' });
        else if (mode === 'loja' && (me.readyAt['golpe-forte'] ?? 0) <= me.turnsTaken) s = playerAction(s, { type: 'skill', skillId: 'golpe-forte', targetId: 'coroa-1' });
        else s = staff();
      } else {
        const move = nextEnemyMove(s);
        const guard = currentActor(s).id.startsWith('guarda');
        s = enemyStep(s);
        if (move === 'heavy') heavy.push(s.lastHits.mago);
        if (guard) guardHits++;
      }
    }
    return { s, life: s.outcome === 'victory' ? get(s, 'mago').hp : null, heavy, guardHits, rounds: s.round };
  }

  it('o catálogo tem os números aprovados', () => {
    expect(ENEMIES.coroa).toMatchObject({
      name: 'Dono da Coroa',
      stats: { maxHp: 500, attack: 14, defense: 50, speed: 8, resist: 0 },
      summon: { every: 2, maxAlive: 2, minion: 'guarda' },
      shift: { hpFraction: 0.3, stats: { attack: 8, defense: 0, speed: 10, resist: 150 }, charge: { every: 3, multiplier: 8, warning: 'ergue o aro quebrado' } },
    });
    expect(ENEMIES.guarda).toMatchObject({ name: 'Guarda Oco', stats: { maxHp: 60, attack: 12, defense: 50, speed: 7, resist: 0 } });
  });

  // Vida final do mago nos níveis 8, 9 e 10 (null = derrota).
  it.each([
    ['ignora', [null, 6, 89]],
    ['atento', [null, 52, 83]],
    ['loja', [null, 82, 113]],
  ] as [Mode, (number | null)[]][])('jogador "%s": vida final nos níveis 8 a 10', (mode, lives) => {
    lives.forEach((life, i) => expect(playCrown(i + 8, mode).life, `nível ${i + 8}`).toBe(life));
  });

  it('no nível 9: o golpe forte tira 51 de quem ignora, 25 de quem se defende e 13 com a Barreira', () => {
    expect(playCrown(9, 'ignora').heavy[0]).toBe(51);
    expect(playCrown(9, 'atento').heavy).toEqual([25, 25]);
    expect(playCrown(9, 'loja').heavy[0]).toBe(13);
  });

  it('um Pulso Arcano no nível 9 derruba um guarda; os guardas chegam a atacar; a sombra pede o cajado', () => {
    const lvl9 = mageCombatSetup(9).stats;
    expect(computeDamage(lvl9.magic! * 3, 0, false)).toBeGreaterThanOrEqual(ENEMIES.guarda.stats.maxHp);
    expect(playCrown(9, 'atento').guardHits).toBeGreaterThanOrEqual(1);
    const shadow = ENEMIES.coroa.shift;
    expect(computeDamage(lvl9.attack, shadow.stats.defense, false)).toBeGreaterThan(computeDamage(lvl9.magic! * 3, shadow.stats.resist, false));
  });

  it('a luta do jogador atento no nível 9 dura 16 rodadas', () => {
    expect(playCrown(9, 'atento').rounds).toBe(16);
  });
});
