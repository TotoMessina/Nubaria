import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { frontera } from '../senores/encargos';
import type { Sitio } from './reglas';

type Punto = { x: number; y: number; z: number };
/** Un campo listo: todo se alcanza a pie desde todo. Los campamentos van primero el de quien ataca. */
export interface Campo { sitio: Sitio; pendones: Vec3[]; campamentos: [Vec3, Vec3]; /** Lugares donde pararse alrededor de cada pendón. */ puestos: Vec3[][]; /** Y alrededor de cada campamento. */ tiendas: [Vec3[], Vec3[]] }

/** Metros del medio a cada pendón de los costados y a cada campamento, y lo que se camina hasta donde alcanza la vista. */
const COSTADO = 10, FONDO = 15, ANCHO = 21, LUGARES = 1700;
/** Lo que se le pide a un campo: primero parejo, y si no hay, uno con más lomas. */
const EXIGE = [{ lugares: 620, alto: 4 }, { lugares: 430, alto: 8 }] as const;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Por arriba de una baranda no se camina. */
export const baranda = (m: Mundo) => (x: number, y: number, z: number): boolean => m.cerca(x, y - 1, z);

/** Mira si en ese lugar entra un campo. */
export function medir(m: Mundo, { centro, hacia: [dx, dz] }: Sitio, exige: (typeof EXIGE)[number] = EXIGE[1]): Campo | null {
  const de = celdaDe(m, [centro[0] + 0.5, centro[1], centro[2] + 0.5]);
  if (!de) return null;
  const tapa = baranda(m), l = alcanzar(m, de, LUGARES, undefined, (x, y, z) => Math.hypot(x - de[0], z - de[2]) > ANCHO || tapa(x, y, z)).lugares.filter((p) => m.techo[m.columna(p[0], p[2])]! < p[1] && !m.liquido(...p));
  if (l.length < exige.lugares) return null;
  const cerca = (u: number, v: number): Vec3 | null => { const q: Vec3 = [de[0] + dx * u - dz * v, 0, de[2] + dz * u + dx * v]; let mejor: Vec3 | null = null, d = 3.5; for (const p of l) { const e = plano(p, q); if (e < d) { d = e; mejor = p; } } return mejor; };
  const pendones = [-COSTADO, 0, COSTADO].map((v) => cerca(0, v)), camp = [cerca(-FONDO, 0), cerca(FONDO, 0)], todos = [...pendones, ...camp];
  if (todos.some((p) => !p)) return null;
  const altos = (todos as Vec3[]).map((p) => p[1]);
  if (Math.max(...altos) - Math.min(...altos) > exige.alto) return null;
  const ronda = (c: Vec3, a: number, b: number) => l.filter((p) => { const d = plano(p, c); return d >= a && d <= b && Math.abs(p[1] - c[1]) <= 2; }), puestos = (pendones as Vec3[]).map((c) => ronda(c, 1, 2.7)), tiendas = (camp as Vec3[]).map((c) => ronda(c, 1.9, 4.2)) as [Vec3[], Vec3[]];
  if ([...puestos, ...tiendas].some((x) => x.length < 8)) return null;
  return { sitio: { centro: de, hacia: [dx, dz] }, pendones: pendones as Vec3[], campamentos: camp as [Vec3, Vec3], puestos, tiendas };
}
/** Un campo en la orilla de un dominio, cerca de una puntada. `evita` dice dónde no: ciudades, pueblos y lo que construyó quien juega. */
export function buscar(m: Mundo, c: Cosido, puntadas: readonly Punto[], d: Cual, evita: (x: number, z: number) => boolean, azar: () => number): Campo | null {
  const l = frontera(c, puntadas, d, [c.tela.casa.x, c.tela.casa.z]), desde = Math.floor(azar() * l.length), sitios: Sitio[] = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[(desde + i) % l.length]!;
    // De los ocho rumbos, los que entran en el dominio.
    for (const lejos of [22, 29, 37]) for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, hacia: [number, number] = [Math.round(Math.cos(a) * 1e3) / 1e3, Math.round(Math.sin(a) * 1e3) / 1e3], x = Math.round(p.x + hacia[0] * lejos), z = Math.round(p.z + hacia[1] * lejos), q = c.tela.en(x, z);
      if (q.dominio.id !== d || q.borde < 15 || c.dominioEn(x, z)?.id !== d || evita(x, z)) continue;
      const y = m.cima(x, z);
      if (y >= 0) sitios.push({ centro: [x, y + 1, z], hacia });
    }
  }
  for (const exige of EXIGE) for (const s of sitios) { const q = medir(m, s, exige); if (q) return q; }
  return null;
}
