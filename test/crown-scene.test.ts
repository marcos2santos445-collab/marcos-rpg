/**
 * A luta do Dono da Coroa rodando na cena de verdade (src/screens/battleScene.ts), com um relógio
 * falso: confere que a troca de fase, o aviso, o golpe forte e a derrota tocam as animações certas
 * e que nenhuma delas trava o turno. A cena precisa de um <canvas>; aqui ele é um dublê mínimo.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createBattle, enemyStep, isPlayerTurn, nextEnemyMove, playerAction, type BattleState } from '../src/game/combat/battle';
import { buildEnemySetups, findBattle } from '../src/game/combat/battles';
import { mageCombatSetup } from '../src/game/characters/mage';
import { BattleScene } from '../src/screens/battleScene';

let frame: ((now: number) => void) | null = null;
let now = 0;

beforeAll(() => {
  vi.useFakeTimers();
  const g = globalThis as Record<string, unknown>;
  g.window = globalThis;
  g.ImageData = class {
    data: Uint8ClampedArray;
    constructor(
      a: number | Uint8ClampedArray,
      public width: number,
      public height = 0,
    ) {
      if (typeof a === 'number') {
        this.height = width;
        this.width = a;
        this.data = new Uint8ClampedArray(a * width * 4);
      } else this.data = a;
    }
  };
  g.requestAnimationFrame = (fn: (now: number) => void) => {
    frame = fn;
    return 1;
  };
});

afterAll(() => {
  vi.useRealTimers();
});

const fakeCanvas = () =>
  ({
    width: 0,
    height: 0,
    isConnected: true,
    addEventListener() {},
    getContext: () => ({ createImageData: (w: number, h: number) => new ImageData(w, h), putImageData() {} }),
  }) as unknown as HTMLCanvasElement;

/** Avança o relógio (quadros de 16 ms) até `ok()` ou até `limit` ms; devolve se chegou. */
function runUntil(ok: () => boolean, limit = 12000): boolean {
  for (let t = 0; t < limit; t += 16) {
    if (ok()) return true;
    now += 16;
    vi.advanceTimersByTime(16);
    const f = frame;
    frame = null;
    f?.(now);
  }
  return ok();
}

describe('o Dono da Coroa na cena da batalha', () => {
  it('a luta inteira anda sem travar: armadura, troca de fase, aviso, golpe forte e derrota da sombra', () => {
    const mage = mageCombatSetup(9);
    mage.skills = ['pulso-arcano'];
    let state: BattleState = createBattle(mage, buildEnemySetups(findBattle('vila-12')!));
    now = performance.now();
    const scene = new BattleScene(fakeCanvas(), state, { phase: 24, onPick() {} });
    const foes = () => (scene as unknown as { foes: { id: string; clip: { anim: { name: string } } }[] }).foes;
    const bossAnim = () => foes().find((f) => f.id === 'coroa-1')!.clip.anim.name;
    const step = (fn: (s: BattleState) => BattleState) => () => {
      const before = state;
      state = fn(state);
      scene.setState(state);
      return { before, after: state };
    };
    const seen = new Set<string>();
    let shifted = false;
    let collapsedSeen = false;

    for (let turn = 0; turn < 120 && state.outcome === 'ongoing'; turn++) {
      let done = false;
      const finish = () => (done = true);
      if (isPlayerTurn(state)) {
        const me = state.combatants.find((c) => c.side === 'player')!;
        const boss = state.combatants.find((c) => c.id === 'coroa-1')!;
        const guards = state.combatants.some((c) => c.id.startsWith('guarda') && c.hp > 0);
        if (boss.charging) scene.mageAct('guard', step((s) => playerAction(s, { type: 'defend' })), finish);
        else if ((guards || !boss.shifted) && me.mana >= 10) scene.mageAct('spell', step((s) => playerAction(s, { type: 'skill', skillId: 'pulso-arcano' })), finish);
        else scene.mageAct('strike', step((s) => playerAction(s, { type: 'attack', targetId: 'coroa-1' })), finish);
      } else {
        const id = state.order[state.turnIndex];
        const move = nextEnemyMove(state);
        seen.add(move);
        if (move === 'summon') scene.foeSummon(id, step(enemyStep), finish);
        else if (move === 'charge') scene.foeCharge(id, step(enemyStep), finish);
        else if (move === 'heavy') scene.foeHeavy(id, step(enemyStep), finish);
        else scene.foeAct(id, step(enemyStep), finish);
      }
      expect(runUntil(() => done), `o turno ${turn} travou (rodada ${state.round})`).toBe(true);

      if (state.lastCollapsed.length) {
        collapsedSeen = true;
        for (const g of state.lastCollapsed) expect(foes().find((f) => f.id === g)!.clip.anim.name).toBe('sentinel_village_death');
      }
      if (!shifted && state.combatants.find((c) => c.id === 'coroa-1')!.shifted) {
        shifted = true;
        // O turno só acabou depois da armadura cair: o chefe já é a sombra
        expect(bossAnim()).toBe('crownlord_village_shadow_idle');
      }
      const boss = state.combatants.find((c) => c.id === 'coroa-1')!;
      if (boss.hp > 0 && boss.charging) expect(bossAnim()).toBe('crownlord_village_shadow_charged');
      if (boss.hp > 0 && shifted && !boss.charging && !isPlayerTurn(state)) expect(bossAnim()).not.toBe('crownlord_village_shadow_charged');
    }

    expect(state.outcome).toBe('victory');
    expect(shifted).toBe(true);
    expect(collapsedSeen).toBe(true);
    expect([...seen]).toEqual(expect.arrayContaining(['attack', 'summon', 'charge', 'heavy']));
    expect(bossAnim()).toBe('crownlord_village_shadow_death');
  });
});
