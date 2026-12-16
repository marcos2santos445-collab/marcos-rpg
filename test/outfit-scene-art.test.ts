import { describe, expect, it } from 'vitest';
import { OUTFIT_SCENE3_FRAME, OUTFIT_SCENE3_STAGE, outfitScene3, outfitSceneBackdrop3, outfitSceneRest3 } from '../src/art/v3/outfitScene';
import { FOREST3_SIZE, GROUND3_Y } from '../src/art/v3/forest';
import { OUTFIT_SCENE, isStoryId, needsOutfitScene } from '../src/game/story/bosque';
import { loadSave, markStorySeen, type KeyValueStorage } from '../src/storage/save';
import { PALETTE_V3, RAMPS } from '../src/art/v3/palette';
import { OUTFIT_TEXT, mageOutfit } from '../src/game/characters/mage';

const has = (pts: { c: string }[], ramp: keyof typeof RAMPS) => pts.some((p) => (RAMPS[ramp] as readonly string[]).includes(p.c));

describe('cena da primeira roupa (amostra, 15/12/2026)', () => {
  const scene = outfitScene3();
  const rest = outfitSceneRest3();

  it('toca uma vez (~4,4 s) e depois fica em loop, parado de Trapos', () => {
    expect(scene.loop).toBe(false);
    expect(rest.loop).toBe(true);
    const ms = scene.frames.reduce((t, f) => t + f.ms, 0);
    expect(ms).toBeGreaterThan(3500);
    expect(ms).toBeLessThan(5500);
  });

  it('só cores da paleta, nada cortado e os pés na origem', () => {
    for (const anim of [scene, rest]) {
      for (const f of anim.frames) {
        const px = f.canvas.filled();
        for (const p of px) expect(PALETTE_V3.has(p.c)).toBe(true);
        const b = f.canvas.bounds()!;
        expect(b.x).toBeGreaterThan(0);
        expect(b.y).toBeGreaterThan(0);
        expect(b.x + b.w).toBeLessThan(OUTFIT_SCENE3_FRAME.width);
        expect(b.y + b.h - 1).toBeLessThanOrEqual(OUTFIT_SCENE3_FRAME.originY);
      }
    }
  });

  it('começa de túnica franjada e termina de Trapos; a poça do Rei fica no chão o tempo todo', () => {
    const first = scene.frames[0].canvas.filled();
    const last = scene.frames[scene.frames.length - 1].canvas.filled();
    expect(has(first, 'tunic')).toBe(true);
    expect(has(last, 'tunic')).toBe(false);
    for (const f of [...scene.frames, ...rest.frames]) expect(has(f.canvas.filled(), 'slime')).toBe(true);
    // A poeira cobre a troca: há quadros com a nuvem (cor de terra clara) no meio
    expect(scene.frames.filter((f) => f.canvas.filled().filter((p) => p.c === RAMPS.rag[5]).length > 100).length).toBeGreaterThanOrEqual(2);
  });

  it('o galho não ganha cor arcana na cena (o brilho é só da vitória, em dourado)', () => {
    for (const f of [...scene.frames, ...rest.frames]) expect(has(f.canvas.filled(), 'arcane')).toBe(false);
  });

  it('a frase da cena é curta', () => {
    expect(OUTFIT_TEXT.trapos.scene.length).toBeLessThan(60);
  });
});

describe('a cena da roupa no jogo', () => {
  it('o recorte cabe no cenário e o mago (com a poça) fica dentro dele', () => {
    const { view, mageX } = OUTFIT_SCENE3_STAGE;
    expect(view.x).toBeGreaterThanOrEqual(0);
    expect(view.y).toBeGreaterThanOrEqual(0);
    expect(view.x + view.w).toBeLessThanOrEqual(FOREST3_SIZE.width);
    expect(view.y + view.h).toBeLessThanOrEqual(FOREST3_SIZE.height);
    expect(view.w / view.h).toBeCloseTo(16 / 9, 2);
    for (const f of [...outfitScene3().frames, ...outfitSceneRest3().frames]) {
      const b = f.canvas.bounds()!;
      const left = mageX - OUTFIT_SCENE3_FRAME.originX + b.x;
      const top = GROUND3_Y - OUTFIT_SCENE3_FRAME.originY + b.y;
      expect(left).toBeGreaterThan(view.x);
      expect(left + b.w).toBeLessThan(view.x + view.w);
      expect(top).toBeGreaterThan(view.y);
    }
    const bg = outfitSceneBackdrop3();
    expect(bg.width).toBe(FOREST3_SIZE.width);
    for (const p of bg.filled()) expect(PALETTE_V3.has(p.c)).toBe(true);
  });

  it('aparece quando o mago já está de Trapos e a cena não foi vista; depois, não mais', () => {
    expect(needsOutfitScene(mageOutfit([]), [])).toBe(false);
    expect(needsOutfitScene(mageOutfit(['bosque-12']), [])).toBe(true);
    // Quem já tinha vencido o Rei e lido o epílogo antes da cena existir também vê
    expect(needsOutfitScene(mageOutfit(['bosque-12']), ['epilogo', 'vila-candeia'])).toBe(true);
    expect(needsOutfitScene(mageOutfit(['bosque-12']), [OUTFIT_SCENE.id])).toBe(false);
  });

  it('ver a cena fica guardado no save (e sobrevive a recarregar)', () => {
    const data: Record<string, string> = {};
    const storage: KeyValueStorage = {
      getItem: (k) => data[k] ?? null,
      setItem: (k, v) => {
        data[k] = v;
      }
    };
    expect(isStoryId(OUTFIT_SCENE.id)).toBe(true);
    markStorySeen(storage, [OUTFIT_SCENE.id]);
    expect(loadSave(storage).seenStory).toContain(OUTFIT_SCENE.id);
  });
});
