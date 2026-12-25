import { RUMBOS } from '../../../motor/formas';
import type { ContextoGeneracion, Vec3 } from '../../../motor/tipos';
import { alcanzar } from '../../pueblo/caminos';
import type { Poblado } from '../../vecindad/trazado';
import { PUERTA } from '../partes';
import { FONDO, Obra, Pincel } from '../pincel';
import type { Azar, Ciudad, Plano } from '../tipos';
import { ajeno } from '../trazado';
import * as B from './bloques';
import { ALREDEDOR, ANCHO, cupula, HONDO, SALAS } from './planos';

type XZ = [x: number, z: number];
/** Hasta dónde llega la ciudad desde el medio del escalonado. */
const RADIO = 24, LARGO = 30, N = LARGO * 2 + 1;
/** Medio lado del escalonado, cuánto se le recorta a las esquinas, a qué altura está la terraza y hasta dónde llega la plaza. */
const M = 10, CORTE = 17, TERRAZA = 5, PLAZA = 19;
/** Cuántos lugares se planean, cuántos planes se llegan a construir, y cuántas casas tiene que haber alrededor. */
const LUGARES = 10, INTENTOS = 5, CASAS = 1;
const AGUA = 'liquidos:agua', TRONCO = 'base:tronco', HOJA = 'base:fronda', CUARZO = 'prisma:cristal', LUZ = 'prisma:nucleo';
/** Para qué se usa cada celda. Cero es libre. */
const ABIERTO = 1, CASA = 2, PORCHE = 3;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...LADOS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'];

/** ¿Es del escalonado? */
const cuerpo = (u: number, v: number): boolean => Math.abs(u) <= M && Math.abs(v) <= M && Math.abs(u) + Math.abs(v) <= CORTE;
const orilla = (u: number, v: number): boolean => OCHO.some(([a, b]) => !cuerpo(u + a, v + b));
/** Lo que tiene que entrar sí o sí: el escalonado, una vereda alrededor y la plaza del frente. */
const PLANTA: XZ[] = [];
for (let v = -PLAZA; v <= M + 1; v++) for (let u = -M - 1; u <= M + 1; u++) if (cuerpo(u, v) || OCHO.some(([a, b]) => cuerpo(u + a, v + b)) || (v < -M && Math.abs(u) <= 6)) PLANTA.push([u, v]);

/** Lo que se puede saltear si ahí hay algo de otros o se termina la isla: el borde de la vereda y de la plaza. */
const optativa = (u: number, v: number): boolean => !cuerpo(u, v) && (v < -M ? Math.abs(u) >= 5 || (v === -PLAZA && Math.abs(u) > 3) : v > M || (Math.abs(v) > 1 && Math.abs(Math.abs(v) - 5) > 1));
/** Cuántas celdas pueden quedar asomadas al vacío, y cuánto cuelga lo que las sostiene. */
const ASOMA = 44, SOSTEN = 4, CUELGA = 9;

/** Dónde va cada cosa del acertijo: la lámpara, hacia dónde alumbra, y los espejos en el orden en que los toca la luz. */
const RAYO = { lampara: [-4, 3], sigue: [-3, 3], espejos: [[2, 3], [2, -3], [-3, -3], [-3, 1], [0, 1]], puerta: [0, -5] } as const;

interface Lote { plano: Plano; giro: number; /** El medio del frente. */ pos: XZ; y: number; porche: XZ[] }

/** Convierte un pueblo en la ciudad escalonada. Si no hay lugar devuelve null, y no cambió nada. */
export function fundar(ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque: (motivo: string) => void = () => {}): Ciudad | null {
  const { mundo: m, num, biomas, islas } = ctx, { tope, celdas: ajenas } = ajeno(ctx, t, 5, 1);
  // La entrada de cada cueva queda a cielo abierto: es por donde se la encuentra.
  for (const de of [ctx.datos, ctx.previos]) for (const { ruta: [p] } of (de.cuevas as { ruta: Vec3[] }[] | undefined) ?? []) if (p) tope.set(m.columna(p[0], p[2]), 99);
  const isla = islas.filter((i) => i.bioma && (i.tipo === 'grande' || i.tipo === 'comarca')).sort((a, b) => Math.hypot(a.x - t.centro[0], a.z - t.centro[2]) - Math.hypot(b.x - t.centro[0], b.z - t.centro[2]))[0]!;
  const suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num)), propios = isla.bioma!.suelo;
  let o = new Obra(m, num, ajenas);
  const vaciar = () => { for (const [i, b] of t.antes) o.terreno(...m.posicion(i), b); }, deshacer = () => { for (const [i, b] of o.antes) m.celdas[i] = b; };
  vaciar();
  const no = (motivo: string): null => { porque(motivo); deshacer(); return null; };

  const piso = new Map<number, number>();
  /** Altura del suelo, sin contar los cristales. Negativo si ahí no hay isla. */
  const suelo = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z);
    let y = piso.get(k);
    if (y === undefined) { y = 63; while (y >= 0 && !suelos.has(m.get(x, y, z))) y--; piso.set(k, y); }
    return y;
  };
  const vedado = (x: number, z: number): boolean => { if (!m.dentro(x, 0, z)) return true; const y = suelo(x, z); return (tope.get(m.columna(x, z)) ?? -1) > (y < 0 ? 20 : y - 2); };

  /* ---- Dónde ---- */
  const sitios: { c: number; pos: Vec3; giro: number }[] = [], L = Math.ceil(isla.r) + 4;
  for (let giro = 0; giro < 4; giro++) {
    // Primero las de los bordes: son las que más fallan, y con una alcanza para descartar.
    const q = new Pincel(o, 0, 0, 0, giro), planta = PLANTA.map(([u, v]): [number, number, boolean] => { const [x, , z] = q.en(u, 0, v); return [x, z, optativa(u, v)]; }).sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
    for (let z = Math.round(isla.z) - L; z <= isla.z + L; z++) for (let x = Math.round(isla.x) - L; x <= isla.x + L; x++) {
      const altos: number[] = [];
      let asoma = 0, salta = 0, mal = false;
      for (const [a, b, puede] of planta) { if (vedado(x + a, z + b)) { if (puede) { salta++; continue; } mal = true; break; } const s = suelo(x + a, z + b); if (s < 4) { if (puede) salta++; else if (++asoma > ASOMA) { mal = true; break; } } else altos.push(s); }
      if (mal) continue;
      const orden = altos.slice().sort((a, b) => a - b), h = orden[altos.length >> 1]!;
      // Una punta se recorta y un pozo cuenta como si asomara, pero no tantos.
      asoma += altos.filter((s) => s < h - CUELGA).length;
      if (asoma > ASOMA || orden[Math.floor(altos.length * 0.96)]! > h + 7 || h > 44) continue;
      sitios.push({ c: altos.reduce((n, s) => n + Math.min(8, Math.abs(s - h)), 0) / altos.length + (asoma + salta) * 0.04, pos: [x, h, z], giro });
    }
  }
  if (!sitios.length) return no('no entra el escalonado');

  /* ---- En papel ---- */
  const en = (x: number, z: number) => (z + LARGO) * N + x + LARGO, cabe = (x: number, z: number) => Math.abs(x) <= LARGO && Math.abs(z) <= LARGO;
  const planear = ([X, h, Z]: Vec3, giro: number) => {
    const p = new Pincel(o, X, h, Z, giro), local = (u: number, v: number): XZ => { const [x, , z] = p.en(u, 0, v); return [x - X, z - Z]; };
    /* La parte de la isla que es ciudad: se llega caminando desde el medio. */
    const es = new Uint8Array(N * N), region: XZ[] = [[0, 0]], T = new Int16Array(N * N), uso = new Uint8Array(N * N);
    es[en(0, 0)] = 1;
    const planas: XZ[] = [];
    for (const [u, v] of PLANTA) { const c = local(u, v); if (optativa(u, v) && (vedado(X + c[0], Z + c[1]) || suelo(X + c[0], Z + c[1]) < 4)) continue; uso[en(...c)] = cuerpo(u, v) ? CASA : ABIERTO; planas.push(c); if (u || v) { es[en(...c)] = 1; region.push(c); } }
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

    /* Las casas, mirando al escalonado o a la plaza. */
    const lotes: Lote[] = [], frente = local(0, -15);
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
    for (const plano of ALREDEDOR) for (let k = 0; k < plano.cuantos; k++) if (!probar(plano)) break;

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
    if (q.lotes.length >= CASAS) planes.push({ ...q, c: s.c }); else sobra += `${q.lotes.length}/${q.region.length} `;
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
      if (k !== 'cartas' && !LADOS.some(([a, b]) => [0, -1, 1].some((d) => l.has(m.indice(q[0] + a, q[1] + d, q[2] + b))))) return `${k} ${q}`;
    return c.puertas.every((q) => l.has(m.indice(...q))) ? '' : 'la puerta';
  }

  /* ---- Ahora sí ---- */
  function construir({ X, h, Z, giro, es, region, T, uso, lotes }: Plan): Ciudad {
    const p = new Pincel(o, X, h, Z, giro), arriba = num(propios.cima), relleno = num(propios.relleno), baldosa = num(B.BALDOSA), azulejo = num(B.AZULEJO), libre = (x: number, y: number, z: number) => m.dentro(x, y, z) && !m.get(x, y, z);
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

    /* El escalonado: un bloque macizo donde después se abren las salas. */
    for (let v = -M; v <= M; v++) for (let u = -M; u <= M; u++) {
      if (!cuerpo(u, v)) continue;
      const borde = orilla(u, v);
      for (let k = 0; k < TERRAZA; k++) p.poner(u, k, v, borde && k === 4 ? B.AZULEJO : B.PARED);
      p.poner(u, TERRAZA, v, borde ? B.PARED : B.BALDOSA);
      if (borde && !(v === -M && Math.abs(u) <= 3)) p.poner(u, TERRAZA + 1, v, (u + v + 40) % 4 ? B.PARED : B.AZULEJO);
    }
    /* La sala de los espejos, con un pasillo a cada costado y otro al fondo. */
    p.caja(-4, 4, 0, 0, -4, 4, B.BALDOSA); p.caja(-4, 4, 1, 4, -4, 4, '');
    for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (Math.abs(Math.hypot(u, v) - 3) < 0.45) p.poner(u, 0, v, B.AZULEJO);
    for (const s of [-1, 1]) {
      p.caja(Math.min(s * 5, s * M), Math.max(s * 5, s * M), 0, 0, -1, 1, B.BALDOSA); p.caja(Math.min(s * 5, s * M), Math.max(s * 5, s * M), 1, 3, -1, 1, '');
      for (const v of [-1, 1]) { p.poner(s * M, 3, v, B.AZULEJO); p.poner(s * 5, 3, v, B.AZULEJO); }
      p.poner(s * 7, 3, 0, B.FAROL);
      for (const v of [-4, 4]) p.poner(s * 4, 4, v, B.AZULEJO);
    }
    // Una guarda en las paredes, estandartes y dos faroles junto a la puerta de cristal.
    for (let i = -4; i <= 4; i++) for (const s of [-5, 5]) for (const [u, v] of [[i, s], [s, i]] as const) if (p.hay(u, 4, v) === num(B.PARED)) p.poner(u, 4, v, i % 2 ? B.AZULEJO : B.CUPULAS.oro);
    for (const [u, v] of [[-2, -4], [2, -4], [4, 3], [-4, -3], [4, -3], [-3, 4], [3, 4]] as const) p.poner(u, 2, v, B.ESTANDARTE);
    for (const u of [-1, 1]) p.poner(u, 4, -4, B.FAROL);
    const astros: XZ[] = [[-3, -1], [3, 1], [-1, 3], [1, -3], [3, -3], [-3, 3], [0, 0]];
    for (const [u, v] of astros) p.poner(u, 4, v, B.APAGADO);
    /* La sala del cálculo, al fondo. */
    p.caja(-3, 3, 0, 0, 6, 9, B.BALDOSA); p.caja(-3, 3, 1, 3, 6, 9, '');
    for (const v of [5, M]) { p.poner(0, 1, v, v === M ? PUERTA : ''); p.poner(0, 2, v, ''); }
    p.poner(2, 1, 8, B.PLANETARIO); p.marcar('calculo', 2, 1, 8); p.poner(-3, 1, 9, B.CARTA); p.poner(-3, 1, 7, 'muebles:estante'); p.poner(-3, 2, 7, 'muebles:estante'); p.poner(3, 1, 6, 'muebles:estante'); p.poner(-1, 1, 9, B.ARENA);
    for (const u of [-2, 2]) { p.poner(u, 3, 8, B.FAROL); p.poner(u, 2, M, 'muebles:ventana'); }
    /* Y atrás de la cascada, lo que está cerrado. */
    p.caja(-3, 3, 0, 0, -8, -6, B.BALDOSA); p.caja(-3, 3, 1, 3, -8, -6, '');
    for (const k of [1, 2]) p.poner(0, k, -5, B.CRISTAL);
    p.marcar('cristal', 0, 1, -5);
    p.poner(0, 1, -8, B.CARTAS); p.marcar('cartas', 0, 1, -8);
    for (const u of [-3, 3]) { p.poner(u, 1, -8, 'muebles:estante'); p.poner(u, 2, -8, 'muebles:estante'); p.poner(u, 1, -6, 'vecindad:barril'); }
    p.poner(-2, 3, -7, LUZ); p.poner(2, 3, -7, LUZ);
    /* El acertijo. */
    const { lampara, sigue, espejos, puerta } = RAYO, tramos = [lampara, ...espejos, puerta];
    p.poner(lampara[0], 1, lampara[1], B.LAMPARA); p.marcar('lampara', lampara[0], 1, lampara[1]); p.marcar('lampara', sigue[0], 1, sigue[1]);
    espejos.forEach(([u, v], i) => {
      const de = p.en(tramos[i]![0], 1, tramos[i]![1]), aca = p.en(u, 1, v), a = p.en(tramos[i + 2]![0], 1, tramos[i + 2]![1]), dx = Math.sign(aca[0] - de[0]), dz = Math.sign(aca[2] - de[2]), sx = Math.sign(a[0] - aca[0]), sz = Math.sign(a[2] - aca[2]);
      // Todos empiezan en la otra diagonal.
      p.poner(u, 1, v, sx === -dz && sz === -dx ? B.ESPEJO_B : B.ESPEJO); p.marcar('espejo', u, 1, v);
    });

    /* Las salas de las cuatro esquinas. */
    const salas = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv], i) => {
      const [x0, , z0] = p.en(su!, 0, 0), g = RUMBOS.findIndex(([a, b]) => a === x0 - X && b === z0 - Z), [x, , z] = p.en(su! * M, 0, sv! * 5), plano = SALAS[i]!;
      plano.hacer(new Pincel(o, x, h, z, g), azar);
      return { plano: plano.id, giro: g, pos: [x, h, z] as Vec3, ancho: ANCHO, fondo: HONDO };
    });

    /* La escalera del frente, con la cascada en el medio. */
    for (let k = 1; k <= TERRAZA; k++) for (const u of [-3, -2, 2, 3]) { p.caja(u, u, 0, k - 1, k - 16, k - 16, B.PARED); p.forma(u, k, k - 16, B.ESCALERA, FONDO); }
    for (const u of [-4, 4]) for (let v = -15; v <= -11; v++) { const k = Math.max(1, v + 16); p.caja(u, u, 0, k, v, v, B.PARED); }
    const moja = (u: number, k: number, v: number, id: string) => { const [x, y, z] = p.en(u, k, v); o.terreno(x, y, z, num(id)); };
    for (let v = -15; v <= -11; v++) for (let u = -1; u <= 1; u++) {
      p.poner(u, -2, v, B.AZULEJO);
      if (v === -15) { p.poner(u, -1, v, B.PARED); p.poner(u, 0, v, B.AZULEJO); continue; }
      p.poner(u, -1, v, AGUA);
      moja(u, 0, v, v === -11 ? `${AGUA}-cae` : `${AGUA}-${v + 18}`);
    }
    for (let v = -15; v <= -11; v++) for (const u of [-2, 2]) p.poner(u, -1, v, B.PARED);
    for (let u = -1; u <= 1; u++) {
      for (let k = 1; k < TERRAZA; k++) moja(u, k, -11, `${AGUA}-cae`);
      moja(u, TERRAZA, -11, `${AGUA}-6`);
      for (let v = -M; v <= -7; v++) p.poner(u, TERRAZA, v, AGUA);
    }
    for (const u of [-2, 2]) for (let v = -9; v <= -6; v++) p.poner(u, TERRAZA, v, B.AZULEJO);
    for (const u of [-1, 0, 1]) p.poner(u, TERRAZA, -6, B.AZULEJO);

    /* La terraza: un canal a cada lado, macetas y cuatro glorietas. */
    for (const u of [-7, 7]) for (let v = -4; v <= 4; v++) p.poner(u, TERRAZA, v, Math.abs(v) === 4 ? B.AZULEJO : AGUA);
    for (const u of [-8, 8]) for (const v of [-3, 3]) p.poner(u, TERRAZA + 1, v, 'muebles:maceta');
    for (const [i, [a, b]] of [[-1, -1], [1, 1], [1, -1], [-1, 1]].entries()) {
      const u = a! * 7, v = b! * 7;
      for (const s of [-1, 1]) for (const q of [-1, 1]) for (let k = 1; k <= 3; k++) p.poner(u + s, TERRAZA + k, v + q, k === 3 ? B.AZULEJO : B.PARED);
      for (let s = -1; s <= 1; s++) for (let q = -1; q <= 1; q++) { p.poner(u + s, TERRAZA + 4, v + q, s || q ? B.CUPULAS[i < 2 ? 'turquesa' : 'coral'] : B.PARED); if (!s || !q) p.poner(u + s, TERRAZA + 5, v + q, `${B.CUPULAS[i < 2 ? 'turquesa' : 'coral']}${s || q ? '-losa' : ''}`); }
      p.poner(u, TERRAZA + 6, v, `${B.CUPULAS.oro}-losa`); p.poner(u, TERRAZA + 3, v, B.FAROL);
      if (i < 2) { p.poner(u, TERRAZA + 1, v, B.MIRA); p.marcar('mira', u, TERRAZA + 1, v); } else { p.poner(u, TERRAZA + 1, v, 'vecindad:banco'); p.marcar('terraza', u, TERRAZA + 1, v); }
    }

    /* El observatorio. */
    const R = 4.6, base = TERRAZA + 5;
    for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) {
      const d = Math.hypot(u, v);
      if (d > R) continue;
      const pared = LADOS.some(([a, b]) => Math.hypot(u + a, v + b) > R);
      p.poner(u, TERRAZA, v, pared ? B.PARED : d < 2.3 ? B.AZULEJO : B.BALDOSA);
      for (let k = TERRAZA + 1; k < base; k++) p.poner(u, k, v, !pared ? '' : k === base - 1 && (u + v + 20) % 2 ? B.AZULEJO : B.PARED);
    }
    cupula(p, 0, base, 0, 4.7, 4.8, B.CUPULAS.turquesa, (a, b) => !a && b < 1);
    for (const u of [-1, 1]) for (let v = -5; v <= 1; v++) for (let k = base + 6; k >= base; k--) if (p.hay(u, k, v)) { p.poner(u, k, v, B.CUPULAS.oro); break; }
    for (const k of [1, 2]) p.poner(0, TERRAZA + k, -4, k === 1 ? PUERTA : '');
    for (const [u, v] of [[-4, 0], [4, 0], [0, 4]] as const) p.poner(u, TERRAZA + 2, v, B.CELOSIA);
    p.poner(0, TERRAZA + 1, 0, B.TELESCOPIO);
    for (const u of [-1, 1]) p.poner(u, TERRAZA + 3, -5, B.ESTANDARTE);
    p.poner(-2, TERRAZA + 1, 2, B.CARTA); p.poner(2, TERRAZA + 1, 2, 'muebles:estante');

    /* Las casas. */
    for (const q of lotes) q.plano.hacer(new Pincel(o, X + q.pos[0], q.y, Z + q.pos[1], q.giro), azar);

    for (const [x, z] of region) if (camino.has(en(x, z)) && uso[en(x, z)] !== ABIERTO) o.poner(X + x, T[en(x, z)]!, Z + z, baldosa);
    for (const [u, v] of PLANTA) {
      if (cuerpo(u, v) || (v >= -15 && v < -M && Math.abs(u) <= 4)) continue;
      const [x, y, z] = p.en(u, 0, v);
      if (!cabe(x - X, z - Z) || uso[en(x - X, z - Z)] !== ABIERTO) continue;
      o.poner(x, y, z, v < -M - 1 && (Math.abs(u) === 6 || v === -PLAZA) ? azulejo : (u + v) % 6 === 0 && v < -15 ? azulejo : baldosa);
    }

    /* La plaza. */
    p.poner(0, 1, -17, B.RELOJ); p.marcar('corazon', 0, 1, -17);
    p.poner(4, 1, -18, 'vecindad:puesto');
    p.poner(-4, 1, -17, B.MIRA); o.lugares.mira!.unshift(p.en(-4, 1, -17));
    const muelle = p.en(-2, 1, -PLAZA);
    o.poner(...muelle, num('vecindad:muelle'));
    for (const u of [-5, 5]) { const [x, , z] = p.en(u, 0, -13); if (uso[en(x - X, z - Z)] === ABIERTO) p.poner(u, 1, -13, 'vecindad:banco'); }
    p.marcar('mira', 0, TERRAZA + 1, 0);

    /* Palmeras, cuarzos y faroles, donde haya lugar. */
    const suelto = region.filter((c) => !uso[en(...c)] && !camino.has(en(...c))), altas: XZ[] = [];
    let cuarzos = 0;
    /** Para que ningún árbol tape la entrada. */
    const delante = (x: number, z: number): boolean => { const [fx, fz] = RUMBOS[giro]!; return x * fx + z * fz > M + 4 && Math.abs(x * fz - z * fx) < 10; };
    for (const [x, z] of suelto.map((c) => ({ c, n: azar() })).sort((a, b) => a.n - b.n).map(({ c }) => c)) {
      const y = T[en(x, z)]!, lejos = altas.every((q) => Math.hypot(q[0] - x, q[1] - z) >= 6), alto = 4 + Math.floor(azar() * 3);
      if (!libre(X + x, y + 1, Z + z)) continue;
      if (altas.length < 10 && lejos && !delante(x, z) && [-2, -1, 0, 1, 2].every((a) => [-2, -1, 0, 1, 2].every((b) => [3, 4, 5, 6, 7].every((k) => libre(X + x + a, y + k, Z + z + b))))) { altas.push([x, z]); palmera(X + x, y, Z + z, alto); }
      else if (cuarzos < 8 && lejos && OCHO.every(([a, b]) => cabe(x + a, z + b) && !uso[en(x + a, z + b)] && !camino.has(en(x + a, z + b)))) { cuarzos++; altas.push([x, z]); for (let k = 1; k <= 2 + (cuarzos % 3); k++) o.poner(X + x, y + k, Z + z, num(k === 1 ? LUZ : CUARZO)); for (const [a, b] of LADOS) if (azar() < 0.5 && libre(X + x + a, T[en(x + a, z + b)]! + 1, Z + z + b)) o.poner(X + x + a, T[en(x + a, z + b)]! + 1, Z + z + b, num(CUARZO)); }
    }

    return {
      clave: t.centro.join(), centro: p.en(0, 1, -18), cultura: 'prisma',
      edificios: [{ plano: 'observatorio', giro, pos: [X, h, Z] as Vec3, ancho: M * 2 + 1, fondo: M * 2 + 1 }, ...salas, ...lotes.map((q) => ({ plano: q.plano.id, giro: q.giro, pos: [X + q.pos[0], q.y, Z + q.pos[1]] as Vec3, ancho: q.plano.ancho, fondo: q.plano.fondo }))],
      camas: o.camas, puesto: p.en(4, 1, -18), muelle, lugares: o.lugares, puertas: [p.en(M + 1, 1, 0)], antes: [...o.antes], obra: [...o.hecho].map(([i]) => [i, m.celdas[i]!]),
    };

    function palmera(x: number, y: number, z: number, alto: number): void {
      const tronco = num(TRONCO), hoja = num(HOJA), si = (a: number, b: number, c: number) => { if (libre(a, b, c)) o.poner(a, b, c, hoja); };
      for (let k = 1; k <= alto; k++) o.poner(x, y + k, z, tronco);
      si(x, y + alto + 1, z);
      for (const [a, b] of LADOS) { si(x + a, y + alto + 1, z + b); si(x + a * 2, y + alto, z + b * 2); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) si(x + a, y + alto, z + b);
    }
    /** Saca enteros los ramilletes de cuarzo que toquen algo de la ciudad, para que ninguno quede cortado. */
    function limpiar(): void {
      const cuarzo = new Set([CUARZO, LUZ].map(num)), visto = new Set<number>();
      for (const [x, z] of region) {
        const y = suelo(X + x, Z + z) + 1;
        if (!cuarzo.has(m.get(X + x, y, Z + z)) || visto.has(m.indice(X + x, y, Z + z))) continue;
        const grupo: Vec3[] = [[X + x, y, Z + z]];
        visto.add(m.indice(...grupo[0]!));
        for (const [a, b, c] of grupo) for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) { const q: Vec3 = [a + i, b + j, c + k]; if (m.dentro(...q) && cuarzo.has(m.get(...q)) && !visto.has(m.indice(...q))) { visto.add(m.indice(...q)); grupo.push(q); } }
        if (grupo.some(([a, , c]) => { const i = cabe(a - X, c - Z) ? en(a - X, c - Z) : -1; return i >= 0 && es[i] && (uso[i] || camino.has(i) || T[i] !== suelo(a, c)); })) for (const q of grupo) o.terreno(...q, 0);
      }
    }
  }
}
