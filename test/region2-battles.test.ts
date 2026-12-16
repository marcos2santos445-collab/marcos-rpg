import { describe, expect, it } from 'vitest';
import { createBattle, currentActor, enemyStep, isPlayerTurn, playerAction, type BattleState } from '../src/game/combat/battle';
import { BATTLES, REGION2_BATTLES, REGION2_NAME, REGION_NAME, buildEnemySetups, findBattle, regionOf } from '../src/game/combat/battles';
import { mageCombatSetup } from '../src/game/characters/mage';
import { ENEMIES } from '../src/game/enemies/catalog';

const hp = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id)!.hp;

/** Quem o jogador simulado ataca primeiro: quem cura, quem é rápido, a régua e, por último, a armadura. */
const PRIO = ['fungo', 'porao', 'raiz', 'sentinela'];

/**
 * Joga uma batalha da vila inteira como um jogador simples: usa o Pulso Arcano sempre que tem mana
 * (o mago o aprende no Rei Slime, que abre a região) e, sem mana, ataca com o cajado.
 * Com `cajado`, só ataca. Sem técnicas, magias da loja nem defesa.
 */
function autoplay(battleNumber: number, mageLevel: number, mode: 'pulso' | 'cajado' = 'pulso', completed: string[] = []): BattleState {
  const def = REGION2_BATTLES.find((b) => b.number === battleNumber)!;
  const mage = mageCombatSetup(mageLevel, completed);
  mage.skills = mode === 'pulso' ? ['pulso-arcano'] : [];
  let s = createBattle(mage, buildEnemySetups(def));
  for (let guard = 0; guard < 800 && s.outcome === 'ongoing'; guard++) {
    if (isPlayerTurn(s)) {
      const me = s.combatants.find((c) => c.side === 'player')!;
      if (mode === 'pulso' && me.mana >= 10) {
        s = playerAction(s, { type: 'skill', skillId: 'pulso-arcano' });
        continue;
      }
      const alive = s.combatants.filter((c) => c.side === 'enemy' && c.hp > 0);
      const rank = (id: string) => PRIO.indexOf(id.split('-')[0]);
      const target = [...alive].sort((a, b) => rank(a.id) - rank(b.id))[0];
      s = playerAction(s, { type: 'attack', targetId: target.id });
    } else {
      s = enemyStep(s);
    }
  }
  return s;
}

describe('a escada da Região 2 (vila enterrada; aprovada em 15/12/2026)', () => {
  // Vida final do mago nos níveis 5 a 9 (null = derrota), usando o Pulso Arcano.
  it.each([
    [1, [98, 124, 134, 144, 154]],
    [2, [84, 98, 108, 144, 154]],
    [3, [70, 98, 108, 131, 141]],
    [4, [null, 61, 84, 107, 117]],
    [5, [null, 61, 84, 120, 130]],
    [6, [null, 28, 90, 113, 145]],
    [7, [null, null, 62, 90, 103]],
    [8, [null, null, 36, 90, 103]],
    [9, [null, null, 36, 64, 77]],
    [10, [null, null, null, 49, 65]],
    [11, [null, null, null, 40, 67]],
  ] as [number, (number | null)[]][])('batalha %i: vida final nos níveis 5 a 9', (n, lives) => {
    lives.forEach((life, i) => {
      const s = autoplay(n, i + 5);
      if (life === null) expect(s.outcome, `nível ${i + 5}`).toBe('defeat');
      else {
        expect(s.outcome, `nível ${i + 5}`).toBe('victory');
        expect(hp(s, 'mago'), `nível ${i + 5}`).toBe(life);
      }
    });
  });

  it('os degraus: 1–3 no nível 5; 4–6 pedem o 6; 7–9 pedem o 7; 10–11 pedem o 8 (e cada batalha guarda o seu)', () => {
    const ladder = REGION2_BATTLES.filter((b) => b.number <= 11); // o chefe tem simulação própria (crown-rules)
    const needed = ladder.map((b) => [5, 6, 7, 8, 9].find((l) => autoplay(b.number, l).outcome === 'victory'));
    expect(needed).toEqual([5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8]);
    expect(ladder.map((b) => b.level)).toEqual(needed);
  });

  it('com os Trapos do Rei (+1 de defesa, como no jogo), a escada é a mesma e cada batalha termina com um pouco mais de vida', () => {
    const ladder = REGION2_BATTLES.filter((b) => b.number <= 11);
    const withOutfit = ladder.map((b) => [5, 6, 7, 8, 9].find((l) => autoplay(b.number, l, 'pulso', ['bosque-12']).outcome === 'victory'));
    expect(withOutfit).toEqual(ladder.map((b) => b.level));
    for (const b of ladder) {
      const plain = hp(autoplay(b.number, b.level!), 'mago');
      const dressed = hp(autoplay(b.number, b.level!, 'pulso', ['bosque-12']), 'mago');
      expect(dressed, `batalha ${b.number}`).toBeGreaterThanOrEqual(plain);
      expect(dressed - plain, `batalha ${b.number}`).toBeLessThanOrEqual(10);
    }
  });

  it('cada trecho apresenta um inimigo novo: Raiz e Rato no Poço, o Fungo nas Ruas, a Sentinela na Capela', () => {
    const first = (id: string) => REGION2_BATTLES.find((b) => b.enemies.includes(id as never))!.number;
    expect([first('raiz'), first('porao'), first('fungo'), first('sentinela')]).toEqual([1, 2, 4, 7]);
  });

  it('a magia vira obrigatória: só com o cajado, o mago não vence da batalha 4 em diante, nem no nível 9', () => {
    for (const b of REGION2_BATTLES.filter((x) => x.number >= 4)) expect(autoplay(b.number, 9, 'cajado').outcome, `batalha ${b.number}`).toBe('defeat');
    expect(autoplay(1, 5, 'cajado').outcome).toBe('victory');
  });

  it('o Rato do Porão age antes do mago dos níveis 5 a 8', () => {
    for (const level of [5, 6, 7, 8]) {
      const s = createBattle(mageCombatSetup(level), buildEnemySetups(REGION2_BATTLES[1]));
      expect(currentActor(s).id, `nível ${level}`).toBe('porao-1');
    }
  });

  it('o cajado quase não passa na Sentinela; o Pulso Arcano passa inteiro', () => {
    const s = ENEMIES.sentinela.stats;
    expect(s.defense).toBeGreaterThanOrEqual(50);
    expect(s.resist).toBe(0);
  });
});

describe('Região 2: as batalhas da vila', () => {
  it('12 batalhas numeradas, ids únicos e diferentes dos do Bosque; o Bosque continua com 12', () => {
    expect(REGION2_BATTLES.map((b) => b.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const ids = REGION2_BATTLES.map((b) => b.id);
    expect(new Set(ids).size).toBe(12);
    expect(ids.every((id) => id.startsWith('vila-') && !BATTLES.some((b) => b.id === id))).toBe(true);
    expect(BATTLES).toHaveLength(12);
  });

  it('a 12 é o chefe: o Dono da Coroa, sozinho, pede nível 9 e diz que alguém espera no salão', () => {
    const boss = findBattle('vila-12')!;
    expect(boss).toMatchObject({ number: 12, title: 'O Dono da Coroa', enemies: ['coroa'], minLevel: 9, waiting: 'Alguém espera no salão.' });
    expect(boss.teaches).toBeUndefined();
    expect(REGION2_BATTLES.filter((b) => b.minLevel)).toEqual([boss]);
    expect(findBattle('bosque-12')?.waiting).toBe('O Rei não se mexe.');
  });

  it('acha a batalha e a região pelo id', () => {
    expect(findBattle('vila-07')?.title).toBe('O guarda da porta');
    expect(findBattle('bosque-03')?.number).toBe(3);
    expect(regionOf({ id: 'vila-01' }).name).toBe(REGION2_NAME);
    expect(regionOf({ id: 'bosque-01' }).name).toBe(REGION_NAME);
    expect(regionOf({ id: 'vila-01' }).battles).toBe(REGION2_BATTLES);
  });

  it('no máximo 3 inimigos por batalha (é o que cabe na cena)', () => {
    for (const b of REGION2_BATTLES) expect(b.enemies.length).toBeLessThanOrEqual(3);
  });
});
