import { vestuario } from '../../senores/ropa';
import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Yara', 'Nayeli', 'Araí', 'Sachá', 'Itatí', 'Ceiba', 'Anahí', 'Killa', 'Mayú', 'Suyay', 'Iracema', 'Orquídea'],
  el: ['Tupac', 'Yatel', 'Caleu', 'Aruá', 'Tambo', 'Kuntur', 'Itaé', 'Ñancu', 'Guarán', 'Ulises', 'Nahuel', 'Copaí'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, nombre: 'Abuela Liana', oficio: 'quien escucha', puesto: 'altar', dice: ['Esta escalera la hicieron para gente más alta. Mucho más alta.', 'Si te quedás quieta la cabeza, oís crecer las cosas.', 'Abajo mandan los grandes. Arriba, los que saben cuándo callarse.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Dos frutas por un farol. Tres si el farol no hace ruido.', 'No acepto hojas. Acá sobran.', 'Lo que ves es lo que hay. Lo que no ves, se camufló.'] },
  { id: 'tabernera', ella: true, oficio: 'El Colmillo', puesto: 'barra', dice: ['El colmillo de la entrada es de verdad. El dueño no volvió a buscarlo.', 'Jugo de lo que haya caído hoy.', 'Se come con las manos. Contalas al terminar.'] },
  { id: 'nodriza', ella: true, oficio: 'la nidada', puesto: 'nido', dice: ['Shhh. El del medio ya patea.', 'Nacen del tamaño de un gato. El gato no está de acuerdo.', 'Les canto bajito. Si salen afinados, es por mí.'] },
  { id: 'rastreador', oficio: 'la guardia de la selva', ronda: ['puerta', 'corazon', 'atalaya'], vela: true, dice: ['Pisá donde piso. Donde no piso, menos.', 'De noche se oyen pasos. Contá las patas antes de asustarte.', 'La costura de Tinta huele a libro. No me gusta.'] },
  { id: 'rastreador', ella: true, oficio: 'la guardia de la selva', ronda: ['atalaya', 'puerta', 'corazon'], vela: true, dice: ['Yo a vos te vi venir hace rato.', 'Un arbusto que respira no es un arbusto.', 'Los grandes no son malos. Son grandes.'] },
  { id: 'botica', ella: true, oficio: 'la botica', puesto: 'botica', dice: ['Esta raíz cura. Esta otra también, pero no avisa de qué.', 'Si pica, es que está trabajando.', 'No toques eso. Eso tampoco. Mejor manos atrás.'] },
  { id: 'tallador', oficio: 'el tallado', puesto: 'talla', dice: ['Tallo el animal que ya está adentro del tronco.', 'Un hueso así de grande no se talla: se le pide permiso.', 'Hice una canoa. Acá no hay río, pero quedó preciosa.'] },
  { id: 'vigia', oficio: 'el árbol alto', puesto: 'atalaya', dice: ['Desde arriba se ve todo verde. Es un trabajo relajado.', 'Si las aves se callan todas juntas, bajo rápido.', 'Una vez saludé a un cuello. La cabeza estaba más arriba.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['¡Las costillas son mi casa!', 'Yo voy a tener uno y le voy a poner Migaja.', 'La Abuela dice que las hormigas escriben. Yo les dejo tinta.'] },
  { id: 'vecina', ella: true, oficio: 'la huerta', ronda: ['patio', 'taberna', 'corazon'], dice: ['Planté un poroto el lunes. Hoy vivo adentro.', 'Acá no se riega: se le pide a la lluvia que afloje.', 'El camino de ayer hoy es un helecho.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['Encontré un diente. No es mío, es más grande que yo.', '¡Rugí! Dale, rugí.', 'Juego a las escondidas con una lagartija. Va ganando.'] },
  { id: 'vecino', oficio: 'las lianas', ronda: ['corazon', 'taberna', 'patio'], dice: ['Una liana buena aguanta a diez. Una mala, a nueve.', 'Los de los Palmares me compran soga. Dicen que la suya se moja.', 'Trenzo desde chico. El pelo también.'] },
];
export const aspecto = vestuario('selva', {
  mercader: { ropa: '#b0763a', otra: '#c98f4a', bajo: '#4a3524', filo: '#5f8f3a', cabeza: 'hojas', barba: 0.06 }, tabernera: { ropa: '#8a4a34', otra: '#8a4a34', bajo: '#4a3524', filo: '#e0b040', cabeza: 'trenzas', falda: true, delantal: '#d8cba8' }, nodriza: { ropa: '#c9b27a', otra: '#c9b27a', bajo: '#5a4632', filo: '#6f9a4a', cabeza: 'hojas', falda: true, delantal: '#8fae6a' },
  rastreador: { ropa: '#3f6330', otra: '#4f7a3a', bajo: '#4a3524', filo: '#e8ddc4', cabeza: 'hueso' }, botica: { ropa: '#5a7a5f', otra: '#5a7a5f', bajo: '#3f4a34', filo: '#d8c04a', cabeza: 'capucha', capa: '#3a5a3f', falda: true }, tallador: { ropa: '#7a5a3a', otra: '#7a5a3a', bajo: '#3f3020', filo: '#c9a86a', cabeza: 'suelto', barba: 0.09, delantal: '#5c4030' },
  vigia: { ropa: '#6f9a4a', otra: '#3f6330', bajo: '#4a3524', filo: '#e0b040', cabeza: 'hojas', capa: '#2f5a2c' }, nina: { ropa: '#d8a03a', otra: '#d8a03a', bajo: '#5a4028', filo: '#c9463d', cabeza: 'trenzas', falda: true }, nino: { ropa: '#7aa04a', otra: '#c9a24a', bajo: '#5a4028', filo: '#5a4028', cabeza: 'suelto' },
  vecina: { ropa: '#a8603a', otra: '#a8603a', bajo: '#4a3524', filo: '#8fbf5a', cabeza: 'hojas', falda: true }, vecino: { ropa: '#8f9a5a', otra: '#7a8648', bajo: '#4a3524', filo: '#e8ddc4', cabeza: 'suelto' },
}, {
  // Otros trajes para los que no tienen un oficio a la vista.
  vecina: [{ ropa: '#6f8f5a', otra: '#6f8f5a', bajo: '#4a3524', filo: '#d8c04a', cabeza: 'peinado', falda: true, extra: 'collar', tonoExtra: '#c9463d' }, { ropa: '#c98f4a', otra: '#c98f4a', bajo: '#5a4028', filo: '#e8ddc4', cabeza: 'peinado', gorro: 'flores', falda: true, extra: 'delantal', tonoExtra: '#8fae6a' }, { ropa: '#7a5a6a', otra: '#7a5a6a', bajo: '#4a3524', filo: '#e0b040', cabeza: 'trenzas', falda: true }],
  vecino: [{ ropa: '#a8703a', otra: '#8a5a30', bajo: '#4a3524', filo: '#6f9a4a', cabeza: 'hojas', extra: 'bolso', tonoExtra: '#6a4a30' }, { ropa: '#5a7a6a', otra: '#4a6858', bajo: '#3f3020', filo: '#c9463d', cabeza: 'peinado', gorro: 'vincha', barba: 0.05 }, { ropa: '#6a6a44', otra: '#7a7a50', bajo: '#4a3524', filo: '#d9bd74', cabeza: 'peinado', gorro: 'paja', extra: 'herramientas' }],
  nina: [{ ropa: '#8fae5a', otra: '#8fae5a', bajo: '#5a4028', filo: '#e8a0a0', cabeza: 'peinado', gorro: 'flores', falda: true }], nino: [{ ropa: '#c9703a', otra: '#c9703a', bajo: '#4a3524', filo: '#8fbf5a', cabeza: 'hojas' }, { ropa: '#5f8a7a', otra: '#c9b27a', bajo: '#5a4028', filo: '#5a4028', cabeza: 'peinado' }],
}, { piel: ['#b9835c', '#8f5f40', '#6d4732', '#a87450'], pelo: ['#1f1712', '#2c1e17', '#3f2c20'] });
