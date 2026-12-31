import type { Dominio, Cual, Reino } from '../cosido/dominios';
import { RIVALIDADES } from '../senores/reglas';

/** Cada dominio tiene cuatro comarcas en las puntas (NO, NE, SO y SE) y la capital en el medio. */
export const CAPITAL = 4;
/** Los nombres de cada una, en ese orden. */
export const NOMBRES: Readonly<Partial<Record<Cual, readonly [string, string, string, string, string]>>> = {
  corona: ['Prado Alto', 'Los Molinos', 'Vado del Rey', 'Campo de Justas', 'Alta Corona'],
  voltaje: ['Pista Cero', 'Los Condensadores', 'Barrio Bobina', 'La Antena', 'Ciudad Voltaje'],
  canon: ['Mesa Larga', 'Vía Muerta', 'El Embudo', 'Agua Escasa', 'Última Parada'],
  selva: ['Las Lianas', 'Claro Chico', 'Hoja Ancha', 'El Barrial', 'Raíz Honda'],
  noche: ['Risco Mudo', 'Los Desvelados', 'La Cuneta', 'Farol Perdido', 'Villa Vigilia'],
  escarcha: ['Diente Blanco', 'Los Trineos', 'Lago Duro', 'Paso Helado', 'El Fuego de Escarcha'],
  palmares: ['Playa Honda', 'Los Cocoteros', 'Banco de Arena', 'Punta Loro', 'Puerto Sal'],
  tinta: ['El Margen', 'Los Tachones', 'Renglón Seco', 'La Mancha', 'Borrador'],
  umbria: ['Sombrero Viejo', 'La Humedad', 'Las Esporas', 'Tierra Blanda', 'El Susurro'],
  prisma: ['Arena Rosa', 'Las Facetas', 'El Reflejo', 'Siete Colores', 'El Observatorio'],
  cerezo: ['Loma Florida', 'El Puentecito', 'Los Faroles', 'Pétalo Caído', 'La Casa del Té'],
  brasa: ['Tierra Tibia', 'Las Chimeneas', 'El Yunque', 'Humo Bajo', 'La Fragua'],
};

export interface Zona { id: string; de: Cual; k: number; nombre: string; capital: boolean; /** Las que se tocan con ésta. */ vecinas: string[] }
export interface Tablero { reinos: Cual[]; zonas: Zona[]; de: Map<string, Zona>; /** Los que cruzan La Costura o rodean la orilla: no se tocan, pero se llega. */ pasos: [string, string][] }
export const zona = (d: Reino, k: number): string => `${d}:${k}`;
/** La capital sólo se toca con las comarcas de su reino. */
const PUNTA = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const;

/** Arma el tablero con el lugar de cada dominio en la grilla. La Costura no juega. */
export function armar(dominios: readonly Dominio[], lugar: (d: Dominio) => readonly [number, number], lado: number): Tablero {
  const juegan = dominios.filter((d) => NOMBRES[d.id]), en = new Map(juegan.map((d) => [d.id, lugar(d)])), zonas = juegan.flatMap((d) => NOMBRES[d.id]!.map((nombre, k): Zona => ({ id: zona(d.id, k), de: d.id, k, nombre, capital: k === CAPITAL, vecinas: [] })));
  const de = new Map(zonas.map((z) => [z.id, z])), pasos: [string, string][] = [], une = (a: string, b: string) => { de.get(a)!.vecinas.push(b); de.get(b)!.vecinas.push(a); };
  const tocan = new Set<string>(), par = (a: Cual, b: Cual) => [a, b].sort().join('+');
  for (const { id: a } of juegan) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 3], [2, 3], [0, 4], [1, 4], [2, 4], [3, 4]] as const) une(zona(a, p), zona(a, q));
    const [c, f] = en.get(a)!;
    for (const { id: b } of juegan) {
      const [c2, f2] = en.get(b)!, lados = c2 === c + 1 && f2 === f ? [[1, 0], [3, 2]] : f2 === f + 1 && c2 === c ? [[2, 0], [3, 1]] : [];
      for (const [p, q] of lados) une(zona(a, p!), zona(b, q!));
      if (lados.length) tocan.add(par(a, b));
    }
  }
  /** Por las dos comarcas que quedan más cerca. */
  const cruzar = (a: Cual, b: Cual): void => {
    if (!en.has(a) || !en.has(b) || tocan.has(par(a, b))) return;
    tocan.add(par(a, b));
    const lejos = (p: number, q: number) => { const [c, f] = en.get(a)!, [c2, f2] = en.get(b)!; return Math.hypot(c + PUNTA[p]![0] - c2 - PUNTA[q]![0], f + PUNTA[p]![1] - f2 - PUNTA[q]![1]); };
    const [p, q] = [0, 1, 2, 3].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y] as const)).sort((u, v) => lejos(...u) - lejos(...v))[0]!;
    une(zona(a, p), zona(b, q)); pasos.push([zona(a, p), zona(b, q)]);
  };
  // De frente, por encima de La Costura; y cada rival con el suyo, que siempre encuentran por dónde.
  for (const { id: a } of juegan) for (const { id: b } of juegan) {
    const [c, f] = en.get(a)!, [c2, f2] = en.get(b)!, fin = lado - 1;
    if ((c === c2 && f === 0 && f2 === fin && c > 0 && c < fin) || (f === f2 && c === 0 && c2 === fin && f > 0 && f < fin)) cruzar(a, b);
  }
  for (const { a, b } of RIVALIDADES) cruzar(a, b);
  return { reinos: juegan.map((d) => d.id), zonas, de, pasos };
}
