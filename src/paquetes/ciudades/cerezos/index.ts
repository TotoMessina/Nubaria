import type { Cultura } from '../tipos';
import { NOMBRES, ROLES } from './gente';
import { aspecto } from './ropa';
import { fundar, sitios } from './trazado';

/** Una ciudad de papel y laca roja: un jardín con canales, y al fondo la casa donde se guardan los nombres de los perdidos. */
export const CEREZOS: Cultura = {
  id: 'cerezos', roles: ROLES, nombres: NOMBRES, aspecto, fundar, sitios,
  usa: ['cerezos:tronco', 'cerezos:flores', 'cerezos:tabla', 'cerezos:pasto', 'liquidos:agua', 'muebles:hogar', 'muebles:mesa', 'muebles:silla', 'muebles:maceta', 'muebles:alfombra', 'muebles:estante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
