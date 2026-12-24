import type { Cultura } from '../tipos';
import { NOMBRES, ROLES } from './gente';
import { aspecto } from './ropa';
import { fundar } from './trazado';

/** Casas redondas en las copas, unidas por puentes de soga, alrededor de un árbol gigante y hueco que se está secando. */
export const BOSQUE: Cultura = {
  id: 'bosque', roles: ROLES, nombres: NOMBRES, aspecto, fundar,
  usa: ['formas:escalera-madera', 'formas:losa-madera', 'formas:techo-madera', 'muebles:hogar', 'muebles:farol-mesa', 'muebles:farol-pared', 'muebles:ventana', 'muebles:maceta', 'muebles:alfombra', 'vecindad:barril', 'vecindad:banco', 'vecindad:brasero', 'vecindad:puerta'],
};
