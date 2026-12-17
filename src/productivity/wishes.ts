/**
 * Lista de desejos: coisas que você quer conquistar (ex.: "celular novo").
 * Só lógica, sem tela. Dinheiro sempre em centavos (número inteiro) para não errar contas.
 *
 * - Recompensa pelo tamanho (WISHES.rewards), paga uma vez ao marcar "Consegui!".
 * - Fora do teto diário, mas dentro do teto semanal de conquistas grandes,
 *   junto com os objetivos de Ano e Vida (15/12/2026).
 * - Preço e "guardado" são opcionais e só servem para acompanhar; não dão XP.
 */
import { WISHES } from '../core/balance';
import type { SaveData } from '../storage/save';
import { giveBackWeeklyRoom, takeWeeklyRoom } from './goals';

export type WishSize = keyof typeof WISHES.rewards;

export const WISH_SIZES: readonly { id: WishSize; label: string; hint: string }[] = [
  { id: 'pequena', label: 'Pequena', hint: 'Um livro, um jogo' },
  { id: 'media', label: 'Média', hint: 'Um fone, uma roupa boa' },
  { id: 'grande', label: 'Grande', hint: 'Um celular, um notebook' },
  { id: 'sonho', label: 'Sonho', hint: 'Um carro, uma viagem' },
];

/**
 * Categorias prontas, escolhidas por fichas (17/12/2026). Dá para criar outras ("+ Nova").
 * "Geral" é quem não tem categoria (guardado como '').
 */
export const WISH_CATEGORIES: readonly { name: string; hint?: string }[] = [
  { name: 'Roupas' },
  { name: 'Casa', hint: 'móveis e utensílios' },
  { name: 'Jogos' },
  { name: 'Livros' },
  { name: 'Eletrônicos' },
  { name: 'Viagens' },
  { name: 'Experiências' },
];
export const DEFAULT_WISH_CATEGORIES: readonly string[] = WISH_CATEGORIES.map((c) => c.name);
export const GENERAL_CATEGORY = 'Geral';
/** Nomes antigos que viraram outra categoria pronta. */
const CATEGORY_ALIASES: Record<string, string> = { 'itens para casa': 'Casa' };

export interface Wish {
  id: string;
  title: string;
  size: WishSize;
  /** Subcategoria (ex.: "Jogos"). '' = sem categoria. */
  category: string;
  /** Preço estimado em centavos, ou null. */
  priceCents: number | null;
  /** Quanto já foi guardado, em centavos. */
  savedCents: number;
  createdAt: number;
  doneAt: number | null;
  /** O que foi pago ao conseguir (para poder desfazer). */
  paid: { xp: number; gold: number } | null;
}

export function isWishSize(v: unknown): v is WishSize {
  return WISH_SIZES.some((s) => s.id === v);
}

export function wishReward(size: WishSize): { xp: number; gold: number } {
  return WISHES.rewards[size];
}

// ------------------------------------------------------------ dinheiro

/**
 * Lê um valor digitado em reais: "2500", "2.500", "2.500,90", "2500.9", "R$ 99,90".
 * Devolve centavos, null se vazio, ou lança erro se não for um valor válido.
 */
export function parseMoney(text: string): number | null {
  const t = text.replace(/R\$/gi, '').replace(/\s/g, '');
  if (!t) return null;
  let normalized: string;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) {
    normalized = t.replace(/\./g, '').replace(',', '.'); // 2.500 · 2.500,90
  } else if (/^\d+(,\d{1,2})?$/.test(t)) {
    normalized = t.replace(',', '.'); // 2500 · 2500,9
  } else if (/^\d+\.\d{1,2}$/.test(t)) {
    normalized = t; // 99.9 · 99.90
  } else {
    throw new Error('Valor inválido. Use só números, ex.: 2.500,00');
  }
  const cents = Math.round(Number(normalized) * 100);
  if (cents > WISHES.maxMoneyCents) throw new Error('Valor alto demais.');
  return cents;
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ------------------------------------------------------------ desejos

export function newWish(input: {
  id: string;
  title: string;
  size: WishSize;
  priceCents?: number | null;
  category?: string;
  now: number;
}): Wish {
  const title = input.title.trim().replace(/\s+/g, ' ');
  if (!title) throw new Error('Escreva o que você quer conquistar.');
  if (title.length > WISHES.maxTitleLength) throw new Error(`Use até ${WISHES.maxTitleLength} letras.`);
  const price = input.priceCents ?? null;
  if (price !== null && (!Number.isInteger(price) || price <= 0)) throw new Error('O preço deve ser maior que zero.');
  return {
    id: input.id,
    title,
    size: input.size,
    category: cleanCategory(input.category ?? ''),
    priceCents: price,
    savedCents: 0,
    createdAt: input.now,
    doneAt: null,
    paid: null,
  };
}

function findWish(save: SaveData, id: string): Wish {
  const wish = save.wishes.find((w) => w.id === id);
  if (!wish) throw new Error(`Desejo não encontrado: ${id}`);
  return wish;
}

function replaceWish(save: SaveData, wish: Wish): SaveData {
  return { ...save, wishes: save.wishes.map((w) => (w.id === wish.id ? wish : w)) };
}

export function addWish(save: SaveData, wish: Wish): SaveData {
  const category = cleanCategory(wish.category, categoriesInUse(save.wishes));
  return { ...save, wishes: [...save.wishes, { ...wish, category }] };
}

/** Apaga o desejo. Recompensa já recebida fica com você. */
export function deleteWish(save: SaveData, id: string): SaveData {
  return { ...save, wishes: save.wishes.filter((w) => w.id !== id) };
}

/** Atualiza quanto já foi guardado (não dá XP). */
export function setSaved(save: SaveData, id: string, cents: number): SaveData {
  if (!Number.isInteger(cents) || cents < 0) throw new Error('Valor inválido.');
  return replaceWish(save, { ...findWish(save, id), savedCents: Math.min(cents, WISHES.maxMoneyCents) });
}

/** Atualiza o preço (null = sem preço). */
export function setPrice(save: SaveData, id: string, cents: number | null): SaveData {
  if (cents !== null && (!Number.isInteger(cents) || cents <= 0)) throw new Error('O preço deve ser maior que zero.');
  return replaceWish(save, { ...findWish(save, id), priceCents: cents });
}

/** "Consegui!": paga a recompensa do tamanho (uma vez só), dentro do teto semanal. */
export function completeWish(
  save: SaveData,
  id: string,
  now: number,
): { save: SaveData; reward: { xp: number; gold: number; capped: boolean } } {
  const wish = findWish(save, id);
  if (wish.doneAt !== null) return { save, reward: { xp: 0, gold: 0, capped: false } };
  const { reward, bigGoalXpByWeek } = takeWeeklyRoom(save, wishReward(wish.size), now);
  const next = { ...save, totalXp: save.totalXp + reward.xp, gold: save.gold + reward.gold, bigGoalXpByWeek };
  return { save: replaceWish(next, { ...wish, doneAt: now, paid: { xp: reward.xp, gold: reward.gold } }), reward };
}

/** Desfaz um "Consegui!" marcado por engano: devolve XP e ouro. */
export function uncompleteWish(save: SaveData, id: string): SaveData {
  const wish = findWish(save, id);
  if (wish.doneAt === null) return save;
  const paid = wish.paid ?? { xp: 0, gold: 0 };
  const next = {
    ...save,
    totalXp: Math.max(0, save.totalXp - paid.xp),
    gold: Math.max(0, save.gold - paid.gold),
    bigGoalXpByWeek: giveBackWeeklyRoom(save, paid.xp, wish.doneAt),
  };
  return replaceWish(next, { ...wish, doneAt: null, paid: null });
}

// ------------------------------------------------------------ categorias

/**
 * Limpa o nome da categoria; se já existir com outra grafia, usa a existente.
 * "Geral" (ou vazio) vira ''; nomes antigos viram a categoria pronta nova (ex.: "Itens para casa" → "Casa").
 */
export function cleanCategory(text: string, existing: readonly string[] = []): string {
  const name = text.trim().replace(/\s+/g, ' ');
  if (name.length > WISHES.maxCategoryLength) throw new Error(`Use até ${WISHES.maxCategoryLength} letras na categoria.`);
  const key = categoryKey(name);
  if (!key || key === categoryKey(GENERAL_CATEGORY)) return '';
  if (CATEGORY_ALIASES[key]) return CATEGORY_ALIASES[key];
  // Nova: começa com maiúscula ("esportes" → "Esportes").
  return [...DEFAULT_WISH_CATEGORIES, ...existing].find((c) => categoryKey(c) === key) ?? name[0].toLocaleUpperCase('pt-BR') + name.slice(1);
}

/** Nome para mostrar ('' = "Geral"). */
export function categoryLabel(category: string): string {
  return category || GENERAL_CATEGORY;
}

/** Categorias criadas pela pessoa (fora das prontas), em ordem alfabética. */
export function customCategories(wishes: readonly Wish[]): string[] {
  const ready = new Set(DEFAULT_WISH_CATEGORIES.map(categoryKey));
  return categoriesInUse(wishes).filter((c) => !ready.has(categoryKey(c)));
}

/** Fichas do formulário: Geral, as prontas e as criadas. */
export function categoryChoices(wishes: readonly Wish[]): string[] {
  return ['', ...DEFAULT_WISH_CATEGORIES, ...customCategories(wishes)];
}

/**
 * Desejos em blocos por categoria, na ordem das fichas (prontas, criadas) e Geral no fim.
 * Só aparecem blocos com algum desejo.
 */
export function groupByCategory(wishes: readonly Wish[]): { category: string; label: string; wishes: Wish[] }[] {
  const order = [...DEFAULT_WISH_CATEGORIES, ...customCategories(wishes), ''];
  return order
    .map((category) => ({ category, label: categoryLabel(category), wishes: wishes.filter((w) => w.category === category) }))
    .filter((g) => g.wishes.length > 0);
}

function categoryKey(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Troca a categoria de um desejo. */
export function setCategory(save: SaveData, id: string, category: string): SaveData {
  const existing = categoriesInUse(save.wishes);
  return replaceWish(save, { ...findWish(save, id), category: cleanCategory(category, existing) });
}

/** Categorias usadas, em ordem alfabética, com quantos desejos pendentes cada uma tem. */
export function categoriesInUse(wishes: readonly Wish[]): string[] {
  return [...new Set(wishes.map((w) => w.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** Percentual guardado do preço (0–100), ou null sem preço. */
export function savedPercent(wish: Wish): number | null {
  if (!wish.priceCents) return null;
  return Math.min(100, Math.floor((wish.savedCents / wish.priceCents) * 100));
}

/** Pendentes (mais antigos primeiro) e conquistados (mais recentes primeiro). */
export function splitWishes(wishes: readonly Wish[]): { pending: Wish[]; done: Wish[] } {
  return {
    pending: wishes.filter((w) => w.doneAt === null).sort((a, b) => a.createdAt - b.createdAt),
    done: wishes.filter((w) => w.doneAt !== null).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
  };
}

/** Lê um desejo vindo do save (ou de um backup) com segurança. */
export function parseWish(value: unknown): Wish | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || !v.id || !isWishSize(v.size)) return null;
  if (typeof v.title !== 'string' || !v.title.trim()) return null;
  const int = (x: unknown) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.min(WISHES.maxMoneyCents, Math.max(0, Math.round(x))) : null;
  const price = int(v.priceCents);
  const paidRaw = v.paid as Record<string, unknown> | null | undefined;
  const doneAt = typeof v.doneAt === 'number' && Number.isFinite(v.doneAt) ? v.doneAt : null;
  return {
    id: v.id,
    title: v.title.slice(0, WISHES.maxTitleLength),
    size: v.size,
    category: typeof v.category === 'string' ? cleanCategory(v.category.slice(0, WISHES.maxCategoryLength)) : '',
    priceCents: price && price > 0 ? price : null,
    savedCents: int(v.savedCents) ?? 0,
    createdAt: typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? v.createdAt : 0,
    doneAt,
    paid:
      doneAt !== null && paidRaw && typeof paidRaw === 'object'
        ? { xp: Math.max(0, Number(paidRaw.xp) || 0), gold: Math.max(0, Number(paidRaw.gold) || 0) }
        : null,
  };
}
