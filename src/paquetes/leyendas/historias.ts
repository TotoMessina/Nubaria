import type { Color } from '../../motor/tipos';
import type { Personaje } from '../habitantes/personajes';
import type { Cosas } from '../pueblo/economia';

export const CAMPANA = 'leyendas:campana', TOLDO = 'leyendas:toldo', TALLO = 'leyendas:tallo', POLEN = 'leyendas:polen';
export const PETALOS = ['leyendas:petalo-rosa', 'leyendas:petalo-dorado', 'leyendas:petalo-azul'] as const;

export type Cual = 'villa' | 'mercado' | 'jardin';
export interface Capitulo {
  pedido: string[];
  /** Lo que dice si se vuelve sin las cosas. */
  espera: string;
  gracias: string[];
  pide: Cosas;
  premio: Cosas;
  corazon?: true;
  /** Lo que se va a construir, en pocas palabras. */
  obra: string;
}
export interface Historia {
  id: Cual;
  nombre: string;
  /** El nombre después de «en». */
  en: string;
  /** Lo que se lee al llegar, y lo que cuentan de ella los que nunca fueron. */
  llegada: string;
  rumor: string;
  color: Color;
  oficio: string;
  quien: Personaje;
  capitulos: Capitulo[];
  final: string[];
  /** Cómo queda anotado en el diario. */
  diario: string;
}
const alguien = (p: Omit<Personaje, 'bioma' | 'techo' | 'misiones' | 'despedida'>): Personaje => ({ ...p, bioma: '', techo: '', misiones: [], despedida: [] });

/** Cada lugar con su historia, contada por quien vive ahí. Los capítulos van en orden, y cada uno se ve en el lugar. */
export const HISTORIAS: readonly Historia[] = [
  {
    id: 'villa', nombre: 'Villa Candil', en: 'Villa Candil', color: '#ffcf7a', oficio: 'La última vecina', diario: 'Villa Candil volvió a tener luz.',
    llegada: 'Llegaste a Villa Candil. Hubo un pueblo acá. Alguien dejó una lámpara prendida.', rumor: 'hay un pueblo vacío donde de noche se ve una sola luz',
    quien: alguien({ id: 'casilda', nombre: 'Casilda', ropa: '#6b4f6e', piel: '#c98f6b', pelo: '#b9b3ac', ojos: '#4a2d1a', llama: '#ffcf7a', pinta: 'pollera', voz: 360 }),
    capitulos: [
      {
        obra: 'la plaza', pide: { 'base:pizarra': 12, 'base:lampara': 2 }, premio: { 'cofres:engranaje': 1, 'jardin:semilla-maiz': 2 },
        pedido: ['Cuidado con ese escalón, que se movió. Soy Casilda. Nací en esa casa, la que no tiene techo.', 'Cuando subió la bruma se fueron todos. Yo dije que apagaba la lámpara y los alcanzaba. Ya ves.', 'No te pido un pueblo. Una plaza, nomás: 12 piedras y 2 lámparas. Una plaza con luz se ve desde lejos.'],
        espera: '12 piedras y 2 lámparas. Llevo años esperando: por unos días más no me voy a quejar.',
        gracias: ['Mirá vos. Ahí, donde está la fuente, aprendí a caminar.', 'Esta noche se va a ver desde el cielo. Vamos a ver quién mira.'],
      },
      {
        obra: 'la casa de Casilda', pide: { 'base:tabla': 24, 'base:tronco': 8 }, premio: { 'base:moneda': 30, 'jardin:semilla-tomate': 3 },
        pedido: ['¡Contestaron! Anoche alguien hizo señas con un farol, allá abajo. Dos veces, como hacíamos antes.', 'Si vuelven, que haya una cama. Con 24 tablas y 8 troncos levantamos mi casa. La puerta todavía la tengo guardada.'],
        espera: '24 tablas y 8 troncos. La puerta la pongo yo.',
        gracias: ['El techo. Hacía tanto que no escuchaba la lluvia desde abajo de un techo.', 'Mirá para arriba: ¡esa sombrilla la conozco!'],
      },
      {
        obra: 'la casa de enfrente', pide: { 'base:ladrillo': 16, 'base:nubita': 4, 'base:tabla': 12 }, premio: { 'cofres:engranaje': 2, 'cuevas:cristal': 2 },
        pedido: ['Dice que hay más gente que quiere volver, pero que no va a dormir en el piso. Tiene razón.', 'La casa de enfrente era de la familia del panadero. 16 ladrillos, 12 tablas y 4 lanas, y vuelve a ser una casa.'],
        espera: '16 ladrillos, 12 tablas y 4 lanas para la casa de enfrente.',
        gracias: ['Dos casas con luz. Ya no es un lugar donde vive una vieja: es un pueblo.', 'Me falta una sola cosa. Me da vergüenza pedirla.'],
      },
      {
        obra: 'el campanario', pide: { 'base:pizarra': 20, 'base:tronco': 8, 'horizonte:oro': 3 }, premio: { [CAMPANA]: 1 }, corazon: true,
        pedido: ['Había una campana. Sonaba cuando alguien llegaba, para que saliéramos todos a la puerta.', 'La campana la escondí yo, para que nadie se la llevara. El campanario se cayó. 20 piedras, 8 troncos, y 3 de oro para el badajo.'],
        espera: '20 piedras, 8 troncos y 3 de oro. La campana ya la lustré.',
        gracias: ['Hacela sonar vos. Dale, que te lo ganaste.', 'Encontré otra igual, más nueva. Llevátela a tu pueblo: así, cuando suene allá, nos acordamos acá.'],
      },
    ],
    final: ['¿Escuchaste la campana? Ahora suena seguido.', 'Al final no apagué la lámpara. Menos mal.'],
  },
  {
    id: 'mercado', nombre: 'Mercado del Aire', en: 'el Mercado del Aire', color: '#ff9e7a', oficio: 'Cosas raras de lejos', diario: 'El Mercado del Aire abrió sus tres balsas.',
    llegada: 'Llegaste al Mercado del Aire: una balsa colgada de un globo, en medio de la nada. Atracá con cuidado.', rumor: 'hay un mercado colgado de un globo, lejos de cualquier isla',
    quien: alguien({ id: 'baltasar', nombre: 'Baltasar', ropa: '#a0503d', piel: '#9a6643', pelo: '#1d1512', ojos: '#3a2314', llama: '#ff9e7a', pinta: 'tapado', voz: 250 }),
    capitulos: [
      {
        obra: 'la segunda balsa', pide: { 'base:tabla': 20, 'base:nubita': 12, 'base:lampara': 2 }, premio: { 'cofres:engranaje': 1, 'base:moneda': 25 },
        pedido: ['¡Pase, pase, que el piso aguanta! Soy Baltasar. Vendo lo que nadie sabe que necesita.', 'Éramos tres balsas. Una tormenta cortó las sogas y las otras dos se fueron con el viento. Sé dónde están, pero sin luces no me encuentran.', 'Con 20 tablas, 12 lanas y 2 lámparas armo el amarre y las llamo. Con otra balsa hay más para elegir.'],
        espera: '20 tablas, 12 lanas y 2 lámparas. Mientras, mire sin compromiso.',
        gracias: ['¡Ahí viene! ¡Agárrese, que siempre atracan mal!', 'Desde hoy hay más mercadería cada mañana. Y no cambié los precios. Todavía.'],
      },
      {
        obra: 'la tercera balsa', pide: { 'base:tronco': 12, 'base:nubita': 14, 'cofres:engranaje': 1 }, premio: { 'cofres:latido': 1, 'jardin:semilla-sandia': 2 },
        pedido: ['La tercera es la de mi hermana. Nos peleamos por el precio de una tetera, y después vino la tormenta.', 'Hice señas y no contesta. Si le armo un amarre mejor que el mío, no va a poder con la curiosidad: 12 troncos, 14 lanas y un engranaje.'],
        espera: '12 troncos, 14 lanas y un engranaje. Los engranajes salen de los cofres. O de mi puesto, si tiene con qué.',
        gracias: ['Vino. Lo primero que me dijo fue que la tetera valía el doble. La extrañaba tanto.', 'Tome, esto no se vende. Esto se regala.'],
      },
    ],
    final: ['Tres balsas, tres globos y una tetera que no está en venta.', 'Vuelva mañana, que cambia todo. Menos nosotros.'],
  },
  {
    id: 'jardin', nombre: 'Jardín de las Gigantes', en: 'el Jardín de las Gigantes', color: '#ff9ec4', oficio: 'Cuida flores enormes', diario: 'Las flores gigantes volvieron a abrirse.',
    llegada: 'Llegaste al Jardín de las Gigantes. Los tallos son más anchos que vos, pero están secos.', rumor: 'hay un jardín con flores más altas que una casa',
    quien: alguien({ id: 'ambar', nombre: 'Ámbar', ropa: '#5d7a45', piel: '#7d5136', pelo: '#3a251a', ojos: '#5a7a4a', llama: '#ff9ec4', pinta: 'mameluco', voz: 470 }),
    capitulos: [
      {
        obra: 'la flor rosa', pide: { 'jardin:baya': 8, 'base:musgo': 10 }, premio: { 'jardin:semilla-frutilla': 3, [PETALOS[0]]: 8 },
        pedido: ['¡No pises ahí! Ah, no, eso ya estaba seco. Perdón. Soy Ámbar, y cuido esto. O cuidaba.', 'Son flores gigantes. Duermen desde que se fueron las abejas. Yo creo que no están muertas: tienen hambre.', 'Un abono de los buenos lleva 8 arándanos y 10 de pasto. Probamos con la rosa, que es la que menos protesta.'],
        espera: '8 arándanos y 10 bloques de pasto. La rosa espera, pero no mucho.',
        gracias: ['¡Se movió! ¿Viste? ¡Se movió!', 'Los pétalos son mullidos: si te caés desde arriba, rebotás. No me preguntes cómo lo sé.'],
      },
      {
        obra: 'la flor dorada', pide: { 'jardin:soplo': 4, 'jardin:nabo': 6, 'base:arcilla': 12 }, premio: { 'jardin:semilla-calabaza': 3, [PETALOS[1]]: 8 },
        pedido: ['La dorada es más difícil. Tiene su orgullo.', 'Le gusta la compañía: 4 dientes de león, para que haya semillas en el aire. Y 6 zanahorias con 12 de tierra, para la raíz.'],
        espera: '4 dientes de león, 6 zanahorias y 12 de tierra para la dorada.',
        gracias: ['Mirá cómo se estira. Parece que bosteza.', 'Falta la azul. Dicen que desde arriba de la azul se ve todo.'],
      },
      {
        obra: 'la flor azul', pide: { 'jardin:compota': 3, 'cuevas:cristal': 4, 'base:lampara': 2 }, premio: { 'jardin:semilla-sandia': 3, [PETALOS[2]]: 12 }, corazon: true,
        pedido: ['Esta no la vi abierta nunca. Mi abuela sí. Decía que tenía escalones, y que se dormía la siesta en el medio.', 'Come de noche: 4 amatistas, 2 lámparas y 3 compotas. Sí, compotas. Mi abuela era muy clara con eso.'],
        espera: '4 amatistas, 2 lámparas y 3 compotas. Las amatistas crecen en las cuevas.',
        gracias: ['Es… mi abuela se quedó corta.', 'Subí vos primero. Las hojas son escalones. Yo te miro desde acá, que me da un poco de cosa la altura.'],
      },
    ],
    final: ['Hoy vino una abeja. Una sola. Le hablé un rato largo.', 'La siesta en el medio de la azul es tuya cuando quieras.'],
  },
];
export const historiaDe = (id: Cual): Historia => HISTORIAS.find((h) => h.id === id)!;

/** Lo que trae el mercado, con lo que cuesta en monedas. */
export const RAREZAS: readonly (readonly [id: string, cantidad: number, monedas: number])[] = [
  ['cofres:engranaje', 1, 40], ['cofres:latido', 1, 160], ['jardin:semilla-sandia', 2, 30], ['jardin:semilla-calabaza', 2, 20], ['jardin:semilla-maiz', 3, 20], ['jardin:semilla-tomate', 3, 20], ['jardin:semilla-frutilla', 3, 20],
  ['cuevas:cristal', 3, 20], ['cuevas:farol', 1, 30], ['corrientes:respiradero', 1, 70], ['clima:pararrayos', 1, 35], ['granja:lana-rosa', 2, 35], ['vecindad:fuente', 1, 50], ['vecindad:brasero', 1, 30], ['vecindad:banco', 2, 25], ['muebles:cuadro', 2, 15], ['muebles:estante', 1, 15], ['pesca:guiso', 2, 30],
  ['leyendas:petalo-rosa', 6, 20], ['leyendas:petalo-azul', 6, 20],
];
