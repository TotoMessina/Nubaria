import type { Color } from '../../motor/tipos';

export type Meta =
  | { tipo: 'traer'; pide: Record<string, number> }
  | { tipo: 'vencer'; cuantos: number }
  | { tipo: 'faros'; cuantos: number };

export interface Mision {
  /** Único y permanente: queda en las partidas guardadas. */
  id: string;
  pedido: string[];
  /** Lo que dice si volvés sin terminar. */
  espera: string;
  gracias: string[];
  meta: Meta;
  premio: { cosas?: Record<string, number>; corazon?: true; manto?: true };
}

export interface Personaje {
  id: string;
  nombre: string;
  bioma: string;
  capa: Color;
  llama: Color;
  adorno: 'hojas' | 'ala' | 'sombrero' | 'pluma';
  /** Tono de la voz, en Hz. */
  voz: number;
  /** De qué se hace el techo de su refugio. */
  techo: string;
  misiones: Mision[];
  /** Cuando ya no tiene nada para pedir. */
  despedida: string[];
}

export const personajes: Personaje[] = [
  {
    id: 'tila', nombre: 'Tila', bioma: 'bosque', capa: '#5fae7c', llama: '#ffd36b', adorno: 'hojas', voz: 520, techo: 'base:fronda',
    misiones: [
      {
        id: 'tila-lena', meta: { tipo: 'traer', pide: { 'base:tronco': 6 } }, premio: { cosas: { 'base:lampara': 3 } },
        pedido: ['¡Una cara nueva! Soy Tila, y soy candil: mientras me arda la cabeza, sigo de buen humor.', 'La bruma subió hace tanto que ya nadie viene de visita. Traeme 6 troncos y te preparo lámparas. De noche las vas a querer.'],
        espera: 'Los troncos son esos palos claros que sostienen las copas. Con 6 me arreglo.',
        gracias: ['Perfectos, sequitos. Tomá tres lámparas.', 'Poné una donde duermas. Los jirones no soportan la luz: son pedazos de bruma que se olvidaron de qué eran.'],
      },
      {
        id: 'tila-bayas', meta: { tipo: 'traer', pide: { 'jardin:baya': 4 } }, premio: { cosas: { 'jardin:semilla-nabo': 2, 'jardin:semilla-soplo': 2 } },
        pedido: ['¿Viste las bayas que flotan atadas a su mata? Juntame 4, que quiero hacer dulce.', 'Cosechalas con cuidado y la planta te vuelve a dar.'],
        espera: 'Cuatro bayas nube. Si llueve crecen que da gusto.',
        gracias: ['¡Mirá cómo tiran para arriba! Te cambio el favor por semillas de otras islas.', 'Ormo cultivaba nabos de brasa en la nieve. Si lo encontrás, decile que su huerta sigue acá.'],
      },
      {
        id: 'tila-noche', meta: { tipo: 'vencer', cuantos: 2 }, premio: { corazon: true },
        pedido: ['Anoche los jirones rondaron el refugio hasta el amanecer. Se me achicó la llama del susto.', '¿Te animás a deshacer 2? Se frenan justo antes de embestir: ese es tu momento.'],
        espera: 'Salen de noche, lejos de las luces. No vayas con la vida baja.',
        gracias: ['Esta noche voy a dormir. Te paso un poco de mi fuego: a mí me vuelve a crecer.', 'Ahora tenés un corazón más.'],
      },
    ],
    despedida: ['El dulce quedó riquísimo. Pasá cuando quieras, que siempre hay luz.'],
  },
  {
    id: 'ormo', nombre: 'Ormo', bioma: 'escarcha', capa: '#5a7fc0', llama: '#bfe6fb', adorno: 'ala', voz: 230, techo: 'escarcha:hielo',
    misiones: [
      {
        id: 'ormo-faro', meta: { tipo: 'faros', cuantos: 1 }, premio: { cosas: { 'escarcha:farol': 4 } },
        pedido: ['Mm. Pisás fuerte. Bien: el hielo respeta a los que pisan fuerte.', 'Yo cuidaba los faros. Los cinco. Una noche se apagaron juntos y la bruma trepó. Encendé uno, el que quieras, y vení a contarme si todavía alumbra.'],
        espera: 'Cada faro pide 4 esquirlas. Buscá los haces rojos: marcan dónde están.',
        gracias: ['Lo vi desde acá. Hacía años que no veía una sombra bien marcada.', 'Llevate estos faroles. Los hacía para el camino, cuando había camino.'],
      },
      {
        id: 'ormo-hielo', meta: { tipo: 'traer', pide: { 'escarcha:hielo': 8, 'base:esquirla': 2 } }, premio: { cosas: { 'clima:pararrayos': 1, 'jardin:compota': 2 } },
        pedido: ['Los faros necesitan lentes, y las mías se rajaron con la última tormenta.', '8 bloques de hielo y 2 esquirlas. Yo las pulo, tengo tiempo.'],
        espera: 'Hielo hay por todos lados. Fijate de no patinar hasta el borde.',
        gracias: ['Buen hielo, sin burbujas. Tomá un pararrayos: con esto no se te arruina nada.', 'Te cuento algo que no le dije a Tila. La bruma no es humo. Es aliento.'],
      },
      {
        id: 'ormo-tres', meta: { tipo: 'faros', cuantos: 3 }, premio: { corazon: true },
        pedido: ['Abajo de todo duerme algo muy grande. La bruma es lo que respira.', 'Los faros le marcaban el ritmo, como quien acuna. Sin ellos sueña mal, y los jirones son eso: pesadillas sueltas. Encendé 3 faros y vamos a ver si se calma.'],
        espera: 'Tres faros encendidos. Contalos arriba a la izquierda, que para eso están.',
        gracias: ['¿Sentís? Respira más parejo. Hiciste un trabajo de farero, y de los buenos.', 'Esto es tuyo: un corazón más. Lo vas a necesitar cuando estén los cinco.'],
      },
    ],
    despedida: ['Cuando estén los cinco encendidos, quizá abra los ojos. No sé si eso es bueno.'],
  },
  {
    id: 'pipa', nombre: 'Pipa', bioma: 'hongos', capa: '#8a5fb0', llama: '#c8ff9e', adorno: 'sombrero', voz: 700, techo: 'hongos:sombrero',
    misiones: [
      {
        id: 'pipa-resorte', meta: { tipo: 'traer', pide: { 'hongos:laminilla': 4, 'hongos:tallo': 4 } }, premio: { cosas: { 'base:nubita': 8 } },
        pedido: ['¡Cuidado con eso! Ah, no, no era nada. Hola. Pipa. Invento cosas. Algunas funcionan.', 'Necesito 4 laminillas y 4 tallos para una máquina de rebotar. Sí, los sombreros ya rebotan. Yo quiero rebotar mejor.'],
        espera: '4 laminillas, que son lo verde de abajo del sombrero, y 4 tallos. ¡La máquina espera!',
        gracias: ['¡Funciona! Bueno, explotó, pero hacia arriba, así que cuenta.', 'Quedaron 8 nubitas. Son tuyas.'],
      },
      {
        id: 'pipa-manto', meta: { tipo: 'traer', pide: { 'hongos:sombrero': 6, 'jardin:soplo': 2 } }, premio: { manto: true },
        pedido: ['Te vi llegar planeando. Lindo. Pero bajás como una piedra educada.', 'Con 6 sombreros y 2 flores de soplo te coso un manto que cae casi sin caer.'],
        espera: '6 sombreros y 2 flores de soplo. Las flores se dan en las islas rosas.',
        gracias: ['Probátelo. No, no te lo saques nunca más, lo cosí con vos adentro.', 'Desde ahora, cuando planees, vas a bajar mucho más despacio.'],
      },
    ],
    despedida: ['Estoy diseñando una silla que no necesita piso. No te sientes todavía.'],
  },
  {
    id: 'lirio', nombre: 'Lirio', bioma: 'prisma', capa: '#d9709f', llama: '#ffc4ef', adorno: 'pluma', voz: 390, techo: 'prisma:arenisca',
    misiones: [
      {
        id: 'lirio-notas', meta: { tipo: 'traer', pide: { 'prisma:cristal': 5 } }, premio: { cosas: { 'prisma:nucleo': 2 } },
        pedido: ['Shh. ¿Escuchás? Cada cristal guarda una nota, y cuanto más alto está, más aguda.', 'Me faltan 5 cristales para terminar mi instrumento. Tocalos antes de elegirlos, por favor.'],
        espera: 'Cinco cristales sonoros. No hay apuro: el silencio también es parte.',
        gracias: ['Oh, este desafina apenas. Es el mejor de todos.', 'Te dejo dos núcleos. Zumban bajito y espantan la bruma.'],
      },
      {
        id: 'lirio-cancion', meta: { tipo: 'traer', pide: { 'prisma:nucleo': 1, 'escarcha:nieve': 5, 'hongos:turba': 5 } }, premio: { corazon: true },
        pedido: ['Antes los fareros le tocaban a lo que duerme abajo. Quiero recordar cómo sonaba.', 'Para el eco necesito algo de cada isla: 1 núcleo, 5 de nieve y 5 de turba.'],
        espera: '1 núcleo, 5 de nieve y 5 de turba. La nieve hace los silencios, la turba los graves.',
        gracias: ['Así era. Tres notas que bajan y una que se queda esperando.', 'Llevátela puesta: es un corazón más. Y si algún día eso despierta, tocásela.'],
      },
    ],
    despedida: ['Estoy buscando la quinta nota. Creo que la tiene la bruma.'],
  },
];
