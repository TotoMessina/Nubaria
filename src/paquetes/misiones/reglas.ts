import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Isla, Vec3 } from '../../motor/tipos';
import { claro } from '../fauna/lugares';
import type { Cosas } from '../pueblo/economia';
import { alguienNuevo, type Datos } from '../pueblo/gente';
import { GENTES } from '../vecindad/gentes';
import type { Poblado } from '../vecindad/trazado';

/** Cuántas se pueden llevar a la vez, días que dura una propuesta y mañanas hasta que ese pueblo tenga otra. */
export const A_LA_VEZ = 3, DURA = 3, DESCANSO = 1;
/** Puntos de amistad con quien la pidió, y con quien recibe un paquete. */
export const AMISTAD = 16, AMISTAD_ALLA = 10;
/** Metros desde el pueblo hasta donde manda, lo que se separa de cualquier pueblo, y cuántos lugares recuerda para no repetir. */
const CERCA = 55, LEJOS = 300, DE_PUEBLO = 40, RECUERDA = 14;
/** Metros que tiene que levantar una montaña sobre su isla para que valga la pena. */
const ALTA = 12;
/** Lo que se paga siempre, los metros por cada sol más, y lo que suma cada clase por lo que cuesta. */
const BASE = 8, POR_SOL = 14;
const EXTRA: Record<Clase, number> = { paquete: 0, perdido: 5, cumbre: 7, cueva: 10, explorar: 12, refugio: 6 };

export type Clase = 'perdido' | 'paquete' | 'cumbre' | 'cueva' | 'explorar' | 'refugio';
export const CLASES: readonly Clase[] = ['perdido', 'paquete', 'cumbre', 'cueva', 'explorar', 'refugio'];
export interface Mision {
  id: number;
  clase: Clase;
  /** El pueblo que la pide y, si es un paquete, el que lo recibe. */
  de: string;
  a?: string;
  /** Dónde está lo que se busca, y lo que se marca en el mapa: si es alguien perdido, sólo se sabe en qué isla. */
  pos: Vec3;
  marca: Vec3;
  /** Quién se perdió. */
  quien?: Datos;
  soles: number;
  cosas: Cosas;
  /** Ya se hizo lo que había que hacer afuera: falta volver a contarlo. */
  vuelta: boolean;
  /** Día en que se propuso. */
  dia: number;
}
export interface Guardado {
  dia: number;
  /** Cuántas se dieron en total: de acá sale el número de la próxima. */
  numero: number;
  curso: Mision[];
  /** Lo que propone cada pueblo, y el día desde el que puede volver a pedir. */
  propone: Record<string, Mision>;
  espera: Record<string, number>;
  /** Los últimos lugares usados. */
  usados: string[];
  hechas: number;
  /** Las últimas que se terminaron, de la más nueva a la más vieja. */
  historia: { titulo: string; pueblo: string }[];
}
export const nuevo = (): Guardado => ({ dia: 0, numero: 0, curso: [], propone: {}, espera: {}, usados: [], hechas: 0, historia: [] });
export const claveDe = (t: Pick<Poblado, 'centro'>): string => t.centro.join();

/** Lo que hay en el mundo para elegir a dónde mandar. */
export interface Entorno { mundo: Mundo; registro: Registro; islas: readonly Isla[]; datos: Record<string, unknown>; pueblos: readonly Poblado[]; conocido(clave: string): boolean }

const metros = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);
const mezclar = <T>(l: readonly T[], azar: () => number): T[] => l.map((x) => [azar(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const donde = (p: readonly number[]): string => p.map(Math.floor).join();
type Destino = Pick<Mision, 'pos' | 'marca' | 'a' | 'quien'>;

/** El punto más alto del terreno de una isla, parado encima; null si no es una montaña. Ni copas, ni techos, ni cristales. */
export function cumbre(m: Mundo, r: Registro, I: Isla): Vec3 | null {
  let mejor: Vec3 | null = null;
  const suelo = new Set([...Object.values(I.bioma?.suelo ?? {}), 'base:pizarra', 'escarcha:nieve'].filter((id) => r.existe(id)).map((id) => r.num(id)));
  const R = Math.ceil(I.r);
  for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) {
    if (!m.dentro(x, 0, z) || Math.hypot(x - I.x, z - I.z) > I.r) continue;
    const y = m.techo[m.columna(x, z)]!;
    if (y >= I.y + ALTA && (!mejor || y + 1 > mejor[1]) && !m.get(x, y + 1, z) && [0, 1, 2, 3].every((k) => suelo.has(m.get(x, y - k, z)))) mejor = [x + 0.5, y + 1, z + 0.5];
  }
  return mejor;
}

const BUSCAR: Record<Clase, (e: Entorno, de: Poblado, id: number, azar: () => number, sirve: (p: Vec3) => boolean) => Destino | null> = {
  perdido(e, _, id, azar, sirve) {
    for (const I of mezclar(e.islas.filter((x) => x.bioma && x.r >= 7 && !['central', 'faro', 'vasta'].includes(x.tipo) && sirve([x.x, x.y, x.z])), azar)) {
      if (e.pueblos.some((p) => metros(p.centro, [I.x, 0, I.z]) < DE_PUEBLO)) continue;
      const pos = claro(e.mundo, e.registro, I, azar, 0.6, 1) ?? claro(e.mundo, e.registro, I, azar, 0.7);
      if (pos) return { pos, marca: [I.x + 0.5, I.y, I.z + 0.5], quien: alguienNuevo([], 20000 + id, pos, azar) };
    }
    return null;
  },
  paquete(e, de, _, azar) {
    const otros = mezclar(e.pueblos.filter((p) => p !== de), azar);
    // Primero los que todavía no se visitaron: así un paquete también presenta a un pueblo.
    const a = otros.find((p) => !e.conocido(claveDe(p))) ?? otros[0];
    return a ? { pos: [...a.centro], marca: [...a.centro], a: claveDe(a) } : null;
  },
  cumbre(e, _, __, azar, sirve) {
    for (const I of mezclar(e.islas.filter((x) => x.tipo === 'vasta'), azar)) { const pos = cumbre(e.mundo, e.registro, I); if (pos && sirve(pos)) return { pos, marca: pos }; }
    return null;
  },
  cueva(e, _, __, azar, sirve) {
    for (const c of mezclar((e.datos.cuevas as { boca: Vec3; ruta: Vec3[] }[] | undefined) ?? [], azar)) {
      // Cerca del fondo, en una celda vacía: ahí también crecen cristales.
      const p = sirve(c.boca) && c.ruta.slice(-9, -3).reverse().find(([x, y, z]) => !e.mundo.get(x, y, z) && !e.mundo.solido(x, y + 1, z) && e.mundo.solido(x, y - 1, z));
      if (!p) continue;
      return { pos: [p[0] + 0.5, p[1], p[2] + 0.5], marca: [...c.boca] };
    }
    return null;
  },
  explorar(e, _, __, azar, sirve) {
    for (const x of mezclar((e.datos.estructuras as { entrada: Vec3; centro: Vec3 }[] | undefined) ?? [], azar)) if (sirve(x.centro)) return { pos: [...x.entrada], marca: [...x.centro] };
    return null;
  },
  refugio(e, _, __, azar, sirve) {
    for (const x of mezclar((e.datos.refugios as { entrada: Vec3; centro: Vec3 }[] | undefined) ?? [], azar)) if (sirve(x.centro)) return { pos: [x.entrada[0] + 0.5, x.entrada[1], x.entrada[2] + 0.5], marca: [...x.centro] };
    return null;
  },
};

/** Arma una propuesta para un pueblo, o null si no hay a dónde ir. No repite los últimos lugares ni la clase de la última. */
export function proponer(e: Entorno, g: Guardado, de: Poblado, azar: () => number, ultima?: Clase): Mision | null {
  const id = ++g.numero, orden = mezclar(CLASES, azar).sort((a, b) => Number(a === ultima) - Number(b === ultima));
  const ya = new Set([...g.usados, ...g.curso.map((m) => donde(m.marca)), ...Object.values(g.propone).map((m) => donde(m.marca))]);
  for (const clase of orden) {
    const d = BUSCAR[clase](e, de, id, azar, (p) => { const l = metros(p, de.centro); return l >= CERCA && l <= LEJOS && !ya.has(donde(p)) && !ya.has(donde([p[0] + 0.5, p[1], p[2] + 0.5])); });
    if (!d) continue;
    const premios = ([[GENTES[de.bioma]?.arte ?? '', 1], ['base:esquirla', 3], ['cocina:pan', 3]] as [string, number][]).filter(([x]) => e.registro.existe(x)), [que, k] = premios[Math.floor(azar() * premios.length)] ?? ['', 0];
    return { id, clase, de: claveDe(de), ...d, soles: BASE + EXTRA[clase] + Math.round(metros(d.pos, de.centro) / POR_SOL), cosas: que ? { [que]: k } : {}, vuelta: false, dia: g.dia };
  }
  return null;
}

/** Lo que propone hoy un pueblo; la arma si hace falta. null si ya hay una suya en curso, si descansa o si no encontró nada. */
export function deHoy(e: Entorno, g: Guardado, de: Poblado, azar: () => number): Mision | null {
  const k = claveDe(de), hay = g.propone[k];
  if (g.curso.some((m) => m.de === k) || (g.espera[k] ?? 0) > g.dia) return null;
  if (hay && g.dia - hay.dia < DURA) return hay;
  delete g.propone[k];
  const m = proponer(e, g, de, azar, hay?.clase);
  if (m) g.propone[k] = m;
  return m;
}
export function aceptar(g: Guardado, m: Mision): boolean {
  if (g.curso.length >= A_LA_VEZ || g.propone[m.de] !== m) return false;
  delete g.propone[m.de];
  g.curso.push(m);
  return true;
}
/** Sale de las que están en curso, por terminarla o por dejarla. */
function cerrar(g: Guardado, m: Mision): boolean {
  if (!g.curso.includes(m)) return false;
  g.curso = g.curso.filter((x) => x !== m);
  g.espera[m.de] = g.dia + DESCANSO;
  g.usados = [donde(m.marca), ...g.usados].slice(0, RECUERDA);
  return true;
}
export const dejar = cerrar;
/** La da por terminada. Devuelve el rango nuevo, o null si sigue en el mismo. */
export function terminar(g: Guardado, m: Mision, titulo: string, pueblo: string): Rango | null {
  if (!cerrar(g, m)) return null;
  g.hechas++;
  g.historia = [{ titulo, pueblo }, ...g.historia].slice(0, 12);
  return RANGOS.find((r) => r.desde === g.hechas) ?? null;
}

/** Lo que se gana por la cantidad de misiones hechas, en todos los archipiélagos. */
export interface Rango { desde: number; nombre: string; da?: string; corazon?: boolean; dice: string }
export const CATALEJO = 'misiones:catalejo', ROSA = 'misiones:rosa';
export const RANGOS: readonly Rango[] = [
  { desde: 1, nombre: 'Mensajero de las islas', dice: 'Ya se corre la voz de que ayudás.' },
  { desde: 3, nombre: 'Caminante', da: CATALEJO, dice: 'Un catalejo: mirá a lo lejos y usalo para anotar en el mapa lo que todavía no conocés.' },
  { desde: 8, nombre: 'Explorador de la bruma', corazon: true, dice: 'Tanto andar te hizo más fuerte: un corazón más.' },
  { desde: 15, nombre: 'Leyenda viajera', da: ROSA, dice: 'Una rosa de los vientos, para que tu casa se vea de lejos.' },
];
export const rangoDe = (hechas: number): Rango | undefined => RANGOS.filter((r) => r.desde <= hechas).at(-1);
export const queSigue = (hechas: number): Rango | undefined => RANGOS.find((r) => r.desde > hechas);
