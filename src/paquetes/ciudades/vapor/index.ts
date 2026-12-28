import { enSuDominio } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';
import { aspecto } from './ropa';

const CIUDAD: Amurallada = { id: 'vapor', bioma: 'canon', cerca: true, paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Un pueblo de tablas y cobre en el medio del cañón, crecido alrededor de una locomotora que no llegó a ningún lado. */
export const VAPOR: Cultura = {
  id: 'vapor', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enSuDominio('canon', 'vapor'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.TABLON, B.CARTEL, B.CALDERA, 'canon:arena', 'canon:clara', 'canon:oscura', 'canon:terracota', 'canon:cactus', 'ciudades:viga', 'ciudades:viga-hierro', 'ciudades:chapa-cobre', 'ciudades:chapa-cobre-losa', 'ciudades:engranaje', 'ciudades:rueda-mayor', 'ciudades:yunque', 'formas:escalera-madera', 'formas:techo-madera', 'formas:losa-madera', 'muebles:hogar', 'muebles:ventana', 'muebles:alfombra', 'muebles:reloj', 'muebles:piano', 'muebles:farol-colgante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
