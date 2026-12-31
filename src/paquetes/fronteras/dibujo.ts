import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import type { Oficio } from './tropas';
import { bola, pieza, tubo, unir, vuelta, type Tres } from '../../render/piezas';

const CREMA: Color = '#efe4cc', MADERA: Color = '#7a5638', HILO: Color = '#c9463d', NADIE: Color = '#b9b2a6';
const ALTO = 4.3, material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
const hechas = new Map<string, THREE.BufferGeometry>();
const de = (k: string, f: () => THREE.BufferGeometry) => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };
/** El palo, con su base de piedras y un nudo de hilo. */
const palo = () => unir(
  pieza(new THREE.CylinderGeometry(0.05, 0.075, ALTO, 10), MADERA, [0, ALTO / 2, 0]), pieza(bola(0.11, 12), '#e0b24a', [0, ALTO + 0.06, 0]),
  ...vuelta(7, (c, s, a, i) => pieza(new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.03, 0), i % 2 ? '#8f8b86' : '#a39d95', [c * 0.27, 0.09, s * 0.27], [1, 0.75, 1], [a, a * 2, 0])),
  ...[0, 1, 2].map((k) => pieza(new THREE.TorusGeometry(0.075, 0.02, 6, 14), HILO, [0, 1.15 + k * 0.045, 0], [1, 1, 1], [Math.PI / 2 + (k - 1) * 0.12, 0, 0])),
);
/** La tela, colgada del palo hacia +x, con dos puntas. */
const tela = () => paño(14, 22, (u, v) => [0.06 + v * (1.75 - 0.42 * (1 - Math.abs(u - 0.5) * 2) * v), ALTO - 0.15 - u * 1.15, 0]);
const aro = new THREE.RingGeometry(3.15, 3.4, 56).rotateX(-Math.PI / 2);

/** Un pendón para tomar: la tela y el aro del piso toman el color de quien lo tiene. */
export class Pendon {
  readonly objeto = new THREE.Group();
  private readonly tela: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly aro: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly quieta: Float32Array;
  private readonly va = new THREE.Color();
  private t = Math.random() * 9;
  constructor(private j: Juego, readonly pos: Readonly<Vec3>, private colores: readonly [Color, Color], conAro = true) {
    this.tela = new THREE.Mesh(tela(), new THREE.MeshLambertMaterial({ color: NADIE, side: THREE.DoubleSide }));
    this.quieta = Float32Array.from(this.tela.geometry.getAttribute('position').array);
    this.aro = new THREE.Mesh(aro, new THREE.MeshBasicMaterial({ color: NADIE, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    this.aro.position.y = 0.06; this.aro.visible = conAro;
    this.objeto.add(new THREE.Mesh(de('palo', palo), material), this.tela, this.aro);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    j.render.objetos.add(this.objeto);
  }
  /** `k` va de −1 a 1. Cuanto más tomado está, más arriba va la tela. */
  actualizar(k: number, dt: number): void {
    this.t += dt;
    const p = this.tela.geometry.getAttribute('position') as THREE.BufferAttribute, q = this.quieta;
    for (let i = 0; i < p.count; i++) { const x = q[i * 3]!; p.setZ(i, Math.sin(x * 3.4 - this.t * 4.2 + q[i * 3 + 1]! * 0.8) * 0.13 * Math.min(1, x)); }
    p.needsUpdate = true;
    this.tela.geometry.computeVertexNormals();
    this.va.set(NADIE).lerp(new THREE.Color(this.colores[k < 0 ? 0 : 1]), Math.min(1, Math.abs(k) * 1.15));
    const s = 1 - Math.exp(-dt * 6);
    this.tela.material.color.lerp(this.va, s); this.aro.material.color.lerp(this.va, s);
    this.tela.position.y += ((Math.abs(k) - 1) * 1.7 - this.tela.position.y) * s;
  }
  liberar(): void { this.j.render.objetos.remove(this.objeto); this.tela.geometry.dispose(); this.tela.material.dispose(); this.aro.material.dispose(); }
}

/** Una carpa redonda a rayas, con la entrada hacia +z y un banderín. */
const carpa = (color: Color) => {
  const raya = (x: number, z: number) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 16) % 2 ? color : CREMA), R = 1.45;
  return unir(
    // La pared deja un hueco para entrar.
    piel(paño(6, 60, (u, v) => { const a = Math.PI / 2 + 0.36 + v * (Math.PI * 2 - 0.72), r = R + u * 0.12 + Math.sin(a * 16) * 0.018; return [Math.cos(a) * r, 1.5 - u * 1.5, Math.sin(a) * r]; }), (x, _y, z) => raya(x, z), 0.05),
    piel(paño(14, 64, (u, v) => { const a = v * Math.PI * 2, r = 0.05 + (R + 0.18) * u ** 1.25; return [Math.cos(a) * r, 2.75 - u * 1.25 - (u > 0.98 ? 0.02 : 0), Math.sin(a) * r]; }), (x, _y, z) => raya(x, z), 0.05),
    ...vuelta(16, (c, s, _a, i) => pieza(bola(0.075, 8), i % 2 ? color : CREMA, [c * (R + 0.2), 1.43, s * (R + 0.2)], [1, 1.35, 1])),
    pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), MADERA, [0, 3.05, 0]), piel(paño(4, 8, (u, v) => [v * 0.6, 3.4 - u * 0.34 * (1 - v * 0.75) - v * 0.05, Math.sin(v * 5) * 0.05]), () => color, 0.05),
    ...[0.5, 2.1, 3.6, 5.2].map((a) => pieza(tubo([[Math.cos(a) * 1.62, 1.45, Math.sin(a) * 1.62], [Math.cos(a) * 2.25, 0.02, Math.sin(a) * 2.25]] as Tres[], 0.014), '#d8c9a8', [0, 0, 0])),
  );
};
export class Carpa {
  private readonly malla: THREE.Mesh;
  /** `mira` es para dónde queda la entrada. */
  constructor(private j: Juego, pos: Readonly<Vec3>, mira: Readonly<Vec3>, color: Color) {
    this.malla = new THREE.Mesh(de(`carpa${color}`, () => carpa(color)), material);
    this.malla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.malla.rotation.y = Math.atan2(mira[0] - pos[0], mira[2] - pos[2]);
    j.render.objetos.add(this.malla);
  }
  liberar(): void { this.j.render.objetos.remove(this.malla); }
}
/** Una columna de anillos apilados con volumen, para lo blando. */
const cojin = (color: Color, x: number, y: number, r: number, l: number) => pieza(new THREE.CapsuleGeometry(r, l, 6, 14), color, [x, y, 0]);
const mango = (h: number) => pieza(new THREE.CylinderGeometry(0.026, 0.03, h, 8), MADERA, [0, h / 2 - 0.06, 0]);
const anillo = (color: Color, r: number, y: number) => pieza(new THREE.TorusGeometry(r, 0.017, 6, 16), color, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
const EN_MANO: Record<Exclude<Oficio, 'comun'>, (color: Color) => THREE.BufferGeometry> = {
  // Un escudo redondo y mullido, con borde y botón.
  escudo: (c) => unir(pieza(bola(0.36, 20), c, [0, 0.16, 0.1], [1, 1.12, 0.24]), pieza(new THREE.TorusGeometry(0.36, 0.045, 8, 28), CREMA, [0, 0.16, 0.1], [1, 1.12, 1]), pieza(bola(0.09, 12), '#e0b24a', [0, 0.16, 0.19], [1, 1, 0.7]), ...vuelta(8, (a, b) => pieza(bola(0.028, 8), '#e0b24a', [a * 0.27, 0.16 + b * 0.3, 0.16]))),
  // Un tubo de lanzar, con la boca acolchada y un almohadón asomado.
  tira: (c) => unir(pieza(new THREE.CylinderGeometry(0.1, 0.085, 0.62, 14), MADERA, [0, 0.3, 0]), anillo(c, 0.1, 0.12), anillo(c, 0.105, 0.36), pieza(new THREE.TorusGeometry(0.11, 0.035, 8, 18), c, [0, 0.61, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(bola(0.085, 12), CREMA, [0, 0.64, 0], [1, 0.8, 1])),
  veloz: (c) => unir(mango(0.4), cojin(c, 0, 0.5, 0.05, 0.3), anillo(CREMA, 0.052, 0.42), anillo(CREMA, 0.052, 0.58)),
  // Un palo con un cascabel grande en la punta.
  aturde: (c) => unir(mango(0.7), pieza(bola(0.14, 16), '#e0b24a', [0, 0.78, 0]), pieza(new THREE.TorusGeometry(0.142, 0.02, 6, 20), c, [0, 0.78, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.BoxGeometry(0.2, 0.025, 0.05), '#4a3324', [0, 0.7, 0.09])),
  maza: (c) => unir(mango(0.86), pieza(new THREE.CapsuleGeometry(0.18, 0.34, 8, 16), CREMA, [0, 0.94, 0], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.13, 0.13].map((x) => pieza(new THREE.TorusGeometry(0.183, 0.024, 6, 18), c, [x, 0.94, 0], [1, 1, 1], [0, Math.PI / 2, 0]))),
  // Un banderín alto, que se ve entre la gente.
  alienta: (c) => unir(mango(1.7), pieza(bola(0.05, 10), '#e0b24a', [0, 1.66, 0]), piel(paño(8, 14, (u, v) => [0.03 + v * 0.72 * (1 - Math.abs(u - 0.5) * 0.9 * v), 1.58 - u * 0.5, Math.sin(v * 6) * 0.05]), (x) => (Math.floor(x * 7) % 2 ? CREMA : c), 0.05), ...[0.2, 0.32].map((y) => anillo(c, 0.032, y))),
};
/** Lo que lleva en la mano cada oficio, con los colores de su lado. */
export const arma = (o: Oficio, color: Color): THREE.Mesh => (o === 'comun' ? almohadon(color) : new THREE.Mesh(de(`${o}${color}`, () => EN_MANO[o](color)), material));

/** Un almohadón que va por el aire, de donde lo tiran a donde apuntaron. */
export class Volador {
  private readonly malla: THREE.Mesh;
  private t = 0;
  private readonly dura: number;
  constructor(private j: Juego, private a: Readonly<Vec3>, private b: Readonly<Vec3>, color: Color, private llega: () => void) {
    this.dura = 0.18 + Math.hypot(b[0] - a[0], b[2] - a[2]) / 13;
    this.malla = new THREE.Mesh(de(`bala${color}`, () => unir(pieza(bola(0.17, 14), CREMA, [0, 0, 0], [1.25, 0.7, 1]), pieza(new THREE.TorusGeometry(0.17, 0.022, 6, 20), color, [0, 0, 0], [1.25, 1, 1], [Math.PI / 2, 0, 0]))), material);
    this.actualizar(0);
    j.render.objetos.add(this.malla);
  }
  /** Devuelve false cuando ya cayó. */
  actualizar(dt: number): boolean {
    this.t += dt;
    const { a, b, malla: m } = this, k = Math.min(1, this.t / this.dura);
    m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + 1.3 + (b[1] - a[1] - 0.4) * k + Math.sin(k * Math.PI) * 1.1, a[2] + (b[2] - a[2]) * k);
    m.rotation.set(this.t * 9, this.t * 5, 0);
    if (k < 1) return true;
    this.llega(); this.liberar();
    return false;
  }
  liberar(): void { this.j.render.objetos.remove(this.malla); }
}

/** Algo grande y quieto del campo. */
class Cosa {
  readonly malla: THREE.Mesh;
  constructor(private j: Juego, g: THREE.BufferGeometry, pos: Readonly<Vec3>, rumbo = 0) { this.malla = new THREE.Mesh(g, material); this.malla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5); this.malla.rotation.y = rumbo; j.render.objetos.add(this.malla); }
  liberar(): void { this.j.render.objetos.remove(this.malla); }
}
/** Bolsas de lana apiladas, con dos estacas y un pañuelo del color de quien defiende. */
const parapeto = (color: Color) => unir(
  ...[[-0.72, 0.24], [0, 0.24], [0.72, 0.24], [-0.36, 0.64], [0.36, 0.64], [0, 1.02]].map(([x, y], i) => pieza(new THREE.CapsuleGeometry(0.23, 0.36, 6, 14), i % 2 ? '#d9c9a4' : '#cbb98f', [x!, y!, (i % 3 - 1) * 0.03], [1, 0.95, 1.15], [0, 0.06 * (i % 3 - 1), Math.PI / 2])),
  ...[-1.12, 1.12].map((x) => pieza(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 9), MADERA, [x, 0.65, 0], [1, 1, 1], [0, 0, x * 0.06])),
  piel(paño(6, 14, (u, v) => [(v - 0.5) * 2.1, 0.98 - u * 0.26 - Math.sin(v * Math.PI) * 0.12, 0.33 + Math.sin(v * 9) * 0.03]), () => color, 0.05),
);
export class Parapeto extends Cosa {
  constructor(j: Juego, pos: Readonly<Vec3>, rumbo: number, color: Color) { super(j, de(`parapeto${color}`, () => parapeto(color)), pos, rumbo); }
  /** De 0 a 1: cuánto le queda. Caído, queda desparramado. */
  poner(k: number): void { this.malla.scale.set(1, k > 0 ? 0.55 + k * 0.45 : 0.16, k > 0 ? 1 : 1.5); }
}
/** La puerta de honor: dos torrecitas de madera, un cartel y dos hojas. Sin muralla: por tratado, sólo vale entrar por la puerta. */
const torres = (color: Color) => unir(
  ...[-1.75, 1.75].flatMap((x) => [
    pieza(new THREE.CylinderGeometry(0.34, 0.42, 3.1, 14), '#8a6440', [x, 1.55, 0]), ...[0.5, 1.5, 2.5].map((y) => pieza(new THREE.TorusGeometry(0.4 - y * 0.015, 0.045, 8, 22), '#5f4329', [x, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
    pieza(new THREE.ConeGeometry(0.58, 0.85, 16), color, [x, 3.5, 0]), pieza(bola(0.09, 10), '#e0b24a', [x, 3.97, 0]),
  ]),
  pieza(new THREE.BoxGeometry(3.2, 0.3, 0.28), '#7a5638', [0, 2.85, 0]), pieza(new THREE.BoxGeometry(1.5, 0.5, 0.1), CREMA, [0, 2.85, -0.17]), pieza(new THREE.BoxGeometry(1.2, 0.09, 0.03), color, [0, 2.85, -0.23]),
  ...[-2.6, 2.6].flatMap((x) => [0, 0.42].map((d) => pieza(new THREE.CylinderGeometry(0.02, 0.1, 1.25, 8), '#8a6440', [x + d * Math.sign(x), 0.62, 0], [1, 1, 1], [0, 0, Math.sign(x) * -0.12]))),
);
const hoja = () => unir(...[0, 1, 2, 3].map((i) => pieza(new THREE.BoxGeometry(0.33, 2.55, 0.13), i % 2 ? '#94693f' : '#835a35', [0.18 + i * 0.34, 1.29, 0])), ...[0.6, 1.9].map((y) => pieza(new THREE.BoxGeometry(1.34, 0.17, 0.17), '#5f4329', [0.68, y, 0])), pieza(new THREE.TorusGeometry(0.1, 0.025, 6, 16), '#e0b24a', [1.16, 1.25, -0.11]));
export class Puerta extends Cosa {
  private readonly hojas: THREE.Mesh[];
  private k = 0;
  private tiembla = 0;
  abierta = false;
  constructor(j: Juego, pos: Readonly<Vec3>, rumbo: number, color: Color) {
    super(j, de(`torres${color}`, () => torres(color)), pos, rumbo);
    this.hojas = [-1, 1].map((l) => { const m = new THREE.Mesh(de('hoja', hoja), material); m.position.x = l * 1.38; m.scale.x = -l; m.material = material; this.malla.add(m); return m; });
  }
  golpe(): void { this.tiembla = 0.35; }
  actualizar(dt: number): void {
    this.tiembla = Math.max(0, this.tiembla - dt);
    this.k += ((this.abierta ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 4));
    this.hojas.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * (this.k * 1.75 + Math.sin(this.tiembla * 50) * this.tiembla * 0.25); });
  }
}
/** Un ariete con ruedas, techito a rayas y un almohadón enorme en la punta. Avanza hacia +z. */
const carro = (color: Color) => unir(
  ...[-0.55, 0.55].map((x) => pieza(new THREE.BoxGeometry(0.14, 0.16, 2.6), MADERA, [x, 0.52, 0])), ...[-0.9, 0, 0.9].map((z) => pieza(new THREE.BoxGeometry(1.2, 0.12, 0.14), '#5f4329', [0, 0.52, z])),
  ...[-0.8, 0.8].flatMap((z) => [-0.55, 0.55].map((x) => pieza(new THREE.CylinderGeometry(0.045, 0.055, 1.35, 8), MADERA, [x, 1.15, z]))),
  piel(paño(10, 12, (u, v) => { const a = (u - 0.5) * Math.PI * 0.86; return [Math.sin(a) * 0.95, 1.55 + Math.cos(a) * 0.55, (v - 0.5) * 2.4]; }), (_x, _y, z) => (Math.floor((z + 9) * 2.6) % 2 ? color : CREMA), 0.06),
);
const rueda = () => unir(pieza(new THREE.CylinderGeometry(0.4, 0.4, 0.13, 20), '#6b4a2e', [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), pieza(new THREE.TorusGeometry(0.4, 0.05, 8, 24), '#4a3324', [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]), pieza(bola(0.1, 10), '#e0b24a', [0, 0, 0], [1.2, 1, 1]));
const tronco = (color: Color) => unir(pieza(new THREE.CylinderGeometry(0.17, 0.2, 2.5, 14), '#8a6440', [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(bola(0.36, 18), CREMA, [0, 0, 1.38], [1, 1, 0.75]), pieza(new THREE.TorusGeometry(0.33, 0.045, 8, 22), color, [0, 0, 1.24]), ...[-0.7, 0.5].map((z) => pieza(new THREE.TorusGeometry(0.2, 0.03, 6, 18), HILO, [0, 0, z])));
export class Ariete extends Cosa {
  private readonly ruedas: THREE.Mesh[];
  private readonly tronco: THREE.Mesh;
  private pega = 0;
  constructor(j: Juego, pos: Readonly<Vec3>, color: Color) {
    super(j, de(`carro${color}`, () => carro(color)), pos);
    this.ruedas = [[-0.72, -0.85], [0.72, -0.85], [-0.72, 0.85], [0.72, 0.85]].map(([x, z]) => { const m = new THREE.Mesh(de('rueda', rueda), material); m.position.set(x!, 0.42, z!); this.malla.add(m); return m; });
    this.tronco = new THREE.Mesh(de(`tronco${color}`, () => tronco(color)), material);
    this.tronco.position.y = 1.02; this.malla.add(this.tronco);
  }
  golpe(): void { this.pega = 0.5; }
  /** `metros`: lo que rodó desde que salió. */
  poner(p: Readonly<Vec3>, rumbo: number, metros: number, dt: number): void {
    const m = this.malla, s = 1 - Math.exp(-dt * 5);
    m.position.set(p[0], m.position.y + (p[1] - m.position.y) * s, p[2]);
    m.rotation.y += Math.atan2(Math.sin(rumbo - m.rotation.y), Math.cos(rumbo - m.rotation.y)) * s;
    for (const r of this.ruedas) r.rotation.x = metros / 0.4;
    this.pega = Math.max(0, this.pega - dt);
    this.tronco.position.z = Math.sin((this.pega / 0.5) * Math.PI) * 0.55 - (this.pega > 0 ? 0 : Math.sin(metros * 3) * 0.06);
  }
}
const vara = (color: Color) => unir(pieza(new THREE.CylinderGeometry(0.026, 0.03, 0.72, 8), MADERA, [0, 0.3, 0]), pieza(new THREE.CapsuleGeometry(0.085, 0.2, 5, 12), CREMA, [0, 0.76, 0]), ...[0.68, 0.84].map((y) => pieza(new THREE.TorusGeometry(0.088, 0.017, 6, 16), color, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])));
/** Un garrote de almohadón, con los colores de cada lado. */
export const almohadon = (color: Color): THREE.Mesh => new THREE.Mesh(de(`vara${color}`, () => vara(color)), material);
