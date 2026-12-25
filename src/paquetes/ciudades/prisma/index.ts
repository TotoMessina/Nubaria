import type { Cultura } from '../tipos';
import { NOMBRES, ROLES } from './gente';
import { aspecto } from './ropa';
import { fundar } from './trazado';

/** Una ciudad blanca y escalonada, con una cascada al frente, cúpulas esmaltadas y un observatorio arriba de todo. */
export const PRISMA: Cultura = {
  id: 'prisma', roles: ROLES, nombres: NOMBRES, aspecto, fundar,
  usa: ['prisma:arenisca', 'prisma:cristal', 'liquidos:agua', 'liquidos:agua-cae', 'base:tronco', 'base:fronda', 'muebles:hogar', 'muebles:ventana', 'muebles:maceta', 'muebles:alfombra', 'muebles:estante', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
