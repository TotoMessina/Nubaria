import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import './trabajos.css';

const caja = new THREE.BoxGeometry(0.42, 0.32, 0.34), cinta = new THREE.BoxGeometry(0.09, 0.33, 0.35), aro = new THREE.RingGeometry(0.75, 0.95, 28).rotateX(-Math.PI / 2), haz = new THREE.CylinderGeometry(0.75, 0.75, 7, 20, 1, true).translate(0, 3.5, 0);
const carton = new THREE.MeshLambertMaterial({ color: '#b98a5a', emissive: '#4a3018' }), hilo = new THREE.MeshLambertMaterial({ color: '#d8503c', emissive: '#5a1a12' });
const luz = (opacity: number) => new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const piso = luz(0.85), columna = luz(0.08);

/** Una puerta donde esperan un paquete: un aro en el piso, una luz que se ve de lejos y la caja que gira. */
export class Parada {
  readonly objeto = new THREE.Group();
  private readonly paquete = new THREE.Group();
  private t = Math.random() * 6;
  constructor(readonly pos: Vec3, conCaja = true, ancho = 1) {
    if (conCaja) this.paquete.add(new THREE.Mesh(caja, carton), new THREE.Mesh(cinta, hilo));
    const a = new THREE.Mesh(aro, piso);
    a.position.y = 0.04;
    const h = new THREE.Mesh(haz, columna);
    a.scale.set(ancho, 1, ancho);
    this.objeto.add(a, h, this.paquete);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  actualizar(dt: number): void { this.t += dt; this.paquete.rotation.y = this.t * 1.6; this.paquete.position.y = 1.15 + Math.sin(this.t * 2.4) * 0.09; }
}

export const reloj = (s: number): string => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

/** Arriba a la derecha: el reloj del reparto o la vida de a quien se busca. */
export class Tarjeta {
  private readonly raiz = document.createElement('div');
  private antes = '';
  constructor() {
    this.raiz.id = 'trabajo';
    this.raiz.innerHTML = '<span></span><b></b><div><i></i></div>';
    this.raiz.hidden = true;
    document.getElementById('hud')?.append(this.raiz);
  }
  /** `parte` va de 0 a 1. */
  pintar(v: { titulo: string; grande: string; parte: number; apura: boolean } | null): void {
    const k = v ? [v.titulo, v.grande, Math.round(v.parte * 200), v.apura].join() : '';
    if (k === this.antes) return;
    this.antes = k;
    this.raiz.hidden = !v;
    if (!v) return;
    this.raiz.classList.toggle('apura', v.apura);
    this.raiz.querySelector('span')!.textContent = v.titulo;
    this.raiz.querySelector('b')!.textContent = v.grande;
    this.raiz.querySelector('i')!.style.width = `${v.parte * 100}%`;
  }
}
