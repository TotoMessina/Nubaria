import * as THREE from 'three';
import type { Registro } from '../../motor/registro';
import { bola, cordon, pieza, torno, unir, vuelta } from '../../render/piezas';

/** No pega más fuerte, pero manda lejos a todo lo que esté junto. */
export function maza(r: Registro): void {
  r.bloque({
    id: 'hongos:maza', nombre: 'Maza de sombrero', arriba: '#a5673a', lado: '#a9ba80', detalle: 'Golpea a todos los que estén juntos y los lanza lejos',
    herramienta: {
      barrido: 4, golpe: { empuje: 2.4 },
      modelo: () => unir(
        pieza(torno([[0, -0.24], [0.06, -0.23], [0.068, -0.18], [0.05, -0.1], [0.045, 0.1], [0.052, 0.28], [0.075, 0.42]], 12), '#efe0c8', [0, 0, 0]),
        pieza(cordon(0.052, -0.13, 0.09, 9, 0.011), '#8a6a4a', [0, 0, 0]),
        // Anillo del tallo, con el borde caído.
        pieza(torno([[0.05, 0.27], [0.085, 0.25], [0.11, 0.2], [0.1, 0.2], [0.07, 0.24]], 14), '#e6d3b4', [0, 0, 0]),
        // Laminillas por debajo del sombrero.
        ...vuelta(18, (c, s, a) => pieza(new THREE.BoxGeometry(0.14, 0.05, 0.006), '#d9e8b0', [c * 0.13, 0.415, s * 0.13], [1, 1, 1], [0, -a, 0.12])),
        pieza(torno([[0.05, 0.44], [0.19, 0.43], [0.235, 0.4], [0.25, 0.43], [0.235, 0.5], [0.18, 0.58], [0.1, 0.625], [0, 0.64]], 20), '#a5673a', [0, 0, 0]),
        ...vuelta(6, (c, s, _, i) => pieza(bola(0.03 + (i % 3) * 0.007, 7), '#f3e6d2', [c * (0.16 + (i % 2) * 0.05), 0.58 - (i % 2) * 0.07, s * (0.16 + (i % 2) * 0.05)], [1, 0.5, 1], [s * 0.6, 0, -c * 0.6])),
        pieza(bola(0.04, 7), '#f3e6d2', [0.02, 0.635, 0], [1, 0.4, 1]),
      ),
    },
  });
  r.receta({ da: 'hongos:maza', cantidad: 1, pide: { 'hongos:sombrero': 4, 'hongos:tallo': 3 } });
}
