import { TorusGeometry, type BufferGeometry } from 'three';
import { en, esfera, lomo, miembro, piel, type Tono } from './animales';
import { unir, type Tres } from './piezas';

export const TEZ = '#bf8660';
const NUDILLO = '#ad7052', UNA = '#cc9a7d', MANGA = '#7a6a4c', PUNO = '#8a6a48', COSTURA = '#d9c79c';
/** Dónde se une cada mano con el brazo. */
export type Agarre = 'vacia' | 'puno' | 'palma';
export const MUNECA: Record<Agarre, Tres> = { vacia: [0.055, 0, 0.12], puno: [0.055, 0, 0.12], palma: [0, -0.024, 0.13] };

/** El dorso, igual en las dos manos cerradas. */
const dorso = () => piel(en(lomo([[-0.055, 0, 0.012, 0.055], [-0.03, 0, 0.021, 0.066], [0.035, 0, 0.026, 0.064], [0.085, 0, 0.026, 0.045], [0.135, 0, 0.026, 0.033]], 16, 20), [0.055, 0, 0]), TEZ, 0.05);

/** Puño apretado, sin nada adentro. Mira igual que `puno`. */
export const vacia = (): BufferGeometry => unir(
  dorso(),
  piel(en(esfera(1, 14), [0.03, 0, 0.03], [0.034, 0.058, 0.055]), TEZ, 0.05),
  ...[0, 1, 2, 3].flatMap((i) => {
    const y = 0.052 - i * 0.0345, r = i === 3 ? 0.0165 : 0.0185, l = [0.96, 1, 0.97, 0.86][i]!;
    return [
      piel(miembro([[0.056, y, -0.02, r], [0.05, y, -0.066 * l, r * 1.05], [0.012, y, -0.074 * l, r], [-0.012, y, -0.05 * l, r], [-0.008, y, -0.012, r * 0.95], [0.012, y, 0.004, r * 0.8]], 11, 22), (_x, q) => (Math.abs(q - y) > r * 0.8 ? NUDILLO : TEZ), 0.04),
      piel(en(esfera(r * 0.95, 9), [0.057, y, -0.056 * l], [1, 0.9, 0.95]), NUDILLO, 0.05),
    ];
  }),
  // El pulgar cruza por encima de los dedos.
  piel(en(esfera(1, 14), [0.036, 0.034, 0.056], [0.03, 0.034, 0.044]), TEZ, 0.05),
  piel(miembro([[0.04, 0.045, 0.066, 0.023], [0.012, 0.056, 0.046, 0.0215], [-0.016, 0.048, 0.018, 0.0195], [-0.033, 0.026, -0.014, 0.0175], [-0.034, 0.002, -0.034, 0.012]], 11, 20), TEZ, 0.05),
  piel(en(esfera(1, 10), [-0.0465, 0.016, -0.024], [0.0045, 0.013, 0.0085]), UNA, 0),
);

/** Mano derecha cerrada alrededor del eje y, con los nudillos hacia −z y la palma hacia −x. */
export const puno = (): BufferGeometry => unir(
  dorso(),
  ...[0, 1, 2, 3].flatMap((i) => {
    const y = 0.051 - i * 0.034, r = i === 3 ? 0.0155 : 0.0178, l = i === 3 ? 0.9 : 1;
    return [
      piel(miembro([[0.054, y, -0.026, r], [0.04, y, -0.06, r * 1.04], [-0.002, y, -0.071 * l, r], [-0.044, y - 0.003, -0.048 * l, r * 0.98], [-0.059, y - 0.004, -0.01, r * 0.92], [-0.044, y - 0.003, 0.018, r * 0.72]], 10, 20), TEZ, 0.05),
      piel(en(esfera(r * 0.95, 9), [0.049, y, -0.05], [1, 0.9, 0.9]), NUDILLO, 0.05),
    ];
  }),
  // El pulgar cruza por el lado de acá.
  piel(en(esfera(1, 14), [0.04, 0.03, 0.058], [0.03, 0.036, 0.046]), TEZ, 0.05),
  piel(miembro([[0.045, 0.04, 0.068, 0.023], [0.012, 0.058, 0.062, 0.021], [-0.026, 0.062, 0.05, 0.0185], [-0.055, 0.058, 0.022, 0.0165], [-0.066, 0.054, -0.012, 0.0115]], 11, 20), TEZ, 0.05),
  piel(en(esfera(1, 10), [-0.0705, 0.059, 0.002], [0.0035, 0.0085, 0.012]), UNA, 0),
);

/** Mano derecha abierta con la palma hacia arriba, en y = 0, y los dedos hacia −z. */
export const palma = (): BufferGeometry => unir(
  piel(lomo([[-0.05, -0.02, 0.052, 0.014], [0, -0.023, 0.06, 0.021], [0.055, -0.024, 0.055, 0.025], [0.1, -0.024, 0.036, 0.024], [0.145, -0.024, 0.028, 0.023]], 16, 20), TEZ, 0.05),
  ...[0, 1, 2, 3].map((i) => {
    const x = 0.043 - i * 0.029, r = i === 3 ? 0.013 : 0.0152, l = [0.95, 1.08, 1, 0.8][i]!;
    return piel(miembro([[x, -0.02, -0.035, r], [x * 1.1, -0.02, -0.035 - 0.045 * l, r], [x * 1.16, -0.006, -0.035 - 0.082 * l, r * 0.95], [x * 1.16, 0.022, -0.035 - 0.1 * l, r * 0.72]], 9, 14), TEZ, 0.05);
  }),
  piel(miembro([[0.03, -0.022, 0.07, 0.025], [0.066, -0.012, 0.038, 0.021], [0.088, 0.014, 0.008, 0.0175], [0.09, 0.044, -0.012, 0.0125]], 10, 16), TEZ, 0.05),
  piel(en(esfera(1, 10), [0.1, 0.034, -0.004], [0.005, 0.014, 0.0095]), UNA, 0),
);

/** De qué es la manga. Con `corta`, el antebrazo va descubierto. */
export interface Tela { manga: Tono; puno: string; costura: string; corta?: boolean }
export const DE_VIAJE: Tela = { manga: MANGA, puno: PUNO, costura: COSTURA };
/** El antebrazo desnudo, desde la muñeca (el origen) hacia +z. */
export const antebrazo = (): BufferGeometry => piel(miembro([[0, 0, -0.03, 0.028], [0, 0, 0.03, 0.03], [0, 0, 0.12, 0.034], [0, 0, 0.2, 0.038]], 14, 10), TEZ, 0.05);
/** Lo que lo cubre: puño con costura y tela con pliegues o, con manga corta, el resto del brazo. */
export const manga = (t: Tela = DE_VIAJE): BufferGeometry => (t.corta ? piel(miembro([[0, 0, 0.18, 0.0375], [0, 0, 0.4, 0.05], [0, 0, 0.7, 0.058], [0, 0, 1.2, 0.062]], 16, 14), TEZ, 0.05) : unir(
  piel(lomo([[0.075, 0, 0.03, 0.03], [0.078, 0, 0.05, 0.05], [0.1, 0, 0.053, 0.053], [0.15, 0, 0.055, 0.055], [0.158, 0, 0.05, 0.05]], 20, 26), (_x, _y, z) => (Math.abs(z - 0.09) < 0.004 || Math.abs(z - 0.142) < 0.004 ? t.costura : t.puno), 0.08),
  piel(lomo(Array.from({ length: 16 }, (_, i): [number, number, number, number] => { const r = 0.056 + i * 0.0034 + Math.sin(i * 2.3) * 0.0035; return [0.15 + i * 0.07, 0, r, r]; }), 18, 60), t.manga, 0.1),
));
export const brazo = (t?: Tela): BufferGeometry => unir(antebrazo(), manga(t));

/** ¿Tiene un mango para cerrar la mano alrededor? Si es ancho donde va la mano, se lo sostiene de abajo. */
export function tieneMango(g: BufferGeometry): boolean {
  const p = g.getAttribute('position');
  let alcanza = false;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < -0.12) alcanza = true;
    if (y > -0.12 && y < 0.02 && Math.hypot(p.getX(i), p.getZ(i)) > 0.09) return false;
  }
  return alcanza;
}

/** Rueda de timón con manijas, mirando hacia +z y con el centro en el origen. `radio` es el del aro. */
export const rueda = (radio: number): BufferGeometry => unir(
  piel(new TorusGeometry(radio, 0.021, 9, 48), '#6d4a2e', 0.12),
  piel(new TorusGeometry(radio * 0.93, 0.008, 6, 48).translate(0, 0, 0.014), '#b88a3e', 0.05),
  ...Array.from({ length: 8 }, (_, i) => piel(miembro([[0, 0.03, 0, 0.017], [0, radio * 0.5, 0, 0.022], [0, radio, 0, 0.015], [0, radio + 0.05, 0, 0.021], [0, radio + 0.11, 0, 0.012]], 8, 14).rotateZ(((i + 0.5) / 8) * Math.PI * 2), '#8a5f3a', 0.12)),
  piel(en(esfera(0.055, 12), [0, 0, 0], [1, 1, 0.7]), '#b88a3e', 0.05),
);
