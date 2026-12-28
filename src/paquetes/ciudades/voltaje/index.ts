import { enSuDominio } from '../dominio';
import type { Amurallada, Cultura } from '../tipos';
import { fundar } from '../trazado';
import * as B from './bloques';
import { NOMBRES, ROLES } from './gente';
import { PALETA, patio, PLANOS, plaza, SALONES } from './planos';
import { aspecto } from './ropa';

const CIUDAD: Amurallada = { id: 'voltaje', bioma: 'voltaje', paleta: PALETA, salones: SALONES, sotano: 0, planos: PLANOS, plaza, patio };
/** Torres de chapa y vidrio con una franja de neón por piso, alrededor de un núcleo de luz. La gente es de metal. */
export const VOLTAJE: Cultura = {
  id: 'voltaje', roles: ROLES, nombres: NOMBRES, aspecto, sitios: enSuDominio('voltaje', 'voltaje'), fundar: (ctx, t, azar, porque) => fundar(ctx, t, CIUDAD, azar, porque),
  usa: [B.PLACA, B.CHAPA, B.NEON, B.ROSA, B.CRISTAL, B.CARTEL, B.NUCLEO, 'ciudades:viga-hierro', 'ciudades:rejilla', 'ciudades:pulidor', 'formas:escalera-piedra', 'muebles:mesa', 'muebles:silla', 'muebles:estante', 'muebles:maceta', 'muebles:globo', 'muebles:piano', 'muebles:tocadiscos', 'vecindad:barril', 'vecindad:banco'],
};
