import type { Cual } from '../necesidades/reglas';
import type { Conocido } from '../trato/index';

/** Algo que se hizo. `k` es cuánto, por ejemplo segundos planeando. */
export interface Hecho { que: string; cosa?: string; quien?: string; k?: number }

/* ---- Deseos ---- */
/** Lo que hace falta saber para que un deseo tenga sentido hoy. */
export interface Entorno { dia: number; nivel(cual: Cual): number; gente: readonly Conocido[]; nuevos: number; /** Todavía no tiene con qué planear. */ sinAla?: boolean; existe(id: string): boolean }
export interface DefDeseo {
  id: string;
  texto: string;
  /** Qué hecho lo cumple, de qué cosa si importa, y cuánto. */
  que: string;
  cosa?: string;
  cuanto: number;
  /** De 1 a 3: lo que cuesta y lo que da. */
  estrellas: number;
  /** La necesidad que ayuda: cuanto más baja esté, más se desea. */
  cual: Cual;
  /** A quién se le puede desear. Con esto, `{}` en el texto es su nombre. */
  a?(c: Conocido): boolean;
  /** Bloque que tiene que existir, y desde qué día aparece. */
  pide?: string;
  desde?: number;
  si?(e: Entorno): boolean;
}
const adulto = (c: Conocido) => !c.nino;
export const DESEOS: readonly DefDeseo[] = [
  { id: 'reir', texto: 'Hacer reír a {}', que: 'chiste', cuanto: 1, estrellas: 1, cual: 'compania', a: () => true },
  { id: 'elogio', texto: 'Decirle algo lindo a {}', que: 'elogio', cuanto: 1, estrellas: 1, cual: 'compania', a: () => true },
  { id: 'escuchar', texto: 'Preguntarle a {} cómo está', que: 'escuchar', cuanto: 1, estrellas: 1, cual: 'compania', a: () => true },
  { id: 'jugar', texto: 'Jugar con {}', que: 'jugar', cuanto: 1, estrellas: 1, cual: 'diversion', a: (c) => c.corazones >= 1 },
  { id: 'abrazo', texto: 'Darle un abrazo a {}', que: 'abrazo', cuanto: 1, estrellas: 2, cual: 'compania', a: (c) => c.corazones >= 2 },
  { id: 'beso', texto: 'Darle un beso a {}', que: 'beso', cuanto: 1, estrellas: 1, cual: 'compania', a: (c) => c.pareja && adulto(c) },
  { id: 'regalo', texto: 'Hacerle un regalo a {}', que: 'regalar', cuanto: 1, estrellas: 2, cual: 'compania', a: (c) => c.regalar },
  { id: 'conocer', texto: 'Conocer a alguien nuevo', que: 'conocer', cuanto: 1, estrellas: 2, cual: 'compania', si: (e) => e.nuevos > 0 },
  { id: 'mimo', texto: 'Acariciar a un animal', que: 'mimo', cuanto: 1, estrellas: 1, cual: 'compania' },
  { id: 'publico', texto: 'Tocar la guitarra para alguien', que: 'publico', cuanto: 1, estrellas: 2, cual: 'diversion', pide: 'necesidades:guitarra', si: (e) => e.gente.length > 0 },
  { id: 'rico', texto: 'Comer algo bien llenador', que: 'comer', cosa: 'mucho', cuanto: 1, estrellas: 2, cual: 'hambre' },
  { id: 'cocinar', texto: 'Cocinar algo', que: 'cocinar', cuanto: 1, estrellas: 2, cual: 'hambre', pide: 'muebles:hogar', desde: 2 },
  { id: 'cosechar', texto: 'Cosechar plantas', que: 'cosechar', cuanto: 5, estrellas: 1, cual: 'hambre' },
  { id: 'pescar', texto: 'Pescar algo', que: 'pescar', cuanto: 2, estrellas: 2, cual: 'diversion', pide: 'pesca:cana', desde: 2 },
  { id: 'planear', texto: 'Planear un buen rato', que: 'planear', cuanto: 20, estrellas: 1, cual: 'diversion', si: (e) => !e.sinAla },
  { id: 'nadar', texto: 'Nadar un rato', que: 'nadar', cuanto: 12, estrellas: 1, cual: 'higiene' },
  { id: 'tina', texto: 'Darte un baño en una tina', que: 'usar', cosa: 'tina', cuanto: 1, estrellas: 2, cual: 'higiene', pide: 'necesidades:tina', desde: 3 },
  { id: 'lavarse', texto: 'Lavarte en un lavamanos', que: 'usar', cosa: 'lavamanos', cuanto: 1, estrellas: 1, cual: 'higiene', pide: 'necesidades:lavamanos', desde: 2 },
  { id: 'sillon', texto: 'Descansar en un sillón', que: 'usar', cosa: 'sillon', cuanto: 1, estrellas: 1, cual: 'energia', pide: 'necesidades:sillon' },
  { id: 'partida', texto: 'Jugar una partida en la mesa de juegos', que: 'usar', cosa: 'tablero', cuanto: 1, estrellas: 1, cual: 'diversion', pide: 'necesidades:tablero' },
  { id: 'leer', texto: 'Leer un libro de un estante', que: 'usar', cosa: 'libro', cuanto: 1, estrellas: 1, cual: 'diversion', pide: 'muebles:estante', desde: 2 },
  { id: 'dormir', texto: 'Dormir toda la noche', que: 'dormir', cuanto: 1, estrellas: 1, cual: 'energia', pide: 'pueblo:cama', desde: 2 },
  { id: 'atardecer', texto: 'Mirar la puesta de sol al aire libre', que: 'atardecer', cuanto: 5, estrellas: 1, cual: 'energia' },
  { id: 'mueble', texto: 'Poner un mueble nuevo en casa', que: 'mueble', cuanto: 1, estrellas: 1, cual: 'diversion' },
  { id: 'visita', texto: 'Recibir una visita en tu casa', que: 'visita', cuanto: 1, estrellas: 2, cual: 'compania', pide: 'casa:libro', si: (e) => e.gente.some((c) => c.id.startsWith('pueblo:')) },
  { id: 'invitar', texto: 'Comer en casa con {}', que: 'comida', cuanto: 1, estrellas: 3, cual: 'compania', pide: 'casa:libro', desde: 2, a: (c) => c.id.startsWith('pueblo:') && c.corazones >= 1 && adulto(c) },
  { id: 'cita', texto: 'Salir con {}', que: 'cita', cuanto: 1, estrellas: 3, cual: 'compania', pide: 'casa:libro', desde: 2, a: (c) => c.id.startsWith('pueblo:') && c.pareja },
  { id: 'construir', texto: 'Construir con bloques', que: 'construir', cuanto: 25, estrellas: 1, cual: 'diversion' },
  { id: 'cofre', texto: 'Abrir un cofre perdido', que: 'cofre', cuanto: 1, estrellas: 2, cual: 'diversion', pide: 'cofres:cofre', desde: 2 },
  { id: 'cueva', texto: 'Encontrar el tesoro de una cueva', que: 'cueva', cuanto: 1, estrellas: 3, cual: 'diversion', pide: 'cuevas:cristal', desde: 4 },
  { id: 'vencer', texto: 'Vencer criaturas', que: 'vencer', cuanto: 3, estrellas: 2, cual: 'diversion', desde: 2 },
];
export const deseo = (id: string): DefDeseo | undefined => DESEOS.find((d) => d.id === id);

export interface Pedido { id: string; quien?: string; nombre?: string; van: number; listo?: boolean }
/** Deseos por día, estrellas de más por cumplirlos todos, y lo que cuesta cambiar uno o darse un gusto. */
export const POR_DIA = 3, REDONDO = 2, CAMBIAR = 1, GUSTO = 6;

/** Inventa deseos que se puedan cumplir hoy, distintos entre sí y de los que ya hubo. */
export function inventar(e: Entorno, cuantos: number, evitar: readonly Pedido[] = [], azar: () => number = Math.random): Pedido[] {
  const salen: Pedido[] = [], usados = new Set(evitar.map((p) => p.id)), personas = new Set(evitar.map((p) => p.quien));
  while (salen.length < cuantos) {
    const van = [...evitar.filter((p) => !p.listo), ...salen].map((p) => deseo(p.id)!);
    const l = DESEOS.flatMap((d) => {
      if (usados.has(d.id) || (d.desde ?? 1) > e.dia || (d.pide && !e.existe(d.pide)) || (d.si && !d.si(e))) return [];
      const quienes = d.a ? e.gente.filter(d.a).filter((c) => !personas.has(c.id)) : [];
      if (d.a && !quienes.length) return [];
      // Pesa lo que falta, y se evita que los tres pidan lo mismo.
      return [{ d, quienes, peso: (1 + ((100 - e.nivel(d.cual)) / 100) * 3) * 0.35 ** van.filter((x) => x.cual === d.cual).length }];
    });
    if (!l.length) break;
    let t = azar() * l.reduce((s, x) => s + x.peso, 0);
    const { d, quienes } = l.find((x) => (t -= x.peso) < 0) ?? l.at(-1)!, c = quienes[Math.floor(azar() * quienes.length)];
    usados.add(d.id);
    if (c) personas.add(c.id);
    salen.push({ id: d.id, van: 0, ...(c ? { quien: c.id, nombre: c.nombre } : {}) });
  }
  return salen;
}
export const textoDe = (p: Pedido): string => (deseo(p.id)?.texto ?? '').replace('{}', p.nombre ?? 'alguien');
/** Anota un hecho en un deseo. Devuelve true si recién se cumplió. */
export function avanzar(p: Pedido, h: Hecho): boolean {
  const d = deseo(p.id);
  if (!d || p.listo || h.que !== d.que || (d.cosa && h.cosa !== d.cosa) || (p.quien && h.quien !== p.quien)) return false;
  p.van = Math.min(d.cuanto, p.van + (h.k ?? 1));
  return p.van >= d.cuanto && (p.listo = true);
}

/* ---- Sueños ---- */
/** Lo que se hizo en toda la vida: cuántas veces, y cuántas cosas o personas distintas. */
export interface Vida { veces: Record<string, number>; distintos: Record<string, string[]> }
/** Lo que se mira del pueblo y de la gente, además de lo anotado. */
export interface Mundo { conocidos: number; amigos(corazones: number): number; vecinos: number; cerca: number; pareja: boolean; hijos: number }
const RECUERDA = 40;
/** Hechos en los que importa que sean distintos. */
const DISTINTOS: Record<string, 'cosa' | 'quien'> = { cocinar: 'cosa', mueble: 'cosa', publico: 'quien' };
export function anotar(v: Vida, h: Hecho): void {
  v.veces[h.que] = (v.veces[h.que] ?? 0) + (h.k ?? 1);
  if (h.cosa) { const k = `${h.que}:${h.cosa}`; if (h.que === 'usar') v.veces[k] = (v.veces[k] ?? 0) + 1; }
  const de = DISTINTOS[h.que], x = de && h[de];
  if (!x) return;
  const l = (v.distintos[h.que] ??= []);
  if (!l.includes(x) && l.length < RECUERDA) l.push(x);
}
export interface Etapa { texto: string; cuanto: number; mide(v: Vida, m: Mundo): number }
export interface Sueno { id: string; nombre: string; signo: string; detalle: string; premio: string; /** La barra que baja más lento para siempre. */ alivia?: Cual; corazon?: boolean; simpatia?: number; etapas: readonly Etapa[] }
const veces = (que: string) => (v: Vida) => Math.floor(v.veces[que] ?? 0), distintos = (que: string) => (v: Vida) => v.distintos[que]?.length ?? 0;
/** Lo que tarda en vaciarse la barra que alivia un sueño, y lo que da cada etapa. */
export const ALIVIO = 0.6, MONEDAS = [5, 10, 15, 40] as const, ESTRELLAS_ETAPA = 3, EXPERIENCIA_ETAPA = 20;
export const SUENOS: readonly Sueno[] = [
  { id: 'cocina', nombre: 'Gran cocina', signo: '🍲', detalle: 'Que nadie se levante de tu mesa con hambre.', premio: 'La comida te rinde mucho más', alivia: 'hambre', etapas: [
    { texto: 'Cosechar 15 plantas', cuanto: 15, mide: veces('cosechar') }, { texto: 'Cocinar 5 veces', cuanto: 5, mide: veces('cocinar') },
    { texto: 'Aprender 6 platos distintos', cuanto: 6, mide: distintos('cocinar') }, { texto: 'Cocinar 25 veces', cuanto: 25, mide: veces('cocinar') } ] },
  { id: 'comarca', nombre: 'Amistad de todos', signo: '🤝', detalle: 'Que en cada isla haya alguien que te espere.', premio: 'A la gente le caés mejor, y la soledad te pesa menos', alivia: 'compania', simpatia: 0.1, etapas: [
    { texto: 'Conocer a 5 personas', cuanto: 5, mide: (_, m) => m.conocidos }, { texto: 'Hacer reír 10 veces', cuanto: 10, mide: veces('chiste') },
    { texto: 'Tener 3 amistades de 3 corazones', cuanto: 3, mide: (_, m) => m.amigos(3) }, { texto: 'Llegar a 5 corazones con 2 personas', cuanto: 2, mide: (_, m) => m.amigos(5) } ] },
  { id: 'familia', nombre: 'Una familia', signo: '🏡', detalle: 'Una casa con risas y alguien con quien compartirla.', premio: 'Un corazón de vida más, para siempre', corazon: true, etapas: [
    { texto: 'Tener 2 vecinos en tu pueblo', cuanto: 2, mide: (_, m) => m.vecinos }, { texto: 'Llegar a 4 corazones con alguien de tu pueblo', cuanto: 4, mide: (_, m) => m.cerca },
    { texto: 'Formar una pareja', cuanto: 1, mide: (_, m) => Number(m.pareja) }, { texto: 'Agrandar la familia', cuanto: 1, mide: (_, m) => m.hijos } ] },
  { id: 'musica', nombre: 'Vida de músico', signo: '🎸', detalle: 'Que al pasar silben una canción tuya.', premio: 'Te aburrís mucho menos', alivia: 'diversion', etapas: [
    { texto: 'Tocar la guitarra 3 veces', cuanto: 3, mide: veces('usar:guitarra') }, { texto: 'Que te escuchen 3 personas distintas', cuanto: 3, mide: distintos('publico') },
    { texto: 'Tocar la guitarra 15 veces', cuanto: 15, mide: veces('usar:guitarra') }, { texto: 'Que te escuchen 8 personas distintas', cuanto: 8, mide: distintos('publico') } ] },
  { id: 'aventura', nombre: 'Gran aventura', signo: '🧭', detalle: 'Ver lo que hay detrás de cada nube.', premio: 'Te cansás mucho menos', alivia: 'energia', etapas: [
    { texto: 'Planear 90 segundos', cuanto: 90, mide: veces('planear') }, { texto: 'Abrir 5 cofres perdidos', cuanto: 5, mide: veces('cofre') },
    { texto: 'Encender 3 faros', cuanto: 3, mide: veces('faro') }, { texto: 'Encontrar el tesoro de 3 cuevas', cuanto: 3, mide: veces('cueva') } ] },
  { id: 'casa', nombre: 'La casa soñada', signo: '🛋️', detalle: 'Un lugar tuyo, hecho con tus manos.', premio: 'Te ensuciás mucho menos', alivia: 'higiene', etapas: [
    { texto: 'Colocar 100 bloques', cuanto: 100, mide: veces('construir') }, { texto: 'Poner 5 muebles distintos', cuanto: 5, mide: distintos('mueble') },
    { texto: 'Dormir 5 noches', cuanto: 5, mide: veces('dormir') }, { texto: 'Tener una casa hermosa', cuanto: 3, mide: veces('casa') } ] },
];
export const sueno = (id: string | null): Sueno | undefined => SUENOS.find((s) => s.id === id);

export interface Guardado { dia: number; hoy: Pedido[]; redondo: boolean; estrellas: number; vida: Vida; elegido: string | null; /** Etapas cumplidas de cada sueño. */ etapas: Record<string, number>; visto: boolean }
export const nuevo = (): Guardado => ({ dia: 1, hoy: [], redondo: false, estrellas: 0, vida: { veces: {}, distintos: {} }, elegido: null, etapas: {}, visto: false });
/** Arregla lo que venga de otra versión: los deseos y sueños que ya no existan se van. */
export function alDia(d: Partial<Guardado>): Guardado {
  const g = { ...nuevo(), ...d }, etapas = Object.fromEntries(SUENOS.filter((s) => g.etapas?.[s.id]).map((s) => [s.id, Math.min(s.etapas.length, g.etapas[s.id]!)]));
  return { ...g, hoy: (g.hoy ?? []).filter((p) => deseo(p.id)), vida: { veces: { ...g.vida?.veces }, distintos: { ...g.vida?.distintos } }, elegido: sueno(g.elegido)?.id ?? null, etapas };
}
export const completo = (g: Guardado, s: Sueno): boolean => (g.etapas[s.id] ?? 0) >= s.etapas.length;
/** Si la etapa en curso del sueño elegido ya está, pasa a la siguiente y la devuelve. */
export function progresar(g: Guardado, m: Mundo): { s: Sueno; etapa: number; fin: boolean } | null {
  const s = sueno(g.elegido);
  if (!s || completo(g, s)) return null;
  const etapa = g.etapas[s.id] ?? 0, e = s.etapas[etapa]!;
  if (e.mide(g.vida, m) < e.cuanto) return null;
  g.etapas[s.id] = etapa + 1;
  return { s, etapa, fin: completo(g, s) };
}
