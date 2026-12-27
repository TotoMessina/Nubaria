import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, tallada, torno, unir, type Tres } from '../../render/piezas';
import { ABRE, TRABAS } from './reglas';
import './golpe.css';

const ACERO = '#4d5a63', CLARO = '#7b8b95', LATON = '#d0a24c', NEGRO = '#23282c', LADOS = [-1, 1] as const;
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.003), color, pos, [1, 1, 1], giro);
const rueda = (r: number, h: number, color: Color, pos: Tres) => pieza(new THREE.CylinderGeometry(r, r, h, 28), color, pos, [1, 1, 1], [Math.PI / 2, 0, 0]);
/** El cuerpo de una caja fuerte vieja, abierto al frente. Mira hacia +z. */
const cuerpo = (): THREE.BufferGeometry => unir(
  caja([0.8, 0.07, 0.62], ACERO, [0, 0.145, 0]), caja([0.8, 0.07, 0.62], ACERO, [0, 0.905, 0]), caja([0.8, 0.8, 0.07], ACERO, [0, 0.525, -0.275]), ...LADOS.map((k) => caja([0.07, 0.8, 0.62], ACERO, [k * 0.365, 0.525, 0])),
  caja([0.84, 0.035, 0.66], LATON, [0, 0.955, 0]), caja([0.84, 0.035, 0.66], LATON, [0, 0.1, 0]), caja([0.66, 0.025, 0.5], NEGRO, [0, 0.53, -0.02]), caja([0.66, 0.7, 0.01], NEGRO, [0, 0.525, -0.235]),
  ...LADOS.flatMap((k) => LADOS.map((q) => pieza(torno([[0, 0], [0.045, 0.01], [0.06, 0.045], [0.035, 0.085], [0, 0.085]], 14), LATON, [k * 0.32, 0, q * 0.23]))),
);
/** Lo que Grajo no devolvió: monedas, un cofrecito y un collar. */
const tesoro = (): THREE.BufferGeometry => unir(
  ...[[-0.2, 0], [-0.12, 1], [-0.04, 2], [-0.17, 3]].flatMap(([x, i]) => Array.from({ length: 3 + (i! * 2) % 5 }, (_, n) => pieza(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14), '#f0c65a', [x!, 0.187 + n * 0.013, i === 3 ? 0.1 : -0.02]))),
  caja([0.2, 0.11, 0.15], '#8a4a34', [0.17, 0.236, 0]), caja([0.21, 0.02, 0.16], LATON, [0.17, 0.297, 0]),
  ...Array.from({ length: 11 }, (_, i) => pieza(bola(0.017, 8), i === 5 ? '#d8506a' : '#f4ecdc', [Math.sin((i / 11) * Math.PI * 2) * 0.1 - 0.08, 0.56, Math.cos((i / 11) * Math.PI * 2) * 0.08])),
);
/** La puerta: gira sobre su borde izquierdo. */
const hoja = (): THREE.BufferGeometry => unir(
  caja([0.68, 0.7, 0.06], CLARO, [0.34, 0, 0]), caja([0.58, 0.6, 0.02], ACERO, [0.34, 0, 0.034]),
  ...LADOS.flatMap((k) => LADOS.map((q) => pieza(bola(0.017, 8), LATON, [0.34 + k * 0.25, q * 0.26, 0.045]))),
  rueda(0.1, 0.03, LATON, [0.3, 0.08, 0.055]), rueda(0.075, 0.045, NEGRO, [0.3, 0.08, 0.06]), rueda(0.028, 0.07, LATON, [0.3, 0.08, 0.065]),
  ...Array.from({ length: 12 }, (_, i) => pieza(new THREE.BoxGeometry(0.006, 0.016, 0.004), '#f4ecdc', [0.3 + Math.sin((i / 12) * Math.PI * 2) * 0.062, 0.08 + Math.cos((i / 12) * Math.PI * 2) * 0.062, 0.084], [1, 1, 1], [0, 0, (-i / 12) * Math.PI * 2])),
  caja([0.17, 0.03, 0.03], LATON, [0.36, -0.14, 0.075], [0, 0, -0.35]), rueda(0.03, 0.05, LATON, [0.3, -0.12, 0.055]),
  ...LADOS.map((q) => pieza(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 12), LATON, [0, q * 0.24, 0.03])),
);
const material = () => materialModelo({ vertexColors: true, metalness: 0.35, roughness: 0.5 }, 0.5);
/** Entera y cerrada, para tenerla en casa. */
export const cajaFuerte = (): THREE.BufferGeometry => unir(cuerpo(), hoja().translate(-0.33, 0.525, 0.3));

/** Segundos que tarda en guardar todo en la bolsa. */
const GUARDA = 1.3;
/** La caja de Grajo: una puerta que se abre. */
export class Caja {
  readonly objeto = new THREE.Group();
  private readonly puerta = new THREE.Mesh(hoja(), material());
  private readonly adentro = new THREE.Mesh(tesoro(), material());
  private reloj = 0;
  abierta = false;
  constructor([x, y, z]: Vec3, [fx, fz]: readonly [number, number]) {
    const c = new THREE.Mesh(cuerpo(), material());
    c.castShadow = c.receiveShadow = true;
    this.puerta.position.set(-0.33, 0.525, 0.3);
    this.objeto.add(c, this.puerta, this.adentro);
    this.objeto.position.set(x + 0.5, y, z + 0.5);
    this.objeto.rotation.y = Math.atan2(fx, fz);
  }
  /** Se la lleva quien juega: lo de adentro se ve un momento y ya está en la bolsa. */
  actualizar(dt: number): void { if (this.abierta) this.reloj += dt; this.adentro.visible = this.reloj < GUARDA; this.puerta.rotation.y += ((this.abierta ? -1.9 : 0) - this.puerta.rotation.y) * Math.min(1, dt * 4); }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}

const abanico = (): THREE.BufferGeometry => new THREE.CircleGeometry(1, 20, Math.PI / 2 - ABRE, ABRE * 2).rotateX(-Math.PI / 2).rotateY(Math.PI);
const CALMO = new THREE.Color('#ffe08a'), ALERTA = new THREE.Color('#ff5a3c');
/** Lo que ve un guardia, pintado en el piso. */
export class Vista {
  readonly objeto = new THREE.Mesh(abanico(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  actualizar([x, y, z]: Readonly<Vec3>, rumbo: number, alcance: number, sospecha: number): void {
    this.objeto.position.set(x, y + 0.07, z); this.objeto.rotation.y = rumbo; this.objeto.scale.set(alcance, 1, alcance);
    this.objeto.material.color.lerpColors(CALMO, ALERTA, sospecha); this.objeto.material.opacity = 0.2 + sospecha * 0.25;
  }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.geometry.dispose(); this.objeto.material.dispose(); }
}

/** La cerradura: una aguja que va y viene, y una marca donde hay que frenarla. */
export class Cerradura {
  private readonly raiz = document.createElement('div');
  private antes = '';
  constructor() { this.raiz.id = 'cerradura'; this.raiz.innerHTML = '<span></span><div><i></i><b></b></div>'; this.raiz.hidden = true; document.getElementById('hud')?.append(this.raiz); }
  pintar(v: { traba: number; marca: number; aguja: number } | null): void {
    if (this.raiz.hidden !== !v) this.raiz.hidden = !v;
    if (!v) { this.antes = ''; return; }
    const k = `${v.traba},${v.marca}`, ancho = TRABAS[v.traba]![1];
    if (k !== this.antes) {
      this.antes = k;
      this.raiz.querySelector('span')!.textContent = `Traba ${v.traba + 1} de ${TRABAS.length}: tocá la caja cuando la aguja pase por la marca`;
      const i = this.raiz.querySelector('i')!;
      i.style.left = `${(v.marca - ancho / 2) * 100}%`; i.style.width = `${ancho * 100}%`;
    }
    this.raiz.querySelector('b')!.style.left = `${v.aguja * 100}%`;
  }
}
