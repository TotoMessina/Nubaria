import type { Cultura } from '../tipos';
import { aspecto } from './ropa';
import * as B from './bloques';
import { NOMBRES, ROLES } from './gente';
import { patio, PLANOS, plaza, SALONES } from './planos';

/** Piedra, techos de pizarra muy inclinados, muralla y un salón alrededor de un fuego que no se apaga. */
export const ESCARCHA: Cultura = {
  id: 'escarcha',
  paleta: { calle: ['base:pizarra', B.SILLAR], muralla: B.SILLAR, almena: B.SILLAR, poste: B.VIGA, techo: B.TECHO, teja: B.TEJA, farol: 'escarcha:farol', escalera: 'formas:escalera-piedra', estandarte: B.ESTANDARTE },
  salones: SALONES, sotano: 5, planos: PLANOS, plaza, patio, roles: ROLES, nombres: NOMBRES, aspecto,
  usa: ['escarcha:nieve', 'escarcha:farol', 'escarcha:hielo', 'formas:escalera-piedra', 'muebles:hogar', 'muebles:farol-colgante', 'muebles:farol-pared', 'muebles:ventana', 'vecindad:barril', 'vecindad:banco', 'vecindad:puerta'],
};
