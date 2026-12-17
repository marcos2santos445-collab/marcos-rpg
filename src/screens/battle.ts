/**
 * Tela de batalha (camada de INTERFACE) — arte v3, formato misto (Etapa 6, 14/12/2026).
 *
 * - Regras: só o motor (src/game/combat/battle.ts). Esta tela não calcula nada.
 * - Animações: a cena em <canvas> (src/screens/battleScene.ts) mostra o mago, os
 *   inimigos, barrinhas, números de dano e a seta do alvo.
 * - Interface: painéis com cantos de pixel (ordem dos turnos, vida e mana,
 *   ações, relato e o resultado), feitos em HTML para ler bem e funcionar com
 *   leitor de tela e teclado.
 */
import { OUTFIT_TEXT, mageCombatSetup, mageOutfit, outfitFoundIn } from '../game/characters/mage';
import {
  aliveEnemies,
  cooldownLeft,
  createBattle,
  currentActor,
  enemyStep,
  isPlayerTurn,
  nextEnemyMove,
  playerAction,
  type BattleState,
  type SkillId,
} from '../game/combat/battle';
import {
  CAMPAIGN,
  campaignNumber,
  findBattle,
  regionOf,
  battleOptions,
  buildEnemySetups,
  isUnlocked,
  knownSpells,
} from '../game/combat/battles';
import { getSpell, isSpellId } from '../game/skills/spells';
import { chaptersAfterVictories, chaptersBeforeBattle } from '../game/story/bosque';
import { getTechnique } from '../game/skills/techniques';
import { levelFromTotalXp } from '../game/progression/xp';
import { loadSave, recordVictory, type KeyValueStorage } from '../storage/save';
import { toPngUrl } from '../art/v2/render';
import { miniBar3, status3Icon, ui3Icon, type Ui3Icon } from '../art/v3/ui';
import { buttonFrameTex3, panelFrameTex3 } from '../art/v3/textures';
import { BattleScene } from './battleScene';
import { battleSounds, type MageKind } from '../audio/battleSounds';
import { playSound, stopMusic } from '../audio/player';
import { soundToggleHtml, wireSoundToggle } from './soundToggle';
import { ATTRIBUTE_LABELS, type Attributes } from '../core/balance';
import './battle.css';

/** Pausa antes de cada ação inimiga, para dar tempo de ler o que aconteceu (ms). */
const ENEMY_DELAY_MS = 650;
/** Espera antes do quadro de resultado, para ver o último golpe. */
const RESULT_DELAY_MS = 900;
const LOG_LINES = 4;

export interface BattleNav {
  onExit(): void;
  /** Ir direto para a próxima batalha (sem passar pelo início). */
  onNext?(battleId: string): void;
}

const iconUrl = (id: Ui3Icon) => toPngUrl(ui3Icon(id));
/** Ex.: "Defesa física +1". */
const bonusText = (bonus: Partial<Attributes>) =>
  (Object.entries(bonus) as [keyof Attributes, number][]).map(([k, v]) => `${ATTRIBUTE_LABELS[k]} +${v}`).join(', ');
const img = (src: string, cls = 'bt-ico') => `<img class="${cls}" src="${src}" alt="" />`;

export function mountBattle(
  root: HTMLElement,
  storage: KeyValueStorage,
  battleId: string,
  nav: BattleNav,
): void {
  const def = findBattle(battleId);
  if (!def || !isUnlocked(def, levelFromTotalXp(loadSave(storage).totalXp).level)) {
    nav.onExit();
    return;
  }

  let state: BattleState = newBattle();
  let busy = false;
  let finished = false;
  let timer: number | undefined;
  let target: string | null = null;
  /** O Despertar já foi mostrado nesta tentativa. */
  let awakeningShown = false;

  function newBattle(): BattleState {
    const save = loadSave(storage);
    const level = levelFromTotalXp(save.totalXp).level;
    const skills = [...save.ownedSkills, ...knownSpells(save.completedBattles), ...save.ownedSpells];
    return createBattle({ ...mageCombatSetup(level, save.completedBattles), skills }, buildEnemySetups(def!), battleOptions(def!));
  }
  const mageLevel = () => levelFromTotalXp(loadSave(storage).totalXp).level;

  const ICON = { sword: iconUrl('sword'), shield: iconUrl('shield'), heart: iconUrl('heart'), mana: iconUrl('mana'), star: iconUrl('star'), coin: iconUrl('coin') };

  root.innerHTML = `
    <main class="bt">
      <header class="bt__top bt-panel">
        <div>
          <p class="bt__eyebrow">Batalha ${def.number} · ${regionOf(def).name}</p>
          <h1 class="bt__title">${def.title}</h1>
        </div>
        <div class="bt__top-right">
          <span class="bt__round" data-round></span>
          ${soundToggleHtml(storage)}
        </div>
      </header>
      <ol class="bt__order" aria-label="Ordem dos turnos" data-order></ol>
      <div class="bt__scene"><canvas class="bt__canvas" data-scene aria-hidden="true"></canvas></div>
      <div class="bt__targets" data-targets hidden></div>
      <section class="bt__hero bt-panel" aria-label="Seu mago" data-hero></section>
      <p class="bt__hint" data-hint></p>
      <div class="bt__actions">
        <button type="button" class="bt-btn" data-attack>${img(ICON.sword)}Atacar</button>
        <button type="button" class="bt-btn" data-defend>${img(ICON.shield)}Defender</button>
      </div>
      <div class="bt__skills" data-skills></div>
      <section class="bt__log bt-panel" aria-label="Relato da batalha" aria-live="polite" data-log></section>
      <div class="bt__awaken" data-awaken hidden></div>
      <div class="bt__result" data-result hidden></div>
    </main>`;

  const main = root.querySelector<HTMLElement>('.bt')!;
  // Painéis e botões com veios de madeira (texturas de 17/12/2026; as molduras lisas continuam em ui.ts).
  main.style.setProperty('--bt-panel', `url(${toPngUrl(panelFrameTex3())})`);
  main.style.setProperty('--bt-btn', `url(${toPngUrl(buttonFrameTex3('up'))})`);
  main.style.setProperty('--bt-btn-down', `url(${toPngUrl(buttonFrameTex3('down'))})`);
  main.style.setProperty('--bt-btn-off', `url(${toPngUrl(buttonFrameTex3('off'))})`);

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const roundEl = q('[data-round]');
  const orderEl = q('[data-order]');
  const targetsEl = q('[data-targets]');
  const heroEl = q('[data-hero]');
  const hintEl = q('[data-hint]');
  const attackBtn = q<HTMLButtonElement>('[data-attack]');
  const defendBtn = q<HTMLButtonElement>('[data-defend]');
  const skillsEl = q('[data-skills]');
  const logEl = q('[data-log]');
  const resultEl = q('[data-result]');
  const awakenEl = q('[data-awaken]');
  wireSoundToggle(root, storage);

  const scene = new BattleScene(q<HTMLCanvasElement>('[data-scene]'), state, {
    phase: campaignNumber(def),
    outfit: mageOutfit(loadSave(storage).completedBattles),
    onPick: (id) => {
      target = id;
      render();
    },
  });

  // ------------------------------------------------------------ painéis

  function meter(kind: 'hp' | 'mana', value: number, max: number, label: string): string {
    return `
      <div class="bt-meter">
        ${img(kind === 'hp' ? ICON.heart : ICON.mana)}<span>${label}</span>
        <img class="bt-bar" src="${toPngUrl(miniBar3(value, max, kind, 46))}" alt="" role="progressbar" aria-label="${label}"
             aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" />
        <b>${value} / ${max}</b>
      </div>`;
  }

  function render(): void {
    const actor = currentActor(state);
    const ongoing = state.outcome === 'ongoing';
    const playerTurn = isPlayerTurn(state);
    const alive = aliveEnemies(state);
    if (!target || !alive.some((e) => e.id === target)) target = alive[0]?.id ?? null;
    const canAct = playerTurn && ongoing && !busy;
    const choosing = canAct && alive.length > 1;

    scene.setState(state);
    scene.target = target;
    scene.aiming = canAct;

    roundEl.textContent = `Rodada ${state.round}`;
    orderEl.innerHTML = state.order
      .map((id) => {
        const c = state.combatants.find((x) => x.id === id)!;
        const cls = ['bt-chip', c.side === 'player' ? 'bt-chip--player' : '', c.id === actor.id && ongoing ? 'is-current' : '', c.hp <= 0 ? 'is-down' : ''].join(' ');
        return `<li class="${cls}">${img(scene.portrait(id), 'bt-chip__face')}<span>${c.name}</span></li>`;
      })
      .join('');

    // Alvos também como botões (teclado e leitor de tela); na cena dá para tocar no inimigo.
    targetsEl.hidden = !choosing;
    targetsEl.innerHTML = choosing
      ? `<span>Alvo:</span>` +
        alive
          .map((e) => `<button type="button" class="bt-target${e.id === target ? ' is-on' : ''}" data-target="${e.id}" aria-pressed="${e.id === target}">${e.name}</button>`)
          .join('')
      : '';

    const p = state.combatants.find((c) => c.side === 'player')!;
    heroEl.innerHTML = `
      <p class="bt__name">${p.name} <span class="bt__level">nível ${mageLevel()}</span>
        ${p.defending ? `<span class="bt-status">${img(toPngUrl(status3Icon('defending')))}Defendendo</span>` : ''}
        ${p.barrier !== null ? `<span class="bt-status bt-status--barrier">${img(toPngUrl(status3Icon('barrier')))}Barreira</span>` : ''}</p>
      ${meter('hp', p.hp, p.maxHp, 'Vida')}
      ${meter('mana', Math.round(p.mana), p.maxMana, 'Mana')}`;

    attackBtn.disabled = !canAct;
    defendBtn.disabled = !canAct;
    skillsEl.hidden = p.skills.length === 0;
    skillsEl.innerHTML = p.skills
      .map((id) => {
        if (isSpellId(id)) {
          // Magia: sem recarga, gasta mana.
          const s = getSpell(id);
          const enough = p.mana >= s.manaCost;
          const active = s.kind === 'barrier' && p.barrier !== null;
          const what = s.kind === 'area' ? 'todos' : s.kind === 'bolt' ? '1 alvo' : s.kind === 'barrier' ? 'escudo' : 'cura';
          const status = active ? 'ativa' : enough ? `${s.manaCost} mana · ${what}` : `falta mana (${s.manaCost})`;
          return `<button type="button" class="bt-btn bt-btn--skill bt-btn--spell" data-skill="${id}" ${canAct && enough && !active ? '' : 'disabled'}
                    aria-label="${s.name} (${status})">${s.name}<small>${status}</small></button>`;
        }
        const t = getTechnique(id);
        // Na vez dos inimigos, conta quantos turnos SEUS ainda faltam (o atual já passou).
        const left = Math.max(0, cooldownLeft(p, id) - (playerTurn ? 0 : 1));
        const status = left > 0 ? `recarga: ${left}` : t.kind === 'sweep' ? 'todos' : t.kind === 'guard' ? 'cura' : '1 alvo';
        return `<button type="button" class="bt-btn bt-btn--skill" data-skill="${id}" ${canAct && left === 0 ? '' : 'disabled'}
                  aria-label="${t.name} (${status})">${t.name}<small>${status}</small></button>`;
      })
      .join('');

    if (!ongoing) hintEl.textContent = '';
    else if (playerTurn && !busy && alive.some((e) => e.charging)) hintEl.textContent = 'Sua vez! O próximo golpe vai ser forte: Defender ou a Barreira Arcana seguram.';
    else if (playerTurn) hintEl.textContent = busy ? '' : choosing ? 'Sua vez! Toque num inimigo para escolher o alvo.' : 'Sua vez!';
    else hintEl.textContent = `Vez do ${actor.name}…`;

    logEl.innerHTML = state.log
      .slice(-LOG_LINES)
      .map((line, i, arr) => `<p class="${i === arr.length - 1 ? 'is-new' : ''}">${line}</p>`)
      .join('');
  }

  // ------------------------------------------------------------ fluxo

  /**
   * Aplica a regra do motor e devolve o estado antes e depois (para a cena mostrar).
   * A cena chama isto no instante do impacto, então os sons tocam junto com o golpe.
   */
  const step = (fn: (s: BattleState) => BattleState, mageKind?: MageKind) => () => {
    const before = state;
    state = fn(state);
    for (const cue of battleSounds(before, state, mageKind)) playSound(cue.id, cue.delay, storage);
    render();
    return { before, after: state };
  };

  function afterTurn(): void {
    const awakening = state.lastAwakening;
    if (awakening && !awakeningShown) {
      awakeningShown = true;
      return showAwakening(awakening.healed, getSpell(awakening.spell), afterTurn);
    }
    busy = false;
    render();
    if (state.outcome !== 'ongoing') return showResult();
    runEnemies();
  }

  function runEnemies(): void {
    if (state.outcome !== 'ongoing' || isPlayerTurn(state)) return;
    timer = window.setTimeout(() => {
      busy = true;
      render();
      const id = currentActor(state).id;
      const move = nextEnemyMove(state);
      if (move === 'summon') scene.foeSummon(id, step(enemyStep), afterTurn);
      else if (move === 'heal') scene.foeHeal(id, step(enemyStep), afterTurn);
      else if (move === 'charge') scene.foeCharge(id, step(enemyStep), afterTurn);
      else if (move === 'heavy') scene.foeHeavy(id, step(enemyStep), afterTurn);
      else scene.foeAct(id, step(enemyStep), afterTurn);
    }, ENEMY_DELAY_MS);
  }

  /** Despertar arcano: a luta para, a coroa brilha e o aprendiz recebe a primeira magia. */
  function showAwakening(healed: number, spell: ReturnType<typeof getSpell>, then: () => void): void {
    busy = true;
    render();
    scene.awaken(healed);
    playSound('magia', 0, storage);
    awakenEl.hidden = false;
    awakenEl.innerHTML = `
      <div class="bt-awaken" role="dialog" aria-modal="true" aria-labelledby="awaken-title">
        <p class="bt-awaken__line" style="--i:0">Algo parado dentro de você desperta.</p>
        <p class="bt-awaken__line" style="--i:1">Dentro do Rei, a coroa velha brilha em resposta.</p>
        <h2 class="bt-awaken__title" id="awaken-title" style="--i:2">Você aprendeu ${spell.name}</h2>
        <p class="bt-awaken__note" style="--i:3">${spell.description} Custa ${spell.manaCost} de mana. Você recuperou ${healed} de vida.</p>
        <button type="button" class="bt-btn bt-awaken__go" data-awaken-go style="--i:4">Continuar</button>
      </div>`;
    awakenEl.querySelector<HTMLButtonElement>('[data-awaken-go]')!.addEventListener('click', () => {
      awakenEl.hidden = true;
      awakenEl.innerHTML = '';
      scene.calm();
      then();
    });
  }

  function act(kind: 'strike' | 'guard' | 'heal' | 'spell', fn: (s: BattleState) => BattleState): void {
    if (busy || finished || !isPlayerTurn(state) || state.outcome !== 'ongoing') return;
    busy = true;
    render();
    scene.mageAct(kind, step(fn, kind), afterTurn);
  }

  function showResult(): void {
    if (finished) return;
    finished = true;
    const victory = state.outcome === 'victory';
    if (victory) scene.victory();
    // A música da luta sai para a vinheta de vitória ou derrota entrar sozinha.
    stopMusic(0.3);
    playSound(victory ? 'vitoria' : 'derrota', 0.25, storage);
    // Batalhas não pagam XP nem ouro: vencer só avança o mapa (15/12/2026).
    const first = victory && recordVictory(storage, def!.id).first;
    timer = window.setTimeout(() => openResult(victory, first), RESULT_DELAY_MS);
  }

  function openResult(victory: boolean, first: boolean): void {
    resultEl.hidden = false;
    // Próxima batalha: a primeira depois desta que ainda não foi vencida (o mapa só avança).
    const { completedBattles: done, seenStory: seen } = loadSave(storage);
    const here = campaignNumber(def!);
    const candidate = victory && nav.onNext ? CAMPAIGN.find((b) => campaignNumber(b) > here && !done.includes(b.id)) : undefined;
    const next = candidate && isUnlocked(candidate, mageLevel()) ? candidate : undefined;
    // Página nova da história: antes da próxima batalha, ou o que vem depois desta (o epílogo).
    const pages = victory ? (candidate ? chaptersBeforeBattle(campaignNumber(candidate), seen).length : 0) + chaptersAfterVictories(CAMPAIGN.filter((b) => done.includes(b.id)).map(campaignNumber), seen).length : 0;
    const star = img(ICON.star, 'bt-result__star');
    const found = outfitFoundIn(def!.id);
    resultEl.innerHTML = `
      <div class="bt-result bt-panel ${victory ? 'bt-result--win' : 'bt-result--lose'}" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <h2 id="result-title">${victory ? 'Vitória!' : 'Derrota'}</h2>
        ${victory ? `<p class="bt-result__stars" aria-hidden="true">${star}${star}${star}</p>` : ''}
        <p>${
          victory
            ? `Você venceu a batalha ${def!.number} em ${state.round} rodada${state.round > 1 ? 's' : ''}.`
            : 'Você não perdeu XP nem progresso. Tente de novo com vida e mana cheias.'
        }</p>
        ${
          victory
            ? ''
            : `<p class="bt-result__tip">Para ficar mais forte: Pomodoros e objetivos sobem seu nível, e o ouro deles compra técnicas na loja.</p>`
        }
        ${first && def!.teaches ? `<p class="bt-result__level">${getSpell(def!.teaches).name} agora é seu.</p>` : ''}
        ${first && found ? `<p class="bt-result__level">${OUTFIT_TEXT[found.outfit].found} Roupa nova: ${OUTFIT_TEXT[found.outfit].name} (${bonusText(found.bonus)}).</p>` : ''}
        ${pages > 0 ? `<p class="bt-result__note">Há uma página nova da história.</p>` : ''}
        ${candidate && !next ? `<p class="bt-result__note">A próxima batalha pede nível ${candidate.minLevel}.</p>` : ''}
        <div class="bt-result__actions">
          ${victory ? '' : '<button type="button" class="bt-btn" data-retry>Tentar de novo</button>'}
          ${next ? `<button type="button" class="bt-btn bt-btn--next" data-next="${next.id}">Próxima batalha<small>${next.number} · ${next.title}</small></button>` : ''}
          <button type="button" class="bt-btn${victory && !next ? '' : ' bt-btn--quiet'}" data-exit>Voltar ao Mago</button>
        </div>
      </div>`;
    resultEl.querySelector<HTMLButtonElement>('[data-retry], [data-next], [data-exit]')?.focus();
  }

  // ------------------------------------------------------------ toques

  attackBtn.addEventListener('click', () => {
    if (!target) return;
    const id = target;
    act('strike', (s) => playerAction(s, { type: 'attack', targetId: id }));
  });

  defendBtn.addEventListener('click', () => act('guard', (s) => playerAction(s, { type: 'defend' })));

  skillsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-skill]');
    if (!btn || btn.disabled) return;
    const skillId = btn.dataset.skill as SkillId;
    if (isSpellId(skillId)) {
      if (getSpell(skillId).kind === 'bolt' && !target) return;
      const id = target ?? undefined;
      act('spell', (s) => playerAction(s, { type: 'skill', skillId, targetId: id }));
      return;
    }
    const t = getTechnique(skillId);
    if (t.kind === 'strike' && !target) return;
    const id = target ?? undefined;
    act(t.kind === 'guard' ? 'heal' : 'strike', (s) => playerAction(s, { type: 'skill', skillId, targetId: id }));
  });

  targetsEl.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLElement>('[data-target]');
    if (!btn) return;
    target = btn.dataset.target ?? null;
    render();
  });

  resultEl.addEventListener('click', (event) => {
    const el = event.target as HTMLElement;
    const nextBtn = el.closest<HTMLElement>('[data-next]');
    if (nextBtn?.dataset.next) {
      window.clearTimeout(timer);
      scene.stop();
      nav.onNext?.(nextBtn.dataset.next);
    } else if (el.closest('[data-exit]')) {
      window.clearTimeout(timer);
      scene.stop();
      nav.onExit();
    } else if (el.closest('[data-retry]')) {
      state = newBattle();
      finished = false;
      busy = false;
      awakeningShown = false;
      resultEl.hidden = true;
      resultEl.innerHTML = '';
      scene.reset(state);
      render();
      runEnemies();
    }
  });

  render();
  runEnemies();
}
