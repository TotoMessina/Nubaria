import { hash2, ruido } from '../../motor/azar';
import { CENTRO, NUCLEO } from '../../motor/mundo';
import type { ContextoGeneracion } from '../../motor/tipos';

const ISLOTES = 15, MARGEN = 12;
/** En el borde: islas grandes, donde entra un pueblo entero, y otras chicas entre medio. */
const GRANDES = 9, CHICAS = 30;
/** Lo mismo en el anillo, además de las tierras grandes que pone `horizonte`. */
const GRANDES_ANILLO = 11, CHICAS_ANILLO = 40;
/** Aire que se deja hasta el fin del mundo y hasta el centro. */
const AIRE = 4;

export function islaCentral({ islas }: ContextoGeneracion): void {
  islas.push({ x: CENTRO, y: 30, z: CENTRO, r: 18, tipo: 'central' });
}

/** Islas chicas en los huecos que dejaron las etapas anteriores. */
export function islotes({ islas, azar }: ContextoGeneracion): void {
  const entero = (min: number, rango: number) => min + Math.floor(azar() * rango);
  for (let t = 0, n = 0; t < 900 && n < ISLOTES; t++) {
    const i = { x: entero(MARGEN, NUCLEO - 2 * MARGEN), y: entero(23, 17), z: entero(MARGEN, NUCLEO - 2 * MARGEN), r: 5 + azar() * 5, tipo: 'islote' };
    if (islas.every((o) => Math.hypot(o.x - i.x, o.z - i.z) > (o.r + i.r) * 1.12 + 2)) { islas.push(i); n++; }
  }
}

export const islasLejanas = (ctx: ContextoGeneracion): void => rodear(ctx, GRANDES, CHICAS);
export const islasDelAnillo = (ctx: ContextoGeneracion): void => rodear(ctx, GRANDES_ANILLO, CHICAS_ANILLO);

/** Siempre afuera de lo que ya estaba: ahí puede haber cosas construidas en partidas de antes. `separa` son los metros de más que se dejan hasta eso. */
export function rodear({ islas, azar, zona: { desde, hasta, hueco } }: ContextoGeneracion, grandes: number, chicas: number, separa = 0): void {
  const poner = (cuantas: number, chica: number, varia: number, tipo: string) => {
    for (let t = 0, n = 0; t < 4000 && n < cuantas; t++) {
      const r = chica + azar() * varia, aire = Math.ceil(r * 1.2) + AIRE, en = () => Math.round(desde + aire + azar() * (hasta - desde - 2 * aire));
      const i = { x: en(), y: 25 + Math.floor(azar() * 15), z: en(), r, tipo };
      if (hueco && Math.max(hueco.desde - i.x, i.x - hueco.hasta, hueco.desde - i.z, i.z - hueco.hasta) < aire + separa) continue;
      if (islas.every((o) => Math.hypot(o.x - i.x, o.z - i.z) > (o.r + i.r) * 1.12 + 3)) { islas.push(i); n++; }
    }
  };
  poner(grandes, 16, 7, 'grande');
  poner(chicas, 6, 6, 'islote');
}

export function terreno({ islas, mundo, num, semilla: s }: ContextoGeneracion): void {
  const esquirla = num('base:esquirla');
  for (const I of islas) {
    if (I.hecha || I.tipo === 'vasta' || I.tipo === 'comarca') continue; // las hace `horizonte`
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
