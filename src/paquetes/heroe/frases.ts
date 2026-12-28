import type { Rol } from '../poderes/reglas';
import type { Clase } from './reglas';

type Lista = readonly string[];
export const PIDEN: Readonly<Record<Clase, { titulo: string; grita: Lista; gracias: Lista; tarde: string }>> = {
  monstruos: { titulo: 'Monstruos sueltos', grita: ['¡Se metieron monstruos! ¡Y yo recién había barrido!', '¡Ayuda! ¡Me siguieron desde afuera!'], gracias: ['Pensé que no la contaba. Y mirá que me gusta contar.', '¿Viste cómo corrían? Bueno, yo también corría.'], tarde: 'Los monstruos se cansaron y se fueron solos. Nadie salió lastimado.' },
  ladron: { titulo: 'Un ladrón', grita: ['¡Al ladrón! ¡Se lleva mi bolsa!', '¡Ese! ¡El que corre! ¡Agárrenlo!'], gracias: ['¡Mi bolsa! Y no falta nada. Bueno, un caramelo.', 'Yo lo corrí dos cuadras. Una y media. Media.'], tarde: 'El ladrón se escapó. La guardia dice que ya lo conoce.' },
  techo: { titulo: 'Alguien en un techo', grita: ['¡Acá arriba! ¡Subí a buscar el gato y el gato ya bajó!', '¡No miro para abajo! ¡Díganme cuando pueda mirar!'], gracias: ['El piso. Qué lindo es el piso.', 'La próxima, que el gato se arregle.'], tarde: 'Consiguieron una escalera larga. Ya está en el piso, y muy callado el gato.' },
  incendio: { titulo: 'Incendio', grita: ['¡Fuego! ¡Se me fue la mano con el guiso!', '¡Se prendió el toldo! ¡Y el otro toldo!'], gracias: ['La casa quedó con olor a asado, pero quedó.', 'Mi guiso no se salvó. Mejor así.'], tarde: 'Los vecinos lo apagaron con baldes. Queda olor a humo.' },
};
/** Al ver pasar a alguien de traje. */
export const MIRAN: readonly Lista[] = [
  ['¿Hoy es carnaval?', 'Lindo disfraz. ¿Lo cosiste vos?', '¿Vas a una fiesta?'],
  ['¡Es {alias}! ¿No?', 'Vi lo que hiciste. Bien ahí.', 'Mi hijo quiere uno igual. El traje, digo.'],
  ['¡{alias}! ¡Por acá, todo tranquilo!', 'Con {alias} en la zona, duermo con la ventana abierta.', 'Te guardé un pan. No sé si comés con eso puesto.'],
  ['¡Miren, {alias}!', 'Le pusimos {alias} a nuestra gallina. Es un honor.', '¡Gracias por lo del otro día! No fue a mí, pero gracias.'],
  ['¡{alias}! ¡{alias}! Perdón, es la emoción.', 'Les cuento a todos que una vez me saludaste. Saludame, así es verdad.', 'Hay una canción sobre vos. Es larga.'],
];
/** Si ya se sabe quién es. */
export const CONOCEN: Lista = ['¡{alias}! ¿O te digo por tu nombre?', 'Todavía no lo puedo creer: ¡te vendí manzanas!', 'Yo siempre lo supe. Bueno, desde que lo contaron.'];
/** Lo que comentan delante de quien no lleva el traje puesto. */
export const COMENTAN: Lista = ['¿Viste a {alias}? Dicen que vive cerca.', 'Para mí, {alias} es de la panadería. Tiene los mismos hombros.', '¿Vos sabés quién es {alias}? No, ¿qué vas a saber?', 'Si te cruzás a {alias}, decile gracias de mi parte.'];
export const SOSPECHAN: Lista = ['Qué raro: nunca los vi juntos, a {alias} y a vos.', 'Caminás igual que {alias}. Igualito.', '¿Eso que te asoma del bolso es un antifaz?'];
/** Lo que se dice según el rol. */
export const DEL_ROL: Readonly<Record<Rol, Lista>> = {
  hilo: ['¿Ese hilo aguanta? ¿Y si llueve?', 'Dejaste un hilo en mi balcón. Colgué la ropa.'],
  coloso: ['Si saltás, avisá: tengo copas en la repisa.', '¿Pesa mucho ser así?'],
  centella: ['¿Podés cargarme el farol?', 'Se me paró el pelo cuando pasaste. Me gusta cómo queda.'],
  armazon: ['¿Adentro hay calefacción?', 'Le falta aceite a la rodilla izquierda. De nada.'],
  baluarte: ['¿Y siempre vuelve? ¿Siempre?', 'Ese escudo es más grande que mi mesa.'],
  iman: ['Pasá más lejos, por favor. Mis cucharas.', '¡Encontraste mi llave! Estaba en tu espalda.'],
};
export const poner = (l: Lista, alias: string, azar: () => number = Math.random): string => l[Math.floor(azar() * l.length)]!.replaceAll('{alias}', alias);
