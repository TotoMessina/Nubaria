import { RUMBOS } from '../../../motor/formas';
import { ALTO } from '../../../motor/mundo';
import { Planilla } from '../../../motor/planilla';
import type { ContextoGeneracion, Vec3 } from '../../../motor/tipos';
import type { Poblado } from '../../vecindad/trazado';
import { PUERTA } from '../partes';
import { DERECHA, FONDO, FRENTE, IZQUIERDA, Obra, Pincel } from '../pincel';
import type { Azar, Ciudad, Plano } from '../tipos';
import { ajeno } from '../trazado';
import * as B from './bloques';
import { PLANOS, RELLENO } from './planos';

type XZ = [x: number, z: number];
/** Hasta dónde llega la ciudad desde el árbol grande, y los edificios que hacen falta para que valga la pena. */
const LARGO = 34, N = LARGO * 2 + 1, MINIMO = 7, MUCHOS = 16, LUGARES = 6;
/** Radio de la plaza en altura, y del tronco que la atraviesa. */
const PLAZA = 7, MIRADOR = 6.3, SUBE = 8, TRONCO = 3.4;
/** Aire entre el suelo y un tablado, lo más largo de un puente, y cuánto sube como mucho por bloque. */
const AIRE = 4, PUENTE = 15, CUESTA = 0.24;
/** Cuánto baja la cámara de las raíces. */
const RAIZ = 5;
const MADERA = 'base:tronco', TABLA = 'base:tabla', LOSA = 'formas:losa-madera', FRONDA = 'base:fronda', MESITA = 'muebles:farol-mesa';
const LIBRE = 0, TABLADO = 1, CASA = 2, PASO = 3, BORDE = 4, FUSTE = 5;
/** Cada lado sube uno y cada esquina es un descanso, alrededor del corazón del tronco. */
const VUELTA = [[1, 0, FONDO, 1, 1], [0, 1, IZQUIERDA, -1, 1], [-1, 0, FRENTE, -1, -1], [0, -1, DERECHA, 1, -1]] as const;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

interface Tablado { n: number; /** Abajo, a la altura de la plaza, o arriba, a la del mirador. */ nivel: 0 | 1; y: number; /** El patio del frente, de donde salen los puentes. */ patio: XZ; plano: Plano | null; giro: number; pos: XZ; celdas: XZ[]; casa: XZ[]; fuste: XZ[]; /** El medio del tronco que lo sostiene, y de qué lado del porche queda. */ eje: XZ; lado: number }
interface Puente { a: number; b: number; piso: [x: number, z: number, y: number][]; borde: [x: number, z: number, y: number][]; /** Lo que tiene que quedar libre en los tablados para llegar hasta el patio. */ cruce: XZ[] }

/** Convierte un pueblo en una ciudad en las copas. Si no hay lugar devuelve null, y no cambió nada. */
export function fundar(ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque: (motivo: string) => void = () => {}): Ciudad | null {
  const { mundo: m, num, biomas, islas } = ctx, { tope, celdas: ajenas } = ajeno(ctx, t, 5), o = new Obra(m, num, ajenas);
  // La entrada de cada cueva queda a cielo abierto: es por donde se la encuentra.
  for (const de of [ctx.datos, ctx.previos]) for (const { ruta: [p] } of (de.cuevas as { ruta: Vec3[] }[] | undefined) ?? []) if (p) tope.set(m.columna(p[0], p[2]), 99);
  const isla = islas.filter((i) => i.bioma && (i.tipo === 'grande' || i.tipo === 'comarca')).sort((a, b) => Math.hypot(a.x - t.centro[0], a.z - t.centro[2]) - Math.hypot(b.x - t.centro[0], b.z - t.centro[2]))[0]!;
  const suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num));
  for (const [i, b] of t.antes) o.terreno(...m.posicion(i), b);
  const no = (motivo: string): null => { porque(motivo); for (const [i, b] of o.antes) m.celdas[i] = b; return null; };

  const piso = new Planilla();
  /** Altura del suelo, sin contar árboles. Negativo si ahí no hay isla. */
  const suelo = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z);
    let y = piso.get(k);
    if (y === undefined) { y = ALTO - 1; while (y >= 0 && !suelos.has(m.get(x, y, z))) y--; piso.set(k, y); }
    return y;
  };
  /** Ahí arriba no se puede poner nada: hay una ruina, una cueva abierta, agua o algo que vuela. */
  const vedadas = new Planilla();
  const vedado = (x: number, z: number): boolean => {
    if (!m.dentro(x, 0, z)) return true;
    const k = m.columna(x, z);
    let v = vedadas.get(k);
    if (v === undefined) { const y = suelo(x, z); v = (tope.get(k) ?? -1) > (y < 0 ? 20 : y - 2) ? 1 : 0; vedadas.set(k, v); }
    return v === 1;
  };

  /** Lo mismo para algo que pasa por el aire: alcanza con dejarle lugar abajo. */
  const roza = (x: number, z: number, y: number): boolean => !m.dentro(x, 0, z) || (tope.get(m.columna(x, z)) ?? -1) > y - 4;

  /* ---- Dónde ---- */
  const sitios: { c: number; pos: Vec3; giro: number; alto: number }[] = [], L = Math.ceil(isla.r);
  for (let z = isla.z - L; z <= isla.z + L; z += 2) for (let x = isla.x - L; x <= isla.x + L; x += 2) {
    const h = suelo(x, z);
    if (h < 8 || h > 38) continue;
    let bien = true, techo = h, c = 0;
    for (let b = -8; b <= 8 && bien; b++) for (let a = -8; a <= 8 && bien; a++) {
      const d = Math.hypot(a, b), y = suelo(x + a, z + b);
      if (d > 8.4) continue;
      if (d < 5.5 ? vedado(x + a, z + b) || (d < 5 && Math.abs(y - h) > 2) : roza(x + a, z + b, h + 8)) bien = false;
      else techo = Math.max(techo, y);
    }
    if (!bien) continue;
    const alto = techo <= h + 8 - AIRE ? 8 : techo <= h + 12 - AIRE && h <= 34 ? 12 : 0;
    if (!alto) continue;
    for (let b = -26; b <= 26; b += 4) for (let a = -26; a <= 26; a += 4) { const d = Math.hypot(a, b); if (d < 10 || d > 26) continue; const y = suelo(x + a, z + b); c += vedado(x + a, z + b) ? 3 : y < 0 ? 1.5 : y > h + alto - 2 ? 2 : 0; }
    const giro = [0, 1, 2, 3].find((g) => entrada(x, h, z, g));
    if (giro !== undefined) sitios.push({ c: c + (alto > 8 ? 4 : 0), pos: [x, h, z], giro, alto });
  }
  /** Se puede entrar caminando de ese lado, y abajo entra la cámara de las raíces. */
  function entrada(x: number, h: number, z: number, giro: number): boolean {
    const p = new Pincel(o, x, h, z, giro);
    for (let v = -4, y = h; v >= -8; v--) { const [a, , b] = p.en(0, 0, v), s = suelo(a, b); if (s < 3 || Math.abs(s - y) > 1 || vedado(a, b)) return false; y = s; }
    for (let v = -3; v <= 3; v++) for (let u = -9; u <= 2; u++) {
      const [a, , b] = p.en(u, 0, v);
      if (suelo(a, b) < h - 1 || (tope.get(m.columna(a, b)) ?? -1) >= h - RAIZ - 2) return false;
      if (!m.get(a, h - RAIZ - 1, b)) return false;
    }
    return true;
  }
  if (!sitios.length) return no('lugar');

  /* ---- El plan: primero en papel ---- */
  const planear = ({ pos: [X, h, Z], giro, alto }: (typeof sitios)[number]) => {
    const capa = () => ({ uso: new Uint8Array(N * N), dueño: new Int8Array(N * N).fill(-1) }), capas = [capa(), capa()] as const, P = h + alto;
    const en = (x: number, z: number) => (z + LARGO) * N + x + LARGO, es = (x: number, z: number) => Math.abs(x) <= LARGO && Math.abs(z) <= LARGO;
    /** Hasta dónde llega lo de abajo, para que lo de arriba no lo pise. */
    const tapa = new Uint8Array(N * N), tapar = (x: number, z: number, y: number) => { if (es(x, z)) tapa[en(x, z)] = Math.max(tapa[en(x, z)]!, y); };
    /** Y desde dónde empieza lo de arriba, para lo que se agregue después abajo. */
    const fondo = new Uint8Array(N * N).fill(99);
    const tablados: Tablado[] = [], puentes: Puente[] = [];
    const sumar = (q: Tablado) => {
      tablados.push(q);
      const { uso, dueño } = capas[q.nivel];
      for (const [l, u] of [[q.celdas, TABLADO], [q.casa, CASA], [q.fuste, FUSTE]] as const) for (const [x, z] of l) {
        uso[en(x, z)] = u; dueño[en(x, z)] = q.n;
        if (u === FUSTE) for (const c of capas) c.uso[en(x, z)] = FUSTE;
        // El techo sale un bloque para cada lado.
        else if (q.nivel) fondo[en(x, z)] = q.y - 1;
        else { tapar(x, z, q.y + 4); if (u === CASA) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) tapar(x + a, z + b, q.y + (q.plano!.alto ?? 4 + (q.plano!.ancho + 3) / 2)); }
      }
    };
    const plaza: Tablado = { n: 0, nivel: 0, y: P, patio: [0, 0], plano: null, giro, pos: [0, 0], celdas: [], casa: [], fuste: [], eje: [0, 0], lado: 0 };
    for (let z = -PLAZA; z <= PLAZA; z++) for (let x = -PLAZA; x <= PLAZA; x++) { const d = Math.hypot(x, z); if (d <= TRONCO) plaza.fuste.push([x, z]); else if (d <= PLAZA + 0.3) plaza.celdas.push([x, z]); }
    sumar(plaza);
    const mirador: Tablado = { ...plaza, n: 1, nivel: 1, y: P + SUBE, celdas: [] };
    for (let z = -PLAZA; z <= PLAZA; z++) for (let x = -PLAZA; x <= PLAZA; x++) { const d = Math.hypot(x, z); if (d > TRONCO && d <= MIRADOR) mirador.celdas.push([x, z]); }
    sumar(mirador);
    const patio = (q: Tablado, [x, z]: XZ): XZ => { if (q.plano) return q.patio; const d = Math.hypot(x - 0.5, z - 0.5), r = q.nivel ? 4.4 : 5.2; return [0.5 + ((x - 0.5) / d) * r, 0.5 + ((z - 0.5) / d) * r]; };

    /** Un puente recto entre dos tablados. Devuelve null si algo se cruza. */
    const tender = (a: Tablado, b: Tablado): Puente | null => {
      if (a.nivel !== b.nivel) return null;
      const { uso, dueño } = capas[a.nivel], cruce: XZ[] = [];
      const [ax, az] = patio(a, b.patio), [bx, bz] = patio(b, [ax, az]), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      if (l < 3) return null;
      const cerca: { x: number; z: number; s: number }[] = [];
      for (let z = Math.floor(Math.min(az, bz)) - 2; z <= Math.max(az, bz) + 2; z++) for (let x = Math.floor(Math.min(ax, bx)) - 2; x <= Math.max(ax, bx) + 2; x++) {
        // Entre celda y celda, así de frente queda de dos de ancho.
        const s = ((x + 0.5 - ax) * dx + (z + 0.5 - az) * dz) / (l * l), d = Math.abs((x + 0.5 - ax) * dz - (z + 0.5 - az) * dx) / l;
        if (d > 1 || s < 0 || s > 1) continue;
        if (!es(x, z) || roza(X + x, Z + z, Math.min(a.y, b.y) - 1)) return null;
        const u = uso[en(x, z)]!, de = dueño[en(x, z)];
        if (u === LIBRE) cerca.push({ x, z, s }); else if (u !== TABLADO || (de !== a.n && de !== b.n)) return null; else cruce.push([x, z]);
      }
      if (cerca.length < 2) return null;
      const s0 = Math.min(...cerca.map((q) => q.s)), s1 = Math.max(...cerca.map((q) => q.s)), largo = (s1 - s0) * l + 1;
      if (largo > PUENTE || Math.abs(b.y - a.y) > largo * CUESTA) return null;
      // Cuelga un poco en el medio, sin que la cuesta pase de medio bloque por paso.
      const comba = Math.min(largo > 7 ? 1 : 0.5, Math.max(0, (0.45 * largo - Math.abs(b.y - a.y)) / Math.PI)), piso = cerca.map(({ x, z, s }): [number, number, number] => { const k = s1 > s0 ? (s - s0) / (s1 - s0) : 0.5; return [x, z, Math.round((a.y + (b.y - a.y) * k - comba * Math.sin(Math.PI * k)) * 2) / 2]; });
      const mio = new Map(piso.map(([x, z, y]) => [en(x, z), y])), borde = new Map<number, [number, number, number]>();
      for (const [x, z, y] of piso) {
        if (suelo(X + x, Z + z) > y - 3 || (a.nivel ? tapa[en(x, z)]! > y - 2 : fondo[en(x, z)]! < y + 4)) return null;
        for (const [c, d] of OCHO) { const i = en(x + c, z + d); if (mio.has(i)) continue; if (!es(x + c, z + d) || roza(X + x + c, Z + z + d, y)) return null; const u = uso[i]; if (u === TABLADO && (dueño[i] === a.n || dueño[i] === b.n)) continue; if (u !== LIBRE) return null; borde.set(i, [x + c, z + d, Math.max(borde.get(i)?.[2] ?? 0, Math.ceil(y))]); }
      }
      return { a: a.n, b: b.n, piso, borde: [...borde.values()], cruce };
    };
    const cruzar = (q: Puente) => { const { nivel } = tablados[q.a]!, { uso } = capas[nivel]; puentes.push(q); for (const [l, u] of [[q.piso, PASO], [q.borde, BORDE]] as const) for (const [x, z, y] of l) { uso[en(x, z)] = u; if (nivel) fondo[en(x, z)] = Math.floor(y) - 1; else tapar(x, z, Math.ceil(y) + 4); } };

    const probar = (plano: Plano, nivel: 0 | 1): boolean => {
      const { uso, dueño } = capas[nivel], base = P + nivel * SUBE;
      let mejor: { q: Tablado; via: Puente; c: number } | null = null;
      for (let k = 0; k < 110; k++) {
        const ang = azar() * Math.PI * 2, r = 11 + azar() * 13, lado = azar() < 0.5 ? 1 : -1, x = Math.round(Math.cos(ang) * r), z = Math.round(Math.sin(ang) * r), giro = RUMBOS.reduce((g, [a, b], i) => (a * -x + b * -z > RUMBOS[g]![0] * -x + RUMBOS[g]![1] * -z ? i : g), 0);
        const [fx, fz] = RUMBOS[giro]!, [rx, rz] = RUMBOS[(giro + 1) % 4]!, p = new Pincel(o, x, 0, z, giro), W = (plano.ancho - 1) / 2, D = plano.fondo, xz = (u: number, v: number): XZ => { const [a, , b] = p.en(u, 0, v); return [a, b]; };
        const q: Tablado = { n: tablados.length, nivel, y: 0, patio: xz(0, -2), plano, giro, pos: [x, z], celdas: [], casa: [], fuste: [], eje: xz(lado * (W + 2), -1), lado };
        q.patio = [q.patio[0] + 0.5, q.patio[1] + 0.5];
        let bien = true, techo = 0, cielo = 99;
        for (let v = -4; v <= D + 1 && bien; v++) for (let u = -W - 4; u <= W + 4 && bien; u++) {
          const fuste = Math.abs(u - lado * (W + 2)) + Math.abs(v + 1) <= 1, afuera = Math.abs(u) - W - 1 + Math.max(0, -2 - v, v - D) > 0;
          // Alrededor del tablado queda un paso de aire.
          if (!fuste && Math.abs(u) > W + 2) continue;
          const a = x + rx * u - fx * v, b = z + rz * u - fz * v;
          if (!es(a, b) || uso[en(a, b)] !== LIBRE || roza(X + a, Z + b, base + 4) || (fuste && (capas[0].uso[en(a, b)] !== LIBRE || capas[1].uso[en(a, b)] !== LIBRE)) || (fuste && vedado(X + a, Z + b))) { bien = false; break; }
          const s = suelo(X + a, Z + b);
          if (!nivel) cielo = Math.min(cielo, fondo[en(a, b)]!);
          techo = Math.max(techo, s, (tope.get(m.columna(X + a, Z + b)) ?? -1) - 1, nivel ? tapa[en(a, b)]! - AIRE : 0);
          if (fuste) { q.fuste.push([a, b]); if (s < 3) bien = false; } else if (v >= -3 && v <= D && !afuera) (v >= 0 && v < D && Math.abs(u) <= W ? q.casa : q.celdas).push([a, b]);
        }
        if (!bien) continue;
        const min = Math.max(techo + AIRE + 1, base - (nivel ? 1 : 3)), max = Math.min(base + (nivel ? 3 : 4), ALTO - 2 - (plano.alto ?? 10), cielo - (plano.alto ?? 4 + (plano.ancho + 3) / 2) - 1);
        if (min > max) continue;
        for (const y of [...new Set([0, -1, 1, -2, 2, 3, 4, -3].map((d) => base + d).concat(min))].filter((y) => y >= min && y <= max).slice(0, 2)) {
          // Un tablado entero de distinto nivel que el de al lado queda más lindo.
          q.y = y;
          for (const v of tablados) {
            if (v.nivel !== nivel) continue;
            // Si ya se perdió contra otro lugar, no hace falta ni medirlo.
            if (mejor && r * 0.6 + 1 + (v.plano ? 0 : 3) + (y === base ? 2 : 0) + plano.lejos * (24 - r) * 0.8 >= mejor.c) continue;
            const via = Math.hypot(v.pos[0] - x, v.pos[1] - z) < 28 ? tender(v, q) : null;
            if (!via) continue;
            // Los dos tablados todavía no están marcados: el puente no puede pasar por adentro de la casa nueva.
            const propias = new Set([...q.casa, ...q.fuste, ...q.celdas].map((c) => en(...c)));
            const piso = via.piso.filter(([a, b]) => !propias.has(en(a, b))), casa = new Set([...q.casa, ...q.fuste].map((c) => en(...c)));
            if (piso.length < 2 || via.piso.some(([a, b]) => casa.has(en(a, b)))) continue;
            const c = r * 0.6 + via.piso.length * 0.5 + (v.plano ? 0 : 3) + (y === base ? 2 : 0) + plano.lejos * (24 - r) * 0.8;
            if (!mejor || c < mejor.c) mejor = { q: { ...q }, via, c };
          }
        }
      }
      if (!mejor) return false;
      const { q, via } = mejor;
      sumar(q);
      // Con el tablado ya marcado, el puente se corta donde empieza.
      const final = tender(tablados[via.a]!, q);
      if (!final) { tablados.pop(); for (const c of [...q.celdas, ...q.casa, ...q.fuste]) { uso[en(...c)] = LIBRE; dueño[en(...c)] = -1; } for (const c of q.fuste) for (const l of capas) l.uso[en(...c)] = LIBRE; return false; }
      cruzar(final);
      return true;
    };
    for (const plano of PLANOS) for (let k = 0; k < plano.cuantos; k++) if (!probar(plano, 0)) probar(plano, 1);
    for (const nivel of [1, 0] as const) for (let k = 0; k < 4 && tablados.length < MUCHOS + 2; k++) probar(k < 2 && nivel ? RELLENO[1]! : RELLENO[0]!, nivel);
    // Algún puente más, para dar la vuelta sin volver siempre al medio.
    let extra = 0;
    for (let i = 2; i < tablados.length && extra < 5; i++) for (let k = i + 1; k < tablados.length && extra < 5; k++) if (!puentes.some((p) => p.a === i && p.b === k)) { const p = tender(tablados[i]!, tablados[k]!); if (p) { cruzar(p); extra++; } }
    return { X, h, Z, P, giro, alto, capas, en, es, tablados, puentes };
  };
  type Plan = ReturnType<typeof planear>;
  /** La Casa de los Anillos pesa más: sin ella no hay quien lea el árbol. */
  const seLee = (p: Plan): boolean => p.tablados.some((q) => q.plano?.id === 'anillos'), alcanza = (p: Plan): boolean => p.tablados.length - 1 >= MINIMO, vale = (p: Plan): number => p.tablados.length + (alcanza(p) ? 100 : 0) + (seLee(p) ? 4 : 0);
  let plan: Plan | null = null;
  const vistos: Vec3[] = [];
  for (const s of sitios.sort((a, b) => a.c - b.c)) {
    // Sin quien lea el árbol se sigue buscando un poco más.
    if (vistos.length >= LUGARES * (!plan || !alcanza(plan) ? 5 : seLee(plan) ? 1 : 2) || (plan && plan.tablados.length > MUCHOS)) break;
    if (vistos.some((q) => Math.hypot(q[0] - s.pos[0], q[2] - s.pos[2]) < 4)) continue;
    vistos.push(s.pos);
    const p = planear(s);
    if (!plan || vale(p) > vale(plan)) plan = p;
  }
  if (!plan || !alcanza(plan)) return no(`sólo ${(plan?.tablados.length ?? 1) - 1} edificios`);
  return construir(plan);

  /* ---- Ahora sí ---- */
  function construir({ X, h, Z, P, giro, alto, capas, en, es, tablados, puentes }: Plan): Ciudad {
    const p = new Pincel(o, X, h, Z, giro), libre = (x: number, y: number, z: number) => m.dentro(x, y, z) && !m.get(x, y, z);
    talar();
    /** Por donde se camina: ahí no crece nada. */
    const aire = new Set<number>(), despejar = (x: number, y: number, z: number, k = 3) => { for (let i = 1; i <= k; i++) { o.terreno(X + x, y + i, Z + z, 0); if (i <= 4 && m.dentro(X + x, y + i, Z + z)) aire.add(m.indice(X + x, y + i, Z + z)); } };

    /* El Abuelo: un tronco hueco con una escalera adentro. */
    const cima = alto + SUBE, punto = cima + 5;
    for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) {
      const d = Math.hypot(u, v), [x, , z] = p.en(u, 0, v), s = suelo(x, z);
      for (let k = Math.min(0, s - h) - 1; k <= punto; k++) if (d <= (k <= 0 ? 4.6 : k <= 2 ? 4.1 : k <= cima ? TRONCO : 2.6)) p.poner(u, k, v, MADERA);
    }
    // Contrafuertes: raíces que salen del tronco y se meten en la tierra.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.45;
      for (let r = 4; r <= 8.5; r += 0.5) { const u = Math.round(Math.sin(a) * r), v = Math.round(Math.cos(a) * r); if (Math.abs(u) < 3 && v < 0) continue; const [x, , z] = p.en(u, 0, v), s = suelo(x, z), k = Math.round(4 - (r - 4) * 0.95); if (s > 3 && !vedado(x, z)) for (let y = s; y < s + k; y++) o.poner(x, y, z, num(MADERA)); }
    }
    // La cámara de abajo, a la que se llega por la misma escalera.
    for (let v = -3; v <= 3; v++) for (let u = -9; u <= 2; u++) for (let k = -RAIZ - 1; k <= -1; k++) {
      const pared = u === -9 || u === 2 || Math.abs(v) === 3 || k === -RAIZ - 1 || k === -1, adentro = u < -2 && !pared && !(Math.abs(v) === 2 && (u < -7 || u === -3)) && k > -RAIZ;
      if (adentro) p.poner(u, k, v, ''); else if (pared ? !p.hay(u, k, v) : k === -RAIZ) p.poner(u, k, v, k === -RAIZ ? 'base:arcilla' : MADERA);
    }
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) for (let k = -RAIZ - 1; k <= 0; k++) p.poner(u, k, v, MADERA);
    for (let k = -RAIZ + 1; k <= cima + 3; k++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (u || v) p.poner(u, k, v, '');
    for (let k = 1 - RAIZ; k <= cima; k++) { const [u, v, sube, a, b] = VUELTA[(((k - 1) % 4) + 4) % 4]!; p.forma(u, k, v, 'formas:escalera-madera', sube); p.poner(a, k, b, MADERA); }
    for (let k = -RAIZ; k <= cima + 3; k++) p.poner(0, k, 0, k % 4 === 2 || k === -2 ? B.SAVIA : MADERA);
    // En lo más alto la escalera se termina: el resto es tronco.
    for (let k = -RAIZ + 1; k <= -RAIZ + 2; k++) p.poner(-2, k, -1, '');
    for (const k of [0, 1, 2]) p.poner(-1, k, -1, B.RAICES);
    p.marcar('raices', -1, 0, -1);
    p.poner(-6, 1 - RAIZ, 0, B.CORTE); p.marcar('corte', -6, 1 - RAIZ, 0);
    // La raíz que falta, del otro lado del corte.
    for (const [u, v, k] of [[-7, 2, 3], [-7, -2, 2], [-4, 2, 2], [-8, 0, 3]] as const) for (let y = 1; y <= k; y++) p.poner(u, y - RAIZ, v, y === 2 && u === -8 ? B.SAVIA : MADERA);
    for (const [u, v] of [[-7, -1], [-5, 2], [-4, -2]] as const) p.poner(u, -2, v, B.LIANA);
    // Puerta abajo, y salidas a la plaza y al mirador.
    for (let v = -5; v <= -2; v++) for (const k of [1, 2]) p.poner(0, k, v, '');
    p.poner(0, 1, -3, PUERTA);
    for (const y of [alto, cima]) for (let v = -4; v <= -2; v++) for (const k of [1, 2]) p.poner(1, y + k, v, '');

    /* El camino desde la puerta. */
    let nivel = h;
    for (let v = -4; v >= -8; v--) {
      const [a, , b] = p.en(0, 0, v);
      // El primer paso es parejo, para que la puerta no quede contra un escalón.
      if (v < -4) nivel += Math.sign(suelo(a, b) - nivel);
      for (let u = -1; u <= 1; u++) { const [x, , z] = p.en(u, 0, v), s = suelo(x, z); if (Math.hypot(u, v) <= 4.1 && u) continue; for (let y = Math.min(s, nivel); y < nivel; y++) o.poner(x, y, z, num('base:arcilla')); o.poner(x, nivel, z, num((v + u) & 1 ? TABLA : 'base:pizarra')); for (let y = nivel + 1; y <= Math.max(s, nivel + 3); y++) o.terreno(x, y, z, 0); }
      // Un arco de ramas con cuatro campanillas.
      if (v === -6) {
        for (const u of [-3, 3]) { const [x, , z] = p.en(u, 0, v), s = Math.min(nivel, Math.max(3, suelo(x, z))); for (let y = s; y <= nivel + 4; y++) o.poner(x, y, z, num(MADERA)); }
        for (let u = -4; u <= 4; u++) p.poner(u, nivel - h + 5, v, Math.abs(u) === 4 ? FRONDA : MADERA);
        for (const u of [-3, -1, 0, 2, 3]) p.poner(u, nivel - h + 6, v, FRONDA);
        for (const u of [-2, -1, 1, 2]) { p.poner(u, nivel - h + 4, v, B.CAMPANILLA); p.marcar('campanilla', u, nivel - h + 4, v); }
      }
    }
    const fin = nivel - h;
    { const [x, , z] = p.en(2, 0, -8), s = suelo(x, z); for (let y = Math.min(s < 3 ? nivel : s, nivel); y <= nivel; y++) o.poner(x, y, z, num('base:pizarra')); for (let y = nivel + 1; y <= Math.max(s, nivel + 3); y++) o.terreno(x, y, z, 0); }
    p.poner(2, fin + 1, -8, 'vecindad:muelle');
    const muelle = p.en(2, fin + 1, -8), puerta = p.en(0, 1, -4);

    /* Los tablados. */
    // De abajo hacia arriba: al despejar una casa no se toca el piso de la de encima.
    for (const q of [...tablados].sort((a, b) => a.nivel - b.nivel)) {
      const paso = new Set(puentes.filter((v) => v.a === q.n || v.b === q.n).flatMap((v) => v.cruce).map((c) => en(...c)));
      const mio = new Set([...q.celdas, ...q.casa, ...q.fuste].map((c) => en(...c)));
      for (const [x, z] of [...q.celdas, ...q.casa]) { o.poner(X + x, q.y, Z + z, num(q.plano || q.nivel || Math.hypot(x, z) < 6 ? TABLA : B.TABLILLA)); despejar(x, q.y, z, q.casa.length ? 9 : 4); }
      const orilla = q.celdas.filter(([x, z]) => OCHO.some(([a, b]) => !mio.has(en(x + a, z + b))));
      orilla.forEach(([x, z], i) => {
        // Una viga por debajo del borde, y enredaderas que cuelgan.
        if (paso.has(en(x, z))) return;
        const poste = i % 7 === 3;
        o.poner(X + x, q.y + 1, Z + z, num(poste ? MADERA : B.SOGA));
        if (poste) o.poner(X + x, q.y + 2, Z + z, num(MESITA));
        if (azar() < 0.16 && libre(X + x, q.y - 1, Z + z)) o.poner(X + x, q.y - 1, Z + z, num(B.LIANA));
      });
    }
    // Ménsulas de la plaza y su mirador.
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; for (let k = 0; k <= 3; k++) { const r = 3.4 + k; p.poner(Math.round(Math.sin(a) * r), alto - 4 + k, Math.round(Math.cos(a) * r), MADERA); } }
    p.poner(-1, cima + 1, -4, 'muebles:silla'); p.marcar('mirador', -1, cima + 1, -4); 
    // Lo que hay en la plaza: el nudo mayor, el puesto y los bancos.
    p.poner(-1, alto + 1, -4, B.NUDO); p.marcar('nudo', -1, alto + 1, -4); p.marcar('corazon', -1, alto + 1, -4);
    p.poner(4, alto + 1, -2, 'vecindad:puesto');
    for (const [u, v] of [[-4, 2], [-4, 0]] as const) p.poner(u, alto + 1, v, 'vecindad:banco');
    for (const [u, v] of [[2, 4], [-2, 4]] as const) p.poner(u, alto + 1, v, 'muebles:maceta');
    p.poner(0, alto + 3, -4, B.ESTANDARTE); p.marcar('semilla', -3, alto + 1, -5);
    for (const a of [0.9, 2.4, 3.9, 5.4]) p.poner(Math.round(Math.sin(a) * 4), alto + 3, Math.round(Math.cos(a) * 4), 'muebles:farol-pared');

    /* Los puentes. */
    for (const q of puentes) {
      for (const [x, z, y] of q.piso) { const alta = Math.ceil(y); o.poner(X + x, alta, Z + z, num(y === alta ? TABLA : LOSA)); despejar(x, alta, z); }
      for (const [x, z, y] of q.borde) { despejar(x, y - 1, z); o.poner(X + x, y + 1, Z + z, num(B.SOGA)); }
    }

    /* Las casas, cada una contra su árbol. */
    const nudos = new Set(['taberna', 'anillos', 'nido-grande', 'botica', 'taller', 'vivero']);
    for (const q of tablados) {
      if (!q.plano) continue;
      const c = new Pincel(o, X + q.pos[0], q.y, Z + q.pos[1], q.giro), D = q.plano.fondo, [ex, ez] = q.eje;
      q.plano.hacer(c, azar);
      for (const [x, z] of q.fuste) { const s = suelo(X + x, Z + z); for (let y = s; y <= q.y + 9; y++) if (y <= q.y + 6 || (x === ex && z === ez)) o.poner(X + x, y, Z + z, num(MADERA)); }
      // Raíces, y ramas que sostienen el tablado.
      for (const [a, b] of LADOS) { const x = ex + a * 2, z = ez + b * 2, s = suelo(X + x, Z + z); if (s >= 3 && s < q.y - 3) o.poner(X + x, s + 1, Z + z, num(MADERA)); }
      const W = (q.plano.ancho - 1) / 2;
      for (let k = 0; k <= W + 2; k++) { c.poner(q.lado * (W + 1 - k), -1 - Math.max(0, 3 - k), Math.min(D - 1, k), MADERA); c.poner(q.lado * Math.max(0, W + 1 - k), -1 - Math.max(0, 2 - k), -1, MADERA); }
      if ((o.lugares.nudo?.length ?? 0) < 4 && nudos.has(q.plano.id)) { nudos.delete(q.plano.id); c.poner(q.lado * W, 1, -1, B.NUDO); c.marcar('nudo', q.lado * W, 1, -1); }
      copa(X + ex, q.y + 11, Z + ez, 3.7, false);
      for (const s of [-1, 1]) { const [x, , z] = c.en(q.lado * (W + 2) + s * 2, 0, s > 0 ? 2 : -4); copa(x, q.y + 8 + Math.round(azar() * 2), z, 2.5, false); }
    }

    /* Un repaso: donde un piso alto dé al vacío, soga. */
    const pisos = [...tablados.flatMap((q) => q.celdas.map(([x, z]): [number, number, number] => [x, z, q.y])), ...puentes.flatMap((q) => q.piso.map(([x, z, y]): [number, number, number] => [x, z, Math.ceil(y)]))], soga = num(B.SOGA);
    for (const [x, z, y] of pisos) {
      if (m.get(X + x, y + 1, Z + z) === soga) continue;
      for (const [a, b] of LADOS) if ([-2, -1, 0, 1].every((k) => libre(X + x + a, y + k, Z + z + b))) o.poner(X + x + a, y + 1, Z + z + b, soga);
    }

    /* La copa del Abuelo: de un lado verde, del otro seca. */
    const ramas = 8;
    for (let i = 0; i < ramas; i++) {
      const a = (i / ramas) * Math.PI * 2 + 0.2, largo = 8 + azar() * 2, seca = i >= 3, sube = 4 + Math.round(azar() * 2);
      for (let r = 2; r <= largo; r += 0.5) { const x = X + Math.round(Math.cos(a) * r), z = Z + Math.round(Math.sin(a) * r), y = P + SUBE + 3 + Math.round((sube * r) / largo); if (libre(x, y, z) && !aire.has(m.indice(x, y, z))) o.poner(x, y, z, num(MADERA)); }
      copa(X + Math.round(Math.cos(a) * largo), P + SUBE + 3 + sube, Z + Math.round(Math.sin(a) * largo), seca ? 3.8 : 4.8, seca, seca ? (i % 2 ? 0.5 : 0.85) : 1);
    }
    copa(X, h + punto + 2, Z, 5.6, true, 0.85);
    /** Una mata de hojas redonda y algo chata, hueca. No tapa nada de lo que ya hay. */
    function copa(cx: number, cy: number, cz: number, r: number, seca: boolean, densa = 1): void {
      const R = Math.ceil(r);
      for (let b = -R; b <= R; b++) for (let k = -R; k <= R; k++) for (let a = -R; a <= R; a++) {
        const d = Math.hypot(a, k * 1.35, b) + (azar() - 0.5) * 0.7;
        if (d > r || d < r - 2 || azar() > densa || cy + k > ALTO - 2 || cy + k <= P + 1 || !libre(cx + a, cy + k, cz + b) || aire.has(m.indice(cx + a, cy + k, cz + b)) || roza(cx + a, cz + b, cy + k)) continue;
        o.poner(cx + a, cy + k, cz + b, num(seca ? B.SECA : FRONDA));
      }
    }

    return {
      clave: t.centro.join(), centro: p.en(2, alto + 1, -5), cultura: 'bosque',
      edificios: [{ plano: 'abuelo', giro, pos: [X, h, Z] as Vec3, ancho: 7, fondo: 7 }, ...tablados.flatMap((q) => (q.plano ? [{ plano: q.plano.id, giro: q.giro, pos: [X + q.pos[0], q.y, Z + q.pos[1]] as Vec3, ancho: q.plano.ancho, fondo: q.plano.fondo }] : []))],
      camas: o.camas, puesto: p.en(4, alto + 1, -2), muelle, lugares: o.lugares, puertas: [puerta], antes: [...o.antes], obra: [...o.hecho].map(([i]) => [i, m.celdas[i]!]),
    };

    /** Saca enteros los árboles que quedarían en el medio, para que no haya copas flotando. */
    function talar(): void {
      const tronco = num(MADERA), fronda = num(FRONDA), pies: { x: number; z: number; y: number; va: boolean }[] = [], R = LARGO + 4;
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const s = suelo(X + x, Z + z);
        if (s < 0 || m.get(X + x, s + 1, Z + z) !== tronco) continue;
        let va = false;
        for (let b = -3; b <= 3 && !va; b++) for (let a = -3; a <= 3; a++) if (es(x + a, z + b) && capas.some((c) => c.uso[en(x + a, z + b)] !== LIBRE)) { va = true; break; }
        pies.push({ x, z, y: s, va });
      }
      for (const q of pies) if (q.va) for (let y = q.y + 1; m.get(X + q.x, y, Z + q.z) === tronco; y++) o.terreno(X + q.x, y, Z + q.z, 0);
      const van = pies.filter((q) => q.va), quedan = pies.filter((q) => !q.va), metros = (l: typeof pies, x: number, z: number) => l.reduce((n, q) => Math.min(n, Math.hypot(q.x - x, q.z - z)), 99);
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const s = suelo(X + x, Z + z);
        let hay = false;
        for (let y = Math.max(s, 5) + 1; y < Math.min(ALTO, h + 26) && !hay; y++) hay = m.get(X + x, y, Z + z) === fronda;
        if (!hay) continue;
        const d = metros(van, x, z);
        if (d < 5 && d <= metros(quedan, x, z)) for (let y = Math.max(s, 5) + 1; y < Math.min(ALTO, h + 26); y++) if (m.get(X + x, y, Z + z) === fronda) o.terreno(X + x, y, Z + z, 0);
      }
    }
  }
}
