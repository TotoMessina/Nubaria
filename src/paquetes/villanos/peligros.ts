import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';

const filo = new THREE.OctahedronGeometry(0.16).scale(0.45, 0.45, 2), aro = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), disco = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
interface Tiro { clase: 'tiro'; pos: Vec3; vel: Vec3; queda: number }
interface Onda { clase: 'onda'; pos: Vec3; r: number; hasta: number; espera: number; /** Cada onda pega una sola vez. */ paso: boolean }
interface Charco { clase: 'charco'; pos: Vec3; r: number; espera: number; queda: number; muerde: number }
type Cosa = (Tiro | Onda | Charco) & { malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; dano: number; causa: string };
/** Metros por segundo de lo que se tira y de una onda, y segundos que avisa y dura un charco. */
export const VUELA = 13, CORRE = 7.5, AVISA = 0.9, DURA = 4.5;

/** Lo que hay que esquivar. Todo se ve venir. */
export class Peligros {
  private l: Cosa[] = [];
  constructor(private j: Juego) {}
  get hay(): number { return this.l.length; }
  private malla(g: THREE.BufferGeometry, color: Color, opacity: number): Cosa['malla'] {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false;
    this.j.render.objetos.add(m);
    return m;
  }
  tirar(de: Vec3, a: Readonly<Vec3>, giro: number, color: Color, dano: number, causa: string): void {
    const x = a[0] - de[0], y = a[1] - de[1], z = a[2] - de[2], l = Math.hypot(x, y, z) || 1, c = Math.cos(giro), s = Math.sin(giro);
    this.l.push({ clase: 'tiro', pos: [...de], vel: [((x * c + z * s) / l) * VUELA, (y / l) * VUELA, ((z * c - x * s) / l) * VUELA], queda: 2.4, malla: this.malla(filo, color, 1), dano, causa });
  }
  onda(pos: Readonly<Vec3>, espera: number, color: Color, dano: number, causa: string): void { this.l.push({ clase: 'onda', pos: [...pos], r: 0.6, hasta: 11, espera, paso: false, malla: this.malla(aro, color, 0.85), dano, causa }); }
  charco(pos: Readonly<Vec3>, espera: number, color: Color, dano: number, causa: string): void { this.l.push({ clase: 'charco', pos: [...pos], r: 1.9, espera: AVISA + espera, queda: DURA, muerde: 0, malla: this.malla(disco, color, 0.2), dano, causa }); }
  private paso(q: Cosa, dt: number): boolean {
    const { j } = this, u = j.jugador.pos, { malla: m } = q;
    if (q.clase === 'tiro') {
      for (const e of [0, 1, 2] as const) q.pos[e] += q.vel[e] * dt;
      m.position.set(...q.pos); m.lookAt(q.pos[0] + q.vel[0], q.pos[1] + q.vel[1], q.pos[2] + q.vel[2]); m.rotateZ(q.queda * 14);
      if ((q.queda -= dt) <= 0 || j.mundo.solido(Math.floor(q.pos[0]), Math.floor(q.pos[1]), Math.floor(q.pos[2]))) return false;
      if (Math.hypot(q.pos[0] - u[0], q.pos[2] - u[2]) > 0.6 || q.pos[1] < u[1] - 0.1 || q.pos[1] > u[1] + 1.9) return true;
      j.herir(q.dano, q.causa, { empuje: [q.vel[0] * 0.25, 2, q.vel[2] * 0.25] });
      return false;
    }
    const lejos = Math.hypot(q.pos[0] - u[0], q.pos[2] - u[2]);
    if (q.clase === 'onda') {
      if ((q.espera -= dt) > 0) { m.visible = false; return true; }
      const antes = q.r; q.r += CORRE * dt;
      m.visible = true; m.position.set(q.pos[0], q.pos[1] + 0.12, q.pos[2]); m.scale.set(q.r, 1, q.r); m.material.opacity = 0.9 * (1 - q.r / q.hasta) + 0.1;
      // Pasa por debajo de quien está en el aire.
      if (!q.paso && lejos >= antes - 0.35 && lejos <= q.r + 0.35 && Math.abs(u[1] - q.pos[1]) < 0.75) { q.paso = true; j.herir(q.dano, q.causa, { empuje: [((u[0] - q.pos[0]) / (lejos || 1)) * 5, 4, ((u[2] - q.pos[2]) / (lejos || 1)) * 5] }); }
      return q.r < q.hasta;
    }
    m.position.set(q.pos[0], q.pos[1] + 0.06, q.pos[2]);
    if ((q.espera -= dt) > 0) { const k = Math.max(0.1, 1 - q.espera / (AVISA + 0.8)); m.scale.set(q.r * k, 1, q.r * k); m.material.opacity = 0.22; return true; }
    m.scale.set(q.r, 1, q.r); m.material.opacity = 0.65 * Math.min(1, q.queda);
    if ((q.muerde -= dt) <= 0 && lejos < q.r && Math.abs(u[1] - q.pos[1]) < 1.1) { q.muerde = 0.9; j.herir(q.dano, q.causa); }
    return (q.queda -= dt) > 0;
  }
  actualizar(dt: number): void { this.l = this.l.filter((q) => { if (this.paso(q, dt)) return true; this.quitar(q); return false; }); }
  private quitar(q: Cosa): void { this.j.render.objetos.remove(q.malla); q.malla.material.dispose(); }
  vaciar(): void { for (const q of this.l) this.quitar(q); this.l = []; }
}
