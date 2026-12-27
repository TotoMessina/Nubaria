import type { Mundo } from './mundo';
import type { Color, Vec3 } from './tipos';

export interface DefLiquido {
  id: `${string}:${string}`;
  nombre: string;
  color: Color;
  /** Bloques que corre sobre piso llano desde donde nace. */
  alcance: number;
  /** Segundos que tarda en avanzar un bloque. */
  ritmo: number;
  /** Dos fuentes juntas hacen otra entre ellas: así una laguna no se vacía con el balde. */
  renace?: boolean;
  /** Las plantas que lo tienen cerca crecen más rápido. */
  riega?: boolean;
  /** Cuánto deja moverse adentro: 1 es como el aire. */
  suelto: number;
  /** De 0 a 1. */
  opacidad: number;
  /** Medios corazones que saca cada medio segundo. */
  quema?: number;
  brillo?: number;
  luz?: { color: Vec3; radio: number };
  /** En qué bloque se convierte al tocar otro líquido. */
  endurece?: { con: string; queda: string; /** En qué se convierte la quieta, si ese bloque existe. */ quieta?: string };
}
/** Cada nivel es un bloque: el número de la celda dice todo, y se guarda con la partida como cualquier otro. */
export interface Nivel { def: DefLiquido; clase: 'fuente' | 'corre' | 'cae'; /** De 1 a `alcance`; las fuentes y lo que cae tienen uno más. */ valor: number }
export interface Tipo { def: DefLiquido; fuente: number; cae: number; /** El bloque de cada nivel, desde 1. */ corre: number[] }

const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Bloques hasta los que busca un desnivel para ir hacia ahí en vez de desparramarse. */
const OLFATO = 4;
/** Celdas que se revisan de una vez, como mucho, por líquido. */
const TANDA = 600;
/** Bloques a los que llega el riego. */
const RIEGO = 4;

/** Hace correr los líquidos. Sólo mira las celdas que tienen algo cambiado cerca, así que los quietos no cuestan nada. */
export class Corriente {
  private colas = new Map<Tipo, { espera: number; celdas: Set<number> }>();
  private rumbos = new Map<number, number>();

  /** `escribir` pone el bloque: durante la partida `mundo.cambiar`, y al generar algo más directo. */
  constructor(private m: Mundo, tipos: readonly Tipo[], private numDe: (id: string) => number, private escribir: (x: number, y: number, z: number, b: number) => void) {
    for (const t of tipos) this.colas.set(t, { espera: 0, celdas: new Set() });
  }

  /** Avisa que cambió esa celda. */
  avisar(x: number, y: number, z: number): void {
    for (const { celdas } of this.colas.values())
      for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const)
        if (this.m.dentro(x + a, y + b, z + c)) celdas.add(this.m.indice(x + a, y + b, z + c));
  }
  /** Revisa todo, por ejemplo al abrir una partida: puede haberse guardado con el agua a medio camino. */
  despertar(): void { for (const i of this.m.liquidos.keys()) this.avisar(...this.m.posicion(i)); }
  get quieta(): boolean { return [...this.colas.values()].every((c) => !c.celdas.size); }

  actualizar(dt: number): void {
    for (const i of this.m.alterados) this.avisar(...this.m.posicion(i));
    this.m.alterados.clear();
    for (const [t, c] of this.colas) {
      if (!c.celdas.size) { c.espera = t.def.ritmo; continue; }
      if ((c.espera -= dt) > 0) continue;
      c.espera = t.def.ritmo;
      this.tanda(t, c.celdas);
    }
  }
  /** Corre todo hasta que se quede quieto. Para la generación. */
  asentar(pasos = 400): void {
    for (let k = 0; k < pasos && !this.quieta; k++) for (const [t, c] of this.colas) this.tanda(t, c.celdas);
  }

  private tanda(t: Tipo, celdas: Set<number>): void {
    // Primero se decide y después se escribe, para que el orden en que se miran no cambie el resultado.
    const cambios: [Vec3, number][] = [];
    this.rumbos.clear();
    let n = 0;
    for (const i of celdas) {
      if (n++ >= TANDA) break;
      celdas.delete(i);
      const p = this.m.posicion(i), b = this.queVa(t, ...p);
      if (b !== this.m.get(...p)) cambios.push([p, b]);
    }
    for (const [p, b] of cambios) { this.escribir(...p, b); this.avisar(...p); }
  }

  /** El bloque que tendría que haber en esa celda. */
  private queVa(t: Tipo, x: number, y: number, z: number): number {
    const { m } = this, b = m.get(x, y, z), hay = m.liquido(x, y, z);
    if (b && hay?.def !== t.def) return b;
    const suyo = (a: number, c: number, d: number) => { const l = m.liquido(a, c, d); return l?.def === t.def ? l : undefined; };
    if (hay && t.def.endurece) {
      const { con, queda, quieta } = t.def.endurece;
      if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, d]) => m.liquido(x + a!, y + c!, z + d!)?.def.id === con)) return this.numDe(hay.clase === 'fuente' ? quieta ?? queda : queda);
    }
    if (hay?.clase === 'fuente') return b;
    /** Un canal que termina ahí al lado y se vuelca hacia acá. */
    const vuelca = m.cauces.size > 0 && LADOS.some(([a, c], k) => { const q = m.dentro(x + a, y, z + c) && m.cauces.get(m.indice(x + a, y, z + c)); return q && q.def === t.def && q.vierte & (1 << (k ^ 1)); });
    if (t.def.renace && this.apoya(t, x, y, z) && LADOS.filter(([a, c]) => suyo(x + a, y, z + c)?.clase === 'fuente').length > 1) return t.fuente;
    if (suyo(x, y + 1, z)) return t.cae;
    let valor = vuelca ? t.def.alcance : 0;
    LADOS.forEach(([a, c], k) => {
      const v = suyo(x + a, y, z + c);
      // Desde el vecino, hacia acá es el lado contrario: los lados van de a pares.
      if (v && v.valor - 1 > valor && this.apoya(t, x + a, y, z + c) && this.rumbosDe(t, x + a, y, z + c) & (1 << (k ^ 1))) valor = v.valor - 1;
    });
    return valor ? t.corre[valor - 1]! : 0;
  }
  /** Lo que puede caer, cae: sólo se desparrama si abajo hay algo que lo sostenga. */
  private apoya(t: Tipo, x: number, y: number, z: number): boolean {
    // Un canal abierto se traga lo que le pasa por encima.
    if (y <= 0 || (t.def.riega && this.m.canal(x, y - 1, z)?.abre)) return false;
    const abajo = this.m.get(x, y - 1, z), l = this.m.liquido(x, y - 1, z);
    return l ? l.def !== t.def || l.clase === 'fuente' : abajo !== 0;
  }
  private pasa(t: Tipo, x: number, y: number, z: number): boolean {
    if (!this.m.dentro(x, y, z)) return false;
    const l = this.m.liquido(x, y, z);
    return l ? l.def === t.def && l.clase !== 'fuente' : !this.m.get(x, y, z);
  }
  /** Hacia qué lados corre: a los del desnivel más cercano o, si no hay ninguno, a todos. Un bit por lado. */
  private rumbosDe(t: Tipo, x: number, y: number, z: number): number {
    const { m } = this, i = m.indice(x, y, z), sabido = this.rumbos.get(i);
    if (sabido !== undefined) return sabido;
    let mejor = OLFATO + 1, lados = 0;
    LADOS.forEach(([dx, dz], k) => {
      if (!this.pasa(t, x + dx, y, z + dz)) return;
      const vistos = new Set([i, m.indice(x + dx, y, z + dz)]);
      let borde: [number, number][] = [[x + dx, z + dz]];
      for (let d = 1; d <= mejor && d <= OLFATO && borde.length; d++) {
        if (borde.some(([a, c]) => !this.apoya(t, a, y, c))) { if (d < mejor) { mejor = d; lados = 0; } lados |= 1 << k; return; }
        const otro: [number, number][] = [];
        for (const [a, c] of borde) for (const [ex, ez] of LADOS) {
          const q = m.indice(a + ex, y, c + ez);
          if (vistos.has(q) || !this.pasa(t, a + ex, y, c + ez)) continue;
          vistos.add(q);
          otro.push([a + ex, c + ez]);
        }
        borde = otro;
      }
    });
    lados ||= 15;
    this.rumbos.set(i, lados);
    return lados;
  }
}

/** Agua honda con algo encima. Si lo que tiene encima es aire, ahí hay una superficie, como adentro de una campana. */
const tapada = (m: Mundo, x: number, y: number, z: number): boolean => m.hundido(x, y, z) && m.get(x, y + 1, z) !== 0;
/** Alto del líquido adentro de su celda, de 0 a 1. */
export function altoDe(m: Mundo, x: number, y: number, z: number): number {
  const l = m.liquido(x, y, z);
  return !l ? 0 : m.liquido(x, y + 1, z)?.def === l.def || tapada(m, x, y, z) ? 1 : 0.1 + (0.78 * l.valor) / (l.def.alcance + 1);
}
/** Lo que moja a algo apoyado en ese punto: qué es y cuántos metros tiene por encima. */
export function inmerso(m: Mundo, [x, y, z]: Readonly<Vec3>): { def: DefLiquido; hondo: number } | null {
  const a = Math.floor(x), c = Math.floor(z);
  let b = Math.floor(y);
  const l = m.liquido(a, b, c);
  if (!l) return null;
  while (m.liquido(a, b + 1, c)?.def === l.def) b++;
  const hondo = (tapada(m, a, b, c) ? m.mar!.nivel + 0.88 : b + altoDe(m, a, b, c)) - y;
  return hondo > 0 ? { def: l.def, hondo } : null;
}
/** Hacia dónde empuja: un vector de largo 1 como mucho. Lo quieto da cero. */
export function empuje(m: Mundo, x: number, y: number, z: number): Vec3 {
  const l = m.liquido(x, y, z);
  if (!l) return [0, 0, 0];
  if (l.clase === 'cae') return [0, -1, 0];
  let vx = 0, vz = 0;
  for (const [dx, dz] of LADOS) {
    const v = m.liquido(x + dx, y, z + dz);
    let baja = 0;
    if (v?.def === l.def) baja = l.valor - Math.min(v.valor, l.def.alcance + 1);
    else if (!v && !m.get(x + dx, y, z + dz) && m.liquido(x + dx, y - 1, z + dz)?.def === l.def) baja = l.valor;
    vx += dx * baja; vz += dz * baja;
  }
  const largo = Math.hypot(vx, vz);
  return largo ? [vx / largo, 0, vz / largo] : [0, 0, 0];
}
/** ¿Hay agua cerca para lo que crece en esa celda? Cuenta la que está a la altura de la tierra o de la planta. */
export function regado(m: Mundo, [x, y, z]: Readonly<Vec3>): boolean {
  for (const b of [y - 1, y]) for (let dz = -RIEGO; dz <= RIEGO; dz++) for (let dx = -RIEGO; dx <= RIEGO; dx++)
    if (m.liquido(x + dx, b, z + dz)?.def.riega || (m.cauces.size && m.dentro(x + dx, b, z + dz) && m.cauces.has(m.indice(x + dx, b, z + dz)))) return true;
  return false;
}
