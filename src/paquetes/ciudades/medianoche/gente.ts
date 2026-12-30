import { vestuario } from '../../senores/ropa';
import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Morgana', 'Lenore', 'Drusila', 'Ofelia', 'Selene', 'Carmila', 'Perséfone', 'Lucrecia', 'Minerva', 'Hécate', 'Belladona', 'Ligeia'],
  el: ['Vladimir', 'Ambrosio', 'Lázaro', 'Mortimer', 'Igor', 'Edgar', 'Casimiro', 'Balthasar', 'Drácon', 'Silvestre', 'Teodoro', 'Crispín'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, nombre: 'Condesa Vigilia', oficio: 'la dueña de casa', puesto: 'trono', dice: ['Tengo cuarenta habitaciones y ninguna cortina clara.', 'No es que odie el sol. Tuvimos una discusión.', 'Si oís un piano, soy yo. Si oís dos, no preguntes.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Velas, espejos usados y buena suerte de segunda mano.', 'Los espejos salen baratos. Acá casi nadie los necesita.', 'Compro miel. Endulza hasta este clima.'] },
  { id: 'tabernera', ella: true, oficio: 'La Última Vela', puesto: 'barra', dice: ['El trago rojo es de remolacha. SIEMPRE fue de remolacha.', 'Cerramos al amanecer. O sea, casi nunca.', 'Sentate de espaldas a la pared. No por nada: es más cómodo.'] },
  { id: 'velador', oficio: 'la guardia de la noche', ronda: ['puerta', 'muralla', 'corazon'], vela: true, dice: ['Las doce y sereno. Acá siempre son las doce.', 'Conté los murciélagos. Falta uno. Hola, Ernesto.', 'Si te sigue una sombra, fijate si es la tuya.'] },
  { id: 'velador', ella: true, oficio: 'la guardia de la noche', ronda: ['campanario', 'corazon', 'puerta'], vela: true, dice: ['Vigilo el camposanto. Son muy tranquilos.', 'De los Palmares llega música. No bailé. Moví un pie.', 'Alto. ¿Quién vive? Es una pregunta en serio.'] },
  { id: 'relojero', oficio: 'los relojes', puesto: 'relojes', dice: ['Todos dan la hora justa. Cada uno la suya.', 'Arreglé uno que iba para atrás. Me pidieron que lo desarreglara.', 'El tiempo acá no pasa: pasea.'] },
  { id: 'bibliotecaria', ella: true, oficio: 'la biblioteca', puesto: 'libros', dice: ['Los de terror están en Infantiles.', 'Ese libro muerde. El de al lado, sólo opina.', 'Silencio, por favor. Hay gente descansando. Afuera, en el jardín de piedra.'] },
  { id: 'carpintero', oficio: 'las cajas a medida', puesto: 'cajas', dice: ['Hago camas con tapa. Para la luz, ¿eh? Para la luz.', 'Mido a ojo. Vos, uno setenta. No te asustes, es costumbre.', 'Madera seca, clavo negro y forro de seda. Se duerme bárbaro.'] },
  { id: 'jardinero', oficio: 'el camposanto', puesto: 'camposanto', dice: ['Las flores las cambio yo. Todos los días. Alguien tiene que acordarse.', 'Los vecinos de acá no se quejan nunca.', 'Riego de noche. De día no sé qué es.'] },
  { id: 'campanera', ella: true, oficio: 'el campanario', puesto: 'campanario', dice: ['Toco trece. La última es de regalo.', 'Desde arriba se ve la Selva. Verde. Qué falta de sutileza.', 'Los murciélagos no molestan. Molestan las palomas.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['Mi amiga imaginaria dice que hola. Está atrás tuyo.', '¿Querés ver mi araña? Se llama Pompón.', 'No tengo miedo a la oscuridad. Ella me tiene miedo a mí.'] },
  { id: 'vecina', ella: true, oficio: 'las velas', ronda: ['taberna', 'corazon', 'patio'], dice: ['Una vela dura una charla. Dos velas, una amistad.', 'Hace doscientos años que digo «mañana salgo».', 'Qué linda bufanda tendrías, si tuvieras.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['¡Bu! …¿Nada? ¿Ni un poquito?', 'Mi abuelo es muy viejo. Muy, muy viejo. Muy.', 'Junto telarañas. Tengo una de mil puntos.'] },
  { id: 'vecino', oficio: 'pasear', ronda: ['corazon', 'taberna', 'patio'], dice: ['Linda noche. Como ayer. Y como mañana.', 'Salgo a tomar la luna.', 'Los de Tinta me caen bien. Tan pálidos.'] },
];
export const aspecto = vestuario('noche', {
  mercader: { ropa: '#5a4a34', otra: '#5a4a34', bajo: '#2a2430', filo: '#c9a24a', cabeza: 'galera', barba: 0.05 }, tabernera: { ropa: '#7a2438', otra: '#7a2438', bajo: '#1d1626', filo: '#c9c6dc', cabeza: 'suelto', falda: true, delantal: '#2a2430' }, velador: { ropa: '#2c2438', otra: '#2c2438', bajo: '#1d1626', filo: '#8a6fc0', cabeza: 'capucha', capa: '#241c34' },
  relojero: { ropa: '#4a5268', otra: '#4a5268', bajo: '#2a2430', filo: '#d0a052', cabeza: 'galera' }, bibliotecaria: { ropa: '#34405a', otra: '#34405a', bajo: '#1d1626', filo: '#c9c6dc', cabeza: 'trenzas', falda: true, capa: '#28304a' }, carpintero: { ropa: '#5f5868', otra: '#5f5868', bajo: '#2a2430', filo: '#8a8494', cabeza: 'suelto', barba: 0.08, delantal: '#3a2c30' },
  jardinero: { ropa: '#4a5a48', otra: '#4a5a48', bajo: '#2a2a28', filo: '#a8b48a', cabeza: 'capucha' }, campanera: { ropa: '#6a3f6a', otra: '#6a3f6a', bajo: '#1d1626', filo: '#d0a052', cabeza: 'suelto', capa: '#3a2348', falda: true, cuello: true }, nina: { ropa: '#2a2430', otra: '#2a2430', bajo: '#1d1626', filo: '#e8e4f0', cabeza: 'trenzas', falda: true }, nino: { ropa: '#3a3448', otra: '#6a3f4a', bajo: '#1d1626', filo: '#c9c6dc', cabeza: 'suelto' },
  vecina: { ropa: '#4a3a5a', otra: '#4a3a5a', bajo: '#1d1626', filo: '#c23a5a', cabeza: 'suelto', falda: true, cuello: true, capa: '#2a2038' }, vecino: { ropa: '#3a3a48', otra: '#3a3a48', bajo: '#1d1626', filo: '#a02840', cabeza: 'galera', capa: '#241c34' },
}, {
  // Otros trajes para los que no tienen un oficio a la vista.
  vecina: [{ ropa: '#3a4a5a', otra: '#3a4a5a', bajo: '#1d1626', filo: '#c9c6dc', cabeza: 'peinado', falda: true, extra: 'chal', tonoExtra: '#5a3a5a' }, { ropa: '#6a3040', otra: '#6a3040', bajo: '#1d1626', filo: '#3a2a38', cabeza: 'peinado', gorro: 'campana', falda: true }, { ropa: '#4a4458', otra: '#4a4458', bajo: '#1d1626', filo: '#d0a052', cabeza: 'rodete', falda: true, extra: 'collar', tonoExtra: '#c9c6dc' }],
  vecino: [{ ropa: '#4a3a34', otra: '#4a3a34', bajo: '#241e24', filo: '#8a8494', cabeza: 'peinado', extra: 'panuelo', tonoExtra: '#7a2438' }, { ropa: '#3f4a5a', otra: '#3f4a5a', bajo: '#1d1a26', filo: '#2c2834', cabeza: 'peinado', gorro: 'boina', barba: 0.06 }, { ropa: '#54405a', otra: '#54405a', bajo: '#1d1626', filo: '#d0a052', cabeza: 'galera' }],
  nina: [{ ropa: '#5a3a5f', otra: '#5a3a5f', bajo: '#1d1626', filo: '#e8e4f0', cabeza: 'peinado', falda: true }], nino: [{ ropa: '#4a5268', otra: '#4a5268', bajo: '#1d1626', filo: '#3a3040', cabeza: 'peinado', gorro: 'boina' }, { ropa: '#5a3a3a', otra: '#3a3448', bajo: '#1d1626', filo: '#c9c6dc', cabeza: 'capucha' }],
}, { piel: ['#dcd6e4', '#cfc8da', '#d8c8cc', '#b8a8b4'], pelo: ['#1b1622', '#2c2434', '#e4e0ec', '#4a2030'], ojos: '#8a2840' });
