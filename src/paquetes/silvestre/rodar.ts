import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { Tanda } from './dibujo';
import type { Cosa } from './formas';

/** Cuántas hay a la vez, a cuántos metros aparecen y se pierden, y su medio radio. */
const VAN = 4, NACE = 30, MUERE = 46, RADIO = 0.3;
interface Una { x: number; y: number; z: number; vy: number; giro: number; brio: number; tam: number }
const o = new THREE.Object3D(), eje = new THREE.Vector3(), q = new THREE.Quaternion();
/** Lo que el viento lleva rodando y a los saltos. Cuando choca, salta; si no puede, se va. */
export class Rodar {
  private tanda: Tanda;
  private hay: Una[] = [];
  private espera = 1;
  constructor(private j: Juego, readonly cosa: Cosa, grupo: THREE.Object3D) { this.tanda = new Tanda(grupo, cosa, MUERE, false, VAN); }
  /** `rumbo`: hacia dónde sopla. */
  actualizar(dt: number, rumbo: number, sirve: (x: number, z: number) => boolean): void {
    const { mundo: m, jugador } = this.j, [px, , pz] = jugador.pos, dx = Math.cos(rumbo), dz = Math.sin(rumbo);
    if ((this.espera -= dt) <= 0 && this.hay.length < VAN) {
      this.espera = 2 + Math.random() * 5;
      const lado = (Math.random() - 0.5) * 40, x = px - dx * NACE - dz * lado, z = pz - dz * NACE + dx * lado;
      if (sirve(x, z)) this.hay.push({ x, z, y: m.cima(Math.floor(x), Math.floor(z)) + 1 + RADIO, vy: 0, giro: 0, brio: 2 + Math.random() * 2.2, tam: 0.8 + Math.random() * 0.7 });
    }
    this.hay = this.hay.filter((u) => {
      const v = u.brio * (0.8 + 0.3 * Math.sin(u.giro * 0.21)), x = u.x + dx * v * dt, z = u.z + dz * v * dt, piso = m.cima(Math.floor(x), Math.floor(z)) + 1, r = RADIO * u.tam;
      if (piso <= 0 || Math.hypot(x - px, z - pz) > MUERE || piso > u.y - r + 2.2) return false;
      if (piso > u.y - r + 0.25) u.vy = Math.max(u.vy, 5.2); else { u.x = x; u.z = z; }
      u.vy -= 13 * dt; u.y += u.vy * dt;
      const base = m.cima(Math.floor(u.x), Math.floor(u.z)) + 1 + r;
      if (u.y < base) { u.y = base; u.vy = u.vy < -1.2 ? -u.vy * 0.45 : Math.random() < dt * 0.8 ? 2.5 : 0; }
      u.giro += (v * dt) / r;
      return true;
    });
    this.tanda.n = 0;
    if (this.hay.length) {
      const l = new Float32Array(this.hay.length * 16);
      eje.set(dz, 0, -dx);
      this.hay.forEach((u, i) => { o.position.set(u.x, u.y, u.z); o.quaternion.copy(q.setFromAxisAngle(eje, u.giro)); o.scale.setScalar(u.tam); o.updateMatrix(); o.matrix.toArray(l, i * 16); });
      this.tanda.sumar(l);
    }
    this.tanda.mostrar();
  }
  liberar(): void { this.tanda.liberar(); }
}
