/**
 * Personagens, inimigos, ícones e efeitos em pixel art.
 *
 * Cada função devolve uma grade nova (PixelCanvas). Coordenadas em pixels de arte:
 * x da esquerda para a direita, y de cima para baixo.
 */
import { PixelCanvas } from './pixel';

const SHADOW = 'rgba(0,0,0,0.35)';

// ------------------------------------------------------------------ Mago

/**
 * Mago com os traços do jogador (decidido em 11/12/2026):
 * cabelo curto e escuro, sem barba, óculos, pele morena.
 */
export const MAGE_COLORS = {
  out: '#1a1230',
  hat: '#5b3fb0',
  hatDark: '#432d8f',
  hatLight: '#7f62dc',
  gold: '#f4c95d',
  goldDark: '#c98a2a',
  gem: '#7fdcff',
  gemLight: '#e6fbff',
  hair: '#2a1d17',
  hairLight: '#45332a',
  skin: '#a8734f',
  skinDark: '#8a5a3c',
  blush: '#bf6f55',
  frame: '#1d1630',
  lens: '#d6ecff',
  glint: '#ffffff',
  pupil: '#1a1230',
  mouth: '#5a2e22',
  robe: '#4b3a8c',
  robeDark: '#352868',
  robeLight: '#6552b8',
  belt: '#2a1d17',
  wood: '#8a5a2b',
  woodDark: '#5e3a1a',
  orb: '#7fdcff',
  orbLight: '#e6fbff',
  orbDark: '#3fa6d8',
  shoe: '#3a2416',
  shoeLight: '#5a3a26',
};

export function mageSprite(): PixelCanvas {
  const C = MAGE_COLORS;
  const g = new PixelCanvas(34, 45);

  // Cajado (atrás de tudo)
  g.rect(28, 7, 2, 35, C.wood).rect(29, 7, 1, 35, C.woodDark);
  g.spans(1, [[27, 30], [26, 31], [26, 31], [26, 31], [26, 31], [27, 30]], C.orb);
  g.dots([[29, 5], [30, 5], [31, 5], [28, 6], [29, 6], [30, 6], [31, 4]], C.orbDark);
  g.dots([[27, 2], [28, 2], [27, 3]], C.orbLight);
  g.dots([[27, 7], [30, 7]], C.gold).span(8, 27, 30, C.goldDark);

  // Manto
  const robe: [number, number][] = [
    [9, 18], [8, 19], [7, 20], [7, 20], [6, 21], [6, 21], [6, 21], [5, 22],
    [5, 22], [5, 22], [4, 23], [4, 23], [4, 23], [4, 23], [4, 23], [3, 24],
  ];
  g.spans(24, robe, C.robe);
  robe.forEach(([x0, x1], i) => {
    const y = 24 + i;
    g.set(x0 + 1, y, C.robeLight);
    g.set(x1, y, C.robeDark).set(x1 - 1, y, C.robeDark);
  });
  for (let y = 26; y <= 38; y++) g.span(y, 13, 14, C.gold);
  g.span(24, 12, 15, C.gold).span(25, 13, 14, C.gold);
  g.span(31, 5, 22, C.belt);
  g.rect(12, 30, 4, 3, C.gold).span(31, 13, 14, C.goldDark);
  g.span(39, 3, 24, C.gold);

  // Sapatos
  g.rect(7, 40, 5, 2, C.shoe).rect(16, 40, 5, 2, C.shoe);
  g.span(40, 8, 9, C.shoeLight).span(40, 17, 18, C.shoeLight);

  // Braço esquerdo (pendurado)
  g.spans(26, [[5, 7], [4, 7], [3, 7], [3, 7], [3, 7], [3, 7], [3, 7], [3, 6]], C.robe);
  for (let y = 27; y <= 32; y++) g.set(7, y, C.robeDark);
  for (let y = 28; y <= 32; y++) g.set(4, y, C.robeLight);
  g.span(33, 3, 6, C.gold);
  g.rect(3, 34, 3, 2, C.skin).set(5, 35, C.skinDark);

  // Braço direito (segurando o cajado)
  g.spans(26, [[20, 23], [20, 25], [21, 25], [21, 25], [22, 24]], C.robe);
  g.span(29, 21, 25, C.robeDark).span(30, 22, 24, C.robeDark);
  for (let y = 27; y <= 29; y++) g.set(25, y, C.gold);
  g.rect(26, 27, 5, 3, C.skin).span(29, 26, 30, C.skinDark).set(27, 28, C.skinDark);

  // Cabeça
  g.span(14, 7, 20, C.hair).span(15, 6, 21, C.hair);
  g.rect(6, 16, 16, 6, C.skin).span(22, 7, 20, C.skin).span(23, 8, 19, C.skin);
  g.span(14, 9, 12, C.hairLight);
  g.dots([[6, 16], [7, 16], [20, 16], [21, 16], [6, 17], [21, 17]], C.hair);
  g.span(16, 8, 11, C.hair).span(17, 9, 10, C.hair);
  g.dots([[5, 18], [5, 19], [22, 18], [22, 19]], C.skin).dots([[5, 19], [22, 19]], C.skinDark);
  g.dots([[7, 22], [20, 22], [8, 23], [19, 23]], C.skinDark);

  // Óculos
  for (const x0 of [7, 16]) {
    g.rect(x0, 17, 5, 4, C.frame).rect(x0 + 1, 18, 3, 2, C.lens);
    g.rect(x0 + 2, 18, 1, 2, C.pupil).set(x0 + 1, 18, C.glint);
  }
  g.span(18, 12, 15, C.frame).dots([[6, 18], [21, 18]], C.frame);

  // Rosto
  g.dots([[8, 21], [9, 21], [18, 21], [19, 21]], C.blush);
  g.set(12, 21, C.mouth).set(15, 21, C.mouth).span(22, 13, 14, C.mouth);

  // Chapéu
  const cone: [number, number][] = [
    [17, 18], [16, 18], [15, 17], [14, 17], [13, 17], [12, 17], [11, 17], [10, 17], [9, 18],
  ];
  g.spans(1, cone, C.hat);
  cone.forEach(([x0, x1], i) => {
    const y = 1 + i;
    g.set(x1, y, C.hatDark);
    if (y >= 4) g.set(x0 + 1, y, C.hatLight);
  });
  g.dots([[14, 6], [13, 7], [14, 7], [15, 7], [14, 8]], C.gold);
  g.rect(8, 10, 12, 2, C.gold).span(11, 8, 19, C.goldDark);
  g.rect(13, 10, 2, 2, C.gem).set(13, 10, C.gemLight);
  g.span(12, 3, 24, C.hat).span(12, 4, 10, C.hatLight).span(13, 2, 25, C.hatDark);

  g.outline(C.out);
  g.span(42, 5, 22, SHADOW);
  for (let x = 5; x <= 22; x++) g.under(x, 43, SHADOW);
  return g;
}

// ------------------------------------------------------------------ Slime

export function slimeSprite(): PixelCanvas {
  const C = {
    out: '#10301a',
    body: '#4fbf6a',
    dark: '#2f8f4a',
    light: '#8ff0a0',
    white: '#ffffff',
    eye: '#123a1d',
    cheek: '#e88a9a',
  };
  const g = new PixelCanvas(28, 24);
  const body: [number, number][] = [
    [11, 16], [9, 18], [7, 20], [6, 21], [5, 22], [4, 23], [4, 23],
    [3, 24], [3, 24], [3, 24], [3, 24], [3, 24], [3, 24], [3, 24],
    [2, 25], [2, 25], [3, 24],
  ];
  g.spans(3, body, C.body);
  body.forEach(([, x1], i) => {
    const y = 3 + i;
    if (y >= 8) g.set(x1, y, C.dark).set(x1 - 1, y, C.dark);
  });
  g.span(18, 2, 25, C.dark).span(19, 3, 24, C.dark);
  g.span(4, 10, 13, C.light).span(5, 8, 11, C.light);
  g.dots([[7, 7], [8, 7], [7, 8], [6, 9], [6, 10]], C.light).set(8, 6, C.white);

  g.rect(9, 11, 2, 3, C.eye).rect(17, 11, 2, 3, C.eye);
  g.dots([[9, 11], [17, 11]], C.white);
  g.dots([[12, 15], [15, 15]], C.eye).span(16, 13, 14, C.eye);
  g.dots([[6, 14], [7, 14], [20, 14], [21, 14]], C.cheek);

  g.outline(C.out);
  g.span(21, 4, 23, SHADOW).span(22, 6, 21, SHADOW);
  return g;
}

// ------------------------------------------------------------------ Rato

export function ratSprite(): PixelCanvas {
  const C = {
    out: '#24180f',
    fur: '#8b7b6b',
    dark: '#6b5d50',
    light: '#a8998a',
    belly: '#c2b3a0',
    ear: '#e0a3a8',
    earBack: '#b07a80',
    eye: '#2b0f0f',
    red: '#ff5a4a',
    nose: '#e07a86',
    tooth: '#ffffff',
    pink: '#c98f86',
  };
  const g = new PixelCanvas(32, 20);

  // Rabo
  g.dots([[27, 12], [28, 12], [29, 11], [30, 10], [30, 9], [30, 8], [29, 7]], C.pink);
  // Orelha de trás
  g.spans(1, [[13, 14], [12, 15], [12, 15], [13, 14]], C.dark).span(2, 13, 14, C.earBack);
  // Corpo
  g.spans(6, [[15, 22], [13, 24], [12, 25], [11, 26], [11, 26], [11, 26], [11, 26], [11, 26], [12, 25], [13, 24]], C.fur);
  g.span(6, 15, 22, C.light).span(7, 14, 22, C.light);
  g.span(14, 12, 25, C.dark).span(15, 13, 24, C.dark);
  g.span(12, 14, 22, C.belly).span(13, 15, 21, C.belly);
  // Cabeça e focinho
  g.spans(5, [[8, 11], [7, 13], [6, 14], [5, 14], [5, 14], [5, 14], [5, 14], [6, 14], [7, 12]], C.fur);
  g.spans(9, [[3, 5], [1, 5], [3, 5]], C.fur);
  g.span(12, 6, 13, C.dark).span(13, 7, 12, C.dark);
  g.dots([[1, 10], [2, 10]], C.nose).set(4, 12, C.tooth);
  // Orelha da frente
  g.spans(1, [[8, 10], [7, 11], [7, 11], [7, 11]], C.fur).rect(8, 2, 3, 3, C.ear);
  // Olho
  g.rect(7, 8, 2, 2, C.eye).set(7, 8, C.red);
  // Patas
  g.span(16, 12, 14, C.pink).span(16, 21, 23, C.pink).span(14, 8, 10, C.pink);

  g.outline(C.out);
  g.span(18, 6, 26, SHADOW).span(19, 9, 23, SHADOW);
  return g;
}

// ------------------------------------------------------------------ Ícones e efeitos

const ICON_OUT = '#1a1230';

function icon(rows: string[], palette: Record<string, string>, outline = true): PixelCanvas {
  const w = Math.max(...rows.map((r) => r.length)) + (outline ? 2 : 0);
  const h = rows.length + (outline ? 2 : 0);
  const g = new PixelCanvas(w, h).stamp(rows, palette, outline ? 1 : 0, outline ? 1 : 0);
  return outline ? g.outline(ICON_OUT) : g;
}

export const heartIcon = () =>
  icon(['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'], { R: '#e8434f', W: '#ffd0d4' });

export const manaIcon = () =>
  icon(['..B..', '..B..', '.BBB.', 'BWBBB', 'BWBBB', 'BBBBb', '.BBb.'], {
    B: '#4f86f7',
    W: '#cfe0ff',
    b: '#2f5fc9',
  });

export const coinIcon = () =>
  icon(['.YYYY.', 'YWYYYy', 'YYYdYy', 'YYYdYy', 'YYYYyy', '.yyyy.'], {
    Y: '#f4c95d',
    W: '#fff4c2',
    y: '#c98a2a',
    d: '#a86a12',
  });

export const swordIcon = () =>
  icon(['......SW', '.....SWS', '....SWS.', '.G.SWS..', '..GWS...', '..BG....', '.B..G...', 'B.......'], {
    S: '#cfd6e6',
    W: '#ffffff',
    G: '#f4c95d',
    B: '#8a5a2b',
  });

export const shieldIcon = () =>
  icon(['BBBBBBB', 'BLLYBBB', 'BLLYBBB', 'BYYYYYB', 'BBBYBBB', '.BBYBB.', '..BBB..', '...B...'], {
    B: '#6552b8',
    L: '#9c8cf0',
    Y: '#f4c95d',
  });

export const tomatoIcon = () =>
  icon(['...G...', '.GGGGG.', '.RRGRR.', 'RRWRRRR', 'RWRRRRR', 'RRRRRRr', '.RRRRr.', '..rrr..'], {
    G: '#4fbf6a',
    R: '#e8434f',
    W: '#ffb3b8',
    r: '#b02a36',
  });

export const starIcon = () =>
  icon(['...Y...', '...Y...', 'YYYYYYY', '.YYWYY.', '..YYY..', '.YY.YY.', '.Y...Y.'], {
    Y: '#f4c95d',
    W: '#fff4c2',
  });

/** Pergaminho de missões (Objetivos). */
export const scrollIcon = () =>
  icon(['.BBBBBBB.', 'BPPPPPPPB', '.PKKPKKP.', '.PPPPPPP.', '.PKKKPKP.', '.PPPPPPP.', '.PKKPKKP.', 'BPPPPPPPB', '.BBBBBBB.'], {
    B: '#c99b5a',
    P: '#f3e2b3',
    K: '#8a6a3a',
  });

/** Visto de "concluído" (sem contorno; vai dentro da caixinha dourada). */
export const checkIcon = () =>
  icon(['......K', '.....KK', 'K...KK.', 'KK.KK..', '.KKK...', '..K....'], { K: '#2a1a05' }, false);

/** Disquete do salvamento (backup). */
export const diskIcon = () =>
  icon(['BBBBBBB.', 'BWWWWWBB', 'BWWWWWBB', 'BBBBBBBB', 'BBLLLLBB', 'BBLLLLBB', 'BBLLLLBB', 'BBBBBBBB'], {
    B: '#4f86f7',
    W: '#e6ecff',
    L: '#2f5fc9',
  });

/** Presente (lista de desejos). */
export const giftIcon = () =>
  icon(['..Y...Y..', '...Y.Y...', 'RRRRYRRRR', 'GGGGYGGGG', '.RRRYRRR.', '.RRRYRRR.', '.RRRYRRR.', '.GGGYGGG.'], {
    R: '#e8434f',
    G: '#a8252f',
    Y: '#f4c95d',
  });

/** Seta que aponta o alvo escolhido. */
export const arrowIcon = () => icon(['YYYYYYY', '.YYYYY.', '..YYY..', '...Y...'], { Y: '#f4c95d' });

/** Faísca do impacto de um golpe (sem contorno). */
export const sparkSprite = () =>
  icon(
    ['....W....', '.W..W..W.', '..W.Y.W..', '...YYY...', 'WWYYWYYWW', '...YYY...', '..W.Y.W..', '.W..W..W.', '....W....'],
    { W: '#ffffff', Y: '#ffd45e' },
    false,
  );

/** Nuvem de fumaça quando um inimigo é derrotado. */
export const poofSprite = () =>
  icon(['..WW.WW..', '.WWWWWWW.', 'WWWwWWwWW', '.WWWWWWW.', '..W.W.W..'], { W: '#e4dff2', w: '#bdb4d6' });
