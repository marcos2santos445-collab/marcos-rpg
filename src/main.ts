import '@fontsource/jersey-10/latin-400.css';
import './styles.css';
import { mountBattle } from './screens/battle';
import { mountFocus } from './screens/focus';
import { mountGoals } from './screens/goals';
import { mountHub } from './screens/hub';
import { mountAdventure } from './screens/adventure';
import { mountSettings } from './screens/settings';
import { clearTabBar, mountTabBar, type TabId } from './screens/tabBar';
import { mountShop } from './screens/shop';
import { mountWishes } from './screens/wishes';
import { mountJournal, mountStory } from './screens/story';
import { mountLetterCutscene } from './screens/cutscene';
import { mountOutfitCutscene } from './screens/outfitCutscene';
import { mageOutfit } from './game/characters/mage';
import { CAMPAIGN, campaignNumber, findBattle, isUnlocked } from './game/combat/battles';
import { chaptersAfterVictories, chaptersBeforeBattle, needsLetterCutscene, needsOutfitScene, pendingDiary } from './game/story/bosque';
import { levelFromTotalXp } from './game/progression/xp';
import { loadSave } from './storage/save';
import { BATTLE_THEME, HUB_THEME } from './audio/music';
import { playMusic, stopMusic } from './audio/player';
import { installButtonSounds } from './screens/buttonSounds';
import { applyTextures } from './screens/textures';
import { startCloud } from './cloud/cloud';
import { showConflictSheet } from './screens/cloudPanel';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Elemento #app não encontrado');
const app = root;
const storage = window.localStorage;
installButtonSounds(storage);
applyTextures();

/** Limpeza da tela atual (o relógio do Foco), feita antes de montar outra. */
let leaveScreen: (() => void) | null = null;

/** Toda troca de tela passa por aqui: limpa a anterior, monta a nova e põe (ou tira) a barra de abas. */
function show(mount: () => void | (() => void), tab?: TabId): void {
  leaveScreen?.();
  leaveScreen = mount() ?? null;
  if (tab) mountTabBar(app, tab, openTab);
  else clearTabBar(app);
  window.scrollTo(0, 0);
}

function openTab(tab: TabId): void {
  ({ mago: showHub, foco: showFocus, objetivos: showGoals, desejos: showWishes, aventura: showAdventure })[tab]();
}

function showHub(): void {
  // Capítulo que fecha uma batalha vencida (ex.: o epílogo depois do Rei) aparece antes do início;
  // depois dele, a cena da roupa nova (uma vez só, também para quem já tinha vencido o Rei).
  const save = loadSave(storage);
  const won = CAMPAIGN.filter((b) => save.completedBattles.includes(b.id)).map(campaignNumber);
  const after = chaptersAfterVictories(won, save.seenStory);
  const outfitScene = needsOutfitScene(mageOutfit(save.completedBattles), save.seenStory);
  if (after.length) {
    show(() => mountStory(app, storage, after, { finalLabel: outfitScene ? 'Continuar' : 'Voltar ao Mago', onDone: showHub }));
    return;
  }
  if (outfitScene) return showOutfitScene(showHub, 'Continuar');
  playMusic(HUB_THEME, storage);
  show(() => mountHub(app, storage, { onFight: showBattle, onSettings: showSettings }), 'mago');
}

function showAdventure(): void {
  playMusic(HUB_THEME, storage);
  show(() => mountAdventure(app, storage, { onFight: showBattle, onShop: showShop, onJournal: showJournal }), 'aventura');
}

function showSettings(): void {
  show(() => mountSettings(app, storage, { onExit: showHub }));
}

function showBattle(battleId: string): void {
  // Os textos do trecho que começa nesta batalha vêm antes da luta (só na primeira vez).
  // Se o fecho de uma batalha vencida ainda não foi lido (ex.: o epílogo do Rei, indo direto
  // pela "Próxima batalha"), ele vem primeiro.
  const def = findBattle(battleId);
  if (!def || !isUnlocked(def, levelFromTotalXp(loadSave(storage).totalXp).level)) return showHub();
  const save = loadSave(storage);
  const won = CAMPAIGN.filter((b) => save.completedBattles.includes(b.id)).map(campaignNumber);
  const after = chaptersAfterVictories(won, save.seenStory);
  // A cena da roupa nova vem logo depois do epílogo que a precede, e só então o resto.
  if (needsOutfitScene(mageOutfit(save.completedBattles), save.seenStory)) {
    if (after.length) {
      show(() => mountStory(app, storage, after, { finalLabel: 'Continuar', onDone: () => showBattle(battleId) }));
      return;
    }
    return showOutfitScene(() => showBattle(battleId), 'Continuar');
  }
  const before = [...after, ...chaptersBeforeBattle(campaignNumber(def), save.seenStory)];
  const fight = () => {
    playMusic(BATTLE_THEME, storage);
    show(() => mountBattle(app, storage, battleId, { onExit: showHub, onNext: showBattle }));
  };
  if (before.length) show(() => mountStory(app, storage, before, { finalLabel: 'Para a batalha', onDone: fight }));
  else fight();
}

function showJournal(): void {
  const save = loadSave(storage);
  const fresh = pendingDiary(levelFromTotalXp(save.totalXp).level, save.seenStory, save.completedBattles);
  const journal = () => {
    show(() =>
      mountJournal(app, storage, {
        onExit: showAdventure,
        onReplayLetter: () => showLetter(showJournal, 'Voltar ao diário'),
        onReplayOutfit: () => showOutfitScene(showJournal, 'Voltar ao diário'),
      }),
    );
  };
  if (fresh.length) show(() => mountStory(app, storage, fresh, { finalLabel: 'Fechar', onDone: journal }));
  else journal();
}

function showFocus(): void {
  // Foco sem música, por enquanto (pode distrair): decisão provisória de 17/12/2026.
  stopMusic();
  show(() => mountFocus(app, storage, { onExit: showHub }), 'foco');
}

function showGoals(): void {
  playMusic(HUB_THEME, storage);
  show(() => mountGoals(app, storage, { onExit: showHub }), 'objetivos');
}

function showShop(): void {
  show(() => mountShop(app, storage, { onExit: showAdventure }));
}

function showWishes(): void {
  playMusic(HUB_THEME, storage);
  show(() => mountWishes(app, storage, { onExit: showHub }), 'desejos');
}

function showLetter(then: () => void, finalLabel: string): void {
  show(() => mountLetterCutscene(app, storage, { finalLabel, onDone: then }));
}

function showOutfitScene(then: () => void, finalLabel: string): void {
  show(() => mountOutfitCutscene(app, storage, { finalLabel, onDone: then }));
}

// Se havia um Pomodoro em andamento (ou que terminou com o app fechado), volta direto para ele.
// Na primeira abertura, a cena da carta do mestre vem antes do início.
const startSave = loadSave(storage);
if (startSave.activePomodoro) showFocus();
else if (needsLetterCutscene(startSave.seenStory)) showLetter(showHub, 'Atravessar o Bosque');
else showHub();

// Nuvem (17/12/2026): sincroniza em segundo plano. Se baixar um save mais novo de outro
// aparelho, recarrega (menos no meio de um Pomodoro: aí espera a próxima tela).
void startCloud(storage, {
  onDownloaded: () => {
    if (document.querySelector('.focus--running')) return;
    window.location.reload();
  },
  onConflict: showConflictSheet,
});
