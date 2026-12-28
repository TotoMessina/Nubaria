import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, unir, vuelta } from '../../render/piezas';
import type { Final } from './reglas';

const ROJO: Color = '#c9463d', ORO: Color = '#f0bf4c', ACERO: Color = '#d9dfe8', ALTO = 15, INCLINA = 0.13;
/** El color del hilo según cómo terminó. Descosido, el que queda es blanco: es de cualquiera. */
export const tonoDe = (f: Final | null): Color => (f === 'gobernar' ? ORO : f === 'descoser' ? '#f4efe4' : ROJO);
let hecha: THREE.BufferGeometry | null = null;
/** Clavada de punta, con el ojo arriba y tierra removida al pie. */
const aguja = () => (hecha ??= unir(
  pieza(torno([[0, ALTO - 1.9], [0.2, ALTO - 1.95], [0.3, ALTO - 2.4], [0.34, ALTO * 0.6], [0.26, ALTO * 0.25], [0.1, 0.2], [0.02, -0.8], [0, -0.8]], 28), ACERO, [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.62, 0.17, 12, 40), ACERO, [0, ALTO - 0.75, 0], [0.62, 1.9, 1]),
  ...vuelta(9, (c, s, a, i) => pieza(new THREE.DodecahedronGeometry(0.26 + (i % 3) * 0.07, 0), i % 2 ? '#8a6a48' : '#6f5338', [c * 0.62, 0.06, s * 0.62], [1, 0.6, 1], [a, a * 2, 0])),
));
const acero = materialModelo({ vertexColors: true, roughness: 0.3, metalness: 0.55 });
class Curva extends THREE.Curve<THREE.Vector3> {
  constructor(private f: (t: number) => readonly [number, number, number]) { super(); }
  override getPoint(t: number, a = new THREE.Vector3()): THREE.Vector3 { return a.set(...this.f(t)); }
}
type Malla = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
const hilo = (f: ConstructorParameters<typeof Curva>[0], tramos: number, grueso: number, color: Color): Malla => new THREE.Mesh(new THREE.TubeGeometry(new Curva(f), tramos, grueso, 7), new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.3), transparent: true }));

/** La aguja de la Costurera. Su hilo sube y se pierde en el cielo; en la asamblea, además, baja una hebra hasta cada señor. */
export class Aguja {
  readonly objeto = new THREE.Group();
  /** El ojo, en el mundo: de ahí salen las hebras. */
  readonly ojo: Vec3;
  private readonly sube: Malla;
  private hebras: { malla: Malla; va: THREE.Color; falta: number; suelta: boolean }[] = [];
  private readonly va = new THREE.Color();
  private t = 0;
  private cae: number;
  /** `llega`: cae del cielo en vez de estar clavada desde antes. */
  constructor(readonly pos: Readonly<Vec3>, f: Final | null, llega: boolean) {
    const x = Math.sin(INCLINA) * (ALTO - 0.75), y = Math.cos(INCLINA) * (ALTO - 0.75);
    this.ojo = [pos[0] + 0.5 + x, pos[1] + y, pos[2] + 0.5];
    const cuerpo = new THREE.Mesh(aguja(), acero);
    cuerpo.rotation.z = -INCLINA;
    this.sube = hilo((k) => [x + Math.sin(k * 7) * (0.4 + k * 5), y - 0.3 + k * 46, Math.cos(k * 7) * (0.4 + k * 5) - 0.4], 120, 0.13, tonoDe(f));
    this.objeto.add(cuerpo, this.sube);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.cae = llega ? 1 : 0;
    this.pintar(f);
  }
  pintar(f: Final | null): void { this.va.set(tonoDe(f)); }
  /** Tiende una hebra a cada mano. */
  tender(manos: readonly Readonly<Vec3>[], colores: readonly Color[]): void {
    this.guardar();
    const o: Vec3 = [this.ojo[0] - this.pos[0] - 0.5, this.ojo[1] - this.pos[1], this.ojo[2] - this.pos[2] - 0.5];
    this.hebras = manos.map((p, i) => {
      const a: Vec3 = [p[0] - this.pos[0] - 0.5, p[1] - this.pos[1], p[2] - this.pos[2] - 0.5];
      const malla = hilo((k) => [o[0] + (a[0] - o[0]) * k, o[1] + (a[1] - o[1]) * k - Math.sin(k * Math.PI) * 2.1, o[2] + (a[2] - o[2]) * k], 40, 0.045, colores[i]!);
      this.objeto.add(malla);
      return { malla, va: new THREE.Color(colores[i]), falta: 1, suelta: false };
    });
  }
  /** Lo que le pasa a esa hebra según lo que se esté haciendo. */
  tocar(i: number, f: Final): void { const h = this.hebras[i]; if (!h) return; h.va.set(tonoDe(f)); h.suelta = f === 'descoser'; }
  /** Saca las hebras. */
  guardar(): void { for (const { malla } of this.hebras) { malla.removeFromParent(); malla.geometry.dispose(); malla.material.dispose(); } this.hebras = []; }
  /** Devuelve true en el momento en que se clava. */
  actualizar(dt: number): boolean {
    this.t += dt;
    const s = 1 - Math.exp(-dt * 2.5), brilla = (m: THREE.MeshLambertMaterial, c: THREE.Color, k: number) => { m.color.lerp(c, s); m.emissive.copy(m.color).multiplyScalar(k); };
    brilla(this.sube.material, this.va, 0.32 + Math.sin(this.t * 1.6) * 0.1);
    this.sube.rotation.y = Math.sin(this.t * 0.35) * 0.05;
    for (const h of this.hebras) {
      brilla(h.malla.material, h.va, 0.4);
      // Suelta, se cae y se apaga.
      if (h.suelta && h.falta > 0) { h.falta = Math.max(0, h.falta - dt * 0.7); h.malla.material.opacity = h.falta; h.malla.position.y = -((1 - h.falta) ** 2) * 5; h.malla.visible = h.falta > 0; }
    }
    if (!this.cae) return false;
    this.cae = Math.max(0, this.cae - dt * 0.9);
    this.objeto.position.y = this.pos[1] + this.cae * 48;
    return !this.cae;
  }
  liberar(): void { this.guardar(); this.objeto.removeFromParent(); this.sube.geometry.dispose(); this.sube.material.dispose(); }
}

/** Un alfiletero con forma de tomate, una aguja enhebrada y tres alfileres. */
export const alfiletero = () => unir(
  pieza(torno([[0, 0.36], [0.06, 0.35], [0.2, 0.385], [0.31, 0.32], [0.345, 0.2], [0.29, 0.06], [0.17, 0], [0, 0]], 32), '#c23f38', [0, 0, 0]),
  ...vuelta(6, (c, s, a) => pieza(new THREE.TorusGeometry(0.19, 0.012, 6, 20, Math.PI), '#7d241f', [c * 0.16, 0.19, s * 0.16], [1, 0.98, 1], [0, -a, 0])),
  ...vuelta(5, (c, s, a) => pieza(new THREE.ConeGeometry(0.05, 0.2, 5), '#4f8a45', [c * 0.09, 0.38, s * 0.09], [1, 1, 0.4], [s * 1.4, -a, -c * 1.4])),
  pieza(new THREE.CylinderGeometry(0.016, 0.006, 0.62, 8), ACERO, [0.05, 0.62, 0], [1, 1, 1], [0, 0, -0.16]), pieza(new THREE.TorusGeometry(0.032, 0.01, 8, 18), ACERO, [0.105, 0.95, 0], [0.7, 1.5, 1]),
  pieza(new THREE.TubeGeometry(new Curva((k) => [0.1 + k * 0.26, 0.95 - k * 0.9 + Math.sin(k * 9) * 0.05, Math.sin(k * 6) * 0.1]), 40, 0.012, 6), ROJO, [0, 0, 0]),
  ...([['#e0b24a', -0.18, 0.1, 0.35], ['#4fa3c8', -0.1, -0.17, 0.5], ['#e8e2d2', 0.16, 0.18, -0.3]] as const).flatMap(([c, x, z, g]) => [pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6), ACERO, [x, 0.42, z], [1, 1, 1], [0, 0, g]), pieza(bola(0.032, 12), c, [x - Math.sin(g) * 0.13, 0.42 + Math.cos(g) * 0.13, z])]),
);
export const alfileteroChico = () => alfiletero().translate(0, -0.45, 0).scale(0.4, 0.4, 0.4);
