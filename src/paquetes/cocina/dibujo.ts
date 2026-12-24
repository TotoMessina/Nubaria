import * as THREE from 'three';
import { materialModelo } from '../../render/materiales';
import type { Fogon } from './fogon';
import { bocanada, COMIDAS, quemado, sarten } from './modelos';

const BOCANADAS = 5;
/** Dónde va la sartén dentro del hogar, que mira hacia +z. */
const ALTO = 0.37, ADELANTE = 0.4;

/** La sartén de un hogar con lo que tenga adentro. */
export class DibujoFogon {
  readonly objeto = new THREE.Group();
  private sarten = new THREE.Mesh(sarten(), materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.25 }));
  private comida = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private vapor: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private nube = bocanada();
  private muestra = '';
  private seg = Math.random() * 9;

  /** `crudo` da la forma de un ingrediente, la misma que en la mano. */
  constructor([x, y, z]: readonly number[], giro: number, private crudo: (id: string) => THREE.BufferGeometry) {
    this.objeto.position.set(x! + 0.5, y!, z! + 0.5);
    this.objeto.rotation.y = giro;
    this.sarten.position.set(0, ALTO, ADELANTE);
    this.comida.position.set(0, ALTO + 0.003, ADELANTE);
    this.objeto.add(this.sarten, this.comida);
    for (let i = 0; i < BOCANADAS; i++) {
      const m = new THREE.Mesh(this.nube, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      this.vapor.push(m);
      this.objeto.add(m);
    }
  }
  actualizar(f: Fogon, dt: number): void {
    this.seg += dt;
    const { estado } = f, cual = estado === 'crudo' ? f.echado.join() : estado === 'listo' ? f.plato!.id : estado;
    if (cual !== this.muestra) { this.muestra = cual; this.servir(f); }
    // Mientras se hace, salta un poquito.
    this.comida.position.y = ALTO + 0.003 + (estado === 'crudo' ? Math.max(0, Math.sin(this.seg * 23)) * 0.003 : 0);
    // Vapor blanco; se oscurece cuando está por quemarse.
    const fuerza = estado === 'vacio' ? 0 : estado === 'crudo' ? 0.1 : estado === 'listo' ? 0.2 : 0.3, gris = estado === 'quemado' ? 0.12 : 0.92 - Math.max(0, f.apuro - 0.5) * 1.3;
    this.vapor.forEach((m, i) => {
      const t = (this.seg * 0.45 + i / BOCANADAS) % 1;
      m.visible = fuerza > 0;
      m.position.set(Math.sin(i * 2.3 + t * 3) * 0.05, ALTO + 0.05 + t * 0.42, ADELANTE + 0.05 + t * 0.12);
      m.scale.setScalar(0.5 + t * 1.5);
      m.material.opacity = fuerza * Math.sin(t * Math.PI);
      m.material.color.setScalar(gris);
    });
  }
  private servir(f: Fogon): void {
    this.vaciar();
    const poner = (g: THREE.BufferGeometry, x = 0, z = 0, tam = 1, giro = 0) => {
      const m = new THREE.Mesh(g, this.material);
      m.position.set(x, 0, z);
      m.rotation.y = giro;
      m.scale.setScalar(tam);
      m.receiveShadow = true;
      this.comida.add(m);
    };
    const { estado, echado } = f;
    if (estado === 'listo') poner(COMIDAS[f.plato!.id]!());
    else if (estado === 'quemado') poner(quemado());
    else echado.forEach((id, i) => {
      const g = this.crudo(id), a = i * 2.1 + 0.6, r = echado.length > 1 ? 0.055 : 0, tam = echado.length > 1 ? 0.42 : 0.55;
      g.computeBoundingBox();
      const b = g.boundingBox!;
      // Lo alto y finito se acuesta en la sartén.
      if (b.max.y - b.min.y > 0.2) g.rotateX(Math.PI / 2).computeBoundingBox();
      poner(g.center().translate(0, (g.boundingBox!.max.y - g.boundingBox!.min.y) / 2, 0), Math.cos(a) * r, Math.sin(a) * r, tam, a);
    });
  }
  private vaciar(): void { for (const m of [...this.comida.children] as THREE.Mesh[]) { m.geometry.dispose(); this.comida.remove(m); } }
  liberar(): void {
    this.vaciar();
    this.sarten.geometry.dispose();
    (this.sarten.material as THREE.Material).dispose();
    this.material.dispose();
    this.nube.dispose();
    for (const m of this.vapor) m.material.dispose();
  }
}
