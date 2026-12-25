import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Brasa', 'Fragua', 'Ígnea', 'Obsidia', 'Candela', 'Férrea', 'Amalgama', 'Chispa', 'Lava', 'Ámbar', 'Forja', 'Cobra', 'Ceniza', 'Pavesa', 'Lumbre', 'Escoria', 'Rubra', 'Hulla', 'Yesca', 'Tenaza'],
  el: ['Yunque', 'Basalto', 'Tizón', 'Remache', 'Vulcano', 'Pistón', 'Acero', 'Hollín', 'Cobalto', 'Fuelle', 'Magno', 'Temple', 'Crisol', 'Bronco', 'Carbón', 'Estaño', 'Rescoldo', 'Clavo', 'Níquel', 'Mazo'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la Gran Fragua', puesto: 'corazon', dice: ['Acá no se habla: se golpea. Bueno, hoy hablo un poco.', 'Una máquina bien hecha se olvida. Las malas las recuerda todo el mundo.', 'Nosotros hacemos las piezas. Lo que hagan con ellas es cosa de cada uno.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Garantía de mil años. Si falla antes, me avisás.', 'El hierro no se vende: se despide.', 'Tocalo tranquilo. Ya se enfrió. Creo.'] },
  { id: 'archivera', ella: true, oficio: 'el libro de pedidos', puesto: 'libro', dice: ['Todo lo que salió de acá está anotado. Casi todo.', 'Escribo con punzón, en chapa. El papel acá dura una tarde.', 'Falta una hoja. Siempre faltó. Nadie pregunta.'] },
  { id: 'tabernera', ella: true, oficio: 'El Último Golpe', puesto: 'barra', dice: ['Guiso picante. Con este calor, lo único que refresca es sudar.', 'El que entra con el martillo en la mano, lava los platos.', 'Cierro cuando se apaga el volcán.'] },
  { id: 'velador', ella: true, oficio: 'vigilar el cráter', ronda: ['mirador', 'corazon'], vela: true, dice: ['Si burbujea parejo, está contento.', 'Desde el borde se ve todo. Y se te chamuscan las cejas.', 'De noche el volcán ronca. Igual que mi tío.'] },
  { id: 'herrero', oficio: 'el martillo pilón', puesto: 'martillo', dice: ['¿Qué? ¡Hablá más fuerte! ¡Veinte años al lado del martillo!', 'El secreto es pegarle cuando está rojo. Después ya es tarde. Con todo pasa.', 'Este martillo pesa como cuatro vacas. Vacas grandes.'] },
  { id: 'fundidora', ella: true, oficio: 'la fundición', puesto: 'crisol', dice: ['El metal se acuerda del molde. Yo también, pero de menos cosas.', 'Si le escupís y salta, está listo. No es fino, pero es exacto.', 'Cada molde se guarda. Es la regla más vieja que tenemos.'] },
  { id: 'tornero', oficio: 'los engranajes', puesto: 'torno', dice: ['Diente con diente. Ni un pelo de más ni un pelo de menos.', 'Dos ruedas que no se tocan no hacen nada. Dos que se aprietan se rompen.', 'Contame los dientes de ésta. No, de la rueda.'] },
  { id: 'fuellera', ella: true, oficio: 'los fuelles', puesto: 'fuelle', dice: ['Arriba, abajo. Arriba, abajo. ¿Vos a qué te dedicás?', 'El fuego come aire. Yo le doy la mamadera.', 'Tengo un brazo más grande que el otro. Elegí con cuál te saludo.'] },
  { id: 'velador', oficio: 'cuidar las coladas', ronda: ['corazon', 'puerta', 'taberna'], vela: true, dice: ['Camino por la rejilla toda la noche. Tengo las suelas a cuadritos.', 'La lava sale por donde le dijimos. Hasta ahora.', 'Una vez vi algo caminando adentro de la lava. No me creyeron.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'mirador'], dice: ['¡Hice un clavo! Es para clavar otro clavo.', 'Mi muñeca es de hierro. Se llama Pesada.', '¿Para qué sirve esto? ¿Y esto? ¿Y esto? Acá nadie contesta esa pregunta.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['corazon', 'taberna'], dice: ['El piso quema si te quedás quieto. ¡Por eso no me quedo quieto!', 'Metí un engranaje donde no iba. Nadie se dio cuenta.', 'De grande voy a ser volcán.'] },
  { id: 'aprendiz', oficio: 'aprender', ronda: ['martillo', 'corazon', 'crisol'], dice: ['Llevo tres años barriendo limaduras. El cuarto me dejan tocar algo.', 'Pregunté para qué servía una pieza y me mandaron a buscar carbón. Había carbón.', 'Mi bisabuela también fue aprendiza. Le duró poco.'] },
  { id: 'vecina', ella: true, oficio: 'los techos de cobre', ronda: ['corazon', 'taberna'], dice: ['Los techos son curvos para que la ceniza resbale. Y porque quedan lindos.', 'Cuando llueve ceniza salgo a barrer. Cuando para, también.', 'El cobre canta cuando se enfría, a la noche. Escuchá.'] },
  { id: 'vecino', oficio: 'el carbón', ronda: ['taberna', 'corazon'], dice: ['No estoy sucio. Es el color del oficio.', 'Hicimos las máquinas de los cinco faros. Las cinco. A mano.', 'Un faro nuestro no se apaga solo. Jamás. Fijate vos.'] },
];
