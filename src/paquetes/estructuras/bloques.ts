import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { DefBloque, Vec3 } from '../../motor/tipos';
import { espada } from '../herramientas/modelos';
import { cofre } from '../cofres/modelos';
import { ARMADURAS } from '../supervivencia/modelos';
import { CASCO, ESPADA, MARTILLO } from './botin';
import { leer } from './mapas';
import * as M from './modelos';
import * as P from './plano';
import { formaDe, type Via } from './vias';

const FUEGO = [0.85, 0.5, 0.2] as Vec3;
export function registrar(r: Registro, abrir: DefBloque['alUsar'], prender: (j: Juego, pos: Vec3) => boolean, subirla: (j: Juego, pos: Vec3) => boolean): void {
  const def = (id: string, d: Omit<DefBloque, 'id'>) => r.bloque({ ...d, id: id as DefBloque['id'] });
  const piedra = { pisada: 'dura', pide: 1, dureza: 1.2 } as const, fijo = { colocable: false, dureza: Infinity } as const;

  /* Para construir: se pueden llevar. */
  def(P.LADRILLO, { ...piedra, nombre: 'Ladrillo de piedra', arriba: '#7b7d80', lado: '#74767a', textura: 'ladrillo', detalle: 'Pared de mazmorra' });
  def(P.MUSGO, { ...piedra, nombre: 'Ladrillo con musgo', arriba: '#6f7a5c', lado: '#69755a', textura: 'ladrillo', detalle: 'Ladrillo de piedra viejo y húmedo' });
  def(P.ROTO, { ...piedra, dureza: 0.6, nombre: 'Ladrillo rajado', arriba: '#68696b', lado: '#606164', textura: 'roca', detalle: 'Se rompe fácil: a veces hay algo detrás' });
  def(P.ARENISCA, { ...piedra, nombre: 'Arenisca dorada', arriba: '#d9bf86', lado: '#d3b678', textura: ['roca', 'ladrillo'], detalle: 'Pared de templo' });
  def(P.GLIFO, { ...piedra, nombre: 'Arenisca con signos', arriba: '#f0c766', lado: '#ffca5c', textura: 'laminas', brillo: 0.75, detalle: 'Los signos brillan un poco' });
  r.receta({ da: P.LADRILLO, cantidad: 4, pide: { 'base:pizarra': 5 } });
  r.receta({ da: P.ANTORCHA, cantidad: 4, pide: { 'base:tronco': 1, 'maquinas:carbon': 1 } });
  def(P.ANTORCHA, { nombre: 'Antorcha', arriba: '#ffb45a', lado: '#7d5a3a', dureza: 0.1, pisada: 'madera', brillo: 0.85, luz: { color: FUEGO, radio: 6.5 }, modelo: M.antorcha, miniatura: M.antorchaChica, detalle: 'Alumbra poco y barato. No espanta a los monstruos: para eso está la lámpara' });
  const vias = { dureza: 0.3, pisada: 'dura', giro: () => 0, alUsar: subirla, variante: (m, p) => { const a = r.num(P.RIEL), b = r.num(P.IMPULSOR), via: Via = (x, y, z) => { const n = m.get(x, y, z); return n === a || n === b; }; return formaDe(via, p); } } satisfies Partial<DefBloque>;
  def(P.RIEL, { ...vias, nombre: 'Riel', arriba: '#8b8f96', lado: '#7d5a3a', modelo: (v) => M.riel(v), detalle: 'Se une solo con los de al lado, dobla, y sube y baja de a un bloque. Va con una vagoneta' });
  def(P.IMPULSOR, { ...vias, nombre: 'Riel impulsor', arriba: '#f0c65a', lado: '#a8433a', brillo: 0.25, modelo: (v) => M.riel(v, '#f0c65a', '#a8433a'), detalle: 'Acelera a la vagoneta que pasa por encima, también cuesta arriba' });
  r.receta({ da: P.RIEL, cantidad: 16, pide: { 'maquinas:lingote-hierro': 6, 'base:tronco': 1 } });
  r.receta({ da: P.IMPULSOR, cantidad: 6, pide: { 'maquinas:lingote-hierro': 6, 'horizonte:oro': 1 } });
  r.receta({ da: P.VAGONETA, cantidad: 1, pide: { 'maquinas:lingote-hierro': 5 } });
  def(P.VAGONETA, { nombre: 'Vagoneta', arriba: '#6c7178', lado: '#5b5f66', dureza: 1, pide: 1, pisada: 'dura', choca: true, claro: true, modelo: () => M.vagoneta(), miniatura: () => M.vagoneta(false).scale(0.55, 0.55, 0.55).translate(0, -0.2, 0), detalle: 'Clic derecho sobre un riel para usarla. En el piso, queda cargada y de adorno' });
  def(P.REJA, { nombre: 'Reja', arriba: '#5b5f66', lado: '#484c52', dureza: 2, pide: 1, pisada: 'dura', choca: true, claro: true, cerca: true, modelo: M.reja, giro: () => 0, detalle: 'Se ve a través, pero no se pasa',
    variante: (m, [x, y, z]) => { const n = r.num(P.REJA); return m.get(x, y, z - 1) === n || m.get(x, y, z + 1) === n ? 1 : 0; } });

  /* De los lugares: se rompen, o no, pero no se llevan. */
  def(P.REFORZADO, { ...fijo, nombre: 'Piedra reforzada', arriba: '#4b4a58', lado: '#454452', textura: 'ladrillo', pisada: 'dura', detalle: 'No hay pico que la rompa' });
  def(P.REFORZADA, { ...fijo, nombre: 'Arenisca reforzada', arriba: '#8c6f42', lado: '#84683c', textura: 'ladrillo', pisada: 'dura', detalle: 'No hay pico que la rompa' });
  def(P.PUERTA, { ...fijo, nombre: 'Puerta de piedra', arriba: '#8a8577', lado: '#8f8a7c', textura: 'laminas', pisada: 'dura', detalle: 'No se rompe: hay que descubrir cómo se abre' });
  def(P.ESCOMBROS, { nombre: 'Escombros', arriba: '#7c7468', lado: '#6f685d', textura: 'tierra', pisada: 'dura', dureza: 0.5, colocable: false, suelta: { 'base:pizarra': 1 }, detalle: 'Un derrumbe. Se puede abrir paso' });
  def(P.TABLA_FLOJA, { nombre: 'Tabla floja', arriba: '#7d6248', lado: '#6d5540', textura: 'tablas', pisada: 'madera', dureza: 0.2, colocable: false, suelta: { 'base:tronco': 1 }, detalle: 'Está oscura y podrida: si te quedás encima, cede' });
  def(P.PISO_FLOJO, { nombre: 'Piso flojo', arriba: '#b39a68', lado: '#a68e5e', textura: 'tierra', pisada: 'dura', dureza: 0.3, colocable: false, suelta: {}, detalle: 'Si te quedás encima, se hunde' });
  def(P.TELARANA, { nombre: 'Telaraña', arriba: '#e8e9ec', lado: '#d6d8dc', dureza: 0.3, colocable: false, pisada: 'blanda', modelo: M.telarana, suelta: { 'base:nubita': 1 }, detalle: 'Frena a quien la cruza, y también una caída' });
  def(P.PUNTAS, { nombre: 'Puntas', arriba: '#a9afb7', lado: '#4b4e54', dureza: 0.8, pide: 1, colocable: false, pisada: 'dura', modelo: M.puntas, giro: () => 0, suelta: { 'maquinas:hierro': 1 }, detalle: 'Lastiman a quien las pisa' });
  def(P.PLACA, { nombre: 'Placa vieja', arriba: '#8d8f92', lado: '#6b6d70', dureza: 0.4, colocable: false, pisada: 'dura', modelo: M.placa, giro: () => 0, suelta: { 'base:pizarra': 1 }, detalle: 'Al pisarla se dispara una trampa. Se puede saltar o romper' });
  def(P.LANZADOR, { nombre: 'Lanzaflechas', arriba: '#77797c', lado: '#54565a', textura: 'surcos', dureza: 1.6, pide: 1, colocable: false, pisada: 'dura', suelta: { 'supervivencia:flecha': 6 }, detalle: 'Tira flechas. Si lo rompés, te quedás con las que tenía' });
  def(P.GENERADOR, { nombre: 'Generador de monstruos', arriba: '#4a4e56', lado: '#ff8a4a', dureza: 2.4, colocable: false, pisada: 'dura', brillo: 0.5, luz: { color: [0.8, 0.3, 0.12], radio: 4 }, choca: true, claro: true, modelo: M.generador, giro: () => 0, suelta: { 'maquinas:hierro': 2 }, detalle: 'Hace aparecer monstruos. Rompelo, o ponele una lámpara al lado para frenarlo' });
  def(P.HUESOS, { nombre: 'Huesos', arriba: '#d9d2bd', lado: '#c4bca4', dureza: 0.2, colocable: false, pisada: 'blanda', modelo: M.huesos, suelta: {}, detalle: 'De alguien que llegó antes' });
  def(P.SARCOFAGO, { ...fijo, nombre: 'Sarcófago', arriba: '#e0bd63', lado: '#c9a45a', pisada: 'dura', choca: true, claro: true, modelo: M.sarcofago, giro: () => 0 });
  def(P.PEBETERO, { ...fijo, nombre: 'Pebetero apagado', arriba: '#b08a4a', lado: '#8d6d38', pisada: 'dura', modelo: () => M.pebetero(false), alUsar: prender, detalle: 'Clic derecho para prenderlo. El orden importa: mirá la pared de atrás' });
  def(P.ENCENDIDO, { ...fijo, nombre: 'Pebetero', arriba: '#ffb45a', lado: '#b08a4a', pisada: 'dura', brillo: 0.8, luz: { color: FUEGO, radio: 7 }, modelo: () => M.pebetero(true) });
  for (const [id, nombre, madera, metal, gema, luz] of [
    [P.COFRE, 'Cofre viejo', '#7a5236', '#8b8f96', '#d9d2bd', 0], [P.COFRE_BUENO, 'Cofre de hierro', '#4d535b', '#c3cad0', '#7fd8cc', 0], [P.COFRE_TESORO, 'Cofre del tesoro', '#6a2f3a', '#ffd45c', '#ff7d61', 6],
  ] as const) def(id, { ...fijo, nombre, arriba: madera, lado: metal, pisada: 'madera', modelo: () => cofre(madera, metal, gema), alUsar: abrir, ...(luz ? { luz: { color: [0.7, 0.5, 0.2] as Vec3, radio: luz } } : {}) });

  def(P.MAPA, { nombre: 'Mapa del tesoro', arriba: '#e6d3a3', lado: '#c8412f', utensilio: true, miniatura: M.mapa, enMano: (j) => leer(j), detalle: 'Clic derecho: marca en tu mapa la mina, el templo o la mazmorra más cercana que no encontraste' });
  for (const [id, nombre, gema, metal] of [['mina', 'Trofeo del gólem', '#b98cff', '#8b8f96'], ['abandonada', 'Trofeo del capataz', '#ff9a3c', '#8d6d38'], ['templo', 'Trofeo del faraón', '#4f9be0', '#f2c84f'], ['mazmorra', 'Trofeo del Guardián', '#ff5a7a', '#6b5a8f'], ['fortaleza', 'Trofeo de la fragua', '#ff8a2a', '#4a4446']] as const)
    def(P.trofeo(id), { nombre, arriba: gema, lado: metal, dureza: 0.6, pisada: 'dura', choca: true, claro: true, brillo: 0.3, modelo: () => M.trofeo(gema, metal), detalle: 'De adorno. Lo deja un jefe la primera vez que vuelve y lo vencés' });

  for (const [id, girada] of [[P.VALVULA, false], [P.GIRADA, true]] as const)
    def(id, { ...fijo, nombre: girada ? 'Válvula girada' : 'Válvula', arriba: girada ? '#7d8288' : '#d8432f', lado: '#4b4e54', pisada: 'dura', choca: true, claro: true, giro: () => 0, modelo: () => M.valvula(girada), ...(girada ? {} : { brillo: 0.3 }), detalle: girada ? 'Ya está cerrada' : 'Clic derecho para girarla: corta la lava que traba la puerta de la fragua' });

  /* Los premios. */
  def(ESPADA, { nombre: 'Espada del Guardián', arriba: '#b98cff', lado: '#4b3a6b', detalle: 'La que más fuerte pega. Sólo la tiene el Guardián de cada mazmorra', herramienta: { golpe: { dano: 5, empuje: 1.4 }, usos: 1200, modelo: () => espada('#b98cff', '#3a3148', '#e6d4ff') } });
  def(MARTILLO, { nombre: 'Martillo de la fragua', arriba: '#ff8a2a', lado: '#4a4446', detalle: 'Pica la piedra como ninguno, y pegando manda lejos a varios juntos. Sólo lo tiene el Maestro de la fragua', herramienta: { nivel: 4, pica: { dura: 4.6, cristal: 3.4 }, barrido: 3, golpe: { dano: 4, empuje: 2 }, usos: 1600, modelo: M.martillo } });
  def(CASCO, { nombre: 'Casco del faraón', arriba: '#f2c84f', lado: '#3f6fa8', colocable: false, detalle: 'Puesto, ataja el 16 % de cada golpe. Sólo está en los templos', miniatura: () => ARMADURAS.cabeza('#f2c84f', '#3f6fa8'), equipo: { lugar: 'cabeza', defensa: 4, usos: 500 } });
}
