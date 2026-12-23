import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import { cristal, mango, pieza, torno, tubo, unir } from '../../render/piezas';

const CONTAGIO = 8;

/** Un diapasón: la vibración rompe también los bloques iguales que estén pegados. */
export function resonador(r: Registro): void {
  r.bloque({
    id: 'prisma:resonador', nombre: 'Resonador', arriba: '#c9a0c6', lado: '#b98bb8', detalle: 'Rompe hasta 9 bloques iguales de una vez',
    herramienta: {
      pica: { blanda: 1.5, dura: 1.5, madera: 1.5, cristal: 2 },
      alRomper(j, pos, bloque) {
        const mas = j.mundo.vecinosIguales(pos, bloque.num, CONTAGIO);
        for (const p of mas) j.romper({ pos: p, num: bloque.num }, true);
        if (mas.length) [523, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.06, demora: i * 0.05 }));
      },
      modelo: () => unir(
        ...mango(-0.22, 0.2, 0.034, '#8f5a63', '#d9b3a0'),
        pieza(torno([[0.032, 0.16], [0.058, 0.18], [0.046, 0.21], [0.05, 0.24], [0.03, 0.27]], 12), '#c9a25e', [0, 0, 0]),
        // Horquilla de metal y, en las puntas, los cristales que vibran.
        pieza(tubo([[-0.105, 0.52, 0], [-0.1, 0.38, 0], [-0.06, 0.29, 0], [0, 0.265, 0], [0.06, 0.29, 0], [0.1, 0.38, 0], [0.105, 0.52, 0]], 0.021, 1, 20, 8), '#c9a25e', [0, 0, 0]),
        ...[-1, 1].flatMap((k) => [
          pieza(torno([[0.02, 0], [0.036, 0.01], [0.036, 0.03], [0.02, 0.04]], 10), '#a07c42', [k * 0.105, 0.5, 0]),
          pieza(cristal(), '#ef9adf', [k * 0.105, 0.53, 0], [0.075, 0.26, 0.075]),
          pieza(cristal(), '#ef9adf', [k * 0.115, 0.53, 0.01], [0.04, 0.13, 0.04], [0.35, 0, -k * 0.4]),
        ]),
        pieza(cristal(), '#ffd3f2', [0, 0.34, 0], [0.065, 0.13, 0.065]),
        pieza(cristal(), '#ffd3f2', [0, 0.35, 0], [0.065, 0.07, 0.065], [Math.PI, 0, 0]),
      ),
    },
  });
  r.receta({ da: 'prisma:resonador', cantidad: 1, pide: { 'prisma:cristal': 6, 'prisma:nucleo': 1 } });
}
