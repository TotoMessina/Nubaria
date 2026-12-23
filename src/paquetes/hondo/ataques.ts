import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { ANCHO } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';

const AVISO = 1.35, RADIO = 1.9, DANO = 2, DESDE = 22;

/** Un anillo en el suelo que marca dónde va a caer algo. */
export function anillo(radio: number, color: string): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  return new THREE.Mesh(new THREE.RingGeometry(radio - 0.2, radio, 44).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false }));
}
export function liberar(o: THREE.Object3D): void {
  o.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); for (const k of [m.material].flat()) (k as THREE.Material).dispose(); } });
}

/** Un mal sueño que cae donde marcó. */
export class Lagrima {
  readonly objeto = new THREE.Group();
  private marca = anillo(RADIO, '#ff9f8a');
  private gota = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 1), materialModelo({ color: '#4a3f86', emissive: '#ff5a3c', emissiveIntensity: 0.35, flatShading: true }));
  private seg: number;

  constructor(private pos: Vec3, demora: number) {
    this.seg = -demora;
    this.objeto.position.set(...pos);
    this.objeto.add(this.marca, this.gota);
    this.objeto.visible = false;
  }
  /** Devuelve false cuando terminó. */
  actualizar(j: Juego, dt: number): boolean {
    this.seg += dt;
    if (this.seg < 0) return true;
    const t = Math.min(1, this.seg / AVISO);
    this.objeto.visible = true;
    this.marca.material.opacity = 0.3 + t * 0.65;
    this.gota.position.y = DESDE * (1 - t * t);
    this.gota.rotation.y += dt * 5;
    if (t < 1) return true;
    const [x, y, z] = this.pos, p = j.jugador.pos, dx = p[0] - x, dz = p[2] - z, l = Math.hypot(dx, dz);
    j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#8f7bd6', lado: '#ff7d61' }, 16);
    sonar({ tono: 150, hasta: 60, dura: 0.25, onda: 'triangle', volumen: 0.09 });
    if (l < RADIO && Math.abs(p[1] - y) < 2) j.herir(DANO, 'Te cayó encima un mal sueño del Hondo.', { empuje: [(dx / (l || 1)) * 4, 4, (dz / (l || 1)) * 4] });
    liberar(this.objeto);
    return false;
  }
}

/** Una cae donde está quien juega y las demás alrededor. Las que no tienen suelo abajo no caen. */
export function llorar(j: Juego, cuantas: number, azar: () => number = Math.random): Lagrima[] {
  const [px, , pz] = j.jugador.pos, lista: Lagrima[] = [];
  for (let i = 0; i < cuantas; i++) {
    const a = azar() * Math.PI * 2, d = i % 3 ? 2.5 + azar() * 5 : 0, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
    const cx = Math.floor(x), cz = Math.floor(z), techo = j.mundo.dentro(cx, 0, cz) ? j.mundo.techo[cx + ANCHO * cz]! : -1;
    if (techo >= 0) lista.push(new Lagrima([x, techo + 1.05, z], i * 0.32));
  }
  return lista;
}
