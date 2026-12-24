import * as THREE from 'three';
import type { Juego } from '../motor/juego';
import type { Registro } from '../motor/registro';
import { brazo, MUNECA, palma, puno, tieneMango, vacia, type Agarre } from './brazo';
import { materialModelo } from './materiales';
import type { Modelos } from './modelos';
import { FOV } from './render';

/** Segundos que duran un golpe y el gesto de usar o colocar, y qué tan rápido baja y sube la mano al cambiar de objeto. */
const GOLPE = 0.32, USO = 0.26, CAMBIO = 7;
/** Dónde queda el codo, que no se ve, respecto de la mano en reposo. */
const CODO = new THREE.Vector3(0.24, -0.62, 0.62);

const tangente = (grados: number) => Math.tan(THREE.MathUtils.degToRad(grados / 2));
/** Sale rápido y vuelve despacio. */
const envion = (fase: number) => Math.sin(Math.PI * fase ** 0.7);

/** La mano y lo que lleva. Recibe la luz y las sombras del lugar. */
export class Mano {
  /** Va pegado a la cámara, chiquito y muy cerca: se ve igual y no se mete en las paredes. */
  readonly ancla = new THREE.Group();
  private objeto = new THREE.Group();
  /** Lo que se lleva, que puede estar girado respecto de la mano. */
  private cosa = new THREE.Group();
  private modelado = new THREE.Mesh(new THREE.BufferGeometry(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
  /** Los bloques se ven con su mismo material, en chico. */
  private cubo: THREE.Mesh;
  private manos: Record<Agarre, THREE.Mesh>;
  private brazo: THREE.Mesh;
  private agarre: Agarre = 'vacia';
  /** -1 hasta la primera vez. */
  private muestra = -1;
  private altura = 0;
  private fase = 1;
  private uso = 1;
  private usaba = false;
  private seg = 0;
  private oye: Juego | null = null;

  constructor(private registro: Registro, private modelos: Modelos, terreno: THREE.Material) {
    const cuerpo = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.68 }, 0.22);
    this.cubo = new THREE.Mesh(new THREE.BufferGeometry(), terreno);
    this.cubo.scale.setScalar(0.3);
    this.cubo.position.setScalar(-0.15);
    this.manos = { vacia: new THREE.Mesh(vacia(), cuerpo), puno: new THREE.Mesh(puno(), cuerpo), palma: new THREE.Mesh(palma(), cuerpo) };
    this.brazo = new THREE.Mesh(brazo(), cuerpo);
    this.cosa.add(this.modelado, this.cubo);
    this.objeto.add(this.cosa, ...Object.values(this.manos));
    for (const m of [this.modelado, this.cubo, ...Object.values(this.manos), this.brazo]) { m.frustumCulled = false; m.receiveShadow = true; }
    this.ancla.add(this.objeto, this.brazo);
  }

  actualizar(j: Juego, dt: number, camara: THREE.PerspectiveCamera): void {
    if (this.oye !== j) { this.oye = j; j.eventos.on('bloque:poner', () => { this.uso = 0; }); }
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
      if (!this.altura || this.muestra < 0) { this.muestra = quiere; this.poner(quiere); }
    } else this.altura = Math.min(1, this.altura + dt * CAMBIO);

    const juega = j.estado === 'juego', usa = juega && j.entrada.coloca;
    if (this.fase >= 1 && juega && j.entrada.pica) this.fase = 0;
    this.fase = Math.min(1, this.fase + dt / GOLPE);
    if (usa && !this.usaba) this.uso = 0;
    this.usaba = usa;
    this.uso = Math.min(1, this.uso + dt / USO);
    if (juega) this.seg += dt;

    const { cuerpo } = j.render, h = this.muestra ? this.registro.def(this.muestra).herramienta : undefined, o = this.objeto;
    const s = envion(this.fase), u = envion(this.uso) * (1 - s), respira = cuerpo.activo ? Math.sin(this.seg * 1.7) * 0.006 : 0;
    const x = Math.min(0.5, 0.4 * aspecto), y = -0.43 - (1 - this.altura) * 0.6 - cuerpo.vertical * 0.5;
    if (!this.muestra) {
      // Vacía: el puño va derecho hacia adelante.
      o.position.set(x - 0.03 - s * 0.24 - u * 0.1, y + 0.02 + respira + s * 0.2 + u * 0.08, -0.74 - s * 0.34 - u * 0.2);
      o.rotation.set(0.12 + s * 0.1, 0.3 - s * 0.1, 1.15 - s * 0.35 - u * 0.5);
    } else if (h?.gesto === 'estocada') {
      // De esta pose sale la línea de pesca: en reposo no se mueve sola.
      o.position.set(x - s * 0.12, y + s * 0.08 + u * 0.05, -0.62 - s * 0.45);
      o.rotation.set(-1.05 - s * 0.3 + u * 0.35, 0.12, 0.12);
    } else if (h) {
      o.position.set(x - s * 0.16, y + respira + s * 0.1, -0.85 - s * 0.12 - u * 0.1);
      o.rotation.set(-0.25 - s * 1.15 - u * 0.3, 0.35, 0.12 + s * 0.3);
    } else {
      o.position.set(x - s * 0.16 - u * 0.12, y + 0.05 + respira + s * 0.12 + u * 0.08, -0.85 - s * 0.14 - u * 0.24);
      o.rotation.set(0.12 - s * 0.85 - u * 0.3, 0.12, s * 0.3);
    }
    o.scale.setScalar(!this.muestra ? 0.8 : h ? 0.62 : 0.58);
    o.position.x += cuerpo.lateral * 0.6;
    this.ponerBrazo(x, y);
  }

  /** Une la muñeca con el codo, que casi no se mueve. */
  private ponerBrazo(x: number, y: number): void {
    const o = this.objeto, b = this.brazo, m = this.manos[this.agarre];
    o.updateMatrix();
    m.updateMatrix();
    b.position.set(...MUNECA[this.agarre]).applyMatrix4(m.matrix).applyMatrix4(o.matrix);
    b.scale.setScalar(o.scale.x * m.scale.x);
    b.quaternion.setFromUnitVectors(ADELANTE, codo.set(x, y, -0.8).add(CODO).sub(b.position).normalize());
  }

  private poner(num: number): void {
    const suelto = !!num && !this.modelos.esCubo(num), g = num ? this.modelos.de(num) : null, def = num ? this.registro.def(num) : null;
    this.modelado.visible = suelto;
    this.cubo.visible = !!num && !suelto;
    if (g) (suelto ? this.modelado : this.cubo).geometry = g;
    this.cosa.rotation.y = def && !def.herramienta ? 0.48 : 0;

    const { puno: cerrada, palma: abierta } = this.manos;
    this.agarre = !g ? 'vacia' : def?.herramienta && tieneMango(g) ? 'puno' : 'palma';
    for (const [id, m] of Object.entries(this.manos)) m.visible = id === this.agarre;
    // Con lo que apunta hacia adelante, la muñeca queda al costado.
    cerrada.rotation.y = def?.herramienta?.gesto === 'estocada' ? 0.9 : 0;
    cerrada.position.y = -0.07;
    cerrada.scale.setScalar(1.15);
    if (!g || this.agarre !== 'palma') return;
    if (suelto && !g.boundingBox) g.computeBoundingBox();
    abierta.position.set(0.03, suelto ? g.boundingBox!.min.y : -0.15, 0.05);
    abierta.scale.setScalar(1.35);
  }
}
const ADELANTE = new THREE.Vector3(0, 0, 1), codo = new THREE.Vector3();
