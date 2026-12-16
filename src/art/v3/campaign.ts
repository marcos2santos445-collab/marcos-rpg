/**
 * Cenário de cada ponto da campanha (número da campanha: o Bosque é 1–12, a vila é 13 em diante).
 * O Bosque muda de trecho em trecho; a vila usa o fundo aprovado em todas as batalhas, mudando só
 * os detalhes pequenos (decidido em 15/12/2026).
 */
import type { PixelCanvas } from '../pixel';
import { bosquePhase } from './forest';
import { buriedVillage } from './village';

const BOSQUE_PHASES = 12;

export function campaignScene(phase: number): PixelCanvas {
  return phase > BOSQUE_PHASES ? buriedVillage(phase - BOSQUE_PHASES) : bosquePhase(Math.max(1, phase));
}
