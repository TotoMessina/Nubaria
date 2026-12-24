import type { Gesto } from '../motor/tipos';
import type { Tres } from './piezas';

/** Dónde va una mano respecto de la cámara, y cómo está girada. */
export interface Pose { pos: Tres; giro: Tres }
/** Qué hacen las manos cuando no están quietas: planear, o sostenerse de algo. */
export type Modo = 'planea' | 'timon' | 'crin';

export const DURA: Record<Gesto, number> = { come: 0.95, da: 0.7, acaricia: 1.6 };
/** Centro y radio de la rueda del timón. */
export const RUEDA = { pos: [0, -0.63, -0.86] as Tres, radio: 0.33, inclina: -0.45, gira: 0.55 };

const suave = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Va, se queda y vuelve. */
export const ida = (t: number, entra = 0.25, sale = 0.75) => suave(0, entra, t) * (1 - suave(sale, 1, t));
export const mezclar = (a: Pose, b: Pose, k: number): Pose => ({ pos: a.pos.map((v, i) => v + (b.pos[i]! - v) * k) as Tres, giro: a.giro.map((v, i) => v + (b.giro[i]! - v) * k) as Tres });

/** Lo que se lleva va a la boca, con dos o tres mordiscos. */
export const comiendo = (t: number): Pose => { const m = Math.abs(Math.sin(t * Math.PI * 5)); return { pos: [0.1, -0.3 + m * 0.03, -0.46 + m * 0.05], giro: [0.55 - m * 0.12, 0.35, 0.12] }; };
/** Con el brazo estirado y la palma hacia adelante. */
export const ofreciendo = (x: number): Pose => ({ pos: [x * 0.35, -0.27, -1.16], giro: [-0.12, 0.25, 0] });

/** La mano de un lado: 1 la derecha, −1 la izquierda. Los giros valen para la derecha y se reflejan para la otra. */
export const libre = (modo: Modo, lado: 1 | -1, x: number, seg: number, vira: number): Pose => {
  const reflejar = ({ pos: [a, b, c], giro: [g, h, i] }: Pose): Pose => ({ pos: [a * lado, b, c], giro: [g, h * lado, i * lado] });
  if (modo === 'planea') return reflejar({ pos: [x + 0.2, -0.27 + Math.sin(seg * 11 + lado) * 0.006, -0.88], giro: [0.12 + Math.sin(seg * 9 + lado * 2) * 0.02, -0.55, Math.PI + 0.22] });
  if (modo === 'crin') return reflejar({ pos: [0.125, -0.47, -0.74], giro: [-0.2, 0.35, 0.75] });
  // Sobre la rueda, girando con ella: el puño sigue el borde.
  const a = lado * 0.9 + vira * RUEDA.gira, [rx, ry, rz] = RUEDA.pos, alto = Math.cos(a) * RUEDA.radio;
  return { pos: [rx + Math.sin(a) * RUEDA.radio, ry + alto * Math.cos(RUEDA.inclina), rz + alto * Math.sin(RUEDA.inclina)], giro: [RUEDA.inclina, 0, lado * (Math.PI / 2) - a] };
};
/** La izquierda, con la palma hacia abajo, va y viene sobre el lomo. */
export const acariciando = (t: number): Pose => { const v = Math.sin(t * Math.PI * 5); return { pos: [-0.1 + v * 0.07, -0.24 - Math.abs(v) * 0.015, -1.02 - v * 0.05], giro: [-0.12 + v * 0.06, -0.3 + v * 0.12, Math.PI] }; };
/** Fuera de la pantalla. */
export const guardada = (x: number): Pose => ({ pos: [-x, -1.25, -0.7], giro: [0, 0, Math.PI] });
