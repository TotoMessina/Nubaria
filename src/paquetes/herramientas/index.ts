import type { Paquete } from '../../motor/tipos';
import { espada, hacha, pala, pico } from './modelos';

/** Las que se hacen con lo que hay en la isla de inicio, y la espada de diamante. */
export default {
  id: 'herramientas',
  requiere: ['base'],
  instalar(r) {
    // De madera se hace sin piedra: es el primero, y siempre se puede volver a hacer.
    r.bloque({
      id: 'herramientas:pico-madera', nombre: 'Pico de madera', arriba: '#a98256', lado: '#8b7762', detalle: 'El primero de todos. Saca piedra y carbón',
      herramienta: { nivel: 1, usos: 60, pica: { dura: 1.6, cristal: 1.2 }, modelo: () => pico('#b08a5c') },
    });
    r.receta({ da: 'herramientas:pico-madera', cantidad: 1, pide: { 'base:tronco': 2, 'base:tabla': 3 } });
    r.bloque({
      id: 'herramientas:pala', nombre: 'Pala de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Cava muy rápido tierra, arena y nieve',
      herramienta: { usos: 130, pica: { blanda: 3.4 }, modelo: () => pala('#8d8c99') },
    });
    r.receta({ da: 'herramientas:pala', cantidad: 1, pide: { 'base:tronco': 2, 'base:pizarra': 1 } });
    r.bloque({
      id: 'herramientas:cincel', nombre: 'Pico de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Saca también cobre, hierro y cuarzo. Con ese hierro se hace el pico que sigue',
      herramienta: {
        nivel: 2, pica: { dura: 2.2, cristal: 1.7 },
        modelo: () => pico('#8d8c99'),
      },
    });
    r.bloque({
      id: 'herramientas:garra', nombre: 'Hacha de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Corta rápido madera, hojas y tierra',
      herramienta: {
        pica: { blanda: 2.1, madera: 2.4 },
        modelo: () => hacha('#8d8c99'),
      },
    });
    r.bloque({
      id: 'herramientas:espada', nombre: 'Espada de piedra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Pega el doble que la mano',
      herramienta: { golpe: { dano: 2 }, modelo: () => espada('#8d8c99', '#6b5138', '#77767f') },
    });
    r.bloque({
      id: 'herramientas:espada-diamante', nombre: 'Espada de diamante', arriba: '#8fd6cb', lado: '#a98f70', detalle: 'La que más fuerte pega',
      herramienta: { golpe: { dano: 4, empuje: 1.2 }, modelo: () => espada('#7fd8cc', '#4a6f73', '#c4f2ea') },
    });
    r.receta({ da: 'herramientas:espada', cantidad: 1, pide: { 'base:tronco': 1, 'base:pizarra': 2 } });
    r.receta({ da: 'herramientas:espada-diamante', cantidad: 1, pide: { 'base:tronco': 1, 'base:esquirla': 2 } });
    r.receta({ da: 'herramientas:cincel', cantidad: 1, pide: { 'base:tronco': 2, 'base:pizarra': 3 } });
    r.receta({ da: 'herramientas:garra', cantidad: 1, pide: { 'base:tronco': 3, 'base:pizarra': 2 } });
  },
} satisfies Paquete;
