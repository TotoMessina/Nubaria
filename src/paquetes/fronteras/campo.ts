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
/** Un campo para pelear por una comarca: lo más cerca posible de `ancla`, con quien defiende del lado de `hacia`. `sirve` dice qué lugares son de ahí. */
export function buscarEn(m: Mundo, ancla: readonly [number, number], hacia: readonly [number, number], sirve: (x: number, z: number) => boolean, evita: (x: number, z: number) => boolean): Campo | null {
  const rumbos = Array.from({ length: 8 }, (_, k): [number, number] => [Math.round(Math.cos((k * Math.PI) / 4) * 1e3) / 1e3, Math.round(Math.sin((k * Math.PI) / 4) * 1e3) / 1e3]).sort((a, b) => b[0] * hacia[0] + b[1] * hacia[1] - a[0] * hacia[0] - a[1] * hacia[1]).slice(0, 3);
  const sitios: { x: number; y: number; z: number; d: number; lomas: number }[] = [];
  for (let a = -14; a <= 14; a++) for (let b = -14; b <= 14; b++) {
    const x = Math.round(ancla[0] + a * 8), z = Math.round(ancla[1] + b * 8), d = Math.hypot(a, b) * 8;
    if (d > 114 || !sirve(x, z)) continue;
    const y = m.cima(x, z);
    if (y < 0) continue;
    // Antes de medir en serio, una mirada: que alrededor sea del mismo lugar y no haya un barranco.
    let lomas = 0, sano = true;
    for (let k = 0; k < 8 && sano; k++) { const u = Math.round(x + Math.cos((k * Math.PI) / 4) * 13), v = Math.round(z + Math.sin((k * Math.PI) / 4) * 13), h = m.cima(u, v); sano = h >= 0 && sirve(u, v) && !m.liquido(u, h + 1, v); lomas = Math.max(lomas, Math.abs(h - y)); }
    if (sano && lomas <= 9) sitios.push({ x, y, z, d, lomas });
  }
  sitios.sort((p, q) => p.d + p.lomas * 7 - q.d - q.lomas * 7);
  let mide = 70;
  for (const exige of EXIGE) for (const { x, y, z } of sitios) {
    if (evita(x, z)) continue;
    for (const r of rumbos) { if (mide-- <= 0) break; const q = medir(m, { centro: [x, y + 1, z], hacia: r }, exige); if (q) return q; }
    if (mide <= 0) { mide = 70; break; }
  }
  return null;
}
