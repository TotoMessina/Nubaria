import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Alba', 'Rocío', 'Magnolia', 'Dalia', 'Azucena', 'Lila', 'Camelia', 'Amapola', 'Aurora', 'Brisa', 'Iris', 'Jazmín', 'Melisa', 'Celia', 'Violeta', 'Nieves', 'Clavelina', 'Flora', 'Lavanda', 'Peonía'],
  el: ['Narciso', 'Jacinto', 'Abril', 'Ciruelo', 'Junco', 'Lirio', 'Florián', 'Silvano', 'Cedro', 'Mirto', 'Eneldo', 'Romero', 'Azafrán', 'Tomillo', 'Laurel', 'Nardo', 'Anís', 'Geranio', 'Helecho', 'Trébol'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'el farol de todos', puesto: 'corazon', dice: ['Hablá tranquilo, que acá siempre hay alguien escuchando. A veces, demasiados.', 'Cada noche digo los nombres en voz alta. Tardo hasta que sale la luna.', 'Perderse no es irse. Es que nadie sepa dónde buscarte.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Todo viene envuelto. A veces el papel vale más que lo de adentro.', 'Llevate algo rosado. Combina con todo, menos con la lluvia.', 'Regatear es de mala educación. Hacelo bajito.'] },
  { id: 'escriba', ella: true, oficio: 'el libro de los perdidos', puesto: 'libro', dice: ['Escribir un nombre lleva una respiración. No dos.', 'Nosotros no borramos. Tachar, tampoco. Es la primera regla.', 'Tengo tinta hasta en los sueños.'] },
  { id: 'tabernera', ella: true, oficio: 'La Taza Tibia', puesto: 'barra', dice: ['El té se toma tibio. Caliente apura, y frío da pena.', 'Hay una taza servida de más. Siempre. Por si alguno vuelve.', 'Los bollitos son de flor. No, no pican. Las abejas tampoco.'] },
  { id: 'velador', oficio: 'cuidar los faroles', ronda: ['corazon', 'piedra', 'embarcadero'], vela: true, dice: ['Si se apaga uno, lo prendo. Si se apagan dos, corro.', 'De noche el jardín parece un cielo que se cayó con cuidado.', 'Camino despacio para no despertar a las carpas.'] },
  { id: 'jardinera', ella: true, oficio: 'los canales', puesto: 'embarcadero', dice: ['El agua va a donde la dejan. Igual que los chismes.', 'Alguien dio vuelta todos los timones hace una vida. Los mirás y nadie sabe nada.', 'Los pétalos tapan los caños. Lindo problema para tener.'] },
  { id: 'farolero', oficio: 'los faroles de papel', puesto: 'faroles', dice: ['Papel, cola y paciencia. Si te falta una, ponés más de las otras.', 'Hacemos uno por cada nombre. Y todas las noches me sobra uno.', 'Un farol bien hecho flota hasta que quiere.'] },
  { id: 'rastrillo', ella: true, oficio: 'la arena', ronda: ['piedra', 'corazon'], dice: ['Rastrillo a la mañana, y a la tarde ya pasó un gato.', 'Son tres piedras, pero desde ningún lado se ven las tres. Probá.', 'No pises la arena. Bueno, ya está. Ahora es parte del dibujo.'] },
  { id: 'velador', ella: true, oficio: 'leer los nombres de noche', ronda: ['libro', 'mirador', 'corazon'], vela: true, dice: ['Leo bajito, así no se sienten solos.', 'Hay noches en que cuento las tablillas dos veces. No me da igual.', 'Desde arriba se ve toda la bruma. Yo le digo buenas noches, por las dudas.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'embarcadero'], dice: ['¡Pedí un deseo en una cinta! No te lo puedo decir. Era un perro.', 'Si agarrás un pétalo antes de que toque el piso, no pasa nada. Pero lo agarraste.', 'Mi farol se hundió. Le había puesto una piedra de pasajero.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['piedra', 'corazon', 'taberna'], dice: ['Yo ya sé escribir mi nombre. ¡Pero no me dejan ponerlo en el libro!', 'Detrás del biombo hay un fantasma. O una escoba.', 'Le puse nombre a todas las carpas. Se llaman todas Pedro.'] },
  { id: 'cartera', ella: true, oficio: 'buscar noticias', ronda: ['corazon', 'puerta', 'taberna'], dice: ['Voy isla por isla preguntando por la gente de la lista. Encontré a tres. Tres es un montón.', 'En el norte me dijeron que no sabían nada. Lo dijeron muy rápido.', 'Cada ciudad me contó un pedacito y me pidió que no lo repita.'] },
  { id: 'vecina', ella: true, oficio: 'el papel', ronda: ['corazon', 'taberna'], dice: ['El papel sale de la corteza. El árbol ni se entera, le pregunto siempre.', 'Las paredes son de papel, así que todos sabemos que roncás.', 'Mi hermano está en la lista. Página doce. Le llevo té.'] },
  { id: 'vecino', oficio: 'los techos', ronda: ['taberna', 'corazon'], dice: ['Las puntas van para arriba así la lluvia hace una curva. Y porque sí.', 'Setenta y dos tejas por alero. Setenta y uno: se me cayó una.', 'Acá la primavera se quedó a vivir. No le cobramos.'] },
];
