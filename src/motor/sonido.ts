import { Ajuste } from './ajustes';
import type { Pisada } from './tipos';

let audio: AudioContext | undefined;
/** Todo pasa por acá antes de salir por los parlantes. */
let salida: GainNode;

/** Volumen general, en porcentaje. 0 es silencio. */
export const volumenGeneral = new Ajuste('nubaria-volumen', 100, 0, 100);
/** Al cuadrado, para que la mitad de la barra se oiga como la mitad. */
export function aplicarVolumen(): void { if (audio) salida.gain.setTargetAtTime((volumenGeneral.valor / 100) ** 2, audio.currentTime, 0.02); }

/** Los navegadores sólo dejan sonar después de un clic o una tecla. */
export function activarSonido(): void {
  if (audio) return;
  audio = new AudioContext();
  salida = audio.createGain();
  salida.gain.value = (volumenGeneral.valor / 100) ** 2;
  salida.connect(audio.destination);
}

export interface Nota { tono: number; hasta?: number; dura?: number; onda?: OscillatorType; volumen?: number; demora?: number }
export function sonar({ tono, hasta = tono, dura = 0.1, onda = 'sine', volumen = 0.08, demora = 0 }: Nota): void {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + demora;
  o.type = onda;
  o.frequency.setValueAtTime(tono, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(volumen, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(salida);
  o.start(t); o.stop(t + dura);
}

const PISADAS: Record<Pisada, { tono: number; q: number; dura: number; volumen: number }> = {
  blanda: { tono: 420, q: 0.6, dura: 0.11, volumen: 0.16 },
  dura: { tono: 1500, q: 0.9, dura: 0.06, volumen: 0.13 },
  madera: { tono: 330, q: 4, dura: 0.09, volumen: 0.42 },
  cristal: { tono: 2900, q: 6, dura: 0.12, volumen: 0.2 },
};
let ruido: AudioBuffer | undefined;
function ruidoBlanco(a: AudioContext): AudioBuffer {
  if (ruido) return ruido;
  ruido = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ruido;
}

/** Sonido continuo (lluvia, viento). Devuelve una función para cambiarle el volumen y el tono. */
const fondos: ((volumen: number, tono: number) => void)[] = [];
/** Al cambiar de mundo: lo que siga sonando lo vuelve a pedir quien lo hace sonar. */
export function callarFondos(): void { for (const f of fondos) f(0, 400); }
export function crearFondo(tipo: BiquadFilterType): (volumen: number, tono: number) => void {
  let g: GainNode | undefined, f: BiquadFilterNode | undefined;
  const fondo = (volumen: number, tono: number) => {
    if (!audio || (!g && !volumen)) return;
    if (!g || !f) {
      const s = audio.createBufferSource();
      s.buffer = ruidoBlanco(audio); s.loop = true;
      f = audio.createBiquadFilter(); f.type = tipo; f.frequency.value = tono;
      g = audio.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(salida);
      s.start();
    }
    g.gain.setTargetAtTime(volumen, audio.currentTime, 0.25);
    f.frequency.setTargetAtTime(tono, audio.currentTime, 0.25);
  };
  fondos.push(fondo);
  return fondo;
}

/** Cuanto más lejos cae, más tarde, más grave y más suave suena. */
export function tronar(distancia: number): void {
  if (!audio) return;
  const t = audio.currentTime + distancia / 90, dura = 2.2;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = ruidoBlanco(audio); s.loop = true;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(1400 / (1 + distancia / 12), t);
  f.frequency.exponentialRampToValueAtTime(60, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5 / (1 + distancia / 25), t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(salida);
  s.start(t); s.stop(t + dura);
}

/** Un golpe corto de ruido filtrado, apenas distinto cada vez. `fuerza` 1 es un paso normal. */
export function pisar(tipo: Pisada, fuerza = 1): void {
  if (!audio) return;
  const p = PISADAS[tipo], t = audio.currentTime, dura = p.dura * Math.sqrt(fuerza);
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = ruidoBlanco(audio);
  f.type = 'bandpass'; f.Q.value = p.q;
  f.frequency.value = (p.tono * (0.88 + Math.random() * 0.24)) / Math.sqrt(fuerza);
  g.gain.setValueAtTime(p.volumen * Math.min(2, fuerza), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(salida);
  s.start(t, Math.random() * 0.2, dura);
}
