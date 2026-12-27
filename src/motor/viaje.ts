import { despejado } from './arranque';
import { hashTexto } from './azar';
import type { Archipielago, Lugar, Partida } from './guardado';
import type { Mundo } from './mundo';
import type { Registro } from './registro';
import type { Isla, Vec3 } from './tipos';

/** Archipiélagos de distancia hasta casa. */
export const distancia = ([x, z]: Lugar): number => (capaDe([x, z]) ? Math.max(1, distancia(enCapa([x, z], 0))) : Math.max(Math.abs(x), Math.abs(z)));
/** Las dimensiones van en la misma grilla, muy al sur: cada archipiélago tiene las suyas debajo, y se guardan como un lugar más. */
const CAPA = 1_000_000;
export const capaDe = ([, z]: Lugar): number => Math.round(z / CAPA) || 0;
export const enCapa = ([x, z]: Lugar, capa: number): Lugar => [x, z - Math.round(z / CAPA) * CAPA + capa * CAPA];
/** Cada lugar tiene su semilla, así que volver da siempre las mismas islas. */
export const semillaDe = (origen: number, l: Lugar): number => (distancia(l) ? (origen ^ hashTexto(`archipielago/${l.join()}`)) >>> 0 : origen);

/** La partida como queda al llegar a otro lado: la mochila y la vida viajan, y cada sistema decide lo suyo. Lo de los que duermen (`duerme`) pasa sin tocarse. */
export function alLlegar(r: Registro, p: Partida, a: Lugar, alla: Archipielago | undefined, pos: Vec3, duerme: (id: string) => boolean = () => false): Partida {
  const sistemas: Record<string, unknown> = {};
  for (const { id, viaja } of r.sistemas) {
    const mio = p.sistemas[id], suyo = alla?.sistemas[id];
    const queda = viaja === true || (viaja && duerme(id)) ? mio : viaja && mio !== undefined ? viaja(mio, suyo, pos) : suyo;
    if (queda !== undefined) sistemas[id] = queda;
  }
  return {
    ...p, archipielago: a, sistemas, paleta: alla?.paleta ?? p.paleta, cambios: alla?.cambios ?? [], caidos: alla?.caidos ?? [],
    jugador: { ...p.jugador, pos, nacer: alla?.nacer ?? pos },
  };
}

/** Tierra firme y despejada lo más cerca posible: ahí se reaparece la primera vez que se llega a un lugar. */
export function desembarco(m: Mundo, r: Registro, islas: readonly Isla[], [px, , pz]: Vec3): Vec3 {
  const cerca = [...islas].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - a.r - Math.hypot(b.x - px, b.z - pz) + b.r);
  for (const I of cerca) {
    const R = Math.floor(I.r * 0.8);
    let mejor: Vec3 | null = null, menos = Infinity;
    for (let z = I.z - R; z <= I.z + R; z += 2) for (let x = I.x - R; x <= I.x + R; x += 2) {
      const d = Math.hypot(x - px, z - pz);
      if (d < menos && Math.hypot(x - I.x, z - I.z) < R && m.cima(x, z) > 0 && despejado(m, r, x, z)) { menos = d; mejor = [x + 0.5, m.cima(x, z) + 1, z + 0.5]; }
    }
    if (mejor) return mejor;
  }
  const I = cerca[0]!;
  return [I.x + 0.5, m.cima(I.x, I.z) + 1, I.z + 0.5];
}
