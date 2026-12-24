import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import { pico } from '../herramientas/modelos';

const CONTAGIO = 8;

/** El mejor pico: la vibración rompe también los bloques iguales que estén pegados. */
export function resonador(r: Registro): void {
  r.bloque({
    id: 'prisma:resonador', nombre: 'Pico de cuarzo', arriba: '#c9a0c6', lado: '#b98bb8', detalle: 'Rompe hasta 9 bloques iguales de una vez',
    herramienta: {
      nivel: 3,
      pica: { blanda: 1.5, dura: 1.5, madera: 1.5, cristal: 2 },
      alRomper(j, pos, bloque) {
        const mas = j.mundo.vecinosIguales(pos, bloque.num, CONTAGIO);
        for (const p of mas) j.romper({ pos: p, num: bloque.num }, true);
        if (mas.length) [523, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.06, demora: i * 0.05 }));
      },
      modelo: () => pico('#ef9adf', '#8f5a63', '#ffd3f2'),
    },
  });
  r.receta({ da: 'prisma:resonador', cantidad: 1, pide: { 'prisma:cristal': 6, 'prisma:nucleo': 1 } });
}
