import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { contar } from '../casa/reglas';
import { asientos, rincones, type Asientos } from '../casa/visitas';
import { alcanzar, parable } from '../pueblo/caminos';
import { type Casa, type Falta, reconocer } from '../pueblo/casas';
import { claseEn, puntuar, type Nota, type Rubro, type Vista } from './reglas';

export const MOSTRADOR = 'negocio:mostrador';
/** Celdas que se miran buscando la calle, y metros desde la puerta a los que llega la gente. */
const BUSCA = 1800, LLEGAN = [4, 18] as const;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export interface Asiento { pos: Vec3; rumbo: number; alto: number }
/** Un local visto por adentro. */
export interface Sala {
  casa: Casa;
  vista: Vista;
  nota: Nota;
  mostradores: Vec3[];
  asientos: Asiento[];
  rincones: Vec3[];
  /** Dónde se para quien compra, y de qué lado atiende quien trabaja. */
  caja: Vec3 | null;
  detras: Vec3 | null;
  /** Dónde baja la gente, a la vista del cielo. Vacío si no hay cómo entrar. */
  afuera: Vec3[];
  /** Por qué no puede abrir. */
  falta: Falta | 'paso' | null;
}
export interface Numeros { mostrador: number; puerta: number; asientos: Asientos; id(num: number): string; /** Un mueble: nadie se le para encima. */ mueble(num: number): boolean }
/** Un mueble con volumen, no un escalón ni una losa. */
export const esMueble = (r: Registro, num: number): boolean => { const d = num ? r.def(num) : undefined; return !!d?.modelo && !!d.choca && !d.forma; };

export function mirar(j: Pick<Juego, 'mundo'>, pos: Vec3, rubro: Rubro, n: Numeros): Sala {
  const m = j.mundo, casa = reconocer(m, pos, n.mostrador, n.puerta), mostradores: Vec3[] = [], equipo: string[] = [];
  const abierta = casa.falta === 'cerrar';
  const cuentas = abierta ? { piso: 0, luces: 0, ventanas: 0, muebles: [], adornos: [], repetidos: 0 } : contar(m, casa, n.id, (id, p) => {
    if (id === MOSTRADOR) mostradores.push(p);
    const c = claseEn(rubro, id);
    if (c && !equipo.includes(c)) equipo.push(c);
  });
  const sillas = abierta ? [] : asientos(j, casa, n.asientos), vista: Vista = { cuentas, equipo, asientos: sillas.length };
  const sala: Sala = { casa, vista, nota: puntuar(rubro, vista), mostradores, asientos: sillas, rincones: [], caja: null, detras: null, afuera: [], falta: casa.falta };
  if (casa.falta) return sala;
  const encima = (x: number, y: number, z: number) => n.mueble(m.get(x, y - 1, z)), [px, py, pz] = pos, [puerta] = casa.puertas, lados = LADOS.map(([a, b]): Vec3 => [px + a, py, pz + b]).filter((p) => casa.celdas.has(m.indice(...p)) && parable(m, ...p) && !encima(...p));
  lados.sort((a, b) => plano(a, puerta!) - plano(b, puerta!));
  sala.caja = lados[0] ?? null;
  // Quien atiende va enfrente de quien compra, si hay lugar.
  sala.detras = lados.length > 1 ? lados.slice(1).sort((a, b) => plano(b, lados[0]!) - plano(a, lados[0]!))[0]! : null;
  const usado = [sala.caja, sala.detras].map((p) => p?.join());
  // Nadie espera del lado de quien atiende, salvo que no haya otro lugar.
  const libres = rincones(j, casa).filter((p) => !usado.includes(p.join()) && !encima(...p)), d = sala.detras, delante = d ? libres.filter((p) => (p[0] - px) * (d[0] - px) + (p[2] - pz) * (d[2] - pz) <= 0) : libres;
  sala.rincones = delante.length ? delante : libres;
  if (sala.caja) {
    const l = alcanzar(m, sala.caja, BUSCA, undefined, encima).lugares.filter((p) => !casa.celdas.has(m.indice(...p)) && p[1] > m.techo[m.columna(p[0], p[2])]!), d = (p: Vec3) => plano(p, puerta!);
    sala.afuera = l.filter((p) => d(p) >= LLEGAN[0] && d(p) <= LLEGAN[1]);
    if (!sala.afuera.length && l.length) sala.afuera = [l.reduce((a, b) => (d(b) > d(a) ? b : a))];
  }
  if (!sala.afuera.length) sala.falta = 'paso';
  return sala;
}

/** Dónde cuelga el cartel: afuera, en la pared de al lado de la puerta. */
export function frente(m: Mundo, { casa }: Pick<Sala, 'casa'>): { pos: Vec3; mira: readonly [number, number] } | null {
  for (const [x, y, z] of casa.puertas) for (const [dx, dz] of LADOS) {
    if (casa.celdas.has(m.indice(x + dx, y, z + dz)) || m.solido(x + dx, y, z + dz) || !casa.celdas.has(m.indice(x - dx, y, z - dz))) continue;
    for (const h of [1, 2]) for (const k of [1, -1, 2, -2]) {
      const a = x + dz * k, b = z + dx * k;
      if (m.solido(a, y + h, b) && !m.get(a + dx, y + h, b + dz)) return { pos: [a + dx, y + h, b + dz], mira: [dx, dz] };
    }
  }
  return null;
}
