import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { PRECIOS } from '../pueblo/economia';
import { GENTES } from '../vecindad/gentes';

/* ---- Cuándo ---- */
/** Días de una semana, y cuáles son el del mercado y el de la fiesta. Cada ciudad va un día corrida de la anterior: casi siempre hay algo en alguna. */
export const SEMANA = 7;
const MERCADO = 1, FIESTA = 4;
/** Horas del día, de 0 a 1, en que se arma cada cosa y en que se levanta. */
export const ABRE = { mercado: [0.03, 0.4], fiesta: [0.4, 0.64] } as const;
export type Clase = keyof typeof ABRE;
export const tocaEl = (dia: number, orden: number): Clase | null => { const k = (dia + orden) % SEMANA; return k === MERCADO ? 'mercado' : k === FIESTA ? 'fiesta' : null; };
export const abierto = (c: Clase, hora: number): boolean => hora >= ABRE[c][0] && hora < ABRE[c][1];

/** Cómo se llama la fiesta en cada tierra, y lo que dicen de ella. */
export const FIESTAS: Readonly<Record<string, { nombre: string; dice: string }>> = {
  escarcha: { nombre: 'la Noche del Fuego', dice: 'Una vez por semana nadie se queda solo con su estufa. El fuego es uno y es de todos.' },
  bosque: { nombre: 'el Baile de las Copas', dice: 'Si el puente se mueve, es que vamos bien. Si no se mueve, falta gente.' },
  hongos: { nombre: 'la Noche de los Tambores', dice: 'Los de abajo tocan y los de arriba bailan. Después cambiamos.' },
  prisma: { nombre: 'la Velada de las Estrellas', dice: 'Las estrellas vienen todas las noches. Una vez por semana, nosotros también.' },
  volcan: { nombre: 'la Fiesta de la Colada', dice: 'Hoy no se martilla. Hoy el único golpe es el del bombo.' },
  cerezos: { nombre: 'la Fiesta de los Faroles', dice: 'Se prende uno por cada persona que está. Y uno más, por las dudas.' },
  corona: { nombre: 'el Baile de la Reina', dice: 'Baila la reina, baila el panadero, y por un rato no se sabe quién es quién.' },
  voltaje: { nombre: 'la Noche del Apagón', dice: 'Bajamos las luces a la mitad. Es lo más romántico que sabemos hacer.' },
  vapor: { nombre: 'la Fiesta del Silbato', dice: 'A la hora en que tenía que llegar el tren, tocamos el silbato y bailamos igual.' },
  raiz: { nombre: 'la Noche de las Huellas', dice: 'Bailamos pisando fuerte. Los grandes, allá lejos, contestan.' },
  medianoche: { nombre: 'el Baile de Medianoche', dice: 'Empieza a las doce. Acá siempre son las doce, así que vení cuando quieras.' },
  marea: { nombre: 'la Fiesta del Cangrejo', dice: 'Se baila de costado. El que va para adelante, pierde.' },
  pliego: { nombre: 'la Velada en Colores', dice: 'Una vez por semana dejamos entrar un color. Hoy es el amarillo. Hay lágrimas.' },
};
export const fiestaDe = (cultura: string): { nombre: string; dice: string } => FIESTAS[cultura] ?? { nombre: 'la fiesta de la plaza', dice: 'Una vez por semana se baila. Es lo justo.' };

/* ---- El mercado ---- */
/** Lo que pagan de más que un pueblo, lo que traen para cada cosa, y cuántas veces lo que vale cuesta lo que venden. */
export const PRIMA = 1.25, TRAE = 28, RECARGO = 2.5;
/** Lo que se descuenta en el mueble de la semana. */
export const GANGA = 0.3;
const COMPRAN = 3, DE_LA_ZONA = 2, PLATOS = 2, VALE = 6;
const COMIDAS = ['cocina:empanadas', 'cocina:pastafrola', 'cocina:medialunas', 'cocina:pizza', 'cocina:torta', 'cocina:guiso-verduras', 'pesca:guiso', 'fauna:tortilla'];
/** Lo que no se puede vender en ningún lado: va con su precio. */
const COSITAS: readonly Venta[] = [
  { id: 'feria:cohete', cantidad: 5, soles: 9 }, { id: 'feria:farolito-rojo', cantidad: 2, soles: 11 }, { id: 'feria:farolito-azul', cantidad: 2, soles: 11 }, { id: 'feria:farolito-amarillo', cantidad: 2, soles: 11 }, { id: 'feria:molinete', cantidad: 2, soles: 7 },
];
export interface Compra { id: string; /** Lotes que todavía quieren. */ lotes: number }
export interface Venta { id: string; cantidad: number; soles: number; vendida?: boolean }
export interface Puestos { ciudad: string; compras: Compra[]; comida: Venta[]; cosas: Venta[]; ganga: Venta | null }

export const paga = (id: string, lotes: number): number => Math.floor(lotes * PRECIOS[id]![1] * PRIMA);
export const entran = (c: Compra, hay: number): number => Math.min(c.lotes, Math.floor(hay / PRECIOS[c.id]![0]));
const cuesta = (id: string, k: number): number => Math.ceil((k / PRECIOS[id]![0]) * PRECIOS[id]![1] * RECARGO);

/** Lo que traen esta semana. `muebles` son los que puede tener de oferta quien vende cosas usadas. */
export function surtir(ciudad: string, cultura: string, existe: (id: string) => boolean, muebles: readonly { id: string; precio: number }[], azar: () => number): Puestos {
  const sacar = <T>(l: readonly T[], n: number): T[] => { const mazo = [...l], s: T[] = []; while (s.length < n && mazo.length) s.push(...mazo.splice(Math.floor(azar() * mazo.length), 1)); return s; };
  const g = GENTES[cultura], sirve = (id: string) => existe(id) && !!PRECIOS[id], m = sacar(muebles.filter((x) => existe(x.id)), 1)[0];
  return {
    ciudad,
    compras: sacar((g?.quiere ?? []).filter(sirve), COMPRAN).map((id) => ({ id, lotes: Math.max(1, Math.round(TRAE / (PRECIOS[id]![1] * PRIMA))) })),
    comida: sacar(COMIDAS.filter(sirve), PLATOS).map((id) => ({ id, cantidad: 2, soles: cuesta(id, 2) })),
    cosas: [
      ...sacar((g?.da ?? []).filter(sirve), DE_LA_ZONA).map((id) => { const [lote, vale] = PRECIOS[id]!, k = Math.max(1, Math.round(VALE / vale)) * lote; return { id, cantidad: k, soles: cuesta(id, k) }; }),
      ...sacar(COSITAS.filter((x) => existe(x.id)), 2).map((x) => ({ ...x })),
    ],
    ganga: m ? { id: m.id, cantidad: 1, soles: m.precio } : null,
  };
}

/* ---- Dónde ---- */
const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Lo que se camina desde la plaza, de más cerca a más lejos. */
export function pisos(m: Mundo, centro: Readonly<Vec3>): Vec3[] {
  const [x, y, z] = centro;
  for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
    for (const dy of [0, 1, -1]) {
      const p = celdaDe(m, [x + a + 0.5, y + dy, z + b + 0.5]);
      if (!p || Math.abs(p[1] - y) > 1) continue;
      const l = alcanzar(m, p, 900).lugares;
      // Un cantero cerrado no es la plaza.
      if (l.length > 120) return l.filter((q) => metros(q, centro) < 12 && Math.abs(q[1] - y) <= 3).sort((q, w) => metros(q, centro) - metros(w, centro));
    }
  }
  return [];
}
/** `n` lugares para puestos alrededor de la plaza: con espacio, separados entre sí y sin tapar puertas. */
export function lugaresPara(m: Mundo, centro: Readonly<Vec3>, puertas: readonly Vec3[], n: number): Vec3[] {
  const pies = pisos(m, centro), hay = new Set(pies.map((p) => p.join())), aire = ([x, y, z]: Vec3) => { let k = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (hay.has([x + a, y, z + b].join())) k++; return k; };
  const l: Vec3[] = [], van = pies.map((p) => ({ p, d: metros(p, centro), v: aire(p) })).filter(({ p, d }) => d >= 2.5 && !m.liquido(...p) && puertas.every((q) => metros(q, p) > 2.2)).sort((a, b) => b.v * 1.5 - Math.abs(b.d - 4.5) - (a.v * 1.5 - Math.abs(a.d - 4.5)));
  // Primero donde sobra piso; un puente angosto, sólo si no hay otra.
  for (const [entre, piso] of [[3.4, 7], [2.4, 6], [2, 1]] as const) for (const { p, v } of van) if (l.length < n && v >= piso && l.every((q) => metros(q, p) >= entre)) l.push(p);
  return l;
}

/* ---- La ronda ---- */
/** Aros de una vuelta, qué parte hay que pisar a tiempo, y lo que se tarda por bloque y de margen. */
export const VUELTA = 8, BIEN = 0.7;
const PASO = 4.6, MARGEN = 1.6;
/** Una vuelta a la plaza: un lugar para cada rumbo, siguiendo el círculo. */
export function vuelta(m: Mundo, centro: Readonly<Vec3>): Vec3[] {
  const pies = pisos(m, centro).filter((p) => metros(p, centro) > 2.5 && metros(p, centro) < 9 && !m.liquido(...p)), l: Vec3[] = [];
  for (let k = 0; k < VUELTA; k++) {
    const a = (k / VUELTA) * Math.PI * 2, meta: Vec3 = [centro[0] + Math.cos(a) * 5, centro[1], centro[2] + Math.sin(a) * 5], p = pies.reduce<Vec3 | null>((x, q) => (metros(q, meta) < 2.6 && (!x || metros(q, meta) < metros(x, meta)) ? q : x), null);
    if (p && l.every((q) => metros(q, p) > 1.5)) l.push(p);
  }
  return l;
}
/** Segundos para llegar al que sigue: se mide lo que se camina, no la línea recta. */
export function plazo(m: Mundo, de: Readonly<Vec3>, a: Readonly<Vec3>): number {
  const desde = celdaDe(m, [de[0], de[1], de[2]]), l = desde && alcanzar(m, desde, 3000, (p) => p.join() === a.join());
  return MARGEN + Math.max(metros(de, a), l?.hallado ? l.ruta(l.hallado).length - 1 : 0) / PASO;
}
