import * as THREE from 'three';
import type { Paquete } from '../../motor/tipos';
import { cordon, mango, pieza, tallada, torno, tubo, unir, type Tres } from '../../render/piezas';

/** Hoja de piedra tallada: ancha arriba y afinada hasta el filo. */
function hojaDePiedra(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, 5, 6, 2), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + 0.5, borde = Math.abs(x) * 2;
    p.setXYZ(i, x * (0.62 + 0.38 * y) , y - 0.5 - borde ** 2 * 0.08 * y, p.getZ(i) * (1 - Math.max(0, y - 0.45) * 1.7) * (1 - borde ** 3 * 0.7));
  }
  return tallada(g, 0.035);
}

/** Las dos que se hacen con lo que hay en la isla de inicio. */
export default {
  id: 'herramientas',
  requiere: ['base'],
  instalar(r) {
    r.bloque({
      id: 'herramientas:cincel', nombre: 'Cincel de pizarra', arriba: '#6e7073', lado: '#a98f70', detalle: 'Rápido con piedra y cristal',
      herramienta: {
        pica: { dura: 3, cristal: 2.2 },
        modelo: () => unir(
          ...mango(-0.24, 0.24, 0.036, '#a98f70', '#6b4a38'),
          pieza(torno([[0.036, 0.17], [0.056, 0.18], [0.05, 0.215], [0.06, 0.25], [0.052, 0.29], [0.03, 0.3]], 12), '#b9793f', [0, 0, 0]),
          pieza(hojaDePiedra(), '#8d8c99', [0, 0.44, 0], [0.19, 0.36, 0.085]),
          pieza(cordon(0.062, 0.2, 0.24, 3, 0.01), '#d8b98a', [0, 0, 0]),
        ),
      },
    });
    r.bloque({
      id: 'herramientas:garra', nombre: 'Garra de raíz', arriba: '#a98f70', lado: '#c9785f', detalle: 'Rápida con tierra, plantas y madera',
      herramienta: {
        pica: { blanda: 2.6, madera: 3 },
        modelo: () => unir(
          ...mango(-0.24, 0.32, 0.036, '#b98f6d', '#7a4a3a'),
          pieza(tallada(new THREE.IcosahedronGeometry(0.075, 2), 0.008), '#9c6a4f', [0, 0.35, 0], [1.1, 1, 0.9]),
          // Raíces que abrazan el mango.
          ...[0, 1, 2].map((k) => pieza(tubo([0, 1, 2, 3, 4].map((i): Tres => [Math.cos(k * 2.1 + i * 0.7) * (0.062 - i * 0.004), 0.36 - i * 0.055, Math.sin(k * 2.1 + i * 0.7) * (0.062 - i * 0.004)]), 0.015, 0.25), '#8a5b45', [0, 0, 0])),
          ...[-1, 0, 1].flatMap((k) => [
            pieza(tubo([[k * 0.03, 0.36, 0], [k * 0.1, 0.45, 0.025], [k * 0.13, 0.55, 0], [k * 0.12, 0.62, -0.07]], 0.027, 0.6), '#a87a5c', [0, 0, 0]),
            pieza(tubo([[k * 0.125, 0.59, -0.03], [k * 0.12, 0.65, -0.08], [k * 0.1, 0.66, -0.16]], 0.021, 0.05), '#efe3cc', [0, 0, 0]),
          ]),
        ),
      },
    });
    r.receta({ da: 'herramientas:cincel', cantidad: 1, pide: { 'base:tronco': 2, 'base:pizarra': 3 } });
    r.receta({ da: 'herramientas:garra', cantidad: 1, pide: { 'base:tronco': 4, 'base:arcilla': 2 } });
  },
} satisfies Paquete;
