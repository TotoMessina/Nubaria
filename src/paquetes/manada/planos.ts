import * as THREE from 'three';
import { crearAzar } from '../../motor/azar';
import { piel } from '../../render/animales';
import { como } from '../../render/materias';
import { type Tres, tubo, unir } from '../../render/piezas';
import { Bestia, type G } from './cuadrupedo';
import type { Garabato, Nube } from './logicas';

/* ---------- El perro dibujado ---------- */
type P2 = [x: number, y: number];
const TINTA = como('seda', '#17161b'), PAPEL = como('algodon', '#fbf9f2');
/** Contornos del dibujo, de perfil: cuerpo con cabeza, y cada pata. */
const CONTORNO: P2[] = [[-0.3, 0.3], [-0.33, 0.4], [-0.26, 0.46], [-0.05, 0.45], [0.1, 0.47], [0.15, 0.56], [0.13, 0.66], [0.17, 0.75], [0.27, 0.77], [0.35, 0.7], [0.45, 0.67], [0.47, 0.6], [0.41, 0.56], [0.31, 0.56], [0.27, 0.47], [0.24, 0.34], [0.14, 0.28], [-0.12, 0.27]];
const OREJA: P2[] = [[0.17, 0.74], [0.09, 0.7], [0.07, 0.58], [0.12, 0.54], [0.18, 0.62]];
/** El dibujo está sobre x e y; el animal mira a +z. */
const parar = (g: G): G => g.rotateY(-Math.PI / 2);
export class FiguraGarabato extends Bestia<Garabato> {
  /** Dos dibujos casi iguales, que se turnan: así la línea tiembla como en los dibujitos. */
  private hojas: THREE.Group[];
  constructor() {
    super('perro-dibujado');
    this.hojas = [0, 1].map((n) => {
      const g = new THREE.Group(), azar = crearAzar(77 + n * 13), t = (p: P2, k = 0.009): P2 => [p[0] + (azar() - 0.5) * k * 2, p[1] + (azar() - 0.5) * k * 2];
      const linea = (l: readonly P2[], r: number, z: number, cierra = false): G => piel(tubo([...l, ...(cierra ? [l[0]!] : [])].map((p): Tres => [...t(p), z]), r, 1, l.length * 5, 4), TINTA, 0);
      const relleno = (l: readonly P2[], z: number): G => { const c = new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), true).getPoints(48); return piel(new THREE.ShapeGeometry(new THREE.Shape(c.map((q) => new THREE.Vector2(q.x, q.y)))).translate(0, 0, z), PAPEL, 0.02); };
      this.torso.add(g);
      this.pieza(`hoja${n}`, () => parar(unir(
        relleno(CONTORNO, 0), linea(CONTORNO, 0.009, 0, true), ...[0.006, -0.006].flatMap((z) => [relleno(OREJA, z), linea(OREJA, 0.0075, z, true),
          // El ojo, la nariz, la sonrisa y unos rayones en el lomo.
          piel(new THREE.CircleGeometry(0.021, 12).translate(0.29 + (azar() - 0.5) * 0.006, 0.69, z), TINTA, 0), piel(new THREE.CircleGeometry(0.026, 12).scale(1.15, 0.85, 1).translate(0.45, 0.655, z * 1.3), TINTA, 0), linea([[0.41, 0.6], [0.36, 0.585], [0.31, 0.61]], 0.006, z),
          linea([[-0.24, 0.43], [-0.19, 0.36], [-0.17, 0.43], [-0.12, 0.35], [-0.1, 0.42], [-0.05, 0.36]], 0.005, z)]),
      )), [0, 0, 0], g);
      return g;
    });
    this.patas = [[0.19, 1], [0.15, -1], [-0.21, 1], [-0.25, -1]].map(([x, k]) => this.pieza('pata', () => { const l: P2[] = [[-0.03, 0.05], [-0.032, -0.2], [-0.03, -0.27], [0.055, -0.27], [0.05, -0.23], [0.02, -0.2], [0.03, 0.05]]; return parar(unir(piel(new THREE.ShapeGeometry(new THREE.Shape(l.map(([a, b]) => new THREE.Vector2(a, b)))), PAPEL, 0.02), piel(tubo(l.map(([a, b]): Tres => [a, b, 0]), 0.0085, 1, 34, 4), TINTA, 0))); }, [k! * 0.004, 0.28, x!]));
    this.cola = this.pieza('cola', () => parar(piel(tubo([[0, 0, 0], [-0.07, 0.05, 0], [-0.06, 0.13, 0], [-0.13, 0.17, 0], [-0.15, 0.25, 0]], 0.0095, 0.7, 26, 4), TINTA, 0)), [0, 0.42, -0.31]);
  }
  protected posar(l: Garabato, v: number): void {
    const s = this.seg, n = Math.floor(s * 5) % 2;
    this.hojas.forEach((h, i) => { h.visible = i === n; });
    // Todo va de a saltitos, como si faltaran cuadros.
    const t = Math.floor(s * 12) / 12, canto = l.animo === 'canto', feliz = l.animo === 'contento';
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(t * (canto ? 7 : 10) + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.6, v * (canto ? 0.25 : 0.5)); });
    this.torso.position.y = canto ? 0.03 + Math.abs(Math.sin(t * 7)) * 0.02 : feliz ? Math.abs(Math.sin(t * 6)) * 0.05 : 0;
    this.torso.rotation.x = feliz ? Math.sin(t * 6) * 0.06 : 0;
    this.cola!.rotation.x = feliz ? Math.sin(t * 20) * 0.5 : Math.sin(t * 2) * 0.12;
  }
}

/* ---------- Mariposas de luz ---------- */
const CUANTAS = 9, o = new THREE.Object3D(), TONOS = ['#ff8ae0', '#7ae6ff', '#c79bff', '#fff0a0'];
export class FiguraNube extends Bestia<Nube> {
  private alas: THREE.InstancedMesh;
  private ellas = Array.from({ length: CUANTAS }, (_, i) => ({ f: i * 2.4, v: 0.7 + (i % 4) * 0.16, h: (i * 0.37) % 1, t: 1.15 + (i % 3) * 0.25 }));
  constructor() {
    super('mariposa-luz');
    const pos: number[] = [], col: number[] = [], punto = (p: P2, y: number, c: number) => { pos.push(p[0], y, p[1]); col.push(c, c, c); };
    /** Un ala: clara en el medio, con el borde oscuro y una mancha cerca de la punta. */
    const ala = (l: P2[], mancha: P2, r: number): void => {
      const c = new THREE.CatmullRomCurve3(l.map(([x, z]) => new THREE.Vector3(x, 0, z)), true).getPoints(22).slice(0, -1).map((q): P2 => [q.x, q.z]);
      const m: P2 = [c.reduce((s, q) => s + q[0], 0) / c.length, c.reduce((s, q) => s + q[1], 0) / c.length], d = c.map(([x, z]): P2 => [m[0] + (x - m[0]) * 0.8, m[1] + (z - m[1]) * 0.8]);
      c.forEach((p, i) => { const j = (i + 1) % c.length, q = c[j]!, a = d[i]!, b = d[j]!; punto(m, 0, 1.15); punto(a, 0, 0.8); punto(b, 0, 0.8); for (const v of [a, p, q, a, q, b]) punto(v, 0, 0.14); });
      for (const y of [0.0015, -0.0015]) for (let i = 0; i < 8; i++) { const o = (k: number): P2 => [mancha[0] + Math.cos(k * Math.PI / 4) * r, mancha[1] + Math.sin(k * Math.PI / 4) * r]; punto(mancha, y, 1.9); punto(o(i), y, 1.5); punto(o(i + 1), y, 1.5); }
    };
    ala([[0.004, 0.005], [0.045, 0.075], [0.115, 0.105], [0.138, 0.075], [0.1, 0.02], [0.04, -0.002]], [0.105, 0.078], 0.011);
    ala([[0.004, -0.004], [0.055, 0.004], [0.095, -0.03], [0.082, -0.078], [0.045, -0.085], [0.018, -0.045]], [0.066, -0.052], 0.013);
    // Medio cuerpo en cada ala: juntas hacen el entero, con sus antenas.
    for (const y of [0.006, -0.006]) { const p: P2[] = [[0, 0.05], [0.007, 0.035], [0.008, 0], [0.005, -0.045], [0, -0.06]]; for (let i = 1; i < 4; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) punto(q, q[0] ? 0 : y, 0.1); }
    for (const q of [[0, 0.045], [0.003, 0.045], [0.026, 0.092]] as P2[]) punto(q, 0.004, 0.12);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    // Un material que ya brilla solo: de noche se ven desde lejos.
    this.alas = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }), CUANTAS * 2);
    this.alas.frustumCulled = false;
    this.ellas.forEach((_, i) => { const c = new THREE.Color(TONOS[i % TONOS.length]); this.alas.setColorAt(i * 2, c); this.alas.setColorAt(i * 2 + 1, c); });
    this.torso.add(this.alas);
    this.volar(1.2, 0);
  }
  private volar(radio: number, junta: number): void {
    const s = this.seg;
    this.ellas.forEach((e, i) => {
      const a = e.f + s * e.v * (0.7 + junta * 0.5), r = radio * (0.8 + 0.2 * Math.sin(e.f * 3 + s * 0.5)), y = 0.7 + e.h * (1.1 + radio * 0.25) + Math.sin(s * 1.9 + e.f) * 0.2, golpe = 0.25 + Math.abs(Math.sin(s * (9 + e.v * 4) + e.f)) * 1.15;
      for (const k of [0, 1]) { o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.set(0, -a, 0); o.rotateZ(k ? Math.PI - golpe : golpe); o.scale.set(e.t, k ? -e.t : e.t, e.t); o.updateMatrix(); this.alas.setMatrixAt(i * 2 + k, o.matrix); }
    });
    this.alas.instanceMatrix.needsUpdate = true;
  }
  protected posar(l: Nube): void { this.objeto.rotation.y = 0; this.volar(l.radio, l.nivel); }
}
