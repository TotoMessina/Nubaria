import { rayo } from '../../motor/fisica';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { BRUMA } from './aguas';

const TIRO = 15, ALZA = 3, GRAVEDAD = 18;
/** Segundos hasta el pique, y lo que dura: es el tiempo que hay para reaccionar. */
const ESPERA = [3.5, 9] as const, VENTANA = 1.3;
/** Metros en el plano a los que la línea no da más. */
const LARGO = 60;
/** Cuánto se recoge por segundo cuando afloja y cuando tira, y con cuánto recogido se empieza. */
const RECOGE = 0.27, RECOGE_TIRANDO = 0.05, EMPIEZA = 0.2;
/** Velocidad con que la línea vuelve vacía, en metros por segundo. */
const VUELTA = 55;

export type Suceso = 'cae' | 'toca' | 'pica' | 'escapa' | 'tironea' | 'corta' | 'saca' | 'erra' | 'lejos';
export type Estado = 'libre' | 'vuela' | 'flota' | 'pica' | 'lucha' | 'vuelve';

/** La línea de pesca, desde que sale hasta que vuelve con algo. No sabe qué hay del otro lado, sólo cuánto pelea. */
export class Linea {
  estado: Estado = 'libre';
  punta: Vec3 = [0, 0, 0];
  /** 0 floja, 1 se corta. */
  tension = 0;
  /** 0 todavía en la bruma, 1 en la mano. */
  recogido = 0;
  /** Lo que pescó está tirando: conviene aflojar. */
  tira = false;
  /** Altura en la que flota el corcho. */
  nivel = BRUMA;
  private sitio: Vec3 = [0, 0, 0];
  private vel: Vec3 = [0, 0, 0];
  private reloj = 0;
  private proximoToque = 0;
  private fuerza = 0;

  constructor(private azar: () => number = Math.random) {}

  /** Devuelve false si hay algo pegado adelante. */
  lanzar(m: Mundo, ojos: Vec3, mirada: Vec3): boolean {
    if (this.estado !== 'libre' || rayo(m, ojos, mirada, 2, true)) return false;
    this.punta = [...ojos];
    this.vel = [mirada[0] * TIRO, mirada[1] * TIRO + ALZA, mirada[2] * TIRO];
    this.tension = this.recogido = 0;
    this.tira = false;
    this.estado = 'vuela';
    return true;
  }
  /** Tirón de la caña. Si estaba picando, engancha algo que pelea con esa `fuerza` (0 a 1) y devuelve true. */
  tiron(fuerza: () => number): boolean {
    if (this.estado !== 'pica') { if (this.estado !== 'lucha') this.volver(); return false; }
    this.fuerza = fuerza();
    this.estado = 'lucha';
    this.recogido = EMPIEZA;
    this.tension = 0.15;
    this.tira = false;
    this.reloj = 0.8;
    return true;
  }
  volver(): void { if (this.estado !== 'libre') { this.estado = 'vuelve'; this.tension = 0; this.tira = false; } }
  reiniciar(): void { this.estado = 'libre'; this.tension = 0; this.tira = false; }

  /** `prisa` acorta la espera: 1 es lo normal. */
  actualizar(m: Mundo, ojos: Vec3, recoge: boolean, prisa: number, dt: number): Suceso | null {
    const { punta, sitio } = this;
    if (this.estado === 'libre') return null;
    if (this.estado === 'vuelve') {
      const v = ojos.map((x, i) => x - punta[i]!) as Vec3, l = Math.hypot(...v), k = Math.min(1, (VUELTA * dt) / (l || 1));
      for (const e of [0, 1, 2] as const) punta[e] += v[e] * k;
      if (k === 1) this.estado = 'libre';
      return null;
    }
    if (Math.hypot(punta[0] - ojos[0], punta[2] - ojos[2]) > LARGO) { this.volver(); return 'lejos'; }
    if (this.estado === 'vuela') {
      this.vel[1] -= GRAVEDAD * dt;
      const l = Math.hypot(...this.vel);
      if (rayo(m, punta, this.vel.map((v) => v / l) as Vec3, l * dt, true)) { this.volver(); return 'erra'; }
      for (const e of [0, 1, 2] as const) punta[e] += this.vel[e] * dt;
      if (punta[1] > this.nivel) return null;
      punta[1] = this.nivel;
      if (!despejada(m, ojos, punta)) { this.volver(); return 'erra'; }
      this.sitio = [...punta];
      this.estado = 'flota';
      this.esperar();
      return 'cae';
    }
    // Con la marea, el corcho sube y baja.
    punta[1] = sitio[1] = this.nivel;
    if (this.estado === 'flota') {
      this.reloj -= dt * prisa;
      if (this.reloj <= 0) { this.estado = 'pica'; this.reloj = VENTANA; return 'pica'; }
      // Antes de picar de verdad, lo rozan.
      if (this.reloj < this.proximoToque) { this.proximoToque = this.reloj - 0.7 - this.azar() * 2; return 'toca'; }
      return null;
    }
    this.reloj -= dt;
    if (this.estado === 'pica') {
      if (this.reloj > 0) return null;
      this.estado = 'flota';
      this.esperar();
      return 'escapa';
    }
    let s: Suceso | null = null;
    if (this.reloj <= 0) {
      this.tira = !this.tira && this.fuerza > 0;
      this.reloj = this.tira ? 0.6 + this.azar() * 0.5 + this.fuerza * 0.4 : 1 + this.azar() * 0.8;
      if (this.tira) s = 'tironea';
    }
    if (recoge) {
      this.tension += (this.tira ? 0.6 + this.fuerza * 0.9 : 0.1 + this.fuerza * 0.15) * dt;
      this.recogido += (this.tira ? RECOGE_TIRANDO : RECOGE) * dt;
    } else {
      this.tension -= 0.8 * dt;
      this.recogido -= (this.tira ? 0.06 + this.fuerza * 0.1 : 0.03) * dt;
    }
    this.tension = Math.max(0, this.tension);
    for (const e of [0, 1, 2] as const) punta[e] = sitio[e] + (ojos[e] - sitio[e]) * Math.max(0, this.recogido) * 0.95;
    if (this.tension >= 1) { this.volver(); return 'corta'; }
    if (this.recogido <= 0) { this.volver(); return 'escapa'; }
    if (this.recogido >= 1) { this.reiniciar(); return 'saca'; }
    return s;
  }
  private esperar(): void {
    this.reloj = ESPERA[0] + this.azar() * (ESPERA[1] - ESPERA[0]);
    this.proximoToque = this.reloj - 1.2 - this.azar() * 2;
  }
}

/** ¿La línea baja sin rozar la isla? */
function despejada(m: Mundo, a: Vec3, b: Vec3): boolean {
  const d = b.map((v, i) => v - a[i]!) as Vec3, l = Math.hypot(...d);
  return !rayo(m, a, d.map((v) => v / l) as Vec3, l, true);
}
