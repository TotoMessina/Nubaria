import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color } from '../../motor/tipos';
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
  /** Qué hace el fruto. Devolvé false si no se gasta. */
  usar(juego: Juego): boolean;
}

/** Cura medios corazones; no se desperdicia con la vida llena. */
export function comer(juego: Juego, puntos: number): boolean {
  if (juego.salud.vida === juego.salud.max) { juego.avisar('Ya tenés la vida completa.', 1500); return false; }
  juego.curar(puntos);
  sonar({ tono: 420, hasta: 640, dura: 0.12, onda: 'triangle' });
  sonar({ tono: 640, hasta: 860, dura: 0.16, onda: 'triangle', demora: 0.12 });
  return true;
}

export const plantas: DefPlanta[] = [
  {
    id: 'baya', nombre: 'arándano', fruto: 'Arándano', hoja: '#8fb35a', color: '#5468c4', dibujo: baya, miniatura: frutoBaya, detalle: 'Se come: cura un corazón y medio', tarda: 45,
    silvestre: { bosque: 4, hongos: 3 }, usar: (j) => comer(j, 3),
  },
  {
    id: 'nabo', nombre: 'zanahoria', fruto: 'Zanahoria', hoja: '#6fa052', color: '#ff8433', dibujo: nabo, miniatura: frutoNabo, detalle: 'Se come: cura tres corazones', tarda: 80,
    silvestre: { escarcha: 4 }, usar: (j) => comer(j, 6),
  },
  {
    id: 'soplo', nombre: 'diente de león', fruto: 'Diente de león', hoja: '#7fa04c', color: '#ffd84a', dibujo: soplo, miniatura: frutoSoplo, detalle: 'Clic derecho: la soplás y te lanza hacia arriba', tarda: 60,
    silvestre: { prisma: 4, bosque: 1 },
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
];
