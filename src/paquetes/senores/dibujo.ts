import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';

const ALTO = 1.65, hebra = new THREE.TorusGeometry(ALTO, 0.13, 8, 44, Math.PI * 1.32).rotateZ(-Math.PI * 0.16), tela = new THREE.CircleGeometry(ALTO - 0.1, 40), cruz = new THREE.CapsuleGeometry(0.05, 0.62, 4, 8);
const rojo = new THREE.MeshLambertMaterial({ color: '#c9463d', emissive: '#4a120e' });

/** Un paso: un aro de hilo gigante. Cerrado está cosido con cruces; abierto deja ver una tela de luz del color del otro lado. */
export class Arco {
  readonly objeto = new THREE.Group();
  private readonly puntos = new THREE.Group();
  private readonly velo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly aro: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private t = Math.random() * 9;
  private abre = 0;
  constructor(readonly pos: Readonly<Vec3>, mira: Readonly<Vec3>, color: Color, public abierto: boolean) {
    this.abre = abierto ? 1 : 0;
    this.aro = new THREE.Mesh(hebra, new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.35) }));
    this.velo = new THREE.Mesh(tela, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const c = new THREE.Mesh(cruz, rojo); c.position.set(0, -0.95 + i * 0.63, 0); c.rotation.z = s * 0.85; this.puntos.add(c); }
    this.objeto.add(this.aro, this.velo, this.puntos);
    this.objeto.position.set(pos[0] + 0.5, pos[1] + 1.3, pos[2] + 0.5);
    this.objeto.rotation.y = Math.atan2(mira[0] - pos[0], mira[2] - pos[2]);
  }
  actualizar(dt: number): void {
    this.t += dt;
    this.abre += ((this.abierto ? 1 : 0) - this.abre) * Math.min(1, dt * 1.5);
    this.velo.material.opacity = this.abre * (0.42 + Math.sin(this.t * 2.1) * 0.08);
    this.velo.rotation.z = this.t * 0.3;
    // Al abrirse, las puntadas se sueltan hacia los costados.
    this.puntos.visible = this.abre < 0.97;
    this.puntos.scale.set(1 + this.abre * 2.4, 1 + this.abre * 0.3, 1);
  }
  liberar(): void { this.objeto.removeFromParent(); this.aro.material.dispose(); this.velo.material.dispose(); }
}
