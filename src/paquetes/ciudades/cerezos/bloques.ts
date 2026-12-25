import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta } from '../../../motor/tipos';
import { rumboDe } from '../../formas';
import { rumboFrente, rumboVentana } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const PAPEL = de('pared-papel'), LACA = de('madera-laca'), TEJA = de('teja-azul'), TECHO = de('techo-azul'), ESTERA = de('estera'), PIEDRA = de('piedra-jardin'), ARENA = de('arena-rastrillada'), ESCALERA = de('escalera-laca'), CELOSIA = de('celosia-papel'),
  FAROL = de('farol-papel'), GRANDE = de('farol-grande'), FRIO = de('farol-piedra-apagado'), PRENDIDO = de('farol-piedra'), CINTAS = de('cintas'), ESTANDARTE = de('estandarte-petalo'), NOMBRES = de('nombres'),
  LAPIDA = de('piedra-nombres'), LIBRO = de('libro-nombres'), BIOMBO = de('biombo'), BORRADA = de('nombre-borrado'), TIMON = de('timon'), CAÑO = de('cano-bambu'), EMBARCADERO = de('embarcadero');

/** Lo que se construye en la ciudad de los cerezos: papel, laca roja y tejas azules. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  const madera = { pisada: 'madera', dureza: 0.7 } as const;
  r.bloque({ id: PAPEL, nombre: 'Pared de papel', arriba: '#e9dcc2', lado: '#efe3cb', textura: 'liso', brillo: 0.08, ...madera, dureza: 0.4, detalle: 'Papel encolado sobre madera. Es más fuerte de lo que parece' });
  const laca = { arriba: '#a8382e', lado: '#9c332a', textura: 'tablas', ...madera } as const;
  r.bloque({ id: LACA, nombre: 'Madera laqueada', ...laca, detalle: 'Siete manos de laca roja, y un mes para que se seque' });
  r.bloque({ id: `${LACA}-losa`, nombre: 'Media madera laqueada', ...laca, forma: { clase: 'losa' }, detalle: 'Para barandas y remates' });
  for (let k = 0; k < 4; k++) r.bloque({ id: k ? `${ESCALERA}-${k}` : ESCALERA, nombre: 'Escalera laqueada', ...laca, forma: { clase: 'escalera', rumbo: k },
    ...(k ? { colocable: false, suelta: { [ESCALERA]: 1 } } : { detalle: 'Para puentes arqueados. Se camina sin saltar', alColocar: (j) => { const n = rumboDe(j.jugador.yaw); return r.num(n ? `${ESCALERA}-${n}` : ESCALERA); } }) });
  const teja = { arriba: '#40606a', lado: '#38555f', textura: 'ladrillo', pisada: 'dura', dureza: 0.8 } as const;
  r.bloque({ id: TEJA, nombre: 'Tejas azules', ...teja });
  for (let k = 0; k < 4; k++) r.bloque({ id: k ? `${TECHO}-${k}` : TECHO, nombre: 'Techo azul', ...teja, forma: { clase: 'techo', rumbo: k },
    ...(k ? { colocable: false, suelta: { [TECHO]: 1 } } : { detalle: 'Baja hacia vos, y en las esquinas dobla solo', alColocar: (j) => { const x = Math.sin(j.jugador.yaw), z = -Math.cos(j.jugador.yaw), n = Math.abs(z) > Math.abs(x) ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3; return r.num(n ? `${TECHO}-${n}` : TECHO); } }) });
  r.bloque({ id: `${TECHO}-losa`, nombre: 'Punta de techo azul', ...teja, forma: { clase: 'losa' }, detalle: 'Para levantar las esquinas' });
  r.bloque({ id: ESTERA, nombre: 'Estera', arriba: '#c3c49a', lado: '#97966c', textura: 'lana', pisada: 'blanda', dureza: 0.3, detalle: 'Junco trenzado. Se pisa sin zapatos' });
  r.bloque({ id: PIEDRA, nombre: 'Piedra de jardín', arriba: '#8f938b', lado: '#7f837b', textura: 'roca', pisada: 'dura', dureza: 1, detalle: 'Con musgo en las juntas' });
  r.bloque({ id: ARENA, nombre: 'Arena rastrillada', arriba: '#dcd5c4', lado: '#c9c1ae', textura: ['surcos', 'arena'], pisada: 'blanda', dureza: 0.4, detalle: 'Los surcos se hacen todas las mañanas. Pisala con culpa' });
  const mueble = { arriba: '#a8382e', lado: '#6b4a45', pisada: 'madera', dureza: 0.4 } as const, fijo = { colocable: false } as const;
  r.bloque({ id: CELOSIA, nombre: 'Celosía de papel', ...mueble, choca: true, brillo: 0.5, modelo: M.celosia, vidrio: M.luzCelosia, giro: rumboVentana, miniatura: M.chico(M.celosia, 0.75, 0.5), detalle: 'De noche se ve encendida desde lejos. Deja pasar la luz y no los chismes' });
  r.bloque({ id: FAROL, nombre: 'Farol de papel', ...mueble, arriba: '#ffd9a0', lado: '#a8382e', dureza: 0.2, brillo: 0.3, luz: { color: [0.72, 0.48, 0.28], radio: 8 }, modelo: M.farol, vidrio: M.luzFarol, giro: () => 0, miniatura: M.chico(M.farol, 0.75, 0.52), detalle: 'Se cuelga de un techo' });
  r.bloque({ id: GRANDE, nombre: 'El farol de todos', ...mueble, ...fijo, arriba: '#ffd9a0', suelta: { [FAROL]: 1 }, choca: true, brillo: 0.3, luz: { color: [0.85, 0.56, 0.32], radio: 11 }, modelo: M.grande, vidrio: M.luzGrande, giro: () => 0 });
  const roca = { ...mueble, arriba: '#8d9089', lado: '#7f837b', pisada: 'dura', choca: true } as const;
  r.bloque({ id: FRIO, nombre: 'Farol de piedra apagado', ...roca, modelo: M.apagado, giro: () => 0, miniatura: M.chico(M.apagado, 0.7, 0.55), detalle: 'Tiene una vela que nadie prendió' });
  r.bloque({ id: PRENDIDO, nombre: 'Farol de piedra encendido', ...roca, brillo: 0.3, luz: { color: [0.8, 0.52, 0.25], radio: 9 }, modelo: M.piedra, vidrio: M.luzPiedra, giro: () => 0, miniatura: M.chico(M.piedra, 0.7, 0.55), detalle: 'Para que alguien encuentre el camino de vuelta' });
  r.bloque({ id: CINTAS, nombre: 'Cintas con deseos', ...mueble, arriba: '#f3e7d0', dureza: 0.2, modelo: M.cintas, giro: rumboVentana, miniatura: M.chico(M.cintas, 0.75, 0.6), detalle: 'Se cuelgan de una viga. No se leen las ajenas' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte del pétalo', ...mueble, arriba: '#f3e7d0', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.4, 0.15), detalle: 'Una flor y un nombre. Va contra una pared' });
  r.bloque({ id: NOMBRES, nombre: 'Estante de nombres', ...mueble, arriba: '#c9a37e', choca: true, modelo: M.nombres, giro: rumboFrente, miniatura: M.chico(M.nombres, 0.75, 0.5), detalle: 'Una tablilla por persona. Las que faltan, faltan' });
  const especial = { ...mueble, ...fijo, dureza: Infinity, suelta: {}, choca: true } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: LAPIDA, nombre: 'Piedra de los nombres', ...especial, arriba: '#8d9089', pisada: 'dura', modelo: M.lapida, giro: () => 0, ...con(LAPIDA) });
  r.bloque({ id: LIBRO, nombre: 'El libro de los perdidos', ...especial, modelo: M.libro, giro: () => 0, ...con(LIBRO) });
  r.bloque({ id: BIOMBO, nombre: 'Biombo pintado', ...especial, modelo: M.biombo, giro: rumboVentana, ...con(BIOMBO) });
  r.bloque({ id: BORRADA, nombre: 'La tablilla borrada', ...especial, modelo: M.borrada, giro: rumboFrente, ...con(BORRADA) });
  r.bloque({ id: TIMON, nombre: 'Timón del canal', ...especial, choca: false, modelo: M.timon, giro: () => 0, ...con(TIMON) });
  r.bloque({ id: CAÑO, nombre: 'Caño de caña', ...especial, choca: false, modelo: M.caño, vidrio: M.chorro, giro: () => 0, ...con(CAÑO) });
  r.bloque({ id: EMBARCADERO, nombre: 'Embarcadero de faroles', ...especial, modelo: M.embarcadero, giro: () => 0, ...con(EMBARCADERO) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: PAPEL, cantidad: 4, pide: { 'cerezos:tabla': 1, 'base:nubita': 1 } });
  receta({ da: LACA, cantidad: 3, pide: { 'cerezos:tabla': 3, 'jardin:baya': 1 } });
  receta({ da: `${LACA}-losa`, cantidad: 4, pide: { [LACA]: 2 } });
  receta({ da: ESCALERA, cantidad: 4, pide: { [LACA]: 3 } });
  receta({ da: TEJA, cantidad: 4, pide: { 'base:arcilla': 3, 'cerezos:tronco': 1 } });
  receta({ da: TECHO, cantidad: 6, pide: { [TEJA]: 3 } });
  receta({ da: `${TECHO}-losa`, cantidad: 4, pide: { [TEJA]: 2 } });
  receta({ da: ESTERA, cantidad: 4, pide: { 'cerezos:flores': 2, 'jardin:soplo': 1 } });
  receta({ da: PIEDRA, cantidad: 4, pide: { 'base:pizarra': 3, 'cerezos:flores': 1 } });
  receta({ da: ARENA, cantidad: 4, pide: { 'base:pizarra': 1, 'cerezos:flores': 1, 'base:arcilla': 1 } });
  receta({ da: CELOSIA, cantidad: 3, pide: { [PAPEL]: 1, 'cerezos:tabla': 2 } });
  receta({ da: FAROL, cantidad: 2, pide: { [PAPEL]: 1, 'base:lampara': 1 } });
  receta({ da: FRIO, cantidad: 1, pide: { [PIEDRA]: 3 } });
  receta({ da: PRENDIDO, cantidad: 1, pide: { [FRIO]: 1, 'base:lampara': 1 } });
  receta({ da: CINTAS, cantidad: 2, pide: { [PAPEL]: 2 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { [PAPEL]: 1, 'cerezos:flores': 2 } });
  receta({ da: NOMBRES, cantidad: 1, pide: { 'cerezos:tabla': 5 } });
}
