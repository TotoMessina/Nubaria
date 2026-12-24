import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { rumboPuerta } from './casas';
import { hoja } from './modelos';

/** Las hojas de todas las puertas del mundo, que se abren solas. */
export class Puertas {
  private todas = new Map<string, { pos: Vec3; bisagra: THREE.Group; giro: number }>();
  private forma: THREE.BufferGeometry | null = null;

  /** Un mundo nuevo ya vació el dibujo. */
  olvidar(): void { this.todas.clear(); }
  /** Pone y saca hojas según las puertas que haya. */
  acomodar(j: Juego, num: number): void {
    const vivas = new Set<string>();
    for (const [i, b] of j.mundo.sueltos) {
      if (b !== num) continue;
      const pos = j.mundo.posicion(i), k = pos.join(), giro = rumboPuerta(j.mundo, pos);
      vivas.add(k);
      let p = this.todas.get(k);
      if (!p) {
        const ancla = new THREE.Group(), bisagra = new THREE.Group();
        bisagra.position.set(-0.42, 0, 0);
        bisagra.add(new THREE.Mesh((this.forma ??= hoja()).clone(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.7)));
        ancla.add(bisagra);
        ancla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
        j.render.objetos.add(ancla);
        this.todas.set(k, (p = { pos, bisagra, giro }));
      }
      p.giro = p.bisagra.parent!.rotation.y = giro;
    }
    for (const [k, p] of this.todas) if (!vivas.has(k)) {
      j.render.objetos.remove(p.bisagra.parent!);
      p.bisagra.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      this.todas.delete(k);
    }
  }
  /** Se abren para el lado contrario al que viene quien pasa. */
  mover(quienes: Vec3[], dt: number): void {
    for (const { pos: [x, y, z], bisagra, giro } of this.todas.values()) {
      const cerca = quienes.find((q) => Math.hypot(q[0] - x - 0.5, q[2] - z - 0.5) < 1.5 && Math.abs(q[1] - y) < 1.5), antes = bisagra.rotation.y;
      const lado = cerca && (cerca[0] - x - 0.5) * Math.sin(giro) + (cerca[2] - z - 0.5) * Math.cos(giro) > 0 ? 1 : -1;
      // Una vez que empezó a abrirse no cambia de lado.
      const meta = cerca ? (Math.abs(antes) > 0.15 ? Math.sign(antes) : lado) * 1.75 : 0;
      // Sólo suena la que abre quien juega.
      if (cerca === quienes[0] && cerca && Math.abs(antes) < 0.02) sonar({ tono: 170, hasta: 250, dura: 0.16, onda: 'triangle', volumen: 0.04 });
      bisagra.rotation.y += (meta - antes) * Math.min(1, dt * 7);
      if (!cerca && Math.abs(bisagra.rotation.y) < 0.01) bisagra.rotation.y = 0;
    }
  }
}
