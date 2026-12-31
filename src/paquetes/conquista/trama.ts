import { ANCHO, DESDE } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
import type { Tela } from '../cosido/tela';
import { CAPITAL, type Tablero, zona } from './tablero';

/** Metros de cada cuadrado, y hasta dónde llega una capital. */
export const PASO = 2, RADIO = 46;
/** Metros que se corre una ficha del medio de la capital. */
const LIBRE = 72;
export interface Trama { trama: Uint8Array; lado: number; paso: number; /** Dónde va la ficha de cada comarca. */ fichas: [x: number, z: number][] }

/** El número de la comarca en un punto, contando desde 1, o 0 si no es de nadie. */
export const comarcaEn = (t: Pick<Trama, 'trama' | 'lado' | 'paso'>, x: number, z: number): number => { const a = Math.floor((x - DESDE) / t.paso), b = Math.floor((z - DESDE) / t.paso); return a >= 0 && b >= 0 && a < t.lado && b < t.lado ? t.trama[a + b * t.lado]! : 0; };

/** Qué comarca hay en cada cuadrado del mapa. `sede`: dónde vive quien manda, que no siempre es el medio. */
export function tramar(tela: Tela, t: Tablero, sede: (d: Cual) => Vec3 | null): Trama {
  const lado = Math.ceil(ANCHO / PASO), trama = new Uint8Array(lado * lado), num = new Map(t.zonas.map((z, i) => [z.id, i + 1]));
  const reinos = new Map(tela.dominios.filter((d) => t.reinos.includes(d.id)).map((d) => { const s = sede(d.id), [mx, mz] = tela.medio(d), adentro = s && tela.en(s[0], s[2]).dominio === d; return [d.id, { mx, mz, cx: adentro ? s[0] : mx, cz: adentro ? s[2] : mz, n: Array.from({ length: CAPITAL + 1 }, (_, k) => num.get(zona(d.id, k))!) }] as const; }));
  const suma = t.zonas.map(() => [0, 0, 0]);
  for (let b = 0; b < lado; b++) for (let a = 0; a < lado; a++) {
    const x = DESDE + a * PASO + PASO / 2, z = DESDE + b * PASO + PASO / 2, { dominio, borde } = tela.en(x, z), r = borde > -1 ? reinos.get(dominio.id) : undefined;
    if (!r) continue;
    const n = r.n[Math.hypot(x - r.cx, z - r.cz) < RADIO ? CAPITAL : Number(x >= r.mx) + 2 * Number(z >= r.mz)]!, s = suma[n - 1]!;
    trama[a + b * lado] = n; s[0]! += x; s[1]! += z; s[2]!++;
  }
  // El medio de cada comarca, corrido al cuadrado suyo más cercano que no quede debajo de la ficha de la capital.
  const fichas = suma.map(([x, z, n]): [number, number] => (n ? [x! / n, z! / n] : [0, 0])), menos = suma.map(() => Infinity), medios = fichas.map((q) => [...q] as const);
  for (let b = 0; b < lado; b++) for (let a = 0; a < lado; a++) {
    const i = trama[a + b * lado]! - 1;
    if (i < 0) continue;
    const { de, capital } = t.zonas[i]!, r = reinos.get(de)!, x = DESDE + a * PASO + PASO / 2, z = DESDE + b * PASO + PASO / 2, lejos = Math.hypot(x - medios[i]![0], z - medios[i]![1]) + (capital ? 0 : Math.max(0, LIBRE - Math.hypot(x - r.cx, z - r.cz)) * 9);
    if (lejos < menos[i]!) { menos[i] = lejos; fichas[i] = [x, z]; }
  }
  return { trama, lado, paso: PASO, fichas };
}
