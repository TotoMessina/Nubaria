import * as THREE from 'three';
import type { Jugador } from '../../motor/jugador';
import { en, espejo, miembro, paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const TELA = '#e9dcc0', FRANJA = '#b4553a', COSTURA = '#8a4a36', PALO = '#7a5638';
/** Medio ancho del ala, en metros. */
const MEDIO = 1.75;

/** Un punto de la mitad derecha: `u` del medio a la punta y `v` del borde de adelante al de atrás. Adelante es −z. */
const tela = (u: number, v: number): Tres => {
  const adelante = -1.15 + u * 1.35, atras = 0.35 + u * 0.45 - Math.sin(u * Math.PI * 3) ** 2 * 0.1, z = adelante + (atras - adelante) * v;
  return [u * MEDIO, 0.16 * Math.sin(u * Math.PI * 0.8) + 0.13 * Math.sin(v * Math.PI) * (1 - u * 0.6) + u * 0.05, z];
};
const pinta = (x: number, _y: number, z: number): string => {
  const u = Math.abs(x) / MEDIO, borde = -1.15 + u * 1.35;
  if (z - borde < 0.07) return COSTURA;
  return (u > 0.3 && u < 0.48) || u > 0.86 ? FRANJA : TELA;
};
const vara = (a: Tres, b: Tres, r: number): G => piel(miembro([[...a, r], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r], [...b, r * 0.8]], 6, 4), PALO);

/** Abierta, con el centro arriba de quien planea. */
export function abierta(): G {
  const media = piel(paño(30, 14, tela), pinta, 0.05), larguero = vara([0, -0.02, -1.15], [MEDIO, 0.05, 0.2], 0.022), travesano = vara([0, 0.02, -0.1], [MEDIO * 0.72, 0.12, -0.02], 0.016);
  return unir(media, espejo(media), larguero, espejo(larguero), travesano, espejo(travesano), vara([0, -0.02, -1.15], [0, 0, 0.36], 0.022));
}
/** Plegada, para la mano y la mochila: el rollo de tela atado entre los dos palos. */
export function plegada(): G {
  const rollo = piel(miembro([[0, -0.28, 0, 0.03], [0, -0.1, 0, 0.075], [0, 0.15, 0, 0.085], [0, 0.38, 0, 0.055], [0, 0.5, 0, 0.012]], 12, 16), (_x, y) => (Math.floor((y + 0.3) * 9) % 3 ? TELA : FRANJA));
  const atadura = (y: number, r: number): G => piel(en(new THREE.TorusGeometry(r, 0.012, 6, 18), [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), COSTURA);
  return unir(rollo, vara([0.075, -0.34, 0.02], [0.05, 0.5, 0.01], 0.014), vara([-0.075, -0.34, 0.02], [-0.05, 0.5, 0.01], 0.014), atadura(-0.08, 0.088), atadura(0.24, 0.086));
}

/** El ala sobre la cabeza: se abre al planear y se inclina al doblar. */
export class DibujoAla {
  readonly objeto: THREE.Mesh;
  private abre = 0;
  private ladeo = 0;
  private yaw = NaN;
  private seg = 0;

  constructor() {
    this.objeto = new THREE.Mesh(abierta(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
    this.objeto.frustumCulled = this.objeto.visible = false;
    this.objeto.rotation.order = 'YXZ';
  }
  actualizar(j: Jugador, dt: number, fuera = false): void {
    this.seg += dt;
    this.abre += ((j.planeando ? 1 : 0) - this.abre) * (1 - Math.exp(-dt * 11));
    const dobla = Number.isNaN(this.yaw) || !dt ? 0 : (j.yaw - this.yaw) / dt;
    this.yaw = j.yaw;
    this.ladeo += (Math.max(-0.4, Math.min(0.4, -dobla * 0.16)) - this.ladeo) * (1 - Math.exp(-dt * 4));
    this.objeto.visible = this.abre > 0.03;
    if (!this.objeto.visible) return;
    const [x, y, z] = j.ojos, a = this.abre;
    this.objeto.position.set(x, y + (fuera ? 0.24 : 0.72) + Math.sin(this.seg * 2.1) * 0.02, z);
    this.objeto.rotation.set(-0.06 + Math.sin(this.seg * 1.7) * 0.015, -j.yaw, this.ladeo);
    this.objeto.scale.set(0.12 + 0.88 * a, 1 + Math.sin(this.seg * 13) * 0.04, 0.5 + 0.5 * a);
  }
}
