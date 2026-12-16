import { describe, expect, it } from 'vitest';
import { FOREST_ZONES, FOREST3_SIZE, bosquePhase, deepForest, zoneOfPhase } from '../src/art/v3/forest';
import {
  MAGE3_ATTACK_HIT_FRAME,
  MAGE3_CAST_RELEASE_FRAME,
  mage3Animations,
  mage3Cast,
  mage3Charge,
  mage3Death,
  mage3Defend,
  mage3Hurt,
  mage3Idle,
  mage3Walk,
  mage3Attack,
  mage3Victory,
} from '../src/art/v3/mage';
import { PALETTE_V3, RAMPS, c, darken, lighten } from '../src/art/v3/palette';
import { EFFECTS3, effect3, effect3Animations } from '../src/art/v3/effects';
import { STATUS3, UI3_ICONS, buttonFrame3, damageNumber3, miniBar3, panelFrame3, status3Icon, targetArrow3, ui3Icon } from '../src/art/v3/ui';
import { ENEMY3_FIXED, ENEMY3_FRAME } from '../src/art/v3/enemy';
import { MUSHROOM3_ATTACK_HIT_FRAME, mushroom3Animations, mushroom3Spores } from '../src/art/v3/mushroom';
import { PLANT3_ATTACK_HIT_FRAME, plant3Animations, plant3Seed } from '../src/art/v3/plant';
import { RAT3_ATTACK_HIT_FRAME, rat3Animations } from '../src/art/v3/rat';
import { TWIG3_ATTACK_HIT_FRAME, twig3Animations } from '../src/art/v3/twig';
import { SLIME3_ATTACK_HIT_FRAME, slime3Animations, slime3Idle } from '../src/art/v3/slime';
import {
  KING3_ATTACK_HIT_FRAME,
  KING3_FRAME,
  KING3_SPAWN_DX,
  kingSlime3Animations,
  kingSlime3Awaken,
  kingSlime3Death,
  kingSlime3Idle,
  kingSlime3Summon,
} from '../src/art/v3/kingSlime';
import { drawSlime3 } from '../src/art/v3/slime';

const ENEMIES = {
  slime: slime3Animations(),
  rat: rat3Animations(),
  mushroom: mushroom3Animations(),
  plant: plant3Animations(),
  twig: twig3Animations(),
};
const HIT = {
  slime: SLIME3_ATTACK_HIT_FRAME,
  rat: RAT3_ATTACK_HIT_FRAME,
  mushroom: MUSHROOM3_ATTACK_HIT_FRAME,
  plant: PLANT3_ATTACK_HIT_FRAME,
  twig: TWIG3_ATTACK_HIT_FRAME,
};

const OUTFITS = ['franjas', 'simples', 'trapos', 'manto'] as const;
const ANIMS = [...OUTFITS.flatMap((o) => mage3Animations(o)), ...Object.values(ENEMIES).flat()];
const lowest = (a: (typeof ANIMS)[number], i: number) => {
  const b = a.frames[i].canvas.bounds()!;
  return b.y + b.h - 1;
};

describe('amostra de arte v3', () => {
  it('nenhuma cor se repete entre rampas (escurecer/clarear não fica ambíguo)', () => {
    const all = Object.values(RAMPS).flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it('escurecer e clarear andam dentro da própria rampa', () => {
    expect(darken(RAMPS.dirt[3])).toBe(RAMPS.dirt[2]);
    expect(lighten(RAMPS.dirt[3], 2)).toBe(RAMPS.dirt[5]);
    expect(darken(RAMPS.dirt[0])).toBe(RAMPS.dirt[0]);
  });

  it('sprites e cenário usam só cores da paleta v3', () => {
    for (const anim of ANIMS) {
      for (const f of anim.frames) for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${p.c}`).toBe(true);
    }
    for (const p of deepForest().filled()) expect(PALETTE_V3.has(p.c), p.c).toBe(true);
  });

  it('nada encosta na borda do quadro (o contorno não é cortado)', () => {
    for (const anim of ANIMS) {
      anim.frames.forEach((f, i) => {
        const b = f.canvas.bounds()!;
        expect(b.y + b.h - 1, `${anim.name} ${i + 1}`).toBeLessThan(anim.frameHeight);
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(anim.frameWidth);
      });
    }
  });

  it('com os pés no chão, o ponto mais baixo é a linha de origem (sem afundar nem flutuar)', () => {
    for (const outfit of OUTFITS) {
      for (const anim of [mage3Idle, mage3Walk, mage3Attack, mage3Defend, mage3Hurt, mage3Charge, mage3Cast].map((f) => f(outfit))) {
        anim.frames.forEach((_, i) => expect(lowest(anim, i), `${anim.name} quadro ${i + 1}`).toBe(anim.originY));
      }
      const death = mage3Death(outfit);
      expect(lowest(death, death.frames.length - 1), `${death.name}: caído no chão`).toBe(death.originY);
    }
    const slime = slime3Idle();
    slime.frames.forEach((_, i) => expect(lowest(slime, i), `slime ${i + 1}`).toBe(slime.originY));
  });

  it('o mago tem as 9 animações, com nomes no padrão e marcadores válidos', () => {
    const anims = mage3Animations();
    expect(anims.map((a) => a.name.split('_')[2])).toEqual(['idle', 'walk', 'attack', 'defend', 'hurt', 'charge', 'cast', 'victory', 'death']);
    for (const a of anims) expect(a.name).toMatch(/^[a-z]+_[a-z]+_[a-z]+$/);
    expect(MAGE3_ATTACK_HIT_FRAME).toBeLessThan(mage3Attack().frames.length);
    expect(MAGE3_CAST_RELEASE_FRAME).toBeLessThan(mage3Cast().frames.length);
  });

  it('os quatro visuais (túnica franjada no nível 1; os outros guardados) têm as mesmas animações, com nomes próprios', () => {
    const [fringe, plain, rags, robe] = OUTFITS.map((o) => mage3Animations(o));
    expect(fringe[0].name).toBe('mage_apprentice_idle');
    expect(plain[0].name).toBe('mage_plain_idle');
    expect(fringe.map((a) => a.frames.length)).toEqual(plain.map((a) => a.frames.length));
    expect(rags[0].name).toBe('mage_tattered_idle');
    expect(robe[0].name).toBe('mage_adept_idle');
    expect(rags.map((a) => a.frames.length)).toEqual(plain.map((a) => a.frames.length));
    expect(robe.map((a) => a.frames.length)).toEqual(plain.map((a) => a.frames.length));
  });

  it('o galho do Aprendiz não tem pedra nem brilho (nenhuma cor arcana fora das magias)', () => {
    const arcane = new Set<string>(RAMPS.arcane);
    for (const anim of [mage3Idle(), mage3Walk(), mage3Attack(), mage3Hurt(), mage3Victory(), mage3Death()]) {
      for (const f of anim.frames) expect(f.canvas.filled().some((px) => arcane.has(px.c)), anim.name).toBe(false);
    }
  });

  it('animações em loop emendam o último quadro no primeiro (pés e corpo)', () => {
    for (const anim of ANIMS.filter((a) => a.loop && a.name.startsWith('mage'))) {
      const lower = (i: number) => {
        const cv = anim.frames[i].canvas;
        return cv.crop(0, 60, cv.width, cv.height - 60).bounds()!;
      };
      const first = lower(0);
      const last = lower(anim.frames.length - 1);
      expect(Math.abs(first.x - last.x), anim.name).toBeLessThanOrEqual(1);
      expect(first.y + first.h, anim.name).toBe(last.y + last.h);
    }
  });

  it('o Aprendiz (cabelo crespo e galho) tem ~5 cabeças: 60 a 66 px com o galho', () => {
    const b = mage3Idle().frames[0].canvas.bounds()!;
    expect(b.h).toBeGreaterThanOrEqual(60);
    expect(b.h).toBeLessThanOrEqual(66);
  });

  it('com a vara reta (visual guardado), a vara passa um pouco da cabeça (52 a 58 px)', () => {
    const b = mage3Idle('simples').frames[0].canvas.bounds()!;
    expect(b.h).toBeGreaterThanOrEqual(52);
    expect(b.h).toBeLessThanOrEqual(58);
  });

  it('com chapéu (visuais guardados) o mago tem ~63 px', () => {
    const b = mage3Idle('trapos').frames[0].canvas.bounds()!;
    expect(b.h).toBeGreaterThanOrEqual(60);
    expect(b.h).toBeLessThanOrEqual(66);
  });

  it('inimigos: 4 animações com nomes no padrão, o ataque acerta num quadro que existe', () => {
    for (const [kind, anims] of Object.entries(ENEMIES)) {
      expect(anims.map((a) => a.name)).toEqual(['idle', 'attack', 'hurt', 'death'].map((x) => `${kind}_forest_${x}`));
      expect(HIT[kind as keyof typeof HIT]).toBeLessThan(anims[1].frames.length);
      expect(anims[0].loop).toBe(true);
      expect(anims.slice(1).every((a) => !a.loop)).toBe(true);
    }
  });

  it('inimigos: parados e recebendo dano pisam na linha de origem; a derrota termina no chão', () => {
    for (const anims of Object.values(ENEMIES)) {
      const [idle, , hurt, death] = anims;
      for (const anim of [idle, hurt]) anim.frames.forEach((_, i) => expect(lowest(anim, i), `${anim.name} ${i + 1}`).toBe(anim.originY));
      expect(lowest(death, death.frames.length - 1), `${death.name} fim`).toBe(death.originY);
    }
  });

  it('cada quadro de uma animação é diferente do anterior (nada fica parado sem querer)', () => {
    for (const anims of Object.values(ENEMIES)) {
      for (const anim of anims) {
        for (let i = 1; i < anim.frames.length; i++) {
          expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
        }
      }
    }
  });

  it('inimigos fixos (cogumelo e planta) não saem do lugar no ataque e têm projétil', () => {
    expect([...ENEMY3_FIXED].sort()).toEqual(['mushroom', 'plant']);
    const floor = ENEMY3_FRAME.originY - 1;
    const baseLeft = (g: { filled(): { x: number; y: number }[] }) => {
      const xs = g.filled().filter((p) => p.y === floor).map((p) => p.x);
      return xs.length ? Math.min(...xs) : null;
    };
    for (const kind of ENEMY3_FIXED) {
      const [idle, attack] = ENEMY3_FIXED.has(kind) ? ENEMIES[kind as 'mushroom' | 'plant'] : [];
      const rest = baseLeft(idle.frames[0].canvas)!;
      for (const f of attack.frames) {
        const left = baseLeft(f.canvas);
        if (left !== null) expect(Math.abs(left - rest), `${attack.name}`).toBeLessThanOrEqual(2);
      }
    }
    for (const proj of [mushroom3Spores(), plant3Seed()]) {
      expect(proj.frames.length).toBeGreaterThan(0);
      expect(proj.fromX).toBeLessThan(0); // sai pela frente (esquerda)
      for (const g of proj.frames) {
        expect(g.filled().length).toBeGreaterThan(0);
        for (const p of g.filled()) expect(PALETTE_V3.has(p.c), p.c).toBe(true);
      }
    }
  });

  it('inimigos são menores que o mago', () => {
    const mage = mage3Idle().frames[0].canvas.bounds()!;
    for (const anims of Object.values(ENEMIES)) {
      const b = anims[0].frames[0].canvas.bounds()!;
      expect(b.h, anims[0].name).toBeLessThan(mage.h * 0.6);
    }
  });

  it('o cenário é sempre igual para a mesma semente', () => {
    expect(deepForest().filled()).toEqual(deepForest().filled());
  });
});

describe('Bosque completo (Etapa 4)', () => {
  const PHASES = Array.from({ length: 12 }, (_, i) => i + 1);
  const scenes = new Map(PHASES.map((p) => [p, bosquePhase(p)]));
  const RAMP_OF = new Map<string, string>(Object.entries(RAMPS).flatMap(([name, cols]) => cols.map((col): [string, string] => [col, name])));

  it('as 12 fases caem nos 4 trechos certos', () => {
    expect(FOREST_ZONES.flatMap((z) => z.phases)).toEqual(PHASES);
    expect(PHASES.map(zoneOfPhase)).toEqual(['trilha', 'trilha', 'trilha', 'riacho', 'riacho', 'riacho', 'mata', 'mata', 'mata', 'mata', 'toca', 'toca']);
    expect(() => zoneOfPhase(13)).toThrow();
  });

  it('cada fase usa só cores da paleta e preenche a tela inteira', () => {
    for (const [phase, g] of scenes) {
      expect(g.width).toBe(FOREST3_SIZE.width);
      expect(g.height).toBe(FOREST3_SIZE.height);
      const filled = g.filled();
      expect(filled.length, `fase ${phase}`).toBe(g.width * g.height);
      for (const p of filled) expect(PALETTE_V3.has(p.c), `fase ${phase} ${p.c}`).toBe(true);
    }
  });

  it('é determinístico, e fases do mesmo trecho mudam só detalhes', () => {
    expect(bosquePhase(5).filled()).toEqual(bosquePhase(5).filled());
    const diff = (a: number, b: number) => {
      const A = scenes.get(a)!;
      const B = scenes.get(b)!;
      let n = 0;
      for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) if (A.get(x, y) !== B.get(x, y)) n++;
      return n / (A.width * A.height);
    };
    const pairs: [number, number][] = [[1, 2], [4, 5], [7, 8], [11, 12]];
    for (const [a, b] of pairs) {
      expect(diff(a, b), `fases ${a} e ${b}`).toBeGreaterThan(0.002);
      expect(diff(a, b), `fases ${a} e ${b}`).toBeLessThan(0.2);
    }
    // Trechos diferentes são bem diferentes
    expect(diff(1, 4)).toBeGreaterThan(0.3);
    expect(diff(4, 11)).toBeGreaterThan(0.3);
  });

  it('o caminho onde se luta fica livre (sem pedra, placa, tronco ou gosma)', () => {
    const blocked = new Set(['haze', 'wood', 'bark', 'slime', 'water']);
    for (const [phase, g] of scenes) {
      for (let y = 146; y <= 156; y++) {
        for (let x = 76; x <= 250; x++) {
          const ramp = RAMP_OF.get(g.get(x, y)!);
          expect(blocked.has(ramp!), `fase ${phase} (${x}, ${y}) ${ramp}`).toBe(false);
        }
      }
    }
  });
});

describe('Efeitos (Etapa 5)', () => {
  const ALL = effect3Animations();

  it('tem os 10 efeitos, com nomes fx_*', () => {
    expect(ALL.map((a) => a.name)).toEqual(EFFECTS3.map((e) => `fx_${e.id}`));
    expect(ALL).toHaveLength(10);
  });

  it('só cores da paleta, sem contorno (nenhuma cor de tinta)', () => {
    const ink = new Set<string>(RAMPS.ink);
    for (const a of ALL) for (const f of a.frames) for (const p of f.canvas.filled()) {
      expect(PALETTE_V3.has(p.c), `${a.name} ${p.c}`).toBe(true);
      expect(ink.has(p.c), `${a.name} tem contorno`).toBe(false);
    }
  });

  it('violeta arcano só no efeito arcano', () => {
    const arcane = new Set<string>(RAMPS.arcane);
    for (const a of ALL.filter((x) => x.name !== 'fx_arcane')) for (const f of a.frames) for (const p of f.canvas.filled()) {
      expect(arcane.has(p.c), a.name).toBe(false);
    }
  });

  it('nada é cortado na borda, todo quadro tem desenho e a origem fica dentro do quadro', () => {
    for (const a of ALL) {
      expect(a.originX).toBeGreaterThan(0);
      expect(a.originX).toBeLessThan(a.frameWidth);
      expect(a.originY).toBeLessThan(a.frameHeight);
      a.frames.forEach((f, i) => {
        expect(f.canvas.width).toBe(a.frameWidth);
        expect(f.canvas.height).toBe(a.frameHeight);
        const b = f.canvas.bounds();
        expect(b, `${a.name} ${i + 1} vazio`).not.toBeNull();
        expect(b!.x).toBeGreaterThan(0);
        expect(b!.y).toBeGreaterThan(0);
        expect(b!.x + b!.w).toBeLessThan(a.frameWidth);
        expect(b!.y + b!.h).toBeLessThan(a.frameHeight);
      });
    }
  });

  it('só o projétil fica em loop; os outros tocam uma vez e somem rápido (menos de 1 s)', () => {
    for (const a of ALL) {
      expect(a.loop, a.name).toBe(a.name === 'fx_projectile');
      const total = a.frames.reduce((s, f) => s + f.ms, 0);
      expect(total, a.name).toBeLessThan(1000);
    }
  });

  it('é determinístico', () => {
    for (const e of EFFECTS3) expect(effect3(e.id).frames.map((f) => f.canvas.filled())).toEqual(effect3(e.id).frames.map((f) => f.canvas.filled()));
  });
});

describe('Interface de batalha (Etapa 5, segunda parte)', () => {
  const inPalette = (g: { filled(): { c: string }[] }, label: string) => {
    for (const p of g.filled()) expect(PALETTE_V3.has(p.c), `${label} ${p.c}`).toBe(true);
  };

  it('ícones e estados: tamanho certo, com desenho e só cores da paleta', () => {
    for (const id of UI3_ICONS) {
      const g = ui3Icon(id);
      expect([g.width, g.height]).toEqual([9, 9]);
      expect(g.filled().length, id).toBeGreaterThan(20);
      inPalette(g, id);
    }
    expect(STATUS3.map((s) => s.id)).toEqual(['defending', 'barrier', 'poison', 'burn', 'stun', 'slow', 'strong', 'weak']);
    for (const s of STATUS3) {
      const g = status3Icon(s.id);
      expect([g.width, g.height]).toEqual([7, 7]);
      inPalette(g, s.id);
    }
  });

  it('a barrinha mostra a proporção certa e nunca some enquanto há vida', () => {
    const lit = (g: ReturnType<typeof miniBar3>) => {
      let n = 0;
      for (let x = 1; x < g.width - 1; x++) if (g.get(x, 1) !== RAMPS.ink[2]) n++;
      return n;
    };
    expect(lit(miniBar3(30, 30))).toBe(20);
    expect(lit(miniBar3(15, 30))).toBe(10);
    expect(lit(miniBar3(1, 100))).toBe(1);
    expect(lit(miniBar3(0, 30))).toBe(0);
    expect(lit(miniBar3(40, 30))).toBe(20); // não passa do cheio
    for (const kind of ['hp', 'mana'] as const) inPalette(miniBar3(7, 30, kind), kind);
  });

  it('números de dano e cura ficam legíveis (com contorno) e crescem com os dígitos', () => {
    const a = damageNumber3('-6');
    const b = damageNumber3('-126');
    expect(b.width).toBeGreaterThan(a.width);
    expect(a.filled().some((p) => p.c === RAMPS.ink[1])).toBe(true);
    inPalette(damageNumber3('+12', 'heal'), 'cura');
  });

  it('seta de alvo e molduras usam só a paleta', () => {
    inPalette(targetArrow3(0), 'seta');
    expect(targetArrow3(0).filled()).not.toEqual(targetArrow3(1).filled());
    inPalette(panelFrame3(), 'painel');
    for (const s of ['up', 'down', 'off'] as const) inPalette(buttonFrame3(s), s);
    expect(buttonFrame3('up').filled()).not.toEqual(buttonFrame3('down').filled());
  });
});

describe('Rei Slime: a coroa brilha no Despertar', () => {
  it('4 quadros em loop, do tamanho do quadro do Rei, só com a paleta', () => {
    const a = kingSlime3Awaken();
    expect(a.loop).toBe(true);
    expect(a.frames).toHaveLength(4);
    for (const f of a.frames) {
      expect([f.canvas.width, f.canvas.height]).toEqual([KING3_FRAME.width, KING3_FRAME.height]);
      for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), p.c).toBe(true);
    }
  });
  it('acende tons arcanos e dourados que o Rei parado não tem', () => {
    const count = (canvas: { filled(): { c: string }[] }, col: string) => canvas.filled().filter((p) => p.c === col).length;
    const idle0 = kingSlime3Idle().frames[0].canvas;
    const glow = kingSlime3Awaken().frames[1].canvas;
    expect(count(glow, c('arcane', 3))).toBeGreaterThan(count(idle0, c('arcane', 3)) + 20);
    expect(count(glow, c('sun', 1))).toBeGreaterThan(count(idle0, c('sun', 1)) + 5);
  });
});

describe('Rei Slime', () => {
  const idle = kingSlime3Idle();
  const all = kingSlime3Animations();
  const colors = new Set(PALETTE_V3);
  it('usa só cores da paleta e cabe no quadro com folga (todas as animações)', () => {
    for (const f of all.flatMap((a) => a.frames)) {
      expect(f.canvas.width).toBe(KING3_FRAME.width);
      expect(f.canvas.height).toBe(KING3_FRAME.height);
      for (let y = 0; y < f.canvas.height; y++) for (let x = 0; x < f.canvas.width; x++) {
        const px = f.canvas.get(x, y);
        if (px === null) continue;
        expect(colors.has(px)).toBe(true);
        expect(x > 0 && x < f.canvas.width - 1 && y > 0).toBe(true);
      }
    }
  });
  it('é bem maior que o slime comum e tem a coroa (dourada) por dentro', () => {
    const king = idle.frames[0].canvas.bounds()!;
    const slime = slime3Idle().frames[0].canvas.bounds()!;
    expect(king.w).toBeGreaterThanOrEqual(slime.w * 2.5);
    expect(king.h).toBeGreaterThanOrEqual(slime.h * 2.5);
    const gold = new Set<string>(RAMPS.sun);
    let n = 0;
    const f = idle.frames[0].canvas;
    for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) if (gold.has(f.get(x, y) ?? '')) n++;
    expect(n).toBeGreaterThan(40);
  });
  it('parado: 4 quadros em loop, cada um diferente do anterior, e os pés no chão', () => {
    expect(idle.loop).toBe(true);
    expect(idle.frames).toHaveLength(4);
    idle.frames.forEach((f, i) => {
      const prev = idle.frames[(i + 3) % 4].canvas;
      let diff = 0;
      for (let y = 0; y < f.canvas.height; y++) for (let x = 0; x < f.canvas.width; x++) if (f.canvas.get(x, y) !== prev.get(x, y)) diff++;
      expect(diff).toBeGreaterThan(20);
      const b = f.canvas.bounds()!;
      expect(b.y + b.h).toBe(KING3_FRAME.originY + 1);
    });
  });
  it('é determinístico', () => {
    const a = kingSlime3Idle().frames[1].canvas;
    const b = kingSlime3Idle().frames[1].canvas;
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) expect(a.get(x, y)).toBe(b.get(x, y));
  });
  it('tem as 5 animações, cada quadro diferente do anterior, e só o parado em loop', () => {
    expect(all.map((a) => a.name)).toEqual(['king_slime_idle', 'king_slime_attack', 'king_slime_summon', 'king_slime_hurt', 'king_slime_death']);
    for (const a of all) {
      expect(a.loop).toBe(a.name === 'king_slime_idle');
      a.frames.forEach((f, i) => {
        if (i === 0) return;
        const prev = a.frames[i - 1].canvas;
        let diff = 0;
        for (let y = 0; y < f.canvas.height; y++) for (let x = 0; x < f.canvas.width; x++) if (f.canvas.get(x, y) !== prev.get(x, y)) diff++;
        expect(diff).toBeGreaterThan(20);
      });
    }
    expect(KING3_ATTACK_HIT_FRAME).toBeLessThan(all[1].frames.length);
  });
  it('gerar slime termina com um slime comum igualzinho ao parado, no lugar combinado', () => {
    const last = kingSlime3Summon().frames.at(-1)!.canvas;
    const slime = drawSlime3(24, 15);
    const ox = KING3_FRAME.originX + KING3_SPAWN_DX - ENEMY3_FRAME.originX;
    const oy = KING3_FRAME.originY - ENEMY3_FRAME.originY;
    let n = 0;
    for (let y = 0; y < slime.height; y++) for (let x = 0; x < slime.width; x++) {
      const col = slime.get(x, y);
      if (!col) continue;
      expect(last.get(ox + x, oy + y)).toBe(col);
      n++;
    }
    expect(n).toBeGreaterThan(100);
    expect(slime3Idle().frames[0].canvas.get(ENEMY3_FRAME.originX, ENEMY3_FRAME.originY - 5)).toBe(slime.get(ENEMY3_FRAME.originX, ENEMY3_FRAME.originY - 5));
  });
  it('na derrota vira uma poça baixa com a coroa caída', () => {
    const last = kingSlime3Death().frames.at(-1)!.canvas;
    const b = last.bounds()!;
    expect(b.h).toBeLessThan(20);
    const gold = new Set<string>(RAMPS.sun);
    let n = 0;
    for (let y = 0; y < last.height; y++) for (let x = 0; x < last.width; x++) if (gold.has(last.get(x, y) ?? '')) n++;
    expect(n).toBeGreaterThan(40);
  });
});

describe('Cutscene da carta: amostra da torre', () => {
  it('tem o tamanho do Bosque, sem buracos e só com cores da paleta v3', async () => {
    const { towerInterior, TOWER3_SIZE } = await import('../src/art/v3/tower');
    const { PALETTE_V3: pal } = await import('../src/art/v3/palette');
    const g = towerInterior();
    expect([g.width, g.height]).toEqual([TOWER3_SIZE.width, TOWER3_SIZE.height]);
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const col = g.get(x, y);
        expect(col, `buraco em ${x},${y}`).not.toBeNull();
        expect(pal.has(col!), `cor fora da paleta em ${x},${y}: ${col}`).toBe(true);
      }
    }
  });

  it('é sempre o mesmo desenho', async () => {
    const { towerInterior } = await import('../src/art/v3/tower');
    expect(towerInterior().toSvg()).toBe(towerInterior().toSvg());
  });

  it('animação: 8 quadros em loop, paleta v3, e cada quadro muda algo (chama, poeira ou respiração)', async () => {
    const { towerAnimation } = await import('../src/art/v3/tower');
    const { PALETTE_V3: pal } = await import('../src/art/v3/palette');
    const anim = towerAnimation();
    expect(anim.loop).toBe(true);
    expect(anim.frames).toHaveLength(8);
    const svgs = anim.frames.map((f) => f.canvas.toSvg());
    for (let i = 0; i < svgs.length; i++) expect(svgs[i]).not.toBe(svgs[(i + 1) % svgs.length]);
    for (const f of anim.frames) for (const p of f.canvas.filled()) expect(pal.has(p.c)).toBe(true);
  });

  it('a animação só mexe perto da vela, do feixe e do aprendiz (o resto fica parado)', async () => {
    const { towerAnimation } = await import('../src/art/v3/tower');
    const [a, b] = [towerAnimation().frames[0].canvas, towerAnimation().frames[3].canvas];
    let changed = 0;
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (a.get(x, y) !== b.get(x, y)) changed++;
    expect(changed).toBeGreaterThan(0);
    expect(changed).toBeLessThan(a.width * a.height * 0.05);
  });

  it('pergaminho da carta: paleta v3, lacre de cera e borda escura', async () => {
    const { letterParchment, LETTER3_SIZE } = await import('../src/art/v3/tower');
    const { PALETTE_V3: pal, c } = await import('../src/art/v3/palette');
    const g = letterParchment();
    expect([g.width, g.height]).toEqual([LETTER3_SIZE.width, LETTER3_SIZE.height]);
    const cols = new Set(g.filled().map((p) => p.c));
    for (const col of cols) expect(pal.has(col)).toBe(true);
    expect(cols.has(c('fungus', 2))).toBe(true); // cera
    expect(cols.has(c('ink', 1))).toBe(true); // contorno
  });
});
