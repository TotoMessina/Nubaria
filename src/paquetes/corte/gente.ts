import type { Color } from '../../motor/tipos';
import type { Ingrediente } from '../cocina/platos';

/** Lo que alguien puede preferir en la mesa: sale de con qué está hecho cada plato. */
export type Sabor = 'dulce' | 'mar' | 'masa' | 'huerta' | 'lacteo' | 'huevo';
export const SABORES: Readonly<Record<Sabor, string>> = { dulce: 'lo dulce', mar: 'el pescado', masa: 'el pan', huerta: 'la verdura', lacteo: 'el queso', huevo: 'el huevo' };
const DE: Readonly<Record<Ingrediente, Sabor>> = { huevo: 'huevo', pescado: 'mar', zanahoria: 'huerta', arandano: 'dulce', miel: 'dulce', trigo: 'masa', papa: 'huerta', harina: 'masa', tomate: 'huerta', calabaza: 'huerta', maiz: 'huerta', leche: 'lacteo', queso: 'lacteo' };
export const saboresDe = (lleva: readonly Ingrediente[]): Sabor[] => [...new Set(lleva.map((x) => DE[x]))];

/** De qué se puede charlar. */
export type Asunto = 'hazanas' | 'chismes' | 'plata' | 'saberes';
export const ASUNTOS: Readonly<Record<Asunto, string>> = { hazanas: 'Hablar de hazañas', chismes: 'Hablar de chismes', plata: 'Hablar de negocios', saberes: 'Hablar de libros y estrellas' };

export type Tocado = 'corona' | 'sombrero' | 'velo' | 'diadema' | 'boina' | 'nada';
/** Señas para las intrigas: a qué huele, con qué mano come y qué lleva puesto. */
export interface Senas { huele: 'humo' | 'tinta' | 'lavanda' | 'caballo'; mano: 'zurda' | 'derecha'; lleva: 'guantes' | 'anillo' | 'capa' }
export interface Invitado {
  id: string; nombre: string; oficio: string;
  /** Nivel de la corte desde el que acepta venir. */
  desde: 0 | 1 | 2 | 3;
  gusta: readonly [Sabor, Sabor]; odia: Sabor; asunto: Asunto;
  /** Se ríe si la broma es sobre su persona. */
  humor: boolean;
  /** Con quién no se puede ver. */
  rival?: string;
  senas: Senas;
  saluda: string; charla: string;
  /** Lo que hace por vos cuando ya hay amistad. */
  amigo: string;
  ropa: Color; adorno: Color; piel: Color; pelo: Color; ojos: Color; tocado: Tocado; falda: boolean;
}

export const INVITADOS: readonly Invitado[] = [
  { id: 'roque', nombre: 'Maese Roque', oficio: 'Maestro de espadas', desde: 0, gusta: ['mar', 'huerta'], odia: 'dulce', asunto: 'hazanas', humor: true, rival: 'anselmo', senas: { huele: 'humo', mano: 'derecha', lleva: 'guantes' }, saluda: '«Me dijeron que había comida. No pregunté más.»', charla: '«Una vez gané un duelo con un cucharón. El otro tenía espada. Y hambre, por eso perdió.»', amigo: 'Viene a pelear a tu lado en los asedios', ropa: '#6b3b30', adorno: '#c9a253', piel: '#9a6643', pelo: '#3a251a', ojos: '#3a2314', tocado: 'boina', falda: false },
  { id: 'celia', nombre: 'Dama Celia', oficio: 'Espada de la Corona', desde: 0, gusta: ['masa', 'lacteo'], odia: 'mar', asunto: 'hazanas', humor: true, rival: 'aurelia', senas: { huele: 'lavanda', mano: 'zurda', lleva: 'guantes' }, saluda: '«Dejé la espada en la puerta. Las dos. Bueno, las tres.»', charla: '«Entreno desde los seis años. Mi hermana tocaba el arpa. En casa había mucho ruido.»', amigo: 'Viene a pelear a tu lado en los asedios', ropa: '#3f5f7f', adorno: '#dfe6ee', piel: '#e0b394', pelo: '#8a5a33', ojos: '#5f8fae', tocado: 'diadema', falda: true },
  { id: 'aurelia', nombre: 'Dama Aurelia', oficio: 'Campeona de justas', desde: 0, gusta: ['dulce', 'huevo'], odia: 'huerta', asunto: 'chismes', humor: false, rival: 'celia', senas: { huele: 'caballo', mano: 'derecha', lleva: 'capa' }, saluda: '«Mi caballo quería entrar. Le expliqué. No quedó conforme.»', charla: '«¿Viste con quién bailó Celia en la última fiesta? Yo tampoco. Por eso pregunto.»', amigo: 'Viene a pelear a tu lado en los asedios', ropa: '#8d3a46', adorno: '#f0c66a', piel: '#d6a07c', pelo: '#b98a4e', ojos: '#5a7a4a', tocado: 'velo', falda: true },
  { id: 'anselmo', nombre: 'Don Anselmo', oficio: 'Banquero', desde: 0, gusta: ['huevo', 'lacteo'], odia: 'masa', asunto: 'plata', humor: false, rival: 'roque', senas: { huele: 'tinta', mano: 'derecha', lleva: 'anillo' }, saluda: '«Hermoso salón. ¿Cuánto salió? No me digas. Bueno, decime.»', charla: '«La plata no hace la felicidad. Pero la felicidad tampoco hace plata, y ahí quedamos.»', amigo: 'Deja el doble de monedas al irse', ropa: '#3d4a3a', adorno: '#d8b04a', piel: '#d6a07c', pelo: '#8f8b86', ojos: '#4a2d1a', tocado: 'sombrero', falda: false },
  { id: 'ovidia', nombre: 'Condesa Ovidia', oficio: 'Sabe todo de todos', desde: 0, gusta: ['dulce', 'masa'], odia: 'lacteo', asunto: 'chismes', humor: true, rival: 'pia', senas: { huele: 'lavanda', mano: 'derecha', lleva: 'anillo' }, saluda: '«No le cuentes a nadie que vine. Ya se lo conté yo a todos.»', charla: '«Yo no invento nada. Repito, que es mucho más trabajo.»', amigo: 'En cada intriga te dice de quién no hay que sospechar', ropa: '#6f4a86', adorno: '#efd7f2', piel: '#e0b394', pelo: '#8f8b86', ojos: '#5f8fae', tocado: 'velo', falda: true },
  { id: 'gris', nombre: 'El Caballero Gris', oficio: 'Nadie le vio la cara dos veces', desde: 1, gusta: ['huerta', 'lacteo'], odia: 'huevo', asunto: 'saberes', humor: true, rival: 'cardo', senas: { huele: 'caballo', mano: 'zurda', lleva: 'capa' }, saluda: '«…» Inclina la cabeza. Es lo más que dijo en todo el mes.', charla: '«Leo. Mucho. No se lo cuentes a los de la justa.»', amigo: 'Viene a pelear a tu lado en los asedios', ropa: '#5b6068', adorno: '#aab2ba', piel: '#bd8560', pelo: '#1d1512', ojos: '#5f8fae', tocado: 'nada', falda: false },
  { id: 'celsa', nombre: 'Celsa Candil', oficio: 'De los Candiles', desde: 1, gusta: ['dulce', 'lacteo'], odia: 'mar', asunto: 'saberes', humor: true, senas: { huele: 'humo', mano: 'zurda', lleva: 'anillo' }, saluda: '«Vine caminando. Bueno, los últimos metros.»', charla: '«Las velas de acá están bien educadas. Las mías contestan.»', amigo: 'Habla bien de vos entre los Candiles', ropa: '#4d4a8a', adorno: '#ffd98a', piel: '#7d5136', pelo: '#1d1512', ojos: '#5a7a4a', tocado: 'sombrero', falda: true },
  { id: 'pia', nombre: 'Pía Urraca', oficio: 'Invitada, por una vez', desde: 1, gusta: ['mar', 'masa'], odia: 'huevo', asunto: 'plata', humor: true, rival: 'ovidia', senas: { huele: 'tinta', mano: 'zurda', lleva: 'guantes' }, saluda: '«Entré por la puerta. Fue una experiencia rara.»', charla: '«Lindos cubiertos. Son catorce. Te lo digo para que los cuentes después y te quedes en paz.»', amigo: 'Habla bien de vos en la Bandada', ropa: '#2f2c3a', adorno: '#a98fd0', piel: '#bd8560', pelo: '#1d1512', ojos: '#3a2314', tocado: 'boina', falda: false },
  { id: 'cardo', nombre: 'El Barón Cardo', oficio: 'Vecino difícil', desde: 2, gusta: ['huerta', 'masa'], odia: 'dulce', asunto: 'hazanas', humor: false, rival: 'gris', senas: { huele: 'humo', mano: 'derecha', lleva: 'capa' }, saluda: '«Muy linda la muralla de cerca. De lejos también la miro bastante.»', charla: '«Lo de los asedios no es personal. Es que los domingos son muy largos.»', amigo: 'Tarda el doble en volver a asediarte', ropa: '#5a4668', adorno: '#c9a5dd', piel: '#e0b394', pelo: '#7a2f1d', ojos: '#5a7a4a', tocado: 'sombrero', falda: false },
  { id: 'aldara', nombre: 'La reina Aldara', oficio: 'Reina', desde: 3, gusta: ['huevo', 'masa'], odia: 'lacteo', asunto: 'saberes', humor: true, senas: { huele: 'lavanda', mano: 'zurda', lleva: 'capa' }, saluda: '«Por favor, nadie se levante. …Era una forma de decir, siéntense.»', charla: '«En el palacio me sirven todo tibio, por las dudas. Extrañaba quemarme la lengua.»', amigo: 'Cuenta en todos lados cómo se come en tu casa', ropa: '#8f2f3a', adorno: '#ffd76a', piel: '#9a6643', pelo: '#1d1512', ojos: '#3a2314', tocado: 'corona', falda: true },
];
export const invitadoDe = (id: string): Invitado | undefined => INVITADOS.find((x) => x.id === id);
/** Los que saben pelear, y se ofrecen a hacerlo cuando ya son amigos. */
export const ARMAS = ['roque', 'celia', 'aurelia', 'gris'] as const;
