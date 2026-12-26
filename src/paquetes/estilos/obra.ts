import { crearAzar } from '../../motor/azar';
import { RUMBOS } from '../../motor/formas';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { CAMA as SUYA, PUERTA as OTRA } from '../ciudades/partes';
import { Obra, Pincel } from '../ciudades/pincel';
import { CAMA, PUERTA } from '../pueblo/reino';
import { ESTILOS, type Encargo } from './catalogo';

/** Una celda del plano, contada desde el lugar de la puerta. En cero va aire. */
export type Pieza = [dx: number, dy: number, dz: number, num: number];

/** Dónde se dibuja el plano antes de correrlo a su lugar. No es un lugar del mundo. */
const MESA: Vec3 = [80, 20, 80];
/** Un papel en blanco: el plano sale siempre igual, sin importar qué haya alrededor. */
class Papel extends Obra {
  readonly puestas: Map<string, [Vec3, number]>;
  constructor(r: Registro) {
    const puestas = new Map<string, [Vec3, number]>(), get = (...p: Vec3) => puestas.get(p.join())?.[1] ?? 0;
    // Los muebles que en la ciudad son de adorno, acá sirven.
    super({ get, dentro: () => true, solido: (...p: Vec3) => r.solidos[get(...p)] === 1 } as unknown as Mundo, (id) => r.num(id === SUYA ? CAMA : id === OTRA ? PUERTA : id), new Set());
    this.puestas = puestas;
  }
  override terreno(x: number, y: number, z: number, b: number): void { this.puestas.set([x, y, z].join(), [[x, y, z], b]); }
  override poner(x: number, y: number, z: number, b: number): void { this.terreno(x, y, z, b); }
}

/** Las piezas de un edificio, en el orden en que se levanta: se despeja, y después de abajo hacia arriba; los muebles, al final. */
export function dibujar(r: Registro, estilo: string, e: Encargo, giro: number, semilla: number): Pieza[] {
  const papel = new Papel(r), { piso, cimiento } = ESTILOS[estilo]!, p = new Pincel(papel, ...MESA, giro);
  e.plano.hacer(p, crearAzar(semilla));
  // Donde el plano no trae piso, se pone.
  const [mx, my, mz] = MESA;
  for (const [[x, y, z]] of [...papel.puestas.values()]) if (y === my + 1 && !papel.puestas.get([x, my, z].join())?.[1]) papel.poner(x, my, z, r.num(piso));
  // Un escalón, y lugar para pararse delante de la puerta.
  papel.poner(...p.en(0, 0, -1), r.num(cimiento));
  for (const h of [1, 2]) if (!papel.puestas.has(p.en(0, h, -1).join())) p.poner(0, h, -1, '');
  const orden = ([, y, , n]: Pieza) => (n ? (r.solidos[n] ? 100 : 200) + y : 99 - y);
  return [...papel.puestas.values()].map(([[x, y, z], n]): Pieza => [x - mx, y - my, z - mz, n]).sort((a, b) => orden(a) - orden(b));
}

/** Cuánto se rellena debajo del piso, y cuánta tierra se saca para hacer lugar. */
export const HONDO = 4, TIERRA = 70;
/** Lo que se puede sacar para construir: aire, plantas, hojas y tierra que nadie haya puesto. */
export function crearSuelo(r: Registro) {
  const tierra = new Set(r.tierras.flatMap((b) => Object.values(b.suelo)).concat('escarcha:hielo').filter((id) => r.existe(id)).map((id) => r.num(id)));
  const hojas = new Set(['base:fronda', 'cerezos:flores', 'hongos:sombrero'].filter((id) => r.existe(id)).map((id) => r.num(id)));
  const planta = (n: number) => !r.solidos[n] && !r.niveles[n] && !r.bloques[n]!.luz && (!r.bloques[n]!.alUsar || r.def(n).id.startsWith('jardin:'));
  return {
    tierra,
    /** Por qué no se puede tocar esa celda, o null si está libre. */
    traba(m: Mundo, x: number, y: number, z: number): string | null {
      const n = m.get(x, y, z);
      if (!m.dentro(x, y, z)) return 'Se sale del mundo.';
      if (!n) return null;
      if (r.niveles[n]) return 'Hay agua en el medio.';
      if (m.cambios.has(m.indice(x, y, z))) return 'Ahí hay algo que pusiste vos. No se toca.';
      if (tierra.has(n) || hojas.has(n) || planta(n)) return null;
      return `Hay algo en el medio: ${r.def(n).nombre.toLowerCase()}. Sacalo o corré el plano.`;
    },
  };
}
export type Suelo = ReturnType<typeof crearSuelo>;

/** Qué falta para levantar esas piezas en ese lugar. Devuelve el motivo, o los cimientos que hacen falta. */
export function probar(m: Mundo, suelo: Suelo, piezas: readonly Pieza[], [x, y, z]: Vec3, giro: number, mio: (p: Vec3) => boolean): { por: string } | { cimientos: Vec3[] } {
  const cimientos: Vec3[] = [];
  let tierra = 0;
  for (const [dx, dy, dz, n] of piezas) {
    const p: Vec3 = [x + dx, y + dy, z + dz], hay = m.get(...p);
    if (!mio(p)) return { por: 'Queda afuera del pueblo. Acercate al estandarte.' };
    if (hay !== n || !hay) { const por = suelo.traba(m, ...p); if (por) return { por }; }
    if (dy > 0 && suelo.tierra.has(hay) && ++tierra > TIERRA) return { por: 'Hay demasiada tierra para sacar. Buscá un lugar más parejo.' };
    if (dy || !n) continue;
    // Debajo del piso no puede quedar aire.
    let k = 1;
    for (; k <= HONDO && !m.solido(p[0], p[1] - k, p[2]); k++) {
      const q: Vec3 = [p[0], p[1] - k, p[2]], por = suelo.traba(m, ...q);
      if (por) return { por };
      cimientos.push(q);
    }
    if (k > HONDO) return { por: 'Una parte queda en el aire. Buscá un lugar más parejo.' };
  }
  // Desde el escalón se tiene que poder bajar a algún lado, a lo sumo de a un bloque.
  const [fx, fz] = RUMBOS[giro]!, pasa = (a: number, h: number, c: number) => !m.solido(a, h, c);
  if (![[fx, fz], [fz, fx], [-fz, -fx]].some(([a, c]) => [0, -1, 1].some((d) => { const px = x + fx + a!, pz = z + fz + c!, py = y + d; return m.solido(px, py, pz) && pasa(px, py + 1, pz) && pasa(px, py + 2, pz); }))) return { por: 'No se podría llegar a la puerta: adelante el terreno sube o baja demasiado.' };
  return { cimientos: cimientos.sort((a, b) => a[1] - b[1]) };
}

/** Hacia dónde mira el frente para quedar de cara a quien lo pide. */
export function deFrente([x, , z]: Vec3, [ox, , oz]: Vec3): number {
  let mejor = 0, puntos = -Infinity;
  RUMBOS.forEach(([dx, dz], i) => { const n = dx * (ox - x) + dz * (oz - z); if (n > puntos) { puntos = n; mejor = i; } });
  return mejor;
}
