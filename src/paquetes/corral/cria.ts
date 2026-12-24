import type { Vec3 } from '../../motor/tipos';
import type { Tipo } from '../fauna/adopcion';
import { GALLO } from '../fauna/dibujo';
import { epoca } from '../fauna/epoca';

/** Segundos que tarda en crecer una cría, y qué parte adelanta cada comida. */
export const CRECE = 300, ADELANTA = 0.15;
/** Segundos que esperan pareja después de comer, segundos de descanso entre crías y metros a los que se encuentran. */
export const BUSCA = 45, DESCANSA = 150, SE_VEN = 8;
/** Cuántos de cada tipo puede haber: cada uno se dibuja aparte. */
export const TOPE = 12;

/** Un animal que ya es de quien juega. Se guarda con la partida. */
export interface Manso { tipo: Tipo; variante: number; pos: Vec3; /** Donde se queda paseando. */ casa: Vec3; edad: number; /** Segundos que faltan para que acepte tener cría. */ descanso: number; /** Segundos que le quedan de buscar pareja. */ busca: number; /** Segundos hasta el próximo huevo, o hasta volver a cavar. */ da: number }

export const esCria = (a: Manso) => a.edad < CRECE;
export const nuevoManso = (tipo: Tipo, variante: number, pos: Vec3, edad = CRECE): Manso => ({ tipo, variante, pos: [...pos], casa: [...pos], edad, descanso: 0, busca: 0, da: tipo === 'gallinas' ? 60 : 0 });

/** Con el color de alguno de los dos; de cada seis pollitos, más o menos uno sale gallo. */
export function variante(a: Manso, b: Manso, azar: () => number): number {
  if (a.tipo === 'conejos') return (azar() < 0.5 ? a : b).variante;
  if (azar() < 1 / 6) return GALLO;
  const colores = [a, b].map((x) => x.variante).filter((v) => v !== GALLO);
  return colores.length ? colores[Math.floor(azar() * colores.length)]! : Math.floor(azar() * GALLO);
}

export type Comida = { que: 'crece' | 'busca' | 'lleno' | 'tope' } | { que: 'nace'; cria: Manso; pareja: Manso };
/** Le da de comer a uno de `todos`. Si otro del mismo tipo comió hace poco y está cerca, nace una cría entre los dos. */
export function alimentar(a: Manso, todos: readonly Manso[], azar: () => number = Math.random): Comida {
  if (esCria(a)) { a.edad += CRECE * ADELANTA; return { que: 'crece' }; }
  if (a.descanso > 0 || a.busca > 0) return { que: 'lleno' };
  if (todos.filter((b) => b.tipo === a.tipo).length >= TOPE) return { que: 'tope' };
  const pareja = todos.find((b) => b !== a && b.tipo === a.tipo && !esCria(b) && b.busca > 0 && Math.hypot(...b.pos.map((v, i) => v - a.pos[i]!)) < SE_VEN);
  if (!pareja) { a.busca = BUSCA; return { que: 'busca' }; }
  for (const x of [a, pareja]) { x.busca = 0; x.descanso = DESCANSA; }
  return { que: 'nace', pareja, cria: nuevoManso(a.tipo, variante(a, pareja, azar), a.pos.map((v, i) => (i === 1 ? Math.max(v, pareja.pos[1]) : (v + pareja.pos[i]!) / 2)) as Vec3, 0) };
}
/** Pasa el tiempo. Devuelve true justo cuando una cría se hace grande. */
export function pasar(a: Manso, dt: number): boolean {
  const cria = esCria(a);
  if (cria) a.edad += dt;
  a.descanso = Math.max(0, a.descanso - dt * epoca.crias());
  a.busca = Math.max(0, a.busca - dt);
  a.da = Math.max(0, a.da - dt);
  return cria && !esCria(a);
}

/** Frascos que entran en una colmena, segundos por frasco con flores de sobra, cuántas alcanzan y hasta qué distancia van las abejas. */
export const LLENA = 3, POR_FRASCO = 100, FLORES = 6, VUELAN = 9;
export interface Colmena { pos: Vec3; miel: number; avance: number }
/** Junta miel según cuántas flores tiene cerca. Devuelve true cuando completa un frasco. */
export function juntar(c: Colmena, flores: number, dt: number): boolean {
  if (c.miel >= LLENA) return false;
  c.avance += (dt * Math.min(1, (flores * epoca.flores()) / FLORES)) / POR_FRASCO;
  if (c.avance < 1) return false;
  c.avance = 0;
  c.miel++;
  return true;
}
