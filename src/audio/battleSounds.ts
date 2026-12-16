// Quais sons tocam numa ação da batalha. Só lê o estado antes e depois da ação
// (o motor não sabe nada de som); a tela chama isto no instante do impacto.
import type { BattleState, Combatant } from '../game/combat/battle';
import type { SoundId } from './sounds';

export interface BattleCue {
  id: SoundId;
  /** Atraso em segundos, para um som não engolir o outro. */
  delay: number;
}

const find = (s: BattleState, id: string): Combatant | undefined => s.combatants.find((c) => c.id === id);

/** Ação do mago, como a tela já classifica para a animação. */
export type MageKind = 'strike' | 'guard' | 'heal' | 'spell';

export function battleSounds(before: BattleState, after: BattleState, mageKind?: MageKind): BattleCue[] {
  const cues: BattleCue[] = [];
  const actorId = before.order[before.turnIndex];
  const actor = find(before, actorId);
  if (!actor) return cues;

  if (actor.side === 'player') {
    const hitFoes = Object.keys(after.lastHits).some((id) => find(after, id)?.side === 'enemy');
    const healed = (after.lastHeals[actor.id] ?? 0) > 0;
    if (mageKind === 'spell') cues.push({ id: healed && !hitFoes ? 'cura' : 'magia', delay: 0 });
    else if (mageKind === 'strike') cues.push({ id: 'golpe', delay: 0 });
    else if (mageKind === 'heal') cues.push({ id: 'cura', delay: 0 });
    else if (mageKind === 'guard') cues.push({ id: 'defesa', delay: 0 });
  } else {
    const player = before.combatants.find((c) => c.side === 'player');
    const damage = player ? after.lastHits[player.id] : undefined;
    if (player && damage !== undefined) {
      // Golpe segurado pela defesa ou pela barreira: o "tim" vem antes do dano.
      const blocked = player.defending || player.barrier !== null;
      if (blocked) cues.push({ id: 'defesa', delay: 0 });
      if (damage > 0) cues.push({ id: 'dano', delay: blocked ? 0.07 : 0 });
    }
    const foeHealed = Object.entries(after.lastHeals).some(([id, v]) => v > 0 && find(after, id)?.side === 'enemy');
    if (foeHealed) cues.push({ id: 'cura', delay: 0 });
  }

  // Inimigos que caíram nesta ação (um som só, mesmo que caiam vários).
  const fell = before.combatants.some((c) => c.side === 'enemy' && c.hp > 0 && (find(after, c.id)?.hp ?? 0) <= 0);
  if (fell) cues.push({ id: 'inimigoCai', delay: 0.12 });

  return cues;
}
