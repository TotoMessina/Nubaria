import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta } from '../../../motor/tipos';
import { rumboFrente } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const PARED = de('pared-seta'), PINTA = de('sombrero-crema'), BALDOSA = de('baldosa-turba'), MURO = de('muro-turba'), CERA = de('cera'), DORMIDO = de('hongo-dormido'), DESPIERTO = de('hongo-despierto'), FAROL = de('farol-seta'), ESTANDARTE = de('estandarte-espiral'),
  TROMPETA = de('trompeta'), TAMBOR = de('tambor'), TAMBORCITO = de('tamborcito'), CUADERNO = de('cuaderno'), CULTIVO = de('cultivo'), TINA = de('tina'), ALAMBIQUE = de('alambique'), SOPLO = de('soplo');
/** Los colores de sombrero, cada uno con su medio bloque para que la cúpula salga redonda. */
export const SOMBREROS = { rojo: de('sombrero-rojo'), violeta: de('sombrero-violeta'), miel: de('sombrero-miel'), verde: de('sombrero-verde') } as const;
export type Tinte = keyof typeof SOMBREROS;

/** Lo que se construye en la ciudad de los hongos: sombreros de colores, turba y cobre. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  r.bloque({ id: PARED, nombre: 'Pared de seta', arriba: '#efe4cb', lado: '#e2d4b6', textura: 'nieve', pisada: 'madera', dureza: 0.6, detalle: 'Pie de hongo prensado y encalado. Fresco en verano y tibio en invierno' });
  r.bloque({ id: BALDOSA, nombre: 'Baldosa de turba', arriba: '#8a7359', lado: '#7a654d', textura: 'ladrillo', pisada: 'dura', dureza: 0.8, detalle: 'Turba cocida. Para senderos y pisos' });
  r.bloque({ id: MURO, nombre: 'Muro de turba', arriba: '#6b5947', lado: '#62513f', textura: 'tierra', pisada: 'blanda', dureza: 0.7, detalle: 'Turba apisonada: no se desmorona aunque se cave al lado' });
  const TONOS: Record<Tinte, [nombre: string, arriba: DefBloque['arriba'], lado: DefBloque['arriba']]> = { rojo: ['rojo', '#b8402f', '#a53726'], violeta: ['violeta', '#7d5699', '#6e4a88'], miel: ['miel', '#d29a45', '#c18a39'], verde: ['verde agua', '#4d8f86', '#417d75'] };
  for (const [k, [nombre, arriba, lado]] of Object.entries(TONOS) as [Tinte, (typeof TONOS)[Tinte]][]) {
    const comun = { arriba, lado, textura: 'seta', pisada: 'blanda', dureza: 0.4, rebote: 0.85 } as const;
    r.bloque({ id: SOMBREROS[k], nombre: `Sombrero ${nombre}`, ...comun, detalle: 'Rebota, como todos los sombreros de hongo' });
    r.bloque({ id: `${SOMBREROS[k]}-losa`, nombre: `Medio sombrero ${nombre}`, ...comun, forma: { clase: 'losa' }, detalle: 'Para que las cúpulas salgan redondas' });
  }
  const pinta = { arriba: '#f1e8d2', lado: '#e8dcc2', textura: 'nieve', pisada: 'blanda', dureza: 0.4, rebote: 0.85 } as const;
  r.bloque({ id: PINTA, nombre: 'Pinta de sombrero', ...pinta, detalle: 'Lo claro de los sombreros de hongo' });
  r.bloque({ id: `${PINTA}-losa`, nombre: 'Media pinta de sombrero', ...pinta, forma: { clase: 'losa' } });
  const mueble = { arriba: '#a8845a', lado: '#7a5a3f', pisada: 'madera', dureza: 0.5 } as const, fijo = { colocable: false } as const;
  r.bloque({ id: FAROL, nombre: 'Farol de seta', ...mueble, arriba: '#ffe2a0', lado: '#c98f45', dureza: 0.2, brillo: 0.3, luz: { color: [0.56, 0.38, 0.17], radio: 8 }, modelo: M.farol, vidrio: M.luzFarol, giro: () => 0, miniatura: M.chico(M.farol, 0.45, 0.55), detalle: 'Se cuelga de un techo' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte de la espiral', ...mueble, arriba: '#5f4672', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.2, 0.1), detalle: 'Un oído, o un caracol. Va contra una pared' });
  r.bloque({ id: DORMIDO, nombre: 'Hongo dormido', ...mueble, arriba: '#5d7389', lado: '#46586e', pisada: 'blanda', dureza: 0.2, modelo: M.dormido, miniatura: M.chico(M.dormido, 0.45, 0.3), detalle: 'Azul apagado. Dicen que antes daban luz' });
  r.bloque({ id: DESPIERTO, nombre: 'Hongo despierto', ...mueble, arriba: '#c9f6ff', lado: '#4fb7d6', pisada: 'blanda', dureza: 0.2, brillo: 0.4, luz: { color: [0.3, 0.8, 1], radio: 10 }, modelo: M.despierto, vidrio: M.luzDespierto, miniatura: M.chico(M.despierto, 0.45, 0.3), detalle: 'Alumbra de azul y late muy despacio' });
  r.bloque({ id: TAMBORCITO, nombre: 'Tambor de mano', ...mueble, arriba: '#d8b98a', lado: '#8a4a33', choca: true, modelo: M.tamborcito, miniatura: M.chico(M.tamborcito, 0.36, 0.3), detalle: 'Se toca al usarlo', alUsar: usar[TAMBORCITO] });
  const obra = { ...mueble, ...fijo, suelta: { [PARED]: 1 }, choca: true } as const;
  r.bloque({ id: CULTIVO, nombre: 'Tronco de cultivo', ...obra, modelo: M.cultivo, giro: rumboFrente });
  r.bloque({ id: TINA, nombre: 'Tina de teñir', ...obra, modelo: M.tina, giro: rumboFrente });
  r.bloque({ id: ALAMBIQUE, nombre: 'Alambique de rocío', ...obra, luz: { color: [0.7, 0.4, 0.16], radio: 5 }, modelo: M.alambique, vidrio: M.brasas, giro: rumboFrente });
  const propio = { ...mueble, ...fijo, dureza: Infinity, suelta: {} } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: TROMPETA, nombre: 'Trompeta de escuchar', ...propio, arriba: '#d9ae58', lado: '#b5763f', modelo: M.trompeta, giro: rumboFrente, ...con(TROMPETA) });
  r.bloque({ id: TAMBOR, nombre: 'El tambor grande', ...propio, arriba: '#d8b98a', lado: '#8a4a33', choca: true, modelo: M.tambor, giro: () => 0, ...con(TAMBOR) });
  r.bloque({ id: CUADERNO, nombre: 'El cuaderno de los ruidos', ...propio, choca: true, modelo: M.cuaderno, giro: rumboFrente, ...con(CUADERNO) });
  r.bloque({ id: CERA, nombre: 'Tapia de cera', ...fijo, arriba: '#e8c76e', lado: '#dcb557', textura: 'hielo', dureza: Infinity, suelta: {}, ...con(CERA) });
  r.bloque({ id: SOPLO, nombre: 'La boca del aire', ...propio, arriba: '#bfe6f2', lado: '#5b5860', pisada: 'dura', choca: true, luz: { color: [0.35, 0.75, 0.9], radio: 9 }, modelo: M.soplo, vidrio: M.bruma, giro: () => 0, ...con(SOPLO) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: PARED, cantidad: 4, pide: { 'hongos:tallo': 2 } });
  receta({ da: BALDOSA, cantidad: 4, pide: { 'hongos:turba': 3 } });
  receta({ da: MURO, cantidad: 4, pide: { 'hongos:turba': 4 } });
  const TINTAS: Record<Tinte, string> = { rojo: 'jardin:baya', violeta: 'cuevas:cristal', miel: 'base:arcilla', verde: 'hongos:laminilla' };
  for (const [k, tinta] of Object.entries(TINTAS) as [Tinte, string][]) { receta({ da: SOMBREROS[k], cantidad: 4, pide: { 'hongos:sombrero': 4, [tinta]: 1 } }); receta({ da: `${SOMBREROS[k]}-losa`, cantidad: 4, pide: { [SOMBREROS[k]]: 2 } }); }
  receta({ da: PINTA, cantidad: 4, pide: { [PARED]: 2, 'hongos:sombrero': 2 } });
  receta({ da: `${PINTA}-losa`, cantidad: 4, pide: { [PINTA]: 2 } });
  receta({ da: FAROL, cantidad: 2, pide: { 'base:lampara': 1, 'hongos:sombrero': 1 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 2, 'hongos:tallo': 1 } });
  receta({ da: TAMBORCITO, cantidad: 1, pide: { 'base:tronco': 2, 'base:nubita': 1 } });
}
