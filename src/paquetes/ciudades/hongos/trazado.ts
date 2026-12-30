import { RUMBOS } from '../../../motor/formas';
import { Planilla } from '../../../motor/planilla';
import type { ContextoGeneracion, Vec3 } from '../../../motor/tipos';
import { alcanzar } from '../../pueblo/caminos';
import type { Poblado } from '../../vecindad/trazado';
import { PUERTA } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, Obra, Pincel } from '../pincel';
import type { Azar, Ciudad, Plano } from '../tipos';
import { ajeno } from '../trazado';
import * as B from './bloques';
import { ABAJO, ANCHO, ARRIBA, HONDO, sombrero } from './planos';

type XZ = [x: number, z: number];
/** Hasta dónde llega la ciudad desde la Madre. */
const RADIO = 20, LARGO = 26, N = LARGO * 2 + 1;
/** Radio de la plaza, cuánto baja la sala de abajo y a qué altura está el balcón. Las dos últimas, de a cuatro: es lo que tarda la escalera en dar la vuelta. */
const PLAZA = 7, BAJA = 8, SUBE = 8;
/** Radio de la sala, y hasta dónde llega cada galería. */
const SALA = 6.5, GALERIA = 13, CUARTO = 11;
/** Cuántos lugares se planean, cuántos planes se llegan a construir, y lo mínimo que tiene que haber. */
const LUGARES = 12, INTENTOS = 5, CASAS = 3, CUARTOS = 1, MINIMO = 7;
const TALLO = 'hongos:tallo', LAMINA = 'hongos:laminilla', ESPORA = 'hongos:espora';
/** Para qué se usa cada celda de arriba. Cero es libre. */
const ABIERTO = 1, CASA = 2, PORCHE = 3, BOCA = 4;
/** Cada lado sube uno y cada esquina es un descanso, alrededor del poste del medio. */
const VUELTA = [[1, 0, FONDO, 1, 1], [0, 1, IZQUIERDA, -1, 1], [-1, 0, FRENTE, -1, -1], [0, -1, DERECHA, 1, -1]] as const;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'];

interface Lote { plano: Plano; giro: number; /** El medio del frente. */ pos: XZ; y: number; medio: XZ; R: number; porche: XZ[] }
interface Cuarto { plano: Plano; giro: number; pos: XZ }
interface Galeria { dir: number; /** Uno de cada lado, o ninguno si la galería es apenas una puerta. */ lados: (Cuarto | null)[]; fondo: Cuarto | null }

/** Convierte un pueblo en una ciudad de hongos con otra igual abajo. Si no hay lugar devuelve null, y no cambió nada. */
export function fundar(ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque: (motivo: string) => void = () => {}): Ciudad | null {
  const { mundo: m, num, biomas, islas } = ctx, { tope, celdas: ajenas } = ajeno(ctx, t, 5, 2);
  // La entrada de cada cueva queda a cielo abierto: es por donde se la encuentra.
  for (const de of [ctx.datos, ctx.previos]) for (const { ruta: [p] } of (de.cuevas as { ruta: Vec3[] }[] | undefined) ?? []) if (p) tope.set(m.columna(p[0], p[2]), 99);
  const isla = islas.filter((i) => i.bioma && (i.tipo === 'grande' || i.tipo === 'comarca')).sort((a, b) => Math.hypot(a.x - t.centro[0], a.z - t.centro[2]) - Math.hypot(b.x - t.centro[0], b.z - t.centro[2]))[0]!;
  const suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num)), propios = isla.bioma!.suelo;
  let o = new Obra(m, num, ajenas);
  const vaciar = () => { for (const [i, b] of t.antes) o.terreno(...m.posicion(i), b); }, deshacer = () => { for (const [i, b] of o.antes) m.celdas[i] = b; };
  vaciar();
  const no = (motivo: string): null => { porque(motivo); deshacer(); return null; };

  const piso = new Planilla();
  /** Altura del suelo, sin contar hongos. Negativo si ahí no hay isla. */
  const suelo = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z);
    let y = piso.get(k);
    if (y === undefined) { y = 63; while (y >= 0 && !suelos.has(m.get(x, y, z))) y--; piso.set(k, y); }
    return y;
  };
  const vedado = (x: number, z: number): boolean => { if (!m.dentro(x, 0, z)) return true; const y = suelo(x, z); return (tope.get(m.columna(x, z)) ?? -1) > (y < 0 ? 20 : y - 2); };
  /** ¿Se puede cavar ahí? Ni cerca de una cueva ni de algo de otros. */
  const maciza = (x: number, y0: number, y1: number, z: number): boolean => { for (let y = y0; y <= y1; y++) if (!m.dentro(x, y, z) || ajenas.has(m.indice(x, y, z))) return false; return true; };
  /** Cuánto falta de isla debajo: lo que habría que rellenar para que un cuarto no cuelgue. */
  const falta = (x: number, y0: number, y1: number, z: number): number => { let n = 0; for (let y = y0; y <= y1; y += 2) if (!m.get(x, y, z)) n++; return n; };

  /* ---- Dónde ---- */
  const sitios: { c: number; pos: Vec3 }[] = [], L = Math.ceil(isla.r) + 4;
  for (let z = Math.round(isla.z) - L; z <= isla.z + L; z += 2) for (let x = Math.round(isla.x) - L; x <= isla.x + L; x += 2) {
    const h = suelo(x, z);
    if (h < BAJA + 5) continue;
    let c = 0, mal = false;
    for (let b = -8; b <= 8 && !mal; b += 2) for (let a = -8; a <= 8; a += 2) {
      if (Math.hypot(a, b) > 8.3) continue;
      const s = suelo(x + a, z + b);
      if (s < 3 || vedado(x + a, z + b) || Math.abs(s - h) > 4 || (Math.hypot(a, b) < 7.9 && !maciza(x + a, h - BAJA - 1, h - 2, z + b))) { mal = true; break; }
      c += Math.abs(s - h) * 0.5 + falta(x + a, h - BAJA - 1, h - 3, z + b) * 0.4;
    }
    if (mal) continue;
    for (let b = -18; b <= 18; b += 3) for (let a = -18; a <= 18; a += 3) if (Math.hypot(a, b) <= 18) { const s = suelo(x + a, z + b); c += s < 3 || vedado(x + a, z + b) ? 1.2 : Math.min(2, Math.max(0, Math.abs(s - h) - 1) * 0.3); }
    sitios.push({ c, pos: [x, h, z] });
  }
  if (!sitios.length) return no('ningún lugar para la plaza');

  /* ---- En papel ---- */
  const en = (x: number, z: number) => (z + LARGO) * N + x + LARGO, cabe = (x: number, z: number) => Math.abs(x) <= LARGO && Math.abs(z) <= LARGO;
  const planear = ([X, h, Z]: Vec3, giro: number) => {
    const p = new Pincel(o, X, h, Z, giro), local = (q: Pincel, u: number, v: number): XZ => { const [x, , z] = q.en(u, 0, v); return [x - X, z - Z]; };
    /* La parte de la isla que es ciudad: se llega caminando desde la plaza. */
    const es = new Uint8Array(N * N), region: XZ[] = [[0, 0]], T = new Int16Array(N * N), uso = new Uint8Array(N * N);
    es[en(0, 0)] = 1;
    const sirve = (x: number, z: number) => { const s = suelo(X + x, Z + z); return s >= 3 && Math.abs(s - h) <= 6 && !vedado(X + x, Z + z); };
    for (const [x, z] of region) for (const [a, b] of LADOS) { const u = x + a, v = z + b; if (cabe(u, v) && !es[en(u, v)] && Math.hypot(u, v) <= RADIO && sirve(u, v)) { es[en(u, v)] = 1; region.push([u, v]); } }
    /* Un relieve suave, donde nunca hay más de un escalón entre una celda y la de al lado. */
    for (const [x, z] of region) {
      let s = 0, n = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (cabe(x + a, z + b) && es[en(x + a, z + b)]) { s += suelo(X + x + a, Z + z + b); n++; }
      T[en(x, z)] = Math.round(s / n);
      if (Math.hypot(x, z) <= PLAZA + 0.8) uso[en(x, z)] = ABIERTO;
    }
    /** Entre qué alturas puede quedar cada celda para que siempre se suba caminando desde los pisos ya elegidos. */
    const baja = new Int16Array(N * N).fill(-99), sube = new Int16Array(N * N).fill(99);
    const fijar = (celdas: XZ[], y: number): void => {
      for (const c of celdas) { baja[en(...c)] = Math.max(baja[en(...c)]!, y); sube[en(...c)] = Math.min(sube[en(...c)]!, y); }
      // Dos pasadas, una para cada lado, alcanzan para que se corra a toda la grilla.
      const pasa = (i: number, k: number) => { if (baja[k]! - 1 > baja[i]!) baja[i] = baja[k]! - 1; if (sube[k]! + 1 < sube[i]!) sube[i] = sube[k]! + 1; };
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = z * N + x; if (x) pasa(i, i - 1); if (z) pasa(i, i - N); }
      for (let z = N - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--) { const i = z * N + x; if (x < N - 1) pasa(i, i + 1); if (z < N - 1) pasa(i, i + N); }
    };
    fijar(region.filter(([x, z]) => uso[en(x, z)] === ABIERTO), h);
    /** Lo más bajo que puede quedar el suelo, para que lo de abajo tenga techo. */
    const minimo = (x: number, z: number) => h - 2 - Math.max(0, Math.floor(Math.hypot(x, z)) - 16);

    /* Abajo: la sala, las galerías y los cuartos. */
    const bajo = new Uint8Array(N * N), solido = (l: XZ[], permite = 0.45): boolean => {
      let hueco = 0;
      for (const [x, z] of l) { if (!cabe(x, z) || !es[en(x, z)] || suelo(X + x, Z + z) < h - 5 || !maciza(X + x, h - BAJA - 1, h - 3, Z + z)) return false; hueco += falta(X + x, h - BAJA - 1, h - 4, Z + z) / 2.5; }
      return hueco <= l.length * permite;
    };
    const quedan = ABAJO.slice(), galerias: Galeria[] = [], tramo = (q: Pincel, a0: number, a1: number, ancho: number): XZ[] => { const l: XZ[] = []; for (let a = a0; a <= a1; a++) for (let b = -ancho; b <= ancho; b++) l.push(local(q, b, -a)); return l; };
    let boca: { dir: number; pasos: number; y: number } | null = null;
    // La salida va al fondo si se puede: del frente está la puerta de la Madre.
    for (const dir of [2, 1, 3]) {
      const q = new Pincel(o, X, h, Z, (giro + dir) % 4), [mx, mz] = local(q, 0, -15);
      if (!cabe(mx, mz) || !es[en(mx, mz)]) continue;
      const y = Math.max(h - 1, Math.min(h + 1, T[en(mx, mz)]!)), pasos = BAJA + y - h, fin = 6 + pasos, l = tramo(q, 7, fin + 2, 2);
      if (!l.every(([x, z]) => cabe(x, z) && es[en(x, z)] && maciza(X + x, h - BAJA - 1, h, Z + z))) continue;
      boca = { dir, pasos, y };
      for (const [x, z] of l) bajo[en(x, z)] = 1;
      const arriba = tramo(q, 9, fin + 2, 2);
      for (const [x, z] of arriba) if (!uso[en(x, z)]) uso[en(x, z)] = BOCA;
      fijar(arriba, y);
      break;
    }
    for (const dir of [1, 3, 0, 2]) {
      if (boca?.dir === dir) continue;
      const q = new Pincel(o, X, h, Z, (giro + dir) % 4), l = tramo(q, 6, GALERIA + 1, 2), larga = solido(l);
      /** Un cuarto con la puerta ahí, si entra. */
      const cavar = (pos: XZ, g: number): Cuarto | null => {
        if (!quedan.length) return null;
        const c = new Pincel(o, X + pos[0], h, Z + pos[1], g), cs: XZ[] = [];
        for (let v = 1; v < HONDO; v++) for (let u = -(ANCHO >> 1); u <= ANCHO >> 1; u++) cs.push(local(c, u, v));
        if (cs.some(([x, z]) => cabe(x, z) && bajo[en(x, z)]) || !solido(cs)) return null;
        for (const [x, z] of cs) bajo[en(x, z)] = 1;
        return { plano: quedan.shift()!, giro: g, pos };
      };
      const lados = !larga ? [] : [-1, 1].map((s): Cuarto | null => {
        const de = q.en(s, 0, -CUARTO), a = q.en(0, 0, -CUARTO), g = RUMBOS.findIndex(([x, z]) => x === a[0] - de[0] && z === a[2] - de[2]), pos = local(q, s * 2, -CUARTO);
        return cavar(pos, g);
      });
      // Si la galería no entra o no lleva a ningún lado, un cuarto contra la sala.
      const fondo = lados.some(Boolean) ? null : cavar(local(q, 0, -7), (giro + dir + 2) % 4);
      if (!larga && !fondo) continue;
      if (!fondo) for (const [x, z] of l) bajo[en(x, z)] = 1;
      galerias.push({ dir, lados, fondo });
    }

    /* Arriba: las casas, mirando a la Madre. */
    const lotes: Lote[] = [];
    const probar = (plano: Plano): boolean => {
      const W = (plano.ancho - 1) / 2, R = W + 2.4;
      let mejor: { q: Lote; c: number; celdas: XZ[] } | null = null;
      for (const [x, z] of region) {
        const r = Math.hypot(x, z);
        if (r < PLAZA + W + 1 || r > RADIO - W || uso[en(x, z)]) continue;
        const c0 = Math.abs(r - (PLAZA + W + 2 + plano.lejos * 7)) * 0.8;
        if (mejor && c0 >= mejor.c) continue;
        const celdas: XZ[] = [], altos: number[] = [];
        let bien = true;
        for (let b = -Math.ceil(R); b <= Math.ceil(R) && bien; b++) for (let a = -Math.ceil(R); a <= Math.ceil(R); a++) {
          const d = Math.hypot(a, b), i = cabe(x + a, z + b) ? en(x + a, z + b) : -1;
          if (d > R) continue;
          // El alero puede asomarse al vacío, pero no sobre lo de otros ni sobre otra casa.
          if (i < 0 || (d <= W + 1.3 ? !es[i] || uso[i] : (uso[i] && uso[i] !== ABIERTO) || vedado(X + x + a, Z + z + b))) { bien = false; break; }
          if (d <= W + 1.3) { celdas.push([x + a, z + b]); altos.push(T[i]!); }
        }
        if (!bien) continue;
        altos.sort((a, b) => a - b);
        let y = altos[altos.length >> 1]!;
        // Cada casa acomoda su piso para que siempre se pueda subir caminando desde las que ya están.
        let de = 0, a = 60;
        for (const k of celdas) { const i = en(...k); de = Math.max(de, minimo(...k), baja[i]!); a = Math.min(a, sube[i]!); }
        if (de > a) continue;
        y = Math.max(de, Math.min(a, y));
        const c = c0 + altos.reduce((n, k) => n + Math.abs(k - y), 0) / altos.length * 2;
        if (mejor && c >= mejor.c) continue;
        const g = RUMBOS.reduce((k, [a, b], i) => (-a * x - b * z > -RUMBOS[k]![0] * x - RUMBOS[k]![1] * z ? i : k), 0), [fx, fz] = RUMBOS[g]!, porche: XZ[] = [];
        for (let k = 1; k <= 3; k++) for (const s of [-1, 0, 1]) porche.push([x + fx * (W + k) + fz * s, z + fz * (W + k) + fx * s]);
        if (!porche.every(([a, b]) => cabe(a, b) && es[en(a, b)] && uso[en(a, b)] !== CASA)) continue;
        mejor = { q: { plano, giro: g, pos: [x + fx * W, z + fz * W], y, medio: [x, z], R, porche }, c, celdas };
      }
      if (!mejor) return false;
      for (const [x, z] of mejor.celdas) uso[en(x, z)] = CASA;
      for (const [x, z] of mejor.q.porche) if (uso[en(x, z)] !== CASA && !uso[en(x, z)]) uso[en(x, z)] = PORCHE;
      fijar(mejor.celdas, mejor.q.y);
      lotes.push(mejor.q);
      return true;
    };
    for (const plano of ARRIBA) for (let k = 0; k < plano.cuantos; k++) probar(plano);

    /* Las alturas finales: los pisos elegidos mandan y el resto se acomoda entre ellos. */
    const cola = region.slice().sort((a, b) => T[en(...a)]! - T[en(...b)]!);
    for (const c of cola) for (const [a, b] of LADOS) { const x = c[0] + a, z = c[1] + b; if (cabe(x, z) && es[en(x, z)] && T[en(x, z)]! > T[en(...c)]! + 1) { T[en(x, z)] = T[en(...c)]! + 1; cola.push([x, z]); } }
    for (const [x, z] of region) {
      const i = en(x, z);
      T[i] = Math.max(minimo(x, z), baja[i]!, Math.min(sube[i]!, T[i]!));
    }
    const cuartos = galerias.flatMap((g) => [...g.lados, g.fondo].filter((c): c is Cuarto => !!c));
    return { X, h, Z, giro, p, es, region, T, uso, galerias, cuartos, boca, lotes, total: lotes.length + cuartos.length + 1 };
  };
  type Plan = ReturnType<typeof planear>;
  const vale = (q: Plan) => q.total + (q.cuartos.length > 1 ? 4 : 0) + (q.boca ? 2 : 0) + q.region.length * 0.004;
  const planes: Plan[] = [], vistos: Vec3[] = [];
  let sobra = '';
  for (const { pos } of sitios.sort((a, b) => a.c - b.c)) {
    if (vistos.length >= LUGARES) break;
    if (vistos.some((q) => Math.hypot(q[0] - pos[0], q[2] - pos[2]) < 3)) continue;
    vistos.push(pos);
    const giro = Math.floor(azar() * 4);
    for (const g of [giro, (giro + 1) % 4]) { const q = planear(pos, g); if (q.lotes.length >= CASAS && q.cuartos.length >= CUARTOS && q.total >= MINIMO) planes.push(q); else sobra += `${q.lotes.length}+${q.cuartos.length}/${q.region.length} `; }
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
      if (k !== 'soplo' && !LADOS.some(([a, b]) => [0, -1, 1].some((d) => l.has(m.indice(q[0] + a, q[1] + d, q[2] + b))))) return `${k} ${q}`;
    return c.puertas.every((q) => l.has(m.indice(...q))) ? '' : 'la puerta';
  }

  /* ---- Ahora sí ---- */
  function construir({ X, h, Z, giro, es, region, T, uso, galerias, boca, lotes, cuartos }: Plan): Ciudad {
    const p = new Pincel(o, X, h, Z, giro), arriba = num(propios.cima), relleno = num(propios.relleno), baldosa = num(B.BALDOSA), arcilla = num('base:arcilla'), libre = (x: number, y: number, z: number) => m.dentro(x, y, z) && !m.get(x, y, z);
    talar();
    /* El terreno. */
    for (const [x, z] of region) {
      const i = en(x, z), y = T[i]!, s = suelo(X + x, Z + z);
      if (!uso[i] && y === s) continue;
      for (let k = Math.min(s, y); k < y; k++) o.terreno(X + x, k, Z + z, relleno);
      o.terreno(X + x, y, Z + z, arriba);
      for (let k = y + 1; k <= Math.max(s, y + 3) + 1; k++) o.terreno(X + x, k, Z + z, 0);
    }

    /* La sala de abajo, con el techo en cúpula. */
    for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {
      const d = Math.hypot(u, v);
      if (d > SALA + 1.3) continue;
      const techo = d < 4.6 ? -3 : -4;
      for (let k = -BAJA - 1; k <= techo; k++) {
        const hueco = d <= SALA && k > -BAJA && k < techo;
        if (hueco) p.poner(u, k, v, ''); else if (k === -BAJA && d <= SALA) p.poner(u, k, v, Math.abs(d - 4.5) < 0.5 ? 'base:arcilla' : B.BALDOSA); else if (k !== -BAJA - 1 || !p.hay(u, k, v)) p.poner(u, k, v, k === techo && (u * 3 + v * 5) % 7 === 0 ? LAMINA : B.MURO);
      }
    }
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, u = Math.round(Math.sin(a) * 6.2), v = Math.round(Math.cos(a) * 6.2); for (let k = 1 - BAJA; k <= -4; k++) p.poner(u, k, v, TALLO); }

    /* Las galerías, con su arco cada tanto. */
    const finales: [Pincel, number][] = [];
    const pasillo = (q: Pincel, a: number, piso: number, alto: number) => {
      for (let b = -2; b <= 2; b++) for (let k = piso; k <= piso + alto; k++) {
        const hueco = Math.abs(b) < 2 && k > piso && k < piso + alto && !(Math.abs(b) === 1 && k === piso + alto - 1);
        if (Math.hypot(a, b) <= SALA && k > -BAJA) continue;
        q.poner(b, k, -a, hueco ? '' : k === piso && Math.abs(b) < 2 ? B.BALDOSA : Math.abs(b) === 2 && a % 4 === 2 ? TALLO : k === piso + alto && !b && a % 4 === 0 ? LAMINA : B.MURO);
      }
    };
    for (const { dir, fondo } of galerias) {
      const q = new Pincel(o, X, h, Z, (giro + dir) % 4);
      if (fondo) { for (const a of [5, 6]) pasillo(q, a, -BAJA, 4); continue; }
      for (let a = 5; a <= GALERIA; a++) pasillo(q, a, -BAJA, 4);
      for (let b = -2; b <= 2; b++) for (let k = -BAJA; k <= 4 - BAJA; k++) q.poner(b, k, -GALERIA - 1, Math.abs(b) === 2 ? TALLO : B.MURO);
      q.poner(0, 3 - BAJA, -8, B.FAROL);
      finales.push([q, GALERIA]);
    }
    for (const { plano, giro: g, pos: [x, z] } of cuartos) plano.hacer(new Pincel(o, X + x, h - BAJA, Z + z, g), azar);

    /* La Madre: una seta enorme y hueca, con la escalera adentro. */
    const cima = SUBE + 4;
    for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) {
      const d = Math.hypot(u, v);
      for (let k = -BAJA; k <= cima; k++) if (d <= (k <= -BAJA + 1 ? 3.4 : k < -4 ? 2.9 : k <= 0 ? 3.4 : k <= 1 ? 4.2 : k <= 3 ? 3.7 : k <= SUBE ? 3.2 : 2.9)) p.poner(u, k, v, TALLO);
    }
    sombrero(p, 0, cima, 0, 9.4, 7, B.SOMBREROS.rojo, (u, _k, v) => { const [x, , z] = p.en(u, 0, v); return (tope.get(m.columna(x, z)) ?? -1) < h + 8; });
    // El borde cae un poco, y de abajo cuelgan faroles.
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, u = Math.round(Math.sin(a) * 9), v = Math.round(Math.cos(a) * 9); if (p.hay(u, cima, v) === num(B.SOMBREROS.rojo) && !p.hay(u, cima - 1, v)) p.poner(u, cima - 1, v, B.SOMBREROS.rojo); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, u = Math.round(Math.sin(a) * 7), v = Math.round(Math.cos(a) * 7); if (p.hay(u, cima, v)) p.poner(u, cima - 1, v, B.FAROL); }
    // El balcón.
    for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) {
      const d = Math.hypot(u, v);
      if (d <= 2.9 || d > 5.6) continue;
      p.poner(u, SUBE, v, d > 4.6 ? TALLO : B.BALDOSA);
      for (let k = 1; k <= 3; k++) p.poner(u, SUBE + k, v, d > 4.6 && k === 1 ? B.PARED : '');
      if (d <= 4) p.poner(u, SUBE - 1, v, LAMINA);
    }
    for (let k = 1 - BAJA; k <= SUBE + 3; k++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (u || v) p.poner(u, k, v, '');
    for (let k = 1 - BAJA; k <= SUBE; k++) { const [u, v, sube, a, b] = VUELTA[(((k - 1) % 4) + 4) % 4]!; p.forma(u, k, v, 'formas:escalera-madera', sube); p.poner(a, k, b, TALLO); }
    for (let k = -BAJA; k <= SUBE + 3; k++) p.poner(0, k, 0, (k + 40) % 4 === 2 ? ESPORA : TALLO);
    for (let v = -5; v <= -2; v++) for (const k of [1, 2]) { p.poner(0, k, v, ''); if (v >= -4) for (const b of [k - BAJA, k + SUBE]) p.poner(1, b, v, ''); }
    p.poner(0, 1, -3, PUERTA);

    /* La salida de atrás. */
    if (boca) {
      const q = new Pincel(o, X, h, Z, (giro + boca.dir) % 4), fin = 6 + boca.pasos;
      for (let a = 5; a <= fin; a++) {
        const k = -BAJA + Math.max(0, a - 6), sube = a >= 7;
        // Donde ya asoma no hace falta techo.
        const alto = k + 4 >= boca.y - h ? 3 : 4;
        for (let b = -2; b <= 2; b++) for (let y = k - 1; y <= Math.max(k + alto, a >= fin - 4 ? boca.y - h + 3 : k); y++) {
          if (Math.hypot(a, b) <= SALA && y > -BAJA) continue;
          const afuera = y > boca.y - h;
          if (Math.abs(b) === 2 ? !afuera : y < k || (y === k + alto && y < boca.y - h && a < fin - 4)) q.poner(b, y, -a, a % 4 === 2 && y > k ? TALLO : B.MURO);
          else if (y > k) q.poner(b, y, -a, '');
          else q.poner(b, y, -a, B.BALDOSA);
        }
        if (sube) for (let b = -1; b <= 1; b++) q.forma(b, k, -a, 'formas:escalera-madera', FRENTE);
      }
      // Dos hongos a los lados y un sombrero que la tapa.
      const y = boca.y - h, medio = fin - 2;
      for (const b of [-2, 2]) for (const a of [medio - 1, medio + 2]) for (let k = 1; k <= 3; k++) q.poner(b, y + k, -a, TALLO);
      sombrero(q, 0, y + 4, -medio, 4, 3, B.SOMBREROS.miel, (u, k, v) => { const [x, , z] = q.en(u, k, v); return !vedado(x, z) && libre(...q.en(u, k, v)); });
      q.poner(0, y + 3, -medio, B.FAROL);
      const [x, , z] = q.en(0, y, -fin - 1);
      if (T[en(x - X, z - Z)] === boca.y) q.marcar('boca', 2, y + 1, -fin - 1);
    }

    /* Las casas. */
    for (const q of lotes) {
      const c = new Pincel(o, X + q.pos[0], q.y, Z + q.pos[1], q.giro);
      q.plano.hacer(c, azar);
    }

    /* Los senderos: de cada puerta a la plaza, por donde haya menos vuelta. */
    const viene = new Map<number, number>(), cola: XZ[] = [], pisable = (x: number, z: number) => cabe(x, z) && !!es[en(x, z)] && uso[en(x, z)] !== CASA && uso[en(x, z)] !== BOCA && Math.hypot(x, z) > 4.6, camino = new Set<number>();
    for (const [x, z] of region) if (uso[en(x, z)] === ABIERTO && Math.hypot(x, z) > PLAZA - 1) { cola.push([x, z]); viene.set(en(x, z), -1); }
    for (const [x, z] of cola) for (const [a, b] of LADOS) if (pisable(x + a, z + b) && !viene.has(en(x + a, z + b))) { viene.set(en(x + a, z + b), en(x, z)); cola.push([x + a, z + b]); }
    const metas: XZ[] = lotes.map((q) => q.porche[4]!);
    if (boca) { const q = new Pincel(o, X, h, Z, (giro + boca.dir) % 4), [x, , z] = q.en(0, 0, -9 - boca.pasos); metas.push([x - X, z - Z]); }
    for (const c of metas) for (let i = viene.has(en(...c)) ? en(...c) : -1; i >= 0; i = viene.get(i)!) camino.add(i);
    for (const q of lotes) for (const c of q.porche) if (uso[en(...c)] !== CASA) camino.add(en(...c));
    for (const [x, z] of region) {
      const i = en(x, z), d = Math.hypot(x, z), plaza = uso[i] === ABIERTO && d > 3.4;
      if (plaza || camino.has(i)) o.poner(X + x, T[i]!, Z + z, plaza ? (Math.abs(d - 5.5) < 0.5 ? arcilla : baldosa) : baldosa);
    }

    /* La plaza. */
    const llano = (u: number, v: number): boolean => { const [x, , z] = p.en(u, 0, v); return uso[en(x - X, z - Z)] === ABIERTO; };
    p.poner(4, 1, -4, 'vecindad:puesto');
    p.poner(-2, 1, -4, B.TROMPETA); p.marcar('corazon', -2, 1, -4); p.marcar('oido', -2, 1, -4);
    for (const [u, v] of [[-5, 2], [5, 2]] as const) if (llano(u, v)) p.poner(u, 1, v, 'vecindad:banco');
    for (const u of [-1, 1]) p.poner(u, 3, -4, B.ESTANDARTE);
    p.marcar('fiesta', 3, 1, -6);
    // El muelle va donde la plaza da al borde más cercano.
    const muelle = p.en(2, 1, -7);
    o.poner(...muelle, num('vecindad:muelle'));

    /* Lo que se escucha: arriba, en el balcón y al final de las galerías. */
    p.poner(-3, SUBE + 1, 0, B.TROMPETA); p.marcar('oido', -3, SUBE + 1, 0);
    for (const [q, a] of finales) if (o.lugares.oido!.length < 4) { q.poner(0, 1 - BAJA, -a, B.TROMPETA); q.marcar('oido', 0, 1 - BAJA, -a); }
    for (const [u, v] of [[-4, 4], [4, -4], [-4, -4]] as const) if (o.lugares.oido!.length < 4) { p.poner(u, 1 - BAJA, v, B.TROMPETA); p.marcar('oido', u, 1 - BAJA, v); }
    p.poner(4, 1 - BAJA, 3, B.TAMBOR); p.marcar('tambor', 4, 1 - BAJA, 3);
    for (const [u, v] of [[-4, 3], [-4, -3]] as const) p.poner(u, 1 - BAJA, v, 'vecindad:banco');
    for (const [u, v] of [[4, -3], [-4, 1], [0, 4], [3, 4]] as const) p.poner(u, -5, v, B.FAROL);

    /* Los hongos azules, dormidos, y otros altos que hacen de farol. */
    let azules = 0;
    const planta = (x: number, y: number, z: number) => { if (libre(x, y, z) && m.solido(x, y - 1, z)) { o.poner(x, y, z, num(B.DORMIDO)); azules++; } };
    for (const [u, v] of [[-6, -1], [-6, 1], [6, 1], [2, 5], [-2, 5], [5, -2], [-3, 5]] as const) planta(...p.en(u, 1 - BAJA, v));
    for (const [q] of finales) for (const a of [9, 12]) { const s = a % 2 ? -1 : 1; planta(...q.en(s, 1 - BAJA, -a - (a === 12 ? 1 : 0))); }
    const suelto = region.filter(([x, z]) => !uso[en(x, z)] && !camino.has(en(x, z)) && Math.hypot(x, z) > PLAZA + 1), altas: XZ[] = [];
    for (const [x, z] of suelto.map((c) => ({ c, n: azar() })).sort((a, b) => a.n - b.n).map(({ c }) => c)) {
      const y = T[en(x, z)]!, lejos = altas.every((q) => Math.hypot(q[0] - x, q[1] - z) >= 7), solo = OCHO.every(([a, b]) => cabe(x + a, z + b) && es[en(x + a, z + b)] && uso[en(x + a, z + b)] !== CASA && uso[en(x + a, z + b)] !== BOCA);
      if (altas.length < 9 && lejos && solo && [4, 5, 6].every((k) => OCHO.every(([a, b]) => libre(X + x + a, y + k, Z + z + b)))) {
        altas.push([x, z]);
        const color = Object.values(B.SOMBREROS)[altas.length % 4]!, q = new Pincel(o, X + x, y, Z + z, 0);
        for (let k = 1; k <= 4; k++) q.poner(0, k, 0, TALLO);
        sombrero(q, 0, 4, 0, 1.9, 1.8, color, (u, k, v) => (!!u || !!v || k > 4) && libre(...q.en(u, k, v)));
        for (const [a, b] of LADOS) if (libre(X + x + a, y + 3, Z + z + b) && a) q.poner(a, 3, b, B.FAROL);
      } else if (azules < 34 && camino.size && LADOS.some(([a, b]) => cabe(x + a, z + b) && (camino.has(en(x + a, z + b)) || uso[en(x + a, z + b)] === CASA)) && azar() < 0.4) planta(X + x, y + 1, Z + z);
    }

    return {
      clave: t.centro.join(), centro: p.en(2, 1, -5), cultura: 'hongos',
      edificios: [{ plano: 'madre', giro, pos: [X, h, Z] as Vec3, ancho: 7, fondo: 7 }, ...lotes.map((q) => ({ plano: q.plano.id, giro: q.giro, pos: [X + q.pos[0], q.y, Z + q.pos[1]] as Vec3, ancho: q.plano.ancho, fondo: q.plano.fondo })), ...cuartos.map((q) => ({ plano: q.plano.id, giro: q.giro, pos: [X + q.pos[0], h - BAJA, Z + q.pos[1]] as Vec3, ancho: q.plano.ancho, fondo: q.plano.fondo }))],
      camas: o.camas, puesto: p.en(4, 1, -4), muelle, lugares: o.lugares, puertas: [p.en(0, 1, -5)], antes: [...o.antes], obra: [...o.hecho].map(([i]) => [i, m.celdas[i]!]),
    };

    /** Saca enteros los hongos silvestres que quedarían en el medio, para que no haya sombreros flotando. */
    function talar(): void {
      const tallo = num(TALLO), carne = new Set([TALLO, 'hongos:sombrero', LAMINA, ESPORA].map(num)), pies: { x: number; z: number; y: number; va: boolean }[] = [], R = RADIO + 7;
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const s = suelo(X + x, Z + z); if (s >= 0 && m.get(X + x, s + 1, Z + z) === tallo && m.get(X + x, s + 2, Z + z) === tallo) pies.push({ x, z, y: s, va: OCHO.some(([a, b]) => cabe(x + a * 3, z + b * 3) && !!es[en(x + a * 3, z + b * 3)]) || (cabe(x, z) && !!es[en(x, z)]) }); }
      const van = pies.filter((q) => q.va), quedan = pies.filter((q) => !q.va), metros = (l: typeof pies, x: number, z: number) => l.reduce((n, q) => Math.min(n, Math.hypot(q.x - x, q.z - z)), 99);
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const d = metros(van, x, z);
        if (d > 6 || d > metros(quedan, x, z)) continue;
        const s = Math.max(3, suelo(X + x, Z + z));
        for (let y = s + 1; y <= Math.min(62, h + 26); y++) if (carne.has(m.get(X + x, y, Z + z))) o.terreno(X + x, y, Z + z, 0);
      }
    }
  }
}
