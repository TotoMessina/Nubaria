import type { Vec3 } from '../motor/tipos';

const mezcla = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Vec3;
const suave = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export interface Tiempo {
  /** De 0 (despejado) a 1 (cubierto). */
  nubes: number;
  /** Multiplica la distancia a la que se ve. */
  alcance: number;
  /** Fogonazo de un rayo, de 0 a 1. */
  destello: number;
}

/** Luz del cielo, del sol y de la luna para una hora entre 0 y 1. Los colores son luz lineal, no de pantalla. */
export function ambiente(hora: number, { nubes, destello }: Tiempo = { nubes: 0, alcance: 1, destello: 0 }) {
  const a = hora * Math.PI * 2, l = Math.hypot(1, 0.35);
  const sol: Vec3 = [Math.cos(a) / l, Math.sin(a) / l, 0.35 / l];
  const dia = suave(-0.2, 0.3, sol[1]), tarde = Math.exp(-((sol[1] * 3.4) ** 2)), fuerza = suave(-0.06, 0.12, sol[1]);
  const gris = mezcla([0.012, 0.015, 0.024], [0.4, 0.45, 0.5], dia);
  const nublar = (c: Vec3, k: number) => mezcla(mezcla(c, gris.map((v) => v * k) as Vec3, nubes * 0.85), [0.8, 0.86, 1], destello * 0.4);
  const deDia = dia * (1 - tarde * 0.55);
  return {
    sol, estrellas: (1 - dia) * (1 - nubes), dia: Math.min(1, dia * (1 - nubes * 0.35) + destello * 0.5),
    horizonte: nublar(mezcla(mezcla([0.014, 0.021, 0.042], [0.46, 0.63, 0.8], deDia), [0.8, 0.36, 0.16], tarde * 0.6), 1),
    cenit: nublar(mezcla(mezcla([0.003, 0.006, 0.018], [0.075, 0.2, 0.47], deDia), [0.13, 0.13, 0.27], tarde * 0.5), 0.8),
    colorSol: mezcla([1, 0.93, 0.82], [1, 0.46, 0.17], tarde).map((v) => v * fuerza * (1 - nubes * 0.88)) as Vec3,
    /** Luz de luna, cuando el sol ya se fue. */
    luna: suave(0.05, 0.25, -sol[1]) * (1 - nubes * 0.7),
    /** De noche la vista se acostumbra a la oscuridad. */
    exposicion: 1 + 1.3 * (1 - dia),
  };
}
