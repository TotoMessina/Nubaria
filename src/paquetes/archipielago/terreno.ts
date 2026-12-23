import { hash2, ruido } from '../../motor/azar';
import { ANCHO } from '../../motor/mundo';
import type { ContextoGeneracion } from '../../motor/tipos';

const ISLOTES = 15, MARGEN = 12;

export function islaCentral({ islas }: ContextoGeneracion): void {
  islas.push({ x: ANCHO / 2, y: 30, z: ANCHO / 2, r: 18, tipo: 'central' });
}

/** Islas chicas en los huecos que dejaron las etapas anteriores. */
export function islotes({ islas, azar }: ContextoGeneracion): void {
  const entero = (min: number, rango: number) => min + Math.floor(azar() * rango);
  for (let t = 0, n = 0; t < 900 && n < ISLOTES; t++) {
    const i = { x: entero(MARGEN, ANCHO - 2 * MARGEN), y: entero(23, 17), z: entero(MARGEN, ANCHO - 2 * MARGEN), r: 5 + azar() * 5, tipo: 'islote' };
    if (islas.every((o) => Math.hypot(o.x - i.x, o.z - i.z) > (o.r + i.r) * 1.12 + 2)) { islas.push(i); n++; }
  }
}

export function terreno({ islas, mundo, num, semilla: s }: ContextoGeneracion): void {
  const esquirla = num('base:esquirla');
  for (const I of islas) {
    const suelo = I.bioma!.suelo, cimaB = num(suelo.cima), relleno = num(suelo.relleno), piedra = num(suelo.fondo);
    const R = Math.ceil(I.r * 1.2);
    for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) {
      const d = Math.hypot(x - I.x, z - I.z) / (I.r * (0.8 + 0.4 * ruido(x * 0.16, z * 0.16, s)));
      if (d >= 1) continue;
      const e = 1 - d;
      const cima = I.y + Math.round((ruido(x * 0.11, z * 0.11, s + 9) * 7 - 2) * Math.min(1, e * 2) * (I.r > 10 ? 1 : 0.5));
      const fondo = I.y - 1 - Math.round(e ** 0.8 * I.r * 0.95 + ruido(x * 0.35, z * 0.35, s + 4) * 3 * e);
      for (let y = fondo; y <= cima; y++)
        mundo.poner(x, y, z, y === cima ? cimaB : y > cima - 3 ? relleno : hash2(x + y * 57, z - y * 31, s + 2) > 0.988 ? esquirla : piedra);
    }
  }
}
