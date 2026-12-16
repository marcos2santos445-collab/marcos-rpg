/**
 * Cena da batalha (camada de ANIMAÇÃO) — arte v3 desenhada num <canvas>.
 *
 * Não decide nada do combate: quem chama (src/screens/battle.ts) aplica as
 * regras do motor (src/game/combat/battle.ts) no momento certo — quando o
 * golpe acerta — e a cena só mostra o resultado: números, piscadas, dano,
 * derrota, barrinhas de vida e a seta no alvo.
 */
import type { BattleState, Combatant } from '../game/combat/battle';
import type { PixelCanvas } from '../art/pixel';
import { flash, type Animation } from '../art/v2/anim';
import { paint, toPngUrl } from '../art/v2/render';
import { effect3, type Effect3Id } from '../art/v3/effects';
import type { EnemyProjectile } from '../art/v3/enemy';
import { FOREST3_SIZE, GROUND3_Y } from '../art/v3/forest';
import { campaignScene } from '../art/v3/campaign';
import {
  KING3_ATTACK_HIT_FRAME,
  KING3_SPAWN_DX,
  kingSlime3Attack,
  kingSlime3Awaken,
  kingSlime3Death,
  kingSlime3Hurt,
  kingSlime3Idle,
  kingSlime3Summon,
} from '../art/v3/kingSlime';
import { MAGE3_ATTACK_HIT_FRAME, MAGE3_CAST_RELEASE_FRAME, mage3Animations, type Mage3Outfit } from '../art/v3/mage';
import { MUSHROOM3_ATTACK_HIT_FRAME, mushroom3Animations, mushroom3Spores } from '../art/v3/mushroom';
import { CELLAR_RAT3_ATTACK_HIT_FRAME, cellarRat3Animations } from '../art/v3/cellarRat';
import { ROOT3_ATTACK_HIT_FRAME, crawlingRoot3Animations } from '../art/v3/crawlingRoot';
import { LANTERN3_ATTACK_HIT_FRAME, lantern3Animations, lantern3Heal, lantern3Spores } from '../art/v3/lantern';
import { SENTINEL3_ATTACK_HIT_FRAME, sentinel3Animations } from '../art/v3/sentinel';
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
} from '../art/v3/crownLord';
import { c as c3, darken } from '../art/v3/palette';
import { PLANT3_ATTACK_HIT_FRAME, plant3Animations, plant3Seed } from '../art/v3/plant';
import { RAT3_ATTACK_HIT_FRAME, rat3Animations } from '../art/v3/rat';
import { SLIME3_ATTACK_HIT_FRAME, slime3Animations } from '../art/v3/slime';
import { TWIG3_ATTACK_HIT_FRAME, twig3Animations } from '../art/v3/twig';
import { damageNumber3, miniBar3, status3Icon, targetArrow3 } from '../art/v3/ui';

/** Toca uma animação e avisa a troca de quadro e o fim. */
class Clip {
  anim: Animation;
  index = 0;
  override: PixelCanvas | null = null;
  private t = 0;
  private onEnd: (() => void) | null = null;
  private onFrame: ((i: number) => void) | null = null;
  constructor(anim: Animation) {
    this.anim = anim;
  }
  play(anim: Animation, onEnd?: () => void, onFrame?: (i: number) => void): void {
    this.anim = anim;
    this.index = 0;
    this.t = 0;
    this.onEnd = onEnd ?? null;
    this.onFrame = onFrame ?? null;
  }
  get canvas(): PixelCanvas {
    return this.override ?? this.anim.frames[this.index].canvas;
  }
  tick(dt: number): void {
    this.t += dt;
    while (this.t >= this.anim.frames[this.index].ms) {
      this.t -= this.anim.frames[this.index].ms;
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
}

/** Arte de cada tipo de inimigo, pelo começo do id ("slime-1", "rato-2"...). */
interface FoeArt {
  name: 'rat' | 'mushroom' | 'plant' | 'twig' | 'slime' | 'king' | 'root' | 'cellarRat' | 'lantern' | 'sentinel' | 'crownLord';
  /** Parado, ataque, dano e derrota, nesta ordem. */
  anims: () => Animation[];
  hit: number;
  /** Inimigos fixos atacam de longe com um projétil; os outros andam até o mago. */
  shot?: () => EnemyProjectile;
  /** Chefes: gerar ajudante e a coroa brilhando no Despertar. */
  summon?: () => Animation;
  /** Curandeiros: a animação de curar (se não houver, ele só brilha). */
  heal?: () => Animation;
  awaken?: () => Animation;
  /** Onde fica quando luta sozinho (o chefe é largo). */
  soloX?: number;
  /** Até onde anda para atacar: distância do mago (padrão 62). */
  reach?: number;
  /** Largura da barrinha de vida (padrão 20). */
  bar?: number;
  /** Onde os ajudantes caem, em relação ao chefe (padrão: o do Rei). */
  spawnDx?: number;
  /**
   * Chefes de duas fases: na troca, a "derrota" da fase 1 (anims[3]) toca e o desenho passa a ser
   * este (parado, ataque, dano e derrota; com projétil, ataca de longe).
   */
  phase2?: () => { anims: Animation[]; hit: number; shot?: EnemyProjectile };
  /** Golpe avisado: o aviso, a pose de "pronto" (em loop) e o golpe forte, que solta o projétil no quadro `hit`. */
  heavy?: () => { charge: Animation; charged: Animation; strike: Animation; hit: number; shot: EnemyProjectile };
}
const FOE_ART: [string, FoeArt][] = [
  [
    'coroa',
    {
      name: 'crownLord',
      anims: crownLord3Animations,
      hit: CROWN_LORD3_ATTACK_HIT_FRAME,
      soloX: 246,
      reach: 70,
      bar: 40,
      spawnDx: -60,
      phase2: () => ({ anims: crownShadow3Animations(), hit: CROWN_SHADOW3_ATTACK_HIT_FRAME, shot: crownShadow3Bolt() }),
      heavy: () => ({
        charge: crownShadow3Charge(),
        charged: crownShadow3Charged(),
        strike: crownShadow3Heavy(),
        hit: CROWN_SHADOW3_HEAVY_HIT_FRAME,
        shot: crownShadow3Wave(),
      }),
    },
  ],
  [
    'rei',
    {
      name: 'king',
      anims: () => [kingSlime3Idle(), kingSlime3Attack(), kingSlime3Hurt(), kingSlime3Death()],
      hit: KING3_ATTACK_HIT_FRAME,
      summon: kingSlime3Summon,
      awaken: kingSlime3Awaken,
      soloX: 250,
      reach: 92,
      bar: 40,
    },
  ],
  ['rato', { name: 'rat', anims: rat3Animations, hit: RAT3_ATTACK_HIT_FRAME }],
  ['cogumelo', { name: 'mushroom', anims: mushroom3Animations, hit: MUSHROOM3_ATTACK_HIT_FRAME, shot: mushroom3Spores }],
  ['planta', { name: 'plant', anims: plant3Animations, hit: PLANT3_ATTACK_HIT_FRAME, shot: plant3Seed }],
  ['graveto', { name: 'twig', anims: twig3Animations, hit: TWIG3_ATTACK_HIT_FRAME }],
  ['raiz', { name: 'root', anims: crawlingRoot3Animations, hit: ROOT3_ATTACK_HIT_FRAME }],
  ['porao', { name: 'cellarRat', anims: cellarRat3Animations, hit: CELLAR_RAT3_ATTACK_HIT_FRAME }],
  ['sentinela', { name: 'sentinel', anims: sentinel3Animations, hit: SENTINEL3_ATTACK_HIT_FRAME, reach: 58, bar: 26 }],
  ['guarda', { name: 'sentinel', anims: sentinel3Animations, hit: SENTINEL3_ATTACK_HIT_FRAME, reach: 58, bar: 26 }],
  ['fungo', { name: 'lantern', anims: lantern3Animations, hit: LANTERN3_ATTACK_HIT_FRAME, shot: lantern3Spores, heal: lantern3Heal }],
  ['slime', { name: 'slime', anims: slime3Animations, hit: SLIME3_ATTACK_HIT_FRAME }],
];
const foeArt = (id: string): FoeArt => (FOE_ART.find(([prefix]) => id.startsWith(prefix)) ?? FOE_ART[FOE_ART.length - 1])[1];

/** Animações v3 de um inimigo (parado, ataque, dano, derrota) e o quadro do acerto. */
export const foeAnimations = (id: string): { anims: Animation[]; hit: number } => {
  const art = foeArt(id);
  return { anims: art.anims(), hit: art.hit };
};

/** Qual desenho v3 um inimigo usa (pelo id do motor, ex.: "rato-2"). */
export const foeArtName = (id: string): FoeArt['name'] => foeArt(id).name;

/** Onde cada um fica no chão (x dos pés), conforme o número de inimigos. */
export const MAGE_X = 92;
export const FOE_X: Readonly<Record<number, readonly number[]>> = { 1: [214], 2: [200, 254], 3: [186, 228, 270] };

/** Os ajudantes caem onde o chefe os solta; se o lugar já tem um, o novo anda até o segundo lugar. */
const MINION_SECOND_SLOT_DX = -38;

interface Actor {
  id: string;
  art?: FoeArt;
  /** Gerado no meio da luta (sai ao "Tentar de novo"). */
  summoned?: boolean;
  /** Fugiu e saiu da tela. */
  gone?: boolean;
  /** Deslocamento do lugar dele (para onde volta depois de atacar). */
  home?: number;
  clip: Clip;
  x: number;
  dx: number;
  anims: Animation[];
  hit: number;
  shot?: EnemyProjectile;
  /** Altura do desenho parado acima dos pés (para pôr a barrinha). */
  top: number;
  /** Chefe de duas fases: já está na segunda (o desenho mudou). */
  phase2?: boolean;
  /** Golpe avisado (aviso, pronto e golpe forte), se o desenho tiver. */
  heavy?: ReturnType<NonNullable<FoeArt['heavy']>>;
}

const topOf = (anim: Animation): number => {
  const b = anim.frames[0].canvas.bounds();
  return b ? anim.originY - b.y : 20;
};

export interface SceneOptions {
  /** Fase do Bosque (1–12): escolhe o trecho e a variação do cenário. */
  phase: number;
  /** Visual do mago. Por enquanto todos os níveis usam o Aprendiz. */
  outfit?: Mage3Outfit;
  /** Toque num inimigo da cena (escolher o alvo). */
  onPick(id: string): void;
}

export class BattleScene {
  /** Alvo marcado com a seta (só aparece quando `aiming` é verdadeiro). */
  target: string | null = null;
  aiming = false;
  private state: BattleState;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bgImg: ImageData;
  private readonly mageAnims: Animation[];
  private readonly mage: Actor;
  private readonly foes: Actor[];
  private readonly fxs: { clip: Clip; x: number; y: number }[] = [];
  private readonly shots: { frames: PixelCanvas[]; x: number; y: number; to: number; t: number; arrive: () => void }[] = [];
  private readonly numbers: { pc: PixelCanvas; x: number; y: number; t: number }[] = [];
  private readonly moves: ((dt: number) => boolean)[] = [];
  private readonly timers: number[] = [];
  private readonly portraits = new Map<string, string>();
  /** Animações que seguram o próximo turno (a troca de fase), e quem espera por elas. */
  private blocking = 0;
  private readonly waiting: (() => void)[] = [];
  private arrowT = 0;
  private last = performance.now();
  private stopped = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    state: BattleState,
    opts: SceneOptions,
  ) {
    this.state = state;
    canvas.width = FOREST3_SIZE.width;
    canvas.height = FOREST3_SIZE.height;
    this.ctx = canvas.getContext('2d')!;
    this.mageAnims = mage3Animations(opts.outfit ?? 'franjas');
    const player = state.combatants.find((x) => x.side === 'player')!;
    const idle = this.mageAnim('idle');
    this.mage = { id: player.id, clip: new Clip(idle), x: MAGE_X, dx: 0, anims: this.mageAnims, hit: MAGE3_ATTACK_HIT_FRAME, top: topOf(idle) };
    const enemies = state.combatants.filter((x) => x.side === 'enemy');
    const xs = FOE_X[enemies.length] ?? FOE_X[3];
    this.foes = enemies.map((e, i) => {
      const art = foeArt(e.id);
      const x = enemies.length === 1 && art.soloX ? art.soloX : (xs[i] ?? xs[xs.length - 1]);
      return this.makeFoe(e.id, x);
    });
    // Cenário da fase, com a sombra de cada um no chão
    const bg = campaignScene(opts.phase);
    for (const a of [this.mage, ...this.foes]) {
      const r = a === this.mage ? 9 : 11;
      for (let dx = -r; dx <= r; dx++) for (const dy of Math.abs(dx) < r - 2 ? [0, 1] : [0]) {
        const here = bg.get(a.x + dx, GROUND3_Y + dy);
        if (here) bg.set(a.x + dx, GROUND3_Y + dy, darken(here, 2));
      }
    }
    this.bgImg = this.ctx.createImageData(canvas.width, canvas.height);
    paint(this.bgImg, bg);
    canvas.addEventListener('click', (ev) => this.pick(ev, opts.onPick));
    requestAnimationFrame(this.tick);
  }

  /** Atualiza o estado mostrado (barrinhas, quem caiu, a seta). */
  setState(state: BattleState): void {
    this.state = state;
  }

  /** Para o desenho (ao sair da tela) e cancela o que estava esperando. */
  stop(): void {
    this.stopped = true;
    this.timers.forEach((t) => window.clearTimeout(t));
  }

  /** Volta todos para o começo (ao "Tentar de novo"). */
  reset(state: BattleState): void {
    this.state = state;
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers.length = 0;
    this.fxs.length = 0;
    this.shots.length = 0;
    this.numbers.length = 0;
    this.moves.length = 0;
    this.mage.clip.play(this.mageAnim('idle'));
    this.mage.dx = 0;
    for (let i = this.foes.length - 1; i >= 0; i--) if (this.foes[i].summoned) this.foes.splice(i, 1);
    this.blocking = 0;
    this.waiting.length = 0;
    for (const f of this.foes) {
      if (f.phase2) Object.assign(f, this.makeFoe(f.id, f.x), { clip: f.clip, phase2: false, heavy: undefined });
      f.clip.play(f.anims[0]);
      f.dx = 0;
    }
  }

  /** Retratinho (recorte do rosto/corpo) para a ordem dos turnos, como imagem. */
  portrait(id: string): string {
    const cached = this.portraits.get(id);
    if (cached) return cached;
    // Um ajudante recém-gerado pode aparecer na ordem antes de a cena o pôr no chão.
    const a = this.foes.some((f) => f.id === id) || id === this.mage.id ? this.actor(id) : this.makeFoe(id, 0);
    const anim = a.anims[0];
    const f = anim.frames[0].canvas;
    const b = f.bounds()!;
    const [x0, y0] = a === this.mage ? [anim.originX - 11, anim.originY - 59] : [b.x + Math.floor(b.w / 2) - 9, b.y];
    const url = toPngUrl(f.crop(Math.max(0, x0), Math.max(0, y0), 18, 18));
    this.portraits.set(id, url);
    return url;
  }

  // ------------------------------------------------------------ ações

  /**
   * O mago age. `apply` roda no momento do golpe (ou logo, na defesa): é ali
   * que quem chama aplica a regra do motor e devolve o estado antes e depois.
   */
  mageAct(kind: 'strike' | 'guard' | 'heal' | 'spell', apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const finish = () => {
      if (this.alive(this.mage.id)) this.mage.clip.play(this.mageAnim('idle'));
      this.whenFree(done);
    };
    if (kind === 'spell') {
      // Aponta o cajado; quando a magia sai, a onda arcana explode sob cada inimigo.
      this.mage.clip.play(this.mageAnim('cast'), () => this.later(finish, 350), (i) => {
        if (i !== MAGE3_CAST_RELEASE_FRAME) return;
        const r = apply();
        this.state = r.after;
        for (const id of Object.keys(r.after.lastHits)) {
          const f = this.actor(id);
          this.playFx('arcane', f.x + f.dx, GROUND3_Y);
        }
        // Magias no próprio mago: cura (folhas de luz) ou barreira (brilho arcano).
        if (r.after.lastHeals[this.mage.id]) this.playFx('heal', this.mage.x, GROUND3_Y);
        const mageAfter = r.after.combatants.find((c) => c.id === this.mage.id);
        const mageBefore = r.before.combatants.find((c) => c.id === this.mage.id);
        if (mageAfter?.barrier != null && mageBefore?.barrier == null) this.playFx('arcane', this.mage.x, GROUND3_Y);
        this.showResults(r.before);
      });
      return;
    }
    if (kind !== 'strike') {
      const r = apply();
      this.state = r.after;
      if (kind === 'heal') this.playFx('heal', this.mage.x, GROUND3_Y);
      this.showResults(r.before);
      this.mage.clip.play(this.mageAnim('defend'), () => this.later(finish, 150));
      return;
    }
    this.mage.clip.play(this.mageAnim('attack'), finish, (i) => {
      if (i !== this.mage.hit) return;
      const r = apply();
      this.state = r.after;
      for (const id of Object.keys(r.after.lastHits)) {
        const f = this.actor(id);
        this.playFx('impact', f.x - 6, GROUND3_Y - Math.round(f.top / 2));
      }
      this.showResults(r.before);
    });
  }

  /** Um inimigo age: anda até o mago (ou atira de longe, se for fixo), acerta e volta. */
  foeAct(id: string, apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const foe = this.actor(id);
    const hitNow = () => {
      const r = apply();
      this.state = r.after;
      this.showResults(r.before);
    };
    if (foe.shot) {
      const shot = foe.shot;
      let left = 2;
      const end = () => --left === 0 && done();
      foe.clip.play(
        foe.anims[1],
        () => {
          if (this.alive(foe.id)) foe.clip.play(this.rest(foe));
          end();
        },
        (i) => {
          if (i !== foe.hit) return;
          this.shots.push({
            frames: shot.frames,
            x: foe.x + shot.fromX - shot.frames[0].width / 2,
            y: GROUND3_Y + shot.fromY - Math.floor(shot.frames[0].height / 2),
            to: this.mage.x + 4,
            t: 0,
            arrive: () => {
              hitNow();
              end();
            },
          });
        },
      );
      return;
    }
    this.slide(foe, this.mage.x + (foe.art?.reach ?? 62) - foe.x, 280, () => {
      foe.clip.play(
        foe.anims[1],
        () =>
          this.slide(foe, foe.home ?? 0, 300, () => {
            if (this.alive(foe.id)) foe.clip.play(this.rest(foe));
            done();
          }),
        (i) => i === foe.hit && hitNow(),
      );
    });
  }

  /**
   * O chefe gera um ajudante: um broto incha, se solta e cai como slime comum.
   * A regra do motor roda no fim (quando o slime já está no chão).
   */
  foeSummon(id: string, apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const boss = this.actor(id);
    const land = boss.x + (boss.art?.spawnDx ?? KING3_SPAWN_DX);
    const finish = () => {
      const r = apply();
      this.state = r.after;
      if (this.alive(boss.id)) boss.clip.play(boss.anims[0]);
      const newId = r.after.lastSummoned;
      if (!newId) return done();
      const taken = this.foes.some((f) => f.summoned && !f.gone && this.alive(f.id) && !f.home);
      const minion = this.makeFoe(newId, land);
      minion.summoned = true;
      this.foes.push(minion);
      if (taken) {
        minion.home = MINION_SECOND_SLOT_DX;
        this.slide(minion, MINION_SECOND_SLOT_DX, 320, done);
      }
      else done();
    };
    const anim = boss.art?.summon?.();
    if (anim) return boss.clip.play(anim, finish);
    // Sem animação de chamar: o chefe brilha e o ajudante aparece
    boss.clip.override = flash(boss.clip.canvas, c3('ink', 1), c3('lamp', 3));
    this.later(() => {
      boss.clip.override = null;
      finish();
    }, 260);
  }

  /** Golpe avisado, 1º turno: o chefe ergue o aro (o aviso) e fica pronto, até o golpe forte. */
  foeCharge(id: string, apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const foe = this.actor(id);
    const r = apply();
    this.state = r.after;
    const hv = foe.heavy;
    if (!hv) return this.later(done, 300);
    foe.clip.play(hv.charge, () => {
      if (this.alive(foe.id)) foe.clip.play(this.rest(foe));
      done();
    });
  }

  /** Golpe avisado, 2º turno: o golpe forte, com a onda que voa até o mago. */
  foeHeavy(id: string, apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const foe = this.actor(id);
    const hv = foe.heavy;
    if (!hv) return this.foeAct(id, apply, done);
    let left = 2;
    const end = () => --left === 0 && done();
    foe.clip.play(
      hv.strike,
      () => {
        if (this.alive(foe.id)) foe.clip.play(foe.anims[0]);
        end();
      },
      (i) => {
        if (i !== hv.hit) return;
        this.shots.push({
          frames: hv.shot.frames,
          x: foe.x + hv.shot.fromX - hv.shot.frames[0].width / 2,
          y: GROUND3_Y + hv.shot.fromY - Math.floor(hv.shot.frames[0].height / 2),
          to: this.mage.x + 4,
          t: 0,
          arrive: () => {
            const r = apply();
            this.state = r.after;
            this.showResults(r.before);
            end();
          },
        });
      },
    );
  }

  /**
   * Um curandeiro (Fungo-Lanterna) cura um aliado: ele brilha (pisca claro), e as folhas de luz
   * sobem em quem foi curado, com o número verde. Usa a animação de cura do desenho, se houver.
   */
  foeHeal(id: string, apply: () => { before: BattleState; after: BattleState }, done: () => void): void {
    const healer = this.actor(id);
    const finish = () => {
      const r = apply();
      this.state = r.after;
      for (const [targetId, healed] of Object.entries(r.after.lastHeals)) {
        if (healed <= 0) continue;
        const t = this.actor(targetId);
        this.playFx('heal', t.x + t.dx, GROUND3_Y);
      }
      this.showResults(r.before);
      if (this.alive(healer.id)) healer.clip.play(this.rest(healer));
      this.later(done, 450);
    };
    const anim = healer.art?.heal?.();
    if (anim) return healer.clip.play(anim, finish);
    healer.clip.override = flash(healer.clip.canvas, c3('ink', 1), c3('glow', 4));
    this.later(() => {
      healer.clip.override = null;
      finish();
    }, 260);
  }

  /** Despertar arcano: brilho no mago, a vida volta e a coroa do chefe brilha até `calm()`. */
  awaken(healed: number): void {
    this.playFx('arcane', this.mage.x, GROUND3_Y);
    if (healed > 0) this.popNumber(this.mage.id, `+${healed}`, 'heal');
    this.mage.clip.play(this.mageAnim('charge'), () => this.mage.clip.play(this.mageAnim('idle')));
    for (const f of this.foes) if (f.art?.awaken && this.alive(f.id)) f.clip.play(f.art.awaken());
  }

  /** Fim do Despertar: o chefe volta ao normal. */
  calm(): void {
    for (const f of this.foes) if (f.art?.awaken && this.alive(f.id)) f.clip.play(this.rest(f));
  }

  /** Comemoração do mago no fim. */
  victory(): void {
    this.mage.clip.play(this.mageAnim('victory'));
  }

  // ------------------------------------------------------------ por dentro

  private makeFoe(id: string, x: number): Actor {
    const art = foeArt(id);
    const anims = art.anims();
    return { id, art, clip: new Clip(anims[0]), x, dx: 0, anims, hit: art.hit, shot: art.shot?.(), top: topOf(anims[0]) };
  }

  /** Para onde volta depois de agir ou apanhar: parado, ou "pronto" se o golpe forte está armado. */
  private rest(a: Actor): Animation {
    return a.heavy && this.combatant(a.id).charging ? a.heavy.charged : a.anims[0];
  }

  /** Roda `fn` quando nenhuma animação estiver segurando o turno (a troca de fase). */
  private whenFree(fn: () => void): void {
    if (this.blocking > 0) this.waiting.push(fn);
    else fn();
  }

  /** Troca de fase: a armadura cai e a sombra sai (o turno espera); depois o desenho é o da fase 2. */
  private shiftPhase(a: Actor): void {
    const p2 = a.art?.phase2?.();
    if (!p2) return;
    this.blocking++;
    a.clip.play(a.anims[3], () => {
      const heavy = a.art?.heavy?.();
      // A barrinha fica acima da pose mais alta (o aro erguido no aviso), para não cobri-lo
      const top = Math.max(topOf(p2.anims[0]), heavy ? topOf(heavy.charged) : 0);
      Object.assign(a, { anims: p2.anims, hit: p2.hit, shot: p2.shot, top, phase2: true, heavy });
      a.clip.play(this.rest(a));
      this.blocking--;
      if (this.blocking === 0) this.waiting.splice(0).forEach((fn) => fn());
    });
  }

  private mageAnim(action: string): Animation {
    return this.mageAnims.find((a) => a.name.endsWith(`_${action}`))!;
  }

  private actor(id: string): Actor {
    return id === this.mage.id ? this.mage : this.foes.find((f) => f.id === id)!;
  }

  private combatant(id: string): Combatant {
    return this.state.combatants.find((x) => x.id === id)!;
  }

  private alive(id: string): boolean {
    return this.combatant(id).hp > 0;
  }

  private later(fn: () => void, ms: number): void {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private slide(a: Actor, to: number, ms: number, then: () => void): void {
    const from = a.dx;
    let t = 0;
    this.moves.push((dt) => {
      t += dt;
      a.dx = Math.round(from + (to - from) * Math.min(1, t / ms));
      if (t < ms) return true;
      then();
      return false;
    });
  }

  private playFx(id: Effect3Id, x: number, y: number): void {
    const item = { clip: new Clip(effect3(id)), x, y };
    this.fxs.push(item);
    item.clip.play(item.clip.anim, () => this.fxs.splice(this.fxs.indexOf(item), 1));
  }

  private popNumber(id: string, text: string, kind: 'damage' | 'heal'): void {
    const a = this.actor(id);
    const pc = damageNumber3(text, kind);
    this.numbers.push({ pc, x: a.x + a.dx - Math.floor(pc.width / 2), y: GROUND3_Y - a.top - 12 - pc.height, t: 0 });
  }

  /** Mostra o que o motor calculou: números, piscada, dano ou derrota. */
  private showResults(before: BattleState): void {
    for (const [id, dmg] of Object.entries(this.state.lastHits)) {
      const a = this.actor(id);
      this.popNumber(id, `-${dmg}`, 'damage');
      a.clip.override = flash(a.clip.canvas, c3('ink', 1), c3('sun', 2));
      this.later(() => (a.clip.override = null), 90);
      const was = before.combatants.find((x) => x.id === id)!.hp;
      const now = this.combatant(id).hp;
      if (a === this.mage) {
        if (now <= 0) this.mage.clip.play(this.mageAnim('death'));
        else if (!this.combatant(id).defending) this.mage.clip.play(this.mageAnim('hurt'), () => this.mage.clip.play(this.mageAnim('idle')));
      } else if (this.state.lastShift === id) this.shiftPhase(a);
      else if (now <= 0 && was > 0) a.clip.play(a.anims[3]);
      else if (now > 0) a.clip.play(a.anims[2], () => a.clip.play(this.rest(a)));
    }
    // Sem o senhor, as armaduras dos guardas desabam ali mesmo.
    for (const id of this.state.lastCollapsed) {
      const a = this.actor(id);
      if (a) a.clip.play(a.anims[3]);
    }
    for (const [id, heal] of Object.entries(this.state.lastHeals)) if (heal > 0) this.popNumber(id, `+${heal}`, 'heal');
    // Sem o chefe, os ajudantes fogem para fora da tela.
    for (const id of this.state.lastFled) {
      const a = this.actor(id);
      if (!a) continue;
      a.clip.play(a.anims[0]);
      this.later(() => this.slide(a, a.dx + 170, 900, () => (a.gone = true)), 250);
    }
  }

  private pick(ev: MouseEvent, onPick: (id: string) => void): void {
    if (!this.aiming) return;
    const r = this.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * this.canvas.width;
    let best: string | null = null;
    let bestD = 28;
    for (const f of this.foes) {
      if (!this.alive(f.id) || f.gone) continue;
      const d = Math.abs(f.x + f.dx - x);
      if (d < bestD) (best = f.id), (bestD = d);
    }
    if (best) onPick(best);
  }

  private readonly tick = (now: number): void => {
    if (this.stopped || !this.canvas.isConnected) {
      this.stop();
      return;
    }
    const dt = Math.min(100, now - this.last);
    this.last = now;
    this.arrowT += dt;
    for (let i = this.moves.length - 1; i >= 0; i--) if (!this.moves[i](dt)) this.moves.splice(i, 1);
    this.mage.clip.tick(dt);
    for (const f of this.foes) f.clip.tick(dt);
    for (const f of [...this.fxs]) f.clip.tick(dt);
    for (const s of [...this.shots]) {
      s.t += dt;
      s.x -= dt * 0.16;
      if (s.x <= s.to) {
        this.shots.splice(this.shots.indexOf(s), 1);
        s.arrive();
      }
    }
    for (let i = this.numbers.length - 1; i >= 0; i--) if ((this.numbers[i].t += dt) > 800) this.numbers.splice(i, 1);
    this.render();
    requestAnimationFrame(this.tick);
  };

  private render(): void {
    const img = new ImageData(new Uint8ClampedArray(this.bgImg.data), this.bgImg.width, this.bgImg.height);
    for (const a of [this.mage, ...this.foes]) {
      if (a.gone) continue;
      const anim = a.clip.anim;
      paint(img, a.clip.canvas, a.x + a.dx - anim.originX, GROUND3_Y - anim.originY);
    }
    // Barrinha de vida sobre cada um (e o ícone de "Defendendo")
    for (const a of [this.mage, ...this.foes]) {
      const cb = this.combatant(a.id);
      if ((cb.hp <= 0 && a !== this.mage) || a.gone) continue;
      const bar = miniBar3(cb.hp, cb.maxHp, 'hp', a === this.mage ? 24 : (a.art?.bar ?? 20));
      const bx = a.x + a.dx - Math.floor(bar.width / 2);
      const by = GROUND3_Y - a.top - 9;
      paint(img, bar, bx, by);
      if (cb.defending) paint(img, status3Icon('defending'), bx + bar.width + 1, by - 1);
    }
    if (this.aiming && this.target && this.foes.some((f) => f.id === this.target) && this.alive(this.target)) {
      const a = this.actor(this.target);
      paint(img, targetArrow3((Math.floor(this.arrowT / 280) % 2) as 0 | 1), a.x + a.dx - 4, GROUND3_Y - a.top - 19);
    }
    for (const s of this.shots) paint(img, s.frames[Math.floor(s.t / 120) % s.frames.length], Math.round(s.x), s.y);
    for (const f of this.fxs) paint(img, f.clip.canvas, f.x - f.clip.anim.originX, f.y - f.clip.anim.originY);
    for (const n of this.numbers) paint(img, n.pc, n.x, Math.round(n.y - Math.min(10, n.t / 40)));
    this.ctx.putImageData(img, 0, 0);
  }
}
