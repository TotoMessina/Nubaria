import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { Ficha, Vec3 } from '../../motor/tipos';

/** Metros a los que se reconoce un animal, y cuánto hay que estar mirándolo (1 es justo al centro). */
const DE_LEJOS = 14, DE_FRENTE = 0.72;
const ORDEN = ['Islas', 'Animales', 'Huerta', 'Peces', 'Mar', 'Cocina', 'Pociones'];
const idBioma = (id: string) => `isla:${id}`;

/** Todas las páginas del cuaderno: las de los paquetes y una por bioma de los que hay en ese mundo. */
export function fichasDe(r: Registro, cosido = false): Ficha[] {
  const lugar = (f: Ficha) => (ORDEN.includes(f.capitulo) ? ORDEN.indexOf(f.capitulo) : ORDEN.length);
  return [
    ...r.tierras.filter((b) => cosido || !b.cosido).map((b): Ficha => ({
      id: idBioma(b.id), capitulo: 'Islas', nombre: b.nombre, objeto: b.suelo.cima,
      detalle: `El suelo es de ${r.def(r.num(b.suelo.cima)).nombre.toLowerCase()}.${b.precipitacion ? ` Cuando hay tormenta cae ${b.precipitacion.nombre.toLowerCase()}.` : ''}`,
      pista: cosido ? 'Está en alguno de los nueve dominios. Cruzá las puntadas y fijate en el suelo.' : b.confin ? 'Está en los confines: la vuelta de tierras que rodea a todas las demás. Navegá hacia afuera.' : b.desde ? 'No está en estas islas. Navegá más allá del final del archipiélago.' : 'Hay islas con otro suelo y otras plantas. Buscalas del otro lado de la bruma.',
    })),
    ...r.fichas.filter((f) => cosido || !f.cosido),
  ].map((f, i) => [f, i] as const).sort(([a, i], [b, k]) => lugar(a) - lugar(b) || i - k).map(([f]) => f);
}

/** Lo que se está viendo o llevando ahora y todavía no está en el cuaderno. */
export function hallazgos(j: Juego, fichas: readonly Ficha[], ya: ReadonlySet<string>): Ficha[] {
  const faltan = fichas.filter((f) => !ya.has(f.id)), hay = new Set<string>(), { ojos: o, mirada: d, pos } = j.jugador;
  if (!faltan.length) return [];
  for (const I of j.islas) if (I.bioma && Math.hypot(I.x + 0.5 - pos[0], I.z + 0.5 - pos[2]) < I.r && Math.abs(I.y - pos[1]) < 14) hay.add(idBioma(I.bioma.id));
  const animales = new Map(faltan.filter((f) => f.figura).map((f) => [f.id, f]));
  if (animales.size) for (const { name, visible, scale, position: p } of j.render.objetos.children) {
    const f = animales.get(name);
    if (!f || !visible || scale.x < 0.3 || hay.has(name)) continue;
    const v: Vec3 = [p.x - o[0], p.y + 0.3 - o[1], p.z - o[2]], lejos = Math.hypot(...v);
    if (lejos > (f.lejos ?? DE_LEJOS) || lejos < 0.01) continue;
    const u = v.map((k) => k / lejos) as Vec3;
    if (u[0] * d[0] + u[1] * d[1] + u[2] * d[2] > DE_FRENTE && !rayo(j.mundo, o, u, lejos - 0.4, true)) hay.add(name);
  }
  // En modo creativo se tiene de todo: eso no es haberlo encontrado.
  return faltan.filter((f) => hay.has(f.id) || (!f.figura && !f.id.startsWith('isla:') && f.objeto && !j.creativo && j.inventario.cuentaDe(f.objeto) > 0));
}
