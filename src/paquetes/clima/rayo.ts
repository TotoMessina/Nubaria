import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { type Mundo } from '../../motor/mundo';
import { sonar, tronar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';

const AVISO = 1.4, VISIBLE = 0.28, RADIO = 2.6, DANO = 4;
const LEJOS = 30, ATRAE = 16;
const CUARZO = 'prisma:cristal';
export const PARARRAYOS = 'clima:pararrayos';

const alAire = (m: Mundo, [x, y, z]: Vec3) => {
  const a = Math.floor(x), c = Math.floor(z);
  return !m.dentro(a, 0, c) || y >= m.techo[m.columna(a, c)]!;
};

/** Elige sobre qué bloque cae: a veces cerca de quien está a la intemperie. Un pararrayos lo atrae. */
export function elegirBlanco(m: Mundo, pararrayos: number, jugador: Vec3, azar: () => number): Vec3 | null {
  const cerca = azar() < 0.35 && alAire(m, jugador);
  for (let i = 0; i < 12; i++) {
    const a = azar() * Math.PI * 2, d = cerca ? azar() * 2 : 5 + azar() * (LEJOS - 5);
    const x = Math.floor(jugador[0] + Math.cos(a) * d), z = Math.floor(jugador[2] + Math.sin(a) * d), y = m.cima(x, z);
    if (y < 0) continue;
    let mejor: Vec3 = [x, y, z], md = ATRAE;
    for (const { pos } of m.luces.values()) {
      const p = pos.map(Math.floor) as Vec3, l = Math.hypot(p[0] - x, p[2] - z);
      if (l < md && m.get(...p) === pararrayos && m.techo[m.columna(p[0], p[2])] === p[1]) { mejor = p; md = l; }
    }
    return mejor;
  }
  return null;
}

/** Marca el suelo, espera y cae. */
export class Rayo {
  readonly objeto = new THREE.Group();
  private marca: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private seg = 0;
  private cayo = false;

  constructor(private bloque: Vec3) {
    this.marca = new THREE.Mesh(new THREE.RingGeometry(RADIO - 0.22, RADIO, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    this.objeto.position.set(bloque[0] + 0.5, bloque[1] + 1.05, bloque[2] + 0.5);
    this.objeto.add(this.marca);
    sonar({ tono: 900, hasta: 2400, dura: AVISO, onda: 'triangle', volumen: 0.03 });
  }

  /** Devuelve false cuando terminó. */
  actualizar(j: Juego, dt: number): boolean {
    this.seg += dt;
    const t = Math.min(1, this.seg / AVISO);
    this.marca.scale.setScalar(1.5 - t * 0.5);
    this.marca.material.opacity = 0.25 + t * 0.65;
    if (!this.cayo && this.seg >= AVISO) { this.cayo = true; this.caer(j); }
    if (this.seg < AVISO + VISIBLE) return true;
    this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    return false;
  }

  /** El suelo donde cayó se funde y queda un cuarzo. */
  private caer(j: Juego): void {
    const [x, y, z] = this.bloque, p = j.jugador.pos, dx = p[0] - x - 0.5, dz = p[2] - z - 0.5, d = Math.hypot(dx, dz, p[1] - y - 1);
    this.marca.visible = false;
    this.objeto.add(descarga());
    tronar(d);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) j.render.tiempo.destello = 1 / (1 + d / 20);
    j.render.particulas.estallar([x, y + 1, z], { arriba: '#fff6d6', lado: '#a5fff0' }, 40);
    // Sólo cambia suelo natural: nunca toca lo construido.
    const suelo = j.registro.bloques[j.mundo.get(x, y, z)]?.id;
    if (j.registro.existe(CUARZO) && y < 62 && !j.mundo.get(x, y + 1, z) && j.registro.biomas.some((b) => b.suelo.cima === suelo) && !j.jugador.ocupa([x, y + 1, z])) j.ponerBloque([x, y + 1, z], CUARZO);
    if (d < RADIO && alAire(j.mundo, p)) {
      const l = Math.hypot(dx, dz) || 1;
      j.herir(DANO, 'Te alcanzó un rayo.', { empuje: [(dx / l) * 6, 5, (dz / l) * 6] });
    }
  }
}

function descarga(): THREE.Group {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false }), arriba = new THREE.Vector3(0, 1, 0);
  const tramo = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), m);
    c.position.copy(a).addScaledVector(d, 0.5);
    c.quaternion.setFromUnitVectors(arriba, d.normalize());
    g.add(c);
  };
  const paso = (a: THREE.Vector3, s: number, alto: number) => new THREE.Vector3(a.x + (Math.random() - 0.5) * s, a.y + alto, a.z + (Math.random() - 0.5) * s);
  let a = new THREE.Vector3();
  for (let i = 0; i < 11; i++) {
    const b = paso(a, 3.4, 4);
    tramo(a, b, 0.13);
    if (i > 2 && Math.random() < 0.45) tramo(b, paso(b, 9, -3), 0.05);
    a = b;
  }
  return g;
}
