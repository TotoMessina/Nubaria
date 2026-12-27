import { PRECIOS } from '../pueblo/economia';
import type { Tipo } from './catalogo';
import { gana, type Mia } from './cuentas';
import { conPuesto } from './empleados';

export type Clase = 'ratones' | 'ladron' | 'queja' | 'rotura' | 'pedido';
export interface Problema {
  clase: Clase;
  /** Mañanas que lleva; un pedido se va solo. */
  dias: number;
  /** Lo que se llevó el ladrón, o lo que paga el pedido. */
  monto?: number;
  /** Lo que hay que llevar. */
  cosa?: [id: string, cantidad: number];
  /** Cuál de las quejas es, o cuántos ratones quedan. */
  cual?: number;
}
export const PROBLEMAS: Readonly<Record<Clase, { nombre: string; que: string; como: string }>> = {
  ratones: { nombre: 'Ratones', que: 'Se llenó de ratones y la gente no quiere entrar.', como: 'Correlos: con acercarte a cada uno alcanza.' },
  ladron: { nombre: 'Un ladrón', que: 'Alguien metió la mano en la caja.', como: 'Anda cerca de la puerta. Corré atrás hasta alcanzarlo: se cansa.' },
  queja: { nombre: 'Un cliente enojado', que: 'Hay alguien en la puerta que se queja con todo el que pasa.', como: 'Hablale y fijate bien qué le pasó.' },
  rotura: { nombre: 'Algo se rompió', que: 'Hay que arreglar el lugar para trabajar bien.', como: 'Traé los materiales a este cartel.' },
  pedido: { nombre: 'Un pedido grande', que: 'Llegó un pedido grande y lo pagan muy bien.', como: 'Traé todo a este cartel antes de que se vaya.' },
};
/** Un pedido es una oportunidad: no frena nada. */
export const frena = (m: Mia): boolean => !!m.problema && m.problema.clase !== 'pedido';

/** Mañanas tranquilas después de comprar y después de cada problema, y qué tan seguido aparece uno. */
export const CALMA = 3, SEGUIDO = 0.16;
/** Problemas que puede haber a la vez entre todos los negocios. */
export const A_LA_VEZ = 2;
export const RATONES = 5, PLAZO = 3;
/** Qué parte de la caja se lleva el ladrón, con cuánto como mínimo, y qué parte vuelve si lo busca otro. */
const SE_LLEVA = 0.35, MINIMO = 10, VUELVE = 0.5;
/** Lo más que puede cargar el ladrón, en días de ganancia. */
const CARGA = 1.5;
/** Con qué se arregla lo que se rompe. */
const ARREGLOS: readonly (readonly [id: string, cantidad: number])[] = [['base:tabla', 9], ['base:ladrillo', 6], ['base:tronco', 6]];

export interface Queja { dice: string; respuestas: readonly [texto: string, contesta: string][]; /** La que lo deja conforme. */ bien: number }
export const QUEJAS: readonly Queja[] = [
  { dice: 'Hace tres días que vengo, y siempre me dicen «mañana». No quiero plata: quiero saber cuándo.', bien: 1, respuestas: [['Te devuelvo la plata', 'Te dije que plata no quería. Bueno, dame.'], ['Mañana a primera hora, y te lo llevo yo', 'Eso era todo lo que quería escuchar. Gracias.'], ['Hay mucho trabajo, tené paciencia', 'Paciencia… Paciencia tuve tres días.']] },
  { dice: 'Se me rompió al segundo día. Yo lo cuidé, ¿eh? Lo que pasa es que lo uso para trabajar y sin eso no puedo.', bien: 0, respuestas: [['Te presto uno mientras arreglamos el tuyo', '¡Así puedo seguir trabajando! Se lo voy a contar a todos.'], ['¿Seguro que lo cuidaste?', '¿Me estás diciendo mentiroso? Dejá, dejá.'], ['Te hago un descuento en el próximo', '¿Y hoy con qué trabajo? En fin.']] },
  { dice: 'A mí el precio me da igual. Pero esperé una hora, y atendieron primero a uno que llegó después.', bien: 2, respuestas: [['Te cobro la mitad', 'No era por el precio. Pero bueno, la mitad es la mitad.'], ['Sería un caso urgente', 'Urgente era mi almuerzo.'], ['Tenés razón, perdón. Pasá, que te atiendo yo', 'Nadie me había pedido perdón. Gracias, de verdad.']] },
  { dice: 'Era un regalo para mi hija, y vino equivocado. El cumpleaños es hoy a la tarde.', bien: 0, respuestas: [['Dejá todo: lo hacemos bien ahora mismo', '¡Llego a tiempo! Le voy a decir que vino de tu parte.'], ['El mes que viene te lo cambiamos', 'El mes que viene no es su cumpleaños.'], ['A lo mejor le gusta igual', 'Vos no conocés a mi hija.']] },
  { dice: 'No vengo a pelear. Me cobraron dos veces lo mismo, y me da vergüenza reclamar.', bien: 1, respuestas: [['Mostrame el recibo y vemos', 'Sabía que no me iban a creer.'], ['Te devuelvo lo de más ahora, y gracias por avisar', '¡Qué alivio! Pensé que me iban a mirar mal.'], ['La próxima te lo descuento', 'Si es que hay próxima.']] },
];

/** Lo que cuesta que lo resuelva otro. Quien busca al ladrón cobra según lo que haya para recuperar. */
export const cuesta = (t: Tipo, m: Mia): number => Math.max(3, Math.round(m.problema?.clase === 'ladron' ? (m.problema.monto ?? 0) / 4 : gana(t, m, true) * 0.6));
/** Lo que agradecen cuando se resuelve en persona. */
export const agradecen = (t: Tipo, m: Mia): number => Math.max(3, Math.round(gana(t, m, true) * 0.5));

export function inventar(t: Tipo, m: Mia, azar: () => number, existe: (id: string) => boolean): Problema {
  const clases: Clase[] = ['ratones', 'queja', 'rotura', 'pedido', ...(m.caja * SE_LLEVA >= MINIMO ? ['ladron', 'ladron'] as const : [])], otras = clases.filter((c) => c !== m.ultimo), clase = otras[Math.floor(azar() * otras.length)]!;
  if (clase === 'ratones') return { clase, dias: 0, cual: RATONES };
  if (clase === 'queja') return { clase, dias: 0, cual: Math.floor(azar() * QUEJAS.length) };
  if (clase === 'ladron') { const monto = Math.floor(Math.min(m.caja * SE_LLEVA, gana(t, m, true) * CARGA)); m.caja -= monto; return { clase, dias: 0, monto }; }
  if (clase === 'pedido') { const [id, porDia] = t.surte!, n = porDia * (2 + m.nivel), [lote, vale] = PRECIOS[id] ?? [1, 1]; return { clase, dias: 0, cosa: [id, n], monto: Math.round((n / lote) * vale * 2 + gana(t, m, true) * 0.6) }; }
  const l = ARREGLOS.filter(([id]) => existe(id)), [id, n] = l[Math.floor(azar() * l.length)] ?? ARREGLOS[0]!;
  return { clase, dias: 0, cosa: [id, n + (m.nivel - 1) * 3] };
}
/** Se terminó el problema. Devuelve lo que vuelve a la caja, que entra aunque esté llena. */
export function cerrar(m: Mia, enPersona: boolean): number {
  const p = m.problema;
  if (!p) return 0;
  const vuelve = p.clase === 'ladron' ? Math.round((p.monto ?? 0) * (enPersona ? 1 : VUELVE)) : 0;
  m.caja += vuelve;
  m.ultimo = p.clase; m.calma = CALMA;
  delete m.problema;
  return vuelve;
}
export type Novedad = 'nuevo' | 'resuelto' | 'vencido';
/** Lo que pasa a la mañana en un negocio. `puede` es si todavía entra otro problema entre todos. */
export function manana(t: Tipo, m: Mia, azar: () => number, existe: (id: string) => boolean, puede: boolean): Novedad | null {
  const p = m.problema;
  if (p) {
    p.dias++;
    if (p.clase === 'pedido') { if (p.dias < PLAZO) return null; cerrar(m, false); return 'vencido'; }
    if (!conPuesto(m, 'encargado')) return null;
    cerrar(m, false);
    return 'resuelto';
  }
  if (m.calma === undefined) m.calma = 1;
  if (m.calma > 0) { m.calma--; return null; }
  if (!puede || azar() >= SEGUIDO) return null;
  m.problema = inventar(t, m, azar, existe);
  return 'nuevo';
}
