import type { Invitado, Senas } from './gente';

/** Lo que pasa en la mesa. Nada grave: a lo sumo, una vergüenza. */
export interface Guion { id: string; titulo: string; pasa: string; quien: string; /** Si se cuenta delante de todos, y si se guarda el secreto. */ cuenta: string; calla: string }
export const GUIONES: readonly Guion[] = [
  { id: 'cuchara', titulo: 'La cuchara de plata', pasa: 'Desapareció una cuchara de plata. Era una de catorce. Ahora son trece y todos se miran.', quien: 'se guardó la cuchara', cuenta: '{q} saca la cuchara de la manga. «Es que hacía juego con las mías.»', calla: '{q} deja la cuchara abajo de la servilleta. «No sé de qué me hablás. Gracias.»' },
  { id: 'poema', titulo: 'El poema sin firma', pasa: 'Alguien dejó un poema abajo de un plato. Rima «corazón» con «salchichón». Nadie se hace cargo.', quien: 'escribió el poema', cuenta: '{q} se pone de color tomate. «¡La rima era provisoria!»', calla: '{q} respira. «La segunda versión es mejor. Un día te la leo.»' },
  { id: 'pimienta', titulo: 'La copa con pimienta', pasa: 'Alguien le puso pimienta a una copa. El estornudo apagó dos velas.', quien: 'puso la pimienta', cuenta: '«Fue ciencia», dice {q}. «Quería saber cuántas velas eran.»', calla: '{q} te pasa el pimentero por abajo de la mesa. «Esto queda entre vos, yo y la pimienta.»' },
  { id: 'planos', titulo: 'Los planos del castillo', pasa: 'Encontraste en el piso un dibujo de tu muralla, con flechas. Muchas flechas. Alguien lo hizo hoy, en esta mesa.', quien: 'dibujó los planos', cuenta: '{q} se come el dibujo. Todo. Tarda bastante. El Barón Cardo se queda sin planos por unos días.', calla: '{q} rompe el dibujo en ocho. «Le digo al Barón que tu muralla es redonda.»' },
  { id: 'rumor', titulo: 'El rumor del ratón', pasa: 'Corre el rumor de que en tu cocina vive un ratón que cocina mejor que vos. Salió de alguien de esta mesa.', quien: 'inventó el rumor', cuenta: '«Era un elogio», dice {q}. «Al ratón.»', calla: '{q} prometió corregirlo. «Voy a decir que cocinan igual.»' },
  { id: 'torta', titulo: 'El mordisco', pasa: 'Hay un postre con un mordisco, y nadie se había servido todavía.', quien: 'dio el mordisco', cuenta: '{q} tiene migas hasta en las cejas. «Estaba controlando la calidad.»', calla: 'Le señalás las migas y {q} se limpia rápido. «Te debo una. Y un pedazo de torta.»' },
];
export const guionDe = (id: string): Guion | undefined => GUIONES.find((g) => g.id === id);

type Sena = keyof Senas;
export type Dicho = { [K in Sena]: { que: K; vale: Senas[K] } }[Sena];
const TIPOS: readonly Sena[] = ['huele', 'mano', 'lleva'];
const cumple = (i: Invitado, d: Dicho): boolean => i.senas[d.que] === d.vale;
const HUELE = { humo: 'a humo', tinta: 'a tinta', lavanda: 'a lavanda', caballo: 'a caballo' } as const, LLEVA = { guantes: 'guantes', anillo: 'un anillo', capa: 'capa' } as const;
export const frase = (d: Dicho): string => (d.que === 'huele' ? `«No vi quién fue, pero olía ${HUELE[d.vale]}.»` : d.que === 'mano' ? `«Lo hizo con la mano ${d.vale}. Eso lo vi.»` : `«Llevaba ${LLEVA[d.vale]}. De eso no me olvido.»`);
export const senasDe = (i: Invitado): string => `Huele ${HUELE[i.senas.huele]}, come con la mano ${i.senas.mano} y lleva ${LLEVA[i.senas.lleva]}.`;

/** Una sola persona miente, y es quien lo hizo. */
export interface Intriga { guion: string; culpable: string; dichos: Record<string, Dicho>; /** A quiénes ya se les preguntó. */ hablaron: string[] }
/** Quiénes pudieron ser, si todos los demás dicen la verdad y esa persona miente. */
export const posibles = (l: readonly Invitado[], dichos: Readonly<Record<string, Dicho>>): string[] => l.filter((x) => l.every((q) => cumple(x, dichos[q.id]!) !== (q === x))).map((x) => x.id);

/** Arma una con quienes están en la mesa. Siempre se puede deducir; si con esa gente no sale, no hay intriga. */
export function armar(l: readonly Invitado[], vistas: readonly string[], azar: () => number): Intriga | null {
  if (l.length < 3) return null;
  const mezclar = <T>(x: readonly T[]): T[] => { const m = [...x], s: T[] = []; while (m.length) s.push(...m.splice(Math.floor(azar() * m.length), 1)); return s; };
  const nuevas = GUIONES.filter((g) => !vistas.includes(g.id)), guion = mezclar(nuevas.length ? nuevas : GUIONES)[0]!;
  for (const c of mezclar(l)) for (let k = 0; k < 30; k++) {
    const dichos: Record<string, Dicho> = {}, otros = mezclar(l.filter((x) => x !== c)), tipos = mezclar(TIPOS);
    otros.forEach((w, i) => { const que = tipos[i % 3]!; dichos[w.id] = { que, vale: c.senas[que] } as Dicho; });
    // Miente para que parezca otra persona de la mesa.
    const echa = otros[k % otros.length]!, distintas = tipos.filter((t) => echa.senas[t] !== c.senas[t]);
    if (!distintas.length) continue;
    const que = distintas[k % distintas.length]!;
    dichos[c.id] = { que, vale: echa.senas[que] } as Dicho;
    const p = posibles(l, dichos);
    if (p.length === 1 && p[0] === c.id) return { guion: guion.id, culpable: c.id, dichos, hablaron: [] };
  }
  return null;
}
