import type { Paso, Rubro } from './reglas';

type L = readonly string[];
const una = <T>(l: readonly T[], azar: () => number): T => l[Math.floor(azar() * l.length)]!;
const NADA: L = ['Vine con ganas y no había nada para mí. Otra vez será.', 'Mucha estantería y poca cosa. Traigan algo de todos los días.', 'Me voy como vine: con las monedas en el bolsillo.'];
const CARO: L = ['Está bueno, pero a ese precio lo pienso dos veces.', 'Las monedas no crecen en los árboles. Los arándanos sí, y también estaban caros.', 'Salí con lo que quería y con el bolsillo muy liviano.'];
const DE_PIE: L = ['Comí de pie, como los caballos. Faltan sillas.', 'Rico, pero no había dónde sentarse.', 'Busqué una silla libre dos veces. Una más y me traigo la mía.'];
const SOLO: L = ['No me atendió nadie. Dejé las monedas y me serví.', 'Toqué la campanita. Se ve que era de adorno.', 'Esperé un rato largo. La paciencia también se paga.'];
const BARATO: L = ['Buenísimo y barato. No se lo cuenten a nadie. Bueno, cuéntenlo.', 'A este precio vuelvo mañana, y pasado.', 'Conté las monedas dos veces: sobraban.'];
const PEOR: Readonly<Record<string, L>> = {
  tamano: ['Lindo lugar, si uno entra de costado.', 'Es tan chico que pedí perdón al mostrador.'],
  luz: ['Está un poco oscuro. Pagué de memoria.', 'Con otra lámpara vería mejor lo que compro.'],
  equipo: ['Se nota que recién empiezan. Faltan cosas para trabajar cómodo.', 'Le falta equiparse un poco, pero le ponen ganas.'],
  adornos: ['Las paredes están muy peladas. Un cuadro no muerde.', 'Funciona, pero le falta un toque de cariño.'],
};
const MEJOR: Readonly<Record<string, L>> = {
  tamano: ['Qué amplio. Da gusto entrar.', 'Hay lugar para todos, y todavía sobra.'],
  luz: ['Qué lindo entra la luz. Me quedaría toda la tarde.', 'Todo iluminado, todo a la vista. Así da gusto.'],
  equipo: ['No le falta nada. Se nota que saben lo que hacen.', 'Todo en su lugar y todo funciona. Un placer.'],
  adornos: ['Está decorado con un gusto bárbaro.', 'Miré los adornos y casi me olvido de comprar.'],
};
const AMABLE: L = ['Me atendió la mejor persona del archipiélago.', 'Una sonrisa, un gracias y todo rápido. Vuelvo seguro.', 'Qué atención. Me fui con lo mío y de buen humor.'];
const BIEN: Readonly<Record<Rubro, L>> = {
  comedor: ['Comí como en casa, pero sin lavar los platos.', 'Limpié el plato con pan. Eso lo dice todo.'],
  almacen: ['Encontré justo lo que buscaba y dos cosas que no.', 'Tienen de todo, y de lo bueno.'],
  taller: ['Buen material, bien hecho. No se consigue en cualquier lado.', 'Lo probé contra la mesa y ganó.'],
};

/** Lo que dice al irse: lo que más le llamó la atención. */
export function resena(rubro: Rubro, p: Paso, e: number, azar: () => number = Math.random): string {
  if (p.nada) return una(NADA, azar);
  const orden = (Object.entries(p.nota.partes) as [string, number][]).sort((a, b) => a[1] - b[1]);
  if (e <= 3) {
    if (p.dePie) return una(DE_PIE, azar);
    if (p.atencion === 'nadie') return una(SOLO, azar);
    if (p.precio === 2) return una(CARO, azar);
    return una(PEOR[orden[0]![0]]!, azar);
  }
  const l: L[] = [BIEN[rubro], MEJOR[orden.at(-1)![0]]!];
  if (p.atencion === 'vos') l.push(AMABLE);
  if (p.precio === 0) l.push(BARATO);
  return una(una(l, azar), azar);
}
const PIDEN: Readonly<Record<Rubro, L>> = { comedor: ['Buenas. ¿Me servís {}?', 'Con el hambre que traigo: {}, por favor.'], almacen: ['Buenas. Me llevo {}.', '¿Me das {}?'], taller: ['Necesito {}, si puede ser.', 'Ando buscando {}.'] };
export const pide = (rubro: Rubro, que: string, azar: () => number = Math.random): string => una(PIDEN[rubro], azar).replace('{}', que);
export const estrellitas = (n: number): string => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
export const DICEN: Readonly<Record<'ventas' | 'compras', L>> = {
  ventas: ['Hoy alguien me contó su vida entera por dos monedas de pan.', 'Si sonreís primero, regatean menos.', 'La campanita la tocan siempre dos veces. Nunca sabré por qué.'],
  compras: ['Ya anoté lo que salió hoy. Mañana está todo de nuevo.', 'Conseguí buen precio. Bueno, conseguí un precio.', 'El depósito es como un rompecabezas, pero pesado.'],
};
