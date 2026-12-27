import type { Efectos } from '../../motor/dotes';
import type { Color } from '../../motor/tipos';

export interface Pocion {
  id: string;
  nombre: string;
  /** Lo que se lee arriba mientras dura. */
  corto: string;
  color: Color;
  lleva: readonly string[];
  /** Segundos. La que dura más multiplica por `LARGA`. */
  dura: number;
  da: Partial<Efectos>;
  /** Medios corazones que cura al tomarla. */
  cura?: number;
  detalle: string;
  /** Lo que dice el cuaderno mientras no se la conoce. */
  pista: string;
  /** No se puede hacer que dure más. */
  unica?: boolean;
}
export const LARGA = 2.5;

/** Para sumar una alcanza con un renglón. Las que piden algo de un paquete que no está no aparecen. */
export const POCIONES: readonly Pocion[] = [
  { id: 'alivio', nombre: 'Poción de alivio', corto: 'Alivio', color: '#e8556d', lleva: ['jardin:baya', 'corral:miel'], dura: 40, da: { cura: 5 }, cura: 8, detalle: 'Cura cuatro corazones y después sana mucho más rápido', pista: 'Una fruta azul del bosque y lo que juntan las abejas.' },
  { id: 'buho', nombre: 'Poción de búho', corto: 'Ver de noche', color: '#f0c541', lleva: ['hongos:espora', 'jardin:nabo'], dura: 180, da: { vista: 1 }, detalle: 'Se ve en la oscuridad', pista: 'Lo que siempre dicen que hace bien a los ojos, y un hongo que alumbra.' },
  { id: 'branquias', nombre: 'Poción de branquias', corto: 'Respirar en el agua', color: '#3f9fd0', lleva: ['pesca:brumina', 'escarcha:hielo'], dura: 150, da: { aire: 0 }, detalle: 'No se gasta el aire bajo el agua', pista: 'El pez más común, bien frío.' },
  { id: 'aleta', nombre: 'Poción de aleta', corto: 'Nadar rápido', color: '#38c6b4', lleva: ['pesca:farolito', 'hongos:laminilla'], dura: 150, da: { nado: 1.7 }, detalle: 'Se nada mucho más rápido', pista: 'Un pez que sólo pica de noche y lo que hay debajo del sombrero de un hongo.' },
  { id: 'pluma', nombre: 'Poción de pluma', corto: 'Caer sin golpe', color: '#e9e6f5', lleva: ['jardin:soplo', 'base:nubita'], dura: 180, da: { caida: 0 }, detalle: 'Caer de alto no lastima', pista: 'Dos cosas muy livianas: una se sopla y la otra se esquila.' },
  { id: 'resorte', nombre: 'Poción de resorte', corto: 'Saltar alto', color: '#8fd14f', lleva: ['jardin:soplo', 'hongos:sombrero'], dura: 150, da: { salto: 1.4 }, detalle: 'Se salta el doble de alto', pista: 'La flor que te lanza para arriba y un hongo que rebota.' },
  { id: 'fuerza', nombre: 'Poción de fuerza', corto: 'Fuerza', color: '#d9582b', lleva: ['maquinas:hierro', 'jardin:papa'], dura: 150, da: { golpe: 1.6 }, detalle: 'Se pega mucho más fuerte', pista: 'Un metal sin fundir y algo que crece bajo tierra y llena la panza.' },
  { id: 'topo', nombre: 'Poción de topo', corto: 'Picar rápido', color: '#9a6bd6', lleva: ['cuevas:cristal', 'maquinas:carbon'], dura: 180, da: { pica: 1.7 }, detalle: 'Se pica mucho más rápido', pista: 'Dos cosas de la oscuridad: una violeta y una negra.' },
  { id: 'roca', nombre: 'Poción de roca', corto: 'Piel de roca', color: '#8d949c', lleva: ['base:pizarra', 'granja:leche'], dura: 150, da: { aguante: 0.5 }, detalle: 'Los golpes duelen la mitad', pista: 'Lo que hace fuertes a los huesos, con lo más duro y común que haya.' },
  { id: 'brasa', nombre: 'Poción de brasa', corto: 'La lava no quema', color: '#ff7a22', lleva: ['volcan:ceniza', 'escarcha:nieve'], dura: 120, da: { lava: 0 }, detalle: 'La lava no quema', pista: 'Lo que cae del cielo en la isla más fría y en la más caliente.' },
  { id: 'elixir', nombre: 'Elixir de las islas', corto: 'Elixir', color: '#ffd9f2', lleva: ['noches:lucero', 'pesca:luna', 'hondo:sueno'], dura: 600, da: { vista: 1, aire: 0, nado: 1.7, caida: 0, salto: 1.4, golpe: 1.6, pica: 1.7, aguante: 0.5, lava: 0, cura: 3 }, cura: 40, detalle: 'Todos los efectos juntos, durante diez minutos', pista: 'Tres cosas: una que cae del cielo, el pez más raro y el regalo de la ballena.', unica: true },
];
export const DIAMANTE = 'base:esquirla';
/** Sirven de ingrediente pero no van con nada: por eso hay que pensar en las pistas. */
const SIN_USO = ['jardin:frutilla', 'jardin:tomate', 'prisma:cristal', 'cerezos:flores', 'leyendas:petalo-rosa', 'leyendas:petalo-dorado', 'leyendas:petalo-azul', 'fauna:huevo'];
export const INGREDIENTES: ReadonlySet<string> = new Set([...POCIONES.flatMap((p) => p.lleva), ...SIN_USO, DIAMANTE]);

export const idDe = (p: Pocion, larga = false): `pociones:${string}` => `pociones:${p.id}${larga ? '-larga' : ''}`;
export const duracion = (p: Pocion, larga: boolean): number => p.dura * (larga ? LARGA : 1);
export const clave = (ids: readonly string[]): string => [...ids].sort().join('+');
/** Lo que sale de esas cosas, en cualquier orden. */
export const buscar = (ids: readonly string[]): Pocion | undefined => { const c = clave(ids); return POCIONES.find((p) => clave(p.lleva) === c); };
