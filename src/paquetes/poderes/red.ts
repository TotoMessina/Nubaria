import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { enemigos, metros } from './rol';

/** Segundos que dura atado alguien, por nivel, y medios corazones de atar y del tirón a quien ya estaba atado. */
export const ATADO = [4, 5.5, 7] as const, APRIETA = 2, TIRONEA = 5;
/** Metros que acerca un tirón, como mucho. */
export const ACERCA = 7;
/** La red gigante: metros, segundos que tarda en caer y que queda en el piso, a cuántos agarra y medios corazones. */
export const RED = { radio: 14, cae: 0.55, dura: 8, cuantos: 14, dano: 3 } as const;

/** Un nudo de la red: en qué ángulo, a qué parte del radio y a qué altura toca el piso. */
export interface Tejido { centro: Vec3; /** Alturas por radio y por ángulo, de adentro hacia afuera. */ alto: number[][]; t: number }
export const RADIOS = 14, VUELTAS = 7;
/** Hasta dónde baja la red en ese punto: sigue el terreno, sin meterse abajo de un techo ni caerse al vacío. */
export function apoyo(m: Mundo, x: number, y: number, z: number): number {
  const a = Math.floor(x), c = Math.floor(z), b = Math.floor(y + 0.1);
  if (m.solido(a, b, c)) { for (let k = 1; k <= 4; k++) if (!m.solido(a, b + k, c)) return b + k; return y; }
  for (let k = 0; k < 6; k++) if (m.solido(a, b - k - 1, c)) return b - k;
  return y;
}
export function tejer(m: Mundo, [x, y, z]: Readonly<Vec3>): Tejido {
  return { centro: [x, y, z], t: 0, alto: Array.from({ length: VUELTAS + 1 }, (_, v) => Array.from({ length: RADIOS }, (_, a) => { const g = (a / RADIOS) * Math.PI * 2, r = (v / VUELTAS) * RED.radio; return apoyo(m, x + Math.sin(g) * r, y, z + Math.cos(g) * r); })) };
}

/** Los que están atados, y la red en el piso. */
export class Ataduras {
  readonly atados = new Map<Golpeable, number>();
  red: Tejido | null = null;
  private tocados = new Set<Golpeable>();
  /** Lo ata: ni camina ni pega. A lo que no se puede atar, igual le duele. */
  atar(j: Juego, g: Golpeable, segundos: number, dano: number, de: Readonly<Vec3>): void {
    const c = g.centro(), l = Math.max(0.1, metros(c, de)), dura = Math.min(segundos, g.zafa ?? Infinity), puede = !!g.atrapar;
    g.alGolpear(j, [(c[0] - de[0]) / l, 0, (c[2] - de[2]) / l], { dano, empuje: 0, congela: puede ? dura : 0.4 });
    if (!puede || !j.golpeables.has(g)) return;
    g.atrapar!(dura);
    this.atados.set(g, Math.max(this.atados.get(g) ?? 0, dura));
  }
  /** Tira de alguien atado hacia quien juega. */
  tironear(j: Juego, g: Golpeable): void {
    const c = g.centro(), u = j.jugador.ojos, l = Math.max(0.1, metros(c, u));
    g.alGolpear(j, [(u[0] - c[0]) / l, 0.2, (u[2] - c[2]) / l], { dano: TIRONEA, empuje: 0, congela: 0 });
    // Lo trae hasta dos metros: al alcance de la mano.
    const h = Math.hypot(u[0] - c[0], u[2] - c[2]), trae = Math.min(ACERCA, Math.max(0, h - 2)) / (h || 1);
    g.arrastrar?.((u[0] - c[0]) * trae, (u[2] - c[2]) * trae);
    j.render.particulas.estallar([c[0] - 0.5, c[1] - 0.5, c[2] - 0.5], { arriba: '#74e0cc', lado: '#efe3cb' }, 12);
  }
  tirar(j: Juego): boolean {
    const u = j.jugador.pos;
    if (!enemigos(j.golpeables, u, RED.radio).length) return false;
    this.red = tejer(j.mundo, [u[0], apoyo(j.mundo, u[0], u[1], u[2]), u[2]]);
    this.tocados.clear();
    [330, 494, 659, 988].forEach((tono, i) => sonar({ tono, hasta: tono * 0.6, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.06 }));
    return true;
  }
  /** Segundos que le quedan a la red. */
  get queda(): number { return this.red ? Math.max(0, RED.cae + RED.dura - this.red.t) : 0; }
  actualizar(j: Juego, dt: number): void {
    for (const [g, t] of this.atados) if (t <= dt || !j.golpeables.has(g)) this.atados.delete(g); else this.atados.set(g, t - dt);
    const { red } = this;
    if (!red) return;
    const antes = red.t;
    red.t += dt;
    if (red.t >= RED.cae + RED.dura) { this.red = null; return; }
    if (red.t < RED.cae) return;
    if (antes < RED.cae) sonar({ tono: 160, hasta: 60, dura: 0.3, onda: 'triangle', volumen: 0.14 });
    // También agarra a quien se meta después. Y suelta a todos juntos, cuando se deshace.
    for (const g of enemigos(j.golpeables, red.centro, RED.radio)) {
      if (this.tocados.size >= RED.cuantos) break;
      if (this.tocados.has(g)) continue;
      this.tocados.add(g);
      this.atar(j, g, this.queda, RED.dano, red.centro);
    }
  }
  vaciar(): void { this.atados.clear(); this.tocados.clear(); this.red = null; }
}
