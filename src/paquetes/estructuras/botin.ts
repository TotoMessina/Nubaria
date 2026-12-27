import { crearAzar, hashTexto } from '../../motor/azar';
import { ENGRANAJE, LATIDO } from '../cofres/botin';
import { type Botin, type Cual, E, IMPULSOR, MAPA, trofeo } from './plano';

export const ESPADA = E('espada-guardian'), CASCO = E('casco-faraon'), MARTILLO = E('martillo-fragua');
type Fila = [id: string, min: number, max: number];
const MAZOS: Record<Exclude<Botin, 'tesoro'>, { salen: number; filas: Fila[] }> = {
  comun: { salen: 3, filas: [['maquinas:carbon', 4, 8], ['maquinas:lingote-hierro', 1, 3], ['maquinas:lingote-cobre', 2, 4], [E('antorcha'), 4, 8], ['supervivencia:flecha', 6, 12], ['jardin:compota', 1, 2], ['base:nubita', 2, 4], ['jardin:semilla-trigo', 2, 5]] },
  bueno: { salen: 3, filas: [['base:moneda', 10, 20], [ENGRANAJE, 1, 2], ['maquinas:lingote-hierro', 3, 6], ['horizonte:oro', 1, 3], ['supervivencia:flecha', 10, 18], ['cuevas:cristal', 3, 5]] },
};
/** El de cada jefe trae siempre lo mismo: se sabe por qué se pelea. */
const TESOROS: Record<Cual, Fila[]> = {
  mina: [['base:moneda', 30, 45], ['base:esquirla', 2, 3], ['horizonte:oro', 3, 5], [ENGRANAJE, 2, 2]],
  abandonada: [['base:moneda', 40, 60], ['base:esquirla', 1, 2], ['maquinas:lingote-hierro', 8, 12], [ENGRANAJE, 3, 3]],
  templo: [[CASCO, 1, 1], ['horizonte:oro', 6, 9], ['base:esquirla', 1, 2]],
  mazmorra: [[ESPADA, 1, 1], [LATIDO, 1, 1], ['base:moneda', 40, 60], ['base:esquirla', 2, 3]],
  fortaleza: [[MARTILLO, 1, 1], [LATIDO, 1, 1], ['base:moneda', 60, 90], ['horizonte:oro', 6, 9], ['base:esquirla', 3, 4]],
};

/** Lo que deja un jefe que volvió: siempre monedas, oro y un diamante, y algo distinto cada vez. La primera, su trofeo. */
const OTRA_VEZ: Fila[][] = [[[IMPULSOR, 8, 12], [ENGRANAJE, 2, 3]], [[MAPA, 1, 1], ['cuevas:cristal', 6, 9]], [['horizonte:oro', 4, 6], ['jardin:compota', 3, 5]], [[ENGRANAJE, 3, 4], ['maquinas:lingote-hierro', 10, 14]]];
export function botinDeVuelta(existe: (id: string) => boolean, semilla: number, cual: Cual, vuelta: number): [id: string, cantidad: number][] {
  const azar = crearAzar(semilla ^ hashTexto(`${cual}/vuelta/${vuelta}`)), filas: Fila[] = [['base:moneda', 20, 30 + 5 * Math.min(4, vuelta)], ['base:esquirla', 1, 1], ['horizonte:oro', 2, 4], ...(vuelta === 1 ? [[trofeo(cual), 1, 1] as Fila] : []), ...OTRA_VEZ[(vuelta - 1) % OTRA_VEZ.length]!];
  return filas.filter(([id]) => existe(id)).map(([id, a, b]) => [id, a + Math.floor(azar() * (b - a + 1))]);
}

/** Siempre lo mismo para el mismo cofre del mismo mundo. */
export function botin(existe: (id: string) => boolean, semilla: number, cual: Cual, orden: number, clase: Botin): [id: string, cantidad: number][] {
  const azar = crearAzar(semilla ^ hashTexto(`${cual}/${orden}`)), filas: Fila[] = [];
  if (clase === 'tesoro') filas.push(...TESOROS[cual]);
  else { const { salen, filas: f } = MAZOS[clase], mazo = f.filter(([id]) => existe(id)); for (let k = 0; k < salen && mazo.length; k++) filas.push(...mazo.splice(Math.floor(azar() * mazo.length), 1)); }
  return filas.filter(([id]) => existe(id)).map(([id, a, b]) => [id, a + Math.floor(azar() * (b - a + 1))]);
}
