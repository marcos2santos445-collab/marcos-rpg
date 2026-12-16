import '@fontsource/jersey-10/latin-400.css';
import './styles.css';
import { mountBattle } from './screens/battle';
import { mountFocus } from './screens/focus';
import { mountGoals } from './screens/goals';
import { mountHub } from './screens/hub';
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

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Elemento #app não encontrado');
const app = root;
const storage = window.localStorage;

function showHub(): void {
  // Capítulo que fecha uma batalha vencida (ex.: o epílogo depois do Rei) aparece antes do início;
  // depois dele, a cena da roupa nova (uma vez só, também para quem já tinha vencido o Rei).
  const save = loadSave(storage);
  const won = CAMPAIGN.filter((b) => save.completedBattles.includes(b.id)).map(campaignNumber);
  const after = chaptersAfterVictories(won, save.seenStory);
  const outfitScene = needsOutfitScene(mageOutfit(save.completedBattles), save.seenStory);
  if (after.length) {
    mountStory(app, storage, after, { finalLabel: outfitScene ? 'Continuar' : 'Voltar ao início', onDone: showHub });
    window.scrollTo(0, 0);
    return;
  }
  if (outfitScene) return showOutfitScene(showHub, 'Continuar');
  mountHub(app, storage, {
    onFight: showBattle,
    onFocus: showFocus,
    onGoals: showGoals,
    onShop: showShop,
    onWishes: showWishes,
    onJournal: showJournal,
  });
  window.scrollTo(0, 0);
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
      mountStory(app, storage, after, { finalLabel: 'Continuar', onDone: () => showBattle(battleId) });
      window.scrollTo(0, 0);
      return;
    }
    return showOutfitScene(() => showBattle(battleId), 'Continuar');
  }
  const before = [...after, ...chaptersBeforeBattle(campaignNumber(def), save.seenStory)];
  const fight = () => {
    mountBattle(app, storage, battleId, { onExit: showHub, onNext: showBattle });
    window.scrollTo(0, 0);
  };
  if (before.length) {
    mountStory(app, storage, before, { finalLabel: 'Para a batalha', onDone: fight });
    window.scrollTo(0, 0);
  } else fight();
}

function showJournal(): void {
  const save = loadSave(storage);
  const fresh = pendingDiary(levelFromTotalXp(save.totalXp).level, save.seenStory, save.completedBattles);
  const journal = () => {
    mountJournal(app, storage, {
      onExit: showHub,
      onReplayLetter: () => showLetter(showJournal, 'Voltar ao diário'),
      onReplayOutfit: () => showOutfitScene(showJournal, 'Voltar ao diário'),
    });
    window.scrollTo(0, 0);
  };
  if (fresh.length) {
    mountStory(app, storage, fresh, { finalLabel: 'Fechar', onDone: journal });
    window.scrollTo(0, 0);
  } else journal();
}

function showFocus(): void {
  mountFocus(app, storage, { onExit: showHub });
  window.scrollTo(0, 0);
}

function showGoals(): void {
  mountGoals(app, storage, { onExit: showHub });
  window.scrollTo(0, 0);
}

function showShop(): void {
  mountShop(app, storage, { onExit: showHub });
  window.scrollTo(0, 0);
}

function showWishes(): void {
  mountWishes(app, storage, { onExit: showHub });
  window.scrollTo(0, 0);
}

function showLetter(then: () => void, finalLabel: string): void {
  mountLetterCutscene(app, storage, { finalLabel, onDone: then });
  window.scrollTo(0, 0);
}

function showOutfitScene(then: () => void, finalLabel: string): void {
  mountOutfitCutscene(app, storage, { finalLabel, onDone: then });
  window.scrollTo(0, 0);
}

// Se havia um Pomodoro em andamento (ou que terminou com o app fechado), volta direto para ele.
// Na primeira abertura, a cena da carta do mestre vem antes do início.
const startSave = loadSave(storage);
if (startSave.activePomodoro) showFocus();
else if (needsLetterCutscene(startSave.seenStory)) showLetter(showHub, 'Atravessar o Bosque');
else showHub();
