import type { Cultura } from '../tipos';
import { NOMBRES, ROLES } from './gente';
import { aspecto } from './ropa';
import { fundar } from './trazado';

/** Casas adentro de hongos de colores y, abajo, una sala con galerías donde se escucha algo que late. */
export const HONGOS: Cultura = {
  id: 'hongos', roles: ROLES, nombres: NOMBRES, aspecto, fundar,
  usa: ['hongos:tallo', 'hongos:laminilla', 'hongos:espora', 'formas:escalera-madera', 'muebles:hogar', 'muebles:ventana', 'muebles:maceta', 'muebles:alfombra', 'muebles:estante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
