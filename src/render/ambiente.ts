import type { Ambiente, Vec3 } from '../motor/tipos';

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
export function ambiente(hora: number, { nubes, destello }: Tiempo = { nubes: 0, alcance: 1, destello: 0 }): Ambiente {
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

/** Cómo tiñe el cielo un lugar. Los colores multiplican la luz de esa hora: [1, 1, 1] la deja igual. */
export interface Tinte {
  horizonte: Vec3;
  cenit: Vec3;
  sol: Vec3;
  /** Luz propia, que se ve sobre todo de noche. */
  brillo: Vec3;
  /** Cuánto se apagan los colores del cielo, de 0 a 1. */
  gris: number;
  /** Cuánto se ven las estrellas aunque sea de día. */
  estrellas: number;
}
export const SIN_TINTE: Tinte = { horizonte: [1, 1, 1], cenit: [1, 1, 1], sol: [1, 1, 1], brillo: [0, 0, 0], gris: 0, estrellas: 0 };
/** Un paso de `a` hacia `b`: con `t` en 1 ya llegó. */
export const acercar = (a: Tinte, b: Tinte, t: number): Tinte => ({ horizonte: mezcla(a.horizonte, b.horizonte, t), cenit: mezcla(a.cenit, b.cenit, t), sol: mezcla(a.sol, b.sol, t), brillo: mezcla(a.brillo, b.brillo, t), gris: a.gris + (b.gris - a.gris) * t, estrellas: a.estrellas + (b.estrellas - a.estrellas) * t });
/** La misma hora vista desde un lugar con cielo propio. */
export function tenir(a: Ambiente, t: Tinte): Ambiente {
  const con = (c: Vec3, k: Vec3, b: number) => { const g = c[0] * 0.25 + c[1] * 0.6 + c[2] * 0.15; return c.map((v, i) => (v + (g - v) * t.gris) * k[i]! + t.brillo[i]! * b) as Vec3; };
  return { ...a, horizonte: con(a.horizonte, t.horizonte, 1), cenit: con(a.cenit, t.cenit, 0.35), colorSol: a.colorSol.map((v, i) => v * t.sol[i]!) as Vec3, estrellas: Math.max(a.estrellas, t.estrellas) };
}

/** Parte de la luz del día que llega a esos metros de hondura: arriba casi toda, y a los 18 casi nada. */
export const luzHonda = (hondo: number): number => Math.max(0.03, Math.exp(-((hondo / 10) ** 2)));
/** Metros hasta los que se ve adentro del agua. */
export const verEnAgua = (hondo: number): number => 38 - Math.min(1, hondo / 18) * 16;
/** Lo mismo que `ambiente`, visto desde adentro del agua. Con `hondo` negativo no cambia nada. */
export function bajoAgua(a: Ambiente, hondo: number, dia = (a.horizonte[0] + a.horizonte[1] + a.horizonte[2]) / 1.9): Ambiente {
  if (hondo < 0) return a;
  const k = luzHonda(hondo), tinte = (c: Vec3, f: number) => c.map((v) => v * dia * f) as Vec3;
  // Cerca de la superficie los colores se ven casi enteros; más abajo el rojo se pierde primero.
  const azul = suave(1, 11, hondo);
  return { ...a, estrellas: 0, luna: a.luna * k, horizonte: tinte([0.035, 0.22, 0.32], k), cenit: tinte(mezcla([0.5, 0.5, 0.46], [0.12, 0.42, 0.5], azul), k), colorSol: a.colorSol.map((v, i) => v * k * mezcla([0.95, 0.97, 0.9], [0.45, 0.85, 0.9], azul)[i]!) as Vec3 };
}
