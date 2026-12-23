import * as THREE from 'three';
import type { Juego } from '../motor/juego';
import type { Registro } from '../motor/registro';
import { materialModelo } from './materiales';
import type { Modelos } from './modelos';
import { FOV } from './render';

/** Segundos que dura un golpe, y qué tan rápido baja y sube la mano al cambiar de objeto. */
const GOLPE = 0.32, CAMBIO = 7;

const tangente = (grados: number) => Math.tan(THREE.MathUtils.degToRad(grados / 2));

/** Lo que llevás en la mano. Recibe la luz y las sombras del lugar. */
export class Mano {
  /** Va pegado a la cámara, chiquito y muy cerca: se ve igual y no se mete en las paredes. */
  readonly ancla = new THREE.Group();
  private objeto = new THREE.Group();
  private modelado = new THREE.Mesh(new THREE.BufferGeometry(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
  /** Los bloques se ven con su mismo material, en chico. */
  private cubo: THREE.Mesh;
  private muestra = 0;
  private altura = 0;
  private fase = 1;

  constructor(private registro: Registro, private modelos: Modelos, terreno: THREE.Material) {
    this.cubo = new THREE.Mesh(new THREE.BufferGeometry(), terreno);
    this.cubo.scale.setScalar(0.3);
    this.cubo.position.setScalar(-0.15);
    this.objeto.add(this.modelado, this.cubo);
    this.modelado.frustumCulled = this.cubo.frustumCulled = false;
    this.modelado.receiveShadow = this.cubo.receiveShadow = true;
    this.ancla.add(this.objeto);
  }

  actualizar(j: Juego, dt: number, camara: THREE.PerspectiveCamera): void {
    const aspecto = camara.aspect;
    this.ancla.visible = j.estado !== 'menu';
    this.ancla.position.copy(camara.position);
    this.ancla.quaternion.copy(camara.quaternion);
    // La mano ocupa lo mismo en la pantalla con cualquier campo de visión.
    const abre = 0.2 * tangente(j.render.vision.valor) / tangente(FOV);
    this.ancla.scale.set(abre, abre, 0.2);
    const quiere = j.inventario.cuenta(j.inventario.actual) ? j.inventario.actual : 0;
    // Baja, cambia de objeto cuando no se ve y vuelve a subir.
    if (quiere !== this.muestra) {
      this.altura = Math.max(0, this.altura - dt * CAMBIO);
      if (!this.altura || !this.muestra) { this.muestra = quiere; if (quiere) this.poner(quiere); }
    } else this.altura = Math.min(1, this.altura + dt * CAMBIO);
    if (this.fase >= 1 && j.estado === 'juego' && j.entrada.pica) this.fase = 0;
    this.fase = Math.min(1, this.fase + dt / GOLPE);
    this.objeto.visible = !!this.muestra;
    if (!this.muestra) return;

    const { cuerpo } = j.render, h = this.registro.def(this.muestra).herramienta, s = Math.sin(this.fase * Math.PI), o = this.objeto;
    const x = Math.min(0.5, 0.4 * aspecto), y = -0.43 - (1 - this.altura) * 0.6 - cuerpo.vertical * 0.5;
    if (h?.gesto === 'estocada') {
      o.position.set(x - s * 0.12, y + s * 0.08, -0.62 - s * 0.45);
      o.rotation.set(-1.05 - s * 0.3, 0.12, 0.12);
    } else {
      o.position.set(x - s * 0.16, y + s * 0.1, -0.85 - s * 0.12);
      o.rotation.set((h ? -0.25 : 0.15) - s * 1.15, h ? 0.35 : 0.6, (h ? 0.12 : 0) + s * 0.3);
    }
    o.scale.setScalar(h ? 0.62 : 0.58);
    o.position.x += cuerpo.lateral * 0.6;
  }

  private poner(num: number): void {
    const suelto = !this.modelos.esCubo(num);
    this.modelado.visible = suelto;
    this.cubo.visible = !suelto;
    (suelto ? this.modelado : this.cubo).geometry = this.modelos.de(num);
  }
}
