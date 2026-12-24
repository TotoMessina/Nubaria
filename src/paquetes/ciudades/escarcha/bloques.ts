import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta } from '../../../motor/tipos';
import { rumboFrente } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const SILLAR = de('sillar'), VIGA = de('viga'), TABLON = de('tablon'), TEJA = de('teja-norte'), TECHO = de('techo-norte'), PANO = de('pano-azul'), ESTANDARTE = de('estandarte-norte'), REMATE = de('remate-norte'),
  RUNA = de('runa'), COPA = de('fuego-eterno'), BRASA = de('brasa'), FOGON = de('fogon'), YUNQUE = de('yunque'), TELAR = de('telar'), SECADERO = de('secadero'), TRONO = de('trono'), CAMPANA = de('campana'), REJA = de('reja'), LENTE = de('lente'), ATRIL = de('atril'), PIEL = de('piel');

/** Lo que se construye con piedra, madera oscura y pizarra azul. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  const piedra = { arriba: '#94969a', lado: '#8a8d92', pisada: 'dura', pide: 1 } as const, madera = { arriba: '#6d5038', lado: '#5f4430', pisada: 'madera' } as const, pizarra = { arriba: '#50565f', lado: '#484e58', pisada: 'dura', pide: 1 } as const;
  r.bloque({ id: SILLAR, nombre: 'Sillar del norte', ...piedra, textura: 'ladrillo', dureza: 1.4, detalle: 'Piedra cortada a mano, para murallas y zócalos' });
  r.bloque({ id: VIGA, nombre: 'Viga oscura', ...madera, textura: ['anillos', 'corteza'], dureza: 0.9, detalle: 'Madera ahumada, que no se pudre con la nieve' });
  r.bloque({ id: TABLON, nombre: 'Tablón oscuro', ...madera, arriba: '#7a5a3e', lado: '#73543a', textura: 'tablas', dureza: 0.8 });
  r.bloque({ id: TEJA, nombre: 'Pizarra de techo', ...pizarra, textura: 'ladrillo', dureza: 0.9 });
  for (let k = 0; k < 4; k++) r.bloque({
    id: k ? `${TECHO}-${k}` : TECHO, nombre: 'Techo de pizarra', ...pizarra, textura: 'ladrillo', dureza: 0.8, forma: { clase: 'techo', rumbo: k },
    ...(k ? { colocable: false, suelta: { [TECHO]: 1 } } : { detalle: 'Baja hacia vos, y en las esquinas dobla solo', alColocar: (j) => { const x = Math.sin(j.jugador.yaw), z = -Math.cos(j.jugador.yaw), n = Math.abs(z) > Math.abs(x) ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3; return r.num(n ? `${TECHO}-${n}` : TECHO); } }),
  });
  r.bloque({ id: `${TECHO}-losa`, nombre: 'Cumbrera de pizarra', ...pizarra, textura: 'ladrillo', dureza: 0.8, forma: { clase: 'losa' } });
  r.bloque({ id: PANO, nombre: 'Paño azul', arriba: '#35588a', lado: '#2f4f7a', textura: 'lana', pisada: 'blanda', dureza: 0.3 });
  const mueble = { ...madera, dureza: 0.5 } as const, fijo = { colocable: false } as const;
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte del norte', ...mueble, arriba: '#35588a', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.2, 0.1), detalle: 'Un fuego sobre un copo de nieve. Va contra una pared' });
  r.bloque({ id: REMATE, nombre: 'Remate tallado', ...mueble, modelo: M.remate, giro: (m, [x, y, z]) => (m.solido(x + 1, y - 1, z) || m.solido(x - 1, y - 1, z) ? Math.PI / 2 : 0), miniatura: M.chico(M.remate, 0.2, 0), detalle: 'Para la punta de un techo' });
  r.bloque({ id: PIEL, nombre: 'Alfombra de piel', ...mueble, arriba: '#d9cdb8', lado: '#b9ab94', pisada: 'blanda', dureza: 0.2, modelo: M.piso, miniatura: M.chico(M.piso, 0.34, 0) });
  r.bloque({ id: FOGON, nombre: 'Fogón largo', ...piedra, dureza: 0.9, choca: true, luz: { color: [0.8, 0.42, 0.16], radio: 9 }, modelo: M.fogon, vidrio: M.llamasLargas, giro: (m, [x, y, z]) => { const n = r.num(FOGON); return m.get(x + 1, y, z) === n || m.get(x - 1, y, z) === n ? Math.PI / 2 : 0; }, miniatura: M.chico(M.fogon, 0.3, 0.1), detalle: 'Varios seguidos hacen un fuego largo' });
  r.bloque({ id: BRASA, nombre: 'Brasa eterna', ...piedra, arriba: '#ffb347', dureza: 0.4, brillo: 0.4, luz: { color: [1, 0.62, 0.26], radio: 13 }, modelo: M.brasa, vidrio: M.llamita, giro: () => 0, miniatura: M.brasaChica, detalle: 'Del fuego que no se apaga. Da mucha luz, y calienta como un hogar' });
  r.bloque({ id: YUNQUE, nombre: 'Yunque', ...mueble, ...piedra, ...fijo, choca: true, dureza: 1, suelta: { [VIGA]: 1 }, modelo: M.yunque });
  r.bloque({ id: TELAR, nombre: 'Telar', ...mueble, ...fijo, suelta: { [TABLON]: 2 }, choca: true, modelo: M.telar, giro: rumboFrente });
  r.bloque({ id: SECADERO, nombre: 'Secadero de pescado', ...mueble, ...fijo, suelta: { [TABLON]: 1 }, choca: true, modelo: M.secadero, giro: () => 0 });
  r.bloque({ id: TRONO, nombre: 'Sillón de la guardiana', ...mueble, ...fijo, suelta: { [VIGA]: 2 }, choca: true, modelo: M.trono, giro: rumboFrente });
  const propio = { ...piedra, ...fijo, dureza: Infinity, suelta: {}, choca: true } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: ATRIL, nombre: 'Libro de la vigilia', ...propio, ...madera, modelo: M.atril, giro: rumboFrente, ...con(ATRIL) });
  r.bloque({ id: RUNA, nombre: 'Piedra grabada', ...propio, modelo: M.runa, ...con(RUNA), luz: { color: [0.16, 0.3, 0.45], radio: 4 }, giro: rumboLibre });
  r.bloque({ id: COPA, nombre: 'El fuego que no se apaga', ...propio, luz: { color: [1, 0.58, 0.24], radio: 16 }, modelo: M.copa, vidrio: M.llamas, giro: () => 0, ...con(COPA) });
  r.bloque({ id: CAMPANA, nombre: 'Campana de la vigilia', ...propio, choca: false, modelo: M.campana, giro: () => 0, ...con(CAMPANA) });
  r.bloque({ id: REJA, nombre: 'Reja cerrada', ...propio, arriba: '#555b63', lado: '#3f444b', claro: true, modelo: M.reja, giro: (m, [x, y, z]) => (m.cubo(x + 1, y, z) && m.cubo(x - 1, y, z) ? 0 : Math.PI / 2), ...con(REJA) });
  r.bloque({ id: LENTE, nombre: 'Lente partida', ...propio, luz: { color: [0.9, 0.66, 0.36], radio: 9 }, modelo: M.lente, vidrio: M.luzLente, giro: () => 0, ...con(LENTE) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: SILLAR, cantidad: 4, pide: { 'base:pizarra': 4, 'escarcha:nieve': 1 } });
  receta({ da: VIGA, cantidad: 2, pide: { 'base:tronco': 2, 'base:pizarra': 1, 'escarcha:nieve': 1 } });
  receta({ da: TABLON, cantidad: 4, pide: { [VIGA]: 1 } });
  receta({ da: TEJA, cantidad: 4, pide: { 'base:pizarra': 4, 'escarcha:hielo': 1 } });
  receta({ da: TECHO, cantidad: 6, pide: { [TEJA]: 3 } });
  receta({ da: `${TECHO}-losa`, cantidad: 4, pide: { [TEJA]: 2 } });
  receta({ da: PANO, cantidad: 2, pide: { 'base:nubita': 2, 'escarcha:hielo': 1 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { [PANO]: 2, [TABLON]: 1 } });
  receta({ da: REMATE, cantidad: 2, pide: { [VIGA]: 2 } });
  receta({ da: PIEL, cantidad: 1, pide: { 'altura:vellon': 1 } });
  receta({ da: FOGON, cantidad: 2, pide: { [SILLAR]: 3, 'base:tronco': 2 } });
}
/** De frente a donde haya más lugar para pararse a leer. */
const rumboLibre: NonNullable<DefBloque['giro']> = (m, [x, y, z]) => {
  let mejor = 0, puntos = -1;
  ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).forEach(([a, b], i) => { let n = 0; for (let k = 1; k < 5 && !m.solido(x + a * k, y, z + b * k); k++) n++; if (n > puntos) { puntos = n; mejor = i; } });
  return mejor * Math.PI / 2;
};
