import type { Accion, Resultado } from '../trato/reglas';

export type Cual = 'guitarra' | 'cocina' | 'humor' | 'simpatia';
export const TOPE = 10;
/** Lo que rinde entero cada talento por día; después, la cuarta parte. */
export const POR_DIA = 60;
export interface Def { id: Cual; nombre: string; signo: string; color: `#${string}`; como: string; /** Lo que mejora de a poco, con el nivel. */ mejora(n: number): string; /** Lo que se gana de golpe al llegar a un nivel. */ hitos: Readonly<Record<number, string>> }
const cien = (k: number) => `${Math.round(k * 100)} %`;

/* ---- Lo que da cada nivel ---- */
/** Guitarra: notas que salen mal, de 0 a 1; canciones que se sabe; monedas que puede dejar el público por día, y amistad de más por escuchar. */
export const pifia = (n: number): number => Math.max(0, 0.3 - n * 0.05);
export const canciones = (n: number): number => 1 + [2, 5, 9].filter((k) => n >= k).length;
export const PROPINAS = 4;
export const propina = (n: number): number => (n < PROPINAS ? 0 : 2 + n);
export const publico = (n: number): number => (n >= 7 ? 2 : 0);
/** Cocina: qué tan rápido se hace, cuánto espera antes de quemarse, chance de que salgan dos, y lo que duran los efectos. */
export const cocinero = (n: number) => ({ rapida: 1 + n * 0.08, paciencia: n >= 9 ? Infinity : 1 + n * 0.15, doble: n < 3 ? 0 : 0.05 * n, dura: n >= 6 ? 1.5 : 1 });
/** Humor y simpatía: lo que suman a que cada cosa salga bien. */
export const trato = (humor: number, simpatia: number): Partial<Record<Accion, number>> => ({ chiste: humor * 0.025, jugar: humor * 0.025, elogio: simpatia * 0.02, escuchar: simpatia * 0.02, abrazo: simpatia * 0.02, coqueteo: simpatia * 0.02 });
export const ANECDOTA = 3, HIELO = 6, GRACIOSO = 9, ANIMAR = 3, PACES = 6, DON = 9;

export const TALENTOS: readonly Def[] = [
  { id: 'guitarra', nombre: 'Guitarra', signo: '🎸', color: '#ffb45c', como: 'Tocando la guitarra o el piano. Con público se aprende más.', mejora: (n) => (pifia(n) ? `Pifiás ${cien(pifia(n))} de las notas` : 'Ya no pifiás ninguna nota'),
    hitos: { 2: 'Una canción nueva', 4: 'Quien te escucha te deja monedas', 5: 'Otra canción nueva', 7: 'Tu música hace más amigos', 9: 'Tu última canción' } },
  { id: 'cocina', nombre: 'Cocina', signo: '🍳', color: '#ff8f7a', como: 'Cocinando en el hogar. Un plato que nunca hiciste enseña más, y uno quemado, algo.', mejora: (n) => `Cocinás ${cien(cocinero(n).rapida - 1)} más rápido${n >= 9 ? '' : `, y tarda ${cien(cocinero(n).paciencia - 1)} más en quemarse`}`,
    hitos: { 3: 'A veces te salen dos platos', 6: 'Lo que da la comida dura más', 9: 'Ya no se te quema nada' } },
  { id: 'humor', nombre: 'Humor', signo: '😄', color: '#ffe06a', como: 'Contando chistes y jugando con la gente.', mejora: (n) => `Tus chistes y juegos salen bien ${cien(n * 0.025)} más seguido`,
    hitos: { 3: 'Contar una anécdota a todos los que estén cerca', 6: 'Tus chistes funcionan aunque estén de mal humor', 9: 'Tus anécdotas valen el doble' } },
  { id: 'simpatia', nombre: 'Simpatía', signo: '🤝', color: '#9be08a', como: 'Escuchando, elogiando, abrazando y regalando.', mejora: (n) => `Tu trato cae bien ${cien(n * 0.02)} más seguido`,
    hitos: { 3: 'Animar a quien está mal', 6: 'Ayudar a que dos vecinos hagan las paces', 9: 'A quien recién conocés ya le caés bien' } },
];
export const defDe = (id: Cual): Def => TALENTOS.find((t) => t.id === id)!;

/* ---- Aprender ---- */
export interface Guardado { puntos: Record<Cual, number>; /** Lo que ya se practicó hoy. */ hoy: Record<Cual, number>; platos: string[] }
const cero = (): Record<Cual, number> => ({ guitarra: 0, cocina: 0, humor: 0, simpatia: 0 });
export const nuevo = (): Guardado => ({ puntos: cero(), hoy: cero(), platos: [] });
/** Lo que hace falta en total para llegar a un nivel. Cada uno cuesta más que el anterior. */
export const paraNivel = (n: number): number => 12 * n + 5 * n * (n - 1);
export function nivelDe(puntos: number): number { let n = 0; while (n < TOPE && puntos >= paraNivel(n + 1)) n++; return n; }
/** De 0 a 1, lo que lleva hacia el nivel que sigue. */
export function parteDe(puntos: number): number { const n = nivelDe(puntos); return n >= TOPE ? 1 : (puntos - paraNivel(n)) / (paraNivel(n + 1) - paraNivel(n)); }
/** Practica algo. Devuelve el nivel nuevo si subió, o 0. */
export function practicar(g: Guardado, cual: Cual, puntos: number): number {
  const antes = nivelDe(g.puntos[cual]), entero = Math.min(puntos, Math.max(0, POR_DIA - g.hoy[cual]));
  g.hoy[cual] += puntos;
  g.puntos[cual] = Math.min(paraNivel(TOPE), g.puntos[cual] + entero + (puntos - entero) / 4);
  const n = nivelDe(g.puntos[cual]);
  return n > antes ? n : 0;
}
export const otroDia = (g: Guardado): void => { g.hoy = cero(); };

const LECCION: Partial<Record<Accion, readonly [Cual, encanta: number, bien: number, mal: number]>> = {
  chiste: ['humor', 5, 3, 1], jugar: ['humor', 4, 2, 1], elogio: ['simpatia', 4, 2, 1], escuchar: ['simpatia', 4, 3, 1], abrazo: ['simpatia', 4, 2, 1], coqueteo: ['simpatia', 3, 2, 1],
};
/** Lo que se aprende de tratar a alguien. Hasta de lo que sale mal queda algo. */
export function leccion(a: string, r: Resultado): readonly [Cual, number] | null { const l = LECCION[a as Accion]; return l ? [l[0], l[r === 'encanta' ? 1 : r === 'bien' ? 2 : 3]] : null; }
/** Lo que enseña un plato: más si lleva más cosas, y mucho más la primera vez. */
export function platoHecho(g: Guardado, id: string, lleva: number): number { const primera = !g.platos.includes(id); if (primera) g.platos.push(id); return 2 + lleva * 2 + (primera ? 8 : 0); }

export function leer(d: unknown): Guardado {
  const g = d as Partial<Guardado> | undefined, base = nuevo(), limpio = (x: Partial<Record<Cual, number>> | undefined) => Object.fromEntries(Object.keys(base.puntos).map((k) => [k, Math.max(0, Number(x?.[k as Cual]) || 0)])) as Record<Cual, number>;
  return { puntos: limpio(g?.puntos), hoy: limpio(g?.hoy), platos: Array.isArray(g?.platos) ? g.platos.filter((x) => typeof x === 'string') : [] };
}
