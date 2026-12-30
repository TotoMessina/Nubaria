import type { Mundo } from '../../motor/mundo';
import { Planilla } from '../../motor/planilla';
import type { Registro } from '../../motor/registro';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';

export const CELESTITA = 'altura:celestita', NIDO = 'altura:nido', ALACENA = 'altura:alacena', FOGATA = 'altura:fogata', CATRE = 'altura:catre';
/** Metros sobre el llano desde los que ya es montaña: por ahí empieza la roca. */
export const MONTE = 12;
/** A qué altura va el refugio, y lo más desparejo que puede ser el lugar. */
const REFUGIO = [9, 24] as const, DESPAREJO = 6;
/** De cada cuántas casillas de 3 × 3 sale celestita, y cuántas por montaña a lo sumo. */
const CADA = 7, TOPE = 16;

export interface Refugio { id: string; /** El medio del piso. */ centro: Vec3; /** Dónde se para quien llega, frente a la puerta. */ entrada: Vec3; alacena: Vec3; /** Lo que había en cada celda. */ antes: [celda: number, num: number][] }
export interface Montana { id: string; /** Donde pastan las cabras. */ pasto: Vec3 | null; nido: Vec3 | null; /** Lo más alto. */ cima: Vec3; celestitas: Vec3[] }

/** Metros que hay sobre el llano de esa tierra, o 0 si no es una de las altas. */
export function alturaEn(islas: readonly Isla[], [x, y, z]: Readonly<Vec3>): number {
  const I = islas.find((q) => q.tipo === 'vasta' && Math.hypot(q.x - x, q.z - z) < q.r * 1.1);
  return I ? Math.max(0, y - I.y) : 0;
}

/** Suelo que puso el relieve: ni copas, ni techos, ni cristales. */
const natural = (existe: (id: string) => boolean, num: (id: string) => number, I: Isla, islas: readonly Isla[]): Set<number> =>
  new Set([I, ...islas.filter((q) => q.tipo === 'comarca' && Math.hypot(q.x - I.x, q.z - I.z) < I.r)].flatMap((q) => [...Object.values(q.bioma?.suelo ?? {}), ...(q.bioma?.capas ?? [])]).concat('base:pizarra', 'escarcha:nieve').filter(existe).map(num));

/** Refugios, nidos y celestita de cada montaña. Va después de todo y sólo toca roca pelada: lo que ya había queda igual. */
export function poblar(ctx: ContextoGeneracion, r: Pick<Registro, 'existe'>): void {
  const { mundo: m, num, islas, azar, datos } = ctx, refugios: Refugio[] = [], montes: Montana[] = [];
  for (const I of islas) {
    if (I.tipo !== 'vasta') continue;
    const suelo = natural((id) => r.existe(id), num, I, islas), firme = (x: number, y: number, z: number) => suelo.has(m.get(x, y, z)) && suelo.has(m.get(x, y - 1, z)) && suelo.has(m.get(x, y - 2, z)) && suelo.has(m.get(x, y - 3, z));
    const puntas: Vec3[] = [], R = Math.ceil(I.r), id = `${I.x},${I.z}`;
    for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) {
      if (!m.dentro(x, 0, z) || Math.hypot(x - I.x, z - I.z) > I.r) continue;
      const y = cima(m, x, z);
      if (y >= I.y + 8 && !m.get(x, y + 1, z) && firme(x, y, z)) puntas.push([x, y + 1, z]);
    }
    puntas.sort((a, b) => b[1] - a[1]);
    const alta = puntas[0];
    if (!alta || alta[1] - 1 < I.y + MONTE) continue;
    const R0 = refugio(ctx, r, I, puntas, suelo, alta), lejosDe = (p: Vec3, q: readonly number[] | undefined, d: number) => !q || Math.hypot(p[0] - q[0]!, p[2] - q[2]!) >= d;
    if (R0) refugios.push({ ...R0, id });
    const libre = (p: Vec3) => !m.get(...p) && !m.get(p[0], p[1] + 1, p[2]) && lejosDe(p, R0?.centro, 7);
    // La punta queda libre: ahí puede haber una flor que alguien fue a buscar.
    const nido = puntas.find((p) => p[1] - 1 >= I.y + MONTE && lejosDe(p, alta, 5) && libre(p)) ?? null;
    if (nido) m.poner(...nido, num(NIDO));
    const celestitas: Vec3[] = [], casillas = new Set<string>();
    for (const p of [...puntas].sort((a, b) => a[2] - b[2] || a[0] - b[0])) {
      const c = `${Math.floor(p[0] / 3)},${Math.floor(p[2] / 3)}`;
      if (p[1] - 1 < I.y + MONTE + 1 || casillas.has(c)) continue;
      casillas.add(c);
      if (azar() * CADA < 1 && libre(p) && lejosDe(p, alta, 2) && celestitas.length < TOPE) celestitas.push(p);
    }
    for (const p of celestitas) m.poner(...p, num(CELESTITA));
    const media = puntas.filter((p) => p[1] - 1 < I.y + MONTE + 6 && libre(p)), pasto = media[Math.floor(azar() * media.length)];
    montes.push({ id, pasto: pasto ? [pasto[0] + 0.5, pasto[1], pasto[2] + 0.5] : null, nido, cima: alta, celestitas });
  }
  datos.refugios = refugios;
  datos.montes = montes;
}
/** `mundo.techo` se calcula recién al terminar el mundo. */
function cima(m: Mundo, x: number, z: number): number { return m.cima(x, z); }

/** Cabaña de 5 × 5 con techo a dos aguas, en el lugar más parejo de la ladera. */
function refugio({ mundo: m, num }: ContextoGeneracion, r: Pick<Registro, 'existe'>, I: Isla, puntas: readonly Vec3[], suelo: ReadonlySet<number>, alta: Vec3): Omit<Refugio, 'id'> | null {
  let mejor: { x: number; y: number; z: number; d: number; malo: number } | null = null;
  const altos = new Planilla(), alto = (x: number, z: number) => (m.dentro(x, 0, z) ? altos.get(m.columna(x, z)) : undefined);
  for (const [x, y, z] of puntas) altos.set(m.columna(x, z), y - 1);
  for (const [x, , z] of puntas) {
    if (Math.hypot(x - alta[0], z - alta[2]) < 6) continue;
    const hs: number[] = [];
    let bajo = Infinity, sube = -Infinity;
    // Al primer hueco, o en cuanto es demasiado desparejo, ya no sirve.
    for (let c = -3; c <= 3 && hs.length === (c + 3) * 7; c++) for (let a = -3; a <= 3; a++) { const h = alto(x + a, z + c); if (h === undefined) break; bajo = Math.min(bajo, h); sube = Math.max(sube, h); if (sube - bajo > DESPAREJO) break; hs.push(h); }
    if (hs.length < 49) continue;
    const orden = [...hs].sort((a, b) => a - b), y = orden[24]!, desnivel = orden[48]! - orden[0]!;
    if (desnivel > DESPAREJO || y < I.y + REFUGIO[0] || y > I.y + REFUGIO[1] || y > 54) continue;
    for (let d = 0; d < 4; d++) {
      // Se sale caminando: adelante de la puerta el piso está al mismo nivel, o a un escalón.
      const [dx, dz] = LADOS[d]!, salida = [3, 4, 5].map((k) => alto(x + dx * k, z + dz * k) ?? -9);
      if (salida.some((h) => Math.abs(h - y) > 1)) continue;
      const malo = desnivel + salida.reduce((s, h) => s + Math.abs(h - y), 0) * 0.5;
      if (!mejor || malo < mejor.malo) mejor = { x, y, z, d, malo };
    }
  }
  if (!mejor) return null;
  const { x, y, z, d } = mejor, [dx, dz] = LADOS[d]!, antes = new Map<number, number>();
  /** `v` va hacia la puerta y `u` de costado. */
  const en = (u: number, h: number, v: number): Vec3 => [x + dx * v - dz * u, y + h, z + dz * v + dx * u];
  const poner = (u: number, h: number, v: number, id: string): void => {
    const p = en(u, h, v), i = m.indice(...p), b = id ? num(id) : 0;
    if (m.celdas[i] === b) return;
    if (!antes.has(i)) antes.set(i, m.celdas[i]!);
    m.poner(...p, b);
  };
  const con = (...ids: string[]) => ids.find((id) => !id || r.existe(id)) ?? '';
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
    for (let h = 1; h <= 8; h++) if (m.get(...en(u, h, v))) poner(u, h, v, '');
    // Cimientos hasta donde haya roca.
    const adentro = Math.max(Math.abs(u), Math.abs(v)) <= 2;
    for (let h = 0; h > -6 && (h === 0 || !suelo.has(m.get(...en(u, h, v)))); h--) if (h === 0 && adentro) poner(u, h, v, 'base:tabla'); else if (!m.get(...en(u, h, v))) poner(u, h, v, 'base:pizarra');
  }
  for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) {
    const cu = Math.abs(u) === 2, cv = Math.abs(v) === 2;
    if (cu || cv) for (let h = 1; h <= 3; h++) poner(u, h, v, cu && cv ? 'base:tronco' : h === 1 ? 'base:pizarra' : 'base:tabla');
  }
  // El frente en punta queda del lado de la puerta.
  for (let h = 0; h <= 3; h++) for (let v = -3; v <= 3; v++) for (const s of h === 3 ? [0] : [-1, 1]) {
    poner(s * (3 - h), 3 + h, v, 'base:tronco');
    if (h && Math.abs(v) === 2) for (let u = -2 + h; u <= 2 - h; u++) poner(u, 3 + h, v, 'base:tabla');
  }
  poner(0, 1, 2, ''); poner(0, 2, 2, '');
  for (const u of [-2, 2]) poner(u, 2, 0, con('muebles:ventana', ''));
  poner(-1, 1, -1, con('muebles:hogar', FOGATA));
  poner(1, 1, -1, CATRE);
  poner(1, 1, 1, ALACENA);
  const c = en(0, 1, 0), e = en(0, 1, 4), a = en(1, 1, 1);
  return { centro: c, entrada: [e[0], (alto(e[0], e[2]) ?? y) + 1, e[2]], alacena: a, antes: [...antes] };
}
const LADOS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;

/* ---- Partidas de antes ---- */
export function pisado(m: Mundo, { centro: [x, y, z], antes }: Refugio): boolean {
  const suyas = new Set(antes.map(([i]) => i));
  for (const i of m.cambios.keys()) { if (suyas.has(i)) return true; const [a, b, c] = m.posicion(i); if (Math.hypot(a - x, c - z) < 7 && Math.abs(b - y) < 10) return true; }
  return false;
}
export function quitar(m: Mundo, { antes }: Refugio): void { for (const [i, b] of antes) if (!m.cambios.has(i)) { m.cambiar(...m.posicion(i), b); m.cambios.delete(i); } }
/** Saca los cristales y el nido que quedaron en el aire o al lado de algo que se construyó antes de que existieran. */
export function despejar(m: Mundo, r: Registro, q: Montana): void {
  const mano = [...m.cambios.keys()].map((i) => m.posicion(i)), sobra = ([x, y, z]: Vec3) => !m.solido(x, y - 1, z) || mano.some(([a, b, c]) => Math.abs(a - x) < 3 && Math.abs(b - y) < 4 && Math.abs(c - z) < 3);
  const sacar = (p: Vec3, id: string) => { const i = m.indice(...p); if (sobra(p)) { if (m.celdas[i] === r.num(id) && !m.cambios.has(i)) { m.cambiar(...p, 0); m.cambios.delete(i); } return true; } return false; };
  for (const p of q.celestitas) sacar(p, CELESTITA);
  if (q.nido) sacar(q.nido, NIDO);
}
