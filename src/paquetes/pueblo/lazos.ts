import { hash2 } from '../../motor/azar';
import type { Vec3 } from '../../motor/tipos';
import { alcanza, type Cosas } from './economia';
import type { Datos } from './gente';
import { igual } from './registro';

/** Puntos entre dos vecinos, de −100 a 100: desde cuándo son amigos y desde cuándo puede nacer algo más. */
export const AMIGOS = 40, AMOR = 60;
/** Mañanas que pasan hasta que una pelea se puede arreglar sola, y de noviazgo antes de casarse. */
const ENOJO = 3, NOVIAZGO = 3;
/** Con esta amistad hacia quien juega ya no busca pareja en el pueblo: por ahí espera otra cosa. */
const RESERVA = 80;
/** Qué tan seguido alguien se pelea en un pueblo, por mañana; con hambre, más. */
const PELEA = 0.2, PELEA_CON_HAMBRE = 0.5;
/** Pedidos a la vez en un pueblo, mañanas que esperan sin promesa, y las que hay para cumplir una. */
export const MAX_PEDIDOS = 3, ESPERA = 3, PLAZO = 5;
/** Recuerdos que se guardan entre todos, y días que duran los chicos. */
const MAX_RECUERDOS = 90, SE_OLVIDA = 25;

export type Estado = 'nada' | 'pelea' | 'novios' | 'casados';
/** Lo que hay entre dos vecinos. `a` es siempre el número menor. */
export interface Lazo { a: number; b: number; puntos: number; estado: Estado; /** Por qué se pelearon. */ motivo: string; /** Desde qué día está así. */ dia: number }

export type Hecho = 'regalo' | 'ayuda' | 'casa' | 'obra' | 'promesa' | 'falla' | 'paces' | 'boda' | 'defensa' | 'rotura' | 'fiesta' | 'viaje';
/** Algo que hizo quien juega. Sin `quien`, lo recuerda todo el pueblo. */
export interface Recuerdo { quien: number | null; pueblo: number; tipo: Hecho; que: string; dia: number; /** El último día que se habló de eso. */ dicho: number }

export type TipoPedido = 'cama' | 'comida' | 'material' | 'puesto' | 'paces' | 'anillo' | 'juntos' | 'luz' | 'detalle';
/** Algo que alguien necesita por lo que le está pasando. */
export interface Pedido { id: number; pueblo: number; de: number; tipo: TipoPedido; /** La otra persona, si hay una. */ con: number | null; pide: Cosas; dia: number; prometido: boolean }

export interface DatosLazos { lazos: Lazo[]; recuerdos: Recuerdo[]; pedidos: Pedido[]; proximo: number }
export const lazosNuevos = (): DatosLazos => ({ lazos: [], recuerdos: [], pedidos: [], proximo: 1 });

/** Cómo está el pueblo ahora: de acá salen las peleas, los noviazgos y los pedidos. */
export interface Situacion {
  pueblo: number;
  dia: number;
  /** Los que están en el pueblo. */
  gente: readonly Datos[];
  /** Con quién vive quien juega. */
  pareja: number | null;
  hambre: boolean;
  porciones: number;
  deposito: Cosas;
  hayAlmacen: boolean;
  /** Están de novios con quien juega. */
  reservados?: ReadonlySet<number>;
  /** Lo que a esa persona le falta para trabajar, o null. */
  material(d: Datos): Cosas | null;
  /** ¿La puerta de su casa queda a oscuras? */
  oscura(d: Datos): boolean;
  mismaCasa(a: Datos, b: Datos): boolean;
  gusto(d: Datos): string;
}
export type Suceso = { tipo: 'amistad' | 'pelea' | 'paces' | 'novios' | 'boda'; a: number; b: number };

/* ---- Lazos ---- */
/** Qué tan bien se caen, de −1 a 1. Es siempre lo mismo para las mismas dos personas. */
export const afinidad = (a: Datos, b: Datos): number => Math.max(-1, Math.min(1, hash2(Math.min(a.semilla, b.semilla) % 9973, Math.max(a.semilla, b.semilla) % 9973, 7) * 2 - 0.75));
const son = (l: Lazo, a: number, b: number) => l.a === Math.min(a, b) && l.b === Math.max(a, b);
export const buscar = (g: DatosLazos, a: number, b: number): Lazo | undefined => g.lazos.find((l) => son(l, a, b));
/** El lazo entre dos; si recién se conocen, empieza según cómo se caen. */
export function lazoDe(g: DatosLazos, a: Datos, b: Datos, dia: number): Lazo {
  let l = buscar(g, a.id, b.id);
  if (!l) g.lazos.push(l = { a: Math.min(a.id, b.id), b: Math.max(a.id, b.id), puntos: Math.round(8 + afinidad(a, b) * 18), estado: 'nada', motivo: '', dia });
  return l;
}
export const deAlguien = (g: DatosLazos, id: number): Lazo[] => g.lazos.filter((l) => l.a === id || l.b === id);
export const elOtro = (l: Lazo, id: number): number => (l.a === id ? l.b : l.a);
export const enamorado = (g: DatosLazos, id: number) => deAlguien(g, id).some((l) => l.estado === 'novios' || l.estado === 'casados');
export function acercar(l: Lazo, puntos: number): void { l.puntos = Math.max(l.estado === 'casados' ? AMIGOS : -100, Math.min(100, l.puntos + puntos)); }
export function pelear(l: Lazo, dia: number, motivo: string): void { l.estado = 'pelea'; l.motivo = motivo; l.dia = dia; acercar(l, -25); }
export function amigar(l: Lazo, dia: number, puntos = 0): void { l.estado = 'nada'; l.motivo = ''; l.dia = dia; l.puntos = Math.max(15, l.puntos); acercar(l, puntos); }
export function casar(l: Lazo, dia: number): void { l.estado = 'casados'; l.dia = dia; acercar(l, 20); }

/** De qué se queja la otra parte, según a qué se dedica cada quien. */
const QUEJAS: Record<string, string> = {
  huerta: 'los surcos que alguien pisó', pesca: 'el olor a pescado', cantera: 'el ruido de la piedra a la mañana', carpinteria: 'el aserrín que vuela por todos lados',
  cocina: 'un guiso demasiado salado', faroles: 'una lámpara que no dejaba dormir', obra: 'una pared que quedó torcida', telar: 'una manta que no apareció más',
};

/** Una mañana en la vida del pueblo. Cambia los lazos y cuenta lo que pasó: de cada cosa, a lo sumo una. */
export function amanecer(g: DatosLazos, s: Situacion, azar: () => number): Suceso[] {
  const { gente, dia } = s, sucesos: Suceso[] = [], pares: { l: Lazo; a: Datos; b: Datos }[] = [];
  gente.forEach((a, i) => { for (const b of gente.slice(i + 1)) pares.push({ l: lazoDe(g, a, b, dia), a, b }); });
  const paso = (tipo: Suceso['tipo'], l: Lazo) => { sucesos.push({ tipo, a: l.a, b: l.b }); };
  const adulto = (d: Datos) => d.edad === undefined, libre = (d: Datos) => adulto(d) && d.id !== s.pareja && !s.reservados?.has(d.id) && d.amistad < RESERVA && !enamorado(g, d.id);
  for (const { l, a, b } of pares) {
    if (l.estado === 'pelea') {
      if (dia - l.dia >= ENOJO && !sucesos.some((x) => x.tipo === 'paces') && azar() < 0.35) { amigar(l, dia); paso('paces', l); }
      continue;
    }
    const antes = l.puntos;
    acercar(l, Math.round(2 + afinidad(a, b) * 6 + (s.mismaCasa(a, b) ? 2 : 0) - (s.hambre ? 5 : 0) + (azar() - 0.5) * 4));
    if (l.estado === 'nada' && antes < AMIGOS && l.puntos >= AMIGOS) paso('amistad', l);
    // Quienes se criaron en la misma casa no se ponen de novios.
    else if (l.estado === 'nada' && l.puntos >= AMOR && libre(a) && libre(b) && !(a.hijo && b.hijo) && !sucesos.some((x) => x.tipo === 'novios') && azar() < 0.5) { l.estado = 'novios'; l.dia = dia; paso('novios', l); }
    else if (l.estado === 'novios' && dia - l.dia >= NOVIAZGO && !sucesos.some((x) => x.tipo === 'boda') && azar() < 0.3) { casar(l, dia); paso('boda', l); }
  }
  const pueden = pares.filter(({ l }) => l.estado === 'nada');
  if (pueden.length && azar() < (s.hambre ? PELEA_CON_HAMBRE : PELEA)) {
    // Los que peor se llevan son los que más se cruzan.
    const orden = pueden.map((x) => ({ ...x, k: x.l.puntos + azar() * 60 })).sort((x, y) => x.k - y.k), { l, a, b } = orden[0]!;
    pelear(l, dia, s.hambre ? 'lo último que quedaba para comer' : QUEJAS[(azar() < 0.5 ? a : b).oficio] ?? 'una pavada');
    paso('pelea', l);
  }
  return sucesos;
}
/** Se olvida a quien ya no vive en ningún pueblo. */
export function limpiar(g: DatosLazos, ids: ReadonlySet<number>, pueblos: ReadonlySet<number>, dia: number): void {
  g.lazos = g.lazos.filter((l) => ids.has(l.a) && ids.has(l.b));
  g.pedidos = g.pedidos.filter((p) => ids.has(p.de) && (p.con === null || ids.has(p.con)));
  const chico = (t: Hecho) => t === 'regalo' || t === 'obra' || t === 'fiesta' || t === 'defensa' || t === 'rotura';
  g.recuerdos = g.recuerdos.filter((r) => (r.quien === null ? pueblos.has(r.pueblo) : ids.has(r.quien)) && (!chico(r.tipo) || dia - r.dia < SE_OLVIDA));
}

/** Quienes se casaron duermen en la misma casa, si hay una con dos camas. Cambia de cama con ellos quien estaba. */
export function arrimar(casas: readonly (readonly Vec3[])[], gente: readonly Datos[], g: DatosLazos): void {
  const de = (id: number) => gente.find((d) => d.id === id), casaDe = (d: Datos) => casas.find((c) => c.some((q) => igual(q, d.cama)));
  /** Ya duerme con su pareja: a esa cama no se la toca. */
  const pegado = (d: Datos) => deAlguien(g, d.id).some((l) => { const otro = de(elOtro(l, d.id)); return l.estado === 'casados' && !!otro && casaDe(otro) === casaDe(d); });
  for (const l of g.lazos) {
    const a = de(l.a), b = de(l.b);
    if (l.estado !== 'casados' || !a?.cama || !b?.cama || casaDe(a) === casaDe(b)) continue;
    for (const [queda, va] of [[a, b], [b, a]] as const) {
      const lugar = casaDe(queda)?.find((c) => { const quien = gente.find((d) => igual(d.cama, c)); return !igual(c, queda.cama) && (!quien || !pegado(quien)); });
      if (!lugar) continue;
      const estaba = gente.find((d) => igual(d.cama, lugar));
      if (estaba) estaba.cama = va.cama;
      va.cama = lugar;
      break;
    }
  }
}

/* ---- Recuerdos ---- */
export function recordar(g: DatosLazos, r: Omit<Recuerdo, 'dicho'>): void {
  // Lo mismo otra vez refresca el recuerdo, no suma otro.
  g.recuerdos = g.recuerdos.filter((x) => !(x.quien === r.quien && x.pueblo === r.pueblo && x.tipo === r.tipo && x.que === r.que));
  g.recuerdos.push({ ...r, dicho: 0 });
  if (g.recuerdos.length > MAX_RECUERDOS) g.recuerdos.shift();
}
export const olvidar = (g: DatosLazos, quien: number, tipo: Hecho): void => { g.recuerdos = g.recuerdos.filter((r) => r.quien !== quien || r.tipo !== tipo); };
export const hace = (dias: number): string => (dias <= 0 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`);
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const FRASES: Record<Hecho, (que: string, cuando: string) => string> = {
  regalo: (q, c) => `Me acuerdo de lo que me regalaste ${c}: ${q}. Lo cuento cada vez que puedo.`,
  ayuda: (q, c) => `No me olvido de que ${c} me diste una mano: ${q}.`,
  casa: () => 'Duermo bajo un techo que levantaste vos. Eso no se olvida.',
  obra: (q, c) => `${mayus(c)} pusiste algo cerca de la plaza: ${q}. El pueblo quedó más lindo.`,
  promesa: (q, c) => `Lo prometiste y lo cumpliste: ${q}. Fue ${c}, y todavía lo comento.`,
  falla: (q, c) => `Quedó en la nada lo que me prometiste ${c}: ${q}. Ya se me va a pasar.`,
  paces: (q) => `Si ${q} y yo nos volvimos a hablar, es por vos.`,
  boda: (q) => `Cada vez que miro a ${q} me acuerdo del anillo que nos trajiste.`,
  defensa: (q, c) => `${mayus(c)} espantaste ${q} que rondaba las casas. Esa noche dormimos en paz.`,
  rotura: (_, c) => `${mayus(c)} me dejaste sin cama. Todavía me duele la espalda.`,
  fiesta: (_, c) => `¡Qué fiesta la de ${c}! Todavía me duelen los pies de bailar.`,
  viaje: (q, c) => `¿Te acordás de cuando viajamos juntos? Fue ${c}. ${q}`,
};
/** Algo que recuerda de quien juega, sin repetir el mismo día. Lo más reciente y lo que nadie mencionó sale primero. */
export function evocar(g: DatosLazos, d: Datos, pueblo: number, dia: number): string | undefined {
  const l = g.recuerdos.filter((r) => (r.quien === d.id || (r.quien === null && r.pueblo === pueblo)) && r.dicho !== dia);
  if (!l.length) return undefined;
  const peso = (r: Recuerdo) => (r.dicho ? 0 : 20) + (r.quien === null ? 0 : 6) + (r.tipo === 'falla' ? 8 : 0) - (dia - r.dia) - (r.dicho ? Math.max(0, 6 - (dia - r.dicho)) * 4 : 0);
  const r = l.reduce((x, y) => (peso(y) > peso(x) ? y : x));
  // Lo que ya se dijo hace poco no se repite, aunque no haya otra cosa.
  if (r.dicho && dia - r.dicho < 4) return undefined;
  // Lo que recuerda todo el pueblo lo cuenta una sola persona por día.
  r.dicho = dia;
  return FRASES[r.tipo](r.que, hace(dia - r.dia));
}

/* ---- Pedidos ---- */
/** ¿Lo que lo hizo pedir sigue pasando? */
export function sigue(g: DatosLazos, p: Pedido, s: Situacion): boolean {
  const d = s.gente.find((x) => x.id === p.de), c = p.con === null ? null : s.gente.find((x) => x.id === p.con), l = c && buscar(g, p.de, c.id);
  if (!d || (p.con !== null && !c)) return false;
  switch (p.tipo) {
    case 'cama': return !d.cama;
    case 'comida': return s.porciones < p.pide.porciones!;
    case 'material': return s.hayAlmacen && !!d.puesto && !alcanza(s.deposito, p.pide);
    case 'puesto': return s.hayAlmacen && !d.puesto;
    case 'paces': return l?.estado === 'pelea';
    case 'anillo': return l?.estado === 'novios';
    case 'juntos': return l?.estado === 'casados' && !s.mismaCasa(d, c!);
    case 'luz': return !!d.cama && s.oscura(d);
    case 'detalle': return !!l && l.estado !== 'pelea';
  }
}
/** ¿Se hizo lo que pedía? Vale para los que se notan en el pueblo. */
export function logrado(p: Pedido, s: Situacion): boolean {
  const d = s.gente.find((x) => x.id === p.de), c = s.gente.find((x) => x.id === p.con);
  if (!d) return false;
  switch (p.tipo) {
    case 'cama': return !!d.cama;
    case 'comida': return s.porciones >= p.pide.porciones!;
    case 'material': return alcanza(s.deposito, p.pide);
    case 'puesto': return !!d.puesto;
    case 'juntos': return !!c && s.mismaCasa(d, c);
    case 'luz': return !!d.cama && !s.oscura(d);
    default: return false;
  }
}
/** Los que se cumplen solos cuando cambia el pueblo; en los demás hay que llevarle algo a alguien. */
export const seNota = (t: TipoPedido): boolean => t !== 'paces' && t !== 'anillo' && t !== 'detalle';

/** Lo que alguien pediría hoy, según lo que le pasa. Primero lo más urgente. */
export function motivos(g: DatosLazos, s: Situacion, anillo: string): Omit<Pedido, 'id' | 'dia' | 'prometido'>[] {
  const l: Omit<Pedido, 'id' | 'dia' | 'prometido'>[] = [], { pueblo } = s, grandes = s.gente.filter((d) => d.edad === undefined), chico = (d: Datos) => d.edad !== undefined;
  const sumar = (tipo: TipoPedido, d: Datos, pide: Cosas = {}, con: number | null = null) => { l.push({ pueblo, de: d.id, tipo, con, pide }); };
  for (const d of s.gente) if (!d.cama) sumar('cama', d);
  const cocina = grandes.find((d) => d.oficio === 'cocina') ?? grandes[0];
  if (s.hambre && cocina) sumar('comida', cocina, { porciones: s.gente.length * 2 });
  for (const x of g.lazos.filter((y) => y.estado !== 'nada')) {
    const a = s.gente.find((d) => d.id === x.a), b = s.gente.find((d) => d.id === x.b);
    if (!a || !b) continue;
    // Da el primer paso siempre la misma persona en cada pelea.
    const [de, con] = (x.dia + x.a) % 2 ? [a, b] : [b, a];
    if (x.estado === 'pelea') sumar('paces', de, { [s.gusto(con)]: 1 }, con.id);
    else if (x.estado === 'novios') sumar('anillo', de, { [anillo]: 1 }, con.id);
    else if (a.cama && b.cama && !s.mismaCasa(a, b)) sumar('juntos', de, {}, con.id);
  }
  for (const d of grandes) {
    const falta = s.material(d);
    if (falta) sumar('material', d, Object.fromEntries(Object.entries(falta).map(([id, k]) => [id, k * 5])));
    if (s.hayAlmacen && !d.puesto) sumar('puesto', d);
  }
  for (const d of grandes) if (d.cama && s.oscura(d)) sumar('luz', d);
  for (const x of g.lazos) {
    const a = s.gente.find((d) => d.id === x.a), b = s.gente.find((d) => d.id === x.b);
    if (!a || !b || x.estado !== 'nada' || x.puntos < AMIGOS || (chico(a) && chico(b))) continue;
    const [de, con] = (s.dia + x.a) % 2 && !chico(a) ? [a, b] : chico(b) ? [a, b] : [b, a];
    sumar('detalle', de, { [s.gusto(con)]: 1 }, con.id);
  }
  return l;
}
/** Saca los pedidos que ya no van y suma nuevos. Devuelve las promesas que se vencieron. */
export function renovar(g: DatosLazos, s: Situacion, anillo: string, nuevos: number, azar: () => number): Pedido[] {
  const rotas: Pedido[] = [];
  g.pedidos = g.pedidos.filter((p) => {
    if (p.pueblo !== s.pueblo) return true;
    if (!sigue(g, p, s)) return false;
    if (s.dia - p.dia < (p.prometido ? PLAZO : ESPERA)) return true;
    if (p.prometido) rotas.push(p);
    return false;
  });
  const mios = () => g.pedidos.filter((p) => p.pueblo === s.pueblo);
  for (const m of motivos(g, s, anillo)) {
    if (nuevos <= 0 || mios().length >= MAX_PEDIDOS) break;
    if (mios().some((p) => p.de === m.de || (p.tipo === m.tipo && (m.tipo === 'detalle' || m.tipo === 'luz')))) continue;
    // A quien recién le fallaron no vuelve a pedir enseguida lo mismo.
    if (rotas.some((p) => p.de === m.de) || g.recuerdos.some((r) => r.quien === m.de && r.tipo === 'falla' && s.dia - r.dia < 2)) continue;
    if (m.tipo === 'detalle' && azar() > 0.4) continue;
    g.pedidos.push({ ...m, id: g.proximo++, dia: s.dia, prometido: false });
    nuevos--;
  }
  return rotas;
}

/** Quienes ya vivían juntos antes de que esto existiera se conocen de hace rato. No cuenta noticias. */
export function madurar(g: DatosLazos, s: Situacion, dias: number, azar: () => number): void {
  for (let k = dias; k > 0; k--) amanecer(g, { ...s, dia: s.dia - k, hambre: false }, azar);
}

/** Lee lo guardado; en una partida de antes no había nada. */
export function leerLazos(d: unknown, existe: (id: string) => boolean): DatosLazos {
  const g: DatosLazos = { ...lazosNuevos(), ...(d as Partial<DatosLazos> | undefined) };
  // Lo que nombraba un paquete que ya no está no se puede cumplir.
  g.pedidos = g.pedidos.filter((p) => p.tipo === 'comida' || Object.keys(p.pide).every(existe));
  return g;
}
