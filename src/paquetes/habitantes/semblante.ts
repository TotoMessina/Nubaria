import * as THREE from 'three';
import type { Reaccion } from '../../motor/tipos';
import { GESTOS, type Gesto, type Rostro } from './cara';

/** Una expresión: cuánto hay de cada gesto, y cuánto bajan los párpados de arriba y suben los de abajo. */
export type Mueca = Partial<Record<Gesto | 'parpado' | 'bajo', number>>;
export type Expresion = Reaccion | 'sorpresa' | 'tristeza' | 'sueno' | 'saluda';
export const EXPRESIONES: Record<Expresion, Mueca> = {
  rie: { sonrie: 1, abre: 0.55, cejaAlta: 0.45, parpado: 0.1, bajo: 0.9 },
  abraza: { sonrie: 0.85, pena: 0.35, parpado: 0.6, bajo: 0.9 },
  asiente: { sonrie: 0.55, cejaAlta: 0.25, bajo: 0.3 },
  niega: { triste: 0.55, ceno: 0.45, parpado: 0.15 },
  enoja: { ceno: 1, triste: 0.7, abre: 0.12, parpado: 0.24, bajo: 0.45 },
  baila: { sonrie: 1, abre: 0.35, cejaAlta: 0.6, bajo: 0.4 },
  sorpresa: { cejaAlta: 1, abre: 0.5, redonda: 0.7, parpado: -0.28 },
  tristeza: { triste: 1, pena: 1, parpado: 0.24 },
  sueno: { parpado: 0.6, pena: 0.2, abre: 0.05 },
  saluda: { sonrie: 0.8, cejaAlta: 0.75, parpado: -0.1, bajo: 0.2 },
};
/** Letras por segundo al hablar. */
const RITMO = 15;
/** Qué forma toma la boca con cada letra. Las que faltan la dejan apenas abierta. */
const FORMAS: Record<string, Mueca> = { a: { abre: 0.72 }, e: { abre: 0.45, sonrie: 0.2 }, i: { abre: 0.24, sonrie: 0.4 }, o: { abre: 0.5, redonda: 0.75 }, u: { abre: 0.22, redonda: 1 }, m: {}, b: {}, p: {}, f: { abre: 0.06 }, v: { abre: 0.06 }, ' ': { abre: 0.1 }, ',': {}, '.': {}, '!': {}, '?': {}, ':': {} };
const sinTilde = (c: string) => c.normalize('NFD')[0]!.toLowerCase();
/** La boca en esa letra, y el gesto que pide la frase en la que está. */
export function alDecir(texto: string, i: number): Mueca {
  const boca = FORMAS[sinTilde(texto[i] ?? '.')] ?? { abre: 0.18 }, antes = texto.slice(0, i + 1), abre = Math.max(antes.lastIndexOf('¡'), antes.lastIndexOf('¿')), cierra = Math.max(antes.lastIndexOf('!'), antes.lastIndexOf('?'));
  const tono: Mueca = abre > cierra ? (texto[abre] === '¡' ? { sonrie: 0.55, cejaAlta: 0.6 } : { cejaAlta: 0.5, pena: 0.35 }) : { sonrie: 0.18 };
  return { ...tono, ...boca, sonrie: (tono.sonrie ?? 0) + (boca.sonrie ?? 0) * 0.6 };
}

const limitar = (v: number, m: number) => Math.max(-m, Math.min(m, v)), CLAVES = [...GESTOS, 'parpado', 'bajo'] as const;

/** Mueve una cara esculpida: cejas, boca, párpados y mirada. */
export class Semblante {
  private va: Record<Gesto | 'parpado' | 'bajo', number> = { sonrie: 0, triste: 0, abre: 0, redonda: 0, cejaAlta: 0, ceno: 0, pena: 0, parpado: 0, bajo: 0 };
  private expresion: Expresion | null = null;
  private queda = 0;
  private texto = '';
  private letra = 0;
  private seg = 0;
  /** Adónde se le va la vista por un rato, además de adonde mira. */
  private desvio: [number, number] = [0, 0];
  private salto = 1;

  constructor(private r: Rostro, private cara: THREE.Mesh, private ojos: THREE.Mesh[], private arriba: THREE.Mesh, private abajo: THREE.Mesh) {}

  get habla(): boolean { return !!this.texto; }
  decir(texto: string): void { this.texto = texto; this.letra = 0; this.expresion = null; }
  callar(): void { this.texto = ''; }
  poner(e: Expresion | null, segundos = Infinity): void { this.expresion = e; this.queda = segundos; }

  /** `giro` e `inclina`: lo que a la cabeza le falta para llegar adonde mira. `pestaneo`: de 0 a 1. */
  actualizar(dt: number, giro: number, inclina: number, pestaneo: number): void {
    this.seg += dt;
    if (this.expresion && (this.queda -= dt) <= 0) this.expresion = null;
    if (this.texto && (this.letra += dt * RITMO) >= this.texto.length) this.texto = '';
    const e = this.expresion, meta: Mueca = e ? EXPRESIONES[e] : this.texto ? alDecir(this.texto, Math.floor(this.letra)) : {};
    // La boca va más rápido que las cejas. La risa la abre y la cierra.
    const boca = 1 - Math.exp(-dt * 20), resto = 1 - Math.exp(-dt * 9), late = e === 'rie' ? 0.75 + 0.35 * Math.sin(this.seg * 17) : 1;
    for (const c of CLAVES) this.va[c] += ((meta[c] ?? 0) * (c === 'abre' ? late : 1) - this.va[c]) * (c === 'abre' || c === 'redonda' ? boca : resto);

    if ((this.salto -= dt) <= 0) {
      // Los ojos nunca están del todo quietos; cada tanto se van para otro lado y vuelven.
      const lejos = Math.random() < 0.16, a = lejos ? 0.3 : 0.035;
      this.desvio = [(Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * a];
      this.salto = lejos ? 0.35 + Math.random() * 0.4 : 0.6 + Math.random() * 1.8;
    }
    const k = 1 - Math.exp(-dt * 22), x = limitar(inclina + this.desvio[1], 0.26), y = limitar(giro + this.desvio[0], 0.42);
    for (const o of this.ojos) { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; }
    this.mostrar(pestaneo);
  }
  /** Con los ojos cerrados y la cara floja. */
  dormir(): void { this.texto = ''; this.expresion = null; for (const c of CLAVES) this.va[c] = 0; this.mostrar(1); }
  /** Pone una expresión de golpe, sin la transición. */
  fijar(m: Mueca): void { for (const c of CLAVES) this.va[c] = m[c] ?? 0; this.mostrar(0); }

  private mostrar(pestaneo: number): void {
    const { va } = this, l = this.cara.morphTargetInfluences!;
    GESTOS.forEach((g, i) => { l[i] = va[g]; });
    // El párpado acompaña a la mirada: baja cuando mira hacia abajo.
    const { cierra } = this.r, abierto = va.parpado * cierra + this.ojos[0]!.rotation.x * 0.55;
    this.arriba.rotation.x = Math.min(cierra, abierto + (cierra - abierto) * pestaneo);
    this.abajo.rotation.x = -0.4 * va.bajo;
  }
}
