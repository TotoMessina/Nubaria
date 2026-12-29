import type { Registro } from '../../motor/registro';
import type { Color, Vec3 } from '../../motor/tipos';
import type { Personaje } from '../habitantes/personajes';

/** Lo que se guarda de cada poblador. */
export interface Datos {
  id: number;
  nombre: string;
  oficio: string;
  /** De acá salen la ropa, la cara y la voz. */
  semilla: number;
  cama: Vec3 | null;
  pos: Vec3;
  /** Segundos que lleva sin casa. */
  sinCasa: number;
  /** Ya dio lo que trajo. */
  regalo: boolean;
  /** De 0 a 2: qué tan bien hace su oficio. */
  nivel: number;
  puesto: Vec3 | null;
  /** Segundos de trabajo en lo que está haciendo, y cuántas cosas terminó. */
  avance: number;
  vuelta: number;
  /** Puntos de amistad con quien juega, y el último día que charlaron y que recibió un regalo. */
  amistad: number;
  hablo: number;
  dio: number;
  /** Es de la familia de quien juega. */
  hijo?: boolean;
  /** Días de vida, hasta que crece. */
  edad?: number;
  /** Anda de viaje con quien juega: su cama y su puesto le esperan. */
  viaja?: boolean;
}

export interface Oficio { id: string; nombre: string; /** Lo que trae; se usa el primero que exista. */ trae: [id: string, cantidad: number][]; dice: string[]; /** Nadie llega con ese oficio: se lo pedís vos a un vecino. */ aPedido?: boolean }

export const OFICIOS: readonly Oficio[] = [
  { id: 'huerta', nombre: 'la huerta', trae: [['jardin:semilla-baya', 3], ['base:musgo', 8]], dice: ['Este suelo es bueno. Con lluvia, los arándanos se hacen solos.', 'Las plantas crecen mejor si nadie las apura. La gente también.'] },
  { id: 'pesca', nombre: 'la pesca', trae: [['pesca:brumina', 3], ['base:nubita', 4]], dice: ['Los peces de la bruma pican cuando uno deja de mirarlos.', 'Hoy la bruma está mansa. Mañana, quién sabe.'] },
  { id: 'cantera', nombre: 'la cantera', trae: [['maquinas:carbon', 4]], dice: ['La piedra avisa antes de partirse. Hay que saber escucharla.', 'Dicen que en las cuevas hay cristales que cantan. Yo voy con lámpara.'] },
  { id: 'carpinteria', nombre: 'la carpintería', trae: [['base:tabla', 12]], dice: ['Esa puerta tuya abre lindo. Le daría una mano de cera.', 'Con buena madera y paciencia se hace un pueblo entero.'] },
  { id: 'cocina', nombre: 'la cocina', trae: [['jardin:compota', 1], ['base:fronda', 6]], dice: ['Con dos arándanos y una zanahoria te hago algo que levanta a cualquiera.', 'Un pueblo empieza cuando dos comen en la misma mesa.'] },
  { id: 'faroles', nombre: 'los faroles', trae: [['base:lampara', 2]], dice: ['Donde hay luz, los murciélagos no bajan. Poné una más cerca del estandarte.', 'Me gusta la hora en que se prenden todas las ventanas.'] },
  { id: 'obra', nombre: 'la obra', trae: [['base:ladrillo', 9]], dice: ['Pared derecha, techo firme y a dormir.', 'Si vas a hacer otra casa, dejale lugar para una huerta.'] },
  { id: 'telar', nombre: 'el telar', trae: [['base:nubita', 5]], dice: ['El paño del estandarte lo miré bien: está tejido a mano.', 'Estoy pensando en una frazada con el color del amanecer.'] },
  { id: 'molino', nombre: 'el molino', trae: [['jardin:trigo', 6], ['base:tabla', 8]], dice: ['La harina buena se reconoce con dos dedos.', 'Si hay alguien en la huerta, le pido que me traiga trigo.'] },
  { id: 'bote', nombre: 'los botes', trae: [['base:tabla', 10]], dice: ['Un bote bien cargado se maneja solo. Lo difícil es cargarlo bien.', 'En el puerto pagan mejor lo que llega por agua.'], aPedido: true },
];

const NOMBRES = ['Alma', 'Bruno', 'Candela', 'Dante', 'Elisa', 'Fermín', 'Greta', 'Hilario', 'Irupé', 'Julián', 'Lara', 'Mateo', 'Nina', 'Oriana', 'Pascual', 'Quimey', 'Rosario', 'Simón', 'Teo', 'Uma', 'Valentín', 'Wayra', 'Yamila', 'Zoe'];
export const PUEBLOS = ['Puerto Bruma', 'Valle Claro', 'Alto Faro', 'Nido del Viento', 'Tres Lámparas', 'Loma Serena', 'Cielo Abierto', 'La Esperanza', 'Piedra Alta', 'Las Golondrinas', 'Mirador', 'Buen Viento'];

const ROPA: Color[] = ['#5b6f8c', '#8a4a45', '#6b7d4f', '#8c6a3f', '#5f4d78', '#3f7470', '#a0603d', '#47566b'];
const PIEL: Color[] = ['#e0b394', '#d6a07c', '#bd8560', '#9a6643', '#7d5136', '#5d3a27'];
const PELO: Color[] = ['#1d1512', '#3a251a', '#5b3722', '#8a5a33', '#b98a4e', '#7a2f1d', '#8f8b86'];
const OJOS: Color[] = ['#3a2314', '#5a7a4a', '#5f8fae', '#4a2d1a'];
const PINTAS: Personaje['pinta'][] = ['pollera', 'mameluco', 'tapado', 'farero'];

export const oficioDe = (d: Datos): Oficio => OFICIOS.find((o) => o.id === d.oficio) ?? OFICIOS[0]!;
/** Lo que trae de regalo, según qué paquetes haya. */
export const regaloDe = (r: Registro, d: Datos): [id: string, cantidad: number] | undefined => oficioDe(d).trae.find(([id]) => r.existe(id));

/** Lo que no estaba en las primeras partidas con pueblo. */
export const alDia = (d: Partial<Datos>): Datos => ({ nivel: 0, puesto: null, avance: 0, vuelta: 0, amistad: 0, hablo: 0, dio: 0, ...d }) as Datos;

/** Nombre y oficio que todavía no tenga nadie, mientras queden. */
export function alguienNuevo(gente: readonly Datos[], id: number, pos: Vec3, azar: () => number): Datos {
  const elegir = <T>(todos: readonly T[], usados: readonly T[]) => { const libres = todos.filter((x) => !usados.includes(x)), l = libres.length ? libres : todos; return l[Math.floor(azar() * l.length)]!; };
  return { id, nombre: elegir(NOMBRES, gente.map((g) => g.nombre)), oficio: elegir(OFICIOS.filter((o) => !o.aPedido).map((o) => o.id), gente.map((g) => g.oficio)), semilla: Math.floor(azar() * 1e6), cama: null, pos: [...pos], sinCasa: 0, regalo: false, nivel: 0, puesto: null, avance: 0, vuelta: 0, amistad: 0, hablo: 0, dio: 0 };
}
/** El nombre que sigue y que no usa nadie. */
export function otroNombreDe(desde: string, usados: readonly string[]): string {
  const i = NOMBRES.indexOf(desde);
  return NOMBRES.map((_, k) => NOMBRES[(i + 1 + k) % NOMBRES.length]!).find((n) => !usados.includes(n)) ?? desde;
}

/** Cómo se ve: siempre igual para la misma semilla. */
export function aspecto(d: Datos): Personaje {
  const s = d.semilla, de = <T>(l: readonly T[], k: number) => l[Math.floor(s / k) % l.length]!;
  return { id: `pueblo-${d.id}`, nombre: d.nombre, semilla: s, nino: d.edad !== undefined, bioma: '', ropa: de(ROPA, 1), piel: de(PIEL, 8), pelo: de(PELO, 48), ojos: de(OJOS, 336), pinta: PINTAS[(d.id + s) % (d.hijo ? 2 : 4)]!, llama: '#ffd9a0', voz: 280 + (s % 13) * 24, techo: '', misiones: [], despedida: [] };
}
