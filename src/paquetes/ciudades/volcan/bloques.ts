import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta } from '../../../motor/tipos';
import { rumboDe } from '../../formas';
import { rumboFrente } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const LADRILLO = de('ladrillo-negro'), LOSETA = de('basalto-pulido'), COBRE = de('chapa-cobre'), VIGA = de('viga-hierro'), REJILLA = de('rejilla'), FAROL = de('farol-fragua'), ESTANDARTE = de('estandarte-rueda'), ENGRANAJE = de('engranaje'), FRIO = de('pebetero-frio'), PEBETERO = de('pebetero'),
  MARTILLO = de('martillo-pilon'), FUELLE = de('fuelle'), TORNO = de('torno'), PRENSA = de('prensa'), CRISOL = de('crisol'), EJE = de('eje'), MAYOR = de('rueda-mayor'), ESCALERA = de('escalera-basalto'), PUERTA = de('puerta-moldes'), MOLDE = de('molde'), LIBRO = de('libro-pedidos');
/** Las cuatro máquinas que tienen placa, en el orden en que se cuentan. */
export const MAQUINAS = [MARTILLO, FUELLE, TORNO, PRENSA] as const;

/** Lo que se construye en la ciudad del volcán: ladrillo de basalto, chapa de cobre y hierro. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  const duro = { pisada: 'dura', dureza: 1 } as const;
  r.bloque({ id: LADRILLO, nombre: 'Ladrillo de basalto', arriba: '#4b464a', lado: '#433e43', textura: 'ladrillo', ...duro, detalle: 'Negro y pesado. Guarda el calor toda la noche' });
  r.bloque({ id: LOSETA, nombre: 'Basalto pulido', arriba: '#68646a', lado: '#5a565c', textura: 'arenisca', ...duro, detalle: 'Para pisos y veredas' });
  for (let k = 0; k < 4; k++) r.bloque({ id: k ? `${ESCALERA}-${k}` : ESCALERA, nombre: 'Escalera de basalto', arriba: '#68646a', lado: '#5a565c', textura: 'arenisca', ...duro, forma: { clase: 'escalera', rumbo: k },
    ...(k ? { colocable: false, suelta: { [ESCALERA]: 1 } } : { detalle: 'Sube hacia donde mirás, y se camina sin saltar', alColocar: (j) => { const n = rumboDe(j.jugador.yaw); return r.num(n ? `${ESCALERA}-${n}` : ESCALERA); } }) });
  const chapa = { arriba: '#b06a45', lado: '#9c5b3b', textura: 'tablas', ...duro, dureza: 0.8 } as const;
  r.bloque({ id: COBRE, nombre: 'Chapa de cobre', ...chapa, detalle: 'Remachada en tiras, para techos' });
  r.bloque({ id: `${COBRE}-losa`, nombre: 'Media chapa de cobre', ...chapa, forma: { clase: 'losa' }, detalle: 'Para redondear un techo' });
  r.bloque({ id: VIGA, nombre: 'Viga de hierro', arriba: '#6a6d74', lado: '#585b62', textura: 'liso', ...duro, dureza: 1.2, detalle: 'No se dobla. Bueno, se dobla poco' });
  const mueble = { arriba: '#6a6d74', lado: '#4c4e54', pisada: 'dura', dureza: 0.5 } as const, fijo = { colocable: false } as const;
  r.bloque({ id: REJILLA, nombre: 'Rejilla de hierro', ...mueble, choca: true, modelo: M.rejilla, giro: () => 0, miniatura: M.chico(M.rejilla, 0.42, 0.85), detalle: 'Se camina por arriba y se ve lo de abajo. Ideal para no caerse en la lava' });
  r.bloque({ id: FAROL, nombre: 'Farol de fragua', ...mueble, arriba: '#ff9a3c', lado: '#9c5b3b', dureza: 0.2, brillo: 0.3, luz: { color: [0.72, 0.36, 0.13], radio: 8 }, modelo: M.farol, vidrio: M.luzFarol, giro: () => 0, miniatura: M.chico(M.farol, 0.5, 0.52), detalle: 'Se cuelga de un techo' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte de la rueda', ...mueble, arriba: '#2b2527', pisada: 'madera', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.2, 0.1), detalle: 'Una llama adentro de una rueda. Va contra una pared' });
  r.bloque({ id: ENGRANAJE, nombre: 'Engranaje de bronce', ...mueble, arriba: '#c2914a', lado: '#a87a3a', dureza: 0.3, modelo: M.engranaje, giro: rumboFrente, miniatura: M.chico(M.engranaje, 0.45, 0.5), detalle: 'De adorno. Va contra una pared' });
  r.bloque({ id: MAYOR, nombre: 'La rueda de la entrada', ...mueble, ...fijo, arriba: '#b8693f', suelta: { [ENGRANAJE]: 1 }, modelo: M.mayor, giro: rumboFrente });
  r.bloque({ id: FRIO, nombre: 'Pebetero frío', ...mueble, choca: true, modelo: M.frio, giro: () => 0, miniatura: M.chico(M.frio, 0.42, 0.4), detalle: 'Un cuenco de hierro lleno de ceniza vieja' });
  r.bloque({ id: PEBETERO, nombre: 'Pebetero encendido', ...mueble, arriba: '#ff9a3c', choca: true, brillo: 0.4, luz: { color: [0.95, 0.46, 0.16], radio: 10 }, modelo: M.pebetero, vidrio: M.llama, giro: () => 0, miniatura: M.chico(M.pebetero, 0.4, 0.45), detalle: 'Hierro fundido que no termina de enfriarse. Alumbra y calienta' });
  const maquina = { ...mueble, ...fijo, dureza: Infinity, suelta: {}, choca: true } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: MARTILLO, nombre: 'El martillo pilón', ...maquina, modelo: M.martillo, vidrio: M.pieza_, giro: rumboFrente, ...con(MARTILLO) });
  r.bloque({ id: FUELLE, nombre: 'El fuelle grande', ...maquina, modelo: M.fuelle, giro: rumboFrente, ...con(FUELLE) });
  r.bloque({ id: TORNO, nombre: 'El torno', ...maquina, modelo: M.torno_, giro: rumboFrente, ...con(TORNO) });
  r.bloque({ id: PRENSA, nombre: 'La prensa', ...maquina, modelo: M.prensa, giro: rumboFrente, ...con(PRENSA) });
  r.bloque({ id: CRISOL, nombre: 'Crisol', ...mueble, ...fijo, suelta: { [VIGA]: 1 }, choca: true, luz: { color: [0.95, 0.42, 0.14], radio: 7 }, modelo: M.crisol, vidrio: M.metal, giro: rumboFrente });
  r.bloque({ id: EJE, nombre: 'Eje de engranaje', ...maquina, choca: false, modelo: M.eje, giro: rumboFrente, ...con(EJE) });
  r.bloque({ id: PUERTA, nombre: 'Puerta de los moldes', ...fijo, arriba: '#70747b', lado: '#5d6168', textura: 'tablas', pisada: 'dura', dureza: Infinity, suelta: {}, ...con(PUERTA) });
  r.bloque({ id: MOLDE, nombre: 'El molde número seis', ...maquina, modelo: M.molde, giro: rumboFrente, ...con(MOLDE) });
  r.bloque({ id: LIBRO, nombre: 'El libro de pedidos', ...maquina, modelo: M.libro, giro: rumboFrente, ...con(LIBRO) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: LADRILLO, cantidad: 4, pide: { 'volcan:basalto': 3 } });
  receta({ da: LOSETA, cantidad: 4, pide: { 'volcan:basalto': 2, 'volcan:ceniza': 1 } });
  receta({ da: ESCALERA, cantidad: 4, pide: { [LOSETA]: 3 } });
  receta({ da: COBRE, cantidad: 6, pide: { 'maquinas:cobre': 2 } });
  receta({ da: `${COBRE}-losa`, cantidad: 4, pide: { [COBRE]: 2 } });
  receta({ da: VIGA, cantidad: 4, pide: { 'maquinas:hierro': 1 } });
  receta({ da: REJILLA, cantidad: 4, pide: { [VIGA]: 2 } });
  receta({ da: FAROL, cantidad: 2, pide: { 'base:lampara': 1, 'maquinas:cobre': 1 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 2, 'maquinas:cobre': 1 } });
  receta({ da: ENGRANAJE, cantidad: 1, pide: { 'maquinas:cobre': 2 } });
  receta({ da: FRIO, cantidad: 1, pide: { [VIGA]: 3 } });
}
