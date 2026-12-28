/** Lo que se forja. `golpe`, `cadencia` y lo demás son de la calidad común; las otras lo mejoran. */
export interface Pieza {
  id: 'lanza' | 'maza' | 'ballesta';
  nombre: string;
  detalle: string;
  pide: Readonly<Record<string, number>>;
  dano: number;
  usos: number;
}
export const PIEZAS: readonly Pieza[] = [
  { id: 'lanza', nombre: 'Lanza de caballería', detalle: 'Llega muy lejos. Al galope lastima más del doble', pide: { 'maquinas:lingote-hierro': 2, 'base:tronco': 3 }, dano: 3, usos: 260 },
  { id: 'maza', nombre: 'Maza de armas', detalle: 'Pesada: tarda en volver a pegar, pero manda lejos a todos los que estén juntos', pide: { 'maquinas:lingote-hierro': 5, 'base:tronco': 2 }, dano: 6, usos: 300 },
  { id: 'ballesta', nombre: 'Ballesta', detalle: 'Clic derecho: tira una flecha fuerte y derecha. Tarda en volver a cargar', pide: { 'maquinas:lingote-hierro': 3, 'base:tronco': 3, 'base:nubita': 2 }, dano: 5, usos: 240 },
];
/** Segundos entre golpes, alcance, empuje, barrido y daño de más al galope. */
export const LANZA = { cadencia: 0.65, alcance: 5.6, galope: 4 } as const, MAZA = { cadencia: 1.05, empuje: 2.2, barrido: 1.8 } as const;
/** Segundos que tarda en cargar la ballesta y metros por segundo de su flecha. */
export const RECARGA = 1.7, TIRO = 46;

/** `desde` son los puntos que hacen falta de los 10 que se pueden sacar. */
export const CALIDADES = [
  { id: '', nombre: '', desde: 0, dano: 0, usos: 1 },
  { id: '-fina', nombre: ' bien templada', desde: 5, dano: 0, usos: 1.6 },
  { id: '-maestra', nombre: ' maestra', desde: 8, dano: 1, usos: 2.4 },
] as const;
export const calidadDe = (puntos: number): number => CALIDADES.reduce((n, c, i) => (puntos >= c.desde ? i : n), 0);
export const idDe = (p: Pieza, calidad: number): `herreria:${string}` => `herreria:${p.id}${CALIDADES[calidad]!.id}`;

/* ---- Martillar ---- */
/** Martillazos por pieza, segundos antes de que se enfríe, y vueltas por segundo de la aguja en el primero y lo que suma cada uno. */
export const GOLPES = 5, ENFRIA = 22;
const RITMO = 0.4, APURA = 0.08;
/** Ancho de la marca, de 0 a 1; lo que gana por cada pieza hecha y hasta cuánto. */
const ANCHO = 0.2, PRACTICA = 0.008, MAESTRIA = 0.1;
export const anchoDe = (hechas: number): number => ANCHO + Math.min(MAESTRIA, Math.max(0, hechas) * PRACTICA);
/** Dónde está la aguja, de 0 a 1: va y vuelve. */
export const aguja = (t: number, golpe: number): number => { const f = (t * (RITMO + golpe * APURA)) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
export const marcaDe = (semilla: number, golpe: number, ancho: number): number => ancho / 2 + 0.06 + ((Math.abs(Math.imul(semilla + 1, 7919) + golpe * 3571) % 1000) / 1000) * (0.88 - ancho);
/** 2 si da en el medio de la marca, 1 si la toca, 0 si no. */
export const puntuar = (donde: number, marca: number, ancho: number): 0 | 1 | 2 => { const d = Math.abs(donde - marca); return d <= ancho / 4 ? 2 : d <= ancho / 2 ? 1 : 0; };
