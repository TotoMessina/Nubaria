import type { Paquete } from '../../motor/tipos';
import { asignarBiomas, BIOMA_INICIAL, decorar, descubrimientos } from './biomas';
import { arboles, brotes } from './decoracion';
import { islaCentral, islotes, terreno } from './terreno';

/**
 * Forma del mundo. Las etapas van por orden:
 *   0–24 decidir dónde hay islas · 25 repartir biomas · 30 terreno · 40+ poner cosas encima
 */
export default {
  id: 'archipielago',
  requiere: ['base'],
  instalar(r) {
    r.etapa({ id: 'isla-central', orden: 0, generar: islaCentral });
    r.etapa({ id: 'islotes', orden: 20, generar: islotes });
    r.etapa({ id: 'biomas', orden: 25, generar: asignarBiomas });
    r.etapa({ id: 'terreno', orden: 30, generar: terreno });
    r.etapa({ id: 'decoracion', orden: 40, generar: decorar });
    r.etapa({ id: 'brotes', orden: 50, generar: brotes });
    r.bioma({
      id: BIOMA_INICIAL, nombre: 'Bosque Paraguas', aire: '#ffedb8',
      suelo: { cima: 'base:musgo', relleno: 'base:arcilla', fondo: 'base:pizarra' }, decorar: arboles,
    });
    descubrimientos(r);
  },
} satisfies Paquete;
