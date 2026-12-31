import type { Juego } from '../../motor/juego';
import type { Color } from '../../motor/tipos';

/** Una comarca, como se pinta en el mapa. */
export interface Comarca { nombre: string; /** Dónde va su ficha. */ x: number; z: number; color: Color; /** De quién era: se ve en rayas mientras su reino responde a otro. */ raya?: Color; gente: number; capital: boolean; detalle: string }
export interface Reinos {
  /** Un número por cada cuadrado de `paso` metros: la comarca, contando desde 1, o 0 si no es de nadie. */
  trama: Uint8Array; lado: number; paso: number;
  comarcas: Comarca[];
  /** Los que se unen sin tocarse, por su lugar en `comarcas`. */
  pasos: [number, number][];
  /** Lo que se escribe en el medio, donde no manda nadie. */
  medio: string;
  filas: { nombre: string; color: Color; detalle: string; cuenta: string }[];
  parte: string[];
  /** Lo que se cuenta arriba. */
  resumen: string;
}
/** La vista de reinos del mapa. La llena otro paquete; si nadie lo hace, no aparece. */
export const reinos: { leer: ((j: Juego) => Reinos | null) | null } = { leer: null };

const partes = (c: Color): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Pinta cada comarca del color de quien manda. Entre dos dueños queda una raya oscura, y entre dos comarcas del mismo, una apenas. */
export function pintarReinos({ trama, lado, comarcas }: Reinos, datos: Uint8ClampedArray): void {
  const color = comarcas.map((c) => partes(c.color)), raya = comarcas.map((c) => (c.raya ? partes(c.raya) : null));
  for (let z = 0; z < lado; z++) for (let x = 0; x < lado; x++) {
    const i = x + z * lado, q = trama[i]!, o = i * 4;
    if (!q) { datos[o + 3] = 0; continue; }
    const este = x + 1 < lado ? trama[i + 1]! : q, sur = z + 1 < lado ? trama[i + lado]! : q, otra = este !== q ? este : sur, dueno = color[q - 1]!, c = raya[q - 1] && (x + z) % 28 < 10 ? raya[q - 1]! : dueno;
    const corta = otra !== q && otra > 0, frontera = corta && comarcas[otra - 1]!.color !== comarcas[q - 1]!.color;
    const k = frontera ? 0.25 : corta ? 0.7 : 1;
    datos[o] = c[0] * k; datos[o + 1] = c[1] * k; datos[o + 2] = c[2] * k; datos[o + 3] = corta ? 230 : 165;
  }
}
