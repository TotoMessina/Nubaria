import { hash2 } from '../../motor/azar';
import { ALTO, ANCHO, DESDE, HASTA, type Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import type { Corriente } from '../corrientes/trazado';
import { CAMPANA, PETALOS, POLEN, TALLO, TOLDO, type Cual } from './historias';

type Celdas = [celda: number, num: number][];
export interface Sitio {
  id: Cual;
  /** El medio, a la altura de los pies, y hasta dónde llega. */
  centro: Vec3;
  radio: number;
  /** Dónde se para quien cuenta la historia, y dónde aparece la gente que vuelve con cada capítulo. */
  quien: Vec3;
  gente: { cap: number; pos: Vec3; cama: Vec3 | null }[];
  /** Qué había antes en cada celda, y lo que hay al encontrarlo. */
  antes: Celdas;
  obra: Celdas;
  /** Lo que agrega cada capítulo, de abajo hacia arriba. */
  capitulos: Celdas[];
}

/** Radio que se empareja, y el de la bajada hasta el suelo de siempre. Metros al medio desde los que puede faltar suelo. */
const RADIO = 10, BAJADA = 4, FIRME = 6;
/** Cuánto se busca alrededor del centro de la isla, aire que se despeja y lo que sobresale una copa. */
const BUSCA = 10, DESPEJA = 20, COPA = 4.5;
/** Metros hasta un pueblo vecino, y aire entre el mercado y cualquier isla. */
const DE_PUEBLO = 34, AIRE = 17;

/** Anota lo que se cambia: primero lo que ya está, y después lo de cada capítulo sin ponerlo. */
class Lapiz {
  readonly antes = new Map<number, number>();
  readonly obra = new Map<number, number>();
  readonly capitulos: Celdas[] = [];
  private plan: Map<number, number> | null = null;
  constructor(private m: Mundo, private x: number, private y: number, private z: number) {}
  /** En coordenadas del mundo. */
  cambiar(x: number, y: number, z: number, b: number): void {
    const { m } = this;
    if (!m.dentro(x, y, z)) return;
    const i = m.indice(x, y, z);
    if (this.plan) { this.plan.set(i, b); return; }
    if (!this.antes.has(i)) this.antes.set(i, m.celdas[i]!);
    m.celdas[i] = b;
    this.obra.set(i, b);
  }
  /** Desde el medio del lugar; `y` 0 es el piso. */
  poner(dx: number, dy: number, dz: number, b: number): void { this.cambiar(this.x + dx, this.y + dy, this.z + dz, b); }
  capitulo(hacer: () => void): void {
    this.plan = new Map();
    hacer();
    const alto = (i: number) => this.m.posicion(i)[1];
    this.capitulos.push([...this.plan].filter(([i, b]) => b !== this.m.celdas[i]).sort((p, q) => alto(p[0]) - alto(q[0])));
    this.plan = null;
  }
  sitio(id: Cual, radio: number, quien: Vec3, gente: Sitio['gente']): Sitio {
    const { x, y, z } = this, en = ([a, b, c]: Vec3): Vec3 => [x + a, y + b, z + c];
    return { id, centro: [x, y + 1, z], radio, quien: en(quien), gente: gente.map((g) => ({ ...g, pos: en(g.pos), cama: g.cama && en(g.cama) })), antes: [...this.antes], obra: [...this.obra], capitulos: this.capitulos };
  }
}
/** El disco que se empareja, ya calculado: la búsqueda lo recorre miles de veces. */
const CLARO: readonly (readonly [dx: number, dz: number, firme: boolean])[] = (() => { const l: [number, number, boolean][] = []; disco(RADIO, (dx, dz, d) => l.push([dx, dz, d < FIRME])); return l; })();
function disco(r: number, f: (dx: number, dz: number, d: number) => void): void {
  const R = Math.ceil(r);
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dz); if (d <= r) f(dx, dz, d); }
}

/** Va última de todas: el agua, las cuevas, las ruinas y los pueblos ya están, y no se los toca. */
export function trazar(ctx: ContextoGeneracion): void {
  const { islas, datos } = ctx, pueblos = (datos.vecindad as { centro: Vec3 }[] | undefined) ?? [], sitios: Sitio[] = [];
  const libres = islas.filter((I) => (I.tipo === 'grande' || (ctx.cosido && I.tipo === 'comarca')) && !pueblos.some((p) => Math.hypot(p.centro[0] - I.x, p.centro[2] - I.z) < DE_PUEBLO)).sort((a, b) => b.r - a.r);
  const tope = cuidados(ctx);
  for (const [id, hacer] of [['villa', villa], ['jardin', jardin]] as const) {
    let l: Lapiz | null = null;
    for (let k = 0; k < libres.length && !l; k++) if ((l = asentar(ctx, libres[k]!, tope))) libres.splice(k, 1);
    // Con las islas grandes llenas de cuevas y lagunas, tiene su propia isla.
    l ??= islote(ctx, sitios);
    if (l) sitios.push(hacer(ctx, l, id));
  }
  const aire = mercado(ctx, sitios);
  if (aire) sitios.push(aire);
  datos.leyendas = sitios;
}

function cuidar(m: Mundo, tope: Int16Array, x: number, y: number, z: number, r: number): void {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const k = m.columna(x + dx, z + dz); if (tope[k]! < y) tope[k] = y; }
}
/** Hasta qué altura no se puede tocar cada columna, por lo que ya hay debajo o encima. */
function cuidados({ mundo: m, datos }: ContextoGeneracion): Int16Array {
  const propio = new Int16Array(ANCHO * ANCHO).fill(-1), tope = propio.slice();
  for (const clave of ['ruinas', 'cuevas', 'liquidos']) for (const { antes } of (datos[clave] as { antes: Celdas }[] | undefined) ?? []) for (const [c] of antes) { const [x, y, z] = m.posicion(c), k = m.columna(x, z); if (propio[k]! < y) propio[k] = y; }
  for (let z = DESDE + 1; z < HASTA - 1; z++) for (let x = DESDE + 1; x < HASTA - 1; x++) { const y = propio[m.columna(x, z)]!; if (y >= 0) cuidar(m, tope, x, y, z, 1); }
  for (const { boca } of (datos.cuevas as { boca: Vec3 }[] | undefined) ?? []) cuidar(m, tope, ...boca, 3);
  return tope;
}

/** Empareja un claro en una isla grande. null si no hay ninguno que no moleste a lo que ya estaba. */
function asentar(ctx: ContextoGeneracion, I: Isla, protegido: Int16Array): Lapiz | null {
  const { mundo: m, num, datos } = ctx, tope = protegido.slice(), bioma = I.bioma!, cima = num(bioma.suelo.cima), relleno = num(bioma.suelo.relleno), L = Math.ceil(I.r * 1.2);
  const suelo = new Int16Array(ANCHO * ANCHO).fill(-1);
  for (let z = I.z - L; z <= I.z + L; z++) for (let x = I.x - L; x <= I.x + L; x++) {
    let y = m.cima(x, z);
    while (y >= 0 && m.get(x, y, z) !== cima) y--;
    suelo[m.columna(x, z)] = y;
    // Con agua al lado no se cava ni se rellena.
    for (let b = I.y - 6; b < I.y + 12; b++) if (m.liquido(x, b, z)) { cuidar(m, tope, x, ALTO, z, 2); break; }
  }
  const aires = (datos.corrientes as Corriente[] | undefined) ?? [];
  let mejor: { x: number; z: number; h: number } | null = null, costo = Infinity;
  for (const repisa of [40, 95]) {
    for (let cz = I.z - BUSCA; cz <= I.z + BUSCA; cz++) for (let cx = I.x - BUSCA; cx <= I.x + BUSCA; cx++) {
      if (aires.some((a) => Math.hypot(a.x - cx, a.z - cz) < RADIO + a.radio + 1)) continue;
      const alturas: number[] = [];
      let faltan = 0, alto = -1;
      for (const [dx, dz, firme] of CLARO) {
        const k = m.columna(cx + dx, cz + dz), y = suelo[k]!;
        if (y >= 3) alturas.push(y); else if ((faltan += firme ? repisa + 1 : 1) > repisa) break;
        if (tope[k]! > alto && (alto = tope[k]!) > 38) break;
      }
      if (faltan > repisa || alto > 38) continue;
      const h = alturas.sort((a, b) => a - b)[Math.floor(alturas.length / 2)]!;
      if (alto > h - 2 || h > 40) continue;
      const c = alturas.reduce((s, y) => s + Math.abs(y - h), faltan * 6);
      if (c < costo) { costo = c; mejor = { x: cx, z: cz, h }; }
    }
    if (mejor) break;
  }
  if (!mejor) return null;

  const { x: X, z: Z, h } = mejor, l = new Lapiz(m, X, h, Z);
  // Donde a la isla le falta orilla, se completa con una repisa.
  disco(RADIO, (dx, dz, d) => {
    const x = X + dx, z = Z + dz, k = m.columna(x, z);
    if (suelo[k]! >= 0) return;
    for (let y = h - 1 - Math.round((RADIO - d) * 0.8); y < h; y++) if (!m.get(x, y, z)) l.cambiar(x, y, z, relleno);
    l.cambiar(x, h, z, cima);
    suelo[k] = h;
  });
  const troncos: [number, number][] = [], copas: Vec3[] = [], hojas = ['base:fronda', ...(bioma.id === 'hongos' ? ['hongos:sombrero', 'hongos:laminilla'] : [])].map(num), madera = [num('base:tronco'), ...(bioma.id === 'hongos' ? [num('hongos:tallo')] : [])];
  disco(RADIO + BAJADA + 6, (dx, dz, d) => {
    const x = X + dx, z = Z + dz, k = m.columna(x, z), g = suelo[k]!;
    if (g < 0 || d > RADIO + BAJADA) {
      for (let y = h - 6; y < h + DESPEJA; y++) { const b = m.get(x, y, z); if (madera.includes(b)) troncos.push([x, z]); if (hojas.includes(b)) copas.push([x, y, z]); }
      return;
    }
    const suelta = Math.max(0, Math.ceil(d - RADIO)), y1 = Math.max(h - suelta, Math.min(h + suelta, g));
    if (tope[k]! > Math.min(g, y1) - 2) return;
    for (let y = g + 1; y < y1; y++) l.cambiar(x, y, z, relleno);
    if (y1 !== g) l.cambiar(x, g, z, y1 > g ? relleno : 0);
    if (m.get(x, y1, z) !== cima) l.cambiar(x, y1, z, cima);
    for (let y = y1 + 1; y < h + DESPEJA; y++) if (m.get(x, y, z)) l.cambiar(x, y, z, 0);
  });
  // Las copas que se quedaron sin tronco no quedan flotando.
  for (const [x, y, z] of copas) if (!troncos.some(([a, c]) => Math.hypot(a - x, c - z) <= COPA)) l.cambiar(x, y, z, 0);
  return l;
}

/** Un pueblo del que quedan los pisos y algunas paredes. */
function villa({ num, semilla }: ContextoGeneracion, l: Lapiz, id: Cual): Sitio {
  const piedra = num('base:pizarra'), ladrillo = num('base:ladrillo'), tabla = num('base:tabla'), poste = num('base:tronco'), luz = num('base:lampara'), vidrio = num('muebles:ventana'), cama = num('vecindad:cama'), puerta = num('vecindad:puerta');
  const suerte = (x: number, y: number, z: number) => hash2(x + y * 31, z - y * 17, semilla + 5);
  /** `lado`: hacia dónde mira la puerta. Entera, o lo que quedó de ella. */
  const casa = (cx: number, cz: number, lado: number, techo: number, entera: boolean) => {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const borde = Math.max(Math.abs(dx), Math.abs(dz)) === 2, punta = Math.abs(dx) + Math.abs(dz) === 4, x = cx + dx, z = cz + dz;
      if (entera || suerte(x, 0, z) > 0.3) l.poner(x, 0, z, tabla);
      if (borde) for (let y = 1; y <= 3; y++) if (entera || suerte(x, y, z) > 0.1 + y * (punta ? 0.2 : 0.32)) l.poner(x, y, z, punta ? poste : piedra);
      if (!entera) continue;
      l.poner(x, 4, z, dx || dz ? techo : luz);
      if (!borde) { l.poner(x, 5, z, techo); for (let y = 1; y <= 3; y++) l.poner(x, y, z, 0); }
    }
    for (let y = 1; y <= 2; y++) l.poner(cx + 2 * lado, y, cz, 0);
    if (!entera) return;
    l.poner(cx + 2 * lado, 1, cz, puerta);
    for (const k of [-2, 2]) l.poner(cx, 2, cz + k, vidrio);
    for (const k of [-1, 1]) l.poner(cx - lado, 1, cz + k, cama);
  };
  const plaza = (entera: boolean) => {
    disco(3.4, (dx, dz) => { if (entera || suerte(dx, 9, dz) > 0.55) l.poner(dx, 0, dz, suerte(dx, 4, dz) > 0.35 ? piedra : ladrillo); });
    for (let k = 4; k <= 9; k++) if (entera || suerte(0, 7, k) > 0.6) l.poner(0, 0, k, piedra);
  };
  plaza(false);
  casa(-6, -3, 1, tabla, false);
  casa(6, -3, -1, ladrillo, false);
  for (const [x, y, z] of [[-1, 1, -8], [1, 1, -8], [1, 2, -8], [1, 1, -6], [-1, 1, -6]] as const) l.poner(x, y, z, piedra);
  // La lámpara de Casilda.
  l.poner(4, 1, 3, poste); l.poner(4, 2, 3, luz);
  l.capitulo(() => {
    plaza(true);
    l.poner(0, 1, 0, num('vecindad:fuente'));
    for (const [x, z] of [[-3, 3], [2, 9]] as const) { l.poner(x, 1, z, poste); l.poner(x, 2, z, poste); l.poner(x, 3, z, luz); }
    l.poner(-3, 1, 0, num('vecindad:banco'));
  });
  l.capitulo(() => casa(-6, -3, 1, tabla, true));
  l.capitulo(() => casa(6, -3, -1, ladrillo, true));
  l.capitulo(() => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const punta = !!dx && !!dz;
      l.poner(dx, 0, dz - 7, piedra);
      if (punta) for (let y = 1; y <= 6; y++) l.poner(dx, y, dz - 7, y > 3 ? poste : piedra);
      l.poner(dx, 7, dz - 7, ladrillo);
    }
    l.poner(0, 8, -7, ladrillo);
    l.poner(0, 6, -7, num(CAMPANA));
  });
  return l.sitio(id, RADIO + BAJADA, [2.5, 1, 2.5], [{ cap: 1, pos: [-1.5, 1, 2.5], cama: [-7, 1, -4] }, { cap: 2, pos: [1.5, 1, -1.5], cama: [7, 1, -4] }, { cap: 2, pos: [-1.5, 1, -1.5], cama: [7, 1, -2] }]);
}

/** Tallos secos que, capítulo a capítulo, se vuelven flores más altas que una casa. */
function jardin({ num, semilla }: ContextoGeneracion, l: Lapiz, id: Cual): Sitio {
  const tallo = num(TALLO), polen = num(POLEN), hoja = num('base:fronda'), seco = num('base:tronco'), luz = num('base:lampara');
  const FLORES = [{ x: -5, z: -4, alto: 7, r: 3.4, pasos: false }, { x: 5, z: -4, alto: 10, r: 3.9, pasos: false }, { x: 0, z: 4, alto: 13, r: 5.2, pasos: true }] as const;
  /** Los ocho lugares alrededor del tallo, en ronda: cada hoja queda a un paso de la anterior. */
  const RONDA = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
  for (const { x, z, alto } of FLORES) for (let y = 1; y <= Math.round(alto * 0.45); y++) l.poner(x, y, z, seco);
  // Pasto alto y hojas caídas entre medio.
  disco(8.5, (dx, dz, d) => { if (d > 2 && hash2(dx, dz, semilla + 3) > 0.95 && !FLORES.some((f) => Math.hypot(f.x - dx, f.z - dz) < 2.5)) l.poner(dx, 1, dz, hoja); });
  FLORES.forEach(({ x, z, alto, r, pasos }, i) => l.capitulo(() => {
    const petalo = num(PETALOS[i]!);
    for (let y = 1; y < alto; y++) l.poner(x, y, z, tallo);
    if (pasos) for (let y = 1; y < alto; y++) { const [a, b] = RONDA[(y + 5) % 8]!; l.poner(x + a, y, z + b, hoja); }
    else for (const [a, y] of [[1, 2], [-1, 4]] as const) for (let k = 1; k <= 2; k++) l.poner(x + a * k, y + k - 1, z, hoja);
    // Los últimos escalones pasan por un hueco, con lugar para la cabeza.
    const sale = pasos ? [2, 3, 4].map((k) => RONDA[(alto + k) % 8]!) : [];
    disco(r, (dx, dz, d) => {
      if (sale.some(([a, b]) => a === dx && b === dz)) return;
      const gajo = Math.cos(Math.atan2(dz, dx) * 5 + i), borde = d > r - 1.1;
      if (d > 1.5 && gajo < (borde ? 0.1 : -0.75)) return;
      l.poner(x + dx, alto + (borde ? 1 : 0), z + dz, d <= 1.5 ? polen : petalo);
    });
    l.poner(x, alto, z, polen);
    l.poner(x, alto + 1, z, luz);
  }));
  return l.sitio(id, RADIO + BAJADA, [0.5, 1, -1.5], []);
}

/** Un lugar en el aire, lejos de todo. Si está muy lleno, se acepta un poco más cerca. */
function hueco({ azar, islas, vecinas, datos, zona: { desde, hasta, hueco: centro } }: ContextoGeneracion, sitios: Sitio[]): Vec3 | null {
  const todas = [...islas, ...vecinas], aires = (datos.corrientes as Corriente[] | undefined) ?? [], pueblos = (datos.vecindad as { centro: Vec3 }[] | undefined) ?? [], margen = 24;
  for (const aire of [AIRE, AIRE - 3]) {
    for (let t = 0; t < 4000; t++) {
      const x = Math.round(desde + margen + azar() * (hasta - desde - 2 * margen)), z = Math.round(desde + margen + azar() * (hasta - desde - 2 * margen)), y = 33 + Math.floor(azar() * 6);
      if ((centro && Math.max(centro.desde - x, x - centro.hasta, centro.desde - z, z - centro.hasta) < 18) || todas.some((I) => Math.hypot(I.x - x, I.z - z) < I.r * 1.2 + aire) || aires.some((a) => Math.hypot(a.x - x, a.z - z) < aire + a.radio) || [...pueblos, ...sitios].some((p) => Math.hypot(p.centro[0] - x, p.centro[2] - z) < DE_PUEBLO)) continue;
      return [x, y, z];
    }
  }
  return null;
}
/** Una isla chica y redonda, con la tierra de alguna de las grandes. */
function islote(ctx: ContextoGeneracion, sitios: Sitio[]): Lapiz | null {
  const lugar = hueco(ctx, sitios), bioma = ctx.islas.find((I) => I.tipo === 'grande')?.bioma;
  if (!lugar || !bioma) return null;
  const l = new Lapiz(ctx.mundo, ...lugar), cima = ctx.num(bioma.suelo.cima), relleno = ctx.num(bioma.suelo.relleno), piedra = ctx.num('base:pizarra');
  disco(RADIO + 1.5, (dx, dz, d) => {
    const hondo = 1 + Math.round((1 - (d / (RADIO + 2)) ** 2) * 9 + hash2(dx, dz, ctx.semilla + 9) * 2);
    for (let y = 0; y <= hondo; y++) l.poner(dx, -y, dz, y ? (y < 3 ? relleno : piedra) : cima);
  });
  return l;
}

/** Balsas colgadas de globos, en medio del aire. */
function mercado(ctx: ContextoGeneracion, sitios: Sitio[]): Sitio | null {
  const { mundo: m, num } = ctx, lugar = hueco(ctx, sitios);
  if (!lugar) return null;
  const l = new Lapiz(m, ...lugar), tabla = num('base:tabla'), poste = num('base:tronco'), luz = num('base:lampara'), blanco = num('base:nubita'), toldo = num(TOLDO), barril = num('vecindad:barril');
  const balsa = (cx: number, cz: number, ancho: number, largo: number, color: number) => {
    for (let dz = -largo; dz <= largo; dz++) for (let dx = -ancho; dx <= ancho; dx++) {
      const punta = Math.abs(dx) === ancho && Math.abs(dz) === largo;
      l.poner(cx + dx, 0, cz + dz, Math.abs(dx) === ancho || Math.abs(dz) === largo ? poste : tabla);
      if (punta) for (let y = 1; y <= 6; y++) l.poner(cx + dx, y, cz + dz, y === 3 && dx > 0 ? luz : poste);
    }
    // El globo: sólo la tela, hueco por dentro.
    const a = ancho + 1.4, b = 4.2, c = largo + 1.4, en = (dx: number, dy: number, dz: number) => Math.hypot(dx / a, dy / b, dz / c);
    for (let dy = -4; dy <= 4; dy++) for (let dz = -Math.ceil(c); dz <= Math.ceil(c); dz++) for (let dx = -Math.ceil(a); dx <= Math.ceil(a); dx++) {
      const d = en(dx, dy, dz);
      if (d <= 1 && (d > 0.72 || dy === -4)) l.poner(cx + dx, 10 + dy, cz + dz, Math.floor((Math.atan2(dz, dx) / Math.PI + 1) * 4) % 2 ? blanco : color);
    }
  };
  balsa(0, 0, 4, 3, num(PETALOS[0]));
  l.poner(0, 1, -1, toldo);
  for (const [x, z] of [[-3, -2], [3, -2]] as const) l.poner(x, 1, z, barril);
  l.capitulo(() => { balsa(11, 1, 3, 3, num(PETALOS[1])); for (let x = 5; x <= 7; x++) for (const z of [0, 1]) l.poner(x, 0, z, tabla); l.poner(11, 1, 0, toldo); l.poner(13, 1, -1, barril); });
  l.capitulo(() => { balsa(-11, -1, 3, 3, num(PETALOS[2])); for (let x = -7; x <= -5; x++) for (const z of [0, -1]) l.poner(x, 0, z, tabla); l.poner(-11, 1, -2, toldo); l.poner(-13, 1, 1, barril); });
  return l.sitio('mercado', 17, [1.5, 1, 0.5], [{ cap: 0, pos: [11.5, 1, 2.5], cama: null }, { cap: 1, pos: [-10.5, 1, 0.5], cama: null }]);
}

/* ---- Partidas de antes ---- */
/** Lo que se puede haber picado o cosechado ahí sin que cuente como propio. */
const DE_PASO = 25;
const suyas = (s: Sitio): Set<number> => new Set([...s.antes, ...s.obra, ...s.capitulos.flat()].map(([i]) => i));
/** ¿Hay algo construido donde va este lugar? `ajeno` dice si un bloque puesto cuenta: una planta o un cofre abierto, no. */
export function pisado(m: Mundo, s: Sitio, ajeno: (num: number) => boolean): boolean {
  const [x, y, z] = s.centro;
  let n = 0;
  for (const [i, b] of m.cambios) {
    const [a, c, d] = m.posicion(i);
    if (Math.hypot(a - x, d - z) > s.radio + 2 || c < y - 4 || c > y + 24) continue;
    if ((b && ajeno(b)) || ++n > DE_PASO) return true;
  }
  return false;
}
/** Tapa los pozos de haber pasado por ahí, así el lugar aparece entero. */
export function instalar(m: Mundo, s: Sitio): void {
  const obra = new Map(s.obra), toca = suyas(s);
  for (const [i] of [...m.cambios]) if (toca.has(i) && obra.has(i)) { m.cambiar(...m.posicion(i), obra.get(i)!); m.cambios.delete(i); }
}
/** Deja todo como era, sin tocar lo que ya se cambió. */
export function quitar(m: Mundo, s: Sitio): void { for (const [i, b] of s.antes) if (!m.cambios.has(i)) m.cambiar(...m.posicion(i), b); }
/** Lo que falta poner de un capítulo. Donde alguien puso algo suyo, queda lo suyo. */
export const pendiente = (m: Mundo, s: Sitio, cap: number): Celdas => {
  const estaba = new Map(s.obra), previos = new Map(s.capitulos.slice(0, cap).flat());
  return (s.capitulos[cap] ?? []).filter(([i, b]) => { const hay = m.celdas[i]!; return hay !== b && !(hay && m.cambios.has(i) && hay !== estaba.get(i) && hay !== previos.get(i)); });
};
