import { enTierra } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { aspecto, NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';

const CIUDAD: Amurallada = { id: 'raiz', bioma: 'selva', arboles: { tronco: 'selva:tronco', hojas: 'selva:hojas' }, cerca: true, paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Chozas de caña al pie de una pirámide, en medio de bichos demasiado grandes. */
export const RAIZ: Cultura = {
  id: 'raiz', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enTierra('selva', 'raiz'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.CANAS, B.ESTANDARTE, B.CRANEO, B.NIDADA, 'selva:tronco', 'selva:hojas', 'selva:musgosa', 'selva:pasto', 'selva:helecho', 'confines:hueso', 'ciudades:liana', 'ciudades:madera-savia', 'ciudades:techo-hoja', 'ciudades:teja-hoja', 'ciudades:hierbas', 'ciudades:talla', 'ciudades:farol-flor', 'ciudades:trono', 'formas:escalera-madera', 'formas:escalera-piedra', 'muebles:mesa', 'muebles:ventana', 'muebles:alfombra', 'vecindad:barril', 'vecindad:banco', 'vecindad:brasero', 'vecindad:puerta'],
};
