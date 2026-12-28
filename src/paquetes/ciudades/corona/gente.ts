import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Isolda', 'Leonor', 'Brisa', 'Aldonza', 'Ginebra', 'Melisenda', 'Urraca', 'Violante', 'Elvira', 'Jimena', 'Beatriz', 'Constanza'],
  el: ['Rodrigo', 'Tristán', 'Lope', 'Gonzalo', 'Beltrán', 'Ramiro', 'Fadrique', 'Hernán', 'Ordoño', 'Martín', 'Suero', 'Diego'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la reina', puesto: 'trono', dice: ['Una corona no pesa. Lo que pesa es que te miren.', 'Mi reino termina donde empieza el hilo rojo. Del otro lado no sé qué juran.', 'Podés sentarte. En el trono no, pero en todo lo demás sí.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Tela, clavos y buena voluntad. Lo tercero no lo vendo.', 'Una vez le compré una luz a uno de Voltaje. Se apagó cuando se enojó.', 'Precio justo, por decreto. El decreto lo escribí yo.'] },
  { id: 'tabernera', ella: true, oficio: 'El Escudo Roto', puesto: 'barra', dice: ['El escudo se rompió acá adentro. Por eso el nombre.', 'Estofado de la casa. No preguntes de qué casa.', 'Los caballeros pagan última ronda. También es decreto.'] },
  { id: 'caballero', oficio: 'la guardia del rey', ronda: ['puerta', 'muralla', 'corazon'], vela: true, dice: ['Juré defender este prado. Es un prado bastante grande.', 'Una armadura limpia dice mucho. Principalmente, que no hubo pelea.', 'De noche se ve brillar Voltaje al norte. Da ganas de ir, y da ganas de no ir.'] },
  { id: 'caballero', ella: true, oficio: 'la guardia de la reina', ronda: ['corazon', 'puerta', 'torre'], vela: true, dice: ['Alto ahí. Listo, ya está. Es que me gusta decirlo.', 'Mi espada se llama Miércoles. Es larga y nadie la espera.', 'Si suena el cuerno son visitas. Si suena dos veces, son muchas.'] },
  { id: 'herrero', oficio: 'la armería', puesto: 'yunque', dice: ['Un yelmo se hace a medida o no se hace.', 'Los de Cañón Rojo me mandan hierro. Vibra un poco, pero es buen hierro.', 'Escudo abollado, escudo usado. Yo a los nuevos no les creo.'] },
  { id: 'cronista', ella: true, oficio: 'las crónicas', puesto: 'cronicas', dice: ['Antes el mundo era sólo nuestro. Está escrito. También está escrito que no.', 'Llevo la cuenta de los reyes. Hubo uno que duró un almuerzo.', 'Anoto lo que veo del otro lado de la costura. Nadie me cree lo del papel.'] },
  { id: 'panadero', oficio: 'el horno', puesto: 'horno', dice: ['La hogaza se golpea abajo. Si suena hueco, está.', 'El castillo pide pan blanco y el pueblo pide mucho pan. Hago los dos.', 'Con un horno prendido nadie se siente extranjero.'] },
  { id: 'vigia', ella: true, oficio: 'la torre', puesto: 'torre', dice: ['Desde arriba el mundo parece una colcha remendada.', 'Conté ocho tierras. Una era distinta cada vez que miraba.', 'Si ves una sombra grande, no es una nube. Las nubes no bajan a mirar.'] },
  { id: 'juglar', oficio: 'las canciones', ronda: ['taberna', 'corazon', 'puerta'], dice: ['Tengo una canción de tu viaje. Todavía no sé cómo termina.', 'Rimo por comida. Por comida buena, rimo bien.', 'En Tinta aplauden sin hacer ruido. Impresiona.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['¡Rendite! …Bueno, después.', 'De grande voy a ser caballero. Ya tengo el caballo, falta el caballo.', 'La reina me dejó probarme la corona. Me quedó de collar.'] },
  { id: 'noble', oficio: 'la corte', ronda: ['corazon', 'sala', 'taberna'], dice: ['Mi familia tiene escudo, lema y goteras.', 'Se dice «majestad». A mí, con «señor» me alcanza.', 'Hay quien quiere quedarse con las tierras del vecino. No doy nombres. Rima con Cardo.'] },
  { id: 'vecina', ella: true, oficio: 'la huerta', ronda: ['patio', 'taberna', 'corazon'], dice: ['La tierra de acá es buena. La del otro lado de la costura es de fierro.', 'Los nabos no saben de reyes. Salen igual.', 'Si vas al cañón, llevá agua. Si volvés, traé sombrero.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['Vi un señor de metal. Me saludó. Le devolví el saludo.', '¿El hilo rojo quién lo cosió? Porque tiene un nudo.', 'Yo soy el dragón. Vos corré.'] },
];
