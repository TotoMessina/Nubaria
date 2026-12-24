import { choca, tope } from './fisica';
import { ESTATURA } from './jugador';
import { empuje, inmerso } from './liquidos';
import type { Mundo } from './mundo';
import type { Vec3 } from './tipos';

/** Medio ancho y alto de un objeto en el piso, para los choques. */
const MEDIO = 0.13, ALTO = 0.26;
const GRAVEDAD = 18, CAIDA_MAX = 16;
/** Metros desde los que un objeto va hacia quien juega, desde los que se junta, y a qué velocidad va. */
const IMAN = 1.4, TOMA = 0.4, VUELO = 7;
/** Metros por segundo a los que lo lleva la corriente. */
const ARRASTRE = 1.3;
/** Metros a los que dos montones iguales se hacen uno. */
const JUNTA = 0.8;
/** Metros que hay que alejarse de algo tirado a propósito para poder volver a recogerlo. */
const ALEJA = 2;

export interface Caido {
  num: number;
  cantidad: number;
  pos: Vec3;
  vel: Vec3;
  /** Segundos que faltan para que se pueda recoger. */
  espera: number;
  /** Lo tiraron a propósito y todavía no se alejaron: no vuelve solo a la mochila. */
  aparte: boolean;
  apoyado: boolean;
  /** Usos que ya tiene encima, si es algo que se gasta. */
  gasto: number;
}

/** Objetos tirados en el mundo, esperando que alguien los recoja. No sabe nada de dibujo. */
export class Caidos {
  readonly lista = new Set<Caido>();
  private esperaJuntar = 0;

  soltar(num: number, cantidad: number, pos: Vec3, vel: Vec3 = [0, 0, 0], espera = 0.6, aparte = false, gasto = 0): void {
    if (cantidad > 0) this.lista.add({ num, cantidad, pos: [...pos], vel: [...vel], espera, aparte, apoyado: false, gasto });
  }
  vaciar(): void { this.lista.clear(); }

  /**
   * `pies` es la posición de quien juega. Llama a `recoger` por cada montón que se junta.
   * `entran` dice cuántos caben en la mochila: lo demás se queda en el piso.
   */
  actualizar(m: Mundo, pies: Vec3, dt: number, recoger: (c: Caido) => void, entran: (c: Caido) => number = () => Infinity): void {
    for (const c of this.lista) {
      c.espera = Math.max(0, c.espera - dt);
      if (c.aparte && this.haciaQuien(c, pies)[3] > ALEJA) c.aparte = false;
      if (c.espera || c.aparte || this.haciaQuien(c, pies)[3] > IMAN || entran(c) < 1 || !this.atraer(c, pies, dt)) {
        const n = Math.max(1, Math.ceil(dt * 60));
        for (let k = 0; k < n; k++) this.paso(m, c, dt / n);
      } else if (this.haciaQuien(c, pies)[3] < TOMA) {
        const k = Math.min(c.cantidad, entran(c));
        if (k < c.cantidad) c.cantidad -= k; else this.lista.delete(c);
        recoger({ ...c, cantidad: k });
      }
    }
    if ((this.esperaJuntar -= dt) > 0) return;
    this.esperaJuntar = 0.5;
    this.juntar();
  }

  /** Vector y distancia al punto más cercano del cuerpo. */
  private haciaQuien({ pos }: Caido, [x, y, z]: Vec3): [number, number, number, number] {
    const d: Vec3 = [x - pos[0], Math.max(y + 0.2, Math.min(y + ESTATURA, pos[1])) - pos[1], z - pos[2]];
    return [...d, Math.hypot(...d)];
  }
  private atraer(c: Caido, pies: Vec3, dt: number): boolean {
    const [x, y, z, lejos] = this.haciaQuien(c, pies);
    if (lejos > IMAN) return false;
    const k = lejos ? Math.min(1, (VUELO * dt) / lejos) : 0;
    c.pos[0] += x * k; c.pos[1] += y * k; c.pos[2] += z * k;
    c.vel = [0, 0, 0];
    c.apoyado = false;
    return true;
  }

  private paso(m: Mundo, c: Caido, dt: number): void {
    const { pos, vel } = c, toca = (p: Vec3) => choca(m, ...p, MEDIO, ALTO);
    // Si le pusieron un bloque encima, sale por arriba.
    while (toca(pos)) { pos[1] = Math.floor(pos[1]) + 1; vel.fill(0); }
    const freno = Math.exp(-dt * (c.apoyado ? 9 : 1.5));
    for (const e of [0, 2] as const) {
      vel[e] *= freno;
      const p: Vec3 = [...pos];
      p[e] += vel[e] * dt;
      if (toca(p)) vel[e] = 0; else pos[e] = p[e];
    }
    const moja = inmerso(m, pos);
    if (moja) {
      // Flota y se lo lleva la corriente.
      const [fx, fy, fz] = empuje(m, Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2])), k = 1 - Math.exp(-dt * 4);
      vel[0] += (fx * ARRASTRE - vel[0]) * k; vel[2] += (fz * ARRASTRE - vel[2]) * k;
      vel[1] += ((fy ? fy * 4 : Math.min(1.5, (moja.hondo - 0.2) * 5)) - vel[1]) * k;
    } else
    // Sobre el vacío no cae: queda flotando, para que la bruma no se trague lo que se juntó.
    if (this.hayPiso(m, pos)) vel[1] = Math.max(-CAIDA_MAX, vel[1] - GRAVEDAD * dt);
    else { const k = Math.exp(-dt * 5); vel[0] *= k; vel[1] *= k; vel[2] *= k; }
    const y = pos[1] + vel[1] * dt;
    c.apoyado = false;
    if (!toca([pos[0], y, pos[2]])) { pos[1] = y; return; }
    if (vel[1] < 0) { pos[1] = tope(m, pos[0], y, pos[2], MEDIO); c.apoyado = true; }
    vel[1] = 0;
  }
  private hayPiso(m: Mundo, [x, y, z]: Vec3): boolean {
    for (let b = Math.floor(y); b >= 0; b--)
      for (const dx of [-MEDIO, MEDIO]) for (const dz of [-MEDIO, MEDIO])
        if (m.solido(Math.floor(x + dx), b, Math.floor(z + dz))) return true;
    return false;
  }

  /** Los montones iguales que quedaron cerca se hacen uno. */
  private juntar(): void {
    const quietos = [...this.lista].filter((c) => c.apoyado);
    quietos.forEach((a, i) => {
      if (!this.lista.has(a)) return;
      for (const b of quietos.slice(i + 1)) {
        if (b.num !== a.num || a.gasto || b.gasto || !this.lista.has(b) || Math.hypot(...a.pos.map((v, e) => v - b.pos[e]!)) > JUNTA) continue;
        a.cantidad += b.cantidad;
        a.espera = Math.max(a.espera, b.espera);
        a.aparte ||= b.aparte;
        this.lista.delete(b);
      }
    });
  }
}
