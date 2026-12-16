// Toca os sons de sounds.ts com a Web Audio do navegador. Nenhum arquivo de
// áudio: tudo é sintetizado na hora. O navegador só libera o som depois de
// um toque ou clique do jogador, por isso o contexto nasce no primeiro play.
import { SOUNDS, type SoundId, type Tone } from './sounds';
import { soundOn } from './settings';
import type { KeyValueStorage } from '../storage/save';

/** Volume geral (0 a 1), aplicado a todos os sons. */
export const MASTER_VOLUME = 0.9;

/** Curva do limitador: reta até 0,6 e depois uma curva que nunca passa de 1. */
export function softLimit(x: number): number {
  const a = Math.abs(x);
  if (a <= 0.6) return x;
  return Math.sign(x) * (0.6 + 0.4 * Math.tanh((a - 0.6) / 0.4));
}

const SOFT_LIMIT = (() => {
  const n = 4097;
  const curve = new Float32Array(n);
  // A entrada vai de -2 a 2 (dois sons cheios somados).
  for (let i = 0; i < n; i++) curve[i] = softLimit(((i / (n - 1)) * 2 - 1) * 2);
  return curve;
})();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
const pulses = new WeakMap<BaseAudioContext, Map<number, PeriodicWave>>();

function context(): AudioContext | null {
  if (ctx) return ctx;
  try {
    ctx = new AudioContext();
  } catch {
    return null;
  }
  master = createOutput(ctx);
  return ctx;
}

/**
 * Saída comum: volume geral e um limitador, para os sons somados não
 * estourarem. Exportada para poder medir o resultado gravando offline.
 */
export function createOutput(ac: BaseAudioContext): GainNode {
  // Limitador suave: até 0,6 não mexe em nada; acima disso arredonda para
  // nunca passar de 1. (O compressor do navegador abafava as batidas curtas.)
  const limiter = ac.createWaveShaper();
  limiter.curve = SOFT_LIMIT;
  limiter.oversample = '2x';
  const gain = ac.createGain();
  // O limitador só aceita entrada de -1 a 1: entra pela metade e a curva
  // dobra de volta (assim cabe até o dobro do máximo sem cortar seco).
  gain.gain.value = MASTER_VOLUME / 2;
  gain.connect(limiter).connect(ac.destination);
  return gain;
}

/** Onda de pulso com a largura pedida (a quadrada comum é 0.5). */
function pulseWave(ac: BaseAudioContext, duty: number): PeriodicWave {
  let mine = pulses.get(ac);
  if (!mine) pulses.set(ac, (mine = new Map()));
  const cached = mine.get(duty);
  if (cached) return cached;
  const n = 64;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    real[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI);
    imag[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI);
  }
  const wave = ac.createPeriodicWave(real, imag);
  mine.set(duty, wave);
  return wave;
}

/** Ruído em degraus (como nos consoles antigos), sempre o mesmo. */
function noise(ac: BaseAudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
  const len = ac.sampleRate;
  noiseBuffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let seed = 0x2f6b;
  let value = 0;
  for (let i = 0; i < len; i++) {
    if (i % 4 === 0) {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      value = (seed / 0x7fffffff) * 2 - 1;
    }
    data[i] = value;
  }
  return noiseBuffer;
}

function playTone(ac: BaseAudioContext, out: AudioNode, t: Tone, start: number): void {
  const t0 = start + t.at;
  const t1 = t0 + t.dur;
  const gain = ac.createGain();
  // Ataque de 4 ms. 'pluck' cai em linha reta até o fim (some aos poucos,
  // com corpo); 'hold' segura e só apaga nos últimos 80 ms.
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(t.vol, t0 + 0.004);
  if ((t.env ?? 'pluck') === 'hold') {
    gain.gain.setValueAtTime(t.vol, Math.max(t0 + 0.004, t1 - 0.08));
  }
  gain.gain.linearRampToValueAtTime(0, t1);
  gain.connect(out);

  let src: AudioScheduledSourceNode;
  if (t.wave === 'noise') {
    const node = ac.createBufferSource();
    node.buffer = noise(ac);
    node.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(t.freq, t0);
    if (t.to) filter.frequency.exponentialRampToValueAtTime(t.to, t1);
    node.connect(filter).connect(gain);
    src = node;
  } else {
    const osc = ac.createOscillator();
    if (t.wave === 'pulse') osc.setPeriodicWave(pulseWave(ac, t.duty ?? 0.5));
    else osc.type = 'triangle';
    osc.frequency.setValueAtTime(t.freq, t0);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, t1);
    osc.connect(gain);
    src = osc;
  }
  src.start(t0);
  src.stop(t1 + 0.02);
}

/**
 * Toca um efeito. Não faz nada se o som estiver desligado ou se o navegador
 * não tiver áudio. Pode ser chamado à vontade: cada chamada é independente.
 */
export function playSound(id: SoundId, delay = 0, storage: KeyValueStorage = localStorage): void {
  if (!soundOn(storage)) return;
  const ac = context();
  if (!ac || !master) return;
  if (ac.state === 'suspended') void ac.resume();
  scheduleSound(ac, master, id, ac.currentTime + 0.01 + delay);
}

/** Agenda um som num contexto qualquer (também serve para gravar offline). */
export function scheduleSound(ac: BaseAudioContext, out: AudioNode, id: SoundId, start: number): void {
  for (const tone of SOUNDS[id].tones) playTone(ac, out, tone, start);
}
