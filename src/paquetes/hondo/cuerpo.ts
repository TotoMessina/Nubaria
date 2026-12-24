import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir, vuelta } from '../../render/piezas';
import { NUDOS } from './combate';

const ANCHO = 7, LARGO = 6, COLA = -14.5, LADOS = 48;
const LOMO = '#2f3b47', PANZA = '#c4c8c4', SOGA = '#c0a06a', PERCEBE = '#cfcabb';
/** Los nudos van repartidos por delante del hocico. */
const angulo = (k: number) => (k - (NUDOS - 1) / 2) * 0.42;
const enArco = (a: number) => new THREE.Vector3(Math.sin(a) * (ANCHO + 0.3), -1.2, Math.cos(a) * (LARGO + 0.4));
const enBorde = (k: number) => enArco(angulo(k));

/** De la base de la cola al hocico: [largo, alto, medio ancho, medio alto]. */
const CORTES: Corte[] = [[-15.4, 0.7, 0.5, 0.85], [-12, 0.6, 1.2, 1.5], [-8, 0.5, 2.6, 2.4], [-3, 0.5, 4.1, 3.2], [1, 0.4, 4.7, 3.2], [3.4, 0.1, 4.3, 2.7], [4.9, -0.2, 3.1, 1.9], [5.8, -0.45, 1.6, 1.0], [6.1, -0.5, 0.4, 0.3]];
const corte = (z: number) => corteEn(CORTES, z);
/** Un punto sobre la piel. `a` da la vuelta al cuerpo: 0 es el costado y π/2, el lomo. */
const enPiel = (z: number, a: number, afuera = 0): [number, number, number] => { const [, y, an, al] = corte(z); return [Math.cos(a) * (an + afuera), y + Math.sin(a) * (al + afuera), z]; };

/** Boya de pesca: naranja, con una faja clara y su ojal. */
export const boya = (r: number) => unir(
  piel(esfera(r, 20), (_x, y) => (Math.abs(y) < r * 0.2 ? '#efe9dc' : '#d9532c'), 0.08),
  piel(en(new THREE.TorusGeometry(r * 0.2, r * 0.07, 6, 14), [0, r * 1.12, 0]), '#3b3a3c'),
  piel(miembro([[0, r * 1.2, 0, r * 0.05], [r * 0.25, r * 1.6, r * 0.1, r * 0.05], [-r * 0.1, r * 2, 0, r * 0.045], [r * 0.15, r * 2.4, r * 0.05, r * 0.04]], 6), SOGA, 0.2),
);
const percebes = (z: number, a: number, cuantos: number, radio: number) => Array.from({ length: cuantos }, (_, i) => {
  const g = i * 2.4, d = Math.sqrt(i / cuantos) * radio, r = 0.07 + ((i * 7) % 5) * 0.018;
  return piel(en(new THREE.CylinderGeometry(r * 0.5, r, r * 0.8, 7), enPiel(z + Math.cos(g) * d, a + (Math.sin(g) * d) / 3.5, r * 0.2), [1, 1, 1], [0, 0, a - Math.PI / 2]), PERCEBE, 0.2);
});

/** El Hondo: una ballena jorobada con el hocico enredado en redes viejas, atadas en cinco nudos. Mira hacia +z. */
export class Cuerpo {
  readonly objeto = new THREE.Group();
  private cola = new THREE.Group();
  private punta = new THREE.Group();
  private aletas: THREE.Group[] = [];
  private nudos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  private redes: THREE.Mesh[] = [];
  private cerrados: THREE.Mesh;
  private abiertos: THREE.Mesh;
  private seg = 0;

  constructor() {
    this.objeto.name = 'hondo';
    const cuero = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.38 }, 0.45), soga = materialModelo({ vertexColors: true, roughness: 0.95 }, 0.8);
    const poner = (a: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = cuero) => { const x = new THREE.Mesh(g, m); a.add(x); return x; };
    const manchada = (x: number, y: number, z: number) => {
      const [, cy, an, al] = corte(z), a = Math.atan2((y - cy) / al, x / an), alto = Math.sin(a) + Math.sin(z * 1.3 + x) * 0.06;
      if (alto > -0.32) return alto > -0.2 ? LOMO : '#5b6670';
      // Surcos de la garganta, del mentón al ombligo.
      return z > -4 && Math.round((a / (Math.PI * 2)) * LADOS + LADOS) % 2 ? '#56616a' : PANZA;
    };
    poner(this.objeto, unir(
      piel(lomo(CORTES, LADOS, 44), manchada, 0.09),
      // Aleta del lomo, sobre una joroba baja.
      piel(paño(8, 6, (u, v) => [(v - 0.5) * 0.5 * (1 - u) ** 0.7 * Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, v))), 0.6 + u * 1.15, -8.2 - u * 1.3 + (0.5 - v) * 2.6 * (1 - u) ** 0.8]).translate(0, 2.1, 0), LOMO, 0.08),
      // Boca, larga y curva hacia abajo al llegar al ojo.
      ...par(piel(miembro([6, 5.7, 5.2, 4.4, 3.4, 2.7, 2.2].map((z, i) => [...enPiel(z, -0.1 - Math.max(0, i - 4) * 0.12, 0.02), i === 6 ? 0.03 : 0.08] as [number, number, number, number]), 6, 24), '#141b21', 0)),
      // Bultos del hocico y percebes.
      ...[-0.7, 0, 0.7].flatMap((d) => [2.4, 3.3, 4.2, 5].map((z, i) => piel(en(esfera(0.17 - i * 0.015, 10), enPiel(z + Math.abs(d) * 0.3, Math.PI / 2 + d, 0), [1, 0.7, 1]), '#3d4954', 0.08))),
      ...par(unir(...[1.7, 2.8, 3.8, 4.8].map((z) => piel(en(esfera(0.13, 8), enPiel(z, 0.16, 0)), '#3d4954', 0.08)))),
      ...percebes(4.9, 1.2, 16, 0.75), ...percebes(3.2, -0.75, 18, 0.9), ...percebes(3.6, Math.PI + 0.6, 16, 0.85), ...percebes(-5, 0.9, 12, 0.8),
      // Espiráculos.
      ...par(piel(en(esfera(0.17, 10), [0.17, corte(0.6)[1] + corte(0.6)[3] + 0.02, 0.6], [0.4, 0.35, 1.7], [0, 0.22, 0]), '#0e1317', 0)),
    ));

    // Cola: la base gira y la punta la sigue.
    this.cola.position.set(0, 0.65, COLA);
    this.objeto.add(this.cola);
    poner(this.cola, piel(lomo([[-5, 0, 0.2, 0.34], [-3.6, 0, 0.3, 0.55], [-1.6, 0, 0.45, 0.8], [0.4, 0, 0.72, 1.02]], 18, 16), (_x, y) => (y < -0.45 ? '#8b9296' : LOMO), 0.09));
    this.punta.position.set(0, 0, -4.7);
    this.cola.add(this.punta);
    const medio = paño(16, 8, (u, v) => {
      const x = u * 3.9, filo = 0.4 - u * u * 1.75, atras = -1.5 + Math.sin(u * Math.PI) * 0.35 - u ** 3 * 0.75 + (u < 0.12 ? (0.12 - u) * 4 : 0) + Math.sin(u * 34) * 0.05;
      return [x, Math.sin(u * 2.5) * 0.18 + 0.13 * Math.sin(v * Math.PI) * (1 - u), filo + (atras - filo) * v];
    });
    poner(this.punta, unir(...par(piel(medio, (x, _y, z) => (z < -1.45 && x % 0.9 < 0.3 ? '#9aa3a5' : LOMO), 0.12))));

    // Aletas de los costados, muy largas y con el borde ondulado.
    for (const k of [1, -1]) {
      const a = new THREE.Group(), g = piel(lomo([[-0.5, 0, 0.75, 0.24], [1, 0, 0.95, 0.24], [3, 0, 0.8, 0.17], [5, 0, 0.55, 0.1], [6.2, 0, 0.12, 0.04]], 14, 24).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)), (_x, y, z) => (y < -0.03 ? '#d9dcd8' : z > 0.45 ? '#7f8a90' : LOMO), 0.1);
      a.position.set(k * 3.9, -1.1, 0.2);
      const bultos = [0.4, 1.2, 2.1, 3, 3.9, 4.8].map((x, i) => piel(en(esfera(0.17, 8), [x, 0, 0.86 - i * 0.075]), '#7f8a90', 0.1));
      const todo = unir(g, ...bultos);
      poner(a, k > 0 ? todo : par(todo)[1]!);
      this.objeto.add(a);
      this.aletas.push(a);
    }

    const ojo = (abierto: boolean) => unir(...par((() => {
      const [x, y, z] = enPiel(2.1, 0.02, 0), anillo = (r: number, g: number, c: string, sy: number) => piel(en(new THREE.TorusGeometry(r, g, 8, 22), [x + 0.02, y, z], [1, sy, 1], [0, Math.PI / 2 - 0.12, 0]), c, 0.06);
      return abierto
        ? unir(anillo(0.34, 0.1, '#4a5660', 0.75), piel(en(esfera(0.31, 18), [x - 0.1, y, z], [0.75, 0.78, 1]), '#1a100a', 0), piel(en(esfera(0.05, 8), [x + 0.12, y + 0.1, z + 0.09]), '#ffffff', 0))
        : unir(anillo(0.34, 0.1, '#4a5660', 0.6), piel(en(esfera(0.33, 16), [x - 0.1, y, z], [0.75, 0.62, 1]), '#39454f', 0.06), piel(miembro([[x + 0.13, y - 0.02, z - 0.3, 0.02], [x + 0.17, y - 0.1, z, 0.035], [x + 0.13, y - 0.02, z + 0.3, 0.02]], 6), '#11171b', 0));
    })()));
    const brillo = materialModelo({ vertexColors: true, roughness: 0.12 }, 0);
    this.cerrados = poner(this.objeto, ojo(false));
    this.abiertos = poner(this.objeto, ojo(true), brillo);

    for (let k = 0; k < NUDOS; k++) {
      const n = poner(this.objeto, unir(
        piel(new THREE.TorusKnotGeometry(0.42, 0.15, 84, 8, 2, 3), SOGA, 0.25),
        piel(en(new THREE.TorusKnotGeometry(0.3, 0.1, 56, 7, 3, 2), [0.05, -0.1, 0.05], [1, 1, 1], [1.2, 0.4, 0]), '#8f7347', 0.25),
        ...vuelta(3, (c, s) => piel(miembro([[c * 0.3, -0.3, s * 0.3, 0.05], [c * 0.5, -0.75, s * 0.45, 0.045], [c * 0.42, -1.15, s * 0.5, 0.03]], 6), SOGA, 0.25)),
      ), materialModelo({ vertexColors: true, roughness: 0.95, emissive: '#ff6a2c', emissiveIntensity: 0.05 }, 0.8)) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      n.position.copy(enBorde(k));
      this.nudos.push(n);
      this.redes.push(poner(this.objeto, red(k), soga));
    }
  }

  animar(dt: number, rotos: number, activo: boolean, despierto: boolean): void {
    this.seg += dt;
    const s = this.seg, r = Math.sin(s * 0.9);
    this.objeto.scale.set(1 + r * 0.012, 1 + r * 0.018, 1);
    this.cola.rotation.x = Math.sin(s * 0.75) * 0.17;
    this.punta.rotation.x = Math.sin(s * 0.75 - 0.9) * 0.34;
    this.aletas.forEach((a, i) => { const k = i ? -1 : 1; a.rotation.set(0.1 + Math.sin(s * 0.55 + 1) * 0.12, k * 0.5, k * (-0.42 + Math.sin(s * 0.55) * 0.2)); });
    this.nudos.forEach((n, k) => {
      const suyo = activo && k === rotos;
      n.visible = this.redes[k]!.visible = k >= rotos;
      n.rotation.set(Math.sin(s * 1.1 + k) * 0.12, angulo(k), Math.sin(s * 0.9 + k * 2) * 0.14);
      n.scale.setScalar(suyo ? 1.2 + Math.sin(s * 9) * 0.1 : 0.95);
      n.material.emissiveIntensity = suyo ? 0.6 + Math.sin(s * 9) * 0.25 : 0.03;
    });
    this.cerrados.visible = !despierto;
    this.abiertos.visible = despierto;
  }

  /** Dónde tiene que estar el cuerpo para que un nudo quede en `punto`, llegando desde el rumbo `a`. */
  posar(punto: Vec3, a: number, nudo: number): { pos: THREE.Vector3; giro: number } {
    const k = Math.min(nudo, NUDOS - 1), giro = Math.atan2(-Math.cos(a), -Math.sin(a)) - angulo(k);
    return { pos: new THREE.Vector3(...punto).sub(enBorde(k).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro)), giro };
  }
  dondeNudo(k: number): Vec3 {
    return enBorde(Math.min(k, NUDOS - 1)).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.objeto.rotation.y).add(this.objeto.position).toArray() as Vec3;
  }
}

/** El paño de red de un nudo: cuerdas que pasan por encima del hocico, cruces y una boya. */
function red(k: number): THREE.BufferGeometry {
  const a0 = angulo(k), partes: THREE.BufferGeometry[] = [], paso = 0.42;
  // Del arco de adelante hasta el lomo, apoyada en la piel.
  const punto = (a: number, t: number): [number, number, number] => {
    const p = enArco(a), x = p.x * (1 - 0.62 * t), z = p.z - t * 5.2, [, y, an, al] = corte(Math.min(6.05, z)), d = Math.abs(x) / (an + 0.09), suelta = p.y + Math.min(1, t * 6) * 0.5;
    return [x, z < 6.05 && d < 1 ? Math.max(suelta, y + (al + 0.09) * Math.sqrt(1 - d * d)) : suelta, z];
  };
  const cuerda = (n: number, f: (u: number) => [number, number, number], r: number, c: string) => partes.push(piel(miembro(Array.from({ length: n }, (_, i) => [...f(i / (n - 1)), r] as [number, number, number, number]), 5, n * 3), c, 0.2));
  for (const d of [-0.5, -0.17, 0.17, 0.5]) cuerda(16, (u) => punto(a0 + d * paso * Math.min(1, 0.15 + u * 3), u), 0.045, '#5f7a63');
  for (const t of [0.36, 0.5, 0.64, 0.8, 1]) cuerda(5, (u) => punto(a0 + (u - 0.5) * paso, t), 0.04, '#5f7a63');
  // La soga gruesa que une los nudos.
  cuerda(6, (u) => { const p = enArco(a0 + (u - 0.5) * paso); return [p.x, p.y - Math.sin(u * Math.PI * 2) ** 2 * 0.12, p.z]; }, 0.1, SOGA);
  const [x, y, z] = punto(a0 + paso * 0.3, 0.7);
  partes.push(boya(0.36).translate(x, y + 0.3, z));
  return unir(...partes);
}
