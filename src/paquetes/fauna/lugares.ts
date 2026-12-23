import { crearAzar } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Isla, Vec3 } from '../../motor/tipos';

/** Dónde vive cada grupo. */
export interface Hogar { id: string; tipo: 'gallinas' | 'conejos'; pos: Vec3; bioma: string }
/** Cada cuántas islas verdes, además de la central, hay un gallinero. */
const CADA = 2;

/** Un pedazo de suelo a cielo abierto, sin nada encima. */
export function claro(m: Mundo, r: Registro, I: Isla, azar: () => number, hasta = 0.75, libre = 0): Vec3 | null {
  const cima = r.num(I.bioma!.suelo.cima);
  for (let k = 0; k < 40; k++) {
    const a = azar() * Math.PI * 2, d = I.r * (0.3 + azar() * (hasta - 0.3)), x = Math.floor(I.x + Math.cos(a) * d), z = Math.floor(I.z + Math.sin(a) * d), y = m.cima(x, z);
    let sirve = y > 0;
    for (let dx = -libre; dx <= libre && sirve; dx++) for (let dz = -libre; dz <= libre; dz++) if (m.cima(x + dx, z + dz) !== y || m.get(x + dx, y, z + dz) !== cima || m.get(x + dx, y + 1, z + dz)) { sirve = false; break; }
    if (sirve) return [x + 0.5, y + 1, z + 0.5];
  }
  return null;
}

export function hogares(m: Mundo, r: Registro, islas: readonly Isla[], semilla: number): Hogar[] {
  const lista: Hogar[] = [];
  let verdes = 0;
  islas.forEach((I, i) => {
    const bioma = I.bioma?.id;
    if (bioma !== 'bosque' && bioma !== 'escarcha') return;
    const azar = crearAzar((semilla ^ Math.imul(i + 1, 0x9e3779b1)) | 0), central = I.tipo === 'central';
    const sumar = (tipo: Hogar['tipo'], libre: number) => {
      const pos = claro(m, r, I, azar, 0.7, libre) ?? claro(m, r, I, azar, 0.8);
      if (pos) lista.push({ id: `${tipo}-${i}`, tipo, pos, bioma });
    };
    if (bioma === 'bosque' && (central || verdes++ % CADA === 0)) sumar('gallinas', 1);
    sumar('conejos', 0);
  });
  return lista;
}

/** Baja o sube el punto hasta el piso, por si cavaron o construyeron ahí. null si abajo ya no hay nada. */
export function apoyar(m: Mundo, [x, y, z]: Vec3): Vec3 | null {
  const cx = Math.floor(x), cz = Math.floor(z);
  let cy = Math.floor(y);
  while (m.solido(cx, cy, cz) && cy < 63) cy++;
  while (cy > 0 && !m.solido(cx, cy - 1, cz)) cy--;
  return cy > 0 ? [x, cy, z] : null;
}
