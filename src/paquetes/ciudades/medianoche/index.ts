import { enTierra } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { aspecto, NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';

const CIUDAD: Amurallada = { id: 'medianoche', bioma: 'noche', arboles: { tronco: 'noche:tronco', hojas: 'noche:tronco' }, paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Caserones de tejas negras y vitrales que alumbran, alrededor de una mansión donde nadie duerme. */
export const MEDIANOCHE: Cultura = {
  id: 'medianoche', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enTierra('noche', 'medianoche'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.MADERA, B.VITRAL, B.ESTANDARTE, B.LAPIDA, 'noche:tronco', 'noche:pasto', 'ciudades:ladrillo-negro', 'ciudades:basalto-pulido', 'ciudades:escalera-basalto', 'ciudades:techo-norte', 'ciudades:techo-norte-losa', 'ciudades:teja-norte', 'ciudades:trono', 'ciudades:talla', 'estructuras:reja', 'muebles:hogar', 'muebles:reloj', 'muebles:busto', 'muebles:piano', 'muebles:arana', 'muebles:farol-mesa', 'muebles:farol-colgante', 'muebles:ventana', 'muebles:alfombra', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
