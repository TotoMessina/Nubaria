import type { Lugar } from '../../motor/guardado';
import { distancia } from '../../motor/viaje';

const NOMBRES = ['de la Garza', 'del Cormorán', 'del Alba', 'de los Vientos', 'del Zorro', 'de la Luna Nueva', 'del Jacarandá', 'del Trueno', 'de las Tejedoras', 'del Farolero', 'de la Sal', 'del Halcón', 'de los Ceibos', 'del Silencio',
  'de la Marea Alta', 'del Hornero', 'de las Campanas', 'del Lobo', 'de la Escarcha', 'del Colibrí', 'de los Navegantes', 'del Ocaso', 'de la Tormenta', 'del Quebracho'];
const CLASES = ['Islas', 'Tierras', 'Costas'];
/** Sale de la semilla: el mismo lugar se llama siempre igual. */
export const nombreDe = (semilla: number, l: Lugar): string => (distancia(l) ? `${CLASES[Math.floor(semilla / NOMBRES.length) % CLASES.length]} ${NOMBRES[semilla % NOMBRES.length]}` : 'tu archipiélago');

/** Hacia dónde queda, visto desde casa. En la grilla, z crece al sur. */
export function rumboDe([x, z]: Lugar): string {
  const ns = z < 0 ? 'norte' : z > 0 ? 'sur' : '', eo = x > 0 ? 'este' : x < 0 ? 'oeste' : '';
  return ns && eo ? (ns === 'norte' ? 'nor' : 'sur') + eo : ns || eo;
}
