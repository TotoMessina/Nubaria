import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { pisos } from '../plaza/reglas';
import { en } from '../propiedades/catalogo';
import { alcanzar, parable } from '../pueblo/caminos';

/** Metros a la plaza que son de la ciudad, y celdas que se miran. */
export const CIUDAD = 46;
const MIRA = 9000, ALTO = 4;
export interface Sitios { /** Celdas al aire libre a las que se llega a pie. */ calles: Vec3[]; /** Un lugar parable arriba de cada edificio, con cuánto hay hasta la calle. */ techos: { pos: Vec3; alto: number }[] }
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Dónde puede pasar algo en una ciudad. Es caro: se hace una vez por visita. */
export function sitiosDe(m: Mundo, c: Ciudad): Sitios {
  const inicio = pisos(m, c.centro)[0];
  if (!inicio) return { calles: [], techos: [] };
  const pies = alcanzar(m, inicio, MIRA, undefined, (x, y, z) => m.cerca(x, y - 1, z)).lugares, van = new Set(pies.map((p) => p.join()));
  const calles = pies.filter(([x, y, z]) => m.cima(x, z) < y && !m.liquido(x, y, z) && plano([x, y, z], c.centro) < CIUDAD);
  const techos = c.edificios.flatMap((e) => {
    let mejor: Vec3 | null = null, nota = -Infinity;
    for (let v = 1; v < e.fondo - 1; v++) for (let u = -Math.floor((e.ancho - 3) / 2); u <= Math.floor((e.ancho - 3) / 2); u++) {
      const [x, , z] = en(e, u, 0, v), y = m.cima(x, z) + 1;
      if (y - e.pos[1] < ALTO || !parable(m, x, y, z) || van.has([x, y, z].join())) continue;
      // Entre los lugares altos, el que tenga más piso alrededor.
      let piso = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(m.cima(x + a, z + b) + 1 - y) < 2) piso++;
      if (piso * 2 + y * 0.5 > nota) { nota = piso * 2 + y * 0.5; mejor = [x, y, z]; }
    }
    return mejor && plano(mejor, c.centro) < CIUDAD ? [{ pos: mejor, alto: mejor[1] - e.pos[1] }] : [];
  });
  return { calles, techos };
}
/** Una celda de la calle entre esas distancias, o null. */
export function calleA(s: Sitios, de: Readonly<Vec3>, desde: number, hasta: number, azar: () => number, lejosDe: readonly Vec3[] = [], entre = 5): Vec3 | null {
  const l = s.calles.filter((p) => { const d = plano(p, de); return d >= desde && d <= hasta && lejosDe.every((q) => plano(q, p) >= entre); });
  return l.length ? [...l[Math.floor(azar() * l.length)]!] : null;
}
