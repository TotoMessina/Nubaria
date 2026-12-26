import type { Color } from '../../motor/tipos';
import * as V from '../ciudades/bosque/bloques';
import { PLANOS as BOSQUE } from '../ciudades/bosque/planos';
import * as Z from '../ciudades/cerezos/bloques';
import { ALREDEDOR as CEREZOS } from '../ciudades/cerezos/planos';
import * as B from '../ciudades/escarcha/bloques';
import { PLANOS as ESCARCHA } from '../ciudades/escarcha/planos';
import * as H from '../ciudades/hongos/bloques';
import { ARRIBA as HONGOS } from '../ciudades/hongos/planos';
import * as P from '../ciudades/prisma/bloques';
import { ALREDEDOR as PRISMA } from '../ciudades/prisma/planos';
import type { Plano } from '../ciudades/tipos';
import * as F from '../ciudades/volcan/bloques';
import { ALREDEDOR as VOLCAN } from '../ciudades/volcan/planos';

/** Un edificio que se puede encargar, y lo que cuesta. */
export interface Encargo { plano: Plano; /** Cómo se llama acá: en la ciudad tiene nombre propio. */ nombre: string; precio: number }
export interface Estilo {
  nombre: string;
  /** Para decir dónde se vive así. */
  en: string;
  /** Cómo es, en pocas palabras. */
  como: string;
  color: Color;
  /** Con qué se hacen los cimientos, y el piso si el plano no trae. */
  cimiento: string;
  piso: string;
  /** Lo que mandan la primera vez. */
  estandarte: string;
  farol: string;
  /** De las casas a los edificios grandes. */
  encargos: readonly Encargo[];
  /** Lo que se le pega a la gente. */
  dice: readonly string[];
}

const de = (planos: readonly Plano[], ...l: [id: string, nombre: string, precio: number][]): Encargo[] => l.map(([id, nombre, precio]) => {
  const plano = planos.find((p) => p.id === id);
  if (!plano) throw new Error(`No hay un plano «${id}»`);
  return { plano, nombre, precio };
});

export const ESTILOS: Record<string, Estilo> = {
  escarcha: {
    nombre: 'Escarcha', en: 'en Escarcha', como: 'piedra, techos de pizarra y pieles', color: '#a9d3e6', cimiento: B.SILLAR, piso: 'base:tabla', estandarte: B.ESTANDARTE, farol: 'escarcha:farol',
    encargos: de(ESCARCHA, ['casa-chica', 'Casa chica', 90], ['casa-larga', 'Casa de familia', 140], ['telar', 'Telar', 170], ['taberna', 'Taberna', 260]),
    dice: ['Dejé leña al lado de la puerta. En el norte es de buena educación.', 'Con estas pieles no hay viento que entre.', 'Allá saludan golpeando el suelo con el pie. Me estoy acostumbrando.'],
  },
  bosque: {
    nombre: 'Las copas', en: 'en las copas', como: 'casas redondas de madera y techos de hojas', color: '#8fbf62', cimiento: 'base:tronco', piso: 'base:tabla', estandarte: V.ESTANDARTE, farol: V.FAROL,
    encargos: de(BOSQUE, ['nido', 'Nido', 90], ['nido-grande', 'Nido de familia', 140], ['telar', 'Telar de sogas', 170], ['botica', 'Botica', 200], ['taberna', 'Taberna', 260]),
    dice: ['Le pedí permiso al árbol antes de cortar una rama. No contestó, así que corté otra.', 'En una casa redonda nadie se queda en el rincón.', 'Si oís un silbido largo, es que está el pan.'],
  },
  hongos: {
    nombre: 'Los que escuchan', en: 'en la ciudad que escucha', como: 'casas adentro de hongos de colores', color: '#c987d6', cimiento: H.MURO, piso: H.BALDOSA, estandarte: H.ESTANDARTE, farol: H.FAROL,
    encargos: de(HONGOS, ['seta', 'Casa de seta', 90], ['seta-grande', 'Seta de familia', 140], ['tintoreria', 'Tintorería', 190], ['destileria', 'Casa del rocío', 190], ['taberna', 'Taberna', 260]),
    dice: ['Shh. ¿Oíste? Yo tampoco. Qué lindo.', 'Hoy la casa amaneció un poquito más alta. Debe ser idea mía.', 'Cuando llueve no salgo: me quedo escuchando el sombrero.'],
  },
  prisma: {
    nombre: 'El observatorio', en: 'en el observatorio', como: 'paredes blancas, azulejos y cúpulas', color: '#f0a9b8', cimiento: P.PARED, piso: P.BALDOSA, estandarte: P.ESTANDARTE, farol: P.FAROL,
    encargos: de(PRISMA, ['casa-cupula', 'Casa de cúpula', 140], ['vidrieria', 'Casa del vidrio', 200], ['taberna', 'Taberna', 240]),
    dice: ['Anoche conté las estrellas desde la puerta. Me dio distinto que ayer.', 'La cúpula hace eco. Ahora canto mejor, o eso me parece.', 'Dicen que mañana hay buen cielo. Lo dicen con dos decimales.'],
  },
  volcan: {
    nombre: 'La fragua', en: 'en la fragua', como: 'ladrillo negro y techos curvos de cobre', color: '#ff9a4a', cimiento: F.LADRILLO, piso: F.LOSETA, estandarte: F.ESTANDARTE, farol: F.FAROL,
    encargos: de(VOLCAN, ['casa-nave', 'Casa de cobre', 140], ['taller', 'Taller', 200], ['taberna', 'Taberna', 240]),
    dice: ['El techo canta cuando llueve. Es el cobre.', 'Pregunté para qué era antes de hacerlo. Ahora se usa.', 'Una bisagra bien hecha no se oye. Escuchá. ¿Ves?'],
  },
  cerezos: {
    nombre: 'La ciudad de los nombres', en: 'en la ciudad de los nombres', como: 'papel, laca roja y aleros con puntas', color: '#ffc4d8', cimiento: Z.PIEDRA, piso: Z.ESTERA, estandarte: Z.ESTANDARTE, farol: Z.FAROL,
    encargos: de(CEREZOS, ['casa-papel', 'Pabellón', 140], ['faroleria', 'Farolería', 200], ['taberna', 'Casa de té', 240]),
    dice: ['Dejá las botas afuera, si no es molestia.', 'De noche, con la luz adentro, la casa entera es un farol.', 'Escribí mi nombre en la puerta. Así, si me pierdo, saben dónde devolverme.'],
  },
};
/** Todo lo que un estilo necesita que exista. */
export const pideDe = (e: Estilo): string[] => [e.cimiento, e.piso, e.estandarte, e.farol];
