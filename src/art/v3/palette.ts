/**
 * Paleta da AMOSTRA v3 (14/12/2026): visual mais sério, tons terrosos e
 * dessaturados, mata fechada de dia com luz filtrada pela copa.
 *
 * Organizada em RAMPAS, do mais escuro ao mais claro. Escurecer ou clarear
 * (sombra, vinheta, mancha de sol) é sempre andar um passo na rampa, então
 * nada sai da paleta. As sombras puxam para o verde/azul frio; as luzes, para
 * o amarelo quente.
 */
export const RAMPS = {
  // Contorno: marrom quase preto (não preto puro)
  ink: ['#0d0b0a', '#17130f', '#241d18'],
  // Mata: do fundo escuro ao verde tocado pelo sol
  forest: ['#0b1510', '#101d15', '#16261b', '#1f3423', '#2c4a2c', '#3f6a35', '#5f8a3e', '#8fb04f', '#c4cf78'],
  // Névoa/profundidade (verde-acinzentado)
  haze: ['#1a2b24', '#22382e', '#2e4a3c', '#3f5f4c', '#5d7a6a', '#8fa894'],
  // Casca de árvore
  bark: ['#120e0c', '#1c1512', '#2e231c', '#43342a', '#5c4a3a', '#7a6650'],
  // Musgo pendurado
  moss: ['#2a3320', '#3b4a28', '#4a5a2e', '#6b7a3a', '#94a052'],
  // Terra do chão (marrom avermelhado)
  dirt: ['#1d120f', '#2a1a16', '#3f2620', '#5a362a', '#774a35', '#9a6545', '#c08a5c'],
  // Água do riacho
  water: ['#132226', '#1b2e33', '#2f4f52', '#4d7470', '#7fa39a', '#c0d8c8'],
  // Cogumelos e fungos (acento quente)
  fungus: ['#3a1512', '#6e1f1c', '#9a2f24', '#c4472f', '#d9784a', '#e8d9c0'],
  // Mago: manto violeta apagado (cor da identidade MARCOS, adulta)
  robe: ['#140f1c', '#1e1828', '#2f2640', '#463a5c', '#5f5278', '#7d7095'],
  // Túnica franjada do Aprendiz (nível 1): pano rústico marrom, desbotado e gasto
  // (mais apagado que a madeira do galho, para os dois não se misturarem)
  tunic: ['#251c16', '#3e3024', '#5b4938', '#78644d', '#957f66', '#b09b80'],
  // Trapos (visual guardado): pano cru, sujo e gasto (marrom-acinzentado)
  rag: ['#1a1613', '#2b241e', '#41372d', '#5b4e40', '#7a6a57', '#9c8a72'],
  // Acabamento do manto (tecido cru envelhecido)
  trim: ['#4a3e2e', '#857358', '#b8a582', '#d8c9a4'],
  // Pele morena
  skin: ['#3a2219', '#5a3628', '#83503a', '#a86e4e', '#c98f68'],
  // Cabelo escuro
  hair: ['#110c0c', '#1a1212', '#2e2220', '#46342e'],
  // Couro (botas, cinto, faixa do chapéu)
  leather: ['#1f1510', '#2e2019', '#4a3428', '#6a4c38'],
  // Madeira do cajado
  wood: ['#2a1d14', '#3a2a1e', '#5c4330', '#80613f', '#a48258'],
  // Magia arcana (o ponto de cor mais forte da cena)
  arcane: ['#3a2466', '#6a3fa8', '#9a6be0', '#d8c2ff', '#fbf4ff'],
  // Slime natural: verde-ácido gelatinoso
  slime: ['#12261c', '#1d3a2a', '#2f5e3a', '#4f8a46', '#8fbf62', '#cfe59a'],
  // Óculos
  glass: ['#2a2420', '#6f8a8a', '#a9c4c0'],
  // Luz do sol que atravessa a copa
  sun: ['#c9c27a', '#e8dc9a', '#fff6cf'],
  // Região 2 (vila enterrada, 15/12/2026): pedra fria das casas e ruas
  stone: ['#121318', '#1a1b21', '#24252c', '#32323a', '#45434b', '#5c5960', '#7a7579', '#9c9696'],
  // Luz âmbar das lamparinas
  lamp: ['#3a2410', '#6a4218', '#a8681e', '#d99a36', '#f2c868', '#fff0b8'],
  // Brilho azulado dos fungos das paredes
  glow: ['#14303a', '#1f4d5a', '#2f7480', '#4fa5ab', '#8fd6cf', '#d4f5ec'],
} as const;

export type RampName = keyof typeof RAMPS;

/** Cor de uma rampa pelo índice (negativo conta do fim: -1 = mais clara). */
export function c(ramp: RampName, i: number): string {
  const r = RAMPS[ramp];
  return r[i < 0 ? r.length + i : i];
}

export const PALETTE_V3: ReadonlySet<string> = new Set(Object.values(RAMPS).flat());

const darker = new Map<string, string>();
const lighter = new Map<string, string>();
for (const r of Object.values(RAMPS)) {
  r.forEach((col, i) => {
    darker.set(col, r[Math.max(0, i - 1)]);
    lighter.set(col, r[Math.min(r.length - 1, i + 1)]);
  });
}

/** Um passo mais escuro na própria rampa. */
export function darken(col: string, steps = 1): string {
  let out = col;
  for (let i = 0; i < steps; i++) out = darker.get(out) ?? out;
  return out;
}

/** Um passo mais claro na própria rampa. */
export function lighten(col: string, steps = 1): string {
  let out = col;
  for (let i = 0; i < steps; i++) out = lighter.get(out) ?? out;
  return out;
}

export const PALETTE_V3_GROUPS: { name: string; ramp: RampName }[] = [
  { name: 'Contorno', ramp: 'ink' },
  { name: 'Mata', ramp: 'forest' },
  { name: 'Névoa e profundidade', ramp: 'haze' },
  { name: 'Casca', ramp: 'bark' },
  { name: 'Musgo', ramp: 'moss' },
  { name: 'Terra', ramp: 'dirt' },
  { name: 'Riacho', ramp: 'water' },
  { name: 'Fungos (acento quente)', ramp: 'fungus' },
  { name: 'Túnica do Aprendiz', ramp: 'tunic' },
  { name: 'Trapos (guardado)', ramp: 'rag' },
  { name: 'Manto (níveis seguintes)', ramp: 'robe' },
  { name: 'Acabamento do manto', ramp: 'trim' },
  { name: 'Pele', ramp: 'skin' },
  { name: 'Cabelo', ramp: 'hair' },
  { name: 'Couro', ramp: 'leather' },
  { name: 'Madeira do cajado', ramp: 'wood' },
  { name: 'Magia arcana', ramp: 'arcane' },
  { name: 'Slime', ramp: 'slime' },
  { name: 'Óculos', ramp: 'glass' },
  { name: 'Luz do sol', ramp: 'sun' },
  { name: 'Pedra (vila enterrada)', ramp: 'stone' },
  { name: 'Lamparina', ramp: 'lamp' },
  { name: 'Brilho dos fungos', ramp: 'glow' },
];

/**
 * Luz de recorte: clareia um passo os pixels da borda que recebem luz
 * (lado direito e topo), para o personagem se destacar do fundo escuro.
 * Chamar ANTES do contorno.
 */
export function rimLight(g: { width: number; height: number; get(x: number, y: number): string | null; set(x: number, y: number, c: string): unknown }, skip: ReadonlySet<string> = new Set()): void {
  const edits: [number, number, string][] = [];
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      const here = g.get(x, y);
      if (!here || skip.has(here)) continue;
      if (!g.get(x + 1, y) || !g.get(x, y - 1)) edits.push([x, y, lighten(here)]);
    }
  }
  for (const [x, y, col] of edits) g.set(x, y, col);
}
