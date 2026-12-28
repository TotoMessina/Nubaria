import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import type { Personaje } from './personajes';

const ALTO = 4;

/** Una sombrilla grande con una lámpara colgada. Devuelve dónde se para el personaje. */
export function construir(ctx: ContextoGeneracion, p: Personaje): Vec3 | null {
  const islas = ctx.islas.filter((i) => i.bioma?.id === p.bioma);
  // En la isla de inicio, justo adelante de donde se aparece; en las demás, en el medio de la más grande sin faro.
  const I = islas.find((i) => i.tipo === 'central') ?? islas.sort((a, b) => Number(a.tipo === 'faro') - Number(b.tipo === 'faro') || b.r - a.r)[0];
  if (!I) return null;
  // En el Mundo Cosido el medio del dominio puede ser una cumbre: va en la primera comarca con suelo del suyo.
  if (I.hecha) for (const c of islas) if (c.tipo === 'comarca' && ctx.mundo.get(c.x, ctx.mundo.cima(c.x, c.z), c.z) === ctx.num(c.bioma!.suelo.cima)) return levantar(ctx, p, c);
  return levantar(ctx, p, I);
}
function levantar(ctx: ContextoGeneracion, p: Personaje, I: Isla): Vec3 | null {
  const { mundo, num } = ctx, x = I.x, z = I.z - (I.tipo === 'central' ? 8 : I.tipo === 'faro' ? 6 : 0), y = piso(ctx, I, x, z);
  if (y === null) return null;
  const tabla = num('base:tabla'), tronco = num('base:tronco'), techo = num(p.techo);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = Math.hypot(dx, dz);
    if (d > 3.2) continue;
    for (let i = 1; i <= ALTO + 3; i++) mundo.poner(x + dx, y + i, z + dz, 0);
    if (d < 2.5) for (let i = 0; i > -3; i--) if (!i || !mundo.get(x + dx, y + i, z + dz)) mundo.poner(x + dx, y + i, z + dz, tabla);
    if (d < 2.9) mundo.poner(x + dx, y + ALTO + 1, z + dz, techo);
    if (d < 1.5) mundo.poner(x + dx, y + ALTO + 2, z + dz, techo);
  }
  for (let i = 1; i <= ALTO; i++) mundo.poner(x, y + i, z - 1, tronco);
  mundo.poner(x + 1, y + ALTO, z - 1, num('base:lampara'));
  return [x + 0.5, y + 1, z + 0.5];
}

/** Altura del suelo, aunque haya un árbol encima. */
function piso({ mundo, num }: ContextoGeneracion, I: Isla, x: number, z: number): number | null {
  const suelo = num(I.bioma!.suelo.cima);
  for (let y = mundo.cima(x, z); y > 0; y--) if (mundo.get(x, y, z) === suelo) return y;
  // Por ejemplo, una laguna helada: sirve cualquier cosa firme cerca de la altura de la isla.
  for (let y = I.y + 6; y > I.y - 6; y--) if (mundo.solido(x, y, z) && !mundo.solido(x, y + 1, z)) return y;
  return null;
}
