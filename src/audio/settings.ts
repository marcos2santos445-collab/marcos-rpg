// Preferência de som (ligado/desligado). Fica numa chave própria, fora do
// save do jogo: não entra no backup e não mexe no progresso.
import type { KeyValueStorage } from '../storage/save';

export const SOUND_KEY = 'marcos.som';

/** Som ligado, a menos que o jogador tenha desligado. */
export function soundOn(storage: KeyValueStorage): boolean {
  return storage.getItem(SOUND_KEY) !== 'off';
}

export function setSoundOn(storage: KeyValueStorage, on: boolean): void {
  storage.setItem(SOUND_KEY, on ? 'on' : 'off');
}
