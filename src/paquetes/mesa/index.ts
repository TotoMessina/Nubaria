import type { Paquete } from '../../motor/tipos';
import { FORMAS, LETRAS } from './formas';
import * as M from './modelos';

const MESA = 'mesa:trabajo';

/** La mesa de trabajo, con la tabla de 3 × 3, y cómo se acomoda cada receta. */
export default {
  id: 'mesa',
  requiere: ['base'],
  instalar(r) {
    r.bloque({
      id: MESA, nombre: 'Mesa de trabajo', arriba: '#c99c66', lado: '#9a6f45', pisada: 'madera', dureza: 0.6, choca: true, modelo: M.mesa, giro: () => 0, miniatura: M.mesaChica,
      detalle: 'Ponela y usala con clic derecho: su tabla de 3 por 3 sirve para todas las recetas',
      alUsar(j) {
        // Agachado se puede poner algo al lado en vez de usarla.
        if (j.jugador.agachado) return false;
        j.inventario.ancho = 3;
        j.ir('taller');
        return true;
      },
    });
    r.receta({ da: MESA, cantidad: 1, pide: { 'base:tabla': 4 } });
    for (const [da, forma] of FORMAS) r.patron({ da, filas: forma.split('/'), letras: LETRAS });
  },
} satisfies Paquete;
