import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Remedios', 'Dolores', 'Consuelo', 'Jacinta', 'Refugio', 'Paloma', 'Encarnación', 'Soledad', 'Amparo', 'Milagros', 'Rosario', 'Trinidad'],
  el: ['Anselmo', 'Casimiro', 'Evaristo', 'Fidel', 'Gregorio', 'Hilario', 'Jeremías', 'Lázaro', 'Nicanor', 'Porfirio', 'Severo', 'Zacarías'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la jefa de estación', puesto: 'estacion', dice: ['El próximo tren sale cuando haya vías. Las vías, cuando haya tren.', 'Este pueblo se fundó en una parada de cinco minutos.', 'La máquina de la plaza todavía tiene presión. Le hablo a la mañana, por las dudas.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Agua, cobre y sombreros. En ese orden de urgencia.', 'Le vendo hierro al castillo y cobre a los de metal. Yo no me peleo con nadie.', 'Si regatean, me saco el sombrero. Es una advertencia.'] },
  { id: 'tabernera', ella: true, oficio: 'La Última Caldera', puesto: 'barra', dice: ['Zarzaparrilla tibia. Fría no existe, es una leyenda.', 'El piano toca solo. Mal, pero solo.', 'Las discusiones, afuera. Al mediodía, afuera. Y a la sombra, si se puede.'] },
  { id: 'comisario', oficio: 'la ley', puesto: 'oficina', dice: ['Acá hay una sola ley: el que ensucia, barre.', 'La celda la usamos de despensa. Es fresca.', 'Vi pasar una carreta sin caballos. La multé igual.'] },
  { id: 'jinete', ella: true, oficio: 'la guardia del cañón', ronda: ['puerta', 'corazon', 'tanque'], vela: true, dice: ['Buenas noches. Si es que son buenas.', 'De noche la roca suena. Es que se enfría. Casi siempre.', 'Desde la meseta se ven las luces de Voltaje. Parecen estrellas que se cansaron.'] },
  { id: 'jinete', oficio: 'la guardia del cañón', ronda: ['tanque', 'puerta', 'corazon'], vela: true, dice: ['Cuido el tanque. Sin tanque no hay pueblo.', 'El que viene de la selva trae barro. El que viene del castillo trae papeles.', 'Quieto. Tenías un bicho en el hombro.'] },
  { id: 'herrero', oficio: 'el taller de vapor', puesto: 'yunque', dice: ['Si pierde vapor, está vivo. Si no pierde, preocupate.', 'Cada engranaje empuja a otro. Como la gente, con menos quejas.', 'Hice un reloj que atrasa a propósito. Se vende muchísimo.'] },
  { id: 'telegrafista', ella: true, oficio: 'el telégrafo', puesto: 'telegrafo', dice: ['Punto, punto, raya. Eso fue un estornudo, perdón.', 'Llegó un mensaje de Noche Larga. Decía «no contesten». No contesté.', 'El hilo pasa por encima de la costura. Del otro lado, alguien lo escucha.'] },
  { id: 'aguatera', ella: true, oficio: 'el agua', puesto: 'tanque', dice: ['Un balde por persona, dos por caballo. El caballo no discute.', 'Llueve arena más seguido que agua. La arena no se toma.', 'Subir es fácil. Con el balde lleno es otra historia.'] },
  { id: 'buscador', oficio: 'buscar oro', ronda: ['patio', 'taberna', 'puerta'], dice: ['Encontré oro una vez. Era un botón, pero qué botón.', 'La veta está abajo de la meseta. De cuál, no te digo.', 'Treinta años cavando. El pozo quedó muy lindo.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['¡Chuuu chuuu! Correte de la vía.', 'Yo manejo la máquina. Cuando nadie mira, y sin que ande.', 'Atrapé una lagartija. O ella me atrapó a mí, no sé.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['El cactus se llama Ramón. No lo abraces.', 'Un día va a salir el tren y yo voy a estar arriba.', 'Tu sombrero es raro. Ah, es tu pelo.'] },
  { id: 'vecino', oficio: 'las cabras', ronda: ['puerta', 'taberna', 'corazon'], dice: ['Una cabra se comió mi contrato. Ahora la cabra tiene un campo.', 'A la sombra se habla mejor.', 'El polvo no se barre. Se cambia de lugar.'] },
  { id: 'vecina', ella: true, oficio: 'los sombreros', ronda: ['corazon', 'patio', 'taberna'], dice: ['Un sombrero dice quién sos. El tuyo no dice nada, porque no tenés.', 'Ala ancha para el sol, ala corta para el apuro.', 'Hago uno para una reina. Me pidió que pinche.'] },
];
