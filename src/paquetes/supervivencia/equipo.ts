import type { Color, Equipo } from '../../motor/tipos';

export const ARCO = 'supervivencia:arco', FLECHA = 'supervivencia:flecha', ESCUDO = 'supervivencia:escudo';
/** Golpes o bloques que aguanta cada herramienta de los demás paquetes. Las que no están no se gastan. */
export const USOS: Record<string, number> = {
  'herramientas:cincel': 130, 'herramientas:garra': 130, 'herramientas:espada': 130, 'herramientas:espada-diamante': 900,
  'maquinas:pico': 320, 'maquinas:espada': 320, 'volcan:pico': 600, 'prisma:resonador': 350, 'escarcha:lanza': 260, 'hongos:maza': 260,
};
export interface Metal { id: string; de: string; color: Color; borde: Color; material: string; usos: number; defensa: Record<Pieza, number> }
type Pieza = Exclude<Equipo['lugar'], 'escudo'>;
/** Con las cuatro piezas: cobre ataja el 40 % de cada golpe, hierro el 60 % y diamante el 80 %. */
export const METALES: readonly Metal[] = [
  { id: 'cobre', de: 'de cobre', color: '#d98a58', borde: '#a85f35', material: 'maquinas:lingote-cobre', usos: 90, defensa: { cabeza: 2, torso: 4, piernas: 3, pies: 1 } },
  { id: 'hierro', de: 'de hierro', color: '#c3cad0', borde: '#8b949c', material: 'maquinas:lingote-hierro', usos: 180, defensa: { cabeza: 2, torso: 6, piernas: 5, pies: 2 } },
  { id: 'diamante', de: 'de diamante', color: '#7fd8cc', borde: '#4aa79b', material: 'base:esquirla', usos: 400, defensa: { cabeza: 3, torso: 8, piernas: 6, pies: 3 } },
];
export const PIEZAS: readonly { lugar: Pieza; id: string; nombre: string; cuesta: number }[] = [
  { lugar: 'cabeza', id: 'casco', nombre: 'Casco', cuesta: 5 }, { lugar: 'torso', id: 'peto', nombre: 'Peto', cuesta: 8 },
  { lugar: 'piernas', id: 'pantalon', nombre: 'Pantalón', cuesta: 7 }, { lugar: 'pies', id: 'botas', nombre: 'Botas', cuesta: 4 },
];
