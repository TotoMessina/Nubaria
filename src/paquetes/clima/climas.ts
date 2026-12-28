export interface DefClima {
  nombre: string;
  /** Se muestra cuando empieza. */
  aviso: string;
  /** Segundos: mínimo y máximo. */
  dura: [number, number];
  /** De 0 a 1. */
  lluvia: number;
  nubes: number;
  /** Fuerza en m/s. Planeando se avanza a 7,5: con más que eso no se puede ir en contra. */
  viento: number;
  /** Cuánto se ve respecto de lo normal. */
  alcance: number;
  /** Lo que sube o baja la temperatura. */
  grados: number;
  /** Segundos entre rayos; 0 es sin rayos. */
  rayos: number;
  /** Qué puede venir después y con cuánta chance relativa. */
  sigue: Record<string, number>;
}

export const INICIAL = 'despejado';
export const climas: Record<string, DefClima> = {
  despejado: { nombre: 'Despejado', aviso: 'El cielo se despejó.', dura: [90, 170], lluvia: 0, nubes: 0, viento: 0.6, alcance: 1, grados: 0, rayos: 0, sigue: { ventoso: 3, lluvia: 3, bruma: 2, ola: 2, helada: 2 } },
  ventoso: { nombre: 'Ventoso', aviso: 'Se levantó viento: planeando a favor se llega más lejos.', dura: [50, 90], lluvia: 0, nubes: 0.25, viento: 4.5, alcance: 1, grados: 0, rayos: 0, sigue: { despejado: 3, lluvia: 2, tormenta: 1 } },
  lluvia: { nombre: 'Lluvia', aviso: 'Empieza a caer algo del cielo.', dura: [50, 100], lluvia: 0.6, nubes: 0.7, viento: 1.8, alcance: 0.8, grados: 0, rayos: 0, sigue: { despejado: 4, tormenta: 2, bruma: 1 } },
  bruma: { nombre: 'Bruma alta', aviso: 'La bruma sube y tapa las islas lejanas. Guiate por los haces de los faros.', dura: [45, 80], lluvia: 0, nubes: 0.5, viento: 0.3, alcance: 0.45, grados: 0, rayos: 0, sigue: { despejado: 4, lluvia: 1 } },
  tormenta: { nombre: 'Tormenta', aviso: 'Tormenta. Buscá techo: los rayos marcan el suelo antes de caer.', dura: [45, 75], lluvia: 1, nubes: 1, viento: 6, alcance: 0.65, grados: 0, rayos: 7, sigue: { lluvia: 3, despejado: 2 } },
  ola: { nombre: 'Ola de calor', aviso: 'Llega una ola de calor. Buscá sombra, agua o ropa liviana.', dura: [100, 160], lluvia: 0, nubes: 0, viento: 0.2, alcance: 0.85, grados: 9, rayos: 0, sigue: { despejado: 3, tormenta: 2 } },
  helada: { nombre: 'Helada', aviso: 'Cae una helada. Abrigate o quedate cerca del fuego.', dura: [100, 160], lluvia: 0, nubes: 0.15, viento: 1.2, alcance: 0.85, grados: -9, rayos: 0, sigue: { despejado: 3, lluvia: 2 } },
};
