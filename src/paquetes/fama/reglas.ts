import type { Juego } from '../../motor/juego';
import { bandosDe, type Bando } from '../bandos/reglas';
import { personajeDe } from '../personaje/rasgos';
import { senoresDe } from '../senores/reglas';

/** Por qué se conoce a alguien: decide qué le dicen por la calle. */
export type Por = 'reparto' | 'viaje' | 'caza' | 'propiedad' | 'jefe' | 'faro' | 'casa' | 'musica' | 'aventura' | 'vehiculo' | 'gente' | 'magia' | 'torneo' | 'asedio' | 'banquete' | 'caravana' | 'heroe';
export const NIVELES = [
  { desde: 0, nombre: 'Cara nueva', trae: '' },
  { desde: 30, nombre: 'Cara conocida', trae: 'Te saludan por la calle' },
  { desde: 90, nombre: 'Nombre que suena', trae: 'Te piden autógrafos, y hay ropa que antes no te vendían' },
  { desde: 200, nombre: 'Celebridad', trae: 'En la mueblería hacen un busto tuyo' },
  { desde: 400, nombre: 'Leyenda de Nubaria', trae: 'Ya no queda nadie que no te conozca' },
] as const;
/** Por cada nivel: lo que descuentan las tiendas, lo que se paga de más por un trabajo y lo que ayuda a caer bien. */
export const REBAJA = 0.05, DE_MAS = 0.05, CAE_BIEN = 0.03;
/** Lo más que da por día cada motivo repetido. */
export const POR_DIA = 12;

export interface Guardado {
  puntos: number;
  /** Cuánto vino de cada motivo. */
  por: Partial<Record<Por, number>>;
  /** Lo que cuenta una sola vez. */
  unicas: string[];
  /** Lo que ya se sumó hoy de cada motivo. */
  hoy: Partial<Record<Por, number>>;
  /** El nivel más alto que se festejó. */
  mejor: number;
}
export const nuevo = (): Guardado => ({ puntos: 0, por: {}, unicas: [], hoy: {}, mejor: 0 });
export const nivelDe = (puntos: number): number => NIVELES.reduce((n, x, i) => (puntos >= x.desde ? i : n), 0);

/** Suma fama y devuelve cuánta entró. Con `unica`, vale una sola vez en la vida; sin ella, hay un tope por día. */
export function sumar(g: Guardado, por: Por, n: number, unica?: string): number {
  if (unica !== undefined) { if (g.unicas.includes(unica)) return 0; g.unicas.push(unica); }
  else { n = Math.min(n, POR_DIA - (g.hoy[por] ?? 0)); if (n <= 0) return 0; g.hoy[por] = (g.hoy[por] ?? 0) + n; }
  g.puntos += n;
  g.por[por] = (g.por[por] ?? 0) + n;
  return n;
}
export const precioCon = (n: number, nivel: number): number => Math.max(1, Math.round(n * (1 - nivel * REBAJA)));
export const extraCon = (n: number, nivel: number): number => Math.round(n * nivel * DE_MAS);
/** De dónde sale lo más conocido de alguien. */
export const masConocido = (g: Guardado): Por | undefined => (Object.entries(g.por) as [Por, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];

const HOLA = ['¡Buenas! Te tengo visto de algún lado.', '¡Hola! Vos andás seguido por acá, ¿no?', '¡Ey! Qué bueno verte de nuevo.'];
const POR: Readonly<Record<Por, readonly string[]>> = {
  reparto: ['¡Vos sos quien trae los paquetes! Nunca se te rompe nada.', 'Si lo llevás vos, llega. Eso dicen todos.'],
  viaje: ['¡Me contaron de tus viajes! Dicen que ni se siente el despegue.', 'Cuando tenga que viajar, te busco a vos.'],
  caza: ['Gracias a vos duermo con la ventana abierta.', 'Los monstruos se cruzan de isla cuando te ven.'],
  propiedad: ['¿Es verdad que medio barrio es tuyo?', 'Fui a tu negocio. ¡Qué bien puesto!'],
  jefe: ['¿De verdad bajaste ahí y volviste? ¡Qué valor!', 'Mi abuela no me cree que te conozco.'],
  faro: ['Se ven tus faros desde mi ventana. Gracias.', 'Desde que encendiste el faro, todos llegan a casa.'],
  casa: ['Todo el mundo habla de tu casa. ¡Invitame un día!', 'Me contaron cómo tenés la casa. Qué buen gusto.'],
  musica: ['¡Tocá algo! La última se me pegó por días.', 'Vengo silbando tu canción desde la mañana.'],
  aventura: ['¡Contame otra de tus aventuras!', '¿A qué cueva te metiste esta vez?'],
  vehiculo: ['¡Qué máquina tenés! La escucho y ya sé que venís.', '¿Me llevás a dar una vuelta algún día?'],
  magia: ['¿Me mostrás la varita? Sólo mirarla, prometo.', 'Mi hijo ahora quiere estudiar para mago. Gracias, supongo.'],
  torneo: ['¡Vi la justa! Se me cayó el pochoclo.', 'Mi hija ahora anda por la casa con una olla en la cabeza y un palo.'],
  caravana: ['¿Viajaste en una caravana? ¿Y no te mareaste?', 'Mi pedido llegó entero gracias a vos. Era un florero.'],
  banquete: ['Me contaron lo del banquete. ¿Quedó algo? Pregunto por un amigo.', 'Dicen que en tu mesa se come bien y se discute mejor.'],
  asedio: ['¿Es cierto que les tiraste la escalera con ellos arriba?', 'Mi primo estaba en la hueste. Dice que pegás fuerte, y que igual volvería.'],
  heroe: ['¡Y pensar que con el traje no te reconocí!', '¿Hoy no hay traje? ¿Está en el lavadero?'],
  gente: ['¡Siempre con un saludo! Así da gusto.', 'Todos te quieren por acá.'],
};
const LEYENDA = ['¡No lo puedo creer! ¡Sos vos!', 'Hoy se lo cuento a todo el mundo: ¡te vi en persona!', '¡Miren quién vino! ¡Miren!'];
/** Lo que dice alguien al verte pasar. `prenda` es algo elegante que se lleva puesto. */
export function saludo(g: Guardado, nivel: number, prenda: string | null, azar: () => number = Math.random): string {
  const de = (l: readonly string[]) => l[Math.floor(azar() * l.length)]!, por = masConocido(g), t = azar();
  if (prenda && t < 0.3) return de([`¡Qué bien te queda ${prenda}!`, `Yo también quiero ${prenda} así.`]);
  if (nivel >= 4 && t < 0.6) return de(LEYENDA);
  return por && nivel >= 2 ? de(POR[por]) : de(HOLA);
}
/** Qué tan seguido te saludan, por nivel. */
export const SALUDAN = [0, 0.3, 0.5, 0.75, 1] as const;

/** Lo que comparte con otros paquetes, en `juego.datos.fama`. */
export interface FamaViva {
  readonly puntos: number;
  readonly nivel: number;
  /** Lo que cuesta algo con el descuento. */
  precio(n: number): number;
  /** Lo que se paga de más por un trabajo. */
  extra(n: number): number;
  /** Lo que ayuda a caerle bien a la gente, de 0 a 1. */
  readonly encanto: number;
  /** Pasó alguna vez: algo de lo que cuenta una sola vez, o algún motivo que ya sumó. */
  hizo(que: string): boolean;
  /** Para mostrar en carteles y tiendas. */
  resumen(): string;
}
export const famaDe = (j: Juego): FamaViva | undefined => j.datos.fama as FamaViva | undefined;
/** Con descuento, si lo hay. Cada tienda es de un bando, que cobra según cómo se lleve con quien compra. */
export const precioDe = (j: Juego, n: number, bando: Bando = 'corona'): number => { const de = personajeDe(j)?.rebaja ?? 0, q = famaDe(j)?.precio(n) ?? n, b = bandosDe(j)?.precio(bando, q) ?? q, p = senoresDe(j)?.precio(b) ?? b; return de && p ? Math.max(1, Math.round(p * (1 - de))) : p; };
export function resumen(puntos: number, nivel: number): string {
  const sigue = NIVELES[nivel + 1];
  return `Tu fama: ${NIVELES[nivel]!.nombre.toLowerCase()}, ${puntos}${sigue ? ` de ${sigue.desde}` : ' puntos'}.${nivel ? ` En las tiendas te descuentan un ${Math.round(nivel * REBAJA * 100)} %.` : ' Trabajar, comprar propiedades y vestirte bien la suben.'}`;
}
