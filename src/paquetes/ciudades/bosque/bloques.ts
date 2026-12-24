import type { Mundo } from '../../../motor/mundo';
import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta, Vec3 } from '../../../motor/tipos';
import { rumboFrente } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const TABLILLA = de('tablilla'), TEJA = de('teja-hoja'), TECHO = de('techo-hoja'), SECA = de('fronda-seca'), SOGA = de('soga'), FAROL = de('farol-flor'), ESTANDARTE = de('estandarte-hoja'), SAVIA = de('madera-savia'), NUDO = de('nudo'),
  CAMPANILLA = de('campanilla'), RAICES = de('raices'), CORTE = de('corte'), ANILLOS = de('anillos'), HIERBAS = de('hierbas'), TALLA = de('talla'), PANAL = de('panal'), BROTE = de('brote'), LIANA = de('liana'), PANO = de('pano-verde');

/** Se une con otra baranda, con un poste o con una pared. */
const uniones = (m: Mundo, [x, y, z]: Vec3, yo: number): number => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).reduce((n, [a, b], i) => n | (m.get(x + a, y, z + b) === yo || m.cubo(x + a, y, z + b) ? 1 << i : 0), 0);

/** Lo que se construye en las copas: madera clara, soga y tejas que parecen hojas. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  const madera = { arriba: '#b88f58', lado: '#ab834e', pisada: 'madera' } as const, hoja = { arriba: '#4f6d33', lado: '#48642f', pisada: 'madera' } as const;
  r.bloque({ id: TABLILLA, nombre: 'Tablilla clara', ...madera, textura: 'tablas', dureza: 0.7, detalle: 'Madera de ramas caídas, liviana para construir en altura' });
  r.bloque({ id: TEJA, nombre: 'Tejas de hoja', ...hoja, textura: 'ladrillo', dureza: 0.6 });
  for (let k = 0; k < 4; k++) r.bloque({
    id: k ? `${TECHO}-${k}` : TECHO, nombre: 'Techo de hojas', ...hoja, textura: 'ladrillo', dureza: 0.6, forma: { clase: 'techo', rumbo: k },
    ...(k ? { colocable: false, suelta: { [TECHO]: 1 } } : { detalle: 'Baja hacia vos, y en las esquinas dobla solo', alColocar: (j) => { const x = Math.sin(j.jugador.yaw), z = -Math.cos(j.jugador.yaw), n = Math.abs(z) > Math.abs(x) ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3; return r.num(n ? `${TECHO}-${n}` : TECHO); } }),
  });
  r.bloque({ id: `${TECHO}-losa`, nombre: 'Punta de techo de hojas', ...hoja, textura: 'ladrillo', dureza: 0.6, forma: { clase: 'losa' } });
  r.bloque({ id: SECA, nombre: 'Hojas secas', arriba: '#b3622a', lado: '#a05324', textura: 'hojas', follaje: 'hojas', amortigua: 0.6, dureza: 0.2, pisada: 'blanda', detalle: 'Del árbol grande. Crujen' });
  r.bloque({ id: SAVIA, nombre: 'Madera con savia', arriba: '#ffcf6a', lado: '#e8a848', textura: ['anillos', 'corteza'], pisada: 'madera', dureza: 0.9, brillo: 0.35, luz: { color: [0.95, 0.66, 0.28], radio: 9 }, detalle: 'Alumbra despacio, como si respirara' });
  r.bloque({ id: PANO, nombre: 'Paño verde', arriba: '#5d8748', lado: '#4f7a3f', textura: 'lana', pisada: 'blanda', dureza: 0.3 });
  const mueble = { ...madera, dureza: 0.5 } as const, fijo = { colocable: false } as const, luz = { color: [0.72, 0.5, 0.25] as Vec3, radio: 9 };
  r.bloque({ id: SOGA, nombre: 'Baranda de soga', ...mueble, dureza: 0.3, choca: true, claro: true, cerca: true, modelo: M.soga, variante: (m, p) => uniones(m, p, r.num(SOGA)), giro: () => 0, miniatura: M.chico(() => M.soga(3), 0.3, 0.45), detalle: 'Se une sola con la de al lado. Para no caerse' });
  r.bloque({ id: FAROL, nombre: 'Farol de flor', ...mueble, arriba: '#ffc46a', lado: '#e58a4a', dureza: 0.2, brillo: 0.3, luz, modelo: M.farolFlor, vidrio: M.luzFlor, giro: () => 0, miniatura: M.chico(M.farolFlor, 0.42, 0.5), detalle: 'Se cuelga de un techo o de una rama' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte del bosque', ...mueble, arriba: '#4f7a3f', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.2, 0.1), detalle: 'Una hoja dorada. Va contra una pared' });
  r.bloque({ id: LIANA, nombre: 'Enredadera colgante', ...mueble, arriba: '#5f8a45', lado: '#3f6233', pisada: 'blanda', dureza: 0.1, modelo: M.liana, miniatura: M.chico(M.liana, 0.32, 0.55), detalle: 'Cuelga de lo que tenga arriba' });
  r.bloque({ id: BROTE, nombre: 'Brote del Abuelo', ...mueble, arriba: '#b5d66a', lado: '#86b84f', dureza: 0.3, brillo: 0.3, luz: { color: [0.62, 0.95, 0.42], radio: 12 }, modelo: M.brote, vidrio: M.luzBrote, miniatura: M.chico(M.brote, 0.36, 0.5), detalle: 'Un hijo del árbol grande. Alumbra de verde' });
  r.bloque({ id: HIERBAS, nombre: 'Caldero de hierbas', ...mueble, ...fijo, suelta: { [TABLILLA]: 1 }, choca: true, luz: { color: [0.7, 0.4, 0.16], radio: 6 }, modelo: M.hierbas, vidrio: M.brasitas });
  r.bloque({ id: TALLA, nombre: 'Banco de tallar', ...mueble, ...fijo, suelta: { [TABLILLA]: 2 }, choca: true, modelo: M.talla, giro: rumboFrente });
  r.bloque({ id: PANAL, nombre: 'Colmena de paja', ...mueble, ...fijo, suelta: { [TABLILLA]: 1 }, choca: true, modelo: M.panal, giro: rumboFrente });
  const propio = { ...madera, ...fijo, dureza: Infinity, suelta: {} } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: NUDO, nombre: 'Nudo con savia', ...propio, luz: { color: [0.8, 0.55, 0.2], radio: 6 }, modelo: M.nudo, vidrio: M.gota, giro: rumboFrente, ...con(NUDO) });
  r.bloque({ id: CAMPANILLA, nombre: 'Campanilla de viento', ...propio, modelo: M.campanilla, giro: () => 0, ...con(CAMPANILLA) });
  r.bloque({ id: RAICES, nombre: 'Raíces trenzadas', ...propio, arriba: '#7f6244', lado: '#6b5238', choca: true, claro: true, modelo: M.raices, giro: () => 0, ...con(RAICES) });
  r.bloque({ id: CORTE, nombre: 'La raíz cortada', ...propio, choca: true, luz: { color: [0.9, 0.62, 0.26], radio: 10 }, modelo: M.corte, vidrio: M.luzCorte, giro: () => 0, ...con(CORTE) });
  r.bloque({ id: ANILLOS, nombre: 'Mesa de los años', ...propio, choca: true, modelo: M.anillos, giro: rumboFrente, ...con(ANILLOS) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: TABLILLA, cantidad: 4, pide: { 'base:tronco': 1, 'base:fronda': 1 } });
  receta({ da: TEJA, cantidad: 4, pide: { 'base:fronda': 3, 'base:tabla': 2 } });
  receta({ da: TECHO, cantidad: 6, pide: { [TEJA]: 3 } });
  receta({ da: `${TECHO}-losa`, cantidad: 4, pide: { [TEJA]: 2 } });
  receta({ da: SOGA, cantidad: 4, pide: { 'base:tronco': 1, 'base:nubita': 1 } });
  receta({ da: FAROL, cantidad: 2, pide: { 'base:lampara': 1, 'base:fronda': 2 } });
  receta({ da: PANO, cantidad: 2, pide: { 'base:nubita': 2, 'base:fronda': 1 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { [PANO]: 2, [TABLILLA]: 1 } });
  receta({ da: LIANA, cantidad: 3, pide: { 'base:fronda': 2 } });
}
