import { enSuDominio } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';
import { aspecto } from './ropa';

const CIUDAD: Amurallada = { id: 'corona', bioma: 'bosque', paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Un castillo con sus torres, casas de vigas a la vista y techos de teja, todo adentro de una muralla clara. */
export const CORONA: Cultura = {
  id: 'corona', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enSuDominio('corona', 'corona'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.SILLAR, B.ENTRAMADO, B.ESTANDARTE, 'ciudades:viga', 'ciudades:trono', 'ciudades:yunque', 'cosido:hilo', 'formas:techo-ladrillo', 'formas:losa-ladrillo', 'formas:escalera-piedra', 'muebles:hogar', 'muebles:farol-colgante', 'muebles:farol-pared', 'muebles:farol-mesa', 'muebles:arana', 'muebles:globo', 'muebles:alfombra', 'muebles:maceta', 'muebles:ventana', 'vecindad:barril', 'vecindad:banco', 'vecindad:fuente', 'vecindad:puerta'],
};
