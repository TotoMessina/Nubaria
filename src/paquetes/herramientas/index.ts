import type { Paquete } from '../../motor/tipos';
import { hacha, pico } from './modelos';

/** Las dos que se hacen con lo que hay en la isla de inicio. */
export default {
  id: 'herramientas',
  requiere: ['base'],
  instalar(r) {
    r.bloque({
      id: 'herramientas:cincel', nombre: 'Pico de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Pica rápido piedra, ladrillo y cristales',
      herramienta: {
        pica: { dura: 3, cristal: 2.2 },
        modelo: () => pico('#8d8c99'),
      },
    });
    r.bloque({
      id: 'herramientas:garra', nombre: 'Hacha de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Corta rápido madera, hojas y tierra',
      herramienta: {
        pica: { blanda: 2.6, madera: 3 },
        modelo: () => hacha('#8d8c99'),
      },
    });
    r.receta({ da: 'herramientas:cincel', cantidad: 1, pide: { 'base:tronco': 2, 'base:pizarra': 3 } });
    r.receta({ da: 'herramientas:garra', cantidad: 1, pide: { 'base:tronco': 3, 'base:pizarra': 2 } });
  },
} satisfies Paquete;
