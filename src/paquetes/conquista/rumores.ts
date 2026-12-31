import type { Reino } from '../cosido/dominios';
import { conDe, enFrase } from '../senores/reglas';
import { type Guardado, vasallosDe } from './reglas';
import type { Tablero } from './tablero';

/** Cómo le toca a quien habla: le salió bien, le salió mal, o lo mira de afuera. */
type Lado = 'gana' | 'pierde' | 'ajeno';
/** `{q}` es quien lo hizo, `{a}` a quién, `{z}` dónde y `{c}` con quién. */
const DICEN = {
  toma: {
    gana: ['¡{z} es nuestra! Mi primo ya preguntó si hay que barrerla.', 'Tomamos {z}. Yo ayudé: hice los sándwiches.', '¿Viste el pendón nuevo en {z}? Lo cosió mi tía. Quedó un poco torcido.'],
    pierde: ['Perdimos {z}. No pasa nada. Bueno, pasa un poco.', 'En {z} ahora manda {q}. Mi hermana vive ahí y dice que la sopa sigue igual.', '¿{z}? No me hables de {z}.'],
    ajeno: ['{q} se quedó con {z}. Yo ya no sé qué mapa mirar.', 'Dicen que en {z} cambiaron el pendón otra vez. Pobre el que los plancha.', '{a} perdió {z}. Mejor no nombrarla si te cruzás con alguien de ahí.'],
  },
  aguanta: {
    gana: ['{q} vino por {z} y se volvió con las manos vacías. ¡Así se cuida una casa!', 'En {z} aguantaron hasta el último almohadón.'],
    pierde: ['Fuimos por {z} y no salió. Dicen que el almohadón estaba húmedo.', 'De {z} volvieron todos, y volvieron con hambre.'],
    ajeno: ['{q} fue por {z} y no pudo. {a} todavía lo está contando.', 'Hubo pelea en {z}. Ganó quien ya estaba, que siempre es más cómodo.'],
  },
  funda: {
    gana: ['¡Somos {q}! Todavía no sé si suena bien, pero lo digo fuerte.', 'Pendón nuevo, reino nuevo, y yo con la misma ropa.'],
    pierde: ['Les dimos {z}. Total, ahí siempre se volaba el sombrero.', '{q} nos cae bien. Por ahora.'],
    ajeno: ['Hay un reino nuevo: {q}. Dicen que quien manda anda a pie y saluda.', '¿Escuchaste? {q}, en {z}. Alguien se tomó en serio lo de coser el mundo.'],
  },
  domina: {
    gana: ['¡Entramos en {z}! Ahora {a} nos responde. Espero que respondan rápido.', 'Mandamos en dos lugares. Yo todavía no aprendí a mandar en mi cocina.'],
    pierde: ['Ahora le respondemos {A}. Yo sigo abriendo a la misma hora.', 'Cambiaron el pendón de la plaza. El de antes lo guardé abajo de la cama. No le digas a nadie.'],
    ajeno: ['Cayó {z}. Hoy hablan de eso hasta las gallinas.', '{q} manda ahora en lo que era {de}. Un día vamos a ser nosotros, o ellos, o al revés.'],
  },
  alza: {
    gana: ['¡Nos levantamos! Y eso que a mí me cuesta levantarme.', 'El pendón viejo volvió a la plaza. Un poco arrugado, pero nuestro.'],
    pierde: ['{q} ya no nos responde. Ni las cartas.', 'Se nos fue {q}. Dejaron todo ordenado, eso sí.'],
    ajeno: ['{q} se levantó. ¡Bien por ellos! Lo digo bajito, por las dudas.', 'Dicen que en {z} bailaron toda la noche. Con el pendón y todo.'],
  },
  liga: {
    gana: ['Hicimos un trato con {c}. Ahora hay que aprenderse sus canciones.', 'Con {c} de nuestro lado, {a} lo va a pensar dos veces.'],
    pierde: ['{q} y {c} se juntaron contra nosotros. Eso es que algo hacemos bien.', 'Dicen que crecimos demasiado. ¡Si apenas entramos en la mesa!'],
    ajeno: ['{q} y {c} se dieron la mano. De {a} no dijeron nada, y eso ya es decir algo.', 'Se están juntando para frenar {A}. Yo me junto para comer, nomás.'],
  },
  rompe: { gana: ['Ya no somos tan amigos de {a}. Nadie sabe bien por qué.'], pierde: ['{q} no renovó la amistad. Ni una tarjeta mandaron.'], ajeno: ['{q} y {a} ya no se hablan. Y eran tan unidos.'] },
  respiro: { gana: ['Pedimos un respiro {A}. Hacía falta sentarse.'], pierde: ['{q} pidió un respiro. Se lo dimos: también estábamos cansados.'], ajeno: ['{q} y {a} pararon un rato. A ver cuánto dura.'] },
} as const satisfies Record<string, Record<Lado, readonly string[]>>;
/** Lo de todos los días cuando se responde a otro, o cuando otros responden acá. */
const SIEMPRE = {
  vasallo: ['Acá manda {a}, dicen. La panadera no se enteró.', 'Pagamos el tributo {A}. En monedas chicas, para que cuenten.', 'Algún día vamos a sacar el pendón viejo. Hoy no, que hay viento.'],
  harto: ['Shh. En el sótano están planchando el pendón viejo.', 'Esto no da para más. Vos no escuchaste nada.', 'Si oís una campana de noche, no te asustes. O sí.'],
  senor: ['Ahora {a} nos responde. A mí nadie me responde ni el saludo.', 'Desde que {a} está con nosotros, hay más queso. No me quejo.'],
  tomada: ['Este pedazo ahora es {de}. Las piedras son las mismas.', 'Acá cambió el pendón. El barro sigue igual.'],
} as const;
/** Todos los textos, para revisarlos. */
export const TEXTOS: readonly string[] = [...Object.values(DICEN).flatMap((x) => Object.values(x).flat()), ...Object.values(SIEMPRE).flat()];

/** Algo de la guerra que diría alguien de ese reino, parado en esa comarca. Null si no hay nada para contar. */
export function rumor(g: Guardado, t: Tablero, casa: Reino, zona: string | null, azar: () => number): string | null {
  const elige = <T>(l: readonly T[]): T => l[Math.floor(azar() * l.length)]!, l: { texto: string; peso: number }[] = [];
  const llena = (texto: string, q: Reino, a: Reino, z = '', c: Reino = a): string => texto.replaceAll('{z}', z).replaceAll('{de}', conDe(a)).replaceAll('{A}', a === 'palmares' ? 'al Mar de los Palmares' : `a ${enFrase(a)}`).replaceAll('{q}', enFrase(q)).replaceAll('{a}', enFrase(a)).replaceAll('{c}', enFrase(c)).replace(/(^[¿¡]?|[.!?] ¿?)(\p{Ll})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  for (const s of g.frescos) {
    if (s.que === 'renueva') continue;
    const defiende = s.que === 'aguanta', lado: Lado = casa === s.quien || (s.que === 'liga' && casa === s.con) ? (defiende ? 'pierde' : 'gana') : casa === s.a ? (defiende ? 'gana' : 'pierde') : 'ajeno';
    const z = 'zona' in s ? t.de.get(s.zona)!.nombre : s.que === 'domina' ? t.de.get(`${s.a}:4`)!.nombre : s.que === 'alza' ? t.de.get(`${s.quien}:4`)!.nombre : '';
    const con = s.que === 'liga' ? (casa === s.con ? s.quien : s.con) : s.a;
    l.push({ texto: llena(elige<string>(DICEN[s.que][lado]), s.quien, s.a, z, con), peso: (lado === 'ajeno' ? 1 : 3) + (s.que === 'domina' || s.que === 'alza' ? 2 : 0) });
  }
  const v = g.vasallos[casa], suyos = vasallosDe(g, casa), dueno = zona ? g.zonas[zona]?.de : undefined;
  if (v) l.push({ texto: llena(elige(SIEMPRE[v.animo > 70 ? 'harto' : 'vasallo']), casa, v.de), peso: 3 });
  else if (dueno && dueno !== casa) l.push({ texto: llena(elige(SIEMPRE.tomada), dueno, dueno), peso: 2 });
  if (suyos.length) l.push({ texto: llena(elige(SIEMPRE.senor), casa, elige(suyos)), peso: 1 });
  let k = azar() * l.reduce((n, x) => n + x.peso, 0);
  return (l.find((x) => (k -= x.peso) < 0) ?? l.at(-1))?.texto ?? null;
}
