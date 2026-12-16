/**
 * Paleta oficial da direção artística v2.1 (proposta de 14/12/2026, revisada com
 * influência da Gothicvania: mais contraste, sombras puxando para o roxo/azul,
 * brilhos puxando para o quente, chão laranja e verdes vivos).
 *
 * Regras:
 * - Todo sprite usa SÓ estas cores (há teste automático para isso).
 * - Cores organizadas em rampas (claro → escuro). Sombra = descer na rampa,
 *   nunca escurecer "no olho". As sombras mudam de matiz (vão para o roxo/azul).
 * - Personagens: cores saturadas. Cenário: cores mais apagadas e frias,
 *   para não competir com quem está lutando.
 * - Luz global vinda de cima e um pouco da direita.
 */
export const P = {
  // Contorno e neutros
  outline: '#1a1027',
  ink: '#2b1d3d',
  stoneDk: '#3d3557',
  stone: '#6a6485',
  stoneHi: '#a6a2bd',
  bone: '#f3e7cc',
  white: '#fffbea',

  // Pele morena (mago)
  skinHi: '#e0a573',
  skin: '#b8764c',
  skinSh: '#7d4638',

  // Cabelo escuro
  hair: '#24141f',
  hairHi: '#4a2c38',

  // Óculos
  lens: '#bfe8f2',

  // Manto do aprendiz (violeta da identidade MARCOS, apagado no nível 1)
  robeHi: '#9b86e0',
  robe: '#6650b0',
  robeSh: '#43358a',
  robeDk: '#2a2160',

  // Tecido cru (barras, cordas)
  cream: '#f0d79a',
  creamSh: '#b98f5e',

  // Couro
  leather: '#7e4a2c',
  leatherSh: '#4e2a22',

  // Madeira (cajado, troncos)
  woodHi: '#c48d55',
  wood: '#8f5733',
  woodSh: '#5a3326',

  // Folhagem (cenário e plantas)
  leafHi: '#c8f06a',
  leaf: '#7cc24a',
  leafMid: '#3f8f46',
  leafSh: '#256049',
  leafDk: '#173a3d',

  // Slime (verde mais vivo e frio que a mata, para se destacar)
  slimeHi: '#d4ffb0',
  slime: '#6fe06a',
  slimeSh: '#2fa86a',
  slimeDk: '#1d6a5c',

  // Rato
  furHi: '#b8a596',
  fur: '#857168',
  furSh: '#544050',
  pink: '#ef9aa6',

  // Cogumelo
  capHi: '#ff8a5c',
  cap: '#d8433c',
  capSh: '#8e2741',

  // Terra
  soilHi: '#e8a35a',
  soil: '#c9743a',
  soilSh: '#8f4a2e',
  soilDk: '#5a2b2a',

  // Céu e fundo (apagados de propósito)
  skyTop: '#4f8fd0',
  sky: '#79b5e0',
  skyLow: '#b6dcea',
  skyGlow: '#f4e3b0',
  farHi: '#a9b8dc',
  far: '#7f8bc2',
  farSh: '#5f659e',
  deep: '#4a3f7a',
  midTreeHi: '#5f9c88',
  midTree: '#3e7a78',
  midTreeSh: '#2b506a',

  // Magia e destaque (para efeitos e eras futuras)
  arcaneHi: '#d6c8ff',
  arcane: '#9873ff',
  gold: '#ffd35c',
  goldSh: '#d08a2c',
  spark: '#fff0a0',
} as const;

export type PaletteKey = keyof typeof P;

/** Grupos para mostrar a paleta na demonstração e no documento. */
export const PALETTE_GROUPS: { name: string; keys: PaletteKey[] }[] = [
  { name: 'Contorno e neutros', keys: ['outline', 'ink', 'stoneDk', 'stone', 'stoneHi', 'bone', 'white'] },
  { name: 'Mago: pele, cabelo, óculos', keys: ['skinHi', 'skin', 'skinSh', 'hair', 'hairHi', 'lens'] },
  { name: 'Mago: manto do aprendiz', keys: ['robeHi', 'robe', 'robeSh', 'robeDk', 'cream', 'creamSh'] },
  { name: 'Couro e madeira', keys: ['leather', 'leatherSh', 'woodHi', 'wood', 'woodSh'] },
  { name: 'Folhagem', keys: ['leafHi', 'leaf', 'leafMid', 'leafSh', 'leafDk'] },
  { name: 'Slime', keys: ['slimeHi', 'slime', 'slimeSh', 'slimeDk'] },
  { name: 'Rato', keys: ['furHi', 'fur', 'furSh', 'pink'] },
  { name: 'Cogumelo', keys: ['capHi', 'cap', 'capSh'] },
  { name: 'Terra (chão laranja)', keys: ['soilHi', 'soil', 'soilSh', 'soilDk'] },
  { name: 'Céu e fundo', keys: ['skyTop', 'sky', 'skyLow', 'skyGlow', 'farHi', 'far', 'farSh', 'deep', 'midTreeHi', 'midTree', 'midTreeSh'] },
  { name: 'Magia e destaque', keys: ['arcaneHi', 'arcane', 'gold', 'goldSh', 'spark'] },
];

export const PALETTE_COLORS: ReadonlySet<string> = new Set(Object.values(P));
