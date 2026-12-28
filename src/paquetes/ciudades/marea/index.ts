import { enTierra } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { aspecto, NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';

const CIUDAD: Amurallada = { id: 'marea', bioma: 'palmares', arboles: { tronco: 'palmares:tronco', hojas: 'palmares:hojas' }, cerca: true, paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Un puerto sin puerto: barracas con cascos de techo alrededor de un galeón que se quedó en la arena. */
export const MAREA: Cultura = {
  id: 'marea', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enTierra('palmares', 'marea'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.TABLA, B.ESTANDARTE, B.ANCLA, B.RED, 'palmares:tronco', 'palmares:hojas', 'palmares:arena', 'palmares:coral', 'palmares:coral-dorado', 'ciudades:tablon', 'ciudades:viga-hierro', 'ciudades:telar', 'ciudades:talla', 'ciudades:trono', 'formas:escalera-madera', 'formas:losa-madera', 'formas:techo-madera', 'muebles:mesa', 'muebles:globo', 'muebles:ventana', 'muebles:alfombra', 'muebles:farol-colgante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
