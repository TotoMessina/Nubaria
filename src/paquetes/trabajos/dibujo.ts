import * as THREE from 'three';
import type { Luz } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, tubo, unir, vuelta } from '../../render/piezas';
import type { Cosa } from './encargos';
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
    document.getElementById('lado')?.append(this.raiz);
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

/* ---- Lo que arregla un mago ---- */
type Tres = [number, number, number];
const sobre = materialModelo({ vertexColors: true, roughness: 0.85 }), humo = new THREE.MeshLambertMaterial({ color: '#8d8a92', transparent: true, opacity: 0.55, depthWrite: false });
const caja3 = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), palo = (a: number, b: number, h: number, l = 8) => new THREE.CylinderGeometry(a, b, h, l);
const FLORES = ['#ff8fb0', '#ffd36b', '#b48cf0', '#ff7d5c', '#f7f2e2'] as const;
/** Cómo se ve cada cosa antes y después del hechizo. Sin dibujo después, desaparece. Apoyadas en y = 0. */
const COSAS: Readonly<Record<Cosa, { antes: () => THREE.BufferGeometry; despues?: () => THREE.BufferGeometry }>> = {
  farol: { antes: () => farol('#3b3f4a'), despues: () => farol('#ffdf8a') },
  papeles: { antes: () => unir(...vuelta(9, (c, s, a, i) => pieza(caja3(0.24, 0.012, 0.32), i % 3 ? '#f3ead2' : '#e2d3ae', [c * (0.12 + (i % 3) * 0.17), 0.02 + i * 0.012, s * (0.12 + (i % 3) * 0.17)], [1, 1, 1], [i % 2 ? 0.12 : -0.08, a * 1.7, 0.1]))) },
  humo: { antes: () => unir(...vuelta(6, (c, s, _, i) => pieza(bola(0.34 + (i % 3) * 0.08), '#ffffff', [c * 0.42, 0.55 + (i % 3) * 0.36, s * 0.42])), pieza(bola(0.46), '#ffffff', [0, 1, 0])) },
  maceta: { antes: () => maceta(false), despues: () => maceta(true) },
  cajon: { antes: () => cajon(), despues: () => unir(cajon(), ...vuelta(7, (c, s, a, i) => pieza(caja3(0.17, 0.13, 0.15), i % 2 ? '#d6f0ff' : '#a9d8f0', [c * 0.23, 0.42, s * 0.15], [1, 1, 1], [0.3, a, 0.2]))) },
};
function farol(vidrio: Color): THREE.BufferGeometry {
  return unir(pieza(palo(0.16, 0.2, 0.12), '#4a3b34', [0, 0.06, 0]), pieza(palo(0.045, 0.06, 1.5), '#5d4a3e', [0, 0.8, 0]), pieza(caja3(0.26, 0.05, 0.26), '#4a3b34', [0, 1.55, 0]), pieza(caja3(0.2, 0.28, 0.2), vidrio, [0, 1.71, 0]),
    ...vuelta(4, (c, s) => pieza(palo(0.014, 0.014, 0.3, 4), '#4a3b34', [(c - s) * 0.115, 1.71, (s + c) * 0.115])), pieza(new THREE.ConeGeometry(0.22, 0.16, 4), '#4a3b34', [0, 1.93, 0], [1, 1, 1], [0, Math.PI / 4, 0]));
}
function maceta(viva: boolean): THREE.BufferGeometry {
  return unir(pieza(palo(0.27, 0.19, 0.36, 10), '#b8623f', [0, 0.18, 0]), pieza(palo(0.3, 0.3, 0.07, 10), '#cf7a52', [0, 0.36, 0]), pieza(palo(0.25, 0.25, 0.03, 10), '#4a3226', [0, 0.39, 0]),
    ...vuelta(6, (c, s, _, i) => { const k = 0.17 + (i % 2) * 0.08, h = 0.66 + (i % 3) * 0.1, p: Tres[] = viva ? [[c * 0.06, 0.38, s * 0.06], [c * k * 0.6, h * 0.85, s * k * 0.6], [c * k, h, s * k]] : [[c * 0.06, 0.38, s * 0.06], [c * 0.2, 0.56, s * 0.2], [c * 0.36, 0.4, s * 0.36]]; return pieza(tubo(p, 0.02), viva ? '#5f9a45' : '#8a7448', [0, 0, 0]); }),
    ...(viva ? vuelta(6, (c, s, _, i) => { const k = 0.17 + (i % 2) * 0.08; return pieza(bola(0.085, 8), FLORES[i % FLORES.length]!, [c * k, 0.7 + (i % 3) * 0.1, s * k], [1, 0.75, 1]); }) : []));
}
function cajon(): THREE.BufferGeometry {
  return unir(pieza(caja3(0.8, 0.06, 0.56), '#8a6844', [0, 0.05, 0]), ...[-1, 1].flatMap((l) => [0.13, 0.27].flatMap((y) => [pieza(caja3(0.8, 0.1, 0.04), '#a98357', [0, y, l * 0.27]), pieza(caja3(0.04, 0.1, 0.56), '#9a764d', [l * 0.39, y, 0])])),
    ...[-0.26, -0.09, 0.09, 0.26].map((x, i) => pieza(bola(0.11, 8), i % 2 ? '#8fb0c4' : '#a9c3cf', [x, 0.3, 0], [0.62, 0.55, 1.9], [0, i % 2 ? 0.15 : -0.12, 0])));
}
const hechas = new Map<string, THREE.BufferGeometry>();
const de = (cosa: Cosa, listo: boolean): THREE.BufferGeometry | null => {
  const k = `${cosa}:${listo}`, f = listo ? COSAS[cosa].despues : COSAS[cosa].antes;
  if (f && !hechas.has(k)) hechas.set(k, f());
  return hechas.get(k) ?? null;
};
/** Una cosa que espera un hechizo, con su luz para verla de lejos. */
export class Pendiente {
  readonly objeto = new THREE.Group();
  readonly luz: Luz;
  private readonly aro: Parada;
  private readonly malla: THREE.Mesh;
  private t = Math.random() * 6;
  constructor(readonly pos: Vec3, private readonly cosa: Cosa) {
    this.aro = new Parada(pos, false);
    this.malla = new THREE.Mesh(de(cosa, false)!, cosa === 'humo' ? humo : sobre);
    this.malla.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.malla.castShadow = cosa !== 'humo';
    this.objeto.add(this.aro.objeto, this.malla);
    this.luz = { pos: [pos[0] + 0.5, pos[1] + 1.8, pos[2] + 0.5], color: [1, 0.78, 0.42], radio: 8 };
  }
  /** Ya está: queda como nuevo o desaparece. Devuelve si alumbra. */
  arreglar(): boolean {
    this.objeto.remove(this.aro.objeto);
    const g = de(this.cosa, true);
    if (g) this.malla.geometry = g; else this.objeto.remove(this.malla);
    return this.cosa === 'farol';
  }
  actualizar(dt: number): void { this.t += dt; if (this.cosa === 'humo') { this.malla.rotation.y = this.t * 0.3; this.malla.scale.setScalar(1 + Math.sin(this.t * 1.3) * 0.06); } }
}
