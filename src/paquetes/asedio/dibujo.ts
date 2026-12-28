import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { globo } from '../reino/modelos';
import * as M from './modelos';

const material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
/** Una sola geometría de cada cosa: se usan muchas veces y no cambian. */
const hechas = new Map<string, THREE.BufferGeometry>();
const de = (k: string, f: () => THREE.BufferGeometry) => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };
export const malla = (k: 'garrote' | 'saco' | 'ariete' | 'tronco' | 'catapulta' | 'brazo' | 'bala' | 'virote'): THREE.Mesh => new THREE.Mesh(de(k, M[k]), material);

/** Algo que se suma a la escena y se saca de una vez. */
export class Objeto {
  readonly grupo = new THREE.Group();
  constructor(private j: Juego, ...partes: THREE.Object3D[]) { this.grupo.add(...partes); j.render.objetos.add(this.grupo); }
  poner([x, y, z]: Readonly<Vec3>, rumbo?: number): void { this.grupo.position.set(x, y, z); if (rumbo !== undefined) this.grupo.rotation.y = rumbo; }
  liberar(): void { this.j.render.objetos.remove(this.grupo); }
}
/** Los globos con los que bajan las máquinas. */
export const globos = (): THREE.Mesh => { const g = new THREE.Mesh(de('globo', () => globo('#6b4a86', '#d6b8ea')), material); g.scale.setScalar(1.5); g.position.y = 4.4; return g; };
export const escala = (alto: number): THREE.Mesh => new THREE.Mesh(de(`escala${alto}`, () => M.escala(alto)), material);
const rojo = new THREE.MeshBasicMaterial({ color: '#ff7a5c', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
/** Dónde va a caer una piedra. */
export const marca = (): THREE.Mesh => new THREE.Mesh(de('marca', M.marca), rojo);
