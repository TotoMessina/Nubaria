import type { Color } from '../../motor/tipos';
import type { Reino } from '../cosido/dominios';
import { aDe, conDe, enFrase } from '../senores/reglas';
import type { Suceso } from './reglas';
import type { Tablero } from './tablero';

/** `propio` cambia con lo que elija quien juega. Los del mapa: los de cada dominio, separados para que dos vecinos nunca se confundan. */
export const COLOR: Partial<Record<Reino, Color>> = { corona: '#3f9d5c', voltaje: '#25c4de', canon: '#e08a3c', selva: '#7f8f1f', noche: '#5b3fa6', escarcha: '#8fb8f0', palmares: '#1f6fc4', tinta: '#f4f2ea', umbria: '#a04ca8', prisma: '#f47cc8', cerezo: '#ffc2b0', brasa: '#b3261a' };
export const mayus = (t: string): string => t.replace(/^./, (l) => l.toUpperCase());

/** Lo que se cuenta de cada cosa. */
export function contar(s: Suceso, t: Tablero): string {
  const quien = mayus(enFrase(s.quien));
  switch (s.que) {
    case 'toma': return `${quien} tomó ${t.de.get(s.zona)!.nombre}, que era ${conDe(s.a)}.`;
    case 'aguanta': return `${quien} fue por ${t.de.get(s.zona)!.nombre} y se volvió: ${enFrase(s.a)} aguantó.`;
    case 'funda': return `Nace ${enFrase(s.quien)} en ${t.de.get(s.zona)!.nombre}, que era ${conDe(s.a)}.`;
    case 'domina': return `¡${quien} entró en ${t.de.get(`${s.a}:4`)!.nombre}! Ahora ${enFrase(s.a)} le responde.${s.sueltos.length ? ` De paso ${s.sueltos.length > 1 ? 'quedaron libres' : 'quedó libre'} ${s.sueltos.map(enFrase).join(' y ')}.` : ''}`;
    case 'alza': return `¡${quien} se levantó! Ya no le responde ${aDe(s.a)}.`;
    case 'liga': return `${quien} y ${enFrase(s.con)} hicieron un trato para frenar ${aDe(s.a)}.`;
    case 'renueva': return `${quien} y ${enFrase(s.a)} siguen siendo amigos.`;
    case 'rompe': return `${quien} y ${enFrase(s.a)} dejaron vencer su amistad. Nadie quiso escribir primero.`;
    case 'respiro': return `${quien} le pidió un respiro ${aDe(s.a)}, y se lo dieron.`;
  }
}
const PESO: Record<Suceso['que'], number> = { funda: 7, domina: 9, alza: 8, rompe: 5, liga: 4, toma: 3, respiro: 1, aguanta: 0, renueva: 0 };
/** Lo más importante de la mañana, o null si no vale la pena interrumpir. */
export function titular(l: readonly Suceso[], t: Tablero, conoce: (d: Reino) => boolean): string | null {
  const vale = (s: Suceso) => PESO[s.que] + (conoce(s.quien) ? 1 : 0) + (conoce(s.a) ? 1 : 0), [s] = l.filter((x) => PESO[x.que] >= 3).sort((a, b) => vale(b) - vale(a));
  if (!s) return null;
  const mas = l.length - 1;
  return `${contar(s, t)}${mas ? ` Hay ${mas === 1 ? 'una noticia más' : `${mas} noticias más`} en el mapa, en Reinos.` : ''}`;
}
