import { hash2, ruido } from '../../motor/azar';
import { RUMBOS } from '../../motor/formas';
import { ALTO, type Mundo } from '../../motor/mundo';
import { Planilla } from '../../motor/planilla';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Corriente } from '../corrientes/trazado';
import type { Poblado } from '../vecindad/trazado';
import { Obra, Pincel } from './pincel';
import type { Azar, Celdas, Ciudad, Amurallada, Edificio, Plano } from './tipos';

/** Hasta dónde llega una ciudad, desde el medio de su plaza, y el radio de la plaza. */
const LARGO = 30, RADIO = 24, PLAZA = 6;
/** Lo que se está dispuesto a cavar y a rellenar, el aire que se despeja encima, y lo que sobresale una copa de su tronco. */
/** … cuánto hay que dejar libre arriba de una cueva, y lo más alta que puede estar la plaza para que entren las torres. */
const HONDO = 2, TECHO = 40;
const CAVA = 9, RELLENA = 6, DESPEJA = 24, COPA = 4.5;
/** Cuánto se corre del medio de un lugar reservado para ella. */
const RESERVADO = 8;
/** Edificios que tiene que tener por lo menos para que valga la pena, con cuántos ya no se busca más, y cuántos lugares se prueban. */
const MINIMO = 8, MUCHOS = 15, INTENTOS = 14;
/** Entre un farol y otro, y entre torre y torre de la muralla. */
const FAROLES = 6, TORRES = 13;
const N = LARGO * 2 + 1, en = (dx: number, dz: number) => (dz + LARGO) * N + dx + LARGO, dentro = (dx: number, dz: number) => Math.abs(dx) <= LARGO && Math.abs(dz) <= LARGO;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Qué hay en cada celda de la planta. */
const LIBRE = 0, CASA = 1, CALLE = 2, SENDA = 3, MURO = 4, ADARVE = 5, COSA = 6, ALERO = 7;

interface Lote { x0: number; x1: number; z0: number; z1: number; y: number }
/** Metros de cada celda al medio, y si es de la plaza. */
const LEJOS = new Float64Array(N * N), EN_PLAZA = new Uint8Array(N * N);
for (let dz = -LARGO; dz <= LARGO; dz++) for (let dx = -LARGO; dx <= LARGO; dx++) { const d = Math.hypot(dx, dz); LEJOS[en(dx, dz)] = d; EN_PLAZA[en(dx, dz)] = d <= PLAZA + 0.4 ? 1 : 0; }
/** Lo mismo que `LADOS` y `OCHO`, en pasos dentro de la planta. Sirven donde no se llega al borde: una ciudad nunca pasa de `RADIO` y un poco. */
const LADO = [1, -1, N, -N] as const, VUELTA = [1, -1, N, -N, N + 1, 1 - N, N - 1, -N - 1] as const;
/** Cuántas celdas hay de cada altura, para `media`. Las alturas pueden bajar de cero en lo que queda afuera. */
const HOLGURA = 64, cuantas = new Uint16Array(HOLGURA + ALTO * 2);
/** Lado de las tablas de `contar`: una fila y una columna más, en cero. */
const SUMA = N + 1;
/** Las celdas que faltan mirar en `alcanza`. */
const porVer = new Uint16Array(N * N);
const cadaUna = (f: (dx: number, dz: number, i: number) => void): void => { for (let dz = -LARGO; dz <= LARGO; dz++) for (let dx = -LARGO; dx <= LARGO; dx++) f(dx, dz, en(dx, dz)); };
/** Pasos de una celda a un rectángulo. */
const pasos = (l: Lote, x: number, z: number): number => Math.max(l.x0 - x, 0, x - l.x1) + Math.max(l.z0 - z, 0, z - l.z1);
const entreLotes = (a: Lote, b: Lote): number => Math.max(a.x0 - b.x1, 0, b.x0 - a.x1) + Math.max(a.z0 - b.z1, 0, b.z0 - a.z1);

/** Metros alrededor de un pueblo que se miran al fundar una ciudad: lo que está más lejos no le llega. */
const ALREDEDORES = 110;
/** Entre qué columnas está cada lista de celdas. Cada ciudad pregunta por todas, y casi todas le quedan lejos. */
const cajas = new WeakMap<Celdas, { largo: number; x0: number; x1: number; z0: number; z1: number }>();
function lejosDe(l: Celdas, m: Mundo, px: number, pz: number): boolean {
  let c = cajas.get(l);
  if (c?.largo !== l.length) {
    c = { largo: l.length, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    for (const [i] of l) { const [x, , z] = m.posicion(i); if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (z < c.z0) c.z0 = z; if (z > c.z1) c.z1 = z; }
    cajas.set(l, c);
  }
  return c.x0 - px > ALREDEDORES || px - c.x1 > ALREDEDORES || c.z0 - pz > ALREDEDORES || pz - c.z1 > ALREDEDORES;
}

/** Lo que ya ocupa un lugar en el mundo: hasta qué altura llega en cada columna, y qué celdas son. Lo hondo no molesta. */
/** Lo que hicieron otros y no se puede tapar. `aire` es cuánto dejar libre encima de una boca o de un cofre: a una ciudad en el suelo le conviene todo. */
export function ajeno({ mundo: m, datos, previos }: ContextoGeneracion, propio: Poblado, aire = 99, /** Metros a la redonda de una boca o de un cofre. */ cerca = 4): { tope: Planilla; celdas: Set<number> } {
  const tope = new Planilla(), celdas = new Set<number>();
  const cuidar = (x: number, y: number, z: number, r: number) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (m.dentro(x + dx, 0, z + dz)) { const k = m.columna(x + dx, z + dz); if ((tope.get(k) ?? -1) < y) tope.set(k, y); } };
  const [px, , pz] = propio.centro;
  const suyas = (l: Celdas | undefined, r: number) => { if (l?.length && lejosDe(l, m, px, pz)) return; for (const [i] of l ?? []) { const [x, y, z] = m.posicion(i); if (Math.abs(x - px) > ALREDEDORES || Math.abs(z - pz) > ALREDEDORES) continue; celdas.add(i); cuidar(x, y, z, r); } };
  for (const de of [datos, previos]) {
    for (const k of ['ruinas', 'cuevas', 'liquidos', 'leyendas', 'refugios', 'estructuras']) for (const { antes } of (de[k] as { antes?: Celdas }[] | undefined) ?? []) suyas(antes, 1);
    // Los demás pueblos y las ciudades que ya están: dos vecinos no se pisan.
    for (const k of ['vecindad', 'ciudades']) for (const q of (de[k] as (Poblado | Ciudad)[] | undefined) ?? []) if (q !== propio) suyas(q.antes, 1);
    // Las bocas, con lugar de sobra para que no las tape ningún alero.
    for (const { boca, ruta: [entra] } of (de.cuevas as { boca: Vec3; ruta: Vec3[] }[] | undefined) ?? []) for (const p of [boca, entra ?? boca]) cuidar(p[0], p[1] + aire, p[2], cerca);
    // Y los cofres de las ruinas, para que no queden en un pozo.
    for (const { cofre } of (de.ruinas as { cofre: Vec3 }[] | undefined) ?? []) cuidar(cofre[0], cofre[1] + aire, cofre[2], cerca);
    // Los que flotan aparte: sus repuestos también tienen que seguir libres.
    for (const k of ['granfaro', 'mar']) for (const s of (de[k] as { sitios?: { obra?: Celdas; centro?: Vec3; radio?: number; puente?: number[] }[] } | undefined)?.sitios ?? []) {
      suyas(s.obra, 2);
      for (const i of s.puente ?? []) cuidar(...m.posicion(i), 2);
      if (s.centro && s.radio) cuidar(s.centro[0], 99, s.centro[2], Math.ceil(s.radio) + 2);
    }
    for (const q of (de.montes as { nido: Vec3 | null; celestitas: Vec3[] }[] | undefined) ?? []) for (const p of [...q.celestitas, ...(q.nido ? [q.nido] : [])]) cuidar(...p, 0);
    for (const a of (de.corrientes as Corriente[] | undefined) ?? []) cuidar(Math.round(a.x), 99, Math.round(a.z), Math.ceil(a.radio) + 1);
  }
  return { tope, celdas };
}

/** Convierte un pueblo en ciudad. Si no hay lugar devuelve null, y no cambió nada. */
export function fundar(ctx: ContextoGeneracion, t: Poblado, cultura: Amurallada, azar: Azar, porque: (motivo: string) => void = () => {}): Ciudad | null {
  const { mundo: m, num, semilla, biomas, islas } = ctx, { tope, celdas } = ajeno(ctx, t), o = new Obra(m, num, celdas);
  const propio = cultura.bioma ? biomas.find((b) => b.id === cultura.bioma) : undefined;
  const isla = propio ? { x: t.centro[0], z: t.centro[2], r: RESERVADO, bioma: propio } : islas.filter((i) => i.bioma && (i.tipo === 'grande' || i.tipo === 'comarca')).sort((a, b) => Math.hypot(a.x - t.centro[0], a.z - t.centro[2]) - Math.hypot(b.x - t.centro[0], b.z - t.centro[2]))[0]!, suelo = isla.bioma!.suelo;
  const suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num));
  // Primero el lugar vuelve a ser como era antes del pueblo.
  for (const [i, b] of t.antes) o.terreno(...m.posicion(i), b);
  const no = (motivo: string): null => { porque(motivo); for (const [i, b] of o.antes) m.celdas[i] = b; return null; };

  /* ---- Dónde ---- */
  const piso = new Planilla();
  const suelto = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z);
    let y = piso.get(k);
    if (y === undefined) { y = ALTO - 1; while (y >= 0 && !suelos.has(m.get(x, y, z))) y--; piso.set(k, y); }
    return y;
  };
  const tapado = (x: number, z: number, h: number): boolean => { if (!m.dentro(x, 0, z)) return true; const y = suelto(x, z); return (tope.get(m.columna(x, z)) ?? -1) > (y < 0 ? h : Math.min(y, h)) - HONDO; };
  const sitios: { c: number; pos: Vec3 }[] = [];
  const L = Math.ceil(isla.r);
  for (let cz = isla.z - L; cz <= isla.z + L; cz += 2) for (let cx = isla.x - L; cx <= isla.x + L; cx += 2) {
    if (!m.dentro(cx - RADIO, 0, cz - RADIO) || !m.dentro(cx + RADIO, 0, cz + RADIO)) continue;
    const altos: number[] = [];
    for (let b = -8; b <= 8; b += 2) for (let a = -8; a <= 8; a += 2) { const y = suelto(cx + a, cz + b); if (y >= 3) altos.push(y); }
    if (altos.length < 50) continue;
    const h = Math.min(TECHO, altos.sort((a, b) => a - b)[altos.length >> 1]!);
    let c = 0, mal = false;
    for (let b = -RADIO; b <= RADIO; b += 2) for (let a = -RADIO; a <= RADIO; a += 2) {
      const d = Math.hypot(a, b);
      if (d > RADIO) continue;
      const y = suelto(cx + a, cz + b);
      if (tapado(cx + a, cz + b, h)) { c += 9; mal ||= d < PLAZA + 1; } else c += y < 3 ? 5 : Math.min(9, Math.max(0, Math.abs(y - h) - d * 0.15));
    }
    if (!mal) sitios.push({ c, pos: [cx, h, cz] });
  }
  // Se planea en los mejores lugares, algo separados entre sí, y queda el que más edificios da.
  const elegidos: Vec3[] = [];
  for (const { pos } of sitios.sort((a, b) => a.c - b.c)) if (elegidos.length < INTENTOS && elegidos.every((q) => Math.hypot(q[0] - pos[0], q[2] - pos[2]) >= 4)) elegidos.push(pos);
  type Plan = Exclude<ReturnType<typeof planear>, string>;
  let plan: Plan | null = null, motivo = 'lugar';
  for (const pos of elegidos) {
    const p = planear(pos);
    if (typeof p === 'string') { if (!plan) motivo = p; } else if (!plan || p.edificios.length > plan.edificios.length) plan = p;
    if (plan && plan.edificios.length >= MUCHOS) break;
  }
  if (!plan) return no(motivo);
  const { X, h, Z, g, es, uso, cola, muro, adarve, T, frentes, edificios, lado, abiertas, dique, puesto, plaza, llega } = plan, vedado = (x: number, z: number) => tapado(x, z, h);

  function planear([X, h, Z]: Vec3) {

  /* ---- La forma ---- */
  const g = new Int16Array(N * N).fill(-1), forma = new Uint8Array(N * N), vedado = (x: number, z: number) => tapado(x, z, h);
  cadaUna((dx, dz, i) => {
    const d = LEJOS[i]!, x = X + dx, z = Z + dz, y = suelto(x, z);
    g[i] = y < 3 ? -1 : y;
    if (d <= PLAZA + 1) { forma[i] = 1; return; }
    const borde = RADIO + (ruido(x * 0.13, z * 0.13, semilla + 71) - 0.5) * 5;
    if (d <= borde && !vedado(x, z) && (y < 3 ? d <= borde - 1.5 : y - h <= Math.min(CAVA, d - PLAZA + 1) && h - y <= RELLENA)) forma[i] = 1;
  });
  // Sin puntas ni agujeros: la muralla tiene que ser una curva limpia.
  for (let k = 0; k < 4; k++) {
    const nueva = forma.slice();
    cadaUna((dx, dz, i) => {
      if (LEJOS[i]! <= PLAZA + 1 || Math.max(Math.abs(dx), Math.abs(dz)) >= LARGO - 1) return;
      let n = 0;
      for (const p of VUELTA) n += forma[i + p]!;
      nueva[i] = n >= 5 && !vedado(X + dx, Z + dz) ? 1 : n <= 3 ? 0 : forma[i]!;
    });
    forma.set(nueva);
  }
  const unida = new Uint8Array(N * N), cola: [number, number][] = [[0, 0]];
  unida[en(0, 0)] = 1;
  for (const [x, z] of cola) for (const [a, b] of LADOS) { const i = en(x + a, z + b); if (dentro(x + a, z + b) && forma[i] && !unida[i]) { unida[i] = 1; cola.push([x + a, z + b]); } }
  const uso = new Uint8Array(N * N), es = (dx: number, dz: number) => dentro(dx, dz) && !!unida[en(dx, dz)];
  const muro: [number, number][] = [], adarve: [number, number][] = [];
  for (const [x, z] of cola) if (OCHO.some(([a, b]) => !es(x + a, z + b))) { uso[en(x, z)] = MURO; muro.push([x, z]); }
  for (const [x, z] of cola) if (!uso[en(x, z)] && LADOS.some(([a, b]) => uso[en(x + a, z + b)] === MURO)) adarve.push([x, z]);
  for (const [x, z] of adarve) uso[en(x, z)] = ADARVE;

  /* ---- Las alturas: nunca más de un escalón entre una celda y la de al lado ---- */
  const T = new Int16Array(N * N);
  cadaUna((dx, dz, i) => {
    let s = 0, n = 0;
    for (let b = Math.max(-2, -LARGO - dz); b <= 2; b++) for (let a = -2; a <= 2; a++) { const j = i + a + b * N; if (unida[j] && g[j]! >= 0) { s += g[j]!; n++; } }
    const sale = Math.max(0, Math.abs(dx) + Math.abs(dz) - PLAZA - 2);
    T[i] = Math.max(h - sale, Math.min(h + sale, n ? Math.round(s / n) : h));
  });
  for (let k = 0, sigue = true; sigue && k < N; k++) { sigue = false; cadaUna((dx, dz, i) => {
    let y = T[i]!;
    if (dx < LARGO) y = Math.min(y, T[i + 1]! + 1);
    if (dx > -LARGO) y = Math.min(y, T[i - 1]! + 1);
    if (dz < LARGO) y = Math.min(y, T[i + N]! + 1);
    if (dz > -LARGO) y = Math.min(y, T[i - N]! + 1);
    if (y < T[i]!) { T[i] = y; sigue = true; }
  }); }
  const lotes: Lote[] = [{ x0: -PLAZA, x1: PLAZA, z0: -PLAZA, z1: PLAZA, y: h }], cabe = (l: Lote) => lotes.every((o) => Math.abs(o.y - l.y) <= entreLotes(o, l));
  /** La altura más parecida a la del terreno que se lleva bien con lo que ya está. */
  const nivel = (l: Omit<Lote, 'y'>, y: number, margen = 3): number | null => {
    let baja = -99, sube = 99;
    for (const o of lotes) { const d = entreLotes(o, { ...l, y }); baja = Math.max(baja, o.y - d); sube = Math.min(sube, o.y + d); }
    const q = Math.max(baja, Math.min(sube, y));
    return baja > sube || Math.abs(q - y) > margen ? null : q;
  };
  const media = (l: Omit<Lote, 'y'>): [y: number, desnivel: number] => {
    // Son pocas alturas distintas: se cuentan en vez de ordenarlas.
    let baja = Infinity, sube = -Infinity, n = 0;
    for (let z = l.z0; z <= l.z1; z++) for (let i = en(l.x0, z), fin = en(l.x1, z); i <= fin; i++) { const y = T[i]!; cuantas[y + HOLGURA]!++; if (y < baja) baja = y; if (y > sube) sube = y; n++; }
    let medio = baja;
    for (let van = cuantas[medio + HOLGURA]!; van <= n >> 1; van += cuantas[medio + HOLGURA]!) medio++;
    cuantas.fill(0, baja + HOLGURA, sube + HOLGURA + 1);
    return [medio, sube - baja];
  };

  const honda = (l: Lote): number => { let y = -1; for (let z = l.z0; z <= l.z1; z++) for (let x = l.x0; x <= l.x1; x++) y = Math.max(y, tope.get(m.columna(X + x, Z + z)) ?? -1); return y; };

  /* ---- Dónde va cada cosa ---- */
  const edificios: (Edificio & { p: Plano })[] = [], frentes: [number, number][] = [];
  const planta = (x: number, z: number, giro: number, ancho: number, fondo: number): Omit<Lote, 'y'> => {
    const W = (ancho - 1) / 2, [fx, fz] = RUMBOS[giro]!, a = x - fx * (fondo - 1), b = z - fz * (fondo - 1);
    return { x0: Math.min(x, a) - (fx ? 0 : W), x1: Math.max(x, a) + (fx ? 0 : W), z0: Math.min(z, b) - (fz ? 0 : W), z1: Math.max(z, b) + (fz ? 0 : W) };
  };
  const plaza = (x: number, z: number) => EN_PLAZA[en(x, z)] === 1;
  /** Con la vereda del frente, que queda a la altura de la puerta. */
  const conFrente = (l: Omit<Lote, 'y'>, giro: number): Omit<Lote, 'y'> => { const [fx, fz] = RUMBOS[giro]!; return { x0: l.x0 + Math.min(0, fx), x1: l.x1 + Math.max(0, fx), z0: l.z0 + Math.min(0, fz), z1: l.z1 + Math.max(0, fz) }; };
  /* Para saber si un edificio entra no se mira celda por celda: se cuentan una vez las que no sirven, sumadas desde la esquina, y después alcanza con cuatro cuentas por rectángulo. */
  const ocupada = new Uint16Array(SUMA * SUMA), cerrada = new Uint16Array(SUMA * SUMA), transitada = new Uint16Array(SUMA * SUMA);
  const contar = (): void => {
    for (let z = 0, i = 0; z < N; z++) for (let x = 0, a = 0, b = 0, c = 0; x < N; x++, i++) {
      const u = uso[i]!, k = (z + 1) * SUMA + x + 1;
      if (u !== LIBRE || EN_PLAZA[i]) a++;
      if (!unida[i] || u === MURO || u === CASA) b++;
      if (u === CALLE || u === SENDA || u === COSA) c++;
      ocupada[k] = ocupada[k - SUMA]! + a; cerrada[k] = cerrada[k - SUMA]! + b; transitada[k] = transitada[k - SUMA]! + c;
    }
  };
  const hay = (s: Uint16Array, x0: number, x1: number, z0: number, z1: number): boolean => { const a = x0 + LARGO, b = x1 + LARGO + 1, c = (z0 + LARGO) * SUMA, d = (z1 + LARGO + 1) * SUMA; return s[d + b]! - s[c + b]! - s[d + a]! + s[c + a]! > 0; };
  /** Hay que llamar antes a `contar`. */
  const entra = (l: Omit<Lote, 'y'>, giro: number): boolean => {
    const [fx, fz] = RUMBOS[giro]!;
    if (l.x0 <= -LARGO || l.x1 >= LARGO || l.z0 <= -LARGO || l.z1 >= LARGO || !Number.isInteger(l.x0) || !Number.isInteger(l.z0)) return false;
    if (hay(ocupada, l.x0, l.x1, l.z0, l.z1) || hay(cerrada, l.x0 - 1, l.x1 + 1, l.z0 - 1, l.z1 + 1)) return false;
    // Por el frente sí puede pasar una calle.
    return !hay(transitada, fx < 0 ? l.x0 : l.x0 - 1, fx > 0 ? l.x1 : l.x1 + 1, fz < 0 ? l.z0 : l.z0 - 1, fz > 0 ? l.z1 : l.z1 + 1);
  };
  /** Pasos hasta una calle o la plaza, o 8 si no hay a la vista. */
  const aLaCalle = (aca: number, x: number, z: number, fx: number, fz: number): number => { for (let k = 1; k <= 5; k++) { const i = aca + (fx + fz * N) * k; if (es(x + fx * k, z + fz * k) && (uso[i] === CALLE || EN_PLAZA[i])) return k; } return 8; };
  const cambios: [number, number][][] = [];
  const ocupar = (l: Lote, x: number, z: number, giro: number) => {
    const [fx, fz] = RUMBOS[giro]!, hechos: [number, number][] = [];
    lotes.push({ ...conFrente(l, giro), y: l.y });
    for (let b = l.z0 - 1; b <= l.z1 + 1; b++) for (let a = l.x0 - 1; a <= l.x1 + 1; a++) {
      const i = en(a, b), adentro = a >= l.x0 && a <= l.x1 && b >= l.z0 && b <= l.z1;
      if (adentro || (uso[i] === LIBRE && !plaza(a, b))) { hechos.push([i, uso[i]!]); uso[i] = adentro ? CASA : ALERO; }
    }
    for (const k of [1, 2]) { const i = en(x + fx * k, z + fz * k); if (uso[i] === LIBRE || uso[i] === ALERO) { hechos.push([i, uso[i]!]); uso[i] = SENDA; } }
    cambios.push(hechos);
  };
  const soltar = () => { lotes.pop(); for (const [i, u] of cambios.pop()!.reverse()) uso[i] = u; };

  // El salón mira a la plaza, del lado más alto, y se sube a él por una escalinata.
  let lado = -1;
  contar();
  for (const p of cultura.salones) {
    let mejor: { l: Lote; x: number; z: number; giro: number; malo: number } | null = null;
    for (let giro = 0; giro < 4; giro++) for (let corre = -3; corre <= 3; corre++) for (let aire = 2; aire <= 3; aire++) {
      const [fx, fz] = RUMBOS[giro]!, x = -fx * (PLAZA + aire) + (fx ? 0 : corre), z = -fz * (PLAZA + aire) + (fz ? 0 : corre), a = planta(x, z, giro, p.ancho, p.fondo);
      if (!entra(a, giro)) continue;
      const [y, desnivel] = media(a), l = { ...a, y: Math.min(h + aire, Math.max(h + 2, y)) }, malo = Math.abs(corre) + desnivel - (y - h) * 2;
      if (l.y - y > 6 || honda(l) >= l.y - cultura.sotano - 1 || !cabe(l) || (mejor && mejor.malo <= malo)) continue;
      mejor = { l, x, z, giro, malo };
    }
    if (!mejor) continue;
    const { l, x, z, giro } = mejor, [fx, fz] = RUMBOS[giro]!;
    ocupar(l, x, z, giro);
    edificios.push({ p, plano: p.id, giro, pos: [x, l.y, z], ancho: p.ancho, fondo: p.fondo });
    lado = (giro + 2) % 4;
    for (let k = 1; k <= 3; k++) for (let c = -1; c <= 1; c++) { const a = x + fx * k + (fx ? 0 : c), b = z + fz * k + (fz ? 0 : c); if ([LIBRE, ALERO, SENDA].includes(uso[en(a, b)]!)) uso[en(a, b)] = CALLE; }
    frentes.push([x + fx, z + fz]);
    break;
  }
  if (lado < 0) return 'salón';

  // Avenidas desde la plaza, y una puerta de la muralla en la que mejor sale.
  const avenidas = [0, 1, 2, 3].filter((k) => k !== lado).map((k) => {
    const [fx, fz] = RUMBOS[k]!, celdas: [number, number][] = [];
    let n = PLAZA;
    const libre = (s: number) => [-1, 0, 1].every((c) => { const a = fx * s + (fx ? 0 : c), b = fz * s + (fz ? 0 : c); return es(a, b) && ![CASA, MURO, ADARVE].includes(uso[en(a, b)]!); });
    while (libre(n + 1)) { n++; for (let c = -1; c <= 1; c++) celdas.push([fx * n + (fx ? 0 : c), fz * n + (fz ? 0 : c)]); }
    // Hasta que las tres celdas de ancho estén afuera.
    let fin = n;
    while ([-1, 0, 1].some((c) => es(fx * (fin + 1) + (fx ? 0 : c), fz * (fin + 1) + (fz ? 0 : c)))) fin++;
    const afuera = [1, 2, 3].map((s) => { const a = fx * (fin + s), b = fz * (fin + s); return dentro(a, b) && !vedado(X + a, Z + b) ? g[en(a, b)]! : -1; });
    const salto = afuera.reduce((s, y) => s + (y < 0 ? 20 : Math.min(20, Math.abs(y - T[en(fx * n, fz * n)]!))), 0);
    return { k, fx, fz, n, fin, celdas, salto, opuesta: k === (lado + 2) % 4 };
  }).sort((a, b) => a.salto - Number(a.opuesta) * 4 - (b.salto - Number(b.opuesta) * 4));
  for (const { celdas } of avenidas) for (const [x, z] of celdas) if (uso[en(x, z)] === LIBRE) uso[en(x, z)] = CALLE;
  // La primera siempre tiene puerta; las demás, sólo si del otro lado se puede seguir caminando.
  const abiertas = avenidas.filter((a, i) => a.fin < LARGO - 2 && a.n > PLAZA + 1 && (!i || a.salto < 9));
  if (!abiertas.length) return 'puertas';
  for (const { fx, fz, n, fin } of abiertas) for (let s = n; s <= fin; s++) for (const c of [-2, 2]) { const i = en(fx * s + (fx ? 0 : c), fz * s + (fz ? 0 : c)); if (uso[i] === LIBRE) uso[i] = COSA; }

  // El puesto en la plaza, y el muelle a cielo abierto cerca de la puerta principal.
  const [px, pz] = RUMBOS[(lado + 1) % 4]!, [qx, qz] = RUMBOS[lado]!, puesto: [number, number] = [px * 4 + qx * 3, pz * 4 + qz * 3];
  const A = abiertas[0]!, cerca = (l: [number, number][], a: number, b: number) => l.sort((p, q) => Math.hypot(p[0] - a, p[1] - b) - Math.hypot(q[0] - a, q[1] - b))[0];
  const dique = cerca(cola.filter(([x, z]) => uso[en(x, z)] === LIBRE && !plaza(x, z) && LADOS.some(([a, b]) => uso[en(x + a, z + b)] === CALLE)), A.fx * A.n, A.fz * A.n);
  if (!dique) return 'muelle';
  uso[en(...dique)] = COSA;

  /** A dónde se llega a pie desde la plaza. */
  const pasa = new Uint8Array(8);
  for (const u of [LIBRE, CALLE, SENDA]) pasa[u] = 1;
  /** `basta`: se deja de buscar en cuanto se llega a todas esas celdas, que son distintas entre sí. */
  const alcanza = (v = new Uint8Array(N * N), basta: ReadonlySet<number> | null = null): Uint8Array => {
    let hay = 0, faltan = basta ? basta.size : Infinity;
    v.fill(0);
    for (const x of [PLAZA - 1, 1 - PLAZA]) { v[en(x, 0)] = 1; porVer[hay++] = en(x, 0); if (basta?.has(en(x, 0))) faltan--; }
    for (let k = 0; k < hay && faltan > 0; k++) for (let l = 0; l < 4; l++) { const i = porVer[k]! + LADO[l]!; if (!v[i] && unida[i] && pasa[uso[i]!]) { v[i] = 1; porVer[hay++] = i; if (basta?.has(i)) faltan--; } }
    return v;
  };
  const prueba = new Uint8Array(N * N);
  for (const p of cultura.planos) for (let n = 0; n < p.cuantos; n++) {
    const posibles: { l: Lote; x: number; z: number; giro: number; malo: number }[] = [];
    contar();
    for (const [x, z] of cola) for (let giro = 0; giro < 4; giro++) {
      const aca = en(x, z);
      if (uso[aca] !== LIBRE) break;
      const [fx, fz] = RUMBOS[giro]!, paso = fx + fz * N;
      if (!unida[aca + paso] || !pasa[uso[aca + paso]!] || !unida[aca + paso * 2] || !pasa[uso[aca + paso * 2]!]) continue;
      const a = planta(x, z, giro, p.ancho, p.fondo);
      if (!entra(a, giro)) continue;
      const [y, desnivel] = media(a);
      if (desnivel > 4) continue;
      const mx = (a.x0 + a.x1) / 2, mz = (a.z0 + a.z1) / 2, calle = aLaCalle(aca, x, z, fx, fz);
      // Las casas se juntan: se prefiere el lugar que ya tiene algo al lado.
      let solo = 0;
      for (const [ex, ez] of LADOS) { const u = uso[en(Math.round(mx + ex * (p.ancho / 2 + 2)), Math.round(mz + ez * (p.fondo / 2 + 2)))]; if (u === LIBRE) solo++; }
      posibles.push({ l: { ...a, y }, x, z, giro, malo: Math.abs((Math.hypot(mx, mz) - PLAZA) / (RADIO - PLAZA) - p.lejos) * 7 + desnivel * 1.5 + calle * 0.8 + solo * 0.7 + azar() * 2 });
    }
    posibles.sort((a, b) => a.malo - b.malo);
    let puestos = 0;
    for (const { l, x, z, giro } of posibles) {
      if (puestos++ > 160) break;
      const y = nivel(conFrente(l, giro), l.y);
      if (y === null) continue;
      l.y = y;
      ocupar(l, x, z, giro);
      const [fx, fz] = RUMBOS[giro]!, puertas = new Set([...frentes, [x + fx, z + fz] as [number, number]].map(([a, b]) => en(a, b))), v = alcanza(prueba, puertas), alDique = () => LADOS.some(([a, b]) => v[en(dique[0] + a, dique[1] + b)]);
      if ([...puertas].every((i) => v[i]) && (alDique() || (alcanza(prueba), alDique()))) {
        edificios.push({ p, plano: p.id, giro, pos: [x, l.y, z], ancho: p.ancho, fondo: p.fondo });
        frentes.push([x + fx, z + fz]);
        break;
      }
      soltar();
    }
  }
  if (edificios.length < MINIMO) return `sólo ${edificios.length} edificios`;

  const llega = alcanza();
  // De cada puerta sale una senda hasta la calle más cercana.
  for (const f of frentes) {
    const viene = new Map<number, number>([[en(...f), -1]]), c: [number, number][] = [f];
    for (const [x, z] of c) {
      const i = en(x, z);
      if (uso[i] === CALLE || plaza(x, z)) { for (let q = i; q >= 0; q = viene.get(q)!) if (uso[q] === LIBRE) uso[q] = SENDA; break; }
      for (const [a, b] of LADOS) { const j = en(x + a, z + b), u = uso[j]!; if (es(x + a, z + b) && !viene.has(j) && (u === LIBRE || u === CALLE || u === SENDA)) { viene.set(j, i); c.push([x + a, z + b]); } }
    }
  }
  // Los pisos ya elegidos mandan: el resto del terreno se acomoda entre ellos.
  cadaUna((dx, dz, i) => { let baja = -99, sube = 99; for (const l of lotes) { const d = pasos(l, dx, dz); baja = Math.max(baja, l.y - d); sube = Math.min(sube, l.y + d); } T[i] = Math.max(baja, Math.min(sube, T[i]!)); });

  return { X, h, Z, g, es, uso, cola, muro, adarve, T, frentes, edificios, lado, abiertas, dique, puesto, plaza, llega };
  }

  /* ---- El terreno ---- */
  const relleno = num(suelo.relleno), arriba = num(suelo.cima), { paleta } = cultura, C = paleta.calle.map(num) as [number, number];
  const alisar = (dx: number, dz: number, y: number, tapa: number): void => {
    const x = X + dx, z = Z + dz, i = en(dx, dz);
    const desde = g[i]! < 0 ? y - 2 - Math.round(Math.max(0, RADIO + 1 - Math.hypot(dx, dz)) * 0.7) : Math.min(g[i]!, y);
    for (let k = Math.max(0, desde); k < y; k++) if (!m.solido(x, k, z)) o.terreno(x, k, z, relleno);
    o.terreno(x, y, z, tapa);
    for (let k = y + 1; k <= Math.max(y, h) + DESPEJA; k++) o.terreno(x, k, z, 0);
  };
  const hojas = new Set(['base:fronda', 'hongos:sombrero', 'hongos:laminilla', 'cerezos:flores', ...(cultura.arboles ? [cultura.arboles.hojas] : [])].filter((id) => ctxExiste(ctx, id)).map(num)), madera = new Set(['base:tronco', 'hongos:tallo', ...(cultura.arboles ? [cultura.arboles.tronco] : [])].filter((id) => ctxExiste(ctx, id)).map(num));
  const troncos: [number, number][] = [], copas: Vec3[] = [];
  cadaUna((dx, dz) => { if (es(dx, dz) || !m.dentro(X + dx, 0, Z + dz)) return; for (let y = h - 8; y < h + DESPEJA; y++) { const b = m.get(X + dx, y, Z + dz); if (madera.has(b)) troncos.push([dx, dz]); else if (hojas.has(b)) copas.push([dx, y, dz]); } });
  for (const [x, z] of cola) alisar(x, z, T[en(x, z)]!, arriba);
  for (const [x, y, z] of copas) if (Math.hypot(x, z) < RADIO + 7 && !troncos.some(([a, c]) => Math.hypot(a - x, c - z) <= COPA) && !vedado(X + x, Z + z)) o.terreno(X + x, y, Z + z, 0);
  const empedrar = (dx: number, dz: number, y: number) => o.poner(X + dx, y, Z + dz, C[hash2(X + dx, Z + dz, semilla + 5) > 0.35 ? 0 : 1]);

  /* ---- La muralla ---- */
  const piedra = num(paleta.muralla), almena = num(paleta.almena), { cerca } = cultura;
  const base = ([x, z]: [number, number]) => T[en(x, z)]!;
  muro.forEach((c) => {
    const [x, z] = c, y = base(c), fuera = OCHO.filter(([a, b]) => !es(x + a, z + b) && dentro(x + a, z + b)).map(([a, b]) => g[en(x + a, z + b)]!), hondo = Math.max(y - 9, Math.min(y, ...fuera.map((v) => (v < 0 ? y - 3 : v))));
    for (let k = hondo; k <= y + (cerca ? 1 : 4); k++) o.poner(X + x, k, Z + z, piedra);
    if ((x + z) & 1) o.poner(X + x, y + (cerca ? 2 : 5), Z + z, almena);
  });
  if (!cerca) for (const c of adarve) for (let k = 0; k <= 3; k++) o.poner(X + c[0], base(c) + k, Z + c[1], piedra);
  // Torres repartidas por el ángulo, lejos de las puertas.
  const bocas = abiertas.map((a) => [a.fx * a.fin, a.fz * a.fin] as [number, number]), torres: [number, number][] = [];
  for (const c of [...muro].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))) if ([...bocas].every((b) => Math.hypot(b[0] - c[0], b[1] - c[1]) > 7) && torres.every((b) => Math.hypot(b[0] - c[0], b[1] - c[1]) >= TORRES)) torres.push(c);
  if (!cerca) for (const [tx, tz] of torres) {
    const y = T[en(tx, tz)]!, p = new Pincel(o, X + tx, y, Z + tz, 0);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!m.dentro(X + tx + a, 0, Z + tz + b) || vedado(X + tx + a, Z + tz + b)) continue;
      // La pasarela atraviesa la torre.
      const paso = dentro(tx + a, tz + b) && uso[en(tx + a, tz + b)] === ADARVE;
      for (let k = es(tx + a, tz + b) ? 0 : -6; k <= 7; k++) if (!(paso && (k === 4 || k === 5))) p.poner(a, k, -b, paleta.muralla);
      if (a && b) p.poner(a, 8, -b, paleta.poste);
    }
    p.poner(0, 8, 0, paleta.farol);
    // Sin tejas, la torre termina en la luz.
    if (!paleta.techo) continue;
    for (let r = 2; r >= 0; r--) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const k = 9 + (2 - r), s = Math.abs(b) === r ? (b < 0 ? 0 : 2) : a < 0 ? 1 : 3;
      if (!r) o.poner(X + tx, y + k, Z + tz, num(paleta.losa ?? `${paleta.techo}-losa`)); else o.poner(X + tx + a, y + k, Z + tz + b, num(s ? `${paleta.techo}-${s}` : paleta.techo));
    }
    p.caja(-1, 1, 9, 9, -1, 1, paleta.teja);
    p.poner(0, 10, 0, paleta.teja);
  }

  /* ---- Calles, puertas y salidas ---- */
  for (const [x, z] of cola) { const i = en(x, z); if (uso[i] === CALLE || uso[i] === SENDA || (plaza(x, z) && uso[i] !== CASA)) empedrar(x, z, T[i]!); }
  const puertas: Vec3[] = [];
  for (const { fx, fz, n, fin } of abiertas) {
    const at = (s: number, c: number): [number, number] => [fx * s + (fx ? 0 : c), fz * s + (fz ? 0 : c)];
    let y = T[en(...at(n, 0))]!;
    for (let s = n + 1; s <= fin; s++) for (let c = -2; c <= 2; c++) {
      const [a, b] = at(s, c), piso = es(a, b) ? T[en(a, b)]! : T[en(...at(Math.min(s, fin), 0))]!;
      if (Math.abs(c) === 2) { if (es(a, b)) for (let k = 0; k <= (cerca ? 2 : 6); k++) o.poner(X + a, piso + k, Z + b, piedra); continue; }
      empedrar(a, b, piso);
      for (let k = 1; k <= 6; k++) o.poner(X + a, piso + k, Z + b, k > 3 && (cerca ? s === fin && k === 5 : s > n + 1) ? piedra : 0);
    }
    for (const c of [-2, 2]) { const [a, b] = at(n + 1, c); if (es(a, b)) o.poner(X + a, T[en(a, b)]! + (cerca ? 3 : 7), Z + b, num(paleta.farol)); }
    y = T[en(...at(Math.min(n, fin), 0))]!;
    // Dos torreones que se ven de lejos, con sus estandartes hacia afuera.
    const torreon = (c: number) => {
      const [a, b] = at(fin, c), [p, q] = at(fin + 1, c);
      if (!m.dentro(X + a, 0, Z + b) || vedado(X + a, Z + b)) return;
      for (let k = -4; k <= 7; k++) if (k > 0 || !m.solido(X + a, y + k, Z + b)) o.poner(X + a, y + k, Z + b, piedra);
      o.poner(X + a, y + 8, Z + b, num(paleta.farol));
      if (m.dentro(X + p, 0, Z + q) && !vedado(X + p, Z + q)) o.poner(X + p, y + 4, Z + q, num(paleta.estandarte));
    };
    if (fin > n) { torreon(-2); torreon(2); }
    const [ex, ez] = at(fin, 0);
    puertas.push([X + ex, y + 1, Z + ez]);
    // Afuera el camino baja o sube de a un escalón hasta encontrar el suelo; si no hay suelo, termina en un embarcadero.
    for (let s = fin + 1, muelle = 0; s <= fin + 12; s++) {
      const [a, b] = at(s, 0);
      if (!dentro(a, b) || !m.dentro(X + a, 0, Z + b) || [-1, 0, 1].some((c) => { const [p, q] = at(s, c); return !dentro(p, q) || !m.dentro(X + p, 0, Z + q) || vedado(X + p, Z + q); })) break;
      const v = g[en(a, b)]!;
      if (v < 0) { if (++muelle > 4) break; for (let c = -1; c <= 1; c++) { const [p, q] = at(s, c); if (g[en(p, q)]! < 0) o.poner(X + p, y, Z + q, num('base:tabla')); } continue; }
      if (muelle) break;
      y += Math.sign(v - y);
      for (let c = -1; c <= 1; c++) { const [p, q] = at(s, c); if (g[en(p, q)]! >= 0) { alisar(p, q, y, arriba); if (Math.abs(c) < 1) empedrar(p, q, y); } }
      if (v === y && s > fin + 2) break;
    }
  }
  // En las cuestas de piedra, un escalón que se sube sin saltar.
  for (const [x, z] of cola) {
    const i = en(x, z), calle = (j: number) => uso[j] === CALLE || uso[j] === SENDA;
    // Frente a una puerta no: el dintel no deja pasar parado encima.
    if (!calle(i) || frentes.some(([p, q]) => (p === x && q === z) || (Math.abs(p - x) + Math.abs(q - z) === 1 && T[en(p, q)]! < T[i]!))) continue;
    const k = RUMBOS.findIndex(([a, b]) => { const j = en(x + a, z + b); return calle(j) && T[j] === T[i]! + 1; });
    if (k >= 0) o.poner(X + x, T[i]! + 1, Z + z, num(k ? `${paleta.escalera}-${k}` : paleta.escalera));
  }

  /* ---- Los edificios ---- */
  for (const { p, pos: [x, y, z], giro } of edificios) p.hacer(new Pincel(o, X + x, y, Z + z, giro), azar);
  cultura.plaza(new Pincel(o, X, h, Z, (lado + 2) % 4), azar);
  const puestoEn: Vec3 = [X + puesto[0], h + 1, Z + puesto[1]], muelleEn: Vec3 = [X + dique[0], T[en(...dique)]! + 1, Z + dique[1]];
  o.poner(...puestoEn, num('vecindad:puesto'));
  empedrar(dique[0], dique[1], muelleEn[1] - 1);
  o.poner(...muelleEn, num('vecindad:muelle'));

  /* ---- Faroles, patios y una escalera a la muralla ---- */
  const nada = (x: number, z: number) => es(x, z) && uso[en(x, z)] === LIBRE && !plaza(x, z) && !m.get(X + x, T[en(x, z)]! + 1, Z + z) && m.cima(X + x, Z + z) === T[en(x, z)];
  escalera: for (const [x, z] of adarve) for (const [a, b] of LADOS) for (const [c, d] of LADOS) {
    if (cerca || a * c + b * d || !nada(x + a, z + b)) continue;
    // Tres escalones pegados a la pared, que terminan al lado de la pasarela.
    const paso = [2, 1, 0].map((k) => [x + a + c * k, z + b + d * k] as [number, number]);
    // Y el lugar para pararse antes del primero.
    const pie: [number, number] = [x + a + c * 3, z + b + d * 3], ip = en(...pie);
    if (!es(...pie) || !llega[ip] || ![LIBRE, CALLE, SENDA].includes(uso[ip]!) || T[ip] !== T[en(x, z)] || m.get(X + pie[0], T[ip]! + 1, Z + pie[1]) || !paso.every(([p, q], k) => nada(p, q) && T[en(p, q)] === T[en(x, z)] && uso[en(x + c * (2 - k), z + d * (2 - k))] === ADARVE) || uso[en(x + a - c, z + b - d)] === CASA) continue;
    const sube = RUMBOS.findIndex(([p, q]) => p === -c && q === -d);
    paso.forEach(([p, q], k) => { for (let s = 1; s <= k; s++) o.poner(X + p, T[en(p, q)]! + s, Z + q, piedra); o.poner(X + p, T[en(p, q)]! + k + 1, Z + q, num(sube ? `${paleta.escalera}-${sube}` : paleta.escalera)); uso[en(p, q)] = COSA; });
    if (uso[ip] === LIBRE) uso[ip] = SENDA;
    o.marcar('muralla', [X + x, T[en(x, z)]! + 4, Z + z]);
    break escalera;
  }
  const luces: [number, number][] = [];
  for (const [x, z] of cola) if (nada(x, z) && luces.every(([a, b]) => Math.hypot(a - x, b - z) >= FAROLES) && LADOS.some(([a, b]) => uso[en(x + a, z + b)] === CALLE || uso[en(x + a, z + b)] === SENDA) && !frentes.some(([a, b]) => Math.abs(a - x) + Math.abs(b - z) <= 1)) {
    luces.push([x, z]);
    const y = T[en(x, z)]!;
    for (let k = 1; k <= 2; k++) o.poner(X + x, y + k, Z + z, num(paleta.poste));
    o.poner(X + x, y + 3, Z + z, num(paleta.farol));
    uso[en(x, z)] = COSA;
  }
  let patios = 0;
  for (const [x, z] of [...cola].sort((a, b) => hash2(a[0], a[1], semilla) - hash2(b[0], b[1], semilla))) {
    if (patios >= 5 || !llega[en(x, z)] || !OCHO.every(([a, b]) => nada(x + a, z + b)) || !nada(x, z)) continue;
    cultura.patio(new Pincel(o, X + x, T[en(x, z)]!, Z + z, 0), azar);
    for (const [a, b] of [...OCHO, [0, 0]] as const) uso[en(x + a, z + b)] = COSA;
    patios++;
  }
  return {
    clave: t.centro.join(), centro: [X, h + 1, Z], cultura: cultura.id, edificios: edificios.map(({ plano, giro, pos: [x, y, z], ancho, fondo }) => ({ plano, giro, pos: [X + x, y, Z + z] as Vec3, ancho, fondo })),
    camas: o.camas, puesto: puestoEn, muelle: muelleEn, lugares: o.lugares, puertas, antes: [...o.antes], obra: [...o.hecho].map(([i]) => [i, m.celdas[i]!]),
  };
}
const ctxExiste = ({ num }: ContextoGeneracion, id: string): boolean => { try { return num(id) > 0; } catch { return false; } };

/* ---- Partidas de antes ---- */
/** Lo que se puede haber picado o cosechado ahí sin que cuente como propio. */
const DE_PASO = 40;
/** ¿Alguien construyó donde va la ciudad, o picó mucho? */
export function pisada(m: Mundo, c: Ciudad, planta: (num: number) => boolean): boolean {
  const suyas = new Set([...c.antes, ...c.obra].map(([i]) => i));
  let n = 0;
  for (const [i, b] of m.cambios) if (suyas.has(i) && ((b && !planta(b)) || ++n > DE_PASO)) return true;
  return false;
}
/** Tapa los pozos de haber pasado por ahí y saca las plantas que quedarían en el medio. */
export function instalar(m: Mundo, c: Ciudad): void {
  const obra = new Map(c.obra), suyas = new Set(c.antes.map(([i]) => i));
  for (const i of [...m.cambios.keys()]) if (obra.has(i)) { m.cambiar(...m.posicion(i), obra.get(i)!); m.cambios.delete(i); } else if (suyas.has(i)) m.cambiar(...m.posicion(i), 0);
}
/** Vuelve al pueblo que había, sin tocar lo que cambió quien juega. */
export function quitar(m: Mundo, c: Ciudad): void { for (const [i, b] of c.antes) if (!m.cambios.has(i)) m.cambiar(...m.posicion(i), b); }
