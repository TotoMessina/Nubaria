import { CENTRO } from '../../motor/mundo';
import type { Isla, Vec3 } from '../../motor/tipos';

/** Radio de la vuelta, altura en la bruma y cuánto sube y baja al nadar. */
const RADIO = 92, HONDURA = 16, MECE = 4;
/** Aire que deja al costado de una isla, desde dónde empieza a subir, y cuánto le pasa por encima. */
const AL_LADO = 12, ANTES = 38, POR_ENCIMA = 30;

/** Por dónde anda El Hondo después del final: rodea el archipiélago y pasa por encima de las islas que encuentra. */
export function ronda(islas: readonly Isla[], seg: number): { pos: Vec3; angulo: number } {
  const angulo = seg * 0.03, x = CENTRO + Math.cos(angulo) * RADIO, z = CENTRO + Math.sin(angulo) * RADIO;
  let y = HONDURA;
  for (const i of islas) {
    const k = Math.max(0, Math.min(1, 1 - (Math.hypot(i.x - x, i.z - z) - i.r * 1.2 - AL_LADO) / ANTES));
    y = Math.max(y, HONDURA + (i.y + POR_ENCIMA - HONDURA) * k * k * (3 - 2 * k));
  }
  return { pos: [x, y + Math.sin(seg * 0.2) * MECE, z], angulo };
}
