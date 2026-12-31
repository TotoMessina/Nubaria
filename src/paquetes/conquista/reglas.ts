import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import type { Cual, Reino } from '../cosido/dominios';
import { leerPropio, type Propio } from './propio';
import { amigoDe, rivalDe } from '../senores/reglas';
import { CAPITAL, type Tablero, type Zona, zona } from './tablero';

/** Cómo juega cada reino. `empuje`: las ganas de atacar; `ventaja`: la gente de más que quiere antes de animarse; `trata`: cuánto le gusta pactar; `junta`: la gente que suma por día. */
export interface Caracter { empuje: number; ventaja: number; trata: number; junta: number; dice: string }
export const CARACTER: Readonly<Partial<Record<Reino, Caracter>>> = {
  corona: { empuje: 0.5, ventaja: 2, trata: 0.5, junta: 3, dice: 'Avanza cuando se lo piden y cuida lo suyo' },
  voltaje: { empuje: 0.6, ventaja: 3, trata: 0.3, junta: 3, dice: 'Saca la cuenta antes de moverse' },
  canon: { empuje: 0.7, ventaja: 1, trata: 0.3, junta: 3, dice: 'Primero va, después pregunta' },
  selva: { empuje: 0.35, ventaja: 1, trata: 0.35, junta: 4, dice: 'Crece despacio y no afloja' },
  noche: { empuje: 0.55, ventaja: 4, trata: 0.2, junta: 3, dice: 'Espera a que alguien se descuide' },
  escarcha: { empuje: 0.75, ventaja: 1, trata: 0.35, junta: 3, dice: 'Avanza cantando y no sabe parar' },
  palmares: { empuje: 0.45, ventaja: 2, trata: 0.75, junta: 3, dice: 'Prefiere un buen trato, salvo que haya un buen botín' },
  tinta: { empuje: 0.6, ventaja: 0, trata: 0.4, junta: 3, dice: 'Nadie sabe qué va a dibujar mañana' },
  umbria: { empuje: 0.3, ventaja: 2, trata: 0.4, junta: 4, dice: 'Aguanta callada, y un día está en todas partes' },
  prisma: { empuje: 0.45, ventaja: 2, trata: 0.65, junta: 3, dice: 'Consulta los astros y después firma algo' },
  cerezo: { empuje: 0.35, ventaja: 2, trata: 0.8, junta: 3, dice: 'Invita a tomar el té antes que a pelear' },
  brasa: { empuje: 0.75, ventaja: 2, trata: 0.2, junta: 3, dice: 'Golpea primero' },
};
/** Gente que entra en una comarca, y con la que empieza cada una. */
export const LLENA = 12, EMPIEZA = [2, 2, 2, 2, 4] as const;
/** Reinos que se mueven cada mañana, como mucho. */
export const MUEVEN = 3;
/** Días que dura cada clase de trato. */
export const DURA = { amigos: 14, liga: 8, respiro: 5, alzados: 6, mesa: 10, campana: 9 } as const;
/** Con cuántas comarcas los demás empiezan a juntarse en contra. */
export const GRANDE = 13;
/** Con este ánimo, un vasallo se levanta. */
export const HARTO = 100;
/** Lo que suma quien juega: gente por refuerzo y ánimo por apoyar a un vasallo. */
export const REFUERZO = { cuesta: 30, gente: 4, vale: 5 } as const, APOYO = { cuesta: 30, animo: 25, vale: 6 } as const;

export interface Guardado {
  /** Se pone en marcha cuando se conoce a un primer señor. */
  empezada: boolean;
  dia: number;
  zonas: Record<string, { de: Reino; gente: number }>;
  vasallos: Partial<Record<Reino, { de: Reino; animo: number }>>;
  /** Días que le quedan a cada trato, por pareja. */
  pactos: Record<string, number>;
  /** Contra quién viene cada uno: mientras le va bien, insiste. */
  campanas: Partial<Record<Reino, { contra: Reino; dias: number }>>;
  /** Lo de esta mañana, y lo de los días de antes. */
  parte: string[];
  antes: { dia: number; que: string }[];
  /** Lo que se comenta por la calle: lo de hoy y lo de ayer. */
  frescos: Fresco[];
  /** Días que le quedan de revuelo a cada comarca donde se peleó. */
  calor: Record<string, number>;
  /** Quién mandaba en cada comarca la última vez que se pasó por ahí. */
  sabe: Record<string, Reino>;
  /** No quiere el aviso de la mañana. */
  calla: boolean;
  /** Con quién ya se hizo algo hoy. */
  hoy: Reino[];
  /** El reino de quien juega, o null si todavía no fundó ninguno. */
  propio: Propio | null;
}
export const parDe = (a: Reino, b: Reino): string => [a, b].sort().join('+');
export function nuevo(t: Tablero): Guardado {
  const pactos: Record<string, number> = {};
  for (const d of t.reinos) { const a = amigoDe(d); if (a && t.reinos.includes(a)) pactos[parDe(d, a)] = DURA.amigos; }
  return { empezada: false, dia: 0, zonas: Object.fromEntries(t.zonas.map((z) => [z.id, { de: z.de, gente: EMPIEZA[z.k]! }])), vasallos: {}, pactos, campanas: {}, parte: [], antes: [], frescos: [], calor: {}, sabe: {}, calla: false, hoy: [], propio: null };
}
const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n)), numero = (v: unknown, s: number) => (typeof v === 'number' && Number.isFinite(v) ? v : s);
/** Lee lo guardado. Lo que falte o no tenga sentido vuelve a como empieza. */
export function leer(d: unknown, t: Tablero): Guardado {
  const n = nuevo(t), x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, propio = leerPropio(x.propio, t), es = (q: unknown): q is Reino => (q === 'propio' ? !!propio : t.reinos.includes(q as Cual));
  n.propio = propio;
  for (const { id } of t.zonas) { const z = x.zonas?.[id]; if (z && es(z.de)) n.zonas[id] = { de: z.de, gente: entre(Math.round(numero(z.gente, 1)), 1, LLENA) }; }
  for (const q of t.reinos) { const v = x.vasallos?.[q]; if (v && es(v.de) && v.de !== q) n.vasallos[q] = { de: v.de, animo: entre(numero(v.animo, 0), 0, HARTO) }; }
  // Un vasallo no manda sobre nadie ni tiene comarcas, y todo reino libre está en su capital.
  for (const q of t.reinos) { const v = n.vasallos[q]; if (v && n.vasallos[v.de]) delete n.vasallos[q]; }
  for (const { id } of t.zonas) { const z = n.zonas[id]!, v = n.vasallos[z.de]; if (v) z.de = v.de; }
  for (const q of t.reinos) n.zonas[zona(q, CAPITAL)]!.de = n.vasallos[q]?.de ?? q;
  if (x.pactos && typeof x.pactos === 'object') { n.pactos = {}; for (const [k, v] of Object.entries(x.pactos)) { const [a, b] = k.split('+'); if (es(a) && es(b) && a < b && numero(v, 0) > 0) n.pactos[k] = v; } }
  for (const q of t.reinos) { const c = x.campanas?.[q]; if (c && es(c.contra) && numero(c.dias, 0) > 0) n.campanas[q] = { contra: c.contra, dias: c.dias }; }
  if (x.calor && typeof x.calor === 'object') for (const [k, v] of Object.entries(x.calor)) if (t.de.has(k) && numero(v, 0) > 0) n.calor[k] = Math.min(REVUELO, v);
  if (x.sabe && typeof x.sabe === 'object') for (const [k, v] of Object.entries(x.sabe)) if (t.de.has(k) && es(v)) n.sabe[k] = v;
  if (Array.isArray(x.frescos)) n.frescos = (x.frescos as (Partial<Record<string, unknown>> | null)[]).filter((s) => !!s && Number.isFinite(s.dia) && es(s.quien) && es(s.a) && (['toma', 'aguanta', 'funda'].includes(s.que as string) ? t.de.has(s.zona as string) : s.que === 'domina' ? Array.isArray(s.sueltos) && s.sueltos.every(es) : s.que === 'liga' ? es(s.con) : ['alza', 'renueva', 'rompe', 'respiro'].includes(s.que as string))) as unknown as Fresco[];
  const textos = (l: unknown) => (Array.isArray(l) ? l.filter((q): q is string => typeof q === 'string') : []);
  return { ...n, empezada: !!x.empezada, dia: Math.max(0, numero(x.dia, 0)), parte: textos(x.parte), antes: Array.isArray(x.antes) ? x.antes.filter((q) => q && typeof q.que === 'string' && Number.isFinite(q.dia)).slice(0, RECUERDA) : [], calla: !!x.calla, hoy: Array.isArray(x.hoy) ? x.hoy.filter(es) : [] };
}
/** Renglones de días pasados que se guardan. */
export const RECUERDA = 16;
export type Fresco = Suceso & { dia: number };
/** Días que dura el revuelo donde se peleó, y lo que encarece las cosas ahí. */
export const REVUELO = 2, CARESTIA = 1.15;
/** Anota lo que pasó, para que se note en la calle. */
export function registrar(g: Guardado, l: readonly Suceso[]): void {
  g.frescos.push(...l.map((s) => ({ ...s, dia: g.dia })));
  for (const s of l) { const z = s.que === 'funda' ? null : 'zona' in s ? s.zona : s.que === 'domina' ? zona(s.a, CAPITAL) : s.que === 'alza' ? zona(s.quien, CAPITAL) : null; if (z) g.calor[z] = REVUELO; }
}
/** Un día más: se olvida lo de anteayer y se enfría donde ya no se pelea. */
export function enfriar(g: Guardado): void {
  g.frescos = g.frescos.filter((s) => g.dia - s.dia < 2);
  for (const k of Object.keys(g.calor)) if (--g.calor[k]! <= 0) delete g.calor[k];
}

export const tieneDe = (g: Guardado, d: Reino): string[] => Object.keys(g.zonas).filter((id) => g.zonas[id]!.de === d);
export const genteDe = (g: Guardado, d: Reino): number => tieneDe(g, d).reduce((n, id) => n + g.zonas[id]!.gente, 0);
export const vasallosDe = (g: Guardado, d: Reino): Reino[] => (Object.keys(g.vasallos) as Reino[]).filter((q) => g.vasallos[q]!.de === d);
export const libres = (g: Guardado, t: Tablero): Reino[] => t.reinos.filter((d) => !g.vasallos[d]);
/** Todos los que mandan en algo: los libres, y el de quien juega si tiene tierra. */
export const mandan = (g: Guardado, t: Tablero): Reino[] => [...(g.propio && tieneDe(g, 'propio').length ? (['propio'] as const) : []), ...libres(g, t)];
/** Una capital sólo se puede tomar cuando a su reino no le queda ninguna otra comarca de casa. */
export const expuesta = (g: Guardado, z: Zona): boolean => !z.capital || g.zonas[z.id]!.de !== z.de || [0, 1, 2, 3].every((k) => g.zonas[zona(z.de, k)]!.de !== z.de);

export type Suceso =
  | { que: 'toma'; quien: Reino; a: Reino; zona: string }
  | { que: 'aguanta'; quien: Reino; a: Reino; zona: string }
  | { que: 'funda'; quien: Reino; a: Reino; zona: string }
  | { que: 'domina'; quien: Reino; a: Reino; sueltos: Reino[] }
  | { que: 'alza'; quien: Reino; a: Reino }
  | { que: 'liga'; quien: Reino; con: Reino; a: Reino }
  | { que: 'renueva' | 'rompe' | 'respiro'; quien: Reino; a: Reino };
export interface Entorno { azar(): number; /** Quien juega los sentó a la mesa: entre ellos no pelean. */ tregua(a: Reino, b: Reino): boolean; /** Por esa comarca ya hay una batalla anunciada: nadie se adelanta. */ aparte?: string | null }
export const enPaz = (g: Guardado, a: Reino, b: Reino, e: Pick<Entorno, 'tregua'>): boolean => (g.pactos[parDe(a, b)] ?? 0) > 0 || e.tregua(a, b);

/** Los dados del TEG: hasta tres por lado, se comparan de mayor a menor y el empate es de quien defiende. Una capital con bastante gente tira uno más. */
export function pelear(ataca: number, defiende: number, capital: boolean, azar: () => number): { ataca: number; defiende: number } {
  let a = ataca, d = defiende;
  const tirar = (n: number) => Array.from({ length: n }, () => 1 + Math.floor(azar() * 6)).sort((x, y) => y - x);
  // Se vuelve a casa quien ya no tiene ventaja.
  while (a > 1 && d > 0 && a > d - 1) {
    const x = tirar(Math.min(3, a - 1)), y = tirar(Math.min(3, d) + Number(capital && d > 6)), n = Math.min(x.length, y.length, d);
    for (let i = 0; i < n; i++) if (x[i]! > y[i]!) d--; else a--;
  }
  return { ataca: Math.max(1, a), defiende: Math.max(0, d) };
}

/** Cambia de manos una comarca. Si era la capital, su reino pasa a ser vasallo; los que respondían a él quedan sueltos. */
function tomar(g: Guardado, z: Zona, quien: Reino, gente: number): Suceso[] {
  const era = g.zonas[z.id]!.de, l: Suceso[] = [{ que: 'toma', quien, a: era, zona: z.id }];
  g.zonas[z.id] = { de: quien, gente };
  // Quien le saca la capital a su señor se queda también con el vasallo.
  if (z.capital && g.vasallos[z.de]) g.vasallos[z.de]!.de = quien;
  if (!z.capital || era !== z.de) return l;
  const sueltos = vasallosDe(g, era);
  for (const s of sueltos) soltar(g, s);
  for (const id of tieneDe(g, era)) g.zonas[id]!.de = quien;
  for (const k of Object.keys(g.pactos)) if (k.split('+').includes(era)) delete g.pactos[k];
  g.vasallos[era] = { de: quien, animo: 0 };
  return [{ que: 'domina', quien, a: era, sueltos }];
}
/** Un vasallo se levanta: recupera su capital y las comarcas de casa que tenía su señor. */
function soltar(g: Guardado, d: Reino): Reino {
  const { de } = g.vasallos[d]!;
  delete g.vasallos[d];
  for (let k = 0; k <= CAPITAL; k++) { const z = g.zonas[zona(d, k)]!; if (z.de === de || k === CAPITAL) g.zonas[zona(d, k)] = { de: d, gente: k === CAPITAL ? 6 : 3 }; }
  g.pactos[parDe(d, de)] = DURA.alzados;
  return de;
}

/** Con quién se toca un reino, sin contar a los suyos. */
export const vecinosDe = (g: Guardado, t: Tablero, d: Reino): Reino[] => [...new Set(tieneDe(g, d).flatMap((id) => t.de.get(id)!.vecinas.map((v) => g.zonas[v]!.de)))].filter((q) => q !== d);

/** Una mañana en el tablero. Devuelve lo que pasó, en orden. */
export function amanecer(g: Guardado, t: Tablero, e: Entorno): Suceso[] {
  const { azar } = e, l: Suceso[] = [], mezcla = <T>(q: readonly T[]): T[] => q.map((x) => [azar(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  g.dia++; g.hoy = [];
  const cuantas = (d: Reino) => tieneDe(g, d).length;

  /* Los tratos se gastan. Los amigos de siempre suelen renovar. */
  for (const k of Object.keys(g.pactos)) {
    if (--g.pactos[k]! > 0) continue;
    delete g.pactos[k];
    const [a, b] = k.split('+') as [Reino, Reino];
    if (amigoDe(a) !== b) continue;
    if (azar() < 0.55 + (CARACTER[a]!.trata + CARACTER[b]!.trata) * 0.3) { g.pactos[k] = DURA.amigos; l.push({ que: 'renueva', quien: a, a: b }); } else l.push({ que: 'rompe', quien: a, a: b });
  }

  for (const d of Object.keys(g.campanas) as Reino[]) if (--g.campanas[d]!.dias <= 0) delete g.campanas[d];

  /* Los vasallos juntan ánimo, y más si su señor tiene las manos llenas. */
  for (const d of mezcla(Object.keys(g.vasallos) as Reino[])) {
    const v = g.vasallos[d];
    if (!v) continue;
    v.animo = Math.min(HARTO, v.animo + 1.5 + azar() * 2.5 + Math.min(v.de === 'propio' ? 4 : Infinity, Math.max(0, cuantas(v.de) - 10) * 0.7));
    if (v.animo >= HARTO) l.push({ que: 'alza', quien: d, a: soltar(g, d) });
  }

  /* Se juntan contra quien creció demasiado. */
  const [mayor] = mandan(g, t).sort((a, b) => cuantas(b) - cuantas(a));
  if (mayor && cuantas(mayor) >= GRANDE) {
    const teme = mezcla(vecinosDe(g, t, mayor).filter((q) => q !== 'propio')), par = teme.flatMap((a, i) => teme.slice(i + 1).map((b) => [a, b] as const)).find(([a, b]) => !enPaz(g, a, b, e) && azar() < (CARACTER[a]!.trata + CARACTER[b]!.trata) * 0.5);
    if (par) { g.pactos[parDe(...par)] = DURA.liga; delete g.pactos[parDe(par[0], mayor)]; delete g.pactos[parDe(par[1], mayor)]; l.push({ que: 'liga', quien: par[0], con: par[1], a: mayor }); }
  }

  /** Lo que un reino podría atacar: desde dónde, a dónde, y cuánto le conviene. */
  const blancos = (d: Reino) => tieneDe(g, d).flatMap((id) => t.de.get(id)!.vecinas.flatMap((v) => {
    const z = t.de.get(v)!, { de, gente } = g.zonas[v]!;
    // A quien juega no le sacan nada sin avisar: por lo suyo se anuncia una batalla.
    if (de === d || de === 'propio' || v === e.aparte || enPaz(g, d, de, e) || !expuesta(g, z)) return [];
    const suyas = [0, 1, 2, 3].filter((k) => g.zonas[zona(z.de, k)]!.de === d).length;
    return [{ desde: id, a: z, saca: g.zonas[id]!.gente - 1 - gente, vale: (g.zonas[id]!.gente - gente) * 0.6 + (rivalDe(d) === de ? 1.5 : 0) + (g.campanas[d]?.contra === de ? 6 : 0) + (z.de === d ? 1 : 0) + (z.capital ? 9 : suyas * 2) + (de === mayor && cuantas(de) >= GRANDE ? 1.5 : 0) + azar() * 3 }];
  })).sort((p, q) => q.vale - p.vale);

  let mueven = 0;
  for (const d of mezcla(libres(g, t))) {
    if (g.vasallos[d]) continue;
    const c = CARACTER[d]!, tiene = tieneDe(g, d), poner = (id: string, n: number): number => { const z = g.zonas[id]!, entra = Math.min(n, LLENA - z.gente); z.gente += entra; return n - entra; };
    const orilla = (id: string) => t.de.get(id)!.vecinas.some((v) => g.zonas[v]!.de !== d && !enPaz(g, d, g.zonas[v]!.de, e)), bordes = tiene.filter(orilla), peligro = (id: string) => t.de.get(id)!.vecinas.reduce((n, v) => n + (g.zonas[v]!.de !== d && !enPaz(g, d, g.zonas[v]!.de, e) ? g.zonas[v]!.gente : 0), 0) - g.zonas[id]!.gente * 1.5;
    const [meta] = blancos(d), sale = azar() < c.empuje + (g.campanas[d] ? 0.25 : 0) && mueven < MUEVEN;
    /* Junta gente: más con más comarcas y con vasallos, menos si le quedan pocas. */
    let nuevos = Math.max(0, Math.min(Math.max(1, Math.round(c.junta * Math.min(2, (tiene.length - 0.5) / 4.5))) + vasallosDe(g, d).length, tiene.length * 4 + 8 - genteDe(g, d)));
    /* Los de adentro van a la frontera. */
    for (const id of tiene) if (!bordes.includes(id) && bordes.length) { const z = g.zonas[id]!, deja = t.de.get(id)!.capital ? 3 : 1; if (z.gente > deja) { nuevos += z.gente - deja; z.gente = deja; } }
    if (sale && meta) nuevos = poner(meta.desde, Math.ceil(nuevos * 0.7));
    for (const id of [...(bordes.length ? bordes : tiene)].sort((a, b) => peligro(b) - peligro(a))) { if (!nuevos) break; nuevos = poner(id, Math.min(nuevos, 3)); }
    if (!sale || !meta || g.zonas[meta.desde]!.gente - 1 < g.zonas[meta.a.id]!.gente + c.ventaja) continue;
    mueven++;
    const desde = g.zonas[meta.desde]!, a = g.zonas[meta.a.id]!, era = a.de, q = pelear(desde.gente, a.gente, meta.a.capital, azar);
    desde.gente = q.ataca;
    if (q.defiende) { a.gente = q.defiende; l.push({ que: 'aguanta', quien: d, a: era, zona: meta.a.id }); continue; }
    const pasan = Math.max(1, Math.floor(q.ataca * 0.6));
    desde.gente = Math.max(1, q.ataca - pasan);
    l.push(...tomar(g, meta.a, d, pasan));
    if (g.vasallos[era]) delete g.campanas[d]; else g.campanas[d] = { contra: era, dias: DURA.campana };
    /* Quien quedó muy chico pide un respiro. */
    if (!g.vasallos[era] && cuantas(era) <= 2 && azar() < c.trata) { g.pactos[parDe(d, era)] = DURA.respiro; l.push({ que: 'respiro', quien: era, a: d }); }
  }
  return l;
}

/** Una batalla de frontera también mueve el tablero: quien gana se queda con la comarca más cercana de quien pierde. Nunca con la capital. */
export function batalla(g: Guardado, t: Tablero, gana: Reino, pierde: Reino): Suceso[] {
  if (g.vasallos[gana] || g.vasallos[pierde] || !t.reinos.includes(gana as Cual) || !t.reinos.includes(pierde as Cual)) return [];
  const [z] = tieneDe(g, pierde).map((id) => t.de.get(id)!).filter((q) => !q.capital && q.vecinas.some((v) => g.zonas[v]!.de === gana)).sort((a, b) => Number(b.de === gana) - Number(a.de === gana) || g.zonas[a.id]!.gente - g.zonas[b.id]!.gente);
  if (z) return tomar(g, z, gana, 3);
  reforzar(g, t, gana, 3);
  return [];
}
/** Por qué comarcas puede ir un reino, de la que más le conviene a la que menos. */
export function objetivos(g: Guardado, t: Tablero, d: Reino, e: Pick<Entorno, 'tregua'>): Zona[] {
  if (g.vasallos[d] || (d !== 'propio' && !t.reinos.includes(d))) return [];
  const vale = (z: Zona) => { const { de, gente } = g.zonas[z.id]!; return (z.capital ? 9 : 0) + (g.campanas[d]?.contra === de ? 6 : 0) + (rivalDe(d) === de ? 2 : 0) + (z.de === d ? 2 : 0) - gente * 0.4; };
  // La última comarca de quien juega no se la saca nadie.
  const ultima = tieneDe(g, 'propio').length < 2;
  return [...new Set(tieneDe(g, d).flatMap((id) => t.de.get(id)!.vecinas))].map((id) => t.de.get(id)!).filter((z) => { const { de } = g.zonas[z.id]!; return de !== d && !(ultima && de === 'propio') && !enPaz(g, d, de, e) && expuesta(g, z); }).sort((a, b) => vale(b) - vale(a));
}
/** Cómo terminó la batalla por una comarca. Si quien defiende aguantó, el otro pierde gente. */
export function resolver(g: Guardado, t: Tablero, ataca: Reino, id: string, gana: boolean): Suceso[] {
  const z = t.de.get(id)!, era = g.zonas[id]!.de;
  if (era === ataca) return [];
  if (gana) { const l = tomar(g, z, ataca, 4); if (g.vasallos[era]) delete g.campanas[ataca]; else g.campanas[ataca] = { contra: era, dias: DURA.campana }; return l; }
  const [desde] = z.vecinas.filter((v) => g.zonas[v]!.de === ataca).sort((a, b) => g.zonas[b]!.gente - g.zonas[a]!.gente);
  if (desde) g.zonas[desde]!.gente = Math.max(1, g.zonas[desde]!.gente - 3);
  g.zonas[id]!.gente = Math.min(LLENA, g.zonas[id]!.gente + 1);
  return [{ que: 'aguanta', quien: ataca, a: era, zona: id }];
}
/** Suma gente donde más falta. Devuelve dónde quedó, o null si no entra más. */
export function reforzar(g: Guardado, t: Tablero, d: Reino, gente: number): string | null {
  const deOtros = (id: string) => t.de.get(id)!.vecinas.filter((v) => g.zonas[v]!.de !== d).reduce((n, v) => n + g.zonas[v]!.gente, 0), [id] = tieneDe(g, d).filter((q) => g.zonas[q]!.gente < LLENA).sort((a, b) => deOtros(b) - g.zonas[b]!.gente * 2 - deOtros(a) + g.zonas[a]!.gente * 2);
  if (!id) return null;
  g.zonas[id]!.gente = Math.min(LLENA, g.zonas[id]!.gente + gente);
  return id;
}
/** Le da coraje a un vasallo. Devuelve contra quién se levantó, o null si todavía no. */
export function apoyar(g: Guardado, d: Reino): Reino | null {
  const v = g.vasallos[d];
  if (!v) return null;
  v.animo += APOYO.animo;
  return v.animo >= HARTO ? soltar(g, d) : null;
}

/** Una comarca por la que se puede pelear, y por dónde queda. */
export interface Objetivo { zona: string; nombre: string; capital: boolean; /** De qué reino es la tierra. */ casa: Cual; /** Quién la tiene. */ dueno: Reino; donde: [number, number] }
/** Lo que comparte con otros paquetes, en `juego.datos.conquista`. */
export interface ConquistaViva {
  /** A quién responde un reino, o null si es libre. */
  senor(d: Reino): Reino | null;
  /** De 0 a 1: la parte de la gente de los dos que es de `a`. */
  fuerza(a: Reino, b: Reino, zona?: string): number;
  /** Qué comarca es ese punto, o null en La Costura y en las orillas. */
  en(x: number, z: number): { id: string; nombre: string; casa: Cual; dueno: Reino; /** Se peleó hace poco. */ caliente: boolean } | null;
  /** Si para ir derecho de un lugar a otro hay que cruzar una comarca donde se pelea, cómo se llama. */
  peligro(a: Readonly<Vec3>, b: Readonly<Vec3>): string | null;
  /** Lo que comentaría alguien de ahí sobre la guerra. */
  rumor(x: number, z: number): string | null;
  /** Terminó una batalla de frontera. Devuelve lo que cambió en el tablero, contado. */
  batalla(gana: Reino, pierde: Reino): string;
  /** Por dónde puede ir ese reino, de lo que más le conviene a lo que menos. Vacío si es vasallo o si la guerra está quieta. */
  objetivos(d: Reino): Objetivo[];
  /** La pelea que más se viene, entre las que tienen a alguien conocido. */
  frente(): (Objetivo & { ataca: Reino }) | null;
  /** Abre el gobierno de una comarca propia. */
  gobernar(zona: string): void;
  /** Quien está por venir contra el reino de quien juega, o null si por ahora nadie. */
  amenaza(): (Objetivo & { ataca: Reino }) | null;
  /** Todavía tiene sentido que ese reino vaya por esa comarca. */
  sigue(ataca: Reino, defiende: Reino, zona: string): boolean;
  /** Guarda esa comarca para una batalla anunciada, o suelta la que había. */
  apartar(zona: string | null): void;
  /** Terminó una batalla por una comarca. Devuelve lo que cambió, contado. */
  resolver(ataca: Reino, zona: string, gana: boolean): string;
}
export const conquistaDe = (j: Juego): ConquistaViva | undefined => j.datos.conquista as ConquistaViva | undefined;
