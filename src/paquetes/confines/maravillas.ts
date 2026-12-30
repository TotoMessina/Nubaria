import { aMenosDe, hash2 } from '../../motor/azar';
import { ALTO, type Mundo } from '../../motor/mundo';
import { Planilla } from '../../motor/planilla';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import type { Ruina } from '../cofres/ruinas';
import { CRISTAL, type Cueva } from '../cuevas/trazado';
import { franja } from './islas';

export interface Maravilla { id: string; /** En el suelo, en el medio. */ centro: Vec3; radio: number }
export interface DefMaravilla { id: string; nombre: string; bioma: string; radio: number; /** Hasta dónde llegan las ramas, si pasan del radio. */ copa?: number; /** Lo que mide de alto. */ alto: number; /** Empareja el suelo antes de construir. */ llano?: boolean; al: string; hacer(p: Pincel): void }

/** Dibuja en coordenadas propias: `u` y `v` en el piso, giradas, y `h` hacia arriba desde el suelo del medio. */
class Pincel {
  cofre: Vec3 | null = null;
  constructor(private ctx: ContextoGeneracion, readonly centro: Vec3, private giro: number, private piso: (x: number, z: number) => number) {}
  en(u: number, h: number, v: number): Vec3 {
    const [x, y, z] = this.centro, [a, c] = ([[u, v], [-v, u], [-u, -v], [v, -u]] as const)[this.giro]!;
    return [x + a, y + h, z + c];
  }
  poner(u: number, h: number, v: number, id: string): void { const p = this.en(u, h, v); this.ctx.mundo.poner(...p, id ? this.ctx.num(id) : 0); }
  hay(u: number, h: number, v: number): boolean { return this.ctx.mundo.get(...this.en(u, h, v)) !== 0; }
  /** Altura del suelo ahí, contada desde el del medio. */
  suelo(u: number, v: number): number { const [x, , z] = this.en(u, 0, v), y = this.piso(x, z); return y < 0 ? -99 : y - this.centro[1]; }
  /** Llena desde el suelo hasta `h`, para que nada quede en el aire. */
  apoyar(u: number, h: number, v: number, id: string): void { const s = this.suelo(u, v); if (s > -12) for (let k = s + 1; k <= h; k++) this.poner(u, k, v, id); }
  azar(u: number, h: number, v: number): number { return hash2(this.centro[0] + u + h * 57, this.centro[2] + v - h * 31, this.ctx.semilla + 91); }
  roca(u: number, h: number, v: number): string { return franja(...this.en(u, h, v), this.ctx.semilla); }
  guardar(u: number, h: number, v: number): void { this.cofre = this.en(u, h, v); }
}
const cubo = (R: number, H0: number, H1: number, f: (u: number, h: number, v: number) => void) => { for (let h = H0; h <= H1; h++) for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) f(u, h, v); };

/** Hueco por dentro, con una escalera caracol hasta un mirador entre las ramas. */
function baobab(p: Pincel): void {
  const H = 20, HUECO = 4, PASOS = 15, tronco = 'sabana:tronco';
  const paso = (u: number, v: number) => Math.floor(((Math.atan2(v, u) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * PASOS) % PASOS;
  cubo(9, 0, H, (u, h, v) => {
    const d = Math.hypot(u, v), afuera = 5.6 + 2.6 * Math.exp(-h / 2.5) + (h > H - 4 ? (h - H + 4) * 0.4 : 0) + p.azar(u, 0, v) * 0.5;
    if (d > afuera) return;
    if (h === 0) { p.apoyar(u, 0, v, tronco); p.poner(u, 0, v, d < HUECO ? 'base:tabla' : tronco); return; }
    p.poner(u, h, v, d < 0.8 ? (h % 5 === 3 ? 'base:lampara' : tronco) : d >= HUECO ? tronco : (h - paso(u, v)) % PASOS === 0 ? 'base:tabla' : '');
  });
  // El mirador: el último escalón queda al ras, y se deja libre donde hace falta altura para subir.
  const ultimo = H % PASOS;
  cubo(10, H, H, (u, h, v) => {
    const d = Math.hypot(u, v), k = (ultimo - paso(u, v) + PASOS) % PASOS;
    if (d > 9.4) return;
    p.poner(u, h, v, d >= 0.8 && d < HUECO && k > 0 && k <= 4 ? '' : d < 0.8 ? tronco : 'base:tabla');
    for (let q = 1; q <= 4; q++) p.poner(u, h + q, v, q === 1 && d > 8.4 ? 'sabana:hojas' : '');
  });
  for (let u = 3; u <= 10; u++) for (let v = -1; v <= 1; v++) for (let h = 1; h <= 3; h++) p.poner(u, h, v, '');
  for (let q = 0; q < 9; q++) {
    const a = (q / 9) * Math.PI * 2 + 0.3, largo = 12 + (q % 3) * 1.5, sube = q % 2;
    for (let t = 6; t <= largo; t += 0.5) p.poner(Math.round(Math.cos(a) * t), H - 2 + Math.round(((t - 6) / (largo - 6)) * (1 + sube)), Math.round(Math.sin(a) * t), tronco);
    const cu = Math.round(Math.cos(a) * largo), cv = Math.round(Math.sin(a) * largo);
    for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) for (const h of [0, 1]) {
      const d = Math.hypot(u, v) + p.azar(cu + u, h, cv + v), fuera = Math.hypot(cu + u, cv + v);
      if (d <= 4.2 - h * 1.4 && fuera > 9.4 && !p.hay(cu + u, H + sube + h, cv + v)) p.poner(cu + u, H + sube + h, cv + v, 'sabana:hojas');
    }
  }
  p.guardar(-3, 1, 0);
}

/** Dos anillos de piedras paradas. Las de afuera sostienen dinteles; en el medio, una mesa que alumbra. */
function piedras(p: Pincel): void {
  const piedra = (u: number, h: number, v: number) => (p.azar(u, h, v) > 0.72 ? 'selva:musgosa' : 'base:pizarra');
  const alza = (u: number, v: number, alto: number) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let h = Math.min(0, p.suelo(u + a, v + b)); h <= alto; h++) p.poner(u + a, h, v + b, piedra(u + a, h, v + b)); };
  const sitios = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.round(Math.cos(a) * 10), Math.round(Math.sin(a) * 10)] as const; });
  sitios.forEach(([u, v], i) => { if (i % 6 === 4) alza(u, v, 2); else alza(u, v, 6); });
  // De a pares, con uno que ya se cayó.
  for (let i = 0; i < 12; i += 2) {
    const [a, b] = [sitios[i]!, sitios[i + 1]!];
    if (i % 6 === 4) continue;
    for (let t = 0; t <= 1; t += 0.08) for (const k of [0, 1]) for (const q of [0, 1]) { const u = Math.round(a[0] + (b[0] - a[0]) * t) + k, v = Math.round(a[1] + (b[1] - a[1]) * t) + q; p.poner(u, 7, v, piedra(u, 7, v)); }
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; alza(Math.round(Math.cos(a) * 5), Math.round(Math.sin(a) * 5), 3 + (i % 2)); }
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) for (let h = Math.min(0, p.suelo(u, v)); h <= 1; h++) p.poner(u, h, v, u || v ? 'base:pizarra' : 'base:lampara');
  p.guardar(0, 2, 0);
}

/** Un gigante de piedra enterrado hasta los hombros. */
function coloso(p: Pincel): void {
  const piedra = (u: number, h: number, v: number) => (p.azar(u, h, v) < 0.3 + h * 0.012 ? 'selva:musgosa' : p.azar(v, h, u) > 0.94 ? 'selva:hojas' : 'base:pizarra');
  const bola = (u: number, h: number, v: number, [a, b, c]: Vec3, [ru, rh, rv]: Vec3) => ((u - a) / ru) ** 2 + ((h - b) / rh) ** 2 + ((v - c) / rv) ** 2 <= 1;
  cubo(13, -4, 19, (u, h, v) => {
    const cabeza = bola(u, h, v, [0, 11, 0], [5.4, 7.6, 5.6]) && v < 5, ceja = Math.abs(u) <= 4 && h === 14 && v >= 3 && v <= 5, nariz = Math.abs(u) <= 1 && h >= 9 && h <= 13 && v >= 3 && v <= 5 + (13 - h) * 0.4;
    const hombros = bola(u, h, v, [0, 0, -1], [12, 5, 5]), cuello = h < 6 && Math.hypot(u, v) < 3.6, vincha = h >= 16 && h <= 17 && bola(u, h, v, [0, 11, 0], [6.2, 8.4, 6.4]);
    if (!(cabeza || ceja || nariz || hombros || cuello || vincha) || h <= p.suelo(u, v)) return;
    const ojo = h === 12 && (Math.abs(u) === 2 || Math.abs(u) === 3), boca = h === 7 && Math.abs(u) <= 2;
    if ((ojo || boca) && v >= 4) return;
    p.poner(u, h, v, ojo && v === 3 ? 'base:lampara' : vincha && !cabeza ? 'base:ladrillo' : piedra(u, h, v));
  });
  // Las manos salen de la tierra, como si fuera a levantarse.
  for (const s of [-1, 1]) for (let d = 0; d < 4; d++) { const u = s * 5 + d - (s > 0 ? 0 : 3); for (let v = 8; v <= 11; v++) { const g = p.suelo(u, v), alto = v < 11 ? 2 : 1; if (g > -6) for (let h = g + 1; h <= Math.max(g + 1, alto); h++) p.poner(u, h, v, piedra(u, h, v)); } }
  p.guardar(0, Math.max(-5, p.suelo(0, 9)) + 1, 9);
}

/** Escalonada, con una escalera por lado y un templete arriba. */
function piramide(p: Pincel): void {
  const M = 13, piedra = (u: number, h: number, v: number) => (p.azar(u, h, v) < 0.35 ? 'selva:musgosa' : 'base:pizarra');
  cubo(M, 0, 12, (u, h, v) => {
    const d = Math.max(Math.abs(u), Math.abs(v)), centro = Math.min(Math.abs(u), Math.abs(v)) <= 1;
    if (h === 0) { p.apoyar(u, 0, v, 'base:pizarra'); p.poner(u, 0, v, 'base:pizarra'); return; }
    const alto = d <= 1 ? 12 : centro ? Math.min(12, M + 1 - d) : 2 * (Math.floor((M - Math.max(d, 3)) / 2) + 1);
    p.poner(u, h, v, h > alto ? '' : centro && d > 2 && h === alto ? 'base:ladrillo' : piedra(u, h, v));
  });
  for (const u of [-2, 2]) for (const v of [-2, 2]) for (let h = 13; h <= 15; h++) p.poner(u, h, v, 'base:ladrillo');
  for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { p.poner(u, 16, v, piedra(u, 16, v)); if (Math.max(Math.abs(u), Math.abs(v)) < 3) p.poner(u, 17, v, u || v ? piedra(u, 17, v) : 'base:ladrillo'); }
  p.poner(0, 16, 0, 'base:lampara');
  p.guardar(0, 13, 0);
}

/** Una puerta de roca que dejó el viento. */
function arco(p: Pincel): void {
  for (let u = -19; u <= 19; u++) for (let v = -4; v <= 4; v++) for (let h = -12; h <= 23; h++) {
    if (h <= p.suelo(u, v)) continue;
    const k = Math.hypot(u / 14.5, Math.max(0, h) / 19), t = Math.max(0, h) / 19, tosco = (p.azar(u >> 1, h >> 1, v >> 1) - 0.5) * 0.08, ancho = 3.8 - t * 1.8;
    if (Math.abs(k - 1) < 0.15 - t * 0.04 + tosco && Math.abs(v) <= ancho && p.suelo(u, v) > -13) p.poner(u, h, v, p.roca(u, h, v));
  }
  p.guardar(0, p.suelo(0, 0) + 1, 0);
}

/** Lo que quedó de algo enorme que nadie vio vivo. */
function espinazo(p: Pincel): void {
  const hueso = 'confines:hueso', gordo = (u: number, h: number, v: number) => { for (const a of [0, 1]) for (const b of [0, 1]) p.poner(u + a, h + b, v, hueso); };
  let antes = 0;
  for (let u = -18; u <= 13; u++) {
    const t = (u + 18) / 31, lomo = Math.round(1 + 8.5 * Math.sin(Math.PI * Math.min(1, t * 0.85))), abre = 1 + 6 * Math.sin(Math.PI * t);
    for (const v of [-1, 0]) { p.poner(u, lomo, v, hueso); p.poner(u, lomo + 1, v, hueso); if (Math.abs(lomo - antes) > 1) p.poner(u, antes, v, hueso); }
    if (u % 3 === 0) p.poner(u, lomo + 2, 0, hueso);
    if (u % 3 === 0 && t > 0.2 && t < 0.92) for (const s of [-1, 1]) for (let k = 0; k <= 40; k++) {
      // Cada costilla sale del lomo, se abre y vuelve a cerrarse contra la arena.
      const q = (k / 40) * Math.PI * 0.62, v = Math.round(s * abre * Math.sin(q) * 1.05), h = Math.round(lomo - (1 - Math.cos(q)) * lomo * 0.86);
      if (h > p.suelo(u, v)) p.poner(u, h, v, hueso);
      if (k === 40) for (let b = h; b > p.suelo(u, v) && b > -8; b--) p.poner(u, b, v, hueso);
    }
    antes = lomo;
  }
  // La calavera, apoyada en la arena.
  const s0 = Math.max(-4, p.suelo(17, 0));
  for (let u = 13; u <= 21; u++) for (let v = -3; v <= 3; v++) for (let h = 1; h <= 6; h++) {
    const hocico = u > 17, ancho = hocico ? 2 : 3, alto = hocico ? 4 : 6;
    if (Math.abs(v) > ancho || h > alto) continue;
    const ojo = u >= 15 && u <= 16 && h >= 4 && h <= 5 && Math.abs(v) >= 2, boca = u > 16 && h === 2, adentro = Math.abs(v) < ancho && h > 1 && h < alto && u < 18;
    if (!ojo && !adentro && !(boca && (u + v) % 2)) p.poner(u, s0 + h, v, hueso);
  }
  for (const v of [-2, 2]) for (let k = 0; k < 4; k++) gordo(13 - k, s0 + 6 + k, v);
  p.guardar(-2, p.suelo(-2, 0) + 1, 0);
}

/** Un barco enorme que la bruma dejó en la playa, partido y con la bodega abierta. */
function galeon(p: Pincel): void {
  const L = 13, tabla = 'base:tabla', viga = 'base:tronco';
  const manga = (u: number, h: number) => { const t = Math.abs(u) / (L + 0.5); return 5.2 * (1 - t ** (u > 0 ? 2.2 : 5)) * Math.min(1, 0.62 + h * 0.09); };
  for (let u = -L; u <= L; u++) {
    const borda = u < -7 ? 9 : u > 9 ? 7 : 6;
    for (let h = 0; h <= borda; h++) for (let v = -6; v <= 6; v++) {
      const w = manga(u, h);
      if (Math.abs(v) > w) continue;
      const casco = Math.abs(v) > w - 1 || h === 0 || u === -L || (u > 0 && Math.abs(v) > manga(u + 1, h));
      const cubierta = h === 5 || (h === 8 && u < -7), rota = cubierta && h === 5 && u > 0 && u < 6 && p.azar(u, h, v) < 0.6;
      if (h === 0) p.apoyar(u, 0, v, viga);
      p.poner(u, h, v, casco ? (h % 3 === 0 || u % 6 === 0 ? viga : tabla) : cubierta && !rota ? tabla : '');
    }
  }
  // El rumbo en el costado, por donde se entra caminando.
  for (let u = 3; u <= 6; u++) for (let h = 1; h <= 3; h++) for (let v = 2; v <= 7; v++) if (h < 3 || (u > 3 && u < 6)) p.poner(u, h, v, '');
  for (const [u, alto] of [[-3, 19], [6, 10]] as const) for (let h = 1; h <= alto; h++) p.poner(u, h, 0, viga);
  for (let v = -6; v <= 6; v++) { p.poner(-3, 16, v, viga); for (let h = 9; h < 16; h++) if (Math.abs(v) < 6 && p.azar(1, h >> 1, v) > (16 - h) * 0.085) p.poner(-2, h, v, 'confines:vela'); }
  for (let k = 1; k <= 5; k++) p.poner(L + k, 6 + Math.floor(k / 2), 0, viga);
  p.poner(-5, 4, 0, 'base:lampara');
  p.guardar(-10, 1, 0);
}

/** Un caracol de mar del tamaño de una casa. Adentro se escucha el agua. */
function caracola(p: Pincel): void {
  const cascara = new Map<string, [Vec3, string]>(), hueco = new Set<string>(), VUELTAS = 3.6;
  for (let i = 0; i <= 420; i++) {
    const s = i / 420, a = s * VUELTAS * Math.PI * 2, R = 6.5 * (1 - s) ** 1.15, r = 4.4 * (1 - s) + 0.7, c: Vec3 = [Math.cos(a) * R, 3 + 13 * s ** 0.85, Math.sin(a) * R];
    const n = Math.ceil(r);
    for (let h = -n; h <= n; h++) for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) {
      const q: Vec3 = [Math.round(c[0]) + u, Math.round(c[1]) + h, Math.round(c[2]) + v], d = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]), k = q.join();
      if (d <= r) cascara.set(k, cascara.get(k) ?? [q, Math.floor(a * 2.2) % 3 === 0 ? 'palmares:coral' : 'confines:hueso']);
      if (d <= r - 1.2 && s < 0.3) hueco.add(k);
    }
  }
  for (const [k, [[u, h, v], id]] of cascara) if (h > p.suelo(u, v)) p.poner(u, h, v, h > 0 && hueco.has(k) ? '' : id);
  // La boca, abierta hacia afuera.
  for (let v = -7; v <= 0; v++) for (let u = 5; u <= 9; u++) for (let h = 1; h <= 4; h++) if (Math.hypot(u - 7, h - 2) < 2.6) p.poner(u, h, v, '');
  for (let u = 4; u <= 9; u++) for (let v = -7; v <= 2; v++) p.poner(u, 0, v, 'palmares:arena');
  p.guardar(6, 1, 1);
}

export const MARAVILLAS: readonly DefMaravilla[] = [
  { id: 'baobab', nombre: 'El Baobab Milenario', bioma: 'sabana', radio: 10, copa: 20, alto: 27, llano: true, al: 'Alguien talló una escalera adentro del tronco. Arriba, entre las ramas, se ve todo.', hacer: baobab },
  { id: 'piedras', nombre: 'El Círculo de Piedras', bioma: 'sabana', radio: 12, alto: 9, al: 'Nadie sabe quién las paró, ni para mirar qué. La del medio todavía alumbra.', hacer: piedras },
  { id: 'coloso', nombre: 'El Coloso Dormido', bioma: 'selva', radio: 13, alto: 20, al: 'Está enterrado hasta los hombros. Los ojos siguen encendidos.', hacer: coloso },
  { id: 'piramide', nombre: 'La Pirámide Perdida', bioma: 'selva', radio: 14, alto: 19, llano: true, al: 'La selva la tapó hace mucho. Cuatro escaleras llevan al mismo lugar.', hacer: piramide },
  { id: 'arco', nombre: 'El Gran Arco', bioma: 'canon', radio: 17, alto: 24, al: 'El viento tardó mil años en abrir esta puerta.', hacer: arco },
  { id: 'espinazo', nombre: 'El Espinazo', bioma: 'canon', radio: 18, alto: 13, al: 'Las costillas son más altas que una casa. Ojalá no quede otro.', hacer: espinazo },
  { id: 'galeon', nombre: 'El Galeón Varado', bioma: 'palmares', radio: 15, alto: 21, llano: true, al: 'La bruma lo dejó en la playa y no volvió a buscarlo. La bodega está abierta.', hacer: galeon },
  { id: 'caracola', nombre: 'La Gran Caracola', bioma: 'palmares', radio: 12, alto: 19, llano: true, al: 'Si te quedás quieto adentro, se escucha el mar.', hacer: caracola },
];

/** Metros libres alrededor de una maravilla: se despeja hasta dos más allá del radio, y una ruina mide cinco de lado. */
const MARGEN = 6;
/** Radio de lo que se guarda para una ciudad. */
const SOLAR = 36;
const ruinasDe = (datos: Record<string, unknown>) => (datos.ruinas as Ruina[] | undefined) ?? [], cuevasDe = (datos: Record<string, unknown>) => (datos.cuevas as Cueva[] | undefined) ?? [];

/** Una por cada tierra enorme de los confines, en su lugar más parejo. */
export function levantar(ctx: ContextoGeneracion, cofre: string | null): void {
  const hechas: Maravilla[] = [], usadas = new Set<Isla>(), vastas = ctx.islas.filter((I) => I.tipo === 'vasta');
  for (const d of MARAVILLAS) {
    const I = vastas.find((V) => V.bioma!.id === d.bioma && !usadas.has(V));
    if (!I) continue;
    usadas.add(I);
    const suelo = new Set([...Object.values(I.bioma!.suelo), ...(I.bioma!.capas ?? [])].map(ctx.num)), centro = buscar(ctx, I, d, pisos(ctx.mundo, suelo));
    if (!centro) continue;
    sacarRuinas(ctx, centro, d.radio + MARGEN);
    const piso = pisos(ctx.mundo, suelo);
    despejar(ctx, I, d, centro, piso);
    const p = new Pincel(ctx, centro, Math.floor(ctx.azar() * 4), piso);
    d.hacer(p);
    if (p.cofre && cofre) { ctx.mundo.poner(...p.cofre, ctx.num(cofre)); ((ctx.datos.ruinas ??= []) as unknown[]).push({ cofre: p.cofre, antiguo: false, antes: [] }); }
    hechas.push({ id: d.id, centro: [centro[0], centro[1] + 1, centro[2]], radio: d.radio });
  }
  sinPiso(ctx);
  ctx.datos.maravillas = hechas;
}

/** En tierras muy llenas no queda lugar sin ruinas: la que estorba se va, y vuelve lo que había antes. */
function sacarRuinas({ mundo: m, datos }: ContextoGeneracion, [x, , z]: Vec3, R: number): void {
  const quedan: Ruina[] = [];
  for (const r of ruinasDe(datos)) {
    if (Math.hypot(r.cofre[0] - x, r.cofre[2] - z) >= R) { quedan.push(r); continue; }
    for (const [i, num] of r.antes) m.celdas[i] = num;
  }
  datos.ruinas = quedan;
}

/** Los cristales de una cueva que perdieron el piso, porque ahí entró el agua. */
function sinPiso({ mundo: m, datos, num }: ContextoGeneracion): void {
  const cuevas = cuevasDe(datos), cristal = cuevas.length ? num(CRISTAL) : 0;
  for (const c of cuevas) for (const [i] of c.antes) {
    if (m.celdas[i] !== cristal) continue;
    const [x, y, z] = m.posicion(i);
    if (!m.solido(x, y - 1, z)) m.celdas[i] = 0;
  }
}

/** Alto del suelo de verdad, sin copas ni plantas. Se anota la primera vez: lo que se construya después no cuenta. */
function pisos(m: Mundo, suelo: ReadonlySet<number>): (x: number, z: number) => number {
  const ya = new Planilla();
  return (x, z) => {
    const k = m.columna(x, z);
    let y = ya.get(k);
    if (y === undefined) { y = m.cima(x, z); while (y >= 0 && !suelo.has(m.get(x, y, z))) y--; ya.set(k, y); }
    return y;
  };
}

function buscar({ mundo: m, datos }: ContextoGeneracion, I: Isla, d: DefMaravilla, piso: (x: number, z: number) => number): Vec3 | null {
  const ruinas = ruinasDe(datos).map((r) => r.cofre);
  // De una cueva importan la boca y el tramo que va cerca de la superficie: más abajo no se toca nada.
  const tramos = cuevasDe(datos).flatMap((c) => [c.boca, ...c.ruta.filter((p, k) => k % 2 === 0 && p[1] > piso(p[0], p[2]) - 6)]);
  // Con trece dominios, tampoco se pisa el lugar que se guarda para una ciudad. Con nueve sí: cambiarlo movería mundos ya empezados.
  const c = datos.cosido as { tela: { trece: boolean }; solares: { x: number; z: number }[] } | undefined, guardados = c?.tela.trece ? c.solares : [];
  let mejor: Vec3 | null = null, menos = Infinity;
  const L = Math.floor(I.r * 0.62), ronda: [a: number, c: number][] = [];
  for (let c = -d.radio; c <= d.radio; c += 3) for (let a = -d.radio; a <= d.radio; a += 3) if (Math.hypot(a, c) <= d.radio) ronda.push([a, c]);
  const pisa = (p: Vec3, x: number, z: number, R = d.radio + MARGEN) => aMenosDe(p[0] - x, p[2] - z, R), tapa = Math.max(d.radio + MARGEN, d.copa ?? 0);
  for (let z = I.z - L; z <= I.z + L; z += 3) for (let x = I.x - L; x <= I.x + L; x += 3) {
    const hs: number[] = [];
    let malo = Math.hypot(x - I.x, z - I.z) * 0.06;
    for (const [a, c] of ronda) {
      const y = piso(x + a, z + c);
      if (y < 3) malo += 12; else { hs.push(y); if (m.liquido(x + a, y + 1, z + c)) malo += 5; }
    }
    if (!hs.length) continue;
    hs.sort((a, b) => a - b);
    // Si no entra de alto, queda más hundida: pasa sólo donde la tierra es toda montaña.
    const medio = hs[hs.length >> 1]!, y = Math.min(medio, ALTO - 2 - d.alto);
    malo += (medio - y) * 8;
    const desnivel = hs.reduce((s, h) => s + Math.abs(h - y), 0) / hs.length * 6;
    // Lo que falta sólo suma: si ya perdió, no hace falta mirarlo.
    if (malo + desnivel >= menos) continue;
    malo += desnivel + ruinas.filter((p) => pisa(p, x, z)).length * 40 + (tramos.some((p) => pisa(p, x, z, tapa)) ? 1000 : 0) + (guardados.some((s) => Math.hypot(s.x - x, s.z - z) < d.radio + SOLAR) ? 3000 : 0);
    if (malo < menos) { menos = malo; mejor = [x, y, z]; }
  }
  return mejor;
}

/** Saca árboles y plantas, y si hace falta empareja. Después quita las copas que quedaron sin tronco. */
function despejar({ mundo: m, num }: ContextoGeneracion, I: Isla, d: DefMaravilla, [cx, y, cz]: Vec3, piso: (x: number, z: number) => number): void {
  const R = d.radio + 2, F = R + 9, { cima, relleno } = I.bioma!.suelo, arriba = num(cima), abajo = num(relleno), de = `${I.bioma!.id}:`, vivo = new Set(['tronco', 'hojas', 'liana'].filter((x) => x !== 'liana' || de === 'selva:').filter(() => de !== 'canon:').map((x) => num(de + x)));
  for (let z = cz - R; z <= cz + R; z++) for (let x = cx - R; x <= cx + R; x++) {
    const lejos = Math.hypot(x - cx, z - cz), suelo = piso(x, z);
    if (lejos > R || suelo < 0) continue;
    for (let b = suelo + 1; b < ALTO; b++) if (!m.liquido(x, b, z) || d.llano) m.poner(x, b, z, 0);
    if (!d.llano) continue;
    // En los últimos metros se junta con el terreno de alrededor.
    const t = Math.max(0, (lejos - d.radio + 1) / 4), meta = Math.round(y + (suelo - y) * Math.min(1, t));
    for (let b = suelo; b < meta; b++) m.poner(x, b, z, abajo);
    for (let b = meta + 1; b <= suelo; b++) m.poner(x, b, z, 0);
    m.poner(x, meta, z, arriba);
  }
  const vistos = new Set<number>();
  for (let z = cz - F; z <= cz + F; z++) for (let x = cx - F; x <= cx + F; x++) for (let b = y - 10; b < ALTO; b++) {
    if (!vivo.has(m.get(x, b, z)) || vistos.has(m.indice(x, b, z))) continue;
    const grupo: Vec3[] = [[x, b, z]];
    let firme = false;
    vistos.add(m.indice(x, b, z));
    for (let i = 0; i < grupo.length; i++) {
      const [a, h, c] = grupo[i]!, bajo = m.get(a, h - 1, c);
      if (bajo && !vivo.has(bajo) && m.solido(a, h - 1, c)) firme = true;
      for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) for (let e = -1; e <= 1; e++) {
        const n: Vec3 = [a + e, h + w, c + q];
        if (!m.dentro(...n) || !vivo.has(m.get(...n)) || vistos.has(m.indice(...n))) continue;
        vistos.add(m.indice(...n));
        grupo.push(n);
      }
    }
    if (!firme) for (const n of grupo) m.poner(...n, 0);
  }
}
