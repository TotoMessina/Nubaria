import type { Registro } from '../../motor/registro';

export type Cosas = Record<string, number>;

/** Entre qué horas se trabaja; después, la tarde es para pasear. */
export const ENTRA = 0.03, SALE = 0.38;
/** Cuánto rinde cada nivel del oficio, y lo que cuesta pasar al siguiente, en soles. */
export const RITMO = [1, 1.5, 2] as const, MEJORA = [20, 60] as const;
/** Lo que rinde alguien que no comió. */
export const CON_HAMBRE = 0.5;
/** Cosas que entran en cada almacén. */
export const CAPACIDAD = 80;

/** Lo que hace cada oficio: `cada` son segundos de trabajo por vuelta, y las vueltas se repiten en orden. */
export interface Labor { cada: number; hace: Cosas[]; usa?: Cosas; /** Sin ese bloque en el juego, el oficio no existe. */ necesita?: string; /** Cómo lo cuenta, si no alcanza con nombrar lo que hace. */ dice?: string }
/** Un trabajo puntual que otro paquete le da a alguien en lugar del de siempre. */
export interface Faena extends Labor { /** Cuando lo termina, con lo que usó ya fuera del almacén. */ listo?(): void }
export const LABORES: Record<string, Labor> = {
  huerta: { cada: 38, hace: [{ 'jardin:baya': 1 }, { 'jardin:nabo': 1 }, { 'jardin:baya': 1 }] },
  pesca: { cada: 50, hace: [{ 'pesca:brumina': 1 }] },
  cantera: { cada: 32, hace: [{ 'base:pizarra': 2 }, { 'base:arcilla': 2 }, { 'base:arcilla': 2 }, { 'maquinas:carbon': 2 }] },
  carpinteria: { cada: 40, hace: [{ 'base:tabla': 3 }, { 'base:tronco': 2 }] },
  telar: { cada: 45, hace: [{ 'base:nubita': 1 }] },
  cocina: { cada: 55, hace: [{ 'pesca:guiso': 1 }], usa: { 'pesca:brumina': 1, 'jardin:baya': 1 } },
  obra: { cada: 40, hace: [{ 'base:ladrillo': 4 }], usa: { 'base:arcilla': 3 } },
  faroles: { cada: 60, hace: [{ 'base:lampara': 2 }], usa: { 'maquinas:carbon': 1, 'base:pizarra': 1 } },
  molino: { cada: 40, hace: [{ 'molienda:harina': 4 }], usa: { 'jardin:trigo': 2 } },
  // Lo que carga depende de los encargos: se lo da el paquete del puerto.
  bote: { cada: 12, hace: [{}], necesita: 'puerto:mercado', dice: 'Trabajo en los botes: saco del almacén lo que encargan en el puerto y lo cargo.' },
};
/** Lo que cada tierra da de más: ese oficio lo saca una vuelta de cada dos. Es la razón para fundar en islas distintas. */
export const PROPIOS: Record<string, { oficio: string; da: Cosas }> = {
  bosque: { oficio: 'huerta', da: { 'jardin:soplo': 1 } }, escarcha: { oficio: 'cantera', da: { 'escarcha:hielo': 2 } },
  hongos: { oficio: 'huerta', da: { 'hongos:espora': 1 } }, prisma: { oficio: 'cantera', da: { 'prisma:cristal': 1 } },
};
/** Si hay quien muela, la huerta trae además este trigo, una vuelta de cada dos. */
export const PARA_MOLER: Cosas = { 'jardin:trigo': 3 };
/** Porciones que da cada comida. */
export const COMIDA: Cosas = { 'jardin:baya': 1, 'jardin:nabo': 1, 'pesca:brumina': 1, 'fauna:huevo': 1, 'jardin:compota': 2, 'fauna:tortilla': 3, 'pesca:guiso': 3, 'jardin:papa': 1, 'cocina:pan': 3, 'jardin:frutilla': 1, 'jardin:tomate': 1, 'jardin:maiz': 1, 'jardin:sandia': 3, 'granja:leche': 1, 'granja:queso': 3 };

/** Lo que paga el mercado: tantos soles por cada lote. Lo que no está acá no se compra ni entra en el almacén. */
export const PRECIOS: Record<string, readonly [lote: number, soles: number]> = {
  'base:tronco': [3, 1], 'base:tabla': [3, 1], 'base:pizarra': [3, 1], 'base:arcilla': [3, 1], 'base:ladrillo': [2, 1], 'base:nubita': [1, 1], 'base:esquirla': [1, 40], 'base:lampara': [1, 2],
  'jardin:baya': [1, 1], 'jardin:nabo': [1, 1], 'jardin:soplo': [1, 1], 'jardin:compota': [1, 4], 'jardin:trigo': [2, 1], 'jardin:papa': [1, 1], 'cocina:pan': [1, 3], 'fauna:huevo': [1, 1], 'fauna:tortilla': [1, 4],
  'pesca:brumina': [1, 2], 'pesca:farolito': [1, 3], 'pesca:guiso': [1, 5], 'pesca:manta': [1, 6], 'pesca:cometa': [1, 10], 'pesca:luna': [1, 15],
  'prisma:cristal': [1, 2], 'voltaje:neon': [1, 2], 'voltaje:cristal': [1, 2], 'canon:terracota': [4, 1], 'selva:tronco': [3, 1], 'noche:tronco': [3, 1], 'palmares:tronco': [3, 1], 'palmares:coral': [2, 1], 'confines:hueso': [2, 1], 'tinta:papel': [4, 1], 'tinta:negra': [3, 1], 'escarcha:hielo': [2, 1], 'hongos:espora': [1, 2], 'cuevas:cristal': [1, 2],
  'jardin:frutilla': [1, 2], 'jardin:tomate': [1, 2], 'jardin:maiz': [1, 2], 'jardin:calabaza': [1, 3], 'jardin:sandia': [1, 5], 'granja:leche': [1, 2], 'granja:queso': [1, 5], 'granja:lana-gris': [1, 1], 'granja:lana-marron': [1, 1], 'granja:lana-negra': [1, 1], 'granja:lana-rosa': [1, 6],
  'maquinas:carbon': [2, 1], 'maquinas:lingote-hierro': [1, 3], 'maquinas:lingote-cobre': [1, 3], 'maquinas:chapa': [1, 4],
  'molienda:harina': [2, 1], 'molienda:hierro-lavado': [1, 1], 'molienda:cobre-lavado': [1, 1], 'corral:miel': [1, 2],
  'cocina:pan-campo': [1, 3], 'cocina:medialunas': [1, 5], 'cocina:empanadas': [1, 6], 'cocina:noquis': [1, 5], 'cocina:pastafrola': [1, 7], 'cocina:torta': [1, 7], 'cocina:fideos': [1, 4], 'cocina:bizcochuelo': [1, 5],
  'cocina:papa-asada': [1, 2], 'cocina:tortilla-papas': [1, 5], 'cocina:guiso-verduras': [1, 5], 'cocina:pescado-asado': [1, 4], 'cocina:pescado-papas': [1, 6], 'cocina:pizza': [1, 9],
  'horizonte:oro': [1, 6], 'cerezos:tabla': [2, 1], 'volcan:obsidiana': [1, 3], 'altura:celestita': [1, 4], 'altura:vellon': [1, 2], 'altura:pluma': [1, 3],
};
/** Lo que puede traer el mercader. `seguido` es qué tan a menudo aparece. */
const SURTIDO: { da: [id: string, cantidad: number]; soles: number; seguido: number }[] = [
  { da: ['jardin:semilla-nabo', 3], soles: 5, seguido: 3 }, { da: ['jardin:semilla-soplo', 3], soles: 5, seguido: 2 }, { da: ['base:ladrillo', 12], soles: 9, seguido: 2 },
  { da: ['base:esquirla', 1], soles: 90, seguido: 1 }, { da: ['prisma:cristal', 3], soles: 10, seguido: 2 }, { da: ['escarcha:hielo', 8], soles: 8, seguido: 2 },
  { da: ['cuevas:farol', 1], soles: 12, seguido: 2 }, { da: ['noches:lucero', 1], soles: 30, seguido: 1 }, { da: ['cofres:engranaje', 1], soles: 40, seguido: 2 }, { da: ['cofres:latido', 1], soles: 150, seguido: 1 },
];
const OFERTAS = 4, PEDIDOS = 3, PLAZO = 3;
/** Los pedidos pagan mejor que vender suelto. */
const PRIMA = 1.7;
/** Lo que viene de otro pueblo del reino se paga todavía mejor, y sale cada tanto. */
const PRIMA_LEJOS = 2.3, DE_LEJOS = 0.4;

export interface Pedido { pide: Cosas; soles: number; quien: string; hecho: boolean; /** Mañanas que faltan para que se lo lleven sin cumplir. */ dias: number }
export interface Oferta { id: string; cantidad: number; soles: number; vendida: boolean }
export interface Mercado { pedidos: Pedido[]; ofertas: Oferta[]; /** Soles que le quedan al mercader por hoy para comprar suelto. */ bolsa: number }

/* ---- Almacén ---- */
export const total = (d: Cosas): number => Object.values(d).reduce((a, b) => a + b, 0);
export const alcanza = (d: Cosas, pide: Cosas): boolean => Object.entries(pide).every(([id, k]) => (d[id] ?? 0) >= k);
export const sacar = (d: Cosas, pide: Cosas): void => { for (const [id, k] of Object.entries(pide)) if (!(d[id] = (d[id] ?? 0) - k)) delete d[id]; };
export const meter = (d: Cosas, trae: Cosas): void => { for (const [id, k] of Object.entries(trae)) d[id] = (d[id] ?? 0) + k; };

/** Quita lo que ya no existe porque se sacó un paquete. */
export const existentes = (r: Registro, d: Cosas): Cosas => Object.fromEntries(Object.entries(d).filter(([id, k]) => r.existe(id) && k > 0));
/** ¿Ese oficio puede hacer algo con los paquetes que hay? */
export const posible = (r: Registro, oficio: string): boolean => { const l = LABORES[oficio]; return !!l && (!l.necesita || r.existe(l.necesita)) && [...l.hace, l.usa ?? {}].every((c) => Object.keys(c).every((id) => r.existe(id))); };

export type Parada = 'lleno' | 'material';
/** Suma `seg` de trabajo. Devuelve lo que terminó, o por qué no puede seguir. El material se gasta al terminar. */
export function trabajar(t: { oficio: string; avance: number; vuelta: number }, d: Cosas, cupo: number, seg: number, bioma = '', faena?: Faena): { hizo?: Cosas; parada?: Parada } {
  const l: Faena | undefined = faena ?? LABORES[t.oficio];
  if (!l) return {};
  const hace = l.hace[t.vuelta % l.hace.length]!;
  if (l.usa && !alcanza(d, l.usa)) return { parada: 'material' };
  if (total(d) + total(hace) - total(l.usa ?? {}) > cupo) return { parada: 'lleno' };
  if ((t.avance += seg) < l.cada) return {};
  t.avance = 0;
  t.vuelta++;
  if (l.usa) sacar(d, l.usa);
  meter(d, hace);
  l.listo?.();
  const p = PROPIOS[bioma];
  if (p?.oficio === t.oficio && t.vuelta % 2 === 0 && total(d) + total(p.da) <= cupo) { meter(d, p.da); return { hizo: { ...p.da, ...hace } }; }
  return { hizo: hace };
}

export const porciones = (d: Cosas): number => Object.entries(d).reduce((s, [id, k]) => s + (COMIDA[id] ?? 0) * k, 0);
/** La comida del día para `n` personas: primero lo más sencillo. Devuelve si alcanzó. */
export function comer(d: Cosas, n: number): boolean {
  for (const id of Object.keys(COMIDA).sort((a, b) => COMIDA[a]! - COMIDA[b]!)) while (n > 0 && (d[id] ?? 0) > 0) { sacar(d, { [id]: 1 }); n -= COMIDA[id]!; }
  return n <= 0;
}

/* ---- Mercado ---- */
const valor = (c: Cosas): number => Object.entries(c).reduce((s, [id, k]) => { const [lote, soles] = PRECIOS[id]!; return s + (k / lote) * soles; }, 0);
export const bolsaDe = (vecinos: number): number => 15 + 5 * vecinos;
/** Cuánto se puede vender de algo y por cuánto, con lo que le queda al mercader. */
export function venta(d: Cosas, id: string, bolsa: number): { cantidad: number; soles: number } {
  const [lote, soles] = PRECIOS[id]!, lotes = Math.min(Math.floor((d[id] ?? 0) / lote), Math.floor(bolsa / soles));
  return { cantidad: lotes * lote, soles: lotes * soles };
}

const QUIENES = ['Un barco de paso', 'La gente de las islas altas', 'Una posada de la bruma', 'El correo del viento', 'Un taller de faroleros', 'Una familia que recién llega'];
/** Lo que se pide y se ofrece hoy. Se piden cosas que el pueblo hace y, a veces, una que no. Los de `antes` siguen hasta que se cumplen o vencen; `lejanas` son cosas que sólo hacen otros pueblos del reino. */
export function nuevoDia(r: Registro, oficios: readonly string[], azar: () => number, antes: readonly Pedido[] = [], lejanas: readonly string[] = []): Mercado {
  const de = <T>(l: readonly T[]) => l[Math.floor(azar() * l.length)]!;
  const propias = [...new Set(oficios.flatMap((o) => LABORES[o]?.hace.flatMap((c) => Object.keys(c)) ?? []))].filter((id) => r.existe(id) && PRECIOS[id]);
  const comunes = ['base:tronco', 'base:tabla', 'base:ladrillo', 'base:arcilla', 'base:nubita', 'jardin:baya', 'pesca:brumina'].filter((id) => r.existe(id));
  const siguen = antes.filter((p) => !p.hecho && p.dias > 1).map((p) => ({ ...p, dias: p.dias - 1 }));
  const pedidos = Array.from({ length: PEDIDOS - siguen.length }, (_, i): Pedido => {
    const pide: Cosas = {}, meta = 3 + Math.min(12, oficios.length) * 0.6 + azar() * 4, lejos = lejanas.length > 0 && azar() < DE_LEJOS, cuantas = !lejos && (i + siguen.length) % PEDIDOS ? 2 : 1;
    for (let k = 0; k < cuantas; k++) {
      const id = de(lejos ? lejanas : propias.length && azar() < 0.8 ? propias : comunes), [lote, soles] = PRECIOS[id]!;
      pide[id] = Math.max(lote, Math.round(meta / cuantas / soles) * lote);
    }
    return { pide, soles: Math.ceil(valor(pide) * (lejos ? PRIMA_LEJOS : PRIMA)), quien: de(QUIENES), hecho: false, dias: PLAZO };
  });
  const mazo = SURTIDO.filter((s) => r.existe(s.da[0])), ofertas: Oferta[] = [];
  while (ofertas.length < OFERTAS && mazo.length) {
    let n = azar() * mazo.reduce((s, x) => s + x.seguido, 0), i = 0;
    while (i < mazo.length - 1 && (n -= mazo[i]!.seguido) > 0) i++;
    const [{ da: [id, cantidad], soles }] = mazo.splice(i, 1) as [(typeof SURTIDO)[number]];
    ofertas.push({ id, cantidad, soles, vendida: false });
  }
  return { pedidos: [...siguen, ...pedidos], ofertas, bolsa: bolsaDe(oficios.length) };
}
