import { crearAzar, hashTexto } from '../../motor/azar';
import { CENTRO, type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { ContextoGeneracion, DefDimension, Vec3 } from '../../motor/tipos';
import { ANTORCHA, type Estructura, HUESOS, Plano, REJA, VALVULA } from '../estructuras/plano';
import { alcanzar } from '../pueblo/caminos';
import { sitio as sitioPozo } from './pozo';
import { FONDO, LAVA, LUMINOSA, RADIO, ROCA } from './terreno';

export const LADRILLO = 'brasas:ladrillo', REFORZADA = 'brasas:reforzada', VIVA = 'brasas:reforzada-viva';
/** Altura del patio, lo que se despeja alrededor, y hasta dónde llega la muralla. */
const SUELO = LAVA + 3, CLARO = 23, MURO = 17;
/** Metros del medio del mundo a los que se la busca: cerca del medio es donde se llega y se construye. */
const LEJOS = [46, 68] as const;
/** Las 16 celdas que rodean al pilar de una torre, desde la puerta. La última queda maciza. */
const VUELTA = [[-2, 0], [-2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -2], [-2, -2], [-2, -1]] as const, PISO_ALTO = 14;

/** Un plano que se puede girar de a cuartos: +z es siempre el frente. */
class PlanoGirado extends Plano {
  constructor(ctx: ContextoGeneracion, x: number, y: number, z: number, azar: () => number, existe: (id: string) => boolean, readonly giro: number) { super(ctx, 'fortaleza', x, y, z, azar, existe); }
  private rotar(x: number, z: number): [number, number] { return this.giro === 1 ? [z, -x] : this.giro === 2 ? [-x, -z] : this.giro === 3 ? [-z, x] : [x, z]; }
  override en(x: number, y: number, z: number): Vec3 { const [a, c] = this.rotar(x, z); return [this.x + a, this.y + y, this.z + c]; }
  override ver(x: number, y: number, z: number): number { return this.m.get(...this.en(x, y, z)); }
  /** De una celda del mundo a la del plano. */
  desde([x, , z]: Vec3): [number, number] { const a = x - this.x, c = z - this.z; return this.giro === 1 ? [-c, a] : this.giro === 2 ? [-a, -c] : this.giro === 3 ? [c, -a] : [a, c]; }
  override trampa(boca: Vec3, dir: [number, number], placas: Vec3[], cada = 0): void { super.trampa(boca, this.rotar(...dir), placas, cada); }
  override jefe(pos: Vec3, desde: Vec3, hasta: Vec3): void {
    super.jefe(pos, desde, hasta);
    const { desde: a, hasta: b } = this.e.jefe;
    this.e.jefe.desde = a.map((v, i) => Math.min(v, b[i]!)) as Vec3; this.e.jefe.hasta = a.map((v, i) => Math.max(v, b[i]!)) as Vec3;
  }
}

/** Donde haya más lava alrededor y menos roca que sacar. */
function buscar(m: Mundo, lava: number): Vec3 {
  let mejor: Vec3 = [CENTRO + 50, SUELO, CENTRO], puntos = -Infinity;
  const tope = RADIO - CLARO - 5;
  for (let z = -tope; z <= tope; z += 3) for (let x = -tope; x <= tope; x += 3) {
    const d = Math.hypot(x, z);
    if (d < LEJOS[0] || d > LEJOS[1]) continue;
    let k = 0;
    for (let c = -21; c <= 21; c += 3) for (let a = -21; a <= 21; a += 3) {
      const X = CENTRO + x + a, Z = CENTRO + z + c;
      if (m.get(X, LAVA, Z) === lava) k += 1;
      for (const y of [20, 27, 34]) if (m.solido(X, y, Z)) k -= 0.5;
    }
    if (k > puntos) { puntos = k; mejor = [CENTRO + x, SUELO, CENTRO + z]; }
  }
  return mejor;
}

/** Una fortaleza sobre el mar de lava: muralla, cuatro torres y, en el medio, la fragua de su dueño. */
export function fortaleza(r: Registro, base: Parameters<DefDimension['generar']>[0]): Estructura | null {
  const { mundo: m, semilla, num } = base, lava = num('liquidos:lava');
  const llega = sitioPozo(m, [CENTRO, 24, CENTRO], 40, 16, 44);
  if (!llega) return null;
  const [cx, , cz] = buscar(m, lava), dx = CENTRO - cx, dz = CENTRO - cz;
  // El frente mira hacia el medio de Las Brasas.
  const giro = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 0 : 2) : dx > 0 ? 1 : 3;
  const p = new PlanoGirado({ ...base, islas: [], vecinas: [], biomas: [], lejos: 0 } as unknown as ContextoGeneracion, cx, SUELO, cz, crearAzar(semilla ^ hashTexto('estructura/fortaleza')), (id) => r.existe(id), giro);
  const destino = orilla(p, alcanzar(m, llega, 60000).lugares);
  if (!destino) return null;

  const ladrillo = num(LADRILLO), roca = num(ROCA), basalto = num('volcan:basalto'), fuerte = num(REFORZADA), viva = num(VIVA);
  const muro = (x: number, y: number, z: number) => (p.suerte(x, y, z, 1) > 0.86 ? basalto : ladrillo);

  despejar(p, lava, roca);
  /* La base, que asoma de la lava. */
  for (let y = 0; y >= FONDO - SUELO; y--) { const h = MURO + 2 - Math.floor(y / 3); p.caja(-h, y, -h, h, y, h, y ? (x, a, z) => (p.suerte(x, a, z, 2) > 0.5 ? basalto : roca) : muro); }

  /* Muralla con almenas, y la puerta. */
  for (let k = -MURO; k <= MURO; k++) for (const [x, z] of [[k, -MURO], [k, MURO], [-MURO, k], [MURO, k]] as const) {
    p.caja(x, 1, z, x, 8, z, muro);
    if (k % 2) p.poner(x, 9, z, muro(x, 9, z));
  }
  for (const s of [-1, 1]) { p.caja(Math.min(s * 2, s * 4), 1, MURO, Math.max(s * 2, s * 4), 11, MURO + 1, muro); p.poner(s * 3, 12, MURO, viva); }
  p.caja(-1, 1, MURO, 1, 4, MURO + 1, 0);
  p.caja(-1, 5, MURO, 1, 10, MURO + 1, muro); p.caja(-1, 7, MURO + 1, 1, 8, MURO + 1, viva);

  /* Las torres: en tres hay una válvula, y en la otra, un cofre. */
  const torres = p.mezclar([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const);
  torres.forEach(([sx, sz], n) => torre(p, sx, sz, n < 3, muro, viva));

  /* La fragua. */
  p.caja(-8, 0, -8, 8, 10, 8, fuerte); p.caja(-7, 1, -7, 7, 9, 7, 0);
  p.caja(-5, 11, -5, 5, 17, 5, fuerte); p.caja(-4, 11, -4, 4, 17, 4, 0); p.caja(-6, 18, -6, 6, 18, 6, fuerte);
  for (const a of [-6, 6]) for (const c of [-6, 6]) p.caja(a, 19, c, a, 21, c, fuerte);
  p.caja(-1, 19, -1, 1, 19, 1, viva); p.poner(0, 20, 0, LUMINOSA);
  for (const k of [-5, 5]) { for (const s of [-8, 8]) { p.caja(k, 2, s, k, 8, s, viva); p.caja(s, 2, k, s, 8, k, viva); } }
  for (const k of [-3, 0, 3]) for (const s of [-5, 5]) { p.caja(k, 12, s, k, 16, s, viva); p.caja(s, 12, k, s, 16, k, viva); }
  p.caja(-2, 0, 9, 2, 5, 10, fuerte); p.caja(-1, 1, 8, 1, 3, 10, 0); p.caja(-1, 5, 11, 1, 5, 11, viva);
  p.puerta('reto', -1, 1, 10, 1, 3, 10);
  p.puerta('entrada', -1, 1, 8, 1, 3, 8);
  for (const x of [-4, 4]) for (const z of [-4, 4]) { p.caja(x, 1, z, x + Math.sign(x), 9, z + Math.sign(z), fuerte); p.poner(x, 3, z, viva); }
  for (const x of [-3, 3]) for (const z of [-5, 5]) p.antorcha(x, 1, z);
  // Lava en los rincones, al ras del piso.
  p.caja(-7, -1, -7, 7, -1, 7, fuerte);
  for (const x of [-7, 6]) for (const z of [-7, 6]) p.caja(x, 0, z, x + 1, 0, z + 1, lava);
  p.jefe([0, 1, -4], [-7, 1, -7], [7, 9, 7]);
  /* La bóveda, detrás. */
  p.sala(-4, 1, -14, 4, 4, -10, fuerte);
  p.puerta('boveda', -1, 1, -9, 1, 3, -8);
  p.cofre(0, 1, -14, 'tesoro'); p.cofre(-3, 1, -14, 'bueno'); p.cofre(3, 1, -14, 'bueno');
  for (const x of [-4, 4]) { p.antorcha(x, 1, -10); if (p.existe('horizonte:oro')) for (const y of [1, 2]) p.poner(x, y, -12, 'horizonte:oro'); }

  /* El patio: cuartel a un lado, depósito al otro, y canales de lava adelante. */
  p.sala(-15, 1, -6, -12, 4, 6, muro);
  for (const z of [-4, 0, 4]) p.caja(-11, 1, z, -11, 2, z, 0);
  p.generador(-14, 1, -4, ['forjado', 'errante']); p.generador(-14, 1, 4, ['forjado']);
  p.cofre(-15, 1, 0, 'comun'); p.adorno(-15, 1, 6, HUESOS); p.adorno(-15, 1, -6, HUESOS); p.antorcha(-12, 1, 2); p.antorcha(-12, 1, -2);
  p.sala(12, 1, -6, 15, 4, 6, muro);
  p.caja(11, 1, 0, 11, 2, 0, 0);
  p.trampa([16, 2, 0], [-1, 0], [[13, 1, 0]]);
  p.cofre(15, 1, -5, 'comun'); p.cofre(15, 1, 5, 'bueno'); p.antorcha(12, 1, 3); p.antorcha(12, 1, -3);
  const carbon = p.existe('supervivencia:mineral-carbon') ? 'supervivencia:mineral-carbon' : LADRILLO;
  for (const [x, z, h] of [[14, -6, 2], [15, -6, 3], [13, -6, 1], [14, 6, 2], [15, 6, 2]] as const) for (let y = 1; y <= h; y++) p.poner(x, y, z, carbon);
  p.generador(8, 1, -12, ['esqueleto']);
  for (const s of [-1, 1]) {
    p.caja(Math.min(s * 6, s * 7), 0, 11, Math.max(s * 6, s * 7), 0, 15, lava);
    for (const z of [10, 16]) p.antorcha(s * 4, 1, z);
    // Fraguas viejas contra la muralla del fondo.
    p.caja(Math.min(s * 8, s * 10), 1, -16, Math.max(s * 8, s * 10), 2, -16, muro); p.poner(s * 9, 2, -16, viva); p.caja(s * 9, 3, -16, s * 9, 10, -16, muro);
    p.adorno(s * 7, 1, -15, HUESOS);
  }
  calzada(p, destino, ladrillo, muro);
  return p.terminar();
}

/** Aire alrededor y lava abajo. Lo que chorreaba del techo ahí se corta. */
function despejar(p: PlanoGirado, lava: number, roca: number): void {
  const R = CLARO + 4;
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
    const d = (x ** 4 + z ** 4) ** 0.25, orilla = CLARO - 0.5 + (p.suerte(x >> 1, 0, z >> 1, 5) - 0.5) * 2, techo = 29 - Math.max(0, d - 15) * 1.1 - p.suerte(x >> 1, 1, z >> 1, 6) * 2;
    for (let y = FONDO - SUELO; y < 38; y++) {
      const hay = p.ver(x, y, z);
      if (y <= LAVA - SUELO) { if (d <= orilla && hay !== lava) p.poner(x, y, z, lava); }
      else if (hay && ((d <= orilla && y < techo) || (p.m.liquido(...p.en(x, y, z)) && Math.hypot(x, z) < R))) p.poner(x, y, z, y >= techo ? roca : 0);
    }
  }
}

/** Una escalera que sube alrededor de un pilar hasta un cuarto con ventanas. */
function torre(p: PlanoGirado, sx: number, sz: number, valvula: boolean, muro: (x: number, y: number, z: number) => number, viva: number): void {
  const en = (u: number, w: number): [number, number] => [sx * (15 + u), sz * (15 + w)], T = PISO_ALTO;
  const poner = (u: number, y: number, w: number, b?: number | string) => { const [x, z] = en(u, w); p.poner(x, y, z, b ?? muro(x, y, z)); };
  for (let u = -3; u <= 3; u++) for (let w = -3; w <= 3; w++) {
    const borde = Math.abs(u) === 3 || Math.abs(w) === 3, pilar = Math.abs(u) < 2 && Math.abs(w) < 2;
    for (let y = 0; y <= T + 4; y++) poner(u, y, w, borde || !y || (pilar && y <= T) ? undefined : 0);
    for (let h = 0; h < 4; h++) if (Math.max(Math.abs(u), Math.abs(w)) <= 4 - h) poner(u, T + 5 + h, w);
  }
  VUELTA.forEach(([u, w], k) => {
    for (let y = 1; y <= (k === 15 ? T : k); y++) poner(u, y, w);
    if (k < 11) poner(u, T, w);
  });
  for (const y of [1, 2, 3]) poner(-3, y, 0, 0);
  for (const y of [3, 8, 12]) for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) poner(u, y, w, viva);
  for (const [u, w] of [[3, 0], [-3, 0], [0, 3], [0, -3]] as const) for (const y of [T + 2, T + 3]) poner(u, y, w, REJA);
  poner(0, T + 9, 0, viva);
  const [x, z] = en(0, 0), [ax, az] = en(2, 2), [bx, bz] = en(-2, 2);
  if (valvula) { p.poner(x, T + 1, z, VALVULA); p.e.valvulas.push(p.en(x, T + 1, z)); p.poner(ax, T + 1, az, ANTORCHA); }
  else { p.cofre(x, T + 1, z, 'bueno'); p.poner(ax, T + 1, az, ANTORCHA); p.cofre(bx, T + 1, bz, 'comun'); }
}

/** El lugar al que ya se llega caminando donde conviene que termine la calzada. */
function orilla(p: PlanoGirado, lugares: readonly Vec3[]): Vec3 | null {
  let mejor: Vec3 | null = null, costo = Infinity;
  for (const l of lugares) {
    const [x, z] = p.desde(l), y = l[1] - 1 - SUELO, largo = Math.hypot(x, z - CLARO);
    if (z < CLARO + 3 || l[1] <= LAVA + 1 || Math.abs(y) > (largo - 2) * 0.6) continue;
    const k = largo + Math.abs(y) * 0.5;
    if (k < costo) { costo = k; mejor = [x, y, z]; }
  }
  return mejor;
}

/** Camino de tres de ancho desde la puerta: puente sobre la lava y túnel en la roca. */
function calzada(p: PlanoGirado, [tx, ty, tz]: Vec3, ladrillo: number, muro: (x: number, y: number, z: number) => number): void {
  const DESDE = MURO + 2, hechas = new Set<string>(), bordes: Vec3[] = [];
  const tramo = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, orillas: boolean) => {
    const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l;
    for (let t = 0; t <= l + 0.01; t += 0.25) for (const s of [0, -1, 1, -2, 2]) {
      const x = Math.round(x0 + dx * t - dz * s), z = Math.round(z0 + dz * t + dx * s), y = Math.round(y0 + (y1 - y0) * Math.min(1, t / Math.max(1, l - 1))), k = `${x},${z}`;
      if (hechas.has(k) || (Math.abs(x) <= DESDE && Math.abs(z) <= DESDE)) continue;
      if (Math.abs(s) === 2) { if (orillas && t < l - 5) bordes.push([x, y, z]); continue; }
      hechas.add(k);
      p.poner(x, y, z, ladrillo);
      for (let h = 1; h <= 4; h++) if (p.ver(x, y + h, z)) p.poner(x, y + h, z, 0);
      // Pilares hasta el fondo cada tanto.
      if (!s && Math.floor(t) % 6 === 3) for (let h = y - 1; h >= FONDO - SUELO && !p.m.solido(...p.en(x, h, z)); h--) p.poner(x, h, z, muro(x, h, z));
    }
  };
  tramo(0, DESDE, 0, CLARO, 0, 0, true);
  tramo(0, CLARO, tx, tz, 0, ty, true);
  bordes.forEach(([x, y, z], i) => {
    if (hechas.has(`${x},${z}`) || p.m.solido(...p.en(x, y + 1, z))) return;
    if (!p.m.solido(...p.en(x, y, z))) p.poner(x, y, z, ladrillo);
    hechas.add(`${x},${z}`);
    p.poner(x, y + 1, z, muro(x, y + 1, z));
    if (i % 24 === 0) p.poner(x, y + 2, z, ANTORCHA);
  });
  p.e.entrada = p.en(tx, ty + 1, tz);
}
