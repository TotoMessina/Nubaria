import type { Lugar } from '../../motor/tipos';

/** Los grupos de la vista de detalles, según el dibujo de cada lugar. */
const GRUPOS: Record<string, string> = { cueva: 'Cuevas', cofre: 'Ruinas', animal: 'Animales', corral: 'Animales', persona: 'Gente', negocio: 'Comercios', casa: 'Refugios' };
/** Estos son menores aunque sean de quien juega; los demás del grupo, sólo si son ajenos. */
const SIEMPRE_MENORES = new Set(['cueva', 'cofre', 'corral', 'punto']);

/** Lo que hay de a montones y taparía lo demás: va aparte, en la vista de detalles. */
export const esMenor = (l: Lugar): boolean => !(l.importante ?? !(SIEMPRE_MENORES.has(l.signo) || (l.signo in GRUPOS && !l.propio)));
export const grupoDe = (l: Lugar): string => GRUPOS[l.signo] ?? 'Otros';

/** Sin mayúsculas ni acentos: nadie los escribe al buscar. */
const llano = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Los que tienen todas las palabras. Primero los que empiezan así, después los que lo llevan en el nombre y al final los que lo dicen en el detalle. */
export function buscar(lugares: readonly Lugar[], texto: string): Lugar[] {
  const q = llano(texto).trim(), palabras = q.split(/\s+/);
  if (!q) return [...lugares];
  const puesto = (l: Lugar): number => {
    const n = llano(l.nombre), todo = `${n} ${llano(l.detalle ?? '')}`;
    return n.startsWith(q) ? 0 : palabras.every((p) => n.includes(p)) ? 1 : palabras.every((p) => todo.includes(p)) ? 2 : 3;
  };
  return lugares.map((l) => [l, puesto(l)] as const).filter(([, p]) => p < 3).sort((a, b) => a[1] - b[1]).map(([l]) => l);
}
