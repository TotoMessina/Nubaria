import type { Registro } from '../../motor/registro';
import { cordon, cristal, lamina, mango, pieza, torno, unir, vuelta } from '../../render/piezas';

/** Pega de lejos y deja a las criaturas quietas un momento. */
export function lanza(r: Registro): void {
  r.bloque({
    id: 'escarcha:lanza', nombre: 'Lanza de escarcha', arriba: '#d6f0ff', lado: '#86bfe6', detalle: 'Llega lejos, pega doble y congela',
    herramienta: {
      gesto: 'estocada', alcance: 5.5, golpe: { dano: 2, congela: 1.6 },
      modelo: () => unir(
        ...mango(-0.4, 0.62, 0.028, '#d9c3a5', '#5f7f99'),
        pieza(torno([[0.026, 0.55], [0.045, 0.57], [0.04, 0.62], [0.055, 0.66], [0.03, 0.69]], 10), '#8fa6b5', [0, 0, 0]),
        pieza(cordon(0.034, 0.44, 0.55, 5, 0.01), '#e8e2d4', [0, 0, 0]),
        pieza(cristal(), '#c4e8fb', [0, 0.62, 0], [0.12, 0.5, 0.09]),
        ...vuelta(4, (c, s, _, i) => pieza(cristal(), '#94cdf0', [c * 0.03, 0.63, s * 0.03], [0.055, 0.2 + (i % 2) * 0.07, 0.055], [s * 0.5, 0, -c * 0.5])),
        // Dos plumas atadas.
        ...[-1, 1].map((k) => pieza(lamina(0.2, 0.05, 0.04), '#eef4f8', [k * 0.03, 0.46, 0.02], [1, 1, 1], [0, k * 0.5, k > 0 ? -1.2 : Math.PI + 1.2])),
      ),
    },
  });
  r.receta({ da: 'escarcha:lanza', cantidad: 1, pide: { 'escarcha:hielo': 5, 'base:tronco': 2 } });
}
