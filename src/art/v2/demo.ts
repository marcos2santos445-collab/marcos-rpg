/**
 * Página de demonstração da proposta de direção artística (arte.html).
 * Só para avaliação: não faz parte do jogo nem do site publicado.
 */
import '@fontsource/jersey-10/latin-400.css';
import { mageSprite, ratSprite, slimeSprite } from '../sprites';
import { PixelCanvas } from '../pixel';
import { type Animation, flash, sheetInfo, toSheet, totalMs } from './anim';
import { ENEMY_FRAME, hurtFrame, mushroomIdle, ratIdle, slimeAttack, slimeIdle } from './enemies';
import { FOREST_SIZE, GROUND_Y, beginnerForest } from './forest';
import { APPRENTICE, MAGE_ATTACK_HIT_FRAME, MAGE_CAST_RELEASE_FRAME, MAGE_FRAME, drawMageLayer, mageAnimations } from './mage';
import { P, PALETTE_COLORS, PALETTE_GROUPS } from './palette';
import { BATTLE_PREVIEW_CSS, mountBattlePreview } from './battlePreview';
import { STATUS3, UI3_ICONS, buttonFrame3, damageNumber3, miniBar3, panelFrame3, status3Icon, targetArrow3, ui3Icon } from '../v3/ui';
import { EFFECTS3, type Effect3Id, effect3, effect3Animations } from '../v3/effects';
import { FOREST3_SIZE, FOREST_ZONES, GROUND3_Y, bosquePhase, bosqueZone } from '../v3/forest';
import { letterParchment, towerAnimation } from '../v3/tower';
import { MAGE3_ATTACK_HIT_FRAME, MAGE3_CAST_RELEASE_FRAME, MAGE3_FRAME, mage3Animations } from '../v3/mage';
import { PALETTE_V3_GROUPS, RAMPS, c as c3, darken } from '../v3/palette';
import { ENEMY3_FIXED, ENEMY3_FRAME, type EnemyProjectile } from '../v3/enemy';
import { MUSHROOM3_ATTACK_HIT_FRAME, mushroom3Animations, mushroom3Spores } from '../v3/mushroom';
import { PLANT3_ATTACK_HIT_FRAME, plant3Animations, plant3Seed } from '../v3/plant';
import { RAT3_ATTACK_HIT_FRAME, rat3Animations } from '../v3/rat';
import { TWIG3_ATTACK_HIT_FRAME, twig3Animations } from '../v3/twig';
import { SLIME3_ATTACK_HIT_FRAME, slime3Animations, slime3Idle } from '../v3/slime';
import { KING3_ATTACK_HIT_FRAME, KING3_FRAME, KING3_SPAWN_DX, kingSlime3Animations } from '../v3/kingSlime';
import { buriedVillage } from '../v3/village';
import { OUTFIT_SCENE3_FRAME, OUTFIT_SCENE3_STAGE, outfitScene3, outfitSceneBackdrop3, outfitSceneRest3 } from '../v3/outfitScene';
import { OUTFIT_TEXT } from '../../game/characters/mage';
import { ROOT3_ATTACK_HIT_FRAME, crawlingRoot3Animations } from '../v3/crawlingRoot';
import { CELLAR_RAT3_ATTACK_HIT_FRAME, cellarRat3Animations } from '../v3/cellarRat';
import { LANTERN3_ATTACK_HIT_FRAME, lantern3Animations, lantern3Heal, lantern3Spores } from '../v3/lantern';
import { SENTINEL3_ATTACK_HIT_FRAME, sentinel3Animations } from '../v3/sentinel';
import {
  CROWN_LORD3_ATTACK_HIT_FRAME,
  CROWN_SHADOW3_ATTACK_HIT_FRAME,
  CROWN_SHADOW3_HEAVY_HIT_FRAME,
  crownLord3Animations,
  crownShadow3Animations,
  crownShadow3Bolt,
  crownShadow3Charge,
  crownShadow3Charged,
  crownShadow3Heavy,
  crownShadow3Wave,
} from '../v3/crownLord';
import { draw, paint, toCanvas, toPngUrl } from './render';

const MAGE_ALL = mageAnimations();
const mageAnim = (action: string): Animation => MAGE_ALL.find((a) => a.name.endsWith(`_${action}`))!;
const M = {
  idle: mageAnim('idle'),
  walk: mageAnim('walk'),
  attack: mageAnim('attack'),
  defend: mageAnim('defend'),
  hurt: mageAnim('hurt'),
  charge: mageAnim('charge'),
  cast: mageAnim('cast'),
  victory: mageAnim('victory'),
  death: mageAnim('death'),
};
const ANIMS = {
  mageIdle: M.idle,
  mageAttack: M.attack,
  slimeIdle: slimeIdle(),
  slimeAttack: slimeAttack(),
  ratIdle: ratIdle(),
  mushroomIdle: mushroomIdle(),
};

// ------------------------------------------------------------------ player de animação

class Player {
  anim: Animation;
  index = 0;
  elapsed = 0;
  private onEnd: (() => void) | null = null;
  private onFrame: ((i: number) => void) | null = null;
  override: PixelCanvas | null = null;

  constructor(anim: Animation) {
    this.anim = anim;
  }

  play(anim: Animation, onEnd?: () => void, onFrame?: (i: number) => void): void {
    this.anim = anim;
    this.index = 0;
    this.elapsed = 0;
    this.onEnd = onEnd ?? null;
    this.onFrame = onFrame ?? null;
    this.onFrame?.(0);
  }

  tick(dt: number): void {
    this.elapsed += dt;
    while (this.elapsed >= this.anim.frames[this.index].ms) {
      this.elapsed -= this.anim.frames[this.index].ms;
      if (this.index + 1 < this.anim.frames.length) {
        this.index++;
        this.onFrame?.(this.index);
      } else if (this.anim.loop) {
        this.index = 0;
      } else {
        const end = this.onEnd;
        this.onEnd = null;
        this.onFrame = null;
        end?.();
        return;
      }
    }
  }

  get canvas(): PixelCanvas {
    return this.override ?? this.anim.frames[this.index].canvas;
  }
}

const players: Player[] = [];
function player(anim: Animation): Player {
  const p = new Player(anim);
  players.push(p);
  return p;
}

let last = performance.now();
let paused = false;
const renderers: (() => void)[] = [];
function loop(now: number): void {
  const dt = Math.min(100, now - last);
  last = now;
  if (!paused) for (const p of players) p.tick(dt);
  for (const r of renderers) r();
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ página

const root = document.querySelector<HTMLDivElement>('#demo')!;
document.head.insertAdjacentHTML('beforeend', `<style>${CSS()}</style>`);

root.innerHTML = `
  <header class="top">
    <p class="eyebrow">MARCOS RPG · Direção artística v3 (aprovada em 14/12/2026)</p>
    <h1>Mago nível 1 no estilo v3: todas as animações</h1>
    <p class="lead">Visual mais sério: mata fechada de dia, tons terrosos, mago de ~5 cabeças com rosto simples e
      inimigos naturais. No nível 1 o Aprendiz usa uma túnica rústica de pano com as bordas desfiadas, não usa chapéu (cabelo crespo) e leva um galho bruto como cajado. Ele tem as 9 animações (parado, caminhada, golpe, defesa, dano, preparar e lançar magia,
      vitória e derrota). Tudo desenhado do zero. <strong>O jogo já usa esta arte (Etapa 6): batalha, início, Foco e ícones.</strong></p>
  </header>

  <section class="block block--new">
    <h2>Região 2: a vila enterrada (amostra aprovada em 15/12/2026)</h2>
    <p class="note">Embaixo do Bosque, a vila que a floresta engoliu: ruas de pedra, casas com vigas, a capela com o sino ao fundo e
      raízes descendo do teto de terra e atravessando os telhados. Não há céu: a luz vem das lamparinas (âmbar) e dos fungos das
      paredes (azulado). O caminho onde se luta fica livre, como no Bosque.</p>
    <p class="note">A <strong>Raiz Rastejante</strong> é o inimigo básico da região: um nó de raízes torcidas que se arrasta sobre várias
      pernas de raiz, com terra presa, uma pedrinha e um prego velho da vila, e fungos azulados acesos no alto. Sem carinha. Ela anda até
      o mago e estala uma raiz longa rente ao chão. Tem as 4 animações: parada, ataque, dano e derrota (murcha e os fungos se apagam).</p>
    <p class="note">O <strong>Rato do Porão</strong> é o primo do Rato Selvagem que cresceu no escuro dos porões: maior, corcunda,
      pelo cinza-chumbo com o lombo eriçado, orelha rasgada, uma falha de pelo no flanco, garras claras e o rabo grosso e torto.
      No olho pequeno e escuro, um pontinho da luz das lamparinas. Rápido e frágil, morde como o Rato.</p>
    <p class="note">O <strong>Fungo-Lanterna</strong> é o fungo que acende as paredes da vila: um chapéu em sino, alto e fino, que brilha
      azul-esverdeado por dentro (a luz sai por baixo), num talo pálido e curvo que nasce de um toco podre com musgo, com dois fungos
      menores ao pé e um halo frio em volta. É fixo, como o Cogumelo: ataca de longe com uma nuvem de esporos que brilham. Na cura, o
      chapéu acende e solta faíscas de luz.</p>
    <p class="note">A <strong>Sentinela Oca</strong> é a armadura do guarda da vila, de pé sem ninguém dentro: ferro frio com ferrugem,
      musgo nos ombros, escudo redondo de madeira com aro amassado, espada curta enferrujada e o elmo oco (pela fenda só se vê escuro,
      com um brilho azulado de fungo lá dentro). Tem o tamanho do mago. Anda devagar até o mago e golpeia de cima para baixo; derrotada, desmonta em peças e uma sombra
      sai de dentro da armadura e se desfaz no ar. <strong>Aprovada em 15/12/2026.</strong></p>
    <p class="note"><strong>Dono da Coroa, de armadura</strong> (fase 1 do chefe), refeito mais gasto e abandonado e
      <strong>aprovado em 15/12/2026</strong>. O último senhor da vila, maior que o mago e que a Sentinela: ferro escuro amassado e
      enferrujado, sem ouro; manto desbotado e sujo, furado, com a barra em tiras; sobreveste puída com o brasão da vila (uma coroa)
      quase apagado; musgo e uma raiz tomando a armadura. O único metal amarelado é o aro do elmo, de latão escurecido, torto e com os
      dentes quebrados: o do meio foi arrancado, é o lugar da coroa, vazio. Pela fenda em T do visor, uma brasa âmbar fraca. Parado,
      apoia a ponta do espadão velho no chão; no ataque, ergue o espadão com as duas mãos e desce num golpe.</p>
    <p class="note">O <em>dano</em> da armadura e a <em>troca de fase</em> (botão "Derrotar" no Dono
      da Coroa): a brasa acende, os joelhos dobram, a armadura desmonta no chão e a <strong>sombra</strong> sobe pela gola, com o aro
      quebrado subindo junto até a cabeça dela. A sombra (botão "Sombra (fase 2)") fica sobre as peças: fumaça escura de ombros largos,
      braços compridos pendurados com dedos de fumaça, sem rosto, a brasa dos olhos e o aro torto na cabeça, com a borda em âmbar
      apagado. (Aprovados em 15/12/2026.)</p>
    <p class="note"><strong>Aprovado em 15/12/2026:</strong> na Sombra, "Inimigo ataca" = estica o braço e solta um sopro de sombra; "Golpe
      forte" = ergue o aro quebrado, que acende, segura no alto (o turno do mago para reagir) e solta uma onda de sombra maior;
      "Mago golpeia" = a fumaça se espalha; "Derrotar" = o aro cai nas peças e a sombra sobe e se desfaz.</p>
    <div class="row">
      <span class="tiny">Inimigo:</span>
      <button type="button" class="ghost is-on" data-foe2="root">Raiz Rastejante</button>
      <button type="button" class="ghost" data-foe2="cellarRat">Rato do Porão</button>
      <button type="button" class="ghost" data-foe2="lantern">Fungo-Lanterna</button>
      <button type="button" class="ghost" data-foe2="sentinel">Sentinela Oca</button>
      <button type="button" class="ghost" data-foe2="crownLord">Dono da Coroa</button>
      <button type="button" class="ghost" data-foe2="crownShadow">Sombra (fase 2)</button>
    </div>
    <div class="row">
      <button type="button" class="ghost" data-root-act="attack">Inimigo ataca</button>
      <button type="button" class="ghost" data-root-act="hit">Mago golpeia</button>
      <button type="button" class="ghost" data-root-act="heal">Curar (só o Fungo)</button>
      <button type="button" class="ghost" data-root-act="heavy">Golpe forte (só a sombra)</button>
      <button type="button" class="ghost" data-root-act="death">Derrotar</button>
      <button type="button" class="ghost" data-root-act="reset">Recomeçar</button>
    </div>
    <canvas class="px king-scene" data-village3></canvas>
    <div data-root3-big></div>
    <div data-root3-strips></div>
  </section>

  <section class="block block--new">
    <h2>Cena de combate</h2>
    <div class="scene-wrap"><canvas class="px" data-scene3></canvas></div>
    <div class="row">
      <button type="button" data-v3="walk">Andar</button>
      <button type="button" data-v3="attack">Golpe</button>
      <button type="button" data-v3="spell">Magia</button>
      <button type="button" data-v3="defend">Defender</button>
      <button type="button" data-v3="hurt">Inimigo ataca</button>
      <button type="button" data-v3="victory">Vitória</button>
      <button type="button" data-v3="death">Derrota</button>
      <button type="button" class="ghost" data-pause3>Pausar</button>
    </div>
    <div class="row">
      <span class="tiny">Inimigo:</span>
      <button type="button" class="ghost is-on" data-foe3="slime">Slime</button>
      <button type="button" class="ghost" data-foe3="rat">Rato Selvagem</button>
      <button type="button" class="ghost" data-foe3="mushroom">Cogumelo Selvagem</button>
      <button type="button" class="ghost" data-foe3="plant">Planta Carnívora Jovem</button>
      <button type="button" class="ghost" data-foe3="twig">Graveto Vivo</button>
      <button type="button" data-v3="foeDeath">Derrotar inimigo</button>
    </div>
    <div class="row" data-fxbtns3>
      <span class="tiny">Efeito:</span>
    </div>
    <div class="row" data-phases3>
      <span class="tiny">Fase do Bosque:</span>
    </div>
    <h3>As 9 animações</h3>
    <div class="gallery" data-gallery3></div>
    <div class="row">
      <label class="check"><input type="checkbox" data-toggle="show-grid" /> Mostrar grade de pixels e ponto de origem (pés)</label>
      <label class="check"><input type="checkbox" data-toggle="show-onion" /> Sobrepor o quadro anterior (conferir se o desenho "treme")</label>
    </div>
    <h3>Quadro a quadro</h3>
    <div data-strips3></div>
    <h3>Inimigos do Bosque (Etapa 3: os cinco inimigos comuns)</h3>
    <p class="note">Naturais, sem carinha, olhando para o mago. Cada um tem 4 animações: parado, ataque, dano e derrota.
      Slime, Rato e Graveto andam até o mago para atacar. Cogumelo e Planta são fixos (enraizados) e atacam de longe,
      com uma nuvem de esporos e uma semente.</p>
    <div class="gallery" data-foes3></div>
    <div data-foe-strips3></div>
    <h3>Cutscene da carta (abertura do jogo)</h3>
    <p class="note">O interior da torre ao amanhecer (visual aprovado). A chama tremula, a poeira sobe e desce no feixe de luz e o aprendiz
      respira enquanto lê. Depois vem o close da carta: o pergaminho com dobra em cruz, manchas e o lacre partido; no jogo, o texto do
      mestre aparece linha a linha por cima.</p>
    <div class="row"><div class="stage" data-tower3></div></div>
    <div class="row"><div data-letter3></div></div>
    <h3>Rei Slime (chefe da fase 12)</h3>
    <p class="note">Caminho "coroa engolida": bem maior, mais escuro e denso, com musgo em cima. Dentro da gosma flutua uma coroa velha e
      enferrujada que ele engoliu, com ossinhos, um galho, pedras e uma folha. Os brotos na superfície incham: são os slimes que ele solta.
      Use os botões para ver cada animação na Toca. São só desenhos: o combate de verdade ainda não tem o Rei Slime.</p>
    <div class="row">
      <button type="button" class="ghost" data-king-act="attack">Esmagada</button>
      <button type="button" class="ghost" data-king-act="summon">Gerar slime</button>
      <button type="button" class="ghost" data-king-act="hurt">Dano</button>
      <button type="button" class="ghost" data-king-act="death">Derrota</button>
      <button type="button" class="ghost" data-king-act="reset">Recomeçar</button>
    </div>
    <canvas class="px king-scene" data-king3></canvas>
    <div class="gallery" data-king3-big></div>
    <h3>Efeitos (Etapa 5, primeira parte)</h3>
    <p class="note">Sem contorno e bem claros, para acenderem na tela. O violeta fica só para o arcano. São só desenhos:
      não mudam nenhuma regra do combate. Use os botões "Efeito" acima para ver cada um na cena.</p>
    <div class="gallery" data-fx3></div>
    <h3>Tela de batalha do jogo (Etapas 5 e 6)</h3>
    <p class="note">Esta é a <strong>mesma tela de batalha do jogo</strong>, com um save temporário que não mexe no seu.
      Dentro da cena: barrinha de vida sobre cada um, números de dano e cura, seta no alvo (toque num inimigo
      para escolher). Embaixo: ordem dos turnos, vida e mana, ações e relato. Para mostrar os botões, o mago daqui já tem as 3 técnicas.</p>
    <div data-battle-preview></div>
    <h3>Peças da interface</h3>
    <div class="ui-parts" data-ui-parts></div>
    <h3>Bosque completo (Etapa 4: os 4 trechos)</h3>
    <p class="note">Cada trecho tem um desenho próprio; de uma fase para a outra mudam só os detalhes pequenos
      (flores, pedras, cipós, poças). O caminho onde se luta fica sempre livre. Clique numa fase para usá-la na cena de combate.</p>
    <div class="zones" data-zones3></div>
    <h3>Guardados para os próximos níveis</h3>
    <p class="note">As mesmas poses e animações, com roupas mais elaboradas. Não aparecem no nível 1.</p>
    <h3>Túnica lisa e vara reta (mais polida)</h3>
    <div class="gallery" data-gallery3-plain></div>
    <h3>Trapos, chapéu de pano e galho bruto</h3>
    <div class="gallery" data-gallery3-rags></div>
    <h3>Manto e cajado de cristal</h3>
    <div class="gallery" data-gallery3-robe></div>
    <h3>Antes (v2.1) × agora (v3), mesma escala</h3>
    <div class="pair pair--end">
      <figure><div class="stage" data-cmp-old></div><figcaption>v2.1 · ~3 cabeças · ~40 px</figcaption></figure>
      <figure><div class="stage" data-cmp-new></div><figcaption>v3 · Aprendiz · túnica franjada e galho</figcaption></figure>
      <figure><div class="stage" data-cmp-slime></div><figcaption>Slime natural (só parado, por enquanto)</figcaption></figure>
    </div>
    <h3>Paleta (rampas do escuro ao claro)</h3>
    <div data-palette3></div>
    <h3>Folhas (spritesheets) para o jogo</h3>
    <div class="sheets" data-sheets3></div>
  </section>

  <p class="eyebrow divider">Abaixo: estilo anterior (v2.1), substituído pela v3 em 14/12/2026. Fica só para comparação.</p>

  <section class="block">
    <h2>Cena de combate</h2>
    <div class="scene-wrap"><canvas class="px" data-scene></canvas></div>
    <div class="row">
      <button type="button" data-walk>Andar</button>
      <button type="button" data-attack>Golpe</button>
      <button type="button" data-spell>Magia</button>
      <button type="button" data-defend>Defender</button>
      <button type="button" data-slime-attack>Slime ataca</button>
      <button type="button" data-victory>Vitória</button>
      <button type="button" data-death>Derrota</button>
      <button type="button" class="ghost" data-pause>Pausar</button>
    </div>
  </section>

  <section class="block">
    <h2>O mago · nível 1 (Aprendiz)</h2>
    <p class="note">Cabelo curto e escuro, sem barba, óculos, pele morena. Visto de lado, virado para a direita.
      Quadro de ${MAGE_FRAME.width}×${MAGE_FRAME.height}; o mago mede cerca de 40 pixels com o chapéu (~3 cabeças).</p>
    <div class="gallery" data-gallery></div>
    <div class="row">
      <label class="check"><input type="checkbox" data-grid /> Mostrar grade de pixels e ponto de origem (pés)</label>
      <label class="check"><input type="checkbox" data-onion /> Sobrepor o quadro anterior (conferir se o desenho "treme")</label>
    </div>
    <h3>Quadro a quadro</h3>
    <div data-strips></div>
    <h3>Camadas (sistema modular)</h3>
    <p class="note">Cada peça é desenhada separada, nas mesmas poses. Trocar o chapéu, o manto ou o cajado
      num nível novo não exige redesenhar as animações.</p>
    <div class="layers" data-layers></div>
  </section>

  <section class="block">
    <h2>Inimigos do Bosque</h2>
    <p class="note">Quadro de ${ENEMY_FRAME.width}×${ENEMY_FRAME.height}, virados para a esquerda. Toque num inimigo para ver o quadro de dano.</p>
    <div class="foes" data-foes></div>
  </section>

  <section class="block">
    <h2>Atual × proposta</h2>
    <p class="note">À esquerda, a arte que está no jogo hoje (de frente). À direita, a proposta (de lado, para o combate lateral). Mesma escala.</p>
    <div class="compare" data-compare></div>
  </section>

  <section class="block">
    <h2>Paleta</h2>
    <p class="note">${PALETTE_COLORS.size} cores, em rampas do claro ao escuro. Sombras mudam de matiz (roxo/azul), brilhos esquentam. Quanto mais longe no cenário, mais azul e apagado.</p>
    <div data-palette></div>
  </section>

  <section class="block">
    <h2>Regras do estilo</h2>
    <table class="spec">
      <tr><th>Tamanhos</th><td>Mago: quadro 72×56, ~40 px de altura com o chapéu. Inimigos comuns: quadro 32×32. Chefes: quadro 64×64 (a definir). Cenário de combate: 200×112.</td></tr>
      <tr><th>Proporção</th><td>Mago com ~3 cabeças de altura (sem contar o chapéu): heroico, com espaço para capa e evoluções, sem parecer infantil. Inimigos comuns menores que o mago; chefes maiores e com silhueta própria.</td></tr>
      <tr><th>Contorno</th><td>Contorno externo de 1 pixel na cor <code>${P.outline}</code> (roxo quase preto, nunca preto puro). Linhas internas usam a sombra da própria cor. Efeitos mágicos e brilhos ficam sem contorno.</td></tr>
      <tr><th>Luz</th><td>Luz de cima e um pouco da direita. Sombra = descer um tom na rampa, puxando para o roxo/azul. Brilho = subir um tom, puxando para o quente. Sem degradê suave.</td></tr>
      <tr><th>Detalhe</th><td>Cada personagem com no máximo 3 tons por material. Detalhes que contam história (remendo no manto, folha no cajado, orelha rasgada do rato).</td></tr>
      <tr><th>Origem</th><td>Centro dos pés. Mago: x 36, y 53. Inimigos: x 16, y 31. Todos os quadros de uma animação têm o mesmo tamanho e a mesma origem.</td></tr>
      <tr><th>Ampliação</th><td>Sempre em múltiplos inteiros (2×, 3×, 4×) e "vizinho mais próximo" (sem suavizar).</td></tr>
      <tr><th>Folhas</th><td>Uma tira horizontal por animação + dados (tamanho do quadro, tempos, origem). Nome: <code>personagem_variante_acao</code>.</td></tr>
    </table>
    <h3>Folhas desta demonstração</h3>
    <div class="sheets" data-sheets></div>
  </section>
`;

const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

// ------------------------------------------------------------------ amostra v3

const M3_ALL = mage3Animations();
const m3 = (action: string): Animation => M3_ALL.find((a) => a.name.endsWith(`_${action}`))!;
const V3 = { mage: m3('idle'), slime: slime3Idle() };
const FOES3 = {
  slime: slime3Animations(),
  rat: rat3Animations(),
  mushroom: mushroom3Animations(),
  plant: plant3Animations(),
  twig: twig3Animations(),
};
type FoeKind = keyof typeof FOES3;
/** Projéteis dos inimigos fixos (os que não andam até o mago). */
const FOE_SHOTS: Partial<Record<FoeKind, EnemyProjectile>> = { mushroom: mushroom3Spores(), plant: plant3Seed() };
const FOE_HIT: Record<FoeKind, number> = {
  slime: SLIME3_ATTACK_HIT_FRAME,
  rat: RAT3_ATTACK_HIT_FRAME,
  mushroom: MUSHROOM3_ATTACK_HIT_FRAME,
  plant: PLANT3_ATTACK_HIT_FRAME,
  twig: TWIG3_ATTACK_HIT_FRAME,
};
{
  const canvas = q<HTMLCanvasElement>('[data-scene3]');
  canvas.width = FOREST3_SIZE.width;
  canvas.height = FOREST3_SIZE.height;
  const ctx = canvas.getContext('2d')!;
  let bg3 = bosquePhase(7);
  const fit = () => {
    const avail = Math.min(q('.block--new .scene-wrap').clientWidth, 1000);
    const scale = Math.max(1, Math.floor(avail / FOREST3_SIZE.width));
    canvas.style.width = `${FOREST3_SIZE.width * scale}px`;
    canvas.style.height = `${FOREST3_SIZE.height * scale}px`;
  };
  fit();
  window.addEventListener('resize', fit);

  interface Actor3 { p: Player; x: number; dx: number; ox: number; oy: number; r: number; idle: Animation }
  const mage: Actor3 = { p: player(V3.mage), x: 92, dx: 0, ox: MAGE3_FRAME.originX, oy: MAGE3_FRAME.originY, r: 9, idle: V3.mage };
  let foeKind: FoeKind = 'slime';
  const foe: Actor3 = { p: player(FOES3.slime[0]), x: 214, dx: 0, ox: ENEMY3_FRAME.originX, oy: ENEMY3_FRAME.originY, r: 12, idle: FOES3.slime[0] };
  const actors = [mage, foe];
  const bgImg = ctx.createImageData(FOREST3_SIZE.width, FOREST3_SIZE.height);
  /** Troca o cenário da cena (fase 1 a 12) e refaz as sombras no chão. */
  const setPhase = (phase: number) => {
    bg3 = bosquePhase(phase);
    // Sombra no chão: escurece dois passos na rampa (fica dentro da paleta)
    const withShadows = bg3.crop(0, 0, bg3.width, bg3.height);
    for (const a of actors) {
      for (let dx = -a.r; dx <= a.r; dx++) {
        for (const dy of Math.abs(dx) < a.r - 2 ? [0, 1] : [0]) {
          const here = withShadows.get(a.x + dx, GROUND3_Y + dy);
          if (here) withShadows.set(a.x + dx, GROUND3_Y + dy, darken(here, 2));
        }
      }
    }
    paint(bgImg, withShadows);
    root.querySelectorAll<HTMLElement>('[data-phase3]').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.phase3) === phase));
  };
  {
    const row = q('[data-phases3]');
    for (let ph = 1; ph <= 12; ph++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost';
      b.dataset.phase3 = String(ph);
      b.textContent = String(ph);
      b.title = FOREST_ZONES.find((z) => z.phases.includes(ph))!.name;
      b.addEventListener('click', () => setPhase(ph));
      row.append(b);
    }
    stage(q('[data-tower3]'), towerAnimation(), 2);
    const letterCv = toCanvas(letterParchment(), 3);
    letterCv.classList.add('px');
    q('[data-letter3]').append(letterCv);
    const zonesEl = q('[data-zones3]');
    for (const zone of FOREST_ZONES) {
      const fig = document.createElement('figure');
      fig.className = 'zone';
      const big = toCanvas(bosqueZone(zone.id, zone.phases[0]), 1);
      big.classList.add('px', 'zone__big');
      fig.append(big);
      const range = zone.phases.length > 1 ? `fases ${zone.phases[0]}–${zone.phases[zone.phases.length - 1]}` : `fase ${zone.phases[0]}`;
      fig.insertAdjacentHTML('beforeend', `<figcaption><strong>${zone.name}</strong> · ${range}</figcaption>`);
      const thumbs = document.createElement('div');
      thumbs.className = 'zone__thumbs';
      for (const ph of zone.phases) {
        const t = toCanvas(bosquePhase(ph), 1);
        t.classList.add('px');
        t.dataset.phase3 = String(ph);
        t.title = `Usar a fase ${ph} na cena`;
        t.addEventListener('click', () => (setPhase(ph), q('[data-scene3]').scrollIntoView({ behavior: 'smooth', block: 'center' })));
        const cap = document.createElement('figure');
        cap.append(t);
        cap.insertAdjacentHTML('beforeend', `<figcaption>Fase ${ph}</figcaption>`);
        thumbs.append(cap);
      }
      fig.append(thumbs);
      zonesEl.append(fig);
    }
  }
  setPhase(7);

  const shot = { on: false, x: 0, y: 0, to: 0, done: () => {} };
  /** Efeitos tocando na cena (cada um com seu player, preso num ponto). */
  const fxs: { p: Player; x: number; y: number }[] = [];
  const playFx = (id: Effect3Id, x: number, y: number, onFrame?: (i: number) => void) => {
    const item = { p: new Player(effect3(id)), x, y };
    fxs.push(item);
    item.p.play(item.p.anim, () => fxs.splice(fxs.indexOf(item), 1), onFrame);
  };
  const projectile = new Player(effect3('projectile'));
  /** Projétil de inimigo fixo: voa para a esquerda até o mago. */
  const foeShot = { on: false, x: 0, y: 0, to: 0, t: 0, frames: [] as PixelCanvas[], done: () => {} };

  renderers.push(() => {
    const img = new ImageData(new Uint8ClampedArray(bgImg.data), bgImg.width, bgImg.height);
    for (const a of actors) paint(img, a.p.canvas, a.x + a.dx - a.ox, GROUND3_Y - a.oy);
    if (shot.on) paint(img, projectile.canvas, Math.round(shot.x) - projectile.anim.originX, shot.y - projectile.anim.originY);
    for (const f of fxs) paint(img, f.p.canvas, f.x - f.p.anim.originX, f.y - f.p.anim.originY);
    if (foeShot.on) paint(img, foeShot.frames[Math.floor(foeShot.t / 120) % foeShot.frames.length], Math.round(foeShot.x), foeShot.y);
    ctx.putImageData(img, 0, 0);
  });

  const moves: ((dt: number) => boolean)[] = [];
  let lastT = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(100, now - lastT);
    lastT = now;
    if (!paused) {
      for (let i = moves.length - 1; i >= 0; i--) if (!moves[i](dt)) moves.splice(i, 1);
      for (const f of [...fxs]) f.p.tick(dt);
      if (shot.on) projectile.tick(dt);
      if (foeShot.on) {
        foeShot.t += dt;
        foeShot.x -= dt * 0.16;
        if (foeShot.x <= foeShot.to) {
          foeShot.on = false;
          foeShot.done();
        }
      }
      if (shot.on) {
        shot.x += dt * 0.2;
        if (shot.x >= shot.to) {
          shot.on = false;
          shot.done();
        }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /** Desliza um personagem até um deslocamento, em ms (é o jogo que move o sprite). */
  const slide = (a: Actor3, to: number, ms: number, then: () => void) => {
    const from = a.dx;
    let t = 0;
    moves.push((dt) => {
      t += dt;
      a.dx = Math.round(from + (to - from) * Math.min(1, t / ms));
      if (t < ms) return true;
      then();
      return false;
    });
  };
  const flash3 = (a: Actor3) => {
    a.p.override = flash(a.p.canvas, c3('ink', 1), c3('sun', 2));
    setTimeout(() => (a.p.override = null), 90);
  };
  const foeAnim = (i: number) => FOES3[foeKind][i];
  const foeHurt = () => {
    flash3(foe);
    foe.p.play(foeAnim(2), () => foe.p.play(foe.idle));
  };
  /**
   * Ataque do inimigo. Os que andam chegam perto do mago, atacam e voltam.
   * Os fixos (enraizados) atacam do lugar: soltam o projétil no quadro de ataque
   * e o dano acontece quando ele chega no mago.
   */
  const foeAttack = (onStart: () => void, onHit: () => void, onEnd: () => void) => {
    const proj = FOE_SHOTS[foeKind];
    if (ENEMY3_FIXED.has(foeKind) && proj) {
      let pending = 2; // fim da animação + chegada do projétil
      const finish = () => --pending === 0 && onEnd();
      foe.p.play(
        foeAnim(1),
        () => (foe.p.play(foe.idle), finish()),
        (i) => {
          if (i !== FOE_HIT[foeKind]) return;
          const { width, height } = proj.frames[0];
          Object.assign(foeShot, {
            on: true,
            t: 0,
            frames: proj.frames,
            x: foe.x + proj.fromX - width / 2,
            y: GROUND3_Y + proj.fromY - Math.floor(height / 2),
            to: mage.x + 4,
            done: () => (onHit(), finish()),
          });
          // a defesa sobe quando o projétil já está a caminho
          onStart();
        },
      );
      return;
    }
    slide(foe, mage.x + 62 - foe.x, 280, () => {
      onStart();
      foe.p.play(
        foeAnim(1),
        () => slide(foe, 0, 320, () => {
          foe.p.play(foe.idle);
          onEnd();
        }),
        (i) => i === FOE_HIT[foeKind] && onHit(),
      );
    });
  };

  let busy = false;
  const done = () => (busy = false);
  const back = () => {
    mage.p.play(mage.idle);
    done();
  };
  const actions: Record<string, () => void> = {
    walk() {
      mage.dx = -40;
      mage.p.play(m3('walk'));
      slide(mage, 0, 1300, back);
    },
    attack() {
      mage.p.play(m3('attack'), back, (i) => {
        if (i !== MAGE3_ATTACK_HIT_FRAME) return;
        foeHurt();
        playFx('impact', foe.x + foe.dx - 8, GROUND3_Y - 10);
      });
    },
    spell() {
      mage.p.play(m3('charge'));
      setTimeout(() => {
        mage.p.play(m3('cast'), () => mage.p.play(mage.idle), (i) => {
          if (i !== MAGE3_CAST_RELEASE_FRAME) return;
          Object.assign(shot, {
            on: true,
            x: mage.x + 30,
            y: GROUND3_Y - 40,
            to: foe.x - 10,
            done: () => (foeHurt(), playFx('impact', foe.x - 8, GROUND3_Y - 12), done()),
          });
        });
      }, 960);
    },
    defend() {
      foeAttack(() => mage.p.play(m3('defend'), () => mage.p.play(mage.idle)), () => undefined, done);
    },
    hurt() {
      foeAttack(() => undefined, () => (flash3(mage), mage.p.play(m3('hurt'), () => mage.p.play(mage.idle))), done);
    },
    victory() {
      mage.p.play(m3('victory'), () => setTimeout(back, 900));
    },
    death() {
      mage.p.play(m3('death'), () => setTimeout(back, 1400));
    },
    foeDeath() {
      flash3(foe);
      foe.p.play(foeAnim(3), () => setTimeout(() => (foe.p.play(foe.idle), done()), 1400));
    },
  };
  /** Mago prepara e lança; o efeito aparece no inimigo (ou no próprio mago). */
  const castFx = (id: Effect3Id) => {
    if (id === 'projectile') return actions.spell();
    if (id === 'impact') return actions.attack();
    if (id === 'shield') {
      // Escudo mágico: o mago prepara a magia (a barreira violeta do "Defender" é outra coisa)
      mage.p.play(m3('charge'));
      playFx('shield', mage.x, GROUND3_Y, (i) => i === 5 && setTimeout(back, 90));
      return;
    }
    if (id === 'heal') {
      mage.p.play(m3('charge'));
      playFx('heal', mage.x, GROUND3_Y, (i) => i === 5 && back());
      return;
    }
    mage.p.play(m3('cast'), () => mage.p.play(mage.idle), (i) => {
      if (i !== MAGE3_CAST_RELEASE_FRAME) return;
      playFx(id, foe.x + foe.dx, GROUND3_Y, (k) => k === 2 && foeHurt());
      setTimeout(done, 900);
    });
  };
  {
    const row = q('[data-fxbtns3]');
    for (const e of EFFECTS3) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost';
      b.textContent = e.name;
      b.addEventListener('click', () => {
        if (busy) return;
        busy = true;
        castFx(e.id);
      });
      row.append(b);
    }
  }
  root.querySelectorAll<HTMLButtonElement>('[data-v3]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      actions[btn.dataset.v3!]();
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-foe3]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (busy) return;
      foeKind = btn.dataset.foe3 as FoeKind;
      foe.idle = foeAnim(0);
      foe.p.play(foe.idle);
      root.querySelectorAll('[data-foe3]').forEach((b) => b.classList.toggle('is-on', b === btn));
    }),
  );
  q('[data-pause3]').addEventListener('click', togglePause);

  q('[data-palette3]').innerHTML = PALETTE_V3_GROUPS.map(
    (grp) => `
    <div class="pal">
      <p class="pal__name">${grp.name}</p>
      <div class="pal__row">${RAMPS[grp.ramp].map((col) => `<span class="sw" style="--c:${col}"><i></i><code>${col}</code></span>`).join('')}</div>
    </div>`,
  ).join('');
}

// ------------------------------------------------------------------ cena

const forest = beginnerForest();
const sceneCanvas = q<HTMLCanvasElement>('[data-scene]');
sceneCanvas.width = FOREST_SIZE.width;
sceneCanvas.height = FOREST_SIZE.height;
const sceneCtx = sceneCanvas.getContext('2d')!;
const bg = sceneCtx.createImageData(FOREST_SIZE.width, FOREST_SIZE.height);
paint(bg, forest);

function fitScene(): void {
  const avail = Math.min(q('.scene-wrap').clientWidth, 1000);
  const scale = Math.max(2, Math.floor(avail / FOREST_SIZE.width));
  sceneCanvas.style.width = `${FOREST_SIZE.width * scale}px`;
  sceneCanvas.style.height = `${FOREST_SIZE.height * scale}px`;
}
fitScene();
window.addEventListener('resize', fitScene);

interface Actor {
  p: Player;
  x: number;
  dx: number;
  originX: number;
  originY: number;
  shadow: number;
  idle: Animation;
}

const mage: Actor = { p: player(ANIMS.mageIdle), x: 44, dx: 0, originX: MAGE_FRAME.originX, originY: MAGE_FRAME.originY, shadow: 7, idle: ANIMS.mageIdle };
const slime: Actor = { p: player(ANIMS.slimeIdle), x: 112, dx: 0, originX: 16, originY: 31, shadow: 9, idle: ANIMS.slimeIdle };
const rat: Actor = { p: player(ANIMS.ratIdle), x: 144, dx: 0, originX: 16, originY: 31, shadow: 10, idle: ANIMS.ratIdle };
const mush: Actor = { p: player(ANIMS.mushroomIdle), x: 176, dx: 0, originX: 16, originY: 31, shadow: 7, idle: ANIMS.mushroomIdle };
const actors = [mage, slime, rat, mush];

function shadow(img: ImageData, cx: number, y: number, r: number): void {
  for (let x = cx - r; x <= cx + r; x++) {
    for (const yy of Math.abs(x - cx) < r - 1 ? [y, y + 1] : [y]) {
      const i = (yy * img.width + x) * 4;
      img.data[i] = Math.round(img.data[i] * 0.62);
      img.data[i + 1] = Math.round(img.data[i + 1] * 0.62);
      img.data[i + 2] = Math.round(img.data[i + 2] * 0.7);
    }
  }
}

/** Projétil da magia (orbe arcana), desenhado com a paleta. */
const orb = new PixelCanvas(9, 7)
  .stamp(['..aaa....', '.aAWAa...', 'aAWWWAaa.', '.aAWAa..a', '..aaa....'], { a: P.arcane, A: P.arcaneHi, W: P.white }, 0, 1)
  .outline(P.outline);
const shots: { x: number; y: number; to: number; done: () => void }[] = [];

renderers.push(() => {
  const img = new ImageData(new Uint8ClampedArray(bg.data), bg.width, bg.height);
  for (const a of actors) shadow(img, a.x + a.dx, GROUND_Y, a.shadow);
  for (const a of actors) paint(img, a.p.canvas, a.x + a.dx - a.originX, GROUND_Y - a.originY);
  for (const sh of shots) paint(img, orb, Math.round(sh.x), sh.y);
  sceneCtx.putImageData(img, 0, 0);
});

/** Move as coisas da cena que não são quadros (projétil, deslocamento ao andar). */
const tweens: ((dt: number) => boolean)[] = [];
let lastTween = performance.now();
(function tweenLoop(now: number) {
  const dt = Math.min(100, now - lastTween);
  lastTween = now;
  if (!paused) {
    for (let i = tweens.length - 1; i >= 0; i--) if (!tweens[i](dt)) tweens.splice(i, 1);
    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      sh.x += dt * 0.16;
      if (sh.x >= sh.to) {
        shots.splice(i, 1);
        sh.done();
      }
    }
  }
  requestAnimationFrame(tweenLoop);
})(lastTween);

function hurt(a: Actor, push: number): void {
  const base = a.p.canvas;
  a.p.override = hurtFrame(base);
  a.dx = push;
  setTimeout(() => (a.p.override = null), 110);
  setTimeout(() => (a.p.override = hurtFrame(base)), 170);
  setTimeout(() => {
    a.p.override = null;
    a.dx = 0;
  }, 260);
}

let busy = false;
const backToIdle = () => {
  mage.p.play(mage.idle);
  busy = false;
};

q('[data-walk]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.dx = -28;
  mage.p.play(M.walk);
  tweens.push((dt) => {
    mage.dx = Math.min(0, mage.dx + dt * 0.022);
    if (mage.dx < 0) return true;
    backToIdle();
    return false;
  });
});

q('[data-spell]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.p.play(M.charge);
  setTimeout(() => {
    mage.p.play(M.cast, backToIdle, (i) => {
      if (i === MAGE_CAST_RELEASE_FRAME) {
        shots.push({ x: mage.x + 24, y: GROUND_Y - 22, to: slime.x - 12, done: () => hurt(slime, 3) });
      }
    });
  }, totalMs(M.charge) * 2);
});

q('[data-defend]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.p.play(M.defend, backToIdle);
  setTimeout(() => {
    slime.p.play(ANIMS.slimeAttack, () => slime.p.play(slime.idle));
  }, 40);
});

q('[data-victory]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.p.play(M.victory, () => setTimeout(backToIdle, 900));
});

q('[data-death]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.p.play(M.death, () => setTimeout(backToIdle, 1400));
});

q('[data-attack]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  mage.p.play(
    ANIMS.mageAttack,
    () => {
      mage.p.play(mage.idle);
      busy = false;
    },
    (i) => {
      if (i === MAGE_ATTACK_HIT_FRAME) hurt(slime, 2);
    },
  );
});
q('[data-slime-attack]').addEventListener('click', () => {
  if (busy) return;
  busy = true;
  slime.p.play(
    ANIMS.slimeAttack,
    () => {
      slime.p.play(slime.idle);
      busy = false;
    },
    (i) => {
      if (i === 2) {
        mage.p.play(M.hurt, () => mage.p.play(mage.idle));
        mage.p.override = flash(M.hurt.frames[0].canvas, P.outline, P.white);
        setTimeout(() => (mage.p.override = null), 90);
      }
    },
  );
});
q('[data-pause]').addEventListener('click', togglePause);
/** Os dois botões de pausa controlam o mesmo relógio e mostram o mesmo texto. */
function togglePause(): void {
  paused = !paused;
  root.querySelectorAll<HTMLButtonElement>('[data-pause], [data-pause3]').forEach((btn) => (btn.textContent = paused ? 'Continuar' : 'Pausar'));
}

// ------------------------------------------------------------------ mago grande

function stage(el: HTMLElement, anim: Animation, scale: number): void {
  const p = player(anim);
  // Animações que não repetem: tocam, seguram o último quadro e recomeçam.
  if (!anim.loop) {
    const again = () => setTimeout(() => p.play(anim, again), 900);
    p.play(anim, again);
  }
  const ghost = toCanvas(anim.frames[0].canvas, scale);
  ghost.classList.add('px', 'onion');
  el.append(ghost);
  let ghostShown = -1;
  renderers.push(() => {
    if (!root.classList.contains('show-onion')) return;
    const prev = (p.index - 1 + anim.frames.length) % anim.frames.length;
    if (prev !== ghostShown) {
      ghostShown = prev;
      draw(ghost, anim.frames[prev].canvas);
    }
  });
  const c = toCanvas(anim.frames[0].canvas, scale);
  c.classList.add('px');
  const marker = document.createElement('span');
  marker.className = 'origin';
  marker.style.left = `${anim.originX * scale}px`;
  marker.style.top = `${anim.originY * scale}px`;
  el.style.setProperty('--s', `${scale}px`);
  el.style.width = `${anim.frameWidth * scale}px`;
  el.style.height = `${anim.frameHeight * scale}px`;
  el.append(c, marker);
  let shown: PixelCanvas | null = null;
  renderers.push(() => {
    if (p.canvas !== shown) {
      shown = p.canvas;
      draw(c, shown);
    }
  });
}

const seconds = (ms: number) => (ms / 1000).toFixed(2).replace('.', ',');
const NOTES: Record<string, string> = {
  attack: `dano no quadro ${MAGE_ATTACK_HIT_FRAME + 1}`,
  cast: `a magia sai no quadro ${MAGE_CAST_RELEASE_FRAME + 1}`,
  hurt: 'o jogo pisca branco por cima',
  death: 'fica caído no último quadro',
  victory: 'fica comemorando no último quadro',
  walk: 'anda no lugar; o jogo move o sprite',
};
const gallery = q('[data-gallery]');
for (const anim of MAGE_ALL) {
  const action = anim.name.split('_')[2];
  const fig = document.createElement('figure');
  const st = document.createElement('div');
  st.className = 'stage';
  fig.append(st);
  stage(st, anim, 3);
  const extra = NOTES[action] ? ` · ${NOTES[action]}` : '';
  fig.insertAdjacentHTML(
    'beforeend',
    `<figcaption><strong>${anim.label}</strong><br>${anim.frames.length} quadros · ${seconds(totalMs(anim))} s${anim.loop ? ' em loop' : ''}${extra}</figcaption>`,
  );
  gallery.append(fig);
}
const gallery3 = q('[data-gallery3]');
const galleryRobe = q('[data-gallery3-robe]');
const galleryRags = q('[data-gallery3-rags]');
const galleryPlain = q('[data-gallery3-plain]');
for (const anim of [...M3_ALL, ...mage3Animations('simples'), ...mage3Animations('trapos'), ...mage3Animations('manto')]) {
  const action = anim.name.split('_')[2];
  const fig = document.createElement('figure');
  const st = document.createElement('div');
  st.className = 'stage';
  fig.append(st);
  stage(st, anim, 2);
  const extra = NOTES[action] ? ` · ${NOTES[action]}` : '';
  fig.insertAdjacentHTML(
    'beforeend',
    `<figcaption><strong>${anim.label}</strong><br>${anim.frames.length} quadros · ${seconds(totalMs(anim))} s${anim.loop ? ' em loop' : ''}${extra}</figcaption>`,
  );
  const look = anim.name.split('_')[1];
  ({ adept: galleryRobe, tattered: galleryRags, plain: galleryPlain }[look] ?? gallery3).append(fig);
}
stage(q('[data-cmp-old]'), ANIMS.mageIdle, 4);
stage(q('[data-cmp-new]'), V3.mage, 4);
stage(q('[data-cmp-slime]'), V3.slime, 4);
const syncToggles = (cls: string, on: boolean) => {
  root.classList.toggle(cls, on);
  root.querySelectorAll<HTMLInputElement>(`[data-toggle="${cls}"]`).forEach((i) => (i.checked = on));
};
root.querySelectorAll<HTMLInputElement>('[data-toggle]').forEach((i) => i.addEventListener('change', () => syncToggles(i.dataset.toggle!, i.checked)));
q<HTMLInputElement>('[data-grid]').addEventListener('change', (e) => syncToggles('show-grid', (e.target as HTMLInputElement).checked));
q<HTMLInputElement>('[data-onion]').addEventListener('change', (e) => syncToggles('show-onion', (e.target as HTMLInputElement).checked));

function strip(anim: Animation, scale: number): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'strip';
  wrap.innerHTML = `<p class="strip__name"><code>${anim.name}</code> · ${anim.label}</p>`;
  const row = document.createElement('div');
  row.className = 'strip__row';
  anim.frames.forEach((f, i) => {
    const fig = document.createElement('figure');
    const c = toCanvas(f.canvas, scale);
    c.classList.add('px', 'frame');
    fig.append(c);
    fig.insertAdjacentHTML('beforeend', `<figcaption>${i + 1} · ${f.ms} ms</figcaption>`);
    row.append(fig);
  });
  wrap.append(row);
  return wrap;
}
q('[data-strips]').append(...MAGE_ALL.map((a) => strip(a, 2)));
q('[data-strips3]').append(...M3_ALL.map((a) => strip(a, 2)));
q('[data-foe-strips3]').append(...Object.values(FOES3).flat().map((a) => strip(a, 3)));
{
  const foesGallery = q('[data-foes3]');
  for (const [kind, anims] of Object.entries(FOES3) as [FoeKind, Animation[]][]) {
    anims.forEach((anim, i) => {
      const fig = document.createElement('figure');
      const st = document.createElement('div');
      st.className = 'stage';
      fig.append(st);
      stage(st, anim, 3);
      const extra = i === 1 ? ` · acerta no quadro ${FOE_HIT[kind] + 1}` : i === 3 ? ' · fica no último quadro' : '';
      fig.insertAdjacentHTML(
        'beforeend',
        `<figcaption><strong>${anim.label}</strong><br>${anim.frames.length} quadros · ${seconds(totalMs(anim))} s${anim.loop ? ' em loop' : ''}${extra}</figcaption>`,
      );
      foesGallery.append(fig);
    });
  }
}

const layerNames = [
  ['corpo', 'Corpo e rosto'],
  ['cabelo', 'Cabelo curto'],
  ['oculos', 'Óculos'],
  ['manto', 'Manto do aprendiz'],
  ['chapeu', 'Chapéu do aprendiz'],
  ['cajado', 'Cajado de galho'],
] as const;
const layersEl = q('[data-layers]');
for (const [id, label] of layerNames) {
  const fig = document.createElement('figure');
  const c = toCanvas(drawMageLayer(id, APPRENTICE), 3);
  c.classList.add('px', 'frame');
  fig.append(c);
  fig.insertAdjacentHTML('beforeend', `<figcaption>${label}</figcaption>`);
  layersEl.append(fig);
}
{
  const fig = document.createElement('figure');
  const c = toCanvas(ANIMS.mageIdle.frames[0].canvas, 3);
  c.classList.add('px', 'frame', 'frame--total');
  fig.append(c);
  fig.insertAdjacentHTML('beforeend', `<figcaption>= Mago montado</figcaption>`);
  layersEl.append(fig);
}

// ------------------------------------------------------------------ inimigos

const foesEl = q('[data-foes]');
const foeInfo: [Animation, string, string][] = [
  [ANIMS.slimeIdle, 'Slime', 'Gelatina do bosque com uma folha engolida boiando dentro. Achata e estica ao respirar.'],
  [ANIMS.ratIdle, 'Rato Selvagem', 'Pequeno e arisco: orelha rasgada, rabo comprido, focinho que fareja.'],
  [ANIMS.mushroomIdle, 'Cogumelo Selvagem', 'Chapéu com verrugas e musgo, cara emburrada no pé e raízes no lugar das pernas.'],
];
for (const [anim, name, text] of foeInfo) {
  const card = document.createElement('article');
  card.className = 'foe';
  const st = document.createElement('button');
  st.type = 'button';
  st.className = 'stage stage--foe';
  st.setAttribute('aria-label', `Mostrar dano: ${name}`);
  card.append(st);
  card.insertAdjacentHTML('beforeend', `<h3>${name}</h3><p class="note">${text}</p><p class="tiny"><code>${anim.name}</code> · ${anim.frames.length} quadros</p>`);
  foesEl.append(card);
  stage(st, anim, 6);
  const p = players[players.length - 1];
  st.addEventListener('click', () => {
    const base = p.canvas;
    p.override = hurtFrame(base);
    setTimeout(() => (p.override = null), 120);
    setTimeout(() => (p.override = hurtFrame(base)), 190);
    setTimeout(() => (p.override = null), 300);
  });
}

// ------------------------------------------------------------------ atual × proposta

const compareEl = q('[data-compare]');
const pairs: [PixelCanvas, PixelCanvas, string][] = [
  [mageSprite(), ANIMS.mageIdle.frames[0].canvas, 'Mago'],
  [slimeSprite(), ANIMS.slimeIdle.frames[0].canvas, 'Slime'],
  [ratSprite(), ANIMS.ratIdle.frames[0].canvas, 'Rato'],
];
for (const [old, neu, label] of pairs) {
  const fig = document.createElement('figure');
  fig.className = 'cmp';
  const a = toCanvas(old, 3);
  const b = toCanvas(neu, 3);
  a.classList.add('px');
  b.classList.add('px');
  const row = document.createElement('div');
  row.className = 'cmp__row';
  row.append(a, b);
  fig.append(row);
  fig.insertAdjacentHTML('beforeend', `<figcaption>${label}: atual → proposta</figcaption>`);
  compareEl.append(fig);
}

// ------------------------------------------------------------------ paleta e folhas

q('[data-palette]').innerHTML = PALETTE_GROUPS.map(
  (grp) => `
  <div class="pal">
    <p class="pal__name">${grp.name}</p>
    <div class="pal__row">${grp.keys
      .map((k) => `<span class="sw" style="--c:${P[k]}" title="${k}"><i></i><code>${P[k]}</code></span>`)
      .join('')}</div>
  </div>`,
).join('');

function sheetItem(anim: Animation): HTMLElement {
  const sheet = toSheet(anim);
  const info = sheetInfo(anim);
  const item = document.createElement('div');
  item.className = 'sheet';
  const cv = toCanvas(sheet, 1);
  cv.classList.add('px', 'frame');
  item.append(cv);
  item.insertAdjacentHTML(
    'beforeend',
    `<p class="tiny"><code>${info.image}</code> · ${sheet.width}×${sheet.height} · ${info.frames} quadros de ${info.frameWidth}×${info.frameHeight} ·
      tempos ${info.durationsMs.join('/')} ms · origem (${info.origin.x}, ${info.origin.y}) ·
      <a download="${info.image}" href="${toPngUrl(sheet)}">baixar PNG</a></p>`,
  );
  return item;
}
{
  const anchorText: Record<string, string> = {
    hit: 'preso no ponto do golpe',
    feet: 'preso nos pés do alvo',
    front: 'nos pés de quem se protege, barreira à frente',
    travel: 'voa da mão até o alvo',
  };
  const fxGallery = q('[data-fx3]');
  effect3Animations().forEach((anim, i) => {
    const fig = document.createElement('figure');
    const st = document.createElement('div');
    st.className = 'stage stage--fx';
    fig.append(st);
    stage(st, anim, 3);
    fig.insertAdjacentHTML(
      'beforeend',
      `<figcaption><strong>${EFFECTS3[i].name}</strong><br>${anim.frames.length} quadros · ${seconds(totalMs(anim))} s${anim.loop ? ' em loop' : ''} · ${anchorText[EFFECTS3[i].anchor]}</figcaption>`,
    );
    fxGallery.append(fig);
  });
}
mountBattlePreview(q('[data-battle-preview]'));
mountOutfitScenePreview();

/**
 * Cena curta da primeira roupa (para aprovação, 15/12/2026): na Clareira, depois do Rei Slime. O recorte
 * é o mesmo das páginas da história (192×108 da cena de 320×180), com a frase embaixo.
 */
function mountOutfitScenePreview(): void {
  const sec = document.createElement('section');
  sec.className = 'block block--new';
  sec.innerHTML = `
    <h2>Cena: o aprendiz estreia os Trapos (aprovada em 15/12/2026)</h2>
    <p class="note">Depois do epílogo do Rei Slime, uma vez só (dá para pular e rever no Diário). Na Clareira, ao lado da poça que
      sobrou do Rei, o aprendiz se abaixa, puxa um pano velho da gosma, some numa nuvem de poeira e reaparece de Trapos, com o
      chapéu de pano; ajeita o chapéu e ergue o galho. ~4,4 s. Usa as poses que o mago já tem; o novo é a poça, o pano e a poeira. <strong>Já está no jogo.</strong></p>
    <canvas data-outfit-scene style="width:100%;max-width:576px;image-rendering:pixelated;display:block;border-radius:6px"></canvas>
    <p class="lead" data-outfit-caption style="opacity:0;transition:opacity .6s;margin-top:.6rem">${OUTFIT_TEXT.trapos.scene}</p>
    <button type="button" class="ghost" data-outfit-replay>Ver de novo</button>`;
  root.querySelector('header.top')!.after(sec);
  const { view, mageX } = OUTFIT_SCENE3_STAGE;
  const cv = sec.querySelector<HTMLCanvasElement>('[data-outfit-scene]')!;
  cv.width = view.w;
  cv.height = view.h;
  const ctx = cv.getContext('2d')!;
  const bgFull = ctx.createImageData(FOREST3_SIZE.width, FOREST3_SIZE.height);
  paint(bgFull, outfitSceneBackdrop3());
  const caption = sec.querySelector<HTMLElement>('[data-outfit-caption]')!;
  const scene = outfitScene3();
  const rest = outfitSceneRest3();
  const pl = player(scene);
  const start = () => {
    caption.style.opacity = '0';
    pl.play(scene, () => {
      pl.play(rest);
      caption.style.opacity = '1';
    });
  };
  start();
  sec.querySelector('[data-outfit-replay]')!.addEventListener('click', start);
  renderers.push(() => {
    const img = new ImageData(new Uint8ClampedArray(bgFull.data), bgFull.width, bgFull.height);
    paint(img, pl.canvas, mageX - OUTFIT_SCENE3_FRAME.originX, GROUND3_Y - OUTFIT_SCENE3_FRAME.originY);
    ctx.putImageData(img, -view.x, -view.y);
  });
}
{
  // Rei Slime na Toca, com o mago; os slimes que ele gera ficam na cena
  const cv = q<HTMLCanvasElement>('[data-king3]');
  cv.width = FOREST3_SIZE.width;
  cv.height = FOREST3_SIZE.height;
  const ctx = cv.getContext('2d')!;
  const bg = bosquePhase(12);
  const KX = 236;
  const MX = 80;
  for (const [x, rr] of [[MX, 9], [KX, 30]] as const) for (let dx = -rr; dx <= rr; dx++) for (const dy of Math.abs(dx) < rr - 2 ? [0, 1] : [0]) {
    const here = bg.get(x + dx, GROUND3_Y + dy);
    if (here) bg.set(x + dx, GROUND3_Y + dy, darken(here, 2));
  }
  const bgImg = ctx.createImageData(cv.width, cv.height);
  paint(bgImg, bg);
  const [kIdle, kAttack, kSummon, kHurt, kDeath] = kingSlime3Animations();
  const kp = player(kIdle);
  const mp = player(V3.mage);
  const slimeIdle3 = slime3Idle();
  const spawned: { p: Player; x: number; to: number }[] = [];
  let kdx = 0;
  let busy = false;
  let dead = false;
  const moves: ((dt: number) => boolean)[] = [];
  const slide = (to: number, ms: number, then: () => void) => {
    const from = kdx;
    let tt = 0;
    moves.push((dt) => {
      tt += dt;
      kdx = Math.round(from + (to - from) * Math.min(1, tt / ms));
      if (tt < ms) return true;
      then();
      return false;
    });
  };
  const blink = (pl: Player) => {
    pl.override = flash(pl.canvas, c3('ink', 1), c3('sun', 2));
    setTimeout(() => (pl.override = null), 90);
  };
  const act = (a: string) => {
    if (a === 'reset') {
      for (const s of spawned) players.splice(players.indexOf(s.p), 1);
      spawned.length = 0;
      kp.play(kIdle);
      mp.play(V3.mage);
      kdx = 0;
      busy = dead = false;
      return;
    }
    if (busy || dead) return;
    busy = true;
    const done = () => {
      kp.play(kIdle);
      busy = false;
    };
    if (a === 'attack') {
      slide(-58, 380, () =>
        kp.play(kAttack, () => slide(0, 420, done), (i) => {
          if (i !== KING3_ATTACK_HIT_FRAME) return;
          blink(mp);
          mp.play(m3('hurt'), () => mp.play(V3.mage));
        }),
      );
    } else if (a === 'summon') {
      if (spawned.length >= 2) {
        busy = false;
        return;
      }
      // Quem já está ali abre espaço
      for (const s of spawned) s.to = s.x - 34;
      kp.play(kSummon, () => {
        const sp = player(slimeIdle3);
        spawned.push({ p: sp, x: KX + KING3_SPAWN_DX, to: KX + KING3_SPAWN_DX });
        done();
      });
    } else if (a === 'hurt') {
      blink(kp);
      kp.play(kHurt, done);
    } else if (a === 'death') {
      dead = true;
      kp.play(kDeath, () => (busy = false));
    }
  };
  root.querySelectorAll<HTMLButtonElement>('[data-king-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.kingAct!)));
  let lastK = performance.now();
  renderers.push(() => {
    const now = performance.now();
    const dt = Math.min(100, now - lastK);
    lastK = now;
    for (let i = moves.length - 1; i >= 0; i--) if (!moves[i](dt)) moves.splice(i, 1);
    for (const s of spawned) if (s.x !== s.to) s.x += Math.sign(s.to - s.x) * Math.min(Math.abs(s.to - s.x), Math.ceil(dt * 0.08));
    const img = new ImageData(new Uint8ClampedArray(bgImg.data), bgImg.width, bgImg.height);
    paint(img, mp.canvas, MX - MAGE3_FRAME.originX, GROUND3_Y - MAGE3_FRAME.originY);
    for (const s of spawned) paint(img, s.p.canvas, s.x - ENEMY3_FRAME.originX, GROUND3_Y - ENEMY3_FRAME.originY);
    paint(img, kp.canvas, KX + kdx - KING3_FRAME.originX, GROUND3_Y - KING3_FRAME.originY);
    ctx.putImageData(img, 0, 0);
  });
  const gal = q('[data-king3-big]');
  for (const anim of [kIdle, kAttack, kSummon, kHurt, kDeath]) {
    const st = document.createElement('div');
    st.className = 'stage';
    const fig = document.createElement('figure');
    fig.append(st);
    fig.insertAdjacentHTML('beforeend', `<figcaption>${anim.label}</figcaption>`);
    gal.append(fig);
    stage(st, anim, 2);
  }
}
{
  // Região 2: a vila enterrada, com o mago e os inimigos da região
  const cv = q<HTMLCanvasElement>('[data-village3]');
  cv.width = FOREST3_SIZE.width;
  cv.height = FOREST3_SIZE.height;
  const ctx = cv.getContext('2d')!;
  const bg = buriedVillage(1);
  const RX = 220;
  const MX = 96;
  // Sombras nos pés
  for (const [x, rr] of [[MX, 9], [RX, 14]] as const) for (let dx = -rr; dx <= rr; dx++) for (const dy of Math.abs(dx) < rr - 2 ? [0, 1] : [0]) {
    const here = bg.get(x + dx, GROUND3_Y + dy);
    if (here) bg.set(x + dx, GROUND3_Y + dy, darken(here, 2));
  }
  const bgImg = ctx.createImageData(cv.width, cv.height);
  paint(bgImg, bg);
  const FOES2: Record<
    string,
    {
      title: string;
      anims: Animation[];
      hit: number;
      shot?: EnemyProjectile;
      heal?: Animation;
      heavy?: { charge: Animation; charged: Animation; strike: Animation; hit: number; wave: EnemyProjectile };
    }
  > = {
    root: { title: 'Raiz Rastejante', anims: crawlingRoot3Animations(), hit: ROOT3_ATTACK_HIT_FRAME },
    cellarRat: { title: 'Rato do Porão', anims: cellarRat3Animations(), hit: CELLAR_RAT3_ATTACK_HIT_FRAME },
    sentinel: { title: 'Sentinela Oca', anims: sentinel3Animations(), hit: SENTINEL3_ATTACK_HIT_FRAME },
    crownLord: { title: 'Dono da Coroa, de armadura ("Derrotar" = a armadura cai e a sombra sai)', anims: crownLord3Animations(), hit: CROWN_LORD3_ATTACK_HIT_FRAME },
    crownShadow: {
      title: 'Sombra do Dono da Coroa (fase 2: ataca de longe; "Golpe forte" = ergue o aro e solta a onda)',
      anims: crownShadow3Animations(),
      hit: CROWN_SHADOW3_ATTACK_HIT_FRAME,
      shot: crownShadow3Bolt(),
      heavy: { charge: crownShadow3Charge(), charged: crownShadow3Charged(), strike: crownShadow3Heavy(), hit: CROWN_SHADOW3_HEAVY_HIT_FRAME, wave: crownShadow3Wave() },
    },
    lantern: { title: 'Fungo-Lanterna', anims: [...lantern3Animations()], hit: LANTERN3_ATTACK_HIT_FRAME, shot: lantern3Spores(), heal: lantern3Heal() },
  };
  // Projétil dos inimigos fixos (esporos do Fungo)
  const shot2 = { on: false, x: 0, y: 0, t: 0, frames: [] as PixelCanvas[], arrive: () => {} };
  let foe = FOES2.root;
  let rDead = false;
  const rp = player(foe.anims[0]);
  const mp = player(V3.mage);
  let rdx = 0;
  let busy = false;
  const moves: ((dt: number) => boolean)[] = [];
  const slide = (to: number, ms: number, then: () => void) => {
    const from = rdx;
    let tt = 0;
    moves.push((dt) => {
      tt += dt;
      rdx = Math.round(from + (to - from) * Math.min(1, tt / ms));
      if (tt < ms) return true;
      then();
      return false;
    });
  };
  const blink = (pl: Player) => {
    pl.override = flash(pl.canvas, c3('ink', 1), c3('sun', 2));
    setTimeout(() => (pl.override = null), 90);
  };
  const act = (a: string) => {
    const [idle, attack, hurt, death] = foe.anims;
    if (a === 'reset') {
      rDead = false;
      rdx = 0;
      moves.length = 0;
      rp.play(idle);
      busy = false;
      return;
    }
    if (busy || rDead) return;
    busy = true;
    const done = () => {
      rp.play(idle);
      busy = false;
    };
    if (a === 'death' && !death) {
      busy = false; // amostra sem derrota
      return;
    }
    if (a === 'heavy') {
      const hv = foe.heavy;
      if (!hv) {
        busy = false;
        return;
      }
      // Aviso: ergue o aro (fica segurando, aceso, ~1,2 s, o "turno" do mago) e depois o golpe forte
      rp.play(hv.charge, () => {
        rp.play(hv.charged);
        setTimeout(() => {
          rp.play(hv.strike, done, (i) => {
            if (i !== hv.hit) return;
            const proj = hv.wave;
            Object.assign(shot2, {
              on: true,
              frames: proj.frames,
              t: 0,
              x: RX + proj.fromX - proj.frames[0].width / 2,
              y: GROUND3_Y + proj.fromY - Math.floor(proj.frames[0].height / 2),
              arrive: () => {
                blink(mp);
                mp.play(m3('hurt'), () => mp.play(V3.mage));
              },
            });
          });
        }, 1200);
      });
      return;
    }
    if (a === 'death') {
      rDead = true;
      blink(rp);
      rp.play(death, () => (busy = false));
    } else if (a === 'heal') {
      if (!foe.heal) {
        busy = false;
        return;
      }
      rp.play(foe.heal, done);
    } else if (a === 'attack' && foe.shot) {
      const proj = foe.shot;
      rp.play(attack, done, (i) => {
        if (i !== foe.hit) return;
        Object.assign(shot2, {
          on: true,
          frames: proj.frames,
          t: 0,
          x: RX + proj.fromX - proj.frames[0].width / 2,
          y: GROUND3_Y + proj.fromY - Math.floor(proj.frames[0].height / 2),
          arrive: () => {
            blink(mp);
            mp.play(m3('hurt'), () => mp.play(V3.mage));
          },
        });
      });
    } else if (a === 'attack') {
      slide(-80, 520, () =>
        rp.play(attack, () => slide(0, 560, done), (i) => {
          if (i !== foe.hit) return;
          blink(mp);
          mp.play(m3('hurt'), () => mp.play(V3.mage));
        }),
      );
    } else {
      mp.play(m3('attack'), () => {
        mp.play(V3.mage);
        busy = false;
      }, (i) => {
        if (i !== MAGE3_ATTACK_HIT_FRAME) return;
        blink(rp);
        if (hurt) rp.play(hurt, () => rp.play(idle));
      });
    }
  };
  root.querySelectorAll<HTMLButtonElement>('[data-root-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.rootAct!)));
  const foeBtns = root.querySelectorAll<HTMLButtonElement>('[data-foe2]');
  foeBtns.forEach((b) =>
    b.addEventListener('click', () => {
      if (busy && !rDead) return;
      foe = FOES2[b.dataset.foe2!];
      foeBtns.forEach((x) => x.classList.toggle('is-on', x === b));
      act('reset');
    }),
  );
  let lastR = performance.now();
  renderers.push(() => {
    const now = performance.now();
    const dt = Math.min(100, now - lastR);
    lastR = now;
    for (let i = moves.length - 1; i >= 0; i--) if (!moves[i](dt)) moves.splice(i, 1);
    const img = new ImageData(new Uint8ClampedArray(bgImg.data), bgImg.width, bgImg.height);
    paint(img, mp.canvas, MX - MAGE3_FRAME.originX, GROUND3_Y - MAGE3_FRAME.originY);
    paint(img, rp.canvas, RX + rdx - rp.anim.originX, GROUND3_Y - rp.anim.originY);
    if (shot2.on) {
      shot2.t += dt;
      shot2.x -= dt * 0.16;
      if (shot2.x <= MX + 4) {
        shot2.on = false;
        shot2.arrive();
      } else paint(img, shot2.frames[Math.floor(shot2.t / 120) % shot2.frames.length], Math.round(shot2.x), shot2.y);
    }
    ctx.putImageData(img, 0, 0);
  });
  const gal = q('[data-root3-big]');
  const strips = q('[data-root3-strips]');
  for (const f2 of Object.values(FOES2)) {
    gal.insertAdjacentHTML('beforeend', `<h4 class="gal-title">${f2.title}</h4>`);
    const row = document.createElement('div');
    row.className = 'gallery';
    gal.append(row);
    for (const anim of [...f2.anims, ...(f2.heal ? [f2.heal] : [])]) {
      const st = document.createElement('div');
      st.className = 'stage';
      const fig = document.createElement('figure');
      fig.append(st);
      fig.insertAdjacentHTML('beforeend', `<figcaption>${anim.label} · ${anim.frames.length} quadros · ${seconds(totalMs(anim))} s</figcaption>`);
      // Quadros maiores (Sentinela, chefe) ocupam duas colunas, para não ficarem um por cima do outro
      if (anim.frameWidth > ENEMY3_FRAME.width) fig.style.gridColumn = 'span 2';
      row.append(fig);
      stage(st, anim, anim.frameWidth > 100 ? 3 : 4);
    }
    for (const anim of [...f2.anims, ...(f2.heal ? [f2.heal] : [])]) strips.append(strip(anim, 3));
  }
}
{
  const parts = q('[data-ui-parts]');
  const add = (pc: PixelCanvas, scale: number, label: string) => {
    const fig = document.createElement('figure');
    const cv = toCanvas(pc, scale);
    cv.classList.add('px');
    fig.append(cv);
    fig.insertAdjacentHTML('beforeend', `<figcaption>${label}</figcaption>`);
    parts.append(fig);
  };
  const names: Record<string, string> = { heart: 'Vida', mana: 'Mana', sword: 'Atacar', shield: 'Defender', star: 'XP / estrela', coin: 'Ouro', tomato: 'Foco (tomate)', gift: 'Desejo (presente)', check: 'Feito', scroll: 'Missão / lista', disk: 'Backup', book: 'Diário (livro)' };
  for (const id of UI3_ICONS) add(ui3Icon(id), 4, names[id]);
  for (const s of STATUS3) add(status3Icon(s.id), 4, s.name);
  add(miniBar3(30, 30), 4, 'Vida cheia');
  add(miniBar3(8, 30), 4, 'Vida baixa');
  add(miniBar3(20, 40, 'mana'), 4, 'Mana');
  add(damageNumber3('-6'), 4, 'Dano');
  add(damageNumber3('+12', 'heal'), 4, 'Cura');
  add(targetArrow3(0), 4, 'Seta do alvo');
  add(panelFrame3(), 4, 'Moldura de painel');
  add(buttonFrame3('up'), 4, 'Botão');
  add(buttonFrame3('down'), 4, 'Botão apertado');
  add(buttonFrame3('off'), 4, 'Botão desligado');
}
q('[data-sheets3]').append(...[...M3_ALL, ...Object.values(FOES3).flat(), ...effect3Animations()].map(sheetItem));
const sheetsEl = q('[data-sheets]');
for (const anim of [...MAGE_ALL, ...Object.values(ANIMS).filter((a) => !MAGE_ALL.includes(a))]) {
  const sheet = toSheet(anim);
  const info = sheetInfo(anim);
  const item = document.createElement('div');
  item.className = 'sheet';
  const c = toCanvas(sheet, 2);
  c.classList.add('px', 'frame');
  item.append(c);
  item.insertAdjacentHTML(
    'beforeend',
    `<p class="tiny"><code>${info.image}</code> · ${sheet.width}×${sheet.height} · ${info.frames} quadros de ${info.frameWidth}×${info.frameHeight} ·
      tempos ${info.durationsMs.join('/')} ms · origem (${info.origin.x}, ${info.origin.y}) ·
      <a download="${info.image}" href="${toPngUrl(sheet)}">baixar PNG</a></p>`,
  );
  sheetsEl.append(item);
}

requestAnimationFrame(loop);

// ------------------------------------------------------------------ estilo da página

function CSS(): string {
  return `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #120f1f; color: #ece8f7; font: 15px/1.5 system-ui, sans-serif; }
  #demo { max-width: 1040px; margin: 0 auto; padding: 24px 16px 64px; }
  h1, h2, h3, .eyebrow, button { font-family: 'Jersey 10', system-ui, sans-serif; font-weight: 400; letter-spacing: .02em; }
  h1 { font-size: 44px; margin: 0 0 8px; line-height: 1; }
  h2 { font-size: 32px; margin: 0 0 8px; }
  h3 { font-size: 24px; margin: 24px 0 8px; }
  .eyebrow { margin: 0 0 4px; color: #f4c95d; font-size: 20px; }
  .lead { margin: 0; color: #a49cc4; max-width: 64ch; }
  .lead strong { color: #ece8f7; }
  .note { color: #a49cc4; margin: 0 0 12px; max-width: 70ch; }
  .tiny { color: #a49cc4; font-size: 13px; margin: 4px 0 0; }
  code { font-size: 12px; color: #c9b8ff; }
  a { color: #f4c95d; }
  .top { margin-bottom: 24px; }
  .block.block--new { box-shadow: 0 0 0 3px #0b0818, 0 0 0 6px #f4c95d55; }
  .divider { margin: 32px 3px 12px; }
  .pair--end { align-items: flex-end; }
  .block { background: #1c1733; box-shadow: 0 0 0 3px #0b0818; padding: 20px; margin: 0 3px 24px; }
  .px { image-rendering: pixelated; display: block; }
  .scene-wrap { overflow-x: auto; padding: 3px; }
  .scene-wrap canvas { box-shadow: 0 0 0 3px #0b0818; margin: 0 auto; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
  button { font-size: 22px; padding: 4px 16px 6px; border: 0; background: #7b61ff; color: #fff; cursor: pointer; box-shadow: inset 0 -3px 0 #5236d9, 0 0 0 3px #0b0818; }
  button.ghost { background: #2a2348; color: #a49cc4; box-shadow: inset 0 -3px 0 #1c1733, 0 0 0 3px #0b0818; }
  button.ghost.is-on { background: #f4c95d; color: #1a1530; }
  button:focus-visible { outline: 3px dashed #f4c95d; outline-offset: 4px; }
  .pair { display: flex; gap: 16px; flex-wrap: wrap; }
  figure { margin: 0; }
  figcaption { color: #a49cc4; font-size: 13px; margin-top: 6px; }
  .stage { position: relative; background: #2a2348; box-shadow: 0 0 0 3px #0b0818; padding: 0; }
  .stage--foe { display: block; cursor: pointer; }
  .stage canvas { position: relative; }
  .stage .onion { position: absolute; inset: 0; opacity: .3; display: none; }
  .show-onion .stage .onion { display: block; }
  .zones { display: grid; gap: 28px; }
  .gal-title { width: 100%; margin: 10px 0 0; font-size: 13px; color: #cbb8ff; }
  .king-scene { width: min(100%, 960px); height: auto; display: block; margin-bottom: 12px; }
  .ui-parts { display: flex; flex-wrap: wrap; gap: 16px 20px; align-items: end; }
  .ui-parts figure { text-align: center; }
  .ui-parts canvas { background: #2a2636; padding: 4px; }
${BATTLE_PREVIEW_CSS}
  .stage--fx { background: #2a2636; }
  .zone__big { width: 100%; max-width: 640px; height: auto; display: block; }
  .zone__thumbs { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
  .zone__thumbs canvas { width: 160px; height: auto; cursor: pointer; outline: 2px solid transparent; }
  .zone__thumbs canvas.is-on { outline-color: #f4c95d; }
  .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(216px, 1fr)); gap: 20px 16px; }
  .gallery figcaption strong { color: #ece8f7; font-weight: 600; }
  .origin { display: none; position: absolute; width: 9px; height: 9px; margin: -4px 0 0 -4px; border: 2px solid #f4c95d; border-radius: 50%; }
  .show-grid .stage { background-image: linear-gradient(#ffffff10 1px, transparent 1px), linear-gradient(90deg, #ffffff10 1px, transparent 1px); background-size: var(--s) var(--s); }
  .show-grid .origin { display: block; }
  .check { display: inline-flex; gap: 8px; align-items: center; margin-top: 16px; color: #a49cc4; cursor: pointer; }
  .strip { margin-bottom: 16px; }
  .strip__name { margin: 0 0 6px; color: #a49cc4; font-size: 13px; }
  .strip__row, .layers { display: flex; gap: 10px; flex-wrap: wrap; }
  .frame { background: #2a2348; box-shadow: 0 0 0 2px #0b0818; }
  .frame--total { box-shadow: 0 0 0 2px #f4c95d; }
  .foes { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; }
  .foe h3 { margin: 12px 0 4px; }
  .compare { display: flex; gap: 24px; flex-wrap: wrap; }
  .cmp__row { display: flex; gap: 8px; align-items: flex-end; padding: 12px; background: #2a2348; box-shadow: 0 0 0 3px #0b0818; }
  .pal { margin-bottom: 12px; }
  .pal__name { margin: 0 0 6px; font-size: 13px; color: #a49cc4; }
  .pal__row { display: flex; flex-wrap: wrap; gap: 8px; }
  .sw { display: flex; flex-direction: column; gap: 2px; width: 64px; }
  .sw i { display: block; height: 32px; background: var(--c); box-shadow: 0 0 0 2px #0b0818; }
  .spec { border-collapse: collapse; width: 100%; }
  .spec th, .spec td { text-align: left; vertical-align: top; padding: 8px 12px 8px 0; border-bottom: 1px solid #2a2348; }
  .spec th { width: 120px; color: #f4c95d; font-weight: 600; }
  .sheets { display: flex; flex-direction: column; gap: 16px; }
  .sheet canvas { max-width: 100%; height: auto !important; }
  `;
}
