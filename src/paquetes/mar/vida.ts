import * as THREE from 'three';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { corteEn, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, forma, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialModelo, materialPersona } from '../../render/materiales';
import { como } from '../../render/materias';
import { unir, vuelta } from '../../render/piezas';
import { materialVidrio, vidriar } from '../../render/vidrio';
import { ESPECIES, pez, type Especie } from './modelos';
import { ARRECIFE, BAJADA, TOPE } from './plano';

/** Franjas del mar, por la altura del fondo. */
const ARRIBA = [ARRECIFE, 52] as const, MEDIO = [BAJADA, ARRECIFE] as const, ABAJO = [2, BAJADA] as const;
/** Metros a los que viven: más lejos que eso no se los ve, y ahí se mudan cerca de quien nada. */
const LEJOS = 50, DESDE = 22, HASTA = 42;
type Punto = Readonly<Vec3>;
/** Un lugar con agua alrededor de ese punto, donde el fondo esté en esa franja. */
export function algunLugar(m: Mundo, [px, , pz]: Punto, [bajo, alto]: readonly [number, number], desde = DESDE, azar = Math.random): Vec3 | null {
  for (let n = 0; n < 24; n++) {
    const a = azar() * Math.PI * 2, r = desde + azar() * (HASTA - desde), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r, i = Math.floor(x), k = Math.floor(z);
    if (!m.dentro(i, 0, k)) continue;
    const y = m.techo[m.columna(i, k)]!;
    if (y < bajo || y > alto || !m.liquido(i, y + 2, k)) continue;
    return [x, y + 1.6 + azar() * Math.min(7, TOPE - y - 3), z];
  }
  return null;
}
const moja = (m: Mundo, x: number, y: number, z: number) => y < TOPE && !!m.liquido(Math.floor(x), Math.floor(y), Math.floor(z));

/** Cuántos peces y cardúmenes hay de cada especie, en qué franja, y qué tan rápido nadan. */
const HABITA: Record<Especie['id'], { cuantos: number; grupos: number; donde: readonly [number, number]; rapidez: number; junto: number; tam: number }> = {
  'mar:pez-payaso': { cuantos: 18, grupos: 4, donde: ARRIBA, rapidez: 1.1, junto: 1.1, tam: 1.5 },
  'mar:pez-cirujano': { cuantos: 30, grupos: 3, donde: [BAJADA + 6, 52], rapidez: 1.7, junto: 1.6, tam: 1.7 },
  'mar:pez-mariposa': { cuantos: 16, grupos: 4, donde: ARRIBA, rapidez: 0.9, junto: 1, tam: 1.7 },
  'mar:pez-globo': { cuantos: 8, grupos: 4, donde: MEDIO, rapidez: 0.6, junto: 1.4, tam: 2 },
  'mar:pez-abisal': { cuantos: 12, grupos: 4, donde: ABAJO, rapidez: 0.8, junto: 1.5, tam: 1.9 },
};
interface Pez { pos: THREE.Vector3; vel: THREE.Vector3; fase: number; grupo: number; vuelve: number }
interface Grupo { meta: THREE.Vector3; espera: number; /** Si encontró dónde estar. */ esta: boolean }
/** Segundos hasta que aparece otro en lugar del que se atrapó, y metros a los que se asustan y a los que llega la red. */
const VUELVE = 90, SUSTO = 2.6, RED = 3.6;
const aux = new THREE.Vector3(), matriz = new THREE.Matrix4(), giro = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), tam = new THREE.Vector3();

/** Todos los peces de una especie, en una sola llamada de dibujo. */
export class Cardumen {
  readonly malla: THREE.InstancedMesh;
  readonly peces: Pez[] = [];
  private grupos: Grupo[] = [];
  private seg = 0;
  private como;
  constructor(readonly especie: Especie, private m: Mundo, yo: Punto) {
    this.como = HABITA[especie.id];
    this.malla = new THREE.InstancedMesh(pez(especie), especie.brilla ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) : materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.3), this.como.cuantos);
    this.malla.frustumCulled = false;
    for (let g = 0; g < this.como.grupos; g++) { const p = algunLugar(m, yo, this.como.donde, 8); this.grupos.push({ meta: new THREE.Vector3(...(p ?? yo)), espera: Math.random() * 8, esta: !!p }); }
    for (let i = 0; i < this.como.cuantos; i++) this.peces.push({ pos: this.grupos[i % this.grupos.length]!.meta.clone(), vel: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5), fase: Math.random() * 6.3, grupo: i % this.grupos.length, vuelve: 0 });
  }
  actualizar(dt: number, ojos: Readonly<Vec3>): void {
    const { m, como } = this, quien = new THREE.Vector3(...ojos);
    this.seg += dt;
    this.grupos.forEach((g, i) => {
      if ((g.espera -= dt) > 0) return;
      // Quedó lejos o no tenía dónde estar: aparece entero en otro lado, donde no se lo ve llegar.
      const muda = !g.esta || g.meta.distanceTo(quien) > LEJOS, p = algunLugar(m, muda ? ojos : [g.meta.x, g.meta.y, g.meta.z], como.donde, muda ? DESDE : 2);
      g.espera = muda ? 1.5 : 7 + Math.random() * 9;
      if (p) { g.meta.set(...p); g.esta = true; } else if (muda) g.esta = false;
      if (p && muda) for (const q of this.peces) if (q.grupo === i) q.pos.copy(g.meta);
    });
    this.peces.forEach((p, i) => {
      if (p.vuelve > 0) { if ((p.vuelve -= dt) <= 0) p.pos.copy(this.grupos[p.grupo]!.meta); }
      const { meta } = this.grupos[p.grupo]!, t = this.seg * 0.5 + p.fase;
      // Cada uno busca su lugar alrededor del cardumen, que se va moviendo.
      aux.set(meta.x + Math.cos(t + i) * como.junto, meta.y + Math.sin(t * 1.3 + i * 2) * como.junto * 0.5, meta.z + Math.sin(t + i) * como.junto).sub(p.pos);
      const lejos = aux.length();
      aux.multiplyScalar((como.rapidez * Math.min(1.5, 0.4 + lejos * 0.25)) / Math.max(0.01, lejos));
      const cerca = p.pos.distanceTo(quien);
      if (cerca < SUSTO) aux.addScaledVector(p.pos.clone().sub(quien).normalize(), (SUSTO - cerca) * 2.6);
      p.vel.lerp(aux, 1 - Math.exp(-dt * 2.2));
      const x = p.pos.x + p.vel.x * dt, y = p.pos.y + p.vel.y * dt, z = p.pos.z + p.vel.z * dt;
      if (moja(m, x, y, z)) p.pos.set(x, y, z);
      else if (moja(m, p.pos.x, p.pos.y + 1.2 * dt, p.pos.z)) { p.pos.y += 1.2 * dt; p.vel.multiplyScalar(0.9); }
      else if (moja(m, x, p.pos.y, z)) p.pos.set(x, p.pos.y, z);
      else p.vel.multiplyScalar(-0.5);
      const v = p.vel.length();
      euler.set(-Math.asin(Math.max(-0.6, Math.min(0.6, p.vel.y / Math.max(0.2, v)))), Math.atan2(p.vel.x, p.vel.z) + Math.sin(this.seg * (5 + v * 5) + p.fase) * 0.16, 0);
      this.malla.setMatrixAt(i, matriz.compose(p.pos, giro.setFromEuler(euler), tam.setScalar(this.falta(p) ? 0 : como.tam * (0.85 + (p.fase / 6.3) * 0.3))));
    });
    this.malla.instanceMatrix.needsUpdate = true;
  }
  /** Lo atraparon hace poco, o su cardumen no está por acá. */
  falta(p: Pez): boolean { return p.vuelve > 0 || !this.grupos[p.grupo]!.esta; }
  /** El que está al alcance de la red y más cerca de adonde se mira. */
  alAlcance(ojos: Readonly<Vec3>, mirada: Readonly<Vec3>): { pez: Pez; lejos: number } | null {
    let mejor: { pez: Pez; lejos: number } | null = null;
    for (const p of this.peces) {
      if (this.falta(p)) continue;
      const d: Vec3 = [p.pos.x - ojos[0], p.pos.y - ojos[1], p.pos.z - ojos[2]], lejos = Math.hypot(...d);
      if (lejos < RED && (d[0] * mirada[0] + d[1] * mirada[1] + d[2] * mirada[2]) / Math.max(0.01, lejos) > 0.86 && (!mejor || lejos < mejor.lejos)) mejor = { pez: p, lejos };
    }
    return mejor;
  }
  sacar(p: Pez): void { p.vuelve = VUELVE; }
  liberar(): void { this.malla.geometry.dispose(); (this.malla.material as THREE.Material).dispose(); this.malla.dispose(); }
}
export const cardumenes = (m: Mundo, yo: Punto): Cardumen[] => ESPECIES.map((e) => new Cardumen(e, m, yo));

/** Sin mar, sólo sirven para el dibujo del cuaderno. */
interface Donde { m: Mundo; yo: Punto }

/* ---- Tortuga ---- */
const CAPARAZON: Corte[] = [[-0.55, 0, 0.02, 0.02], [-0.42, 0.04, 0.24, 0.11], [0, 0.07, 0.42, 0.2], [0.32, 0.05, 0.33, 0.15], [0.47, 0.02, 0.1, 0.05], [0.49, 0.01, 0.02, 0.02]];
const OJO_TORTUGA: Ojo = { pos: [0.077, 0.115, 0.752], dir: [0.82, 0.2, 0.54], r: 0.031, iris: '#4a3218', pupila: 0.66, lados: 16 };
/** Dónde va cada placa, a lo largo y a lo ancho, su radio y cuánto está girada. */
const PLACAS: [number, number, number, number][] = [[0, 0.3, 0.1, 0], [0, 0.11, 0.115, 0], [0, -0.1, 0.12, 0], [0, -0.3, 0.1, 0], ...[1, -1].flatMap((k): [number, number, number, number][] => [[k * 0.185, 0.215, 0.1, 0], [k * 0.215, 0.005, 0.115, 0], [k * 0.19, -0.205, 0.105, 0], [k * 0.285, 0.13, 0.068, 0.5], [k * 0.315, -0.1, 0.07, 0.5], [k * 0.13, -0.38, 0.06, 0.5]])];
/** Placa de seis lados apoyada sobre el caparazón, con anillos más claros hacia el medio. */
const placa = (cx: number, cz: number, r: number, giro: number): THREE.BufferGeometry => {
  const alto = (x: number, z: number) => { const [, y, an, al] = corteEn(CAPARAZON, z); return y + al * Math.sqrt(Math.max(0, 1 - (x / an) ** 2)); };
  return piel(paño(4, 24, (u, v) => { const a = v * Math.PI * 2 + giro, seis = Math.cos(Math.PI / 6) / Math.cos(((v * 6 + 0.5) % 1 - 0.5) * (Math.PI / 3)), d = u * r * (0.9 + 0.1 * seis) * seis, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d * 0.98; return [x, alto(x, z) + (u > 0.99 ? -0.004 : 0.016 - u * u * 0.006), z]; }), (x, _y, z) => como('cuero', entreTonos('#dcb264', '#97793a', Math.hypot(x - cx, z - cz) / r)), 0.05);
};
export class Tortuga {
  readonly objeto = new THREE.Group();
  private patas: THREE.Mesh[] = [];
  private parpados: THREE.Mesh;
  private seg = Math.random() * 9;
  private meta: Vec3 | null = null;
  private espera = 0;
  private vel = new THREE.Vector3();
  /** Segundos que se queda mirando después de una caricia. */
  quieta = 0;
  constructor(private donde?: Donde) {
    this.objeto.name = 'mar:tortuga';
    const mat = materialPersona(), poner = (g: THREE.BufferGeometry) => { const x = new THREE.Mesh(g, mat); this.objeto.add(x); return x; };
    const VERDE = '#7fa65a', CREMA = '#f0e2b0', piel1 = (_x: number, _y: number, _z: number, n: number) => como('piel', entreTonos(VERDE, CREMA, (-n - 0.15) * 1.8));
    poner(forma('tortuga-cuerpo', () => unir(
      // Caparazón: el borde, la cúpula, y encima las placas, cada una con su relieve.
      piel(lomo(CAPARAZON, 26, 26), (_x, y) => como('cuero', y < 0.01 ? CREMA : '#55602f'), 0.04),
      ...PLACAS.map(([x, z, r, g]) => placa(x, z, r, g)),
      piel(paño(3, 36, (u, v) => { const a = v * Math.PI * 2, k = Math.sin(u * Math.PI); return [Math.sin(a) * (0.405 + u * 0.05), 0.045 + k * 0.022 - u * 0.03, -0.02 + Math.cos(a) * (0.485 + u * 0.05) * (Math.cos(a) < 0 ? 1.06 : 0.94)]; }), (x, _y, z) => como('cuero', Math.sin(Math.atan2(x, z) * 18) > 0.8 ? '#5a4526' : '#a5894a'), 0.04),
      // Cuello y cabeza, con el pico y una sonrisa.
      piel(miembro([[0, 0.02, 0.36, 0.08], [0, 0.05, 0.54, 0.075], [0, 0.075, 0.64, 0.08]], 14, 9), piel1, 0.04),
      piel(lomo([[0.58, 0.08, 0.05, 0.05], [0.63, 0.088, 0.093, 0.088], [0.72, 0.094, 0.107, 0.1], [0.8, 0.083, 0.084, 0.079], [0.86, 0.066, 0.048, 0.046], [0.88, 0.058, 0.014, 0.016]], 18, 20), (x, y, z, n) => como('piel', y > 0.15 && Math.sin(x * 60) * Math.sin(z * 50) > 0.1 ? '#5f8443' : entreTonos(VERDE, CREMA, (-n - 0.1) * 1.8)), 0.04),
      ...par(piel(miembro([[0, 0.045, 0.881, 0.0025], [0.036, 0.042, 0.862, 0.0035], [0.07, 0.05, 0.81, 0.0035], [0.084, 0.068, 0.765, 0.001]], 5, 9), como('piel', '#4c6236'), 0)),
      ...par(unir(...ojazo(OJO_TORTUGA), piel(sobreojo(OJO_TORTUGA, '#ffffff', 0.55), como('piel', '#93b66c'), 0))),
      piel(miembro([[0, 0.0, -0.5, 0.045], [0, -0.01, -0.62, 0.012]], 8, 6), piel1, 0.04),
    )));
    this.parpados = poner(forma('tortuga-parpados', () => { const [tapa, raya] = parpado(OJO_TORTUGA, como('piel', '#93b66c'), como('piel', '#33441f')); return unir(...par(unir(tapa!, raya!))); }));
    this.parpados.visible = false;
    for (const [k, z, l] of [[1, 0.24, 0.62], [-1, 0.24, 0.62], [1, -0.36, 0.3], [-1, -0.36, 0.3]] as const) {
      // Aletas gruesas, curvadas hacia atrás, con manchas.
      const p = poner(forma(`tortuga-aleta${k}${l}`, () => { const g = miembro([[-0.06 * k, 0, 0, 0.05], [0.12 * k * l, 0, 0.01, 0.075], [0.45 * k * l, 0, -0.02, 0.115 * (0.5 + l * 0.8)], [0.78 * k * l, 0, -l * 0.24, 0.085 * (0.5 + l * 0.8)], [k * l, 0, -l * 0.52, 0.012]], 14, 16).scale(1, 0.26, 1); g.computeVertexNormals(); return piel(g, (x, _y, q, n) => como('piel', n < -0.2 ? CREMA : Math.sin(x * 38) * Math.sin(q * 44 + 1) > 0.05 ? '#5f8443' : '#93b66c'), 0.04); }));
      p.position.set(k * 0.3, 0.02, z);
      this.patas.push(p);
    }
    if (!donde) return;
    const p = algunLugar(donde.m, donde.yo, ARRIBA, 8);
    if (p) this.objeto.position.set(...p); else this.objeto.visible = false;
  }
  get centro(): Vec3 { const { x, y, z } = this.objeto.position; return [x, y, z]; }
  actualizar(dt: number, ojos: Readonly<Vec3>): void {
    if (!this.donde) return;
    const { m } = this.donde, { objeto: o } = this, { position: p } = o;
    this.seg += dt; this.quieta -= dt;
    if ((this.espera -= dt) < 0) {
      const muda = !o.visible || Math.hypot(p.x - ojos[0], p.z - ojos[2]) > LEJOS;
      this.meta = algunLugar(m, muda ? ojos : [p.x, p.y, p.z], [BAJADA + 6, 52], muda ? DESDE : 4);
      this.espera = muda ? 2 : 10 + Math.random() * 10;
      if (muda) { o.visible = !!this.meta; if (this.meta) p.set(...this.meta); }
    }
    if (this.quieta > 0) aux.set(ojos[0], ojos[1], ojos[2]).sub(p).multiplyScalar(0.02); else if (this.meta) aux.set(...this.meta).sub(p).clampLength(0, 0.9);
    this.vel.lerp(aux, 1 - Math.exp(-dt * 0.9));
    const q = p.clone().addScaledVector(this.vel, dt);
    // El caparazón es ancho: mira un poco más allá, y pasa por arriba de lo que haya.
    const pasa = (y: number) => moja(m, q.x, y - 0.3, q.z) && moja(m, q.x + Math.sign(this.vel.x) * 0.6, y, q.z + Math.sign(this.vel.z) * 0.6);
    if (pasa(q.y)) p.copy(q); else if (moja(m, p.x, p.y + 0.5, p.z)) p.y += dt * 0.8; else { this.espera = 0; this.vel.multiplyScalar(-0.4); }
    this.parpados.visible = pestanea(this.seg);
    const v = Math.hypot(this.vel.x, this.vel.z);
    if (v > 0.02) { const va = Math.atan2(this.vel.x, this.vel.z), d = ((va - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; o.rotation.y += d * Math.min(1, dt * 1.6); }
    o.rotation.x = -Math.max(-0.5, Math.min(0.5, this.vel.y * 0.7));
    this.patas.forEach((a, i) => { a.rotation.z = Math.sin(this.seg * 2.1 + (i > 1 ? 1.4 : 0)) * (i > 1 ? 0.3 : 0.6) * (i % 2 ? -1 : 1); });
  }
  liberar(): void { this.objeto.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); }
}

/* ---- Medusa ---- */
let campana: THREE.BufferGeometry | undefined, hilos: THREE.BufferGeometry | undefined;
export class Medusa {
  readonly objeto = new THREE.Group();
  private cuerpo: THREE.Mesh;
  private cola: THREE.Mesh;
  private seg = Math.random() * 9;
  private lugar: Vec3;
  private rumbo = Math.random() * 6.3;
  vida = 4;
  /** Segundos hasta que puede volver a picar, y hasta que aparece otra. */
  descansa = 0;
  vuelve = 0;
  private mira = Math.random() * 2;
  constructor(private donde?: Donde) {
    this.objeto.name = 'mar:medusa';
    // Campana redonda con el borde ondulado, gajos más claros y, adentro, cuatro anillos que se ven a través.
    campana ??= unir(
      vidriar(paño(14, 48, (u, v) => { const a = v * Math.PI * 2, t = u * 1.75, onda = Math.max(0, u - 0.75) * 4; return [Math.cos(a) * Math.sin(t) * 0.38 * (1 + onda * 0.03 * Math.cos(a * 8)), Math.cos(t) * 0.33 - onda * 0.014 * Math.cos(a * 8), Math.sin(a) * Math.sin(t) * 0.38 * (1 + onda * 0.03 * Math.cos(a * 8))]; }), (_x, y) => entreTonos('#b86bff', '#ffa6e6', (y + 0.05) / 0.32), (x, y, z) => 0.36 + 0.26 * Math.abs(Math.cos(Math.atan2(z, x) * 6)) ** 3 + Math.max(0, 0.06 - y) * 2.4),
      ...vuelta(4, (c, s, a) => vidriar(new THREE.TorusGeometry(0.075, 0.02, 7, 16).rotateX(Math.PI / 2 - 0.35).rotateY(-a + Math.PI / 2).translate(c * 0.12, 0.17, s * 0.12), '#ffb9e8', 0.3)),
    );
    // Cuatro brazos con volados en el medio, y los hilos finos alrededor.
    hilos ??= unir(...vuelta(4, (c, s, _a, i) => vidriar(paño(22, 4, (u, v) => { const w = (v - 0.5) * 0.13 * (1 - u * 0.75), o = Math.sin(u * 26 + i * 2 + v * 3) * 0.035 * Math.abs(v - 0.5) * 2; return [c * (0.07 + u * 0.03) + Math.sin(u * 5 + i) * 0.045 - s * w + c * o, 0.12 - u * 0.95, s * (0.07 + u * 0.03) + Math.cos(u * 4 + i) * 0.045 + c * w + s * o]; }), '#ffc9ef', (_x, y) => 0.62 * (1 + Math.min(0, y) * 0.75))), ...vuelta(9, (c, s, _a, i) => vidriar(paño(9, 1, (u, v) => [c * 0.24 + Math.sin(u * 9 + i) * 0.05 + (v - 0.5) * 0.045 * (1 - u), -u * (0.8 + (i % 3) * 0.25), s * 0.24 + Math.cos(u * 8 + i) * 0.05]), i % 2 ? '#ffc4ee' : '#d9a0ff', (_x, y) => 0.6 * (1 + y * 0.6))));
    this.cuerpo = new THREE.Mesh(campana, materialVidrio(true));
    this.cola = new THREE.Mesh(hilos, materialVidrio(true));
    this.objeto.add(this.cuerpo, this.cola);
    this.lugar = donde ? this.nacer(donde, donde.yo, 14) : [0, 0, 0];
  }
  private nacer({ m }: Donde, cerca: Punto, desde = DESDE): Vec3 {
    const p = algunLugar(m, cerca, [BAJADA, ARRECIFE + 3], desde);
    this.objeto.visible = !!p;
    if (p) { p[1] = Math.min(TOPE - 2, p[1] + 1.2); this.objeto.position.set(...p); }
    return p ?? [0, 0, 0];
  }
  get centro(): Vec3 { const { x, y, z } = this.objeto.position; return [x, y - 0.15, z]; }
  get activa(): boolean { return this.objeto.visible && this.vuelve <= 0; }
  morir(): void { this.vuelve = 150; this.objeto.visible = false; }
  empujar(d: Readonly<Vec3>): void { this.lugar = [this.lugar[0] + d[0] * 1.6, this.lugar[1], this.lugar[2] + d[2] * 1.6]; }
  actualizar(dt: number, ojos: Punto): void {
    if (!this.donde) return;
    const { m } = this.donde;
    if (this.vuelve > 0) { if ((this.vuelve -= dt) <= 0) { this.vida = 4; this.lugar = this.nacer(this.donde, ojos); } return; }
    if ((this.mira -= dt) < 0) { this.mira = 2; if (!this.objeto.visible || Math.hypot(this.lugar[0] - ojos[0], this.lugar[2] - ojos[2]) > LEJOS) this.lugar = this.nacer(this.donde, ojos); }
    this.seg += dt; this.descansa -= dt;
    const late = Math.sin(this.seg * 2.4), { position: p } = this.objeto;
    this.rumbo += (Math.random() - 0.5) * dt * 1.5;
    const x = this.lugar[0] + Math.cos(this.rumbo) * dt * 0.35, z = this.lugar[2] + Math.sin(this.rumbo) * dt * 0.35;
    // No atraviesa el fondo.
    if (moja(m, x, this.lugar[1] - 1, z) && moja(m, x, this.lugar[1], z)) this.lugar = [x, this.lugar[1], z]; else this.rumbo += Math.PI * 0.7;
    p.x += (this.lugar[0] - p.x) * Math.min(1, dt * 3); p.z += (this.lugar[2] - p.z) * Math.min(1, dt * 3);
    p.y = this.lugar[1] + Math.sin(this.seg * 0.5) * 0.7 + late * 0.06;
    this.cuerpo.scale.set(1 - late * 0.1, 1 + late * 0.14, 1 - late * 0.1);
    this.cola.scale.y = 1 + late * 0.1;
    this.cola.rotation.y = Math.sin(this.seg * 0.7) * 0.2;
  }
}

/* ---- Burbujas y motas ---- */
const SUBE = 7;
/** Bocas que se dibujan a la vez, las más cercanas. */
const BOCAS = 40;
/** Las que salen del fondo y, abajo del agua, las motas que flotan alrededor de quien nada. */
export class Burbujas {
  readonly objeto = new THREE.Group();
  private malla: THREE.InstancedMesh;
  private motas: THREE.Points;
  private seg = 0;
  private cerca: readonly Vec3[] = [];
  private espera = 0;
  constructor(private bocas: readonly Vec3[]) {
    const entran = Math.min(BOCAS, bocas.length);
    this.malla = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: '#d6f6ff', transparent: true, opacity: 0.55, depthWrite: false }), Math.max(1, entran * 16));
    this.malla.frustumCulled = false;
    this.malla.count = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 180 * 3 }, () => Math.random() * 16), 3));
    this.motas = new THREE.Points(g, new THREE.PointsMaterial({ color: '#bfe9f0', size: 0.035, transparent: true, opacity: 0.4, depthWrite: false }));
    this.motas.frustumCulled = false;
    this.objeto.add(this.malla, this.motas);
  }
  actualizar(dt: number, [ox, oy, oz]: Readonly<Vec3>, abajo: boolean): void {
    this.seg += dt;
    let n = 0;
    giro.identity();
    if ((this.espera -= dt) <= 0) { this.espera = 0.7; const d = (b: Vec3) => Math.hypot(b[0] - ox, b[1] - oy, b[2] - oz); this.cerca = [...this.bocas].sort((a, b) => d(a) - d(b)).slice(0, BOCAS); this.malla.count = this.cerca.length * 16; }
    for (const [x, y, z] of this.cerca) for (let i = 0; i < 16; i++) {
      const u = (this.seg * 0.24 + i / 16) % 1, a = i * 2.4 + u * 7, r = 0.1 + u * 0.4;
      this.malla.setMatrixAt(n++, matriz.compose(aux.set(x + 0.5 + Math.cos(a) * r, y + 0.2 + u * SUBE, z + 0.5 + Math.sin(a) * r), giro, tam.setScalar(Math.min(1, (1 - u) * 6) * (0.045 + ((i * 7) % 5) * 0.022))));
    }
    this.malla.instanceMatrix.needsUpdate = true;
    this.motas.visible = abajo;
    if (!abajo) return;
    // Un cubo de motas que se repite: las que quedan atrás aparecen adelante.
    const p = this.motas.geometry.getAttribute('position') as THREE.BufferAttribute, vuelve = (v: number, o: number) => o + ((((v - o + 8) % 16) + 16) % 16) - 8;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, vuelve(p.getX(i) + Math.sin(this.seg * 0.4 + i) * dt * 0.12, ox), vuelve(p.getY(i) - dt * 0.06, oy), vuelve(p.getZ(i), oz));
    p.needsUpdate = true;
  }
  liberar(): void { this.malla.geometry.dispose(); (this.malla.material as THREE.Material).dispose(); this.motas.geometry.dispose(); (this.motas.material as THREE.Material).dispose(); }
}
/** ¿Hay burbujas para respirar en ese punto? */
export const respira = (bocas: readonly Vec3[], [x, y, z]: Readonly<Vec3>): boolean => bocas.some((b) => Math.hypot(b[0] + 0.5 - x, b[2] + 0.5 - z) < 1.3 && y > b[1] - 0.5 && y < b[1] + SUBE);
