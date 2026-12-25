import * as THREE from 'three';
import type { Mundo } from '../../../motor/mundo';
import type { Vec3 } from '../../../motor/tipos';
import { materialVidrio, vidriar } from '../../../render/vidrio';

const LARGO = 60, ALTO = 0.62;
/** Por dónde va la luz: sale de la lámpara, dobla en cada espejo y termina en `fin`, lo primero que la frena. */
export function recorrer(m: Mundo, lampara: Vec3, sigue: Vec3, espejos: readonly [number, number]): { puntos: Vec3[]; fin: Vec3 } {
  let dx = sigue[0] - lampara[0], dz = sigue[2] - lampara[2], [x, , z] = lampara;
  const y = lampara[1], puntos: Vec3[] = [lampara];
  for (let k = 0; k < LARGO; k++) {
    x += dx; z += dz;
    const b = m.get(x, y, z);
    if (b === espejos[0]) [dx, dz] = [-dz || 0, -dx || 0]; else if (b === espejos[1]) [dx, dz] = [dz, dx]; else { if (m.solido(x, y, z)) break; continue; }
    puntos.push([x, y, z]);
  }
  puntos.push([x, y, z]);
  return { puntos, fin: [x, y, z] };
}
/** Un hilo de luz con un halo alrededor. */
export function dibujar(puntos: readonly Vec3[]): THREE.Object3D {
  const g = new THREE.Group();
  for (let i = 1; i < puntos.length; i++) {
    const [a, b] = [puntos[i - 1]!, puntos[i]!].map(([x, y, z]) => new THREE.Vector3(x + 0.5, y + ALTO, z + 0.5)) as [THREE.Vector3, THREE.Vector3], ultimo = i === puntos.length - 1, d = b.clone().sub(a), largo = d.length() - (ultimo ? 0.5 : 0);
    if (largo <= 0) continue;
    d.normalize();
    for (const [r, tono, o] of [[0.022, '#fff2fa', 0.95], [0.075, '#ff9fdc', 0.22]] as const) {
      const c = new THREE.Mesh(vidriar(new THREE.CylinderGeometry(r, r, largo, 8, 1, true), tono, o, 1.6), materialVidrio(true));
      c.position.copy(a).addScaledVector(d, largo / 2);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      g.add(c);
    }
  }
  return g;
}
