import { describe, expect, it } from 'vitest';
import { FOREST3_SIZE } from '../src/art/v3/forest';
import { mage3Idle } from '../src/art/v3/mage';
import { PALETTE_V3, RAMPS } from '../src/art/v3/palette';
import { ENEMY3_FRAME } from '../src/art/v3/enemy';
import { buriedVillage } from '../src/art/v3/village';
import { ROOT3_ATTACK_HIT_FRAME, crawlingRoot3Animations } from '../src/art/v3/crawlingRoot';
import { CELLAR_RAT3_ATTACK_HIT_FRAME, cellarRat3Animations } from '../src/art/v3/cellarRat';
import { rat3Idle } from '../src/art/v3/rat';
import { LANTERN3_ATTACK_HIT_FRAME, lantern3Animations, lantern3Heal, lantern3Spores } from '../src/art/v3/lantern';
import { ENEMIES, FUNGO_LANTERNA_HEAL } from '../src/game/enemies/catalog';
import { SENTINEL3_ATTACK_HIT_FRAME, sentinel3Animations } from '../src/art/v3/sentinel';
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
} from '../src/art/v3/crownLord';

const RAMP_OF = new Map<string, string>(Object.entries(RAMPS).flatMap(([name, cols]) => cols.map((col): [string, string] => [col, name])));

describe('Região 2: amostra da vila enterrada', () => {
  const g = buriedVillage(1);

  it('as rampas novas (pedra, lamparina, fungos) existem e vão do escuro ao claro', () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    };
    for (const ramp of ['stone', 'lamp', 'glow'] as const) {
      const cols = RAMPS[ramp];
      expect(cols.length).toBeGreaterThanOrEqual(5);
      for (let i = 1; i < cols.length; i++) expect(lum(cols[i]), `${ramp} ${i}`).toBeGreaterThan(lum(cols[i - 1]));
    }
  });

  it('usa só cores da paleta e preenche a tela inteira (320×180)', () => {
    expect(g.width).toBe(FOREST3_SIZE.width);
    expect(g.height).toBe(FOREST3_SIZE.height);
    const filled = g.filled();
    expect(filled.length).toBe(g.width * g.height);
    for (const p of filled) expect(PALETTE_V3.has(p.c), p.c).toBe(true);
  });

  it('é sempre igual para a mesma variação', () => {
    expect(buriedVillage(1).filled()).toEqual(g.filled());
  });

  it('é escura de verdade: a maior parte da tela usa os tons de baixo das rampas', () => {
    let dark = 0;
    for (const p of g.filled()) {
      const ramp = RAMP_OF.get(p.c)!;
      const i = (RAMPS as Record<string, readonly string[]>)[ramp].indexOf(p.c);
      if (i <= 2) dark++;
    }
    expect(dark / (g.width * g.height)).toBeGreaterThan(0.6);
  });

  it('tem luz âmbar (lamparinas) e azulada (fungos)', () => {
    const ramps = new Set(g.filled().map((p) => RAMP_OF.get(p.c)));
    expect(ramps.has('lamp')).toBe(true);
    expect(ramps.has('glow')).toBe(true);
    expect(ramps.has('stone')).toBe(true);
  });

  it('o caminho onde se luta fica livre (sem raiz, madeira, fungo ou luz solta)', () => {
    const blocked = new Set(['wood', 'bark', 'glow', 'lamp', 'haze']);
    for (let y = 146; y <= 156; y++) {
      for (let x = 76; x <= 250; x++) {
        const ramp = RAMP_OF.get(g.get(x, y)!);
        expect(blocked.has(ramp!), `(${x}, ${y}) ${ramp}`).toBe(false);
      }
    }
  });
});

describe('Região 2: amostra da Raiz Rastejante', () => {
  const anims = crawlingRoot3Animations();
  const [idle, attack, hurt, death] = anims;
  const lowest = (cv: (typeof idle.frames)[number]['canvas']) => {
    const b = cv.bounds()!;
    return b.y + b.h - 1;
  };

  it('4 animações com nomes da região, só a parada em loop, e o acerto num quadro que existe', () => {
    expect(anims.map((a) => a.name)).toEqual(['idle', 'attack', 'hurt', 'death'].map((x) => `root_village_${x}`));
    expect(idle.loop).toBe(true);
    expect([attack, hurt, death].every((a) => !a.loop)).toBe(true);
    expect(ROOT3_ATTACK_HIT_FRAME).toBeLessThan(attack.frames.length);
    expect(idle.originX).toBe(ENEMY3_FRAME.originX);
    expect(idle.originY).toBe(ENEMY3_FRAME.originY);
  });

  it('usa só cores da paleta e nada sai cortado do quadro', () => {
    for (const anim of anims) {
      anim.frames.forEach((f, i) => {
        for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${i + 1} ${p.c}`).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(f.canvas.width);
      });
    }
  });

  it('parada e recebendo dano pisa na linha de origem; a derrota termina no chão', () => {
    for (const anim of [idle, hurt]) anim.frames.forEach((f, i) => expect(lowest(f.canvas), `${anim.name} ${i + 1}`).toBe(anim.originY));
    expect(lowest(death.frames[death.frames.length - 1].canvas)).toBe(death.originY);
  });

  it('na derrota o nó murcha (fica mais baixo) e os fungos se apagam', () => {
    const top = (i: number) => death.frames[i].canvas.bounds()!.y;
    const last = death.frames.length - 1;
    expect(top(last)).toBeGreaterThan(idle.frames[0].canvas.bounds()!.y + 3);
    const bright = new Set<string>(RAMPS.glow.slice(2));
    expect(death.frames[last].canvas.filled().some((p) => bright.has(p.c))).toBe(false);
    expect(idle.frames[0].canvas.filled().some((p) => bright.has(p.c))).toBe(true);
  });

  it('cada quadro é diferente do anterior', () => {
    for (const anim of anims) {
      for (let i = 1; i < anim.frames.length; i++) {
        expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
      }
    }
  });

  it('é menor que o mago, mas larga (rasteja)', () => {
    const mage = mage3Idle().frames[0].canvas.bounds()!;
    const b = idle.frames[0].canvas.bounds()!;
    expect(b.h).toBeLessThan(mage.h * 0.6);
    expect(b.w).toBeGreaterThan(b.h);
  });

  it('no golpe a raiz avança (para a esquerda) em direção ao mago', () => {
    const left = (i: number) => attack.frames[i].canvas.bounds()!.x;
    expect(left(ROOT3_ATTACK_HIT_FRAME)).toBeLessThan(idle.frames[0].canvas.bounds()!.x);
  });
});

describe('Região 2: Rato do Porão', () => {
  const anims = cellarRat3Animations();
  const [idle, attack, hurt, death] = anims;
  const forestRat = rat3Idle().frames[0].canvas.bounds()!;
  const lowest = (cv: (typeof idle.frames)[number]['canvas']) => {
    const b = cv.bounds()!;
    return b.y + b.h - 1;
  };

  it('4 animações com nomes da região, só a parada em loop, e o acerto num quadro que existe', () => {
    expect(anims.map((a) => a.name)).toEqual(['idle', 'attack', 'hurt', 'death'].map((x) => `cellarRat_village_${x}`));
    expect(idle.loop).toBe(true);
    expect([attack, hurt, death].every((a) => !a.loop)).toBe(true);
    expect(CELLAR_RAT3_ATTACK_HIT_FRAME).toBeLessThan(attack.frames.length);
    expect(idle.originX).toBe(ENEMY3_FRAME.originX);
    expect(idle.originY).toBe(ENEMY3_FRAME.originY);
  });

  it('usa só cores da paleta e nada sai cortado do quadro', () => {
    for (const anim of anims) {
      anim.frames.forEach((f, i) => {
        for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${i + 1} ${p.c}`).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(f.canvas.width);
      });
    }
  });

  it('parado e recebendo dano pisa na linha de origem; a derrota termina no chão', () => {
    for (const anim of [idle, hurt]) anim.frames.forEach((f, i) => expect(lowest(f.canvas), `${anim.name} ${i + 1}`).toBe(anim.originY));
    expect(lowest(death.frames[death.frames.length - 1].canvas)).toBe(death.originY);
  });

  it('cada quadro é diferente do anterior', () => {
    for (const anim of anims) {
      for (let i = 1; i < anim.frames.length; i++) {
        expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
      }
    }
  });

  it('é maior que o Rato do Bosque, mas ainda menor que o mago', () => {
    const b = idle.frames[0].canvas.bounds()!;
    expect(b.w).toBeGreaterThan(forestRat.w);
    expect(b.h).toBeGreaterThan(forestRat.h);
    expect(b.h).toBeLessThan(mage3Idle().frames[0].canvas.bounds()!.h * 0.6);
  });

  it('é mais escuro que o Rato do Bosque: o pelo usa a pedra fria, não o marrom', () => {
    const ramps = (anim: typeof idle) => {
      const count = new Map<string, number>();
      for (const p of anim.frames[0].canvas.filled()) count.set(RAMP_OF.get(p.c)!, (count.get(RAMP_OF.get(p.c)!) ?? 0) + 1);
      return count;
    };
    const cellar = ramps(idle);
    expect(cellar.get('rag') ?? 0).toBe(0);
    expect(cellar.get('stone') ?? 0).toBeGreaterThan(100);
    // O olho guarda um pontinho da luz da lamparina; fechado, some
    expect(cellar.get('lamp')).toBe(1);
    expect(hurt.frames[0].canvas.filled().some((p) => RAMP_OF.get(p.c) === 'lamp')).toBe(false);
  });

  it('no golpe avança (para a esquerda) em direção ao mago', () => {
    expect(attack.frames[CELLAR_RAT3_ATTACK_HIT_FRAME].canvas.bounds()!.x).toBeLessThan(idle.frames[0].canvas.bounds()!.x);
  });
});

describe('Região 2: Fungo-Lanterna', () => {
  const anims = lantern3Animations();
  const [idle, attack, hurt, death] = anims;
  const heal = lantern3Heal();
  const all = [...anims, heal];
  const lowest = (cv: (typeof idle.frames)[number]['canvas']) => {
    const b = cv.bounds()!;
    return b.y + b.h - 1;
  };
  const glowCount = (cv: (typeof idle.frames)[number]['canvas'], from: number) =>
    cv.filled().filter((p) => RAMP_OF.get(p.c) === 'glow' && RAMPS.glow.indexOf(p.c as never) >= from).length;

  it('4 animações e a de curar, com nomes da região; o ataque solta os esporos num quadro que existe', () => {
    expect(anims.map((a) => a.name)).toEqual(['idle', 'attack', 'hurt', 'death'].map((x) => `lantern_village_${x}`));
    expect(heal.name).toBe('lantern_village_heal');
    expect(idle.loop).toBe(true);
    expect([attack, hurt, death, heal].every((a) => !a.loop)).toBe(true);
    expect(LANTERN3_ATTACK_HIT_FRAME).toBeLessThan(attack.frames.length);
  });

  it('usa só cores da paleta e nada sai cortado do quadro', () => {
    for (const anim of all) {
      anim.frames.forEach((f, i) => {
        for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${i + 1} ${p.c}`).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(f.canvas.width);
      });
    }
  });

  it('é fixo: nunca sai do lugar e sempre pisa na linha de origem (o toco não se mexe)', () => {
    // Posição do toco: as colunas mais à esquerda e à direita da madeira, rente ao chão
    const stump = (cv: (typeof idle.frames)[number]['canvas']) => {
      const xs = cv.crop(0, idle.originY - 2, cv.width, 2).filled().filter((p) => RAMP_OF.get(p.c) === 'bark').map((p) => p.x);
      return [Math.min(...xs), Math.max(...xs)];
    };
    const rest = JSON.stringify(stump(idle.frames[0].canvas));
    for (const anim of all) {
      anim.frames.forEach((f, i) => {
        expect(lowest(f.canvas), `${anim.name} ${i + 1}`).toBe(anim.originY);
        expect(JSON.stringify(stump(f.canvas)), `${anim.name} ${i + 1}`).toBe(rest);
      });
    }
  });

  it('cada quadro é diferente do anterior', () => {
    for (const anim of all) {
      for (let i = 1; i < anim.frames.length; i++) {
        expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
      }
    }
  });

  it('brilha: ao curar acende mais que parado; derrotado, apaga', () => {
    const idleGlow = glowCount(idle.frames[0].canvas, 4);
    expect(idleGlow).toBeGreaterThan(5);
    expect(Math.max(...heal.frames.map((f) => glowCount(f.canvas, 4)))).toBeGreaterThan(idleGlow * 1.5);
    expect(glowCount(death.frames[death.frames.length - 1].canvas, 3)).toBe(0);
  });

  it('é menor que o mago', () => {
    const mage = mage3Idle().frames[0].canvas.bounds()!;
    expect(idle.frames[0].canvas.bounds()!.h).toBeLessThan(mage.h * 0.6);
  });

  it('os esporos saem pela frente e usam o brilho azulado', () => {
    const proj = lantern3Spores();
    expect(proj.fromX).toBeLessThan(0);
    expect(proj.frames.length).toBe(2);
    for (const f of proj.frames) for (const p of f.filled()) expect(RAMP_OF.get(p.c)).toBe('glow');
  });

  it('no catálogo, o Fungo-Lanterna usa a regra de cura decidida', () => {
    expect(ENEMIES.fungo.name).toBe('Fungo-Lanterna');
    expect(ENEMIES.fungo.heal).toEqual(FUNGO_LANTERNA_HEAL);
  });
});

describe('Região 2: Sentinela Oca', () => {
  const anims = sentinel3Animations();
  const [idle, attack, hurt, death] = anims;
  const lowest = (cv: (typeof idle.frames)[number]['canvas']) => {
    const b = cv.bounds()!;
    return b.y + b.h - 1;
  };
  const has = (cv: (typeof idle.frames)[number]['canvas'], ramp: string) => cv.filled().some((p) => RAMP_OF.get(p.c) === ramp);

  it('4 animações com nomes da região, só a parada em loop, e o acerto num quadro que existe', () => {
    expect(anims.map((a) => a.name)).toEqual(['idle', 'attack', 'hurt', 'death'].map((x) => `sentinel_village_${x}`));
    expect(idle.loop).toBe(true);
    expect([attack, hurt, death].every((a) => !a.loop)).toBe(true);
    expect(SENTINEL3_ATTACK_HIT_FRAME).toBeLessThan(attack.frames.length);
  });

  it('usa só cores da paleta e nada sai cortado do quadro', () => {
    for (const anim of anims) {
      anim.frames.forEach((f, i) => {
        for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${i + 1} ${p.c}`).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(f.canvas.width);
      });
    }
  });

  it('pisa na linha de origem parada, no dano e no golpe; a derrota termina no chão', () => {
    for (const anim of [idle, hurt, attack]) anim.frames.forEach((f, i) => expect(lowest(f.canvas), `${anim.name} ${i + 1}`).toBe(anim.originY));
    expect(lowest(death.frames[death.frames.length - 1].canvas)).toBe(death.originY);
  });

  it('cada quadro é diferente do anterior', () => {
    for (const anim of anims) {
      for (let i = 1; i < anim.frames.length; i++) {
        expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
      }
    }
  });

  it('é de ferro (pedra fria), com escudo de madeira, musgo e o brilho de fungo no elmo', () => {
    const f = idle.frames[0].canvas;
    expect(has(f, 'stone')).toBe(true);
    expect(has(f, 'wood')).toBe(true);
    expect(has(f, 'moss')).toBe(true);
    expect(has(f, 'glow')).toBe(true);
  });

  it('o brilho no elmo some quando ela é derrotada', () => {
    expect(has(death.frames[death.frames.length - 1].canvas, 'glow')).toBe(false);
  });

  it('tem o tamanho do mago (pedido do usuário); derrotada, fica baixa (peças no chão)', () => {
    const mage = mage3Idle().frames[0].canvas.bounds()!;
    const b = idle.frames[0].canvas.bounds()!;
    expect(b.h).toBeGreaterThanOrEqual(mage.h * 0.9);
    expect(b.h).toBeLessThanOrEqual(mage.h + 3);
    expect(death.frames[death.frames.length - 1].canvas.bounds()!.h).toBeLessThan(16);
  });

  it('na derrota, uma sombra sobe de dentro da armadura e se desfaz', () => {
    const dark = (i: number) => death.frames[i].canvas.filled().filter((p) => p.c === RAMPS.ink[0]).length;
    const top = (i: number) => death.frames[i].canvas.bounds()!.y;
    const last = death.frames.length - 1;
    // A sombra cresce para cima (a figura fica cada vez mais alta) e depois some
    expect(top(5)).toBeLessThan(top(4));
    expect(top(5)).toBeLessThan(top(last) - 30);
    expect(dark(5)).toBeGreaterThan(dark(last) + 100);
    expect(dark(7)).toBeLessThan(dark(5));
    // Borda fria (o azul do brilho que havia no elmo) enquanto ela está inteira
    expect(has(death.frames[5].canvas, 'glow')).toBe(true);
  });

  it('no golpe avança (para a esquerda) em direção ao mago', () => {
    expect(attack.frames[SENTINEL3_ATTACK_HIT_FRAME].canvas.bounds()!.x).toBeLessThan(idle.frames[0].canvas.bounds()!.x);
  });

  it('no catálogo: defesa física alta e nenhuma resistência mágica', () => {
    const st = ENEMIES.sentinela.stats;
    expect(ENEMIES.sentinela.name).toBe('Sentinela Oca');
    // Entre os inimigos comuns (o chefe da vila e o guarda que ele chama ficam de fora).
    const common = Object.values(ENEMIES).filter((e) => !['sentinela', 'guarda', 'coroa'].includes(e.id));
    for (const other of common) expect(st.defense, other.id).toBeGreaterThan(other.stats.defense);
    expect(st.resist).toBe(0);
  });
});

describe('Região 2: Dono da Coroa, de armadura (aprovado em 15/12/2026)', () => {
  const anims = crownLord3Animations();
  const [idle, attack, hurt, fall] = anims;
  const shadowAnims = crownShadow3Animations();
  const [shadowIdle, shadowAttack, shadowHurt, shadowDeath] = shadowAnims;
  const charge = crownShadow3Charge();
  const charged = crownShadow3Charged();
  const heavy = crownShadow3Heavy();
  const all = [...anims, ...shadowAnims, charge, charged, heavy];
  const has = (cv: (typeof idle.frames)[number]['canvas'], ramp: string) => cv.filled().some((p) => RAMP_OF.get(p.c) === ramp);
  const height = (cv: (typeof idle.frames)[number]['canvas']) => cv.bounds()!.h;

  it('animações: parado (em loop), ataque, dano e a troca de fase; a sombra parada em loop', () => {
    expect(all.map((a) => a.name)).toEqual(
      ['idle', 'attack', 'hurt', 'fall', 'shadow_idle', 'shadow_attack', 'shadow_hurt', 'shadow_death', 'shadow_charge', 'shadow_charged', 'shadow_heavy'].map(
        (x) => `crownlord_village_${x}`,
      ),
    );
    expect(charged.loop).toBe(true);
    expect([shadowAttack, shadowHurt, shadowDeath, charge, heavy].every((a) => !a.loop)).toBe(true);
    expect(CROWN_SHADOW3_ATTACK_HIT_FRAME).toBeLessThan(shadowAttack.frames.length);
    expect(CROWN_SHADOW3_HEAVY_HIT_FRAME).toBeLessThan(heavy.frames.length);
    expect(idle.loop).toBe(true);
    expect(shadowIdle.loop).toBe(true);
    expect([attack, hurt, fall].every((a) => !a.loop)).toBe(true);
    expect(CROWN_LORD3_ATTACK_HIT_FRAME).toBeLessThan(attack.frames.length);
  });

  it('a sombra: o aviso acende o aro (lamp[5]), que fica aceso em "pronta"; o ataque estica para a esquerda', () => {
    const lit = (a: (typeof all)[number], i: number) => a.frames[i].canvas.filled().some((p) => p.c === RAMPS.lamp[5]);
    expect(lit(shadowIdle, 0)).toBe(false);
    expect(lit(charge, charge.frames.length - 1)).toBe(true);
    expect(charged.frames.every((_, i) => i === 1 || lit(charged, i))).toBe(true);
    const left = (a: (typeof all)[number], i: number) => a.frames[i].canvas.bounds()!.x;
    expect(left(shadowAttack, CROWN_SHADOW3_ATTACK_HIT_FRAME)).toBeLessThan(left(shadowIdle, 0) - 15);
    expect(left(heavy, CROWN_SHADOW3_HEAVY_HIT_FRAME)).toBeLessThan(left(shadowIdle, 0) - 15);
    // O golpe forte termina igual à sombra parada; a derrota termina só com as peças e o aro apagado no chão
    expect(heavy.frames.at(-1)!.canvas.filled()).not.toEqual([]);
    const last = shadowDeath.frames.at(-1)!.canvas;
    expect(last.filled().some((p) => p.c === RAMPS.ink[0] && p.y < 60)).toBe(false);
    expect(last.bounds()!.y).toBeGreaterThan(70);
  });

  it('o sopro e a onda de sombra: só cores da paleta, a onda é maior e tem a brasa do aro', () => {
    const bolt = crownShadow3Bolt();
    const wave = crownShadow3Wave();
    const okColors = new Set<string>(Object.values(RAMPS).flat());
    for (const f of [...bolt.frames, ...wave.frames]) for (const p of f.filled()) expect(okColors.has(p.c)).toBe(true);
    expect(wave.frames[0].filled().length).toBeGreaterThan(bolt.frames[0].filled().length * 2);
    expect(wave.frames[0].filled().some((p) => p.c === RAMPS.lamp[3])).toBe(true);
  });

  it('a troca de fase termina igual ao primeiro quadro da sombra parada (sem pulo na tela)', () => {
    expect(fall.frames[fall.frames.length - 1].canvas.filled()).toEqual(shadowIdle.frames[0].canvas.filled());
  });

  it('a sombra: mais alta que o mago, sobre as peças no chão, com a brasa nos olhos, o aro de latão e a borda âmbar', () => {
    const f = shadowIdle.frames[0].canvas;
    const b = f.bounds()!;
    expect(b.y + b.h - 1).toBe(shadowIdle.originY);
    expect(b.h).toBeGreaterThan(height(mage3Idle().frames[0].canvas));
    for (const ramp of ['stone', 'ink', 'lamp', 'trim', 'rag']) expect(has(f, ramp), ramp).toBe(true);
    expect(f.filled().some((p) => p.c === RAMPS.lamp[4])).toBe(true); // olhos
    expect(f.filled().filter((p) => p.c === RAMPS.lamp[1]).length).toBeGreaterThan(20); // borda
    // A sombra sobe: na troca de fase o topo vai subindo
    const tops = fall.frames.slice(3).map((fr) => fr.canvas.bounds()!.y);
    for (let i = 1; i < tops.length - 2; i++) expect(tops[i], `quadro ${i + 4}`).toBeLessThanOrEqual(tops[i - 1]);
  });

  it('usa só cores da paleta, nada sai cortado do quadro e pisa na linha de origem', () => {
    for (const anim of all) {
      anim.frames.forEach((f, i) => {
        for (const p of f.canvas.filled()) expect(PALETTE_V3.has(p.c), `${anim.name} ${i + 1} ${p.c}`).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.y, `${anim.name} ${i + 1}`).toBeGreaterThan(0);
        expect(b.x + b.w, `${anim.name} ${i + 1}`).toBeLessThan(f.canvas.width);
        expect(b.y + b.h - 1, `${anim.name} ${i + 1}`).toBe(anim.originY);
      });
    }
  });

  it('cada quadro é diferente do anterior', () => {
    for (const anim of all) {
      for (let i = 1; i < anim.frames.length; i++) {
        expect(anim.frames[i].canvas.filled(), `${anim.name} ${i + 1}`).not.toEqual(anim.frames[i - 1].canvas.filled());
      }
    }
  });

  it('é maior que o mago e que a Sentinela', () => {
    const lord = height(idle.frames[0].canvas);
    expect(lord).toBeGreaterThan(height(mage3Idle().frames[0].canvas) * 1.15);
    expect(lord).toBeGreaterThan(height(sentinel3Animations()[0].frames[0].canvas));
  });

  it('gasto e abandonado: ferro, ferrugem, pano sujo, musgo, raiz, o aro de latão e a brasa fraca no visor', () => {
    const f = idle.frames[0].canvas;
    for (const ramp of ['stone', 'fungus', 'rag', 'moss', 'bark', 'trim', 'lamp']) expect(has(f, ramp), ramp).toBe(true);
    // Sem luxo: nada do ouro claro (as duas cores mais claras da lamparina e do acabamento)
    for (const col of [RAMPS.lamp[5], RAMPS.trim[3]]) expect(f.filled().some((p) => p.c === col), col).toBe(false);
    // A brasa pulsa: o quadro 2 tem uma cor da lamparina que o quadro 1 não tem
    expect(idle.frames[1].canvas.filled().some((p) => p.c === RAMPS.lamp[4])).toBe(true);
    expect(f.filled().some((p) => p.c === RAMPS.lamp[4])).toBe(false);
  });

  it('no golpe avança (para a esquerda) em direção ao mago', () => {
    expect(attack.frames[CROWN_LORD3_ATTACK_HIT_FRAME].canvas.bounds()!.x).toBeLessThan(idle.frames[0].canvas.bounds()!.x);
  });
});
