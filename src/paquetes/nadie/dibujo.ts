import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import type { Cruce } from './reglas';

type G = THREE.BufferGeometry;
const NEGRO: Color = '#17141a', ACERO: Color = '#dfe5ee', CREMA: Color = '#efe3c8';
const comun = materialModelo({ vertexColors: true, roughness: 0.8 }), metal = materialModelo({ vertexColors: true, roughness: 0.3, metalness: 0.5 }), cuerda = new THREE.MeshLambertMaterial({ color: NEGRO });
const hechas = new Map<string, G>(), una = (k: string, f: () => G): G => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };
const suave = (color: string, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Un hilo tirante entre dos puntos. */
export class Cabo {
  readonly objeto: THREE.Mesh;
  constructor(material: THREE.Material = cuerda, grueso = 1) { this.objeto = new THREE.Mesh(una(`cabo${grueso}`, () => new THREE.CylinderGeometry(0.02 * grueso, 0.02 * grueso, 1, 6).translate(0, 0.5, 0)), material); }
  tender(a: Readonly<Vec3>, b: Readonly<Vec3>): void { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length() || 1e-3; this.objeto.position.set(...(a as Tres)); this.objeto.scale.set(1, l, 1); this.objeto.quaternion.setFromUnitVectors(ARRIBA, v.divideScalar(l)); }
}

/** Dos agujas clavadas y un hilo entre las dos, con un moño rojo para que se vea. */
export const cruzado = (h: Cruce): THREE.Object3D => {
  const o = new THREE.Mesh(una('cruzado', () => unir(...[-1.45, 1.45].flatMap((x) => [pieza(new THREE.CylinderGeometry(0.035, 0.008, 0.72, 8), ACERO, [x, 0.3, 0], [1, 1, 1], [0, 0, x * -0.08]), pieza(new THREE.TorusGeometry(0.05, 0.016, 6, 14), ACERO, [x * 1.04, 0.7, 0], [0.7, 1.5, 1])]),
    pieza(tubo([[-1.45, 0.36, 0], [-0.7, 0.31, 0], [0, 0.3, 0], [0.7, 0.31, 0], [1.45, 0.36, 0]] as Tres[], 0.028, 1, 16, 6), NEGRO, [0, 0, 0]), ...[-1, 1].map((s) => pieza(bola(0.09, 10), '#d9463d', [s * 0.1, 0.33, 0], [1.2, 0.8, 0.4], [0, 0, s * 0.4])), pieza(bola(0.045, 8), '#a3302a', [0, 0.32, 0.02]))), comun);
  o.position.set(h.pos[0] + 0.5, h.pos[1], h.pos[2] + 0.5); o.rotation.y = h.dx ? Math.PI / 2 : 0;
  return o;
};

/** La aguja del duelo, larga como un brazo. Brilla cuando se la puede devolver. */
export class Aguja {
  readonly objeto = new THREE.Group();
  readonly cola = new Cabo(cuerda, 1.4);
  private readonly aro = new THREE.Mesh(una('aro-aguja', () => new THREE.TorusGeometry(0.42, 0.035, 8, 34)), suave('#ffd36b'));
  private readonly cuerpo = new THREE.Mesh(una('aguja-duelo', () => unir(pieza(torno([[0, -0.75], [0.012, -0.7], [0.05, -0.1], [0.06, 0.45], [0.045, 0.52], [0, 0.53]], 14), ACERO, [0, 0, 0]), pieza(new THREE.TorusGeometry(0.075, 0.028, 8, 20), ACERO, [0, 0.62, 0], [0.75, 1.6, 1]))), metal);
  private t = 0;
  constructor() { this.objeto.add(this.cuerpo, this.aro); }
  /** `rumbo`: hacia dónde apunta. `de`: de quién sale el hilo. */
  actualizar(dt: number, pos: Readonly<Vec3>, rumbo: Readonly<Vec3>, de: Readonly<Vec3>, cerca: boolean): void {
    this.t += dt;
    this.objeto.position.set(...(pos as Tres));
    const v = new THREE.Vector3(-rumbo[0], -rumbo[1], -rumbo[2]);
    if (v.lengthSq() > 1e-6) this.objeto.quaternion.setFromUnitVectors(ARRIBA, v.normalize());
    this.aro.visible = cerca; this.aro.rotation.x = Math.PI / 2; this.aro.scale.setScalar(1 + Math.sin(this.t * 18) * 0.12);
    this.cola.tender(de, pos);
  }
}

const LARGO = 5.2, ALTO = 2.7;
/** El borde del agujero: `a` va de 0 a 1, dando la vuelta. Es dentado, como tela mal descosida. */
const borde = (a: number): [z: number, y: number] => { const t = a * Math.PI * 2, d = 1 + Math.sin(a * 107) * 0.035 + Math.sin(a * 61) * 0.03; return [Math.cos(t) * (LARGO / 2) * d, Math.sin(t) * (ALTO / 2) * d * (1 - Math.abs(Math.cos(t)) ** 3 * 0.55)]; };
/** Un tajo en el aire, parado, por el que se ve el revés del mundo. */
export class Agujero {
  readonly objeto = new THREE.Group();
  private readonly tela = new THREE.Group();
  private t = 0;
  private abre = 1;
  constructor(c: Readonly<Vec3>) {
    const fondo = una('agujero', () => { const s = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const [z, y] = borde(i / 90); if (i) s.lineTo(z, y); else s.moveTo(z, y); } return new THREE.ShapeGeometry(s).rotateY(-Math.PI / 2); });
    this.tela.add(new THREE.Mesh(fondo, new THREE.MeshBasicMaterial({ color: '#0e0b16', side: THREE.DoubleSide, toneMapped: false })));
    // Del otro lado: los nudos y las hebras de todas las costuras, que se ven de los dos lados.
    const TONOS: Color[] = ['#e0b24a', '#d9463d', '#5ad0d8', '#8fbf5a', '#e58fc8', '#f4f1e8'];
    this.tela.add(new THREE.Mesh(una('reves', () => unir(...Array.from({ length: 13 }, (_, i) => { const z = Math.sin(i * 2.4) * 1.75, y = Math.cos(i * 3.7) * 0.72 * (1 - Math.abs(z) / 3); return [pieza(new THREE.TorusGeometry(0.07, 0.02, 6, 14), TONOS[i % 6]!, [0, y, z], [1.6, 1, 1], [i, i * 2, 0]), pieza(tubo([[0, y, z], [0.03, y - 0.12, z + 0.16], [-0.03, y - 0.05, z + 0.38]] as Tres[], 0.012, 0.6, 8, 5), TONOS[i % 6]!, [0, 0, 0])]; }).flat())), new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.tela.add(new THREE.Mesh(una('orilla', () => unir(pieza(tubo(Array.from({ length: 91 }, (_, i) => { const [z, y] = borde(i / 90); return [0, y, z] as Tres; }), 0.045, 1, 180, 6), CREMA, [0, 0, 0]),
      ...vuelta(26, (_c, _s, _a, i) => { const [z, y] = borde(i / 26), l = 0.18 + (i % 4) * 0.09; return pieza(tubo([[0, y, z], [(i % 3 - 1) * 0.06, y - l * 0.6, z * 1.02], [(i % 3 - 1) * 0.12, y - l, z * 1.05]] as Tres[], 0.014, 0.4, 6, 5), i % 3 ? CREMA : '#c9b48c', [0, 0, 0]); }))), comun));
    this.objeto.add(this.tela); this.objeto.position.set(c[0] + 0.5, c[1], c[2] + 0.5);
  }
  /** `abierto`: de 0, cerrado, a 1. */
  actualizar(dt: number, abierto: number): void {
    this.t += dt; this.abre += (abierto - this.abre) * Math.min(1, dt * 4);
    const k = Math.max(0.001, this.abre);
    this.tela.visible = k > 0.03; this.tela.scale.set(1, k * (1 + Math.sin(this.t * 1.4) * 0.025), 0.4 + k * 0.6); this.tela.position.y = 0.12 + (ALTO / 2 + 0.05) * k;
  }
}

/** Dónde va cada puntada: un aro en el piso, y uno más vivo en la que sigue. */
export class Puntadas {
  readonly objeto = new THREE.Group();
  private readonly aros: THREE.Mesh<G, THREE.MeshBasicMaterial>[];
  private readonly hebras: THREE.Mesh[];
  private readonly mano = new Cabo(suave('#ffffff', 1), 1.5);
  private t = 0;
  constructor(private l: readonly Vec3[], private colores: readonly Color[], van: number) {
    this.aros = l.map((p, i) => { const o = new THREE.Mesh(una('aro-puntada', () => new THREE.RingGeometry(0.2, 0.32, 26).rotateX(-Math.PI / 2)), suave(colores[i]!)); o.position.set(p[0], p[1] + 0.06, p[2]); return o; });
    // De un lado al otro, pasando por encima de la rotura.
    this.hebras = l.slice(1).map((b, i) => { const a = l[i]!, o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a).setY(a[1] + 0.05), new THREE.Vector3((a[0] + b[0]) / 2, a[1] + 0.5, (a[2] + b[2]) / 2), new THREE.Vector3(...b).setY(b[1] + 0.05)), 16, 0.045, 6), new THREE.MeshLambertMaterial({ color: colores[i]!, emissive: new THREE.Color(colores[i]!).multiplyScalar(0.25) })); return o; });
    this.objeto.add(...this.aros, ...this.hebras, this.mano.objeto);
    this.actualizar(0, van, null);
  }
  actualizar(dt: number, van: number, u: Readonly<Vec3> | null): void {
    this.t += dt;
    this.aros.forEach((o, i) => { o.visible = van < this.l.length; o.material.opacity = i < van ? 0.25 : i === van ? 1 : 0.35; o.scale.setScalar(i === van ? 1.5 + Math.sin(this.t * 6) * 0.2 : 1); });
    this.hebras.forEach((o, i) => { o.visible = i + 1 < van; });
    const p = van > 0 && van < this.l.length ? this.l[van - 1] : undefined;
    this.mano.objeto.visible = !!p && !!u;
    if (p && u) { (this.mano.objeto.material as THREE.MeshBasicMaterial).color.set(this.colores[van - 1]!); this.mano.tender([p[0], p[1] + 0.05, p[2]], [u[0], u[1] + 0.8, u[2]]); }
  }
  liberar(): void { for (const o of this.hebras) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } for (const o of this.aros) o.material.dispose(); (this.mano.objeto.material as THREE.Material).dispose(); }
}
/** Lo que queda cuando se cerró: la costura, en el suelo. */
export const cicatriz = (l: readonly Vec3[], colores: readonly Color[]): Puntadas => new Puntadas(l, colores, l.length);

/** Un bastidor con un pedacito de cada dominio. */
export const bastidor = (): G => { const T: Color[] = ['#e0b24a', '#d9463d', '#4fa3c8', '#5f8f5a', '#8a5fa0', '#e58fc8', '#f4f1e8', '#d8773a']; return unir(
  pieza(new THREE.TorusGeometry(0.3, 0.028, 8, 40), '#b98a52', [0, 0.36, 0], [1, 1, 1], [-0.22, 0, 0]), pieza(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 10), '#d0a052', [0, 0.67, -0.07]),
  ...vuelta(8, (_c, _s, a, i) => pieza(new THREE.CylinderGeometry(0.285, 0.285, 0.012, 6, 1, false, a, Math.PI / 4 + 0.01).rotateX(Math.PI / 2), T[i]!, [0, 0.36, 0], [1, 1, 1], [-0.22, 0, 0])),
  ...vuelta(8, (c, s, a) => pieza(new THREE.BoxGeometry(0.2, 0.014, 0.012), NEGRO, [c * 0.15, 0.36 + s * 0.15 * 0.975, 0.02 - s * 0.034], [1, 1, 1], [-0.22, 0, a])),
  ...[-1, 1].map((s) => pieza(new THREE.CylinderGeometry(0.02, 0.026, 0.42, 8), '#8a6238', [s * 0.2, 0.16, -0.1], [1, 1, 1], [0.5, 0, s * 0.12]))); };
/** Una tijera negra, parada de punta en un carretel. */
export const tijera = (): G => unir(
  pieza(torno([[0, 0.24], [0.17, 0.24], [0.17, 0.2], [0.1, 0.18], [0.1, 0.06], [0.17, 0.04], [0.17, 0], [0, 0]], 24), '#b98a52', [0, 0, 0]), ...[0, 1, 2, 3].map((k) => pieza(new THREE.TorusGeometry(0.102, 0.014, 6, 24), '#8f8a94', [0, 0.08 + k * 0.026, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  ...[-1, 1].flatMap((s) => [pieza(new THREE.BoxGeometry(0.035, 0.34, 0.012), ACERO, [s * 0.022, 0.38, s * 0.008], [1, 1, 1], [0, 0, s * 0.14]), pieza(tubo([[0, 0.5, 0], [s * 0.05, 0.6, 0]] as Tres[], 0.018, 1, 4, 7), '#2a2630', [0, 0, s * 0.008]), pieza(new THREE.TorusGeometry(0.075, 0.02, 8, 22), '#2a2630', [s * 0.1, 0.68, s * 0.008], [0.85, 1.15, 1], [0, 0, -s * 0.35])]), pieza(bola(0.02, 8), '#d0a052', [0, 0.5, 0.014]));
