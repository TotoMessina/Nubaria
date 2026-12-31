import type { Dotes } from '../../motor/dotes';
import type { Juego } from '../../motor/juego';
import type { Color, Dialogo, Vec3 } from '../../motor/tipos';
import { type Cual, DOMINIOS, type Reino } from '../cosido/dominios';

export const TODOS: readonly Cual[] = DOMINIOS.map((d) => d.id);
/** El reino de quien juega: lo llena la conquista al cargar. `viste`: de qué reino es la ropa de su gente. */
export const PROPIO: { nombre: string; color: Color; viste: Cual } = { nombre: 'Tu reino', color: '#ffd23f', viste: 'corona' };
/** De quién es la ropa con la que se ve la gente de ese reino. */
export const visteDe = (d: Reino): Cual => (d === 'propio' ? PROPIO.viste : d);
export const nombreDe = (d: Reino): string => d === 'propio' ? PROPIO.nombre : DOMINIOS.find((x) => x.id === d)!.nombre;
export const colorDe = (d: Reino): Color => d === 'propio' ? PROPIO.color : DOMINIOS.find((x) => x.id === d)!.color;
/** Para el medio de una frase: «La Corona» pasa a «la Corona». */
export const enFrase = (d: Reino): string => nombreDe(d).replace(/^La /, 'la ').replace(/^Mar /, 'el Mar ');
export const conDe = (d: Reino): string => (d === 'palmares' ? 'del Mar de los Palmares' : `de ${enFrase(d)}`);
export const aDe = (d: Reino): string => (d === 'palmares' ? 'al Mar de los Palmares' : `a ${enFrase(d)}`);

/** Dos parejas de amigos contra otras dos: La Corona y Escarcha con Voltaje y el cañón, y la selva y los Palmares con la noche y Tinta. Con trece dominios hay otra ronda igual: Umbría y Tierra Brasa con Valle Cerezo y Prisma. La Costura no toma partido. */
const PAREJAS: readonly (readonly [Cual, Cual])[] = [['corona', 'voltaje'], ['escarcha', 'canon'], ['selva', 'tinta'], ['palmares', 'noche'], ['umbria', 'cerezo'], ['brasa', 'prisma']];
const AMIGOS: readonly (readonly [Cual, Cual])[] = [['corona', 'escarcha'], ['voltaje', 'canon'], ['selva', 'palmares'], ['tinta', 'noche'], ['umbria', 'brasa'], ['cerezo', 'prisma']];
const otroDe = (l: typeof PAREJAS, d: Reino): Cual | null => { const p = l.find((x) => x.includes(d as Cual)); return p ? (p[0] === d ? p[1] : p[0]) : null; };
export const rivalDe = (d: Reino): Cual | null => otroDe(PAREJAS, d);
export const amigoDe = (d: Reino): Cual | null => otroDe(AMIGOS, d);
/** El nombre de una rivalidad, para anotar si hay tregua. */
export const parejaDe = (d: Cual): string | null => PAREJAS.find((x) => x.includes(d))?.join('-') ?? null;
export const RIVALIDADES: readonly { id: string; a: Cual; b: Cual }[] = PAREJAS.map(([a, b]) => ({ id: `${a}-${b}`, a, b }));

/** De −2 a 2 según los puntos; 3 es tener una alianza. */
export type Nivel = -2 | -1 | 0 | 1 | 2 | 3;
const DESDE = [-100, -49, -14, 20, 45] as const;
export const NIVELES = ['En la lista negra', 'Bajo la lupa', 'De paso', 'Con la puerta abierta', 'De confianza', 'Con alianza'] as const;
export const TRAE = ['Si te ven, te mandan una patrulla, y en sus tiendas pagás más', 'En sus tiendas te cobran más', '', 'En sus tiendas te cobran un poco menos', 'Te cobran menos, y ya se puede jurar una alianza', 'Tenés su don, su tributo de cada día y sus mejores precios'] as const;
export const CONFIANZA = DESDE[4], BIENVENIDO = DESDE[3], MAX = 100;

export interface Encargo {
  de: Cual;
  clase: 'traer' | 'carta' | 'pendon';
  /** Lo que hay que traer. */
  pide?: { id: string; cantidad: number };
  /** A quién se le lleva la carta, o en la frontera de quién se ata el pendón. */
  a?: Cual;
  punto?: Vec3;
  /** El pendón ya está atado: falta contarlo. */
  hecho?: true;
  paga: number;
}
export interface Guardado {
  dia: number;
  puntos: Record<Cual, number>;
  pactos: Cual[];
  treguas: string[];
  /** Con quién ya se habló. */
  conocidos: Cual[];
  /** Lo de hoy: quién ya pidió algo, quién ya dio su tributo y dónde ya salió la patrulla. */
  pidieron: Cual[];
  cobrados: Cual[];
  salieron: Cual[];
  encargo: Encargo | null;
  /** Dominios que ya abrieron su paso. */
  pasos: Cual[];
}
/** Cómo te miran al llegar. La selva y la noche desconfían de cualquiera. */
const EMPIEZAN: Record<Cual, number> = { costura: 20, corona: 8, escarcha: 8, voltaje: -5, canon: 0, selva: -18, noche: -18, palmares: 0, tinta: 0, umbria: -5, prisma: 5, cerezo: 8, brasa: 0 };
export const nuevo = (): Guardado => ({ dia: 0, puntos: { ...EMPIEZAN }, pactos: [], treguas: [], conocidos: [], pidieron: [], cobrados: [], salieron: [], encargo: null, pasos: [] });
const tope = (n: number): number => Math.max(-MAX, Math.min(MAX, n));
export function leer(d: unknown): Guardado {
  const n = nuevo(), x = (d && typeof d === 'object' ? d : {}) as Partial<Guardado>, lista = (l: unknown): Cual[] => (Array.isArray(l) ? [...new Set(l.filter((q): q is Cual => TODOS.includes(q as Cual)))] : []);
  for (const q of TODOS) { const p = x.puntos?.[q]; if (typeof p === 'number' && Number.isFinite(p)) n.puntos[q] = tope(p); }
  const e = x.encargo;
  return {
    dia: Number.isFinite(x.dia) ? x.dia! : 0, puntos: n.puntos, treguas: RIVALIDADES.map((p) => p.id).filter((id) => Array.isArray(x.treguas) && x.treguas.includes(id)),
    pactos: lista(x.pactos), conocidos: lista(x.conocidos), pidieron: lista(x.pidieron), cobrados: lista(x.cobrados), salieron: lista(x.salieron), pasos: lista(x.pasos),
    encargo: e && TODOS.includes(e.de) && ['traer', 'carta', 'pendon'].includes(e.clase) ? e : null,
  };
}

export const nivelDe = (g: Guardado, d: Cual): Nivel => (g.pactos.includes(d) ? 3 : ((DESDE.reduce((n, x, i) => (g.puntos[d] >= x ? i : n), 0) - 2) as Nivel));
export const comoDe = (n: Nivel): string => NIVELES[n + 2]!;
export const hayTregua = (g: Guardado, d: Cual): boolean => { const p = parejaDe(d); return !!p && g.treguas.includes(p); };
/** Lo que falta para que te tengan más confianza, o null si ya no hay más. */
export const siguiente = (g: Guardado, d: Cual): number | null => DESDE.find((x) => x > g.puntos[d]) ?? null;

/**
 * Cambia lo que piensa un señor. A su amigo le llega la mitad; a su rival, la mitad al revés si fue algo bueno.
 * Con una tregua, al rival no le molesta. Devuelve las alianzas que se cayeron por esto.
 */
export function mover(g: Guardado, d: Cual, n: number, corre = true): Cual[] {
  const suma = (x: Cual | null, k: number) => { if (x) g.puntos[x] = tope(g.puntos[x] + Math.trunc(k)); };
  suma(d, n);
  if (corre) { suma(amigoDe(d), n / 2); if (n > 0 && !hayTregua(g, d)) suma(rivalDe(d), -n / 2); }
  // Una alianza aguanta un mal rato, no que dejen de abrirte la puerta.
  const caen = g.pactos.filter((x) => g.puntos[x] < BIENVENIDO);
  g.pactos = g.pactos.filter((x) => !caen.includes(x));
  return caen;
}
/** Por qué no se puede jurar, o '' si se puede. */
export function trabaDe(g: Guardado, d: Cual): string {
  const rival = rivalDe(d);
  if (!rival) return 'No toma partido';
  if (g.pactos.includes(d)) return 'Ya hay una alianza';
  if (g.puntos[d] < CONFIANZA) return `Hace falta más confianza: ${g.puntos[d]} de ${CONFIANZA}`;
  if (g.pactos.includes(rival) && !hayTregua(g, d)) return `Tenés una alianza con su rival, ${enFrase(rival)}`;
  return '';
}
/** Lo que pesa jurar para el rival, y romper para quien confió. */
export const JURAR = 20, ROMPER = -60, TRAICION = -25, TRAIDO = 14, DEJAR = -4;
export function jurar(g: Guardado, d: Cual): boolean {
  if (trabaDe(g, d)) return false;
  g.pactos.push(d);
  mover(g, d, 10, false);
  const amigo = amigoDe(d), rival = rivalDe(d);
  if (amigo) mover(g, amigo, 8, false);
  if (rival && !hayTregua(g, d)) mover(g, rival, -JURAR, false);
  return true;
}
export function romper(g: Guardado, d: Cual): void { g.pactos = g.pactos.filter((x) => x !== d); mover(g, d, ROMPER); }
/** Una tregua se puede armar cuando los dos te abren la puerta. */
export const TREGUA = 60;
export const pueden = (g: Guardado, { id, a, b }: (typeof RIVALIDADES)[number]): boolean => !g.treguas.includes(id) && g.puntos[a] >= BIENVENIDO && g.puntos[b] >= BIENVENIDO;
export function pactarTregua(g: Guardado, p: (typeof RIVALIDADES)[number]): boolean {
  if (!pueden(g, p)) return false;
  g.treguas.push(p.id);
  mover(g, p.a, 10, false); mover(g, p.b, 10, false);
  return true;
}
/** Un día más: los enojos se pasan de a poco. */
export function amanecer(g: Guardado): void { g.dia++; g.pidieron = []; g.cobrados = []; g.salieron = []; for (const d of TODOS) if (g.puntos[d] < 0) g.puntos[d]++; }
/** Hacer las paces deja las cosas como si recién llegaras. */
export const PACES = -10;
export const pacesDe = (n: Nivel): number => (n === -2 ? 60 : 25);
/** Se enciende un faro: lo agradecen su dominio y sus amigos, y se abre el paso. */
export const FARO = 12;
export function abrirPaso(g: Guardado, d: Cual): boolean { if (g.pasos.includes(d)) return false; g.pasos.push(d); mover(g, d, FARO); return true; }

/** Parte del precio que se suma o se resta en las tiendas de un dominio. */
const PRECIO = [0.2, 0.1, 0, -0.03, -0.06, -0.1] as const;
export const precioCon = (n: number, nivel: Nivel): number => (n <= 0 ? n : Math.max(1, Math.round(n * (1 + PRECIO[nivel + 2]!))));

/** Lo que da cada alianza mientras dura. La Costura no hace alianzas. */
export const DONES: Readonly<Partial<Record<Cual, { nombre: string; que: string; da(d: Dotes): void }>>> = {
  corona: { nombre: 'Guardia alta', que: 'esquivás 8 de cada 100 golpes', da: (d) => { d.esquiva += 0.08; } },
  voltaje: { nombre: 'Pulso firme', que: 'picás un 15 % más rápido', da: (d) => { d.pica *= 1.15; } },
  canon: { nombre: 'Botas de andén', que: 'caminás un 6 % más rápido', da: (d) => { d.paso *= 1.06; } },
  selva: { nombre: 'Savia', que: 'la vida te vuelve un 35 % más rápido', da: (d) => { d.cura *= 1.35; } },
  noche: { nombre: 'Ojo de medianoche', que: '8 de cada 100 golpes tuyos pegan el doble', da: (d) => { d.certero += 0.08; } },
  escarcha: { nombre: 'Pie de montaña', que: 'las caídas te duelen un tercio menos', da: (d) => { d.caida *= 0.65; } },
  palmares: { nombre: 'Brazada larga', que: 'nadás un 25 % más rápido', da: (d) => { d.nado *= 1.25; } },
  tinta: { nombre: 'Buena letra', que: 'ganás un 15 % más de experiencia', da: (d) => { d.aprende *= 1.15; } },
  umbria: { nombre: 'Espora al viento', que: 'planeando bajás un 15 % más lento', da: (d) => { d.planeo *= 0.85; } },
  prisma: { nombre: 'Ojo de cristal', que: '12 de cada 100 minerales te dejan uno más', da: (d) => { d.veta += 0.12; } },
  cerezo: { nombre: 'Mano de jardín', que: '20 de cada 100 cosechas dan un fruto más', da: (d) => { d.cosecha += 0.2; } },
  brasa: { nombre: 'Buen temple', que: '10 de cada 100 veces, tu herramienta no se gasta', da: (d) => { d.cuida += 0.1; } },
};

/** Lo que comparte con otros paquetes, en `juego.datos.senores`. */
export interface SenoresVivos { nivel(d: Reino): Nivel; /** Lo que cuesta algo en la tienda donde se está. */ precio(n: number): number; puntos(d: Reino): number; tregua(d: Reino): boolean; /** Ya se habló con quien manda ahí. */ conoce(d: Reino): boolean; /** Cambia la confianza y lo cuenta. Sin `corre`, no les llega ni al amigo ni al rival. */ mover(d: Reino, n: number, corre?: boolean): void; /** Dónde está quien manda, o null si en este mundo no entró. */ sitio(d: Reino): Vec3 | null; /** Cómo se llama. */ nombre(d: Cual): string; /** Pasos abiertos, uno por faro encendido, y los que hay. */ pasos(): [abiertos: number, hay: number]; /** Todos los rivales quedan en tregua. */ pactar(): void }
/** Lo que otros paquetes suman a la charla con un señor. */
export const charlas = new Set<(j: Juego, d: Cual, nombre: string, volver: () => void) => Dialogo['opciones']>();
export const senoresDe = (j: Juego): SenoresVivos | undefined => j.datos.senoresVivos as SenoresVivos | undefined;
