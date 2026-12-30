import * as THREE from 'three';
import type { Color } from '../motor/tipos';

const hechos = new Map<boolean, THREE.Material>();
/** Para la parte transparente de un modelo. Con `brilla` no depende de la luz que recibe: llamas y faroles. */
export function materialVidrio(brilla: boolean): THREE.Material {
  let m = hechos.get(brilla);
  if (!m) {
    const p = { vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true };
    hechos.set(brilla, (m = brilla ? new THREE.MeshBasicMaterial(p) : new THREE.MeshStandardMaterial({ ...p, roughness: 0.12 })));
  }
  return m;
}
/** Pinta con color y opacidad punto por punto. `fuerza` mayor que 1 encandila. */
export function vidriar(g: THREE.BufferGeometry, tono: Color | ((x: number, y: number, z: number) => Color), opacidad: number | ((x: number, y: number, z: number) => number), fuerza = 1): THREE.BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'), rgba = new Float32Array(p.count * 4), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.set(typeof tono === 'string' ? tono : tono(x, y, z)).multiplyScalar(fuerza);
    rgba.set([c.r, c.g, c.b, typeof opacidad === 'number' ? opacidad : opacidad(x, y, z)], i * 4);
  }
  s.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  s.deleteAttribute('uv');
  return s;
}
