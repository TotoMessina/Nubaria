import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Lugar } from '../../motor/tipos';
import type { PuenteMapa } from '../mapa';

const puente = (j: Juego): PuenteMapa | undefined => j.datos.mapa as PuenteMapa | undefined;
const esEstructura = (l: Lugar): boolean => l.id.startsWith('estructura:');
/** Lo que marcaría un mapa ahora: la estructura más cercana sin encontrar o, si no quedan, otro lugar escondido. */
export function porEncontrar(j: Juego): Lugar | null {
  const [x, , z] = j.jugador.pos, lejos = (l: Lugar) => Math.hypot(l.pos[0] - x, l.pos[2] - z), faltan = (puente(j)?.faltan() ?? []).filter((l) => l.cerca), mejores = faltan.filter(esEstructura);
  return (mejores.length ? mejores : faltan).sort((a, b) => lejos(a) - lejos(b))[0] ?? null;
}
/** Lee el mapa. Devuelve true si se gastó. */
export function leer(j: Juego): boolean {
  const l = porEncontrar(j);
  if (!l) { j.avisar('Ya conocés todo lo que hay escondido acá. Guardalo para otro archipiélago.', 4500); return false; }
  puente(j)!.revelar(l, true);
  j.avisar(`El mapa marca: ${l.nombre}. Seguí la brújula de arriba.`, 6000);
  [392, 494, 587, 784].forEach((tono, k) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.07, demora: k * 0.11 }));
  return true;
}
