import { Ajuste } from '../motor/ajustes';
import { rayo } from '../motor/fisica';
import type { Mundo } from '../motor/mundo';
import type { Vec3 } from '../motor/tipos';

/** Metros que la cámara queda atrás de la cabeza, al costado y arriba. */
export const ATRAS = 3.1;
const COSTADO = 0.5, ARRIBA = 0.22;
/** Aire que deja con lo que tiene detrás, y medio ancho de lo que tiene que pasar. */
const AIRE = 0.22, ANCHO = 0.14;
/** Con menos lugar que esto se mira desde los ojos, y con esto se vuelve a salir. */
const APRETADO = 0.95, HOLGADO = 1.25;
/** Hasta dónde se busca lo que se tiene en la mira. */
export const ALCANCE_MIRA = 40;

const mas = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Cuánto se puede ir desde ahí hacia `d` (de largo 1) sin meterse en una pared. */
export function despejado(m: Mundo, desde: Vec3, d: Vec3, hasta: number): number {
  // Dos ejes de costado al que lleva.
  const l = Math.hypot(d[0], d[2]), a: Vec3 = l > 0.01 ? [-d[2] / l, 0, d[0] / l] : [1, 0, 0], b: Vec3 = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
  let libre = hasta;
  for (const [i, k] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const o = mas(mas(desde, a, i * ANCHO), b, k * ANCHO), r = rayo(m, o, d, hasta + AIRE, true);
    if (r) libre = Math.min(libre, Math.hypot(r.punto[0] - o[0], r.punto[1] - o[1], r.punto[2] - o[2]) - AIRE);
  }
  return Math.max(0, libre);
}

export interface Mirando { pos: Vec3; yaw: number; pitch: number }

/** Desde dónde se mira a quien juega. Sólo mueve la cámara: apuntar, pegar y usar siguen saliendo de los ojos. */
export class Vista {
  /** 0, desde los ojos; 1, desde atrás; 2, de frente. */
  readonly modo = new Ajuste('nubaria-camara', 0, 0, 2);
  /** Se ve a quien juega. */
  afuera = false;
  /** Dónde va la mira en la pantalla, de −1 a 1, o null si no va. */
  mira: readonly [x: number, y: number] | null = [0, 0];
  private lejos = 0;
  private costado = 0;
  /** Cuánto se endereza hacia atrás para no chocar con el techo o el piso, de 0 a 1. */
  private plano = 0;
  private apunta = 8;

  /** De una a la otra: ojos, espalda, frente. */
  cambiar(): void { this.modo.valor = (Math.round(this.modo.valor) + 1) % 3; }

  /** `atras`: los metros que hacen falta para que entre lo que lleva a quien juega. */
  ubicar(m: Mundo, ojos: Vec3, yaw: number, pitch: number, dt: number, atras = ATRAS): Mirando {
    const modo = Math.round(this.modo.valor), propia: Mirando = { pos: [...ojos], yaw, pitch };
    if (!modo) { this.afuera = false; this.lejos = this.costado = this.plano = 0; return propia; }
    const c = Math.cos(pitch), f: Vec3 = [Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c], frente = modo === 2;
    const ancla: Vec3 = [...ojos], derecha: Vec3 = [Math.cos(yaw), 0, Math.sin(yaw)];
    // Al costado del hombro, si hay lugar: en un pasillo queda detrás de la cabeza.
    const lado = frente ? 0 : despejado(m, ojos, derecha, COSTADO);
    this.costado = Math.min(lado, this.costado + (lado - this.costado) * (1 - Math.exp(-dt * 6)));
    ancla[1] += despejado(m, ancla, [0, 1, 0], ARRIBA);
    const hombro = mas(ancla, derecha, this.costado), s = frente ? 1 : -1, hacia = (k: number): Vec3 => { const y = f[1] * (1 - k), l = Math.hypot(f[0], y, f[2]) || 1; return [(s * f[0]) / l, (s * y) / l, (s * f[2]) / l]; };
    // En un túnel bajo, mirando apenas para abajo la cámara daría contra el techo: ahí va derecho para atrás.
    let meta = 0, mejor = 0;
    if (c > 0.5) for (const k of [0, 0.5, 1]) { const l = despejado(m, hombro, hacia(k), atras); if (l > mejor + 0.4) { mejor = l; meta = k; } }
    this.plano += (meta - this.plano) * (1 - Math.exp(-dt * 8));
    const va = hacia(this.plano), libre = despejado(m, hombro, va, atras);
    if (libre < (this.afuera ? APRETADO : HOLGADO)) { this.afuera = false; this.lejos = 0; return propia; }
    this.afuera = true;
    // Se acerca de golpe, para no atravesar nada, y se aleja de a poco.
    this.lejos = Math.min(libre, Math.max(APRETADO, this.lejos) + (libre - Math.max(APRETADO, this.lejos)) * (1 - Math.exp(-dt * 7)));
    return { pos: mas(hombro, va, this.lejos), yaw: frente ? yaw + Math.PI : yaw, pitch: frente ? -pitch : pitch };
  }

  /** El punto al que se apunta. La distancia cambia de a poco: si no, la mira salta al pasar de algo cerca a algo lejos. */
  blanco(m: Mundo, ojos: Vec3, d: Vec3, dt: number, objetivo?: Vec3): Vec3 {
    const p = objetivo ?? rayo(m, ojos, d, ALCANCE_MIRA)?.punto, t = p ? Math.max(0.6, Math.hypot(p[0] - ojos[0], p[1] - ojos[1], p[2] - ojos[2])) : ALCANCE_MIRA;
    this.apunta *= (t / this.apunta) ** (1 - Math.exp(-dt * 22));
    return mas(ojos, d, this.apunta);
  }
}
