import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Halda', 'Ylva', 'Runa', 'Signe', 'Asta', 'Liv', 'Dagny', 'Solveig', 'Tove', 'Ingrid', 'Maren', 'Freya', 'Sigrid', 'Bodil', 'Helga', 'Thora', 'Alva', 'Estrid', 'Gerda', 'Hilde'],
  el: ['Orvar', 'Eskil', 'Torben', 'Ulf', 'Frode', 'Ivar', 'Birger', 'Sten', 'Hakon', 'Aksel', 'Gunnar', 'Leif', 'Einar', 'Knut', 'Vidar', 'Rolf', 'Jorund', 'Arne', 'Odd', 'Sigurd'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'custodia del fuego', puesto: 'fuego', dice: ['Ocho leños al amanecer, ocho al caer el sol. Así desde antes de mi abuela.', 'Al fuego no se le da la espalda. Tampoco se le miente.', 'Acercate, que calienta igual a los de acá que a los de paso.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Un vellón de cabra acá se cuenta como moneda.', 'La pizarra de los techos la sacamos de abajo de la nieve. Gratis, si no contás la espalda.', 'Cambio justo o no hay cambio. Es la única ley que nadie rompió.'] },
  { id: 'cronista', ella: true, oficio: 'la memoria', puesto: 'atril', ronda: ['atril', 'runa'], dice: ['Lo que no se escribe, el frío se lo lleva.', 'Hay piedras grabadas por toda la ciudad. La gente pasa al lado y ya no las lee.', 'El libro de la vigilia tiene una entrada por noche. Le faltan páginas, y no se cayeron solas.'] },
  { id: 'tabernera', ella: true, oficio: 'El Cuerno Tibio', puesto: 'barra', dice: ['Pasá, cerrá la puerta y después hablamos.', 'Caldo de brumina, pan de ayer y el mejor lugar al lado del fuego.', 'Al caer el sol esto se llena. Vení temprano si querés silla.'] },
  { id: 'herrero', oficio: 'la herrería', puesto: 'yunque', dice: ['El hierro frío se parte. La gente, también.', 'Mi fragua se prendió con una brasa de la plaza. Nunca hizo falta otra.', '¿Oís la campana? La fundí yo. Bueno, la segunda.'] },
  { id: 'guardia', oficio: 'la guardia', ronda: ['puerta', 'muralla', 'runa'], vela: true, dice: ['De noche caminás tranquilo: estamos nosotros.', 'La muralla no es por los monstruos. Es por el viento.', 'Desde arriba se ven los faros. Los que están prendidos.'] },
  { id: 'guardia', oficio: 'la guardia', ronda: ['runa', 'fuego', 'puerta'], vela: true, dice: ['Doy la vuelta, miro el fuego, doy la vuelta. Todas las noches.', 'Me tocó el turno largo. A mí me gusta.', 'Si suena la campana, a la plaza y sin correr.'] },
  { id: 'tejedora', ella: true, oficio: 'el telar', puesto: 'telar', dice: ['El azul sale de moler hielo viejo. No preguntes cuánto.', 'El estandarte lleva un copo y una llama. Primero el copo, siempre.', 'Traeme nubita y te digo quién la hiló.'] },
  { id: 'vigia', ella: true, oficio: 'la torre', puesto: 'mirador', dice: ['Son ocho escalones y parecen ochenta. Sobre todo con hielo.', 'En un día claro se ven cinco luces. O cinco sombras, según la noche.', 'Si toco una vez, es la hora. Si toco dos, es la sopa.'] },
  { id: 'pescador', oficio: 'el ahumadero', puesto: 'secadero', dice: ['Humo de pino, tres días, y dura todo el invierno.', 'La brumina de acá es flaca pero sabrosa.', 'Si te gusta el olor, sos de los nuestros.'] },
  { id: 'lenador', oficio: 'la leña', ronda: ['fuego', 'puerta', 'patio'], dice: ['El fuego come más que todos nosotros juntos.', 'Por cada pino que bajo, planto dos. El segundo es para el fuego.', 'La leña verde hace humo. La de acá se seca un año entero.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['fuego', 'patio', 'taberna'], dice: ['¿Sabías que el fuego nunca nunca se apagó? Ni cuando estornudé.', 'Una vez conté todas las piedras grabadas. Falta una. Nadie me cree.', '¡Hacé un muñeco de nieve conmigo!'] },
  { id: 'vecino', oficio: 'los techos', ronda: ['fuego', 'taberna', 'puerta'], dice: ['Techo bien inclinado, nieve que se cae sola.', 'Cambio tejas antes de cada invierno. Acá siempre es antes de cada invierno.', 'La primera casa de la ciudad era de hielo. Duró una primavera.'] },
  { id: 'vecina', ella: true, oficio: 'las pieles', ronda: ['fuego', 'taberna', 'patio'], dice: ['El frío entra por los pies. Botas primero, corona después.', 'Cuando llega alguien nuevo, le damos sopa. Después le preguntamos el nombre.', 'En el salón entramos todos. Lo probamos la noche del vendaval.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['patio', 'fuego', 'muralla'], dice: ['De grande voy a tocar la campana.', 'Debajo del salón hay una puerta de fierro. Mi abuelo dice que no hay nada. Lo dice muy rápido.', '¿Es verdad que viniste por el aire?'] },
  { id: 'vecino', oficio: 'los trineos', ronda: ['puerta', 'taberna', 'runa'], dice: ['Cuesta abajo todos somos rápidos.', 'Un buen patín se encera con paciencia.', 'Hoy no nieva. Mañana, vemos.'] },
  { id: 'vecina', ella: true, oficio: 'el pan', ronda: ['taberna', 'fuego', 'puerta'], dice: ['El pan de acá se hornea dos veces. La segunda es para que no se congele.', 'Si llevás trigo, somos amigos.', 'La masa duerme mejor que yo.'] },
];
