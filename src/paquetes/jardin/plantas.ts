import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color } from '../../motor/tipos';
import { calabaza, frutilla, frutoCalabaza, frutoFrutilla, frutoMaiz, frutoSandia, frutoTomate, maiz, sandia, tomate } from './hibridas';
import { baya, frutoBaya, frutoNabo, frutoPapa, frutoSoplo, frutoTrigo, nabo, papa, papaBrotada, soplo, trigo, type Dibujo, type Fruto } from './modelos';

export interface DefPlanta {
  id: string;
  nombre: string;
  fruto: string;
  hoja: Color;
  color: Color;
  dibujo: Dibujo;
  /** El fruto ya cosechado. */
  miniatura: Fruto;
  /** Si no está, tres semillas del color del fruto. */
  semilla?: Fruto;
  detalle: string;
  /** Segundos por etapa en condiciones normales. */
  tarda: number;
  /** Bioma → cuántas silvestres por isla. En el suelo de esos biomas crece mejor. */
  silvestre: Record<string, number>;
  /** Sólo se siembra en tierra labrada, y sin agua casi no crece. Al cosecharla vuelve a empezar de brote. */
  labrada?: boolean;
  /** Bioma → probabilidad de encontrar su semilla al labrar; '*' es cualquier otro. */
  aparece?: Record<string, number>;
  /** Nace sola entre estas dos, si maduran al lado de un hueco de tierra labrada. */
  cruza?: readonly [string, string];
  /** Qué hace el fruto. Devolvé false si no se gasta. */
  usar(juego: Juego): boolean;
}

/** Cura medios corazones. Con la vida llena, sólo se come con hambre. */
export function comer(juego: Juego, puntos: number): boolean {
  if (juego.salud.vida === juego.salud.max && !juego.jugador.conHambre) { juego.avisar('Ahora no tenés hambre.', 1500); return false; }
  juego.curar(puntos + juego.dotes.comida);
  sonar({ tono: 420, hasta: 640, dura: 0.12, onda: 'triangle' });
  sonar({ tono: 640, hasta: 860, dura: 0.16, onda: 'triangle', demora: 0.12 });
  if (juego.jugador.conHambre) juego.render.gesto('come');
  juego.eventos.emitir('jugador:come', { puntos });
  return true;
}

export const plantas: DefPlanta[] = [
  {
    id: 'baya', nombre: 'arándano', fruto: 'Arándano', hoja: '#8fb35a', color: '#5468c4', dibujo: baya, miniatura: frutoBaya, detalle: 'Se come: cura un corazón y medio', tarda: 45,
    silvestre: { bosque: 4, hongos: 3, selva: 4 }, usar: (j) => comer(j, 3),
  },
  {
    id: 'nabo', nombre: 'zanahoria', fruto: 'Zanahoria', hoja: '#6fa052', color: '#ff8433', dibujo: nabo, miniatura: frutoNabo, detalle: 'Se come: cura tres corazones', tarda: 80,
    silvestre: { escarcha: 4, canon: 2 }, usar: (j) => comer(j, 6),
  },
  {
    id: 'soplo', nombre: 'diente de león', fruto: 'Diente de león', hoja: '#7fa04c', color: '#ffd84a', dibujo: soplo, miniatura: frutoSoplo, detalle: 'Clic derecho: la soplás y te lanza hacia arriba', tarda: 60,
    silvestre: { prisma: 4, bosque: 1, sabana: 3, palmares: 2 },
    usar(j) {
      j.jugador.empujar([0, 16, 0]);
      const [x, y, z] = j.jugador.pos;
      j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#ffe08a', lado: '#ffffff' }, 30);
      sonar({ tono: 220, hasta: 900, dura: 0.45, volumen: 0.1 });
      return true;
    },
  },
  {
    id: 'trigo', nombre: 'trigo', fruto: 'Trigo', hoja: '#86a446', color: '#d9b04e', dibujo: trigo, miniatura: frutoTrigo, detalle: 'En el hogar se hace pan. También les gusta a las gallinas', tarda: 70,
    silvestre: {}, labrada: true, aparece: { bosque: 0.25, '*': 0.08 }, usar: (j) => { j.avisar('Crudo no se come: llevalo al hogar a leña y hacé pan.', 2500); return false; },
  },
  {
    id: 'papa', nombre: 'papa', fruto: 'Papa', hoja: '#5f8c46', color: '#c19a5f', dibujo: papa, miniatura: frutoPapa, semilla: papaBrotada, detalle: 'Se come: cura un corazón. Asada rinde mucho más', tarda: 90,
    silvestre: {}, labrada: true, aparece: { hongos: 0.25, escarcha: 0.18, '*': 0.08 }, usar: (j) => comer(j, 2),
  },
  {
    id: 'frutilla', nombre: 'frutilla', fruto: 'Frutilla', hoja: '#5f9a48', color: '#d8323a', dibujo: frutilla, miniatura: frutoFrutilla, detalle: 'Se come: cura dos corazones', tarda: 50,
    silvestre: {}, labrada: true, cruza: ['baya', 'soplo'], usar: (j) => comer(j, 4),
  },
  {
    id: 'tomate', nombre: 'tomate', fruto: 'Tomate', hoja: '#5c8a42', color: '#d9402c', dibujo: tomate, miniatura: frutoTomate, detalle: 'Se come: cura un corazón y medio. En el hogar rinde más', tarda: 70,
    silvestre: {}, labrada: true, cruza: ['baya', 'papa'], usar: (j) => comer(j, 3),
  },
  {
    id: 'calabaza', nombre: 'calabaza', fruto: 'Calabaza', hoja: '#6c9446', color: '#e07f26', dibujo: calabaza, miniatura: frutoCalabaza, detalle: 'Se cocina en el hogar a leña', tarda: 110,
    silvestre: {}, labrada: true, cruza: ['nabo', 'papa'], usar: (j) => { j.avisar('Cruda es muy dura: llevala al hogar a leña.', 2500); return false; },
  },
  {
    id: 'maiz', nombre: 'maíz', fruto: 'Maíz', hoja: '#7ba046', color: '#efc540', dibujo: maiz, miniatura: frutoMaiz, detalle: 'Se come: cura un corazón. Les gusta a las vacas', tarda: 80,
    silvestre: {}, labrada: true, cruza: ['nabo', 'trigo'], usar: (j) => comer(j, 2),
  },
  {
    id: 'sandia', nombre: 'sandía', fruto: 'Sandía', hoja: '#5f8f44', color: '#3f8a3c', dibujo: sandia, miniatura: frutoSandia, detalle: 'Se come: cura cinco corazones', tarda: 130,
    silvestre: {}, labrada: true, cruza: ['frutilla', 'calabaza'], usar: (j) => comer(j, 10),
  },
];
