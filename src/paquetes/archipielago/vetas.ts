import { hash2 } from '../../motor/azar';
import type { ContextoGeneracion } from '../../motor/tipos';

/** De los diamantes que asoman en el pasto, cuántos quedan como una piedra con oro. */
const ASOMA = 0.12;
const LADOS = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const;

/**
 * Antes había un diamante cada ochenta piedras, y otros sueltos en el pasto. Esto los saca: adentro de la piedra queda piedra, y afuera, muy de vez en cuando, oro.
 * Se hace al final y no al armar el terreno porque las otras etapas miran la altura del suelo: así todo sigue cayendo en el mismo lugar que en las partidas empezadas.
 * Lo que cada construcción anotó que había debajo (`antes`) también se limpia: si se la saca, no tiene que volver el terreno de antes.
 */
export function sacarDiamantes({ mundo: m, num, previos, datos }: ContextoGeneracion, fondos: readonly string[], oro: string | null): void {
  const joya = num('base:esquirla'), piedras = new Set(fondos.map(num)), pepita = oro ? num(oro) : 0;
  const anotado = [previos, datos].flatMap((d) => Object.values(d)).flatMap((l) => (Array.isArray(l) ? l : [])).flatMap((c: { antes?: unknown } | null) => (Array.isArray(c?.antes) ? (c.antes as [celda: number, num: number][]) : []));
  /** El terreno como era antes de construirle encima: lo primero que se anotó de cada celda. */
  const original = new Map<number, number>();
  for (const [i, b] of anotado) if (!original.has(i)) original.set(i, b);
  const natural = (x: number, y: number, z: number) => (m.dentro(x, y, z) ? original.get(m.indice(x, y, z)) ?? m.get(x, y, z) : 0);
  const enSuLugar = (i: number): number => {
    const [x, y, z] = m.posicion(i), roca = LADOS.map(([a, b, c]) => natural(x + a, y + b, z + c)).find((b) => piedras.has(b));
    if (roca) return roca;
    const arriba = natural(x, y + 1, z), abajo = natural(x, y - 1, z);
    // Si tiene algo encima no puede faltar.
    return (arriba && arriba !== joya) || (abajo && hash2(x, z, 77) < ASOMA) ? pepita || abajo : 0;
  };
  // Primero se decide todo y después se cambia, así un diamante no depende de cómo quedó el de al lado.
  const cambios: [number, number][] = [], notas = anotado.filter(([, b]) => b === joya).map((n) => [n, enSuLugar(n[0])] as const);
  for (let i = m.celdas.indexOf(joya); i >= 0; i = m.celdas.indexOf(joya, i + 1)) cambios.push([i, enSuLugar(i)]);
  for (const [i, b] of cambios) m.celdas[i] = b;
  for (const [n, b] of notas) n[1] = b;
}
