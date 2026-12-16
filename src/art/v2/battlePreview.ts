/**
 * Prévia da tela de batalha em /arte.html.
 *
 * Desde a Etapa 6 é a MESMA tela do jogo (src/screens/battle.ts), montada com
 * um save temporário só na memória: nunca toca no save de verdade. Para mostrar
 * os botões, o mago da prévia já tem as 3 técnicas. Batalhas que pedem nível
 * (o Rei Slime) abrem com o mago já no nível mínimo, sem a magia (ela desperta na luta).
 * As da Região 2 (vila enterrada, ainda fora da campanha) abrem no nível do degrau delas,
 * com o Rei já vencido (o mago sabe o Pulso Arcano) e sem magias da loja.
 */
import { BATTLES, REGION2_BATTLES, findBattle } from '../../game/combat/battles';
import { TECHNIQUE_IDS } from '../../game/skills/techniques';
import { totalXpForLevel } from '../../game/progression/xp';
import { SAVE_KEY, newSave, type KeyValueStorage } from '../../storage/save';
import { mountBattle } from '../../screens/battle';

/** Save que vive só enquanto a página está aberta. */
function memoryStorage(level = 1, completedBattles: string[] = []): KeyValueStorage {
  const data = new Map<string, string>();
  data.set(SAVE_KEY, JSON.stringify({ ...newSave(), totalXp: totalXpForLevel(level), ownedSkills: [...TECHNIQUE_IDS], completedBattles }));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

export function mountBattlePreview(root: HTMLElement): void {
  root.innerHTML = `
    <div class="row bp-controls">
      <span class="tiny">Batalha:</span>
      ${BATTLES.map((b) => `<button type="button" class="ghost" data-bp-battle="${b.id}">${b.number} · ${b.title}</button>`).join('')}
    </div>
    <div class="row bp-controls">
      <span class="tiny">Vila Sob o Bosque (nível):</span>
      ${REGION2_BATTLES.map((b) => `<button type="button" class="ghost" data-bp-battle="${b.id}">${b.number} · ${b.title} (${b.level})</button>`).join('')}
    </div>
    <div class="bp-phone" data-bp-phone></div>`;
  const phone = root.querySelector<HTMLElement>('[data-bp-phone]')!;
  const open = (id: string) => {
    root.querySelectorAll<HTMLElement>('[data-bp-battle]').forEach((b) => b.classList.toggle('is-on', b.dataset.bpBattle === id));
    const def = findBattle(id);
    const vila = REGION2_BATTLES.includes(def!);
    const storage = vila ? memoryStorage(def!.level, ['bosque-12']) : memoryStorage(def?.minLevel ?? 1);
    mountBattle(phone, storage, id, { onExit: () => open(id), onNext: (next) => open(next) });
  };
  root.querySelectorAll<HTMLButtonElement>('[data-bp-battle]').forEach((b) => b.addEventListener('click', () => open(b.dataset.bpBattle!)));
  open(BATTLES[0].id);
}

/** A prévia fica numa "tela de celular" com o fundo do jogo. */
export const BATTLE_PREVIEW_CSS = `
  .bp-phone { max-width: 420px; margin-top: 8px; background: #120f1f; box-shadow: 0 0 0 3px #0b0818; transform: translateZ(0); }
  .bp-phone .bt { min-height: 0; }
`;
