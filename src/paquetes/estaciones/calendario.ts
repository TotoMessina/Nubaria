export type Estacion = 'primavera' | 'verano' | 'otono' | 'invierno';
export const ESTACIONES: readonly Estacion[] = ['primavera', 'verano', 'otono', 'invierno'];
/** Días que dura cada una. */
export const DURA = 4;

export interface DefEstacion {
  nombre: string;
  color: `#${string}`;
  aviso: string;
  /** Cuánto pesa cada clima al sortear el que sigue. Lo que no está pesa 1. */
  clima: Record<string, number>;
  /** Velocidad a la que crece todo, y la de cada planta que se aparta de eso. */
  crece: number;
  plantas: Record<string, number>;
  /** Lo que se multiplica si a la planta no le llega agua. */
  seca: number;
  /** Qué tan rápido los animales vuelven a tener cría, y cuánto encuentran las abejas. */
  crias: number;
  flores: number;
}
export const DEF: Record<Estacion, DefEstacion> = {
  primavera: { nombre: 'Primavera', color: '#a8e08a', aviso: 'Empieza la primavera. El pasto se llena de flores, llueve seguido y los animales tienen cría más pronto.', clima: { lluvia: 1.8, tormenta: 0.7, ola: 0.2, helada: 0.3 }, crece: 1.25, plantas: { frutilla: 1.6, soplo: 1.6 }, seca: 1, crias: 3, flores: 1.5 },
  verano: { nombre: 'Verano', color: '#ffd45e', aviso: 'Empieza el verano. Con agua, la huerta crece más rápido que nunca; sin agua, casi se frena.', clima: { lluvia: 0.45, despejado: 1.6, bruma: 0.4, tormenta: 1.4, ola: 2, helada: 0 }, crece: 1.5, plantas: { tomate: 1.8, sandia: 1.8, nabo: 1 }, seca: 0.4, crias: 1, flores: 1 },
  otono: { nombre: 'Otoño', color: '#f0964a', aviso: 'Empieza el otoño. Los árboles se ponen dorados y es la mejor época para el trigo, el maíz y la calabaza. Juntá comida: después viene el invierno.', clima: { ventoso: 2, bruma: 1.5, ola: 0.1, helada: 0.6 }, crece: 1, plantas: { trigo: 1.6, maiz: 1.6, calabaza: 1.8 }, seca: 1, crias: 1, flores: 0.7 },
  invierno: { nombre: 'Invierno', color: '#bfe0f5', aviso: 'Empieza el invierno. Nieva, se congelan las lagunas y la huerta casi no crece, salvo las zanahorias y lo que esté en un invernadero.', clima: { lluvia: 1.6, tormenta: 0.4, ola: 0, helada: 2 }, crece: 0.25, plantas: { nabo: 1, papa: 0.5 }, seca: 1, crias: 0.5, flores: 0.25 },
};

/** Los días se cuentan desde 0, cuando empieza la primera primavera. */
export const estacionDe = (dia: number): Estacion => ESTACIONES[Math.floor(dia / DURA) % ESTACIONES.length]!;
/** Qué día de la estación es, desde 1. */
export const diaDe = (dia: number): number => (dia % DURA) + 1;
/** El próximo día en que empieza esa estación; si ya es, hoy. */
export const llevarA = (dia: number, e: Estacion): number => (estacionDe(dia) === e ? dia : (Math.floor(dia / DURA) + ((ESTACIONES.indexOf(e) - ESTACIONES.indexOf(estacionDe(dia)) + ESTACIONES.length) % ESTACIONES.length)) * DURA);
export const ritmoDe = (e: Estacion, planta: string, conAgua: boolean): number => (DEF[e].plantas[planta] ?? DEF[e].crece) * (conAgua ? 1 : DEF[e].seca);
/** Cómo se ve el paisaje: brotes, sol, hojas secas y nieve, de 0 a 1. */
export const paisaje = (e: Estacion): [number, number, number, number] => ESTACIONES.map((x) => Number(x === e)) as [number, number, number, number];
