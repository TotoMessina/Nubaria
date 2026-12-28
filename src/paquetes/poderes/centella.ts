import { rayo, rayoEsfera } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Jugador } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import { sonar, tronar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import type { Efectos } from './efectos';
import { enemigos, metros, type Ayuda, type Poder, type Tecla } from './rol';

/** Lo que gasta un rayo y cada segundo de vuelo. */
export const RAYO = 12, VUELO = 15;
/** Menos que esto es un toque, y sale un rayo. */
const TOQUE = 0.2;
/** Metros a los que llega, cuánto perdona la puntería, metros entre un salto y otro, y segundos entre rayos. */
export const LEJOS = 28, PERDONA = 0.8, SALTA = 7;
const ENTRE = 0.35;
/** Medios corazones: el rayo, y lo que queda en cada salto. */
const DANO = 6, RESTA = 0.6;
/** Metros por segundo, y qué tan rápido dobla. */
const RAPIDO = 16, DOBLA = 3.2;
/** La tormenta: metros, cuántos alcanza, medios corazones y segundos entre uno y otro. */
export const TORMENTA = { radio: 20, cuantos: 10, dano: 12, cada: 0.13 } as const;

/** Vuela hacia donde se mira. */
export function volar(j: Jugador, dt: number): void {
  if (j.enSuelo) { j.vel[1] = Math.max(j.vel[1], 6); j.pos[1] += 0.01; j.enSuelo = false; }
  j.suelto = 'vuelo';
  const d = j.mirada, k = 1 - Math.exp(-dt * DOBLA);
  for (const e of [0, 1, 2] as const) j.vel[e] += (d[e] * RAPIDO - j.vel[e]) * k;
}
/** A quién le pega lo que se tira ahora, si no hay una pared antes. */
export function blanco(m: Mundo, j: Jugador, vivos: Iterable<Golpeable>): Golpeable | null {
  const o = j.ojos, d = j.mirada, tapa = rayo(m, o, d, LEJOS, true);
  let cerca = tapa ? metros(tapa.punto, o) : LEJOS, es: Golpeable | null = null;
  for (const g of vivos) {
    if (!g.hostil || g.radio <= 0) continue;
    const t = rayoEsfera(o, d, g.centro(), g.radio + PERDONA);
    if (t !== null && t < cerca) { cerca = t; es = g; }
  }
  return es;
}
/** De quién a quién salta: siempre al más cercano que falte. */
export function cadena(primero: Golpeable, vivos: Iterable<Golpeable>, saltos: number): Golpeable[] {
  const todos = [...vivos], l = [primero];
  while (l.length <= saltos) {
    const sigue = enemigos(todos, l.at(-1)!.centro(), SALTA).find((g) => !l.includes(g));
    if (!sigue) break;
    l.push(sigue);
  }
  return l;
}

/** Un toque: rayo. Mantener: volar. */
export class Centella implements Poder {
  private lleva = -1;
  private vuela = false;
  private espera = 0;
  private caen: { a: Golpeable; en: number }[] = [];
  constructor(private a: Ayuda, private efectos: () => Efectos | null) {}
  get ocupado(): boolean { return this.vuela; }
  cortar(j: Juego): void { this.bajar(j); this.lleva = -1; this.caen = []; }
  private bajar(j: Juego): void { if (!this.vuela) return; this.vuela = false; if (j.jugador.suelto === 'vuelo') j.jugador.suelto = 'aire'; }

  private pegar(j: Juego, g: Golpeable, de: Vec3, dano: number): void {
    const c = g.centro(), l = Math.max(0.1, metros(c, de));
    g.alGolpear(j, [(c[0] - de[0]) / l, 0.15, (c[2] - de[2]) / l], { dano: Math.max(1, Math.round(dano)), empuje: 1, congela: 0.4 });
    j.render.particulas.estallar([c[0] - 0.5, c[1] - 0.5, c[2] - 0.5], { arriba: '#fff6c8', lado: '#ffd84a' }, 14);
  }
  private tirar(j: Juego): void {
    if (this.espera > 0 || !this.a.gastar(RAYO)) return;
    this.espera = ENTRE;
    const yo = j.jugador, o = yo.ojos, d = yo.mirada, c = Math.cos(yo.yaw) * 0.28, s = Math.sin(yo.yaw) * 0.28, mano: Vec3 = [o[0] + c + d[0] * 0.5, o[1] - 0.22 + d[1] * 0.5, o[2] + s + d[2] * 0.5];
    const g = blanco(j.mundo, yo, j.golpeables);
    sonar({ tono: 1500, hasta: 180, dura: 0.16, onda: 'sawtooth', volumen: 0.08 });
    if (!g) { this.efectos()?.rayo(mano, rayo(j.mundo, o, d, LEJOS, true)?.punto ?? [o[0] + d[0] * LEJOS, o[1] + d[1] * LEJOS, o[2] + d[2] * LEJOS]); return; }
    const van = cadena(g, j.golpeables, 1 + this.a.nivel), dano = DANO + (this.a.nivel - 1) * 1.5;
    let de = mano;
    van.forEach((q, i) => { const a = [...q.centro()] as Vec3; this.efectos()?.rayo(de, a); this.pegar(j, q, de, dano * RESTA ** i); de = a; });
    this.a.usar(12 * van.length, true);
    this.a.cargar(6 * van.length);
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador;
    this.espera -= dt;
    this.caen = this.caen.filter((x) => {
      if ((x.en -= dt) > 0) return true;
      const c = [...x.a.centro()] as Vec3;
      // Pudo haber caído antes de que le toque.
      if (x.a.radio <= 0 || !j.golpeables.has(x.a)) return false;
      this.efectos()?.rayo([c[0] + 3, c[1] + 26, c[2] - 2], c, 0.12);
      this.pegar(j, x.a, yo.pos, TORMENTA.dano);
      tronar(metros(c, yo.pos));
      return false;
    });
    if (t.baja) this.lleva = 0; else if (this.lleva >= 0) this.lleva += dt;
    if (t.sube && this.lleva >= 0 && this.lleva < TOQUE && !this.vuela) this.tirar(j);
    if (!t.pide || !t.libre) { this.bajar(j); if (!t.pide) this.lleva = -1; return; }
    if (this.lleva < TOQUE) return;
    if (!this.vuela) sonar({ tono: 160, hasta: 420, dura: 0.35, onda: 'triangle', volumen: 0.09 });
    if (!this.a.gastar(VUELO * dt)) { this.a.agotar(); this.bajar(j); this.lleva = -1; return; }
    this.vuela = true;
    volar(yo, dt);
    const va = Math.hypot(...yo.vel) * dt;
    this.a.usar(Math.min(2, va));
    this.a.cargar(va * 0.06);
    if (Math.random() < dt * 24) j.render.particulas.estallar([yo.pos[0] - 0.5, yo.pos[1] - 0.6, yo.pos[2] - 0.5], { arriba: '#fff6c8', lado: '#ffd84a' }, 1);
  }
  /** Tormenta: un rayo del cielo para cada cosa que ataque cerca. */
  maximo(j: Juego): boolean {
    const van = enemigos(j.golpeables, j.jugador.pos, TORMENTA.radio).slice(0, TORMENTA.cuantos);
    if (!van.length) return false;
    this.caen = van.map((a, i) => ({ a, en: 0.35 + i * TORMENTA.cada }));
    [196, 247, 330].forEach((tono, i) => sonar({ tono, hasta: tono * 1.5, dura: 0.5, onda: 'triangle', volumen: 0.09, demora: i * 0.08 }));
    return true;
  }
}
