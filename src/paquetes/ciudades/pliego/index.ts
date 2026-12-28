import { enTierra } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { aspecto, NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';

const CIUDAD: Amurallada = { id: 'pliego', bioma: 'tinta', arboles: { tronco: 'tinta:negra', hojas: 'tinta:negra' }, paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Una ciudad de papel con los filos en tinta, que alguien dejó sin pintar. */
export const PLIEGO: Cultura = {
  id: 'pliego', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enTierra('tinta', 'pliego'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.RAYADO, B.AGUADA, B.ESTANDARTE, B.TINTERO, 'tinta:papel', 'tinta:negra', 'ciudades:escalera-cal', 'ciudades:trono', 'muebles:mesa', 'muebles:silla', 'muebles:estante', 'muebles:ventana', 'muebles:farol-colgante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
