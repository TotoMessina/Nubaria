import type { Mundo } from '../../motor/mundo';
import { LUZ_FUERTE } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Casa } from '../pueblo/casas';

/* ---- Qué cuenta ---- */
type Clase = readonly [patron: RegExp, clase: string, nombre: string, ejemplo?: string];
/** Lo que se usa todos los días. Dos de la misma clase cuentan como una. */
export const MUEBLES: readonly Clase[] = [
  [/^muebles:mesa$/, 'mesa', 'una mesa', 'muebles:mesa'],
  [/^(muebles:silla|vecindad:banco)$/, 'silla', 'una silla', 'muebles:silla'],
  [/^(muebles:hogar|ciudades:fogon)$/, 'fuego', 'un hogar a leña', 'muebles:hogar'],
  [/^baules:/, 'cofre', 'un cofre', 'baules:cofre'],
  [/^(muebles:estante|ciudades:nombres)$/, 'libros', 'un estante con libros', 'muebles:estante'],
  [/^necesidades:sillon$/, 'sillon', 'un sillón', 'necesidades:sillon'],
  [/^necesidades:lavamanos$/, 'lavamanos', 'un lavamanos', 'necesidades:lavamanos'],
  [/^necesidades:tina$/, 'tina', 'una tina', 'necesidades:tina'],
  [/^(necesidades:guitarra|muebles:(piano|tocadiscos)|ciudades:tamborcito)$/, 'musica', 'una guitarra', 'necesidades:guitarra'],
  [/^necesidades:tablero$/, 'juegos', 'una mesa de juegos', 'necesidades:tablero'],
  [/^(mesa:trabajo|pociones:mesa|experiencia:mesa)$/, 'trabajo', 'una mesa de trabajo', 'mesa:trabajo'],
  [/^muebles:ropero$/, 'ropero', 'un ropero', 'muebles:ropero'],
];
/** Lo que está porque es lindo. Lo que no tiene clase propia cuenta por cada cosa distinta. */
export const ADORNOS: readonly Clase[] = [
  [/^(muebles:alfombra|ciudades:piel)$/, 'alfombra', 'una alfombra', 'muebles:alfombra'],
  [/^muebles:cuadro$/, 'cuadro', 'un cuadro', 'muebles:cuadro'],
  [/^(muebles:maceta|hojarasca:brote)/, 'planta', 'una maceta', 'muebles:maceta'],
  [/^muebles:farol-/, 'farol', 'un farol', 'muebles:farol-mesa'],
  [/^muebles:(espejo|reloj|lampara|arana|globo|busto)$/, '', 'algo de la mueblería'],
  [/^(ciudades:(farol|celosia|estandarte|remate|liana|brote|hongo|astro|reloj|cintas|brasa|pebetero)|feria:|museo:|estructuras:trofeo|mar:(coral|cristal|pecera|brillo|lampara)|cuevas:cristal$|altura:(celestita|farol)|leyendas:campana|misiones:rosa|granfaro:maqueta|vecindad:(fuente|brasero)|casa:libro)/, '', ''],
];
const VENTANA = /^(muebles:ventana|granja:vidrio|ciudades:celosia)/;

/** Lo que hay en una casa. */
export interface Cuentas { piso: number; luces: number; ventanas: number; muebles: string[]; adornos: string[]; /** Adornos de más, repetidos. */ repetidos: number }

const LADOS = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const claseDe = (l: readonly Clase[], id: string): string | null => { const c = l.find(([p]) => p.test(id)); return c ? c[1] || id : null; };

/** Cuenta lo de adentro y lo que está en las paredes, el piso y el techo. `ids` da el nombre de un bloque; `ver` recibe cada cosa que se mira. */
export function contar(m: Mundo, casa: Casa, ids: (num: number) => string, ver?: (id: string, pos: Vec3) => void): Cuentas {
  const c: Cuentas = { piso: casa.piso, luces: 0, ventanas: 0, muebles: [], adornos: [], repetidos: 0 }, vistas = new Set<number>();
  for (const celda of casa.celdas) {
    const [x, y, z] = m.posicion(celda);
    for (const [a, b, d] of LADOS) {
      const p: Vec3 = [x + a, y + b, z + d], i = m.indice(...p);
      if (!m.dentro(...p) || vistas.has(i)) continue;
      vistas.add(i);
      const num = m.get(...p);
      if (!num) continue;
      if ((m.luces.get(i)?.radio ?? 0) >= LUZ_FUERTE) c.luces++;
      const id = ids(num), mueble = claseDe(MUEBLES, id), adorno = mueble ? null : claseDe(ADORNOS, id);
      ver?.(id, p);
      if (VENTANA.test(id)) c.ventanas++;
      if (mueble && !c.muebles.includes(mueble)) c.muebles.push(mueble);
      if (adorno) { if (c.adornos.includes(adorno)) c.repetidos++; else c.adornos.push(adorno); }
    }
  }
  return c;
}

/* ---- La nota ---- */
export type Parte = 'tamano' | 'luz' | 'muebles' | 'adornos';
export const PARTES: Readonly<Record<Parte, string>> = { tamano: 'Tamaño', luz: 'Luz', muebles: 'Muebles', adornos: 'Adornos' };
/** Lo más que da cada parte. */
export const TOPE = 25;
/** Piso con el que empieza a sumar y con el que ya está; piso que alumbra bien cada lámpara, y ventanas para que entre el día. */
const CHICA = 5, GRANDE = 65, ALUMBRA = 14, VENTANAS = 5;
const POR_MUEBLE = 2.5, POR_ADORNO = 3, POR_REPETIDO = 0.5, REPETIDOS = 4;

export interface Nota { total: number; partes: Record<Parte, number>; nivel: number }
export const NIVELES = [
  { desde: 0, nombre: 'Refugio', de: 'un refugio' },
  { desde: 25, nombre: 'Casa sencilla', de: 'una casa sencilla' },
  { desde: 45, nombre: 'Casa linda', de: 'una casa linda' },
  { desde: 65, nombre: 'Casa hermosa', de: 'una casa hermosa' },
  { desde: 85, nombre: 'Casa de ensueño', de: 'una casa de ensueño' },
] as const;

/** De 0 a 100. Tener variedad vale mucho más que repetir. */
export function calificar(c: Cuentas): Nota {
  const parte = (n: number) => Math.round(Math.max(0, Math.min(TOPE, n)));
  const partes: Record<Parte, number> = {
    tamano: parte(((c.piso - CHICA) / (GRANDE - CHICA)) * TOPE),
    luz: parte(15 * Math.min(1, (c.luces * ALUMBRA) / Math.max(1, c.piso)) + 10 * Math.min(1, c.ventanas / VENTANAS)),
    muebles: parte(c.muebles.length * POR_MUEBLE),
    adornos: parte(c.adornos.length * POR_ADORNO + Math.min(REPETIDOS, c.repetidos * POR_REPETIDO)),
  };
  const total = Object.values(partes).reduce((a, b) => a + b, 0);
  return { total, partes, nivel: NIVELES.reduce((n, x, i) => (total >= x.desde ? i : n), 0) };
}
const orden = (n: Nota): Parte[] => (Object.keys(PARTES) as Parte[]).sort((a, b) => n.partes[a] - n.partes[b]);
export const peor = (n: Nota): Parte => orden(n)[0]!;
export const mejor = (n: Nota): Parte => orden(n).at(-1)!;
/** Lo que más le sumaría ahora, dicho corto. Vacío si no le falta nada. */
export function consejo(c: Cuentas, n: Nota, existe: (id: string) => boolean = () => true): string {
  const p = peor(n);
  if (n.partes[p] >= TOPE) return '';
  if (p === 'tamano') return 'más lugar: agrandala o sumale un cuarto';
  if (p === 'luz') return c.luces * ALUMBRA < c.piso ? 'otra lámpara' : 'ventanas';
  const falta = (p === 'muebles' ? MUEBLES : ADORNOS).find(([, clase, , ejemplo]) => ejemplo && !(p === 'muebles' ? c.muebles : c.adornos).includes(clase) && existe(ejemplo));
  return falta ? falta[2] : p === 'muebles' ? 'otro mueble distinto' : 'algún recuerdo de tus viajes';
}

/* ---- Lo que rinde ---- */
/** Por nivel: lo que llena de más una comida, lo que suman todas las barras al dormir, y cuántos segundos se tarda más en cansarse. */
export const RINDE = [
  { comida: 0, sueno: 0, descanso: 0 },
  { comida: 0.1, sueno: 4, descanso: 120 },
  { comida: 0.25, sueno: 8, descanso: 240 },
  { comida: 0.4, sueno: 12, descanso: 360 },
  { comida: 0.6, sueno: 18, descanso: 480 },
] as const;
/** Visitas por día según el nivel, y lo que sube la amistad de quien viene. */
export const VISITAS = [0, 1, 1, 2, 3] as const;
export const AMISTAD = [0, 1, 2, 3, 4] as const;

/* ---- Lo que se guarda ---- */
export interface Firma { dia: number; nombre: string; texto: string }
export interface Guardado {
  /** El nivel más alto que se festejó. */
  mejor: number;
  /** El último día que hubo visitas y cuántas. */
  dia: number; hoy: number;
  /** Cuándo vino cada quien por última vez. */
  vino: Record<string, number>;
  firmas: Firma[];
}
export const nuevo = (): Guardado => ({ mejor: 0, dia: 0, hoy: 0, vino: {}, firmas: [] });
export const FIRMAS = 8;
export const firmar = (g: Guardado, f: Firma): void => { g.firmas = [f, ...g.firmas].slice(0, FIRMAS); };
/** Quién viene: lo elige más el tiempo que hace que no viene que la amistad, con algo de suerte. */
export function invitar<T extends { id: string; amistad: number }>(g: Guardado, dia: number, l: readonly T[], azar: () => number = Math.random): T | undefined {
  const ganas = new Map(l.filter((x) => g.vino[x.id] !== dia).map((x) => [x, Math.min(6, dia - (g.vino[x.id] ?? dia - 6)) + x.amistad / 25 + azar() * 2]));
  return [...ganas].sort((a, b) => b[1] - a[1])[0]?.[0];
}
