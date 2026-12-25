import type { Cultura } from '../tipos';
import { NOMBRES, ROLES } from './gente';
import { aspecto } from './ropa';
import { fundar, sitios } from './trazado';

/** Una ciudad de herreros al pie de un volcán hueco: adentro está la fragua, y alrededor, casas de techo curvo. */
export const VOLCAN: Cultura = {
  id: 'volcan', roles: ROLES, nombres: NOMBRES, aspecto, fundar, sitios,
  usa: ['volcan:basalto', 'volcan:obsidiana', 'volcan:magma', 'liquidos:lava', 'liquidos:lava-cae', 'muebles:hogar', 'muebles:ventana', 'muebles:maceta', 'muebles:alfombra', 'muebles:estante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta', 'ciudades:yunque'],
};
