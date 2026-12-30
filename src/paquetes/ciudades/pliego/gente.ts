import type { Color } from '../../../motor/tipos';
import { vestuario } from '../../senores/ropa';
import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Tilde', 'Cursiva', 'Coma', 'Página', 'Rima', 'Letra', 'Prosa', 'Estrofa', 'Carilla', 'Vocal', 'Comilla', 'Fábula'],
  el: ['Renglón', 'Boceto', 'Guion', 'Punto', 'Asterisco', 'Paréntesis', 'Trazo', 'Margen', 'Prólogo', 'Garabato', 'Epílogo', 'Acento'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, nombre: 'Doña Viñeta', oficio: 'quien dibuja', puesto: 'tablero', dice: ['Este castillo lo hice en una tarde. Se nota en la torre izquierda.', 'Me dibujé sola. La nariz me salió al tercer intento.', 'Acá afuera falta algo. No sé si un árbol o un argumento.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Cambio colores. Acá valen una fortuna.', 'Este nabo es violeta. ¡VIOLETA! ¿Entendés lo que es eso?', 'Pago con papel. Es lo que hay. Literalmente.'] },
  { id: 'tabernera', ella: true, oficio: 'El Globo Vacío', puesto: 'barra', dice: ['Café negro. El único color que manejamos.', 'La gente viene, abre la boca y el globo sale vacío. Días así.', 'No mojes la mesa. Ni te mojes vos.'] },
  { id: 'trazo', oficio: 'la guardia del margen', ronda: ['puerta', 'muralla', 'corazon'], vela: true, dice: ['No te salgas del renglón.', 'De noche el papel se ve igual. Es práctico.', 'Llueve poco. Por suerte. Somos de papel.'] },
  { id: 'trazo', ella: true, oficio: 'la guardia del margen', ronda: ['lapiz', 'corazon', 'puerta'], vela: true, dice: ['Del otro lado de la costura hay árboles con todos los colores. Qué ruido.', 'Vigilo que nadie doble una esquina.', 'Alto ahí. …Quedaste bien en esa pose. Seguí.'] },
  { id: 'imprentero', oficio: 'la imprenta', puesto: 'imprenta', dice: ['Imprimo las noticias de ayer. Las de hoy todavía están húmedas.', 'Una vez salió todo al revés. Fue nuestro número más vendido.', 'Cuidado con los dedos. Los de Punto quedaron en la tapa.'] },
  { id: 'correctora', ella: true, oficio: 'la corrección', puesto: 'goma', dice: ['«Haiga» no. Acá, no.', 'Borro despacito. Si aprieto, queda un agujero.', 'Ese sombrero lleva acento.'] },
  { id: 'tintorero', oficio: 'la tinta', puesto: 'tinta', dice: ['Negro humo, negro noche, negro lunes. Tengo tres.', 'La tinta no se saca. La paciencia, tampoco.', 'Una gota hizo la laguna. Fue un estornudo.'] },
  { id: 'vigia', oficio: 'el lápiz', puesto: 'lapiz', dice: ['Desde la punta se ve el borde de la hoja.', 'A este lápiz hay que sacarle punta una vez por año. Viene todo el pueblo.', 'Vi algo colorido en la Selva. Tuve que sentarme.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['Me dibujé un perro. Ahora no se quiere ir.', '¿Vos sos de color a propósito?', 'Si corro muy rápido, me quedan rayitas atrás.'] },
  { id: 'vecina', ella: true, oficio: 'los dobleces', ronda: ['patio', 'taberna', 'corazon'], dice: ['Con una hoja hago una grulla. Con dos, una discusión de grullas.', 'Dormí doblada en cuatro. No lo recomiendo.', 'Qué viento. Agarrame una esquina.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['¡PUM! ¡CRASH! …Es que acá los ruidos se escriben.', 'Yo soy un boceto. Cuando crezca me pasan en limpio.', 'Ta-te-ti. Elegí: ¿cruz o círculo?'] },
  { id: 'vecino', oficio: 'los finales', ronda: ['corazon', 'taberna', 'patio'], dice: ['Escribo finales. Los principios los hace otro.', 'Continuará.', 'Y vivieron felices. ¿Ves? Ya está. Es facilísimo.'] },
];
const T: Color = '#18171b', P: Color = '#f4f1e8', G: Color = '#9b9994', O: Color = '#4a494e';
export const aspecto = vestuario('tinta', {
  mercader: { ropa: G, otra: P, bajo: T, filo: T, cabeza: 'galera' }, tabernera: { ropa: T, otra: T, bajo: T, filo: P, cabeza: 'suelto', falda: true, delantal: P }, trazo: { ropa: T, otra: T, bajo: T, filo: P, cabeza: 'papel' }, imprentero: { ropa: P, otra: P, bajo: O, filo: T, cabeza: 'papel', delantal: T, barba: 0.06 },
  correctora: { ropa: O, otra: O, bajo: T, filo: P, cabeza: 'trenzas', falda: true, cuello: true }, tintorero: { ropa: O, otra: T, bajo: T, filo: G, cabeza: 'suelto', delantal: G }, vigia: { ropa: P, otra: G, bajo: T, filo: T, cabeza: 'capucha', capa: G }, nina: { ropa: P, otra: P, bajo: T, filo: T, cabeza: 'trenzas', falda: true, rayas: true },
  vecina: { ropa: G, otra: G, bajo: T, filo: T, cabeza: 'suelto', falda: true, capa: P }, nino: { ropa: P, otra: T, bajo: O, filo: T, cabeza: 'papel', rayas: true }, vecino: { ropa: P, otra: P, bajo: G, filo: T, cabeza: 'galera', barba: 0.09, capa: T },
}, {
  // Otros trajes para los que no tienen un oficio a la vista.
  vecina: [{ ropa: P, otra: P, bajo: T, filo: T, cabeza: 'peinado', falda: true, rayas: true, extra: 'panuelo', tonoExtra: G }, { ropa: O, otra: O, bajo: T, filo: P, cabeza: 'peinado', gorro: 'vincha', falda: true }, { ropa: P, otra: P, bajo: T, filo: G, cabeza: 'rodete', falda: true }],
  vecino: [{ ropa: T, otra: P, bajo: T, filo: G, cabeza: 'peinado', extra: 'panuelo', tonoExtra: P }, { ropa: G, otra: G, bajo: O, filo: T, cabeza: 'peinado', gorro: 'boina', rayas: true }, { ropa: P, otra: G, bajo: T, filo: T, cabeza: 'papel', extra: 'panuelo', tonoExtra: O }],
  nina: [{ ropa: G, otra: G, bajo: T, filo: P, cabeza: 'peinado', falda: true }], nino: [{ ropa: O, otra: P, bajo: T, filo: T, cabeza: 'peinado', gorro: 'boina' }, { ropa: P, otra: P, bajo: T, filo: T, cabeza: 'peinado', rayas: true }],
}, { piel: ['#fbf9f3', '#f0ede4', '#e2dfd6', '#d2cfc8'], pelo: [T, '#38373c', G, '#e8e5dc'], ojos: T });
