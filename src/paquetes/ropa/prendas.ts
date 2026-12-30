import type { Color } from '../../motor/tipos';
import { FORMAS, type FormaDeCara } from '../habitantes/rasgos';
import { DIBUJOS, type Dibujo } from './dibujos';

export const LUGARES = { cabeza: 'Cabeza', detalle: 'Detalles', torso: 'Arriba', piernas: 'Abajo', pies: 'Calzado' } as const;
export type Lugar = keyof typeof LUGARES;
export interface Prenda {
  id: string;
  lugar: Lugar;
  nombre: string;
  /** Cómo la nombra la gente: "ese saco". */
  ese: string;
  /** 0: es de quien juega desde el principio. */
  precio: number;
  /** Lo que suma a la fama mientras se lleva puesta. */
  estilo: number;
  /** Nivel de fama desde el que la venden. */
  fama?: number;
  /** Color con el que se muestra al principio. */
  color: number;
  /** Cuánto frío o calor frena, como la ropa de lana y la de verano. */
  abriga?: number;
  refresca?: number;
  /** Se le puede pedir un estampado. */
  dibuja?: true;
  /** Lleva un segundo color aunque sea lisa: el de la camisa de abajo, la suela o los tiradores. */
  dos?: true;
}
export const COLORES: readonly { nombre: string; color: Color }[] = [
  { nombre: 'Crudo', color: '#e6dcc4' }, { nombre: 'Negro', color: '#2a2830' }, { nombre: 'Gris', color: '#80858c' }, { nombre: 'Marrón', color: '#7a6a4c' },
  { nombre: 'Rojo', color: '#b23a34' }, { nombre: 'Bordó', color: '#6e2433' }, { nombre: 'Mostaza', color: '#d3a03a' }, { nombre: 'Verde', color: '#4f7a4a' },
  { nombre: 'Celeste', color: '#7fb0cf' }, { nombre: 'Azul', color: '#34548c' }, { nombre: 'Violeta', color: '#75528f' }, { nombre: 'Rosa', color: '#d98aa6' },
];
const p = (lugar: Lugar, id: string, nombre: string, ese: string, precio: number, estilo: number, color: number, mas: Partial<Prenda> = {}): Prenda => ({ lugar, id: `ropa:${id}`, nombre, ese, precio, estilo, color, ...mas });
export const PRENDAS: readonly Prenda[] = [
  p('cabeza', 'sin-gorro', 'Nada', '', 0, 0, 0),
  p('cabeza', 'gorra', 'Gorra', 'esa gorra', 25, 1, 4),
  p('cabeza', 'gorro', 'Gorro de lana', 'ese gorro', 30, 1, 6, { abriga: 0.12 }),
  p('cabeza', 'boina', 'Boina', 'esa boina', 45, 3, 5),
  p('cabeza', 'sombrero', 'Sombrero de ala', 'ese sombrero', 90, 5, 3, { refresca: 0.12 }),
  p('cabeza', 'galera', 'Galera', 'esa galera', 300, 9, 1, { fama: 2 }),
  p('cabeza', 'corona', 'Corona de oro', 'esa corona', 2400, 14, 4, { fama: 4 }),
  p('cabeza', 'vincha', 'Vincha con moño', 'esa vincha', 20, 1, 11),
  p('cabeza', 'panuelo', 'Pañuelo de cabeza', 'ese pañuelo', 25, 1, 4),
  p('cabeza', 'visera', 'Gorra marinera', 'esa gorra', 40, 2, 9),
  p('cabeza', 'paja', 'Sombrero de paja', 'ese sombrero', 45, 2, 6, { refresca: 0.18 }),
  p('cabeza', 'flores', 'Corona de flores', 'esas flores', 60, 4, 11),
  p('cabeza', 'campana', 'Sombrero campana', 'ese sombrero', 80, 5, 5),
  p('detalle', 'sin-detalle', 'Nada', '', 0, 0, 0),
  p('detalle', 'bufanda', 'Bufanda', 'esa bufanda', 30, 2, 4, { abriga: 0.08 }),
  p('detalle', 'anteojos', 'Anteojos', 'esos anteojos', 40, 2, 1),
  p('detalle', 'anteojos-sol', 'Anteojos de sol', 'esos anteojos', 90, 4, 1),
  p('detalle', 'corbata', 'Corbata', 'esa corbata', 60, 4, 5),
  p('detalle', 'panuelo-cuello', 'Pañuelo al cuello', 'ese pañuelo', 25, 1, 6),
  p('detalle', 'delantal', 'Delantal', 'ese delantal', 30, 1, 0),
  p('detalle', 'herramientas', 'Cinto de herramientas', 'ese cinto', 40, 1, 3),
  p('detalle', 'mono', 'Moño', 'ese moño', 45, 3, 5),
  p('detalle', 'bolso', 'Bolso cruzado', 'ese bolso', 60, 3, 3),
  p('detalle', 'mochila', 'Mochila', 'esa mochila', 70, 3, 7),
  p('detalle', 'collar', 'Collar de cuentas', 'ese collar', 75, 4, 8),
  p('detalle', 'chal', 'Chal tejido', 'ese chal', 85, 4, 10, { abriga: 0.1 }),
  p('torso', 'camisa', 'Camisa de viaje', 'esa camisa', 0, 0, 3, { dibuja: true }),
  p('torso', 'remera', 'Remera', 'esa remera', 20, 1, 0, { refresca: 0.12, dibuja: true }),
  p('torso', 'rayas', 'Remera a rayas', 'esa remera', 35, 2, 9, { refresca: 0.12, dos: true }),
  p('torso', 'buzo', 'Buzo de lana', 'ese buzo', 45, 2, 7, { abriga: 0.2, dibuja: true }),
  p('torso', 'chaleco', 'Camisa y chaleco', 'ese chaleco', 110, 5, 2, { dibuja: true, dos: true }),
  p('torso', 'campera', 'Campera de cuero', 'esa campera', 160, 6, 1, { abriga: 0.15, dos: true }),
  p('torso', 'saco', 'Saco de vestir', 'ese saco', 260, 9, 9, { dibuja: true, dos: true }),
  p('torso', 'tapado', 'Tapado largo', 'ese tapado', 420, 12, 5, { fama: 2, abriga: 0.25, dibuja: true, dos: true }),
  p('torso', 'musculosa', 'Musculosa', 'esa musculosa', 15, 1, 0, { refresca: 0.15, dibuja: true }),
  p('torso', 'chomba', 'Chomba', 'esa chomba', 40, 2, 7, { refresca: 0.08, dibuja: true, dos: true }),
  p('torso', 'cuadros', 'Camisa a cuadros', 'esa camisa', 45, 3, 4, { dos: true }),
  p('torso', 'mameluco', 'Mameluco', 'ese mameluco', 55, 2, 0, { dos: true }),
  p('torso', 'canguro', 'Buzo con capucha', 'ese buzo', 70, 3, 2, { abriga: 0.16, dibuja: true, dos: true }),
  p('torso', 'blusa', 'Blusa bordada', 'esa blusa', 75, 4, 4, { dos: true }),
  p('torso', 'guardas', 'Pulóver con guardas', 'ese pulóver', 80, 4, 5, { abriga: 0.2, dos: true }),
  p('torso', 'cardigan', 'Cárdigan', 'ese cárdigan', 85, 4, 6, { abriga: 0.14, dibuja: true, dos: true }),
  p('torso', 'tiradores', 'Camisa y tiradores', 'esos tiradores', 95, 4, 4, { dos: true }),
  p('torso', 'tunica', 'Túnica', 'esa túnica', 110, 5, 10, { dibuja: true, dos: true }),
  p('torso', 'poncho', 'Poncho', 'ese poncho', 130, 6, 5, { abriga: 0.2, dos: true }),
  p('torso', 'vestido', 'Vestido', 'ese vestido', 150, 7, 9, { refresca: 0.1, dibuja: true, dos: true }),
  p('piernas', 'pantalon', 'Pantalón de trabajo', 'ese pantalón', 0, 0, 2, { dibuja: true }),
  p('piernas', 'corto', 'Pantalón corto', 'ese pantalón', 20, 1, 0, { refresca: 0.08, dibuja: true }),
  p('piernas', 'jean', 'Jean', 'ese jean', 40, 2, 9),
  p('piernas', 'pollera', 'Pollera', 'esa pollera', 60, 3, 5, { dibuja: true }),
  p('piernas', 'vestir', 'Pantalón de vestir', 'ese pantalón', 120, 6, 1, { dibuja: true }),
  p('piernas', 'calzas', 'Calzas', 'esas calzas', 25, 1, 1, { dibuja: true }),
  p('piernas', 'pescador', 'Pantalón pescador', 'ese pantalón', 35, 2, 3, { refresca: 0.05, dibuja: true }),
  p('piernas', 'babucha', 'Babucha', 'esa babucha', 45, 2, 10, { refresca: 0.06, dibuja: true }),
  p('piernas', 'bolsillos', 'Pantalón con bolsillos', 'ese pantalón', 55, 2, 7, { dibuja: true }),
  p('piernas', 'larga', 'Pollera larga', 'esa pollera', 80, 4, 9, { dibuja: true }),
  p('pies', 'botas', 'Botas de viaje', 'esas botas', 0, 0, 3),
  p('pies', 'zapatillas', 'Zapatillas', 'esas zapatillas', 35, 2, 0, { dos: true }),
  p('pies', 'altas', 'Botas altas', 'esas botas', 120, 5, 1),
  p('pies', 'zapatos', 'Zapatos lustrados', 'esos zapatos', 100, 6, 1),
  p('pies', 'sandalias', 'Sandalias', 'esas sandalias', 20, 1, 3, { refresca: 0.08 }),
  p('pies', 'alpargatas', 'Alpargatas', 'esas alpargatas', 25, 1, 9),
  p('pies', 'borcegos', 'Borcegos', 'esos borcegos', 90, 3, 1, { dos: true }),
];
export const prenda = (id: string): Prenda | undefined => PRENDAS.find((x) => x.id === id);
/** Cambiarle el color, el estampado o los dos. */
export const TENIR = 8;

/* ---- Cómo es quien juega ---- */
export const PIELES: readonly Color[] = ['#f0cdb0', '#deac86', '#bf8660', '#9c6646', '#754a34', '#4f3226'];
export const PELOS: readonly Color[] = ['#1f1a1a', '#4a3024', '#7a4a2a', '#b5793a', '#dcb765', '#a8452f', '#a9a5a0', '#5d7fa8', '#ece6da', '#c86f96', '#5f8f62', '#7d5ba0'];
export const OJOS: readonly { nombre: string; color: Color }[] = [{ nombre: 'Marrones', color: '#4a3322' }, { nombre: 'Miel', color: '#9a6a2c' }, { nombre: 'Verdes', color: '#5b8a4e' }, { nombre: 'Celestes', color: '#5e9cc4' }, { nombre: 'Grises', color: '#7d8790' }, { nombre: 'Violetas', color: '#7c5aa6' }];
export const CORTES = { corto: 'Corto', largo: 'Largo', rulos: 'Rulos', rodete: 'Rodete', cola: 'Cola', trenzas: 'Trenzas', cresta: 'Cresta', rapado: 'Rapado' } as const;
export const BARBAS = { sin: 'Sin barba', corta: 'Barba corta', larga: 'Barba larga' } as const;
export const CEJAS = { finas: 'Finas', normales: 'Normales', gruesas: 'Gruesas' } as const;
export const MARCAS = { ninguna: 'Nada', pecas: 'Pecas', lunar: 'Lunar', cicatriz: 'Cicatriz' } as const;
export const ROSTROS: Readonly<Record<FormaDeCara, string>> = { ovalada: 'Ovalada', redonda: 'Redonda', fina: 'Fina', cuadrada: 'Cuadrada', larga: 'Larga', ancha: 'Ancha' };
export const CUERPOS = { fina: 'Fina', media: 'Media', ancha: 'Ancha' } as const;
export interface Aspecto { piel: number; pelo: number; ojos: number; corte: keyof typeof CORTES; barba: keyof typeof BARBAS; cejas: keyof typeof CEJAS; marca: keyof typeof MARCAS; cuerpo: keyof typeof CUERPOS; rostro: FormaDeCara }

/** `otro` es un número de `COLORES`; si falta, va el de siempre de esa prenda. */
export interface Adorno { dibujo?: Dibujo; otro?: number }
export const igualAdorno = (a: Adorno = {}, b: Adorno = {}): boolean => (a.dibujo ?? 'liso') === (b.dibujo ?? 'liso') && a.otro === b.otro;
export interface Guardado {
  /** Lo comprado, y de qué color está. */
  tiene: Record<string, number>;
  /** El estampado y el segundo color de las que los tienen. */
  adornos: Record<string, Adorno>;
  puesto: Record<Lugar, string>;
  aspecto: Aspecto;
}
const GRATIS = PRENDAS.filter((x) => !x.precio);
/** De qué color arranca lo de siempre en una partida nueva: camisa cruda y pantalón azul. */
const PRIMEROS: Record<string, number> = { 'ropa:camisa': 0, 'ropa:pantalon': 9 };
export const nuevo = (): Guardado => ({
  tiene: { ...Object.fromEntries(GRATIS.map((x) => [x.id, x.color])), ...PRIMEROS },
  adornos: {},
  puesto: { cabeza: 'ropa:sin-gorro', detalle: 'ropa:sin-detalle', torso: 'ropa:camisa', piernas: 'ropa:pantalon', pies: 'ropa:botas' },
  aspecto: { piel: 2, pelo: 1, ojos: 0, corte: 'corto', barba: 'sin', cejas: 'normales', marca: 'ninguna', cuerpo: 'media', rostro: 'ovalada' },
});
const vale = (i: unknown, l: readonly unknown[], si: number): number => (Number.isInteger(i) && l[i as number] !== undefined ? (i as number) : si);
/** Arregla lo que venga de otra versión: lo que ya no exista se cambia por lo de siempre. */
export function alDia(d: Partial<Guardado>): Guardado {
  const n = nuevo(), tiene = { ...n.tiene }, a = { ...n.aspecto, ...d.aspecto };
  for (const [id, c] of Object.entries(d.tiene ?? {})) { const x = prenda(id); if (x) tiene[id] = vale(c, COLORES, x.color); }
  const adornos: Record<string, Adorno> = {};
  for (const [id, x] of Object.entries(d.adornos ?? {})) {
    const q = prenda(id);
    if (!q || !(id in tiene) || typeof x !== 'object' || !x) continue;
    const a: Adorno = { ...(q.dibuja && x.dibujo && x.dibujo !== 'liso' && x.dibujo in DIBUJOS ? { dibujo: x.dibujo } : {}), ...(Number.isInteger(x.otro) && COLORES[x.otro!] ? { otro: x.otro! } : {}) };
    if (Object.keys(a).length) adornos[id] = a;
  }
  const puesto = { ...n.puesto };
  for (const l of Object.keys(LUGARES) as Lugar[]) { const id = d.puesto?.[l]; if (id && id in tiene && prenda(id)?.lugar === l) puesto[l] = id; }
  return { tiene, adornos, puesto, aspecto: { piel: vale(a.piel, PIELES, 2), pelo: vale(a.pelo, PELOS, 1), corte: a.corte in CORTES ? a.corte : 'corto', barba: a.barba in BARBAS ? a.barba : 'sin', ojos: vale(a.ojos, OJOS, 0), cejas: a.cejas in CEJAS ? a.cejas : 'normales', marca: a.marca in MARCAS ? a.marca : 'ninguna', rostro: a.rostro in FORMAS ? a.rostro : 'ovalada', cuerpo: a.cuerpo in CUERPOS ? a.cuerpo : 'media' } };
}
/** Una cara al azar, para tener por dónde empezar. */
export function alAzar(azar: () => number = Math.random): Aspecto {
  const i = (l: readonly unknown[]) => Math.floor(azar() * l.length), k = <T extends object>(o: T) => Object.keys(o)[i(Object.keys(o))] as keyof T;
  return { piel: i(PIELES), pelo: i(PELOS), ojos: i(OJOS), corte: k(CORTES), barba: azar() < 0.6 ? 'sin' : k(BARBAS), cejas: k(CEJAS), marca: azar() < 0.5 ? 'ninguna' : k(MARCAS), cuerpo: k(CUERPOS), rostro: k(ROSTROS) };
}
/** Un conjunto listo para dibujar: qué va en cada lugar y de qué color. */
export type Atuendo = Record<Lugar, { id: string; color: Color; /** El segundo color y el estampado, si se eligieron. */ otro?: Color; dibujo?: Dibujo }>;
export const atuendoDe = (g: Guardado): Atuendo => Object.fromEntries((Object.keys(LUGARES) as Lugar[]).map((l) => {
  const id = g.puesto[l], { dibujo, otro } = g.adornos[id] ?? {};
  return [l, { id, color: COLORES[g.tiene[id] ?? 0]!.color, ...(otro === undefined ? {} : { otro: COLORES[otro]!.color }), ...(dibujo ? { dibujo } : {}) }];
})) as Atuendo;

/** Lo que suma lo puesto. Con tres prendas o más y dos colores como mucho, el conjunto combina. */
export const COMBINA = 5;
export function estiloDe(g: Guardado): { puntos: number; combina: boolean } {
  const l = Object.values(g.puesto).map((id) => prenda(id)!).filter((x) => x.estilo), combina = l.length >= 3 && new Set(l.map((x) => (x.id === 'ropa:corona' ? -1 : g.tiene[x.id]))).size <= 2;
  return { puntos: l.reduce((s, x) => s + x.estilo, 0) + (combina ? COMBINA : 0), combina };
}
/** Lo más elegante de lo puesto, si alcanza para que alguien lo comente. */
export function lindo(g: Guardado): string | null {
  const [x] = Object.values(g.puesto).map((id) => prenda(id)!).sort((a, b) => b.estilo - a.estilo);
  return x && x.estilo >= 3 ? x.ese : null;
}
