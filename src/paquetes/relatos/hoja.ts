import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Una historieta de tres cuadros en el cielo de Tinta: se dibuja al entrar y se borra al salir. */
export const LARGO = 53, FONDO = 7, ALTURA = 13;
/** A qué altura va la hoja: por encima de casi todo, con lugar para saltar. */
const PISO = 49;
export const PAPEL = 'tinta:papel', NEGRA = 'tinta:negra', GRIS = 'tinta:aguada', RAYADO = 'tinta:rayado';
/** Dónde empieza y termina cada cuadro, a lo largo. */
export const CUADROS = [[0, 16], [17, 33], [34, 52]] as const;
/** Lo que se camina: de qué columna a cuál, y a qué altura queda el piso. Entre uno y otro hay que saltar. */
const CAMINO: readonly (readonly [de: number, a: number, alto: number])[] = [
  [1, 3, 1], [6, 8, 1], [10, 12, 2], [14, 16, 3],
  [17, 32, 2],
  [33, 37, 2], [39, 42, 2], [44, 46, 3], [48, 51, 3],
];
export const pisoEn = (a: number): number | null => CAMINO.find(([de, hasta]) => a >= de && a <= hasta)?.[2] ?? null;
/** Columnas donde espera cada palabra, y donde se reaparece en cada cuadro. */
export const PALABRAS = [{ dice: 'HABÍA', a: 15 }, { dice: 'UNA', a: 31 }, { dice: 'VEZ', a: 50 }] as const;
export const ENTRADAS = [2, 17, 34] as const;
/** Desde qué columna borra la goma, metros por segundo, y cuánto espera al entrar en el último cuadro. */
export const GOMA = { desde: 30, rapidez: 3.6, espera: 1 } as const;
/** Columnas por donde cruzan las manchas. */
export const MANCHAS = [20, 24, 28] as const;
/** Lo dibujado en la pared de cada cuadro, de arriba abajo: un sol con montes, una casa y un árbol con un pájaro. */
const DIBUJOS = [
  ['...........##..', '..........####.', '..........####.', '...#.......##..', '..###....#.....', '.##.##..###....', '##...####.##...', '......##...####', '...............'],
  ['...............', '......#........', '.....###...##..', '....#####..##..', '...#######.##..', '..###########..', '...#..#..#.....', '...#..####.....', '...#..#..#.....'],
  ['.#...#.........', '..#.#.....###..', '...#.....#####.', '........#######', '.........#####.', '..........###..', '...........#...', '...........#...', '..........###..'],
] as const;

/** Qué va en cada lugar de la hoja: a lo largo, para arriba y para el fondo. */
export function trazos(): Map<string, string> {
  const l = new Map<string, string>(), pone = (a: number, h: number, b: number, id: string) => l.set(`${a},${h},${b}`, id);
  CUADROS.forEach(([de, a], i) => {
    for (let x: number = de; x <= a; x++) for (let h = 0; h < ALTURA - 1; h++) pone(x, h, FONDO - 1, x === de || x === a || h === 0 || h === ALTURA - 2 ? NEGRA : PAPEL);
    DIBUJOS[i]!.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') pone(de + 1 + x, ALTURA - 3 - y, FONDO - 1, (x + y) % 5 ? NEGRA : GRIS); }));
  });
  for (const [de, a, alto] of CAMINO) for (let x = de; x <= a; x++) for (let b = 1; b <= FONDO - 2; b++) {
    pone(x, alto, b, b === 1 || b === FONDO - 2 || x === de || x === a ? NEGRA : RAYADO);
  }
  return l;
}
const enCaja = (o: Readonly<Vec3>, p: Readonly<Vec3>, margen = 0) => p[0] >= o[0] - margen && p[0] < o[0] + LARGO + margen && p[1] >= o[1] - margen && p[1] < o[1] + ALTURA + margen && p[2] >= o[2] - margen && p[2] < o[2] + FONDO + margen;
/** Todo ese pedazo de cielo está vacío, y nadie tocó nada ahí. */
function libre(m: Mundo, [x, y, z]: Readonly<Vec3>): boolean {
  if (!m.dentro(x, y, z) || !m.dentro(x + LARGO - 1, y + ALTURA - 1, z + FONDO - 1)) return false;
  for (let h = 0; h < ALTURA; h++) for (let b = 0; b < FONDO; b++) for (let a = 0; a < LARGO; a++) { const i = m.indice(x + a, y + h, z + b); if (m.celdas[i] || m.cambios.has(i)) return false; }
  return true;
}
/** Un lugar en el cielo cerca de la ciudad, o null si está todo construido. */
export function buscarCielo(m: Mundo, [x, , z]: Readonly<Vec3>): Vec3 | null {
  for (let d = 0; d <= 120; d += 12) for (let k = 0, n = d ? 12 : 1; k < n; k++) {
    const t = (k / n) * Math.PI * 2, o: Vec3 = [Math.round(x - LARGO / 2 + Math.cos(t) * d), PISO, Math.round(z + 14 + Math.sin(t) * d)];
    if (libre(m, o)) return o;
  }
  return null;
}

/** La hoja puesta en el mundo. Nada de esto queda anotado como cambio: no pesa en el guardado y se deshace entero. */
export class Hoja {
  private readonly celdas = new Map<number, number>();
  private readonly borradas = new Set<number>();
  constructor(private m: Mundo, readonly o: Readonly<Vec3>, num: (id: string) => number) {
    for (const [k, id] of trazos()) { const [a, h, b] = k.split(',').map(Number) as Vec3; this.celdas.set(m.indice(o[0] + a, o[1] + h, o[2] + b), num(id)); }
    this.repasar();
  }
  private poner(i: number, b: number): void { if (this.m.celdas[i] !== b) this.m.cambiar(...this.m.posicion(i), b); this.m.cambios.delete(i); }
  adentro(p: Readonly<Vec3>, margen = 0): boolean { return enCaja(this.o, p, margen); }
  /** En el mundo, parado en el medio de esa columna. */
  lugar(a: number, b = FONDO / 2): Vec3 { return [this.o[0] + a + 0.5, this.o[1] + (pisoEn(a) ?? 1) + 1, this.o[2] + b]; }
  /** Vuelve a dibujar todo, con lo que se borró. */
  repasar(): void { this.borradas.clear(); this.corregir(); }
  /** Deja la hoja como estaba: lo que se rompió vuelve, y lo que se puso de más se va. */
  corregir(): void {
    const { m, o } = this;
    for (let h = 0; h < ALTURA; h++) for (let b = 0; b < FONDO; b++) for (let a = 0; a < LARGO; a++) { const i = m.indice(o[0] + a, o[1] + h, o[2] + b); this.poner(i, this.borradas.has(i) ? 0 : this.celdas.get(i) ?? 0); }
  }
  /** Pasa la goma por una columna. */
  borrar(a: number): void {
    const { m, o } = this;
    for (let h = 0; h < ALTURA; h++) for (let b = 0; b < FONDO; b++) { const i = m.indice(o[0] + a, o[1] + h, o[2] + b); if (this.celdas.has(i)) { this.borradas.add(i); this.poner(i, 0); } }
  }
  quitar(): void { limpiar(this.m, this.o); }
}
/** Deja ese pedazo de cielo vacío, como lo hizo el mundo. Sirve también para una partida que se cerró adentro. */
export function limpiar(m: Mundo, [x, y, z]: Readonly<Vec3>): void {
  for (let h = 0; h < ALTURA; h++) for (let b = 0; b < FONDO; b++) for (let a = 0; a < LARGO; a++) {
    if (!m.dentro(x + a, y + h, z + b)) continue;
    const i = m.indice(x + a, y + h, z + b);
    if (m.celdas[i]) m.cambiar(x + a, y + h, z + b, 0);
    m.cambios.delete(i);
  }
}
