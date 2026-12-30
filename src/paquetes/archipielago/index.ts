import type { Paquete } from '../../motor/tipos';
import { asignarBiomas, BIOMA_INICIAL, decorar, descubrimientos } from './biomas';
import { arboles, brotes } from './decoracion';
import { islaCentral, islasDelAnillo, islasLejanas, islotes, terreno } from './terreno';
import { sacarDiamantes } from './vetas';

/**
 * Forma del mundo. Las etapas van por orden:
 * Después se repiten, las que llevan `borde`, para las islas que rodean al archipiélago, y las que llevan `anillo`, para las de más afuera.
 *   0–24 decidir dónde hay islas · 25 repartir biomas · 30 terreno · 40+ poner cosas encima
 */
export default {
  id: 'archipielago',
  requiere: ['base'],
  instalar(r) {
    r.etapa({ id: 'isla-central', orden: 0, viva: true, generar: islaCentral });
    r.etapa({ id: 'islotes', cosido: 'no', orden: 20, generar: islotes });
    r.etapa({ id: 'islas-lejanas', cosido: 'no', orden: 22, borde: 'solo', lejos: 'no', generar: islasLejanas });
    r.etapa({ id: 'islas-del-anillo', cosido: 'no', orden: 23, anillo: 'solo', generar: islasDelAnillo });
    r.etapa({ id: 'biomas', cosido: 'no', orden: 25, anillo: 'tambien', borde: 'tambien', generar: asignarBiomas });
    r.etapa({ id: 'terreno', orden: 30, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: terreno });
    r.etapa({ id: 'decoracion', orden: 40, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: decorar });
    r.etapa({ id: 'brotes', orden: 50, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: brotes });
    r.etapa({ id: 'sin-diamantes', orden: 170, anillo: 'solo', confin: 'tambien', generar: (ctx) => sacarDiamantes(ctx, [...r.tierras.map((b) => b.suelo.fondo)], r.existe('horizonte:oro') ? 'horizonte:oro' : null) });
    r.bioma({
      id: BIOMA_INICIAL, nombre: 'Bosque Paraguas', aire: '#ffedb8', grados: 19,
      suelo: { cima: 'base:musgo', relleno: 'base:arcilla', fondo: 'base:pizarra' }, decorar: arboles,
    });
    descubrimientos(r);
  },
} satisfies Paquete;
