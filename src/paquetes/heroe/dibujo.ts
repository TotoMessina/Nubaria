import './heroe.css';
import * as THREE from 'three';
import type { Luz } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { reloj } from '../trabajos/dibujo';

const lengua = (r: number, h: number) => new THREE.LatheGeometry([[0, 0], [r * 0.8, h * 0.06], [r, h * 0.24], [r * 0.62, h * 0.55], [r * 0.2, h * 0.85], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
const afuera = lengua(0.3, 1.1), medio = lengua(0.2, 0.75), adentro = lengua(0.11, 0.42);
const brasa = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const ROJO = brasa('#f2602c', 0.75), NARANJA = brasa('#ffa53a', 0.85), CLARO = brasa('#fff0a8', 0.95);
/** Un fuego que baila. No quema nada: es para apagarlo. */
export class Fuego {
  readonly objeto = new THREE.Group();
  readonly luz: Luz;
  private t = Math.random() * 9;
  constructor(readonly pos: Vec3) {
    for (const [i, [dx, dz, k]] of ([[0, 0, 1], [0.24, 0.12, 0.66], [-0.2, 0.18, 0.72], [0.02, -0.24, 0.58]] as const).entries()) {
      const l = new THREE.Group();
      l.add(new THREE.Mesh(afuera, ROJO), new THREE.Mesh(medio, NARANJA), new THREE.Mesh(adentro, CLARO));
      l.position.set(dx, 0, dz); l.scale.setScalar(k); l.rotation.y = i * 1.3;
      this.objeto.add(l);
    }
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.luz = { pos: [pos[0] + 0.5, pos[1] + 0.9, pos[2] + 0.5], color: [1, 0.55, 0.2], radio: 9 };
  }
  actualizar(dt: number): void {
    this.t += dt;
    this.objeto.children.forEach((l, i) => { const k = [1, 0.66, 0.72, 0.58][i]!; l.scale.set(k * (1 + Math.sin(this.t * 7 + i * 2) * 0.09), k * (1 + Math.sin(this.t * 9 + i * 1.7) * 0.2), k); l.rotation.z = Math.sin(this.t * 5 + i) * 0.1; });
  }
}

const rayo = new THREE.CylinderGeometry(0.5, 0.5, 26, 16, 1, true).translate(0, 13, 0);
/** Una columna de luz que se ve por encima de las casas. */
export class Faro {
  readonly objeto: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private t = 0;
  constructor(color: Color) { this.objeto = new THREE.Mesh(rayo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false })); }
  /** `lejos`: metros hasta quien juega. De cerca se borra, para dejar ver. */
  actualizar(p: Readonly<Vec3>, lejos: number, dt: number): void { this.t += dt; this.objeto.position.set(...p); this.objeto.material.opacity = (0.14 + Math.sin(this.t * 4) * 0.05) * Math.max(0, Math.min(1, (lejos - 5) / 10)); }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.material.dispose(); }
}

/** El auxilio en curso: qué pasa, lo que falta y el tiempo. */
export class Tarjeta {
  private readonly raiz = document.createElement('div');
  private antes = '';
  constructor() {
    this.raiz.id = 'auxilio';
    this.raiz.innerHTML = '<span></span><b></b><div><i></i></div><small></small>';
    this.raiz.hidden = true;
    document.getElementById('lado')?.append(this.raiz);
  }
  pintar(v: { titulo: string; que: string; falta: number; tiempo: number } | null): void {
    const k = v ? [v.titulo, v.que, Math.ceil(v.falta)].join() : '';
    if (k === this.antes) return;
    this.antes = k;
    this.raiz.hidden = !v;
    if (!v) return;
    this.raiz.classList.toggle('apura', v.falta < 15);
    this.raiz.querySelector('span')!.textContent = v.titulo;
    this.raiz.querySelector('b')!.textContent = reloj(v.falta);
    this.raiz.querySelector('small')!.textContent = v.que;
    this.raiz.querySelector('i')!.style.width = `${(v.falta / v.tiempo) * 100}%`;
  }
}
