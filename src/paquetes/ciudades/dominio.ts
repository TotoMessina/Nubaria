import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Cosido } from '../cosido/tejido';
import { GENTES } from '../vecindad/gentes';
import type { Poblado } from '../vecindad/trazado';

/** El lugar que el Mundo Cosido le guarda a la ciudad de un dominio. En los archipiélagos no hay ninguno. */
export const enSuDominio = (dominio: string, gente: string) => (ctx: ContextoGeneracion): Poblado[] => {
  const s = (ctx.datos.cosido as Cosido | undefined)?.solares.find((q) => q.dominio === dominio);
  if (!s) return [];
  const centro: Vec3 = [s.x, s.y + 1, s.z];
  return [{ nombre: GENTES[gente]!.nombres[0]!, bioma: gente, centro, camas: [], puesto: centro, muelle: centro, antes: [], obra: [] }];
};
