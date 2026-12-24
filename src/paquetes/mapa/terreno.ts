import { ANCHO, DESDE, type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import { CELDA, LADO, type Bitacora } from './bitacora';

const BRUMA = [203, 214, 226] as const;

/** Dibuja el mundo desde arriba, un punto por bloque, sólo donde ya se anduvo. `datos` es RGBA, de ANCHO × ANCHO. */
export function pintar(m: Mundo, r: Registro, b: Bitacora, datos: Uint8ClampedArray): void {
  const colores = r.bloques.map((x) => { const n = parseInt((x?.arriba ?? '#000000').slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] as const; });
  const visto = (a: number, c: number) => (a < 0 || c < 0 || a >= LADO || c >= LADO ? 0 : b.explorado[a + LADO * c]!);
  for (let v = 0, i = 0; v < ANCHO; v++) for (let u = 0; u < ANCHO; u++, i += 4) {
    // El borde de lo explorado se desvanece en vez de cortarse en cuadritos.
    const fu = (u + 0.5) / CELDA - 0.5, fv = (v + 0.5) / CELDA - 0.5, a = Math.floor(fu), c = Math.floor(fv), s = fu - a, t = fv - c;
    const claro = (visto(a, c) * (1 - s) + visto(a + 1, c) * s) * (1 - t) + (visto(a, c + 1) * (1 - s) + visto(a + 1, c + 1) * s) * t;
    if (!claro) { datos[i + 3] = 0; continue; }
    const x = DESDE + u, z = DESDE + v, alto = m.techo[u + ANCHO * v]!;
    if (alto < 0) {
      for (let e = 0; e < 3; e++) datos[i + e] = BRUMA[e]!;
      datos[i + 3] = claro * 150;
      continue;
    }
    // Más claro donde sube hacia el sudeste y más oscuro donde baja: así se nota el relieve.
    const norte = v ? m.techo[u + ANCHO * (v - 1)]! : alto, oeste = u ? m.techo[u - 1 + ANCHO * v]! : alto;
    const luz = 1 + Math.max(-3, Math.min(3, alto - norte + alto - oeste)) * 0.075 + (alto - 28) * 0.006, color = colores[m.liquido(x, alto + 1, z) ? m.get(x, alto + 1, z) : m.get(x, alto, z)]!;
    for (let e = 0; e < 3; e++) datos[i + e] = color[e]! * luz;
    datos[i + 3] = claro * 255;
  }
}
