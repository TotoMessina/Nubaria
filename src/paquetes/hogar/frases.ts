import type { Etapa, Motivo, Salida, Veta } from './reglas';

export const elegir = <T>(l: readonly T[], azar: () => number = Math.random): T => l[Math.floor(azar() * l.length)]!;

export const SI_NOVIOS = ['¿En serio? Pensé que no me lo ibas a preguntar nunca. ¡Sí!', 'Hace días que ensayo qué contestar. Y ahora sólo me sale que sí.'];
export const NO_NOVIOS = 'Me caés muy bien, de verdad. Pero todavía no lo siento así. Salgamos un poco más.';
export const MESA = ['Pasame el pan. No, el otro, el grande.', 'Así, con la mesa llena, da gusto.', '¿Quién se comió el último pedazo? Que nadie mire para acá.', 'Hoy no quiero estar en ningún otro lado.', 'Contá algo de lo que hiciste hoy.', 'Está más rico cuando comemos juntos. Lo tengo comprobado.'];
export const MESA_CHICOS = ['¡No me gusta lo verde! …Bueno, esto verde sí.', '¿Puedo comer debajo de la mesa? Es una cueva.', '¡Yo como más rápido que nadie!'];
export const BRINDIS = ['¡Que vivan!', '¡Yo sabía! ¡Lo dije desde el primer día!', 'No lloro. Es la bruma.', '¡Que sean muchos amaneceres!', '¡Beso! ¡Beso!'];
export const PASEO = ['¿Falta mucho? No, no me quejo. Pregunto.', '¡Mirá esa isla! ¿Podemos ir?', 'Cuando sea grande voy a saber volver yo.', '¿Eso qué es? ¿Y eso? ¿Y eso?', 'Con vos no me da miedo nada.'];
export const ESPERAME = ['¡Esperame! ¡Tengo las piernas más cortas!', '¡Eh! ¡No me dejes!'];

export const ROCES_TEXTO: Readonly<Record<Motivo, string>> = {
  olvido: 'Pasan días enteros y no me decís ni buen día. Vivimos en la misma casa y te extraño igual.',
  cansancio: 'Trabajo todo el día y cuando vuelvo no queda nada de mí. Así no quiero seguir.',
  celos: 'No me gusta enterarme de tus cosas por otra gente.',
  discusion: 'Lo que me dijiste el otro día me quedó dando vueltas.',
  aniversario: 'Ayer era nuestro día. Puse la mesa y todo.',
  pavada: 'Dejaste las botas llenas de barro en la puerta. Otra vez. Ya sé que es una pavada, pero hoy me pudo.',
};
export const SALIDAS: Readonly<Record<Salida, string>> = { escuchar: 'Contame. Te escucho hasta el final', disculpa: 'Tenés razón. Perdoname', broma: 'Hacerle una broma para aflojar', plan: 'Hagamos algo a solas, vos y yo' };
export const ARREGLADO: Readonly<Record<Salida, string>> = { escuchar: 'Con que me escuches, ya se me pasó la mitad. Vení.', disculpa: 'Gracias. No es fácil decirlo. Ya está, ya pasó.', broma: '…No me hagas reír, que estoy enojándome. Bueno. Ganaste.', plan: 'Me gusta. A solas y sin apuro. Te tomo la palabra.' };
export const TODAVIA = ['Hoy no. Mañana lo hablamos mejor.', 'Sé que lo intentás. Dame hasta mañana.'];

export const HACEN: Readonly<Record<Veta, readonly string[]>> = {
  alegria: ['¡Otra vez! ¡Hacé la cara del pescado otra vez!', '¡Esa canción la inventamos nosotros! ¡Es nuestra!'],
  curiosidad: ['¿Y después qué pasó? ¿Y antes? ¿Y quién encendió el primer faro?', 'Leé una hoja más. Una. Bueno, dos.'],
  mana: ['¡Mirá! ¡Se sostiene solo! ¡Lo hice yo!', 'Está torcido. Pero es un torcido lindo, ¿no?'],
  coraje: ['¡Gané! Me dejaste ganar. ¡No importa, gané!', '¡Hasta el borde y volver! ¡Otra!'],
};
/** Lo que cuenta quien crece según cómo se lo cría. */
export const DICE: Readonly<Record<Veta, string>> = { alegria: 'Hice reír a media plaza. La otra media estaba durmiendo.', curiosidad: 'Desarmé la lámpara para ver dónde guarda la luz. Todavía no aparece.', mana: 'Le arreglé la silla a la vecina. Me dio las gracias y un bizcocho.', coraje: 'Hoy me asomé al borde de la isla. Un ratito. No le digas a nadie.' };
export const ADOLESCENTE = ['Ya no soy una criatura. ¿Me hacés la comida?', 'Estaba pensando qué quiero hacer de mi vida. Todavía no se me ocurrió nada.', 'Necesito mi espacio. ¿Te quedás un rato igual?'];
export const MIMOS: Readonly<Record<Etapa, string>> = { bebe: '(Se ríe, bosteza y se te duerme en el hombro.)', infancia: '', adolescencia: '', grande: '' };
export const REGALO_GRANDE = ['Pasaba por acá y les traje esto.', 'Me acordé de ustedes. Tomá.', 'Es poco, pero lo conseguí yo.'];
