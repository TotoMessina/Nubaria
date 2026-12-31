import * as THREE from 'three';
import { en, esfera, lomo, miembro, par, piel, type Corte, type Tono } from '../../render/animales';
import { Manto, ojazo, orejota, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { como, completar } from '../../render/materias';
import { unir, type Tres } from '../../render/piezas';
import { acercar, Figura, vivo } from '../fauna/figura';
import type { Vivo } from './vivo';

export type G = THREE.BufferGeometry;
export type Punto = [x: number, y: number, z: number, r: number];
export const suave = (g: G): G => completar(g, 'pelaje');
type Pelo = (x: number, y: number, z: number, n: number) => string;
/** Pelaje corto sobre un cuerpo. */
export const mechones = (cortes: Corte[], filas: number, porFila: number, largo: number, tono: Pelo, contraste = 0.3): G =>
  new Manto().cubrir(cortes, filas, porFila, (p, n, i) => ({ largo: largo * (0.85 + (i % 4) * 0.1), ancho: largo * 0.46, alza: largo * 0.08, cae: largo * 0.06, contraste, tramos: 3, forma: 'mechon', tono: tono(p.x, p.y, p.z, n.y) }), 0.07, 0.93).pieza();
/** Los dos ojos, con el párpado apenas caído. */
export const ojos = (o: Ojo, tono: string, abre = 0.7): G[] => par(unir(...ojazo(o), suave(sobreojo(o, tono, abre))));
export const cerrados = (o: Ojo, tono: string) => (): G => { const [tapa, raya] = parpado(o, tono, como('piel', '#2a1710')); return unir(...par(unir(suave(tapa!), raya!))); };

/** Espejar o girar una forma la deja anotada como cambiante, y ésas no se pueden dibujar de una sola vez cuando están lejos. Ya terminada, no cambia más. */
const fija = (g: G): G => { for (const a of Object.values(g.attributes)) if (a instanceof THREE.BufferAttribute) a.version = 0; return g; };
/** Los más chicos van algo más grandes que en la vida: si no, se pierden entre el pasto. */
const TAMANO: Readonly<Record<string, number>> = { 'gato-negro': 1.55, buho: 1.45, cangrejo: 1.5, lagarto: 1.7, salamandra: 1.6, mono: 1.35, 'zorro-blanco': 1.35, 'perro-pastor': 1.2, 'perro-dibujado': 1.2, 'robot-limpiador': 1.2, tortuga: 1.3, ciervito: 1.12, grulla: 1.15, caracol: 1.15 };
/** Un animal que se mueve por partes: el torso, la cabeza que cuelga de él, las patas y la cola. */
export abstract class Bestia<L extends Vivo = Vivo> extends Figura {
  protected torso = new THREE.Group();
  protected cabeza = new THREE.Group();
  protected patas: THREE.Mesh[] = [];
  protected cola: THREE.Mesh | null = null;
  protected parpados: THREE.Mesh | null = null;
  protected m = vivo();
  constructor(nombre: string) { super(); this.objeto.name = nombre; this.tam = TAMANO[nombre] ?? 1; this.objeto.add(this.torso); this.torso.add(this.cabeza); }
  protected pieza(id: string, hacer: () => G, pos: Tres = [0, 0, 0], a: THREE.Object3D = this.torso): THREE.Mesh { return this.parte(`${this.objeto.name}-${id}`, () => fija(hacer()), pos, a, this.m); }
  protected abstract posar(l: L, v: number, k: number): void;
  actualizar(l: L, dt: number): void {
    const { pos, vel, rumbo } = l.cuerpo, v = Math.hypot(vel[0], vel[2]);
    this.ubicar([pos[0], pos[1] - l.hunde * this.tam, pos[2]], rumbo, dt);
    if (this.parpados) this.parpados.visible = l.duerme || pestanea(this.seg);
    this.posar(l, v, Math.min(1, dt * 7));
  }
  /** Las patas en diagonal; corriendo, las de adelante juntas y las de atrás juntas. */
  protected trote(v: number, paso: number, galopa = 3.5): void {
    const g = v > galopa;
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.seg * paso * (g ? 1.9 : 1) + (g ? (i < 2 ? 0 : 2.6) : i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(g ? 0.95 : 0.6, v * 0.5); p.scale.y = 1; });
    this.torso.position.y = g ? Math.abs(Math.sin(this.seg * paso * 0.95)) * 0.05 : 0;
  }
  protected girar(x: number, y: number, k: number, z = 0): void { const r = this.cabeza.rotation; r.x = acercar(r.x, x, k); r.y = acercar(r.y, y, k); r.z = acercar(r.z, z, k); }
}

/** Medidas y colores de uno de cuatro patas. Todo mira hacia +z y pisa en y = 0. */
export interface Traza {
  cuerpo: Corte[]; pelo: Pelo; largo: number; filas: number; porFila: number;
  cuello: Punto[];
  cabeza: Tres; craneo: Corte[]; cara: Tono; nariz: { pos: Tres; tam: Tres; color: string };
  ojo: Ojo; parpado: string;
  oreja: { largo: number; ancho: number; pos: Tres; giro: Tres; tono: Tono; dentro: string };
  pata: { largo: number; grueso: number; ancho: number; adelante: number; atras: number; tono: Tono; pie: string };
  cola: { pos: Tres; puntos: Punto[]; tono: Tono; pelo: number };
  /** Lo que lleva de más en el cuerpo o en la cabeza. */
  encima?: () => G[]; enCabeza?: () => G[];
}
export abstract class Cuadrupedo<L extends Vivo = Vivo> extends Bestia<L> {
  constructor(nombre: string, protected t: Traza) {
    super(nombre);
    const { pata: q } = t, L = q.largo, g = q.grueso;
    this.pieza('cuerpo', () => unir(suave(piel(lomo(t.cuerpo, 18, 22), t.pelo, 0.05)), mechones(t.cuerpo, t.filas, t.porFila, t.largo, t.pelo), suave(piel(miembro(t.cuello, 14, 12), (x, y, z, n) => t.pelo(x, y, z, n), 0.05)), ...(t.encima?.() ?? [])));
    this.cabeza.position.set(...t.cabeza);
    this.pieza('cabeza', () => unir(
      suave(piel(lomo(t.craneo, 18, 20), t.cara, 0.04)), piel(en(esfera(1, 12), t.nariz.pos, t.nariz.tam), como('piel', t.nariz.color), 0),
      ...ojos(t.ojo, t.parpado), ...par(en(orejota(t.oreja.largo, t.oreja.ancho, t.oreja.tono, t.oreja.dentro, 0.06), t.oreja.pos, [1, 1, 1], t.oreja.giro)), ...(t.enCabeza?.() ?? []),
    ), [0, 0, 0], this.cabeza);
    this.parpados = this.pieza('parpados', cerrados(t.ojo, t.parpado), [0, 0, 0], this.cabeza);
    this.patas = [[1, q.adelante], [-1, q.adelante], [1, q.atras], [-1, q.atras]].map(([k, z], i) => this.pieza(`pata${i < 2 ? 'a' : 'b'}`, () => unir(
      suave(piel(miembro(i < 2 ? [[0, L * 0.3, 0, g * 0.6], [0, L * 0.16, 0, g * 1.6], [0, -L * 0.12, 0, g * 1.5], [0, -L * 0.5, 0.006, g], [0, -L * 0.8, 0, g * 0.85], [0, -L * 0.94, 0.008, g]]
        : [[0, L * 0.3, 0.02, g * 0.6], [0, L * 0.2, 0.02, g * 2], [0, -L * 0.06, 0.03, g * 2.1], [0, -L * 0.42, -g * 0.5, g * 1.05], [0, -L * 0.62, -g * 1.1, g * 0.85], [0, -L * 0.94, 0, g]], 10, 14), q.tono, 0.05)),
      suave(piel(en(esfera(1, 9), [0, -L * 0.955, g * 0.7], [g * 1.15, L * 0.05, g * 1.75]), q.pie, 0.04)),
    ), [k! * q.ancho, L, z!]));
    this.cola = this.pieza('cola', () => {
      const p = new Manto(), c = t.cola;
      if (c.pelo) for (let i = 0; i < 26; i++) {
        const u = 0.12 + (i / 26) * 0.82, f = u * (c.puntos.length - 1), a = Math.min(c.puntos.length - 2, Math.floor(f)), r = f - a, A = c.puntos[a]!, B = c.puntos[a + 1]!, o = A.map((x, e) => x + (B[e]! - x) * r), an = i * 2.4, d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n = [Math.cos(an), Math.sin(an), 0.15];
        p.hoja({ de: [o[0]! + n[0]! * o[3]! * 0.8, o[1]! + n[1]! * o[3]! * 0.8, o[2]!], hacia: [d[0]! + n[0]! * 0.02, d[1]! + n[1]! * 0.02, d[2]!], mira: n, largo: c.pelo, ancho: c.pelo * 0.5, alza: c.pelo * 0.12, cae: c.pelo * 0.1, contraste: 0.35, tramos: 3, forma: 'mechon', tono: typeof c.tono === 'string' ? c.tono : c.tono(o[0]!, o[1]!, o[2]!, 0) });
      }
      return unir(suave(piel(miembro(c.puntos, 10, 14), c.tono, 0.05)), ...(c.pelo ? [p.pieza()] : []));
    }, t.cola.pos);
  }
  /** Echado, con las patas dobladas debajo; o sentado, con el cuerpo parado y las de atrás recogidas. `cuanto`, de 0 a 1. */
  protected echar(cuanto: number): void { this.torso.position.y -= this.t.pata.largo * 0.68 * cuanto; if (cuanto > 0.05) this.patas.forEach((p, i) => { p.rotation.x = (i < 2 ? -1.4 : 1.4) * cuanto; p.scale.y = 1 - 0.5 * cuanto; }); }
  protected sentar(cuanto: number, k: number): void {
    const { largo: L, atras, adelante } = this.t.pata, a = 0.62 * cuanto;
    this.torso.rotation.x = acercar(this.torso.rotation.x, -a, k);
    const r = -this.torso.rotation.x;
    // Gira sobre las ancas, así las de adelante siguen en el piso.
    this.torso.position.y -= (L * 0.62 * r) / 0.62; this.torso.position.z = -(1 - Math.cos(r)) * adelante * 0.5;
    if (cuanto < 0.05) return;
    this.patas.forEach((p, i) => { p.rotation.x = i < 2 ? r : r - 1.45 * cuanto; p.position.z = (i < 2 ? adelante : atras + 0.03 * cuanto); });
  }
}
