import { RUMBOS } from '../../motor/formas';
import { ALTO } from '../../motor/mundo';
import { Planilla } from '../../motor/planilla';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import { alcanzar } from '../pueblo/caminos';
import { GENTES } from '../vecindad/gentes';
import type { Poblado } from '../vecindad/trazado';
import { Obra, Pincel } from './pincel';
import type { Azar, Ciudad, Edificio, Plano } from './tipos';
import { ajeno } from './trazado';

export type XZ = [x: number, z: number];
/** Hasta dónde llega la ciudad desde el medio de lo principal. */
const RADIO = 24, LARGO = 30, N = LARGO * 2 + 1;
/** Cuántos lugares se planean y cuántos planes se llegan a construir. */
const LUGARES = 10, INTENTOS = 5;
/** Para qué se usa cada celda. Cero es libre. */
export const ABIERTO = 1, CASA = 2, PORCHE = 3;
export const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'];
/** Cuántas celdas pueden quedar asomadas al vacío, y cuánto cuelga lo que las sostiene. */
const ASOMA = 44, SOSTEN = 4, CUELGA = 9;

/** Una ciudad alrededor de algo grande que no cambia de forma: se busca metro a metro dónde entra, y las casas se acomodan en lo que queda. */
export interface Asentada {
  cultura: string;
  /** Lo que tiene que entrar sí o sí: lo principal, una vereda alrededor y la plaza. El frente mira a −v. */
  planta: readonly XZ[];
  cuerpo(u: number, v: number): boolean;
  /** Lo que se puede saltear si ahí hay algo de otros o se termina la isla. */
  optativa(u: number, v: number): boolean;
  /** El medio de la plaza: hacia ahí miran las casas. */
  frente: number;
  alrededor: readonly Plano[];
  /** Cuántas casas tiene que haber. */
  casas: number;
  sendero: string;
  /** Adornos de la isla que se sacan enteros si molestan. */
  natural: readonly string[];
  /** La piedra de las montañas, si ahí el suelo no es de lo mismo que en el llano. */
  roca?: string;
  /** Los lugares a los que no se llega caminando: los que se abren durante la historia, o los que están en una pared. */
  cerrados: readonly string[];
  /** Hace lo principal. Devuelve qué edificios tiene, con el más importante primero. */
  levantar(s: Sitio): Edificio[];
  /** Con qué se cubre cada celda de la plaza y la vereda. */
  suelo(u: number, v: number): string | null;
  /** Lo de la plaza y lo que crece alrededor. Devuelve dónde quedan el medio, el puesto, el muelle y las entradas. */
  adornar(s: Sitio): Pick<Ciudad, 'centro' | 'puesto' | 'muelle' | 'puertas'>;
}
/** Lo que hace falta para construir en el lugar elegido. */
export interface Sitio {
  p: Pincel; o: Obra; azar: Azar; giro: number; base: Vec3;
  /** Las celdas de la ciudad, contadas desde el medio, y qué hay en cada una. */
  region: XZ[]; uso(x: number, z: number): number; altura(x: number, z: number): number; camino(x: number, z: number): boolean;
  libre(x: number, y: number, z: number): boolean;
  num(id: string): number;
}

const VEDADA = -9;
interface Lote { plano: Plano; giro: number; /** El medio del frente. */ pos: XZ; y: number; porche: XZ[] }

/** Para las tierras sin pueblos, dónde se podría fundar una ciudad: se ofrecen las que estén libres, primero las que tienen más tierra alrededor. */
export function libres(ctx: ContextoGeneracion, bioma: string): Poblado[] {
  const hay = [...((ctx.previos.vecindad as Poblado[] | undefined) ?? []), ...((ctx.datos.vecindad as Poblado[] | undefined) ?? [])], nombre = GENTES[bioma]!.nombres[hay.filter((t) => t.bioma === bioma).length];
  if (!nombre) return [];
  const libre = (I: Isla) => hay.every((t) => Math.hypot(t.centro[0] - I.x, t.centro[2] - I.z) > I.r + 14);
  return ctx.islas.filter((I) => (I.tipo === 'grande' || I.tipo === 'comarca') && I.bioma?.id === bioma && libre(I)).sort((a, b) => Number(b.tipo === 'comarca') - Number(a.tipo === 'comarca') || b.r - a.r)
    .map((I) => { const centro: Vec3 = [Math.round(I.x), Math.round(I.y) + 1, Math.round(I.z)]; return { nombre, bioma, centro, camas: [], puesto: centro, muelle: centro, antes: [], obra: [] }; });
}

/** Convierte un pueblo en una ciudad así. Si no hay lugar devuelve null, y no cambió nada. */
export function asentar(ctx: ContextoGeneracion, t: Poblado, azar: Azar, d: Asentada, porque: (motivo: string) => void = () => {}): Ciudad | null {
  const { mundo: m, num, biomas, islas } = ctx, { tope, celdas: ajenas } = ajeno(ctx, t, 5, 1);
  // La entrada de cada cueva queda a cielo abierto: es por donde se la encuentra.
  for (const de of [ctx.datos, ctx.previos]) for (const { ruta: [p] } of (de.cuevas as { ruta: Vec3[] }[] | undefined) ?? []) if (p) tope.set(m.columna(p[0], p[2]), 99);
  const isla = islas.filter((i) => i.bioma && (i.tipo === 'grande' || i.tipo === 'comarca')).sort((a, b) => Math.hypot(a.x - t.centro[0], a.z - t.centro[2]) - Math.hypot(b.x - t.centro[0], b.z - t.centro[2]))[0]!;
  const suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num)), propios = isla.bioma!.suelo;
  const roca = d.roca ? num(d.roca) : -1;
  let o = new Obra(m, num, ajenas);
  const vaciar = () => { for (const [i, b] of t.antes) o.terreno(...m.posicion(i), b); }, deshacer = () => { for (const [i, b] of o.antes) m.celdas[i] = b; };
  vaciar();
  const no = (motivo: string): null => { porque(motivo); deshacer(); return null; };

  const piso = new Planilla(), miradas = new Planilla();
  /** Altura del suelo, sin contar los cristales. Negativo si ahí no hay isla. */
  const suelo = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z);
    let y = piso.get(k);
    if (y === undefined) { y = 63; while (y >= 0 && !suelos.has(m.get(x, y, z))) y--; if (y < 0 && roca >= 0) { y = 63; while (y >= 0 && m.get(x, y, z) !== roca) y--; } piso.set(k, y); }
    return y;
  };
  const vedado = (x: number, z: number): boolean => { if (!m.dentro(x, 0, z)) return true; const y = suelo(x, z); return (tope.get(m.columna(x, z)) ?? -1) > (y < 0 ? 20 : y - 2); };
  /** La altura del suelo, o `VEDADA` si ahí no se puede construir. Todo junto y anotado: se pregunta por la planta entera en cada lugar posible. */
  const mirar = (x: number, z: number): number => { if (!m.dentro(x, 0, z)) return VEDADA; const k = m.columna(x, z); let v = miradas.get(k); if (v === undefined) miradas.set(k, (v = vedado(x, z) ? VEDADA : suelo(x, z))); return v; };
  /** Cuántas celdas de la planta hay de cada altura. */
  const cuantas = new Uint16Array(ALTO);

  /* ---- Dónde ---- */
  const sitios: { c: number; pos: Vec3; giro: number }[] = [], L = Math.ceil(isla.r) + 4, paso = ctx.cosido ? 2 : 1; // en el Mundo Cosido entra casi en cualquier lado: alcanza con mirar uno de cada cuatro
  for (let giro = 0; giro < 4; giro++) {
    // Primero las de los bordes: son las que más fallan, y con una alcanza para descartar.
    const q = new Pincel(o, 0, 0, 0, giro), planta = d.planta.map(([u, v]): [number, number, boolean] => { const [x, , z] = q.en(u, 0, v); return [x, z, d.optativa(u, v)]; }).sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
    for (let z = Math.round(isla.z) - L; z <= isla.z + L; z += paso) for (let x = Math.round(isla.x) - L; x <= isla.x + L; x += paso) {
      let asoma = 0, salta = 0, mal = false, n = 0;
      cuantas.fill(0);
      for (const [a, b, puede] of planta) { const s = mirar(x + a, z + b); if (s === VEDADA) { if (puede) { salta++; continue; } mal = true; break; } if (s < 4) { if (puede) salta++; else if (++asoma > ASOMA) { mal = true; break; } } else { cuantas[s]!++; n++; } }
      if (mal) continue;
      /** La altura que queda en ese lugar si se ponen todas en fila. */
      const enFila = (k: number): number => { let y = 0; for (let van = cuantas[0]!; van <= k; van += cuantas[y]!) if (++y >= ALTO) return NaN; return y; };
      const h = enFila(n >> 1);
      let lejos = 0;
      // Una punta se recorta y un pozo cuenta como si asomara, pero no tantos.
      for (let s = 0; s < ALTO; s++) if (cuantas[s]) { if (s < h - CUELGA) asoma += cuantas[s]!; lejos += Math.min(8, Math.abs(s - h)) * cuantas[s]!; }
      if (asoma > ASOMA || enFila(Math.floor(n * 0.96)) > h + 7 || h > 44) continue;
      sitios.push({ c: lejos / n + (asoma + salta) * 0.04, pos: [x, h, z], giro });
    }
  }
  if (!sitios.length) return no('no entra lo principal');

  /* ---- En papel ---- */
  const en = (x: number, z: number) => (z + LARGO) * N + x + LARGO, cabe = (x: number, z: number) => Math.abs(x) <= LARGO && Math.abs(z) <= LARGO;
  const planear = ([X, h, Z]: Vec3, giro: number) => {
    const p = new Pincel(o, X, h, Z, giro), local = (u: number, v: number): XZ => { const [x, , z] = p.en(u, 0, v); return [x - X, z - Z]; };
    /* La parte de la isla que es ciudad: se llega caminando desde el medio. */
    const es = new Uint8Array(N * N), region: XZ[] = [[0, 0]], T = new Int16Array(N * N), uso = new Uint8Array(N * N);
    es[en(0, 0)] = 1;
    const planas: XZ[] = [];
    for (const [u, v] of d.planta) { const c = local(u, v); if (d.optativa(u, v) && (vedado(X + c[0], Z + c[1]) || suelo(X + c[0], Z + c[1]) < 4)) continue; uso[en(...c)] = d.cuerpo(u, v) ? CASA : ABIERTO; planas.push(c); if (u || v) { es[en(...c)] = 1; region.push(c); } }
    const sirve = (x: number, z: number) => { const s = suelo(X + x, Z + z); return s >= 3 && Math.abs(s - h) <= 7 && !vedado(X + x, Z + z); };
    for (const [x, z] of region) for (const [a, b] of LADOS) { const u = x + a, v = z + b; if (cabe(u, v) && !es[en(u, v)] && Math.hypot(u, v) <= RADIO && sirve(u, v)) { es[en(u, v)] = 1; region.push([u, v]); } }
    /* Un relieve suave, donde nunca hay más de un escalón entre una celda y la de al lado. */
    for (const [x, z] of region) {
      let s = 0, n = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (cabe(x + a, z + b) && es[en(x + a, z + b)] && suelo(X + x + a, Z + z + b) >= 3) { s += suelo(X + x + a, Z + z + b); n++; }
      T[en(x, z)] = n ? Math.round(s / n) : h;
    }
    /** Entre qué alturas puede quedar cada celda para que siempre se suba caminando desde los pisos ya elegidos. */
    const baja = new Int16Array(N * N).fill(-99), sube = new Int16Array(N * N).fill(99);
    const fijar = (celdas: XZ[], y: number): void => {
      for (const c of celdas) { baja[en(...c)] = Math.max(baja[en(...c)]!, y); sube[en(...c)] = Math.min(sube[en(...c)]!, y); }
      const pasa = (i: number, k: number) => { if (baja[k]! - 1 > baja[i]!) baja[i] = baja[k]! - 1; if (sube[k]! + 1 < sube[i]!) sube[i] = sube[k]! + 1; };
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = z * N + x; if (x) pasa(i, i - 1); if (z) pasa(i, i - N); }
      for (let z = N - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--) { const i = z * N + x; if (x < N - 1) pasa(i, i + 1); if (z < N - 1) pasa(i, i + N); }
    };
    fijar(planas, h);

    /* Las casas, mirando a lo principal o a la plaza. */
    const lotes: Lote[] = [], frente = local(0, d.frente);
    const probar = (plano: Plano): boolean => {
      const W = (plano.ancho - 1) / 2;
      let mejor: { q: Lote; c: number; celdas: XZ[] } | null = null;
      for (const [x, z] of region) {
        if (uso[en(x, z)]) continue;
        const c0 = Math.hypot(x - frente[0], z - frente[1]) * (0.35 + (1 - plano.lejos) * 0.25);
        if (mejor && c0 >= mejor.c) continue;
        const celdas: XZ[] = [], altos: number[] = [];
        let bien = true;
        for (let b = -W - 1; b <= W + 1 && bien; b++) for (let a = -W - 1; a <= W + 1; a++) {
          const i = cabe(x + a, z + b) ? en(x + a, z + b) : -1, borde = Math.abs(a) > W || Math.abs(b) > W;
          // Alrededor queda un paso libre, que puede ser de la vereda.
          if (i < 0 || (borde ? uso[i] === CASA || (es[i] === 0 && vedado(X + x + a, Z + z + b)) : !es[i] || uso[i])) { bien = false; break; }
          if (!borde) { celdas.push([x + a, z + b]); altos.push(T[i]!); }
        }
        if (!bien) continue;
        altos.sort((a, b) => a - b);
        let de = 0, a = 60;
        for (const k of celdas) { const i = en(...k); de = Math.max(de, baja[i]!); a = Math.min(a, sube[i]!); }
        if (de > a) continue;
        const y = Math.max(de, Math.min(a, altos[altos.length >> 1]!)), base = c0 + altos.reduce((n, k) => n + Math.abs(k - y), 0) / altos.length * 2;
        for (let g = 0; g < 4; g++) {
          const [fx, fz] = RUMBOS[g]!, porche: XZ[] = [], mira = (fx * (frente[0] - x) + fz * (frente[1] - z)) / (Math.hypot(x - frente[0], z - frente[1]) || 1), c = base + (1 - mira) * 2;
          if (mejor && c >= mejor.c) continue;
          for (let k = 1; k <= 3; k++) for (const s of [-1, 0, 1]) porche.push([x + fx * (W + k) + fz * s, z + fz * (W + k) + fx * s]);
          if (!porche.every(([a, b]) => cabe(a, b) && es[en(a, b)] && uso[en(a, b)] !== CASA)) continue;
          // Delante de la puerta, al ras del piso: con un escalón, el dintel no deja pasar.
          if (!porche.slice(0, 3).every((k) => baja[en(...k)]! <= y && sube[en(...k)]! >= y)) continue;
          mejor = { q: { plano, giro: g, pos: [x + fx * W, z + fz * W], y, porche }, c, celdas };
        }
      }
      if (!mejor) return false;
      for (const [x, z] of mejor.celdas) uso[en(x, z)] = CASA;
      for (const [x, z] of mejor.q.porche) if (!uso[en(x, z)]) uso[en(x, z)] = PORCHE;
      fijar([...mejor.celdas, ...mejor.q.porche.slice(0, 3)], mejor.q.y);
      lotes.push(mejor.q);
      return true;
    };
    for (const plano of d.alrededor) for (let k = 0; k < plano.cuantos; k++) if (!probar(plano)) break;

    /* Las alturas finales: los pisos elegidos mandan y el resto se acomoda entre ellos. */
    const cola = region.slice().sort((a, b) => T[en(...a)]! - T[en(...b)]!);
    for (const c of cola) for (const [a, b] of LADOS) { const x = c[0] + a, z = c[1] + b; if (cabe(x, z) && es[en(x, z)] && T[en(x, z)]! > T[en(...c)]! + 1) { T[en(x, z)] = T[en(...c)]! + 1; cola.push([x, z]); } }
    for (const c of region) { const i = en(...c); T[i] = Math.max(baja[i]!, Math.min(sube[i]!, T[i]!)); }
    return { X, h, Z, giro, es, region, T, uso, lotes };
  };
  type Plan = ReturnType<typeof planear>;
  const vale = (q: Plan & { c: number }) => q.lotes.length * 3 - q.c * 1.5 + q.region.length * 0.003;
  const planes: (Plan & { c: number })[] = [], vistos: (typeof sitios)[number][] = [];
  let sobra = '';
  for (const s of sitios.sort((a, b) => a.c - b.c)) {
    if (vistos.length >= LUGARES) break;
    if (vistos.some((q) => q.giro === s.giro && Math.hypot(q.pos[0] - s.pos[0], q.pos[2] - s.pos[2]) < 4)) continue;
    vistos.push(s);
    const q = planear(s.pos, s.giro);
    if (q.lotes.length >= d.casas) planes.push({ ...q, c: s.c }); else sobra += `${q.lotes.length}/${q.region.length} `;
  }
  if (!planes.length) return no(`no entran las casas (${sobra})`);
  const estorban = new Set(ESTORBAN.map(num));
  let motivo = '';
  for (const plan of planes.sort((a, b) => vale(b) - vale(a)).slice(0, INTENTOS)) {
    const c = construir(plan), llega = seLlega(c);
    if (!llega) return c;
    motivo = llega;
    deshacer();
    o = new Obra(m, num, ajenas);
    vaciar();
  }
  return no(`no se llega a ${motivo}`);

  /** Recorre la ciudad a pie. Devuelve el primer lugar al que no se llega. */
  function seLlega(c: Ciudad): string {
    const l = new Set(alcanzar(m, c.centro, 30000, undefined, (x, y, z) => estorban.has(m.get(x, y, z))).lugares.map((q) => m.indice(...q)));
    for (const [k, q] of [...c.camas.map((q) => ['cama', q] as const), ['puesto', c.puesto] as const, ['muelle', c.muelle] as const, ...Object.entries(c.lugares).flatMap(([k, v]) => v.map((q) => [k, q] as const))])
      if (!d.cerrados.includes(k) && !LADOS.some(([a, b]) => [0, -1, 1].some((d) => l.has(m.indice(q[0] + a, q[1] + d, q[2] + b))))) return `${k} ${q}`;
    return c.puertas.every((q) => l.has(m.indice(...q))) ? '' : 'la puerta';
  }

  /* ---- Ahora sí ---- */
  function construir({ X, h, Z, giro, es, region, T, uso, lotes }: Plan): Ciudad {
    const p = new Pincel(o, X, h, Z, giro), arriba = num(propios.cima), relleno = num(propios.relleno), baldosa = num(d.sendero), libre = (x: number, y: number, z: number) => m.dentro(x, y, z) && !m.get(x, y, z);
    /* Los senderos: de cada puerta a la vereda, por donde haya menos vuelta. */
    const viene = new Map<number, number>(), cola: XZ[] = [], camino = new Set<number>();
    for (const c of region) if (uso[en(...c)] === ABIERTO) { cola.push(c); viene.set(en(...c), -1); }
    for (const [x, z] of cola) for (const [a, b] of LADOS) { const u = x + a, v = z + b; if (cabe(u, v) && es[en(u, v)] && uso[en(u, v)] !== CASA && !viene.has(en(u, v))) { viene.set(en(u, v), en(x, z)); cola.push([u, v]); } }
    for (const q of lotes) { for (let i = viene.has(en(...q.porche[4]!)) ? en(...q.porche[4]!) : -1; i >= 0; i = viene.get(i)!) camino.add(i); for (const c of q.porche) if (uso[en(...c)] !== CASA) camino.add(en(...c)); }
    limpiar();
    /* El terreno. */
    for (const [x, z] of region) {
      const i = en(x, z), y = T[i]!, s = suelo(X + x, Z + z);
      if (!uso[i] && !camino.has(i) && y === s) continue;
      // Lo que asoma se apoya en un relleno que termina en punta.
      for (let k = s < 4 || s < y - CUELGA ? y - SOSTEN + (X + x + Z + z) % 2 : Math.min(s, y); k < y; k++) o.terreno(X + x, k, Z + z, relleno);
      o.terreno(X + x, y, Z + z, arriba);
      for (let k = y + 1; k <= Math.max(s, y + 3) + 1; k++) o.terreno(X + x, k, Z + z, 0);
    }

    const sitio: Sitio = {
      p, o, azar, giro, base: [X, h, Z], region, libre, num,
      uso: (x, z) => (cabe(x, z) ? uso[en(x, z)]! : 0), altura: (x, z) => (cabe(x, z) ? T[en(x, z)]! : 0), camino: (x, z) => cabe(x, z) && camino.has(en(x, z)),
    };
    const principales = d.levantar(sitio);

    /* Las casas. */
    for (const q of lotes) q.plano.hacer(new Pincel(o, X + q.pos[0], q.y, Z + q.pos[1], q.giro), azar);

    for (const [x, z] of region) if (camino.has(en(x, z)) && uso[en(x, z)] !== ABIERTO) o.poner(X + x, T[en(x, z)]!, Z + z, baldosa);
    for (const [u, v] of d.planta) {
      const id = d.cuerpo(u, v) ? null : d.suelo(u, v), [x, y, z] = p.en(u, 0, v);
      if (id && cabe(x - X, z - Z) && uso[en(x - X, z - Z)] === ABIERTO) o.poner(x, y, z, num(id));
    }
    const hechos = d.adornar(sitio);

    return {
      clave: t.centro.join(), cultura: d.cultura, ...hechos,
      edificios: [...principales, ...lotes.map((q) => ({ plano: q.plano.id, giro: q.giro, pos: [X + q.pos[0], q.y, Z + q.pos[1]] as Vec3, ancho: q.plano.ancho, fondo: q.plano.fondo }))],
      camas: o.camas, lugares: o.lugares, antes: [...o.antes], obra: [...o.hecho].map(([i]) => [i, m.celdas[i]!]),
    };

    /** Saca enteros los adornos naturales que toquen algo de la ciudad, para que ninguno quede cortado. */
    function limpiar(): void {
      const natural = new Set(d.natural.map(num)), visto = new Set<number>();
      for (const [x, z] of region) {
        const y = suelo(X + x, Z + z) + 1;
        if (!natural.has(m.get(X + x, y, Z + z)) || visto.has(m.indice(X + x, y, Z + z))) continue;
        const grupo: Vec3[] = [[X + x, y, Z + z]];
        visto.add(m.indice(...grupo[0]!));
        for (const [a, b, c] of grupo) for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) { const q: Vec3 = [a + i, b + j, c + k]; if (m.dentro(...q) && natural.has(m.get(...q)) && (roca < 0 || q[1] > suelo(q[0], q[2])) && !visto.has(m.indice(...q))) { visto.add(m.indice(...q)); grupo.push(q); } }
        if (grupo.some(([a, , c]) => { const i = cabe(a - X, c - Z) ? en(a - X, c - Z) : -1; return i >= 0 && es[i] && (uso[i] || camino.has(i) || T[i] !== suelo(a, c)); })) for (const q of grupo) o.terreno(...q, 0);
      }
    }
  }
}
