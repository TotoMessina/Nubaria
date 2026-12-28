/** De qué se habla en una ciudad: lo que hizo quien juega, y lo que pasa en la plaza. */
export type Tema = 'golpe' | 'guardia' | 'negocio' | 'casa' | 'vehiculo' | 'reparto' | 'viaje' | 'caza' | 'arreglo' | 'jefe' | 'faro' | 'cueva' | 'mision' | 'ronda' | 'mercado' | 'fiesta' | 'magia' | 'torneo';
export interface Hecho { tema: Tema; dia: number; /** El nombre de lo que se compró, o de la ciudad. */ dato?: string; /** Si sólo se sabe en una ciudad, su clave. */ ciudad?: string }
/** Días que se habla de algo, cosas que se recuerdan, y trabajos que hacen falta en un día para que se note. */
export const DURA = 5, RECUERDAN = 12;
/** Lo que pasó hoy y sólo interesa hoy. */
const DEL_DIA: readonly Tema[] = ['mercado', 'fiesta'];

/** Dicho a quien juega y dicho entre vecinos. `{}` es el dato. Del golpe nadie sabe quién fue. */
const DICEN: Readonly<Record<Tema, { vos: readonly string[]; entre: readonly string[] }>> = {
  golpe: { vos: ['¿Te enteraste? A Crispín Grajo le vaciaron la caja. Pobre. Bueno, pobre no.', 'Mi anillo apareció en la puerta, envuelto en un trapo. Yo no pregunto.', 'Dicen que fue alguien que camina muy despacito. Vos caminás normal, ¿no?'], entre: ['A Grajo lo dejaron sin un botón. Hacía años que no dormía tan bien.', '¿A vos también te apareció lo tuyo en la puerta?', 'Fueron por lo menos diez, y con capa. Me lo dijo alguien que no estaba.'] },
  guardia: { vos: ['Vi que corrías, y a la guardia atrás. ¡Qué estado físico!', 'Tranqui, a mí también me corrieron una vez. Por una gallina.', '¿Ya arreglaste lo tuyo con la guardia?'], entre: ['La guardia corrió por toda la ciudad. Hacía falta, estaban echando panza.', 'Pasó corriendo por acá, y atrás la guardia. Casi me tiran el puesto.'] },
  negocio: { vos: ['¿Así que ahora {} está a tu nombre? No le cambies el cartel, que me pierdo.', 'Pasé por {}. Está mejor que antes, pero no se lo digas al dueño anterior.', 'Mi sobrina busca trabajo. Si en {} hace falta alguien…'], entre: ['{} cambió de manos. Dicen que ahora hasta sonríen al cobrar.', '¿Viste quién compró {}? Dicen que tiene ideas.'] },
  casa: { vos: ['¡Tenemos vecindad nueva! Si te falta sal, golpeá.', 'Vi luz en tu casa. Me gusta cuando una casa tiene luz.'], entre: ['Se vendió la casa. Ojalá no toque el tambor de noche.', 'Ya saludé a la vecindad nueva. Me cayó bien.'] },
  vehiculo: { vos: ['¡Vi lo que te compraste! ¿Me llevás a dar una vuelta?', '¿{}? En mis tiempos se iba caminando y llegábamos igual. Más tarde, pero llegábamos.'], entre: ['Ahora anda en… ¿cómo era? {}. Yo no me subo ni loco.', '¿Escuchaste ese ruido? Es la compra nueva de quien ya sabés.'] },
  reparto: { vos: ['Me llegó el paquete. ¡Y sin una abolladura!', 'Te vi pasar corriendo con las cajas. ¿Tomás agua, por lo menos?'], entre: ['Ahora los paquetes llegan el mismo día. No sé qué hacer con tanta velocidad.', 'Me trajo el paquete corriendo. Casi le invito un mate, pero ya no estaba.'] },
  viaje: { vos: ['Mi primo viajó con vos. Dice que abrió los ojos y todo.', '¿Seguís llevando gente? Un día te pido que me lleves a ver el mar de nubes.'], entre: ['Me llevó hasta la puerta y ni un salto. Dejé propina.', 'Yo antes no salía de la cuadra. Ahora me llevan.'] },
  caza: { vos: ['Gracias por lo del monstruo. Volví a dejar la ropa afuera.', '¿Era tan grande como dicen? Mejor no me digas.'], entre: ['Sacaron el cartel de «Se busca». Alguien lo encontró.', 'Dicen que lo venció de un solo golpe. O de cien. Depende de quién lo cuente.'] },
  arreglo: { vos: ['Me contaron cómo resolviste lo del negocio. Así da gusto.', 'Alguien que tiene un negocio y da la cara. Ya no se ven.'], entre: ['Lo arregló en persona, ¿podés creer? No mandó a nadie.', 'Ahora sí vuelvo a comprar ahí. Lo resolvieron rápido.'] },
  jefe: { vos: ['¿Vos bajaste ahí? ¿Y volviste a contarlo?', 'Anoche el piso no tembló. Me dijeron que fue gracias a vos.'], entre: ['Bajó, lo venció y subió con hambre. Eso me contaron.', 'Yo a ese lugar no bajo ni por una torta. Y mirá que me gusta la torta.'] },
  faro: { vos: ['Desde mi ventana se ve otra luz. Fuiste vos, ¿no?', 'Con el faro prendido, mi hermano encontró el camino. Gracias.'], entre: ['Hay otro faro encendido. Lo conté dos veces.', 'De noche ya no hace falta adivinar dónde termina la isla.'] },
  cueva: { vos: ['Tenés tierra hasta en las orejas. ¿Otra cueva?', '¿Es verdad que allá abajo brillan las paredes?'], entre: ['Se metió en la cueva y salió con un cofre. Yo entré una vez y salí con un resfrío.', 'Dice que abajo hay cristales. Yo le creo, por cómo quedó la ropa.'] },
  mision: { vos: ['Me dijeron que ayudaste a los del otro pueblo. Acá también lo valoramos, ¿eh?', '¡Siempre de un lado para el otro! ¿Dormís?'], entre: ['Le pidieron una mano y fue. Así, sin vueltas.', 'Se cruzó medio cielo para hacer un favor.'] },
  ronda: { vos: ['¡Qué manera de bailar la otra noche! Me dolían los pies de verte.', 'La próxima ronda la bailamos juntos. Voy a practicar.'], entre: ['Dio la vuelta entera sin perder un paso. Yo me perdí en el segundo.', 'En la fiesta bailó mejor que nadie. Y eso que bailé yo.'] },
  mercado: { vos: ['¿Viste el mercado? Llegá temprano, que las empanadas vuelan.', 'Hoy no trabajo: hoy es mercado.', 'Venía por un nabo y me voy con tres farolitos.'], entre: ['¿Cuánto pagaste eso? No, no me digas. Sí, decime.', 'Todas las semanas digo que vengo a mirar. Todas las semanas miento.'] },
  magia: { vos: ['Vi las chispas desde la ventana. ¡Hacé otra!', '¿Es verdad que la varita te la dio un faro? ¿Y no quemaba?', '¿Con eso también se lavan los platos? Pregunto por un amigo.'], entre: ['Hay alguien que hace magia. Magia de verdad, no como mi cuñado.', 'Movió la varita y listo. Yo hubiera tardado toda la tarde.'] },
  torneo: { vos: ['¡Te vi en el torneo! Grité tanto que hoy no tengo voz.', '¿Y si un día te caés del caballo? Pregunto porque a mí me pasó. Estaba quieto.', '¿La armadura pica? Siempre quise saber.'], entre: ['Ganó el torneo. Yo aposté una empanada y perdí una empanada.', 'La lanza se partió en mil pedazos. Todavía estamos barriendo.'] },
  fiesta: { vos: ['¡Hoy es {}! No me digas que tenés que trabajar.', 'Ensayé el paso toda la semana. En la cocina, para que nadie me vea.'], entre: ['Hoy se baila. Le dije a mi rodilla que no opine.', 'Nos vemos en {}. Guardame un lugar cerca de la música.'] },
};
/** Todos los textos, para revisarlos. */
export const TEXTOS = DICEN;

export const hablable = (h: Hecho, dia: number, ciudad: string): boolean => (h.ciudad === undefined || h.ciudad === ciudad) && (DEL_DIA.includes(h.tema) ? h.dia === dia : h.dia <= dia && dia - h.dia < DURA);
/** Anota algo. Lo mismo no se repite: se renueva. */
export function anotar(l: readonly Hecho[], h: Hecho): Hecho[] {
  return [h, ...l.filter((x) => x.tema !== h.tema || x.dato !== h.dato || x.ciudad !== h.ciudad)].slice(0, RECUERDAN);
}
/** De qué habla alguien ahora: pesa más lo más nuevo. `ya` son los temas que esa persona ya dijo hoy. */
export function elegir(l: readonly Hecho[], dia: number, ciudad: string, ya: (h: Hecho) => boolean, azar: () => number): Hecho | null {
  const van = l.filter((h) => hablable(h, dia, ciudad) && !ya(h)), peso = (h: Hecho) => 1 / (1 + dia - h.dia);
  let t = azar() * van.reduce((s, h) => s + peso(h), 0);
  return van.find((h) => (t -= peso(h)) < 0) ?? van.at(-1) ?? null;
}
export function decir(h: Hecho, como: 'vos' | 'entre', azar: () => number): string {
  const l = DICEN[h.tema][como], t = l[Math.floor(azar() * l.length)]!.replace('{}', (h.dato ?? 'eso').replace(/^(El|La|Los|Las) /, (a) => a.toLowerCase()));
  // El dato puede quedar adelante de todo, o después de un signo.
  return t.replace(/(^[¿¡]?|[.!?…] ¿?)(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}
