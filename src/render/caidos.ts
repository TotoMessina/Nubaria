import * as THREE from 'three';
import type { Caido, Caidos } from '../motor/caidos';
import type { Registro } from '../motor/registro';
import type { Vec3 } from '../motor/tipos';
import { materialModelo } from './materiales';
import type { Modelos } from './modelos';

/** Tamaño de un bloque tirado, y a cuánto del piso flota. */
const CUBO = 0.3, FLOTA = 0.14, VAIVEN = 0.07;
/** Lugar de cada copia de un montón: se ven hasta tres. */
const COPIAS: Vec3[] = [[0, 0, 0], [0.1, 0.07, 0.08], [-0.09, 0.13, -0.07]];

interface Visto { grupo: THREE.Group; fase: number }

/** Dibuja los objetos tirados: flotan apenas sobre el piso y giran despacio. */
export class DibujoCaidos {
  readonly objeto = new THREE.Group();
  private vistos = new Map<Caido, Visto>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });

  constructor(private registro: Registro, private modelos: Modelos, private terreno: THREE.Material) {}

  actualizar(caidos: Caidos, seg: number, ojo: Vec3, lejos: number): void {
    for (const [c, v] of this.vistos) if (!caidos.lista.has(c)) { this.objeto.remove(v.grupo); this.vistos.delete(c); }
    for (const c of caidos.lista) {
      let v = this.vistos.get(c);
      if (!v) { this.vistos.set(c, (v = { grupo: this.armar(c.num), fase: Math.random() * 6.28 })); this.objeto.add(v.grupo); }
      const g = v.grupo, [x, y, z] = c.pos;
      g.visible = Math.hypot(x - ojo[0], y - ojo[1], z - ojo[2]) < lejos;
      if (!g.visible) continue;
      g.position.set(x, y + FLOTA + VAIVEN * (1 + Math.sin(seg * 2.4 + v.fase)), z);
      g.rotation.y = seg * 1.2 + v.fase;
      g.children.forEach((h, i) => { h.visible = i === 0 || c.cantidad > (i === 1 ? 1 : 9); });
    }
  }

  private armar(num: number): THREE.Group {
    const g = new THREE.Group(), cubo = this.modelos.esCubo(num), herramienta = !!this.registro.def(num).herramienta, geo = this.modelos.de(num);
    for (const [x, y, z] of herramienta ? COPIAS.slice(0, 1) : COPIAS) {
      const m = new THREE.Mesh(geo, cubo ? this.terreno : this.material);
      if (cubo) { m.scale.setScalar(CUBO); m.position.set(x - CUBO / 2, y, z - CUBO / 2); }
      else if (herramienta) { m.scale.setScalar(0.65); m.position.y = 0.08; m.rotation.z = 0.5; }
      else { m.scale.setScalar(1.25); m.position.set(x, y + 0.1, z); }
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
}
