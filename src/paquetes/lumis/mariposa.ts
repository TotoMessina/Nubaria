import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';

/** Monarca, morfo azul y limonera: color del ala, del borde y si se le marcan las venas. */
const ESPECIES = [['#e0701a', '#17110e', true], ['#2f74c9', '#0f141f', false], ['#f0cf3f', '#5a4a1c', false]] as const;
const RAD = Math.PI / 180;
/** Largo del ala según el ángulo: un lóbulo adelante y otro atrás. */
const largo = (a: number) => Math.max(0.21 * Math.max(0, Math.cos((a - 36 * RAD) * 1.75)) ** 0.42, 0.155 * Math.max(0, Math.cos((a + 40 * RAD) * 1.7)) ** 0.38, 0.012);

function ala([fondo, borde, venas]: (typeof ESPECIES)[number]): THREE.BufferGeometry {
  return piel(paño(9, 44, (u, v) => { const a = (84 - v * 172) * RAD, r = largo(a) * u; return [Math.cos(a) * r, Math.sin(u * 3) * 0.004, Math.sin(a) * r]; }), (x, _y, z) => {
    const a = Math.atan2(z, x), t = Math.hypot(x, z) / largo(a);
    if (t > 0.94 && Math.sin(a * 34) > 0.6) return '#f4eee0';
    return t > 0.8 || (venas && t > 0.25 && Math.cos(a * 17) > 0.86) ? borde : fondo;
  }, 0.06);
}
/** Las formas se hacen una vez y las comparten todas. */
const hechas = new Map<number, THREE.BufferGeometry[]>();
function formas(especie: number): THREE.BufferGeometry[] {
  let g = hechas.get(especie);
  if (g) return g;
  const [der, izq] = par(ala(ESPECIES[especie]!)) as [THREE.BufferGeometry, THREE.BufferGeometry];
  hechas.set(especie, (g = [der, izq, unir(
    piel(lomo([[-0.1, -0.008, 0.002, 0.002], [-0.06, -0.004, 0.009, 0.009], [-0.01, 0, 0.008, 0.008], [0.025, 0.002, 0.013, 0.013], [0.055, 0.002, 0.007, 0.007]], 8, 14), '#1d1512', 0.3),
    piel(en(esfera(0.0095, 8), [0, 0.003, 0.064]), '#1d1512'),
    ...par(piel(miembro([[0.004, 0.008, 0.07, 0.0013], [0.016, 0.022, 0.105, 0.001], [0.026, 0.026, 0.125, 0.0025]], 4), '#1d1512')),
  )]));
  return g;
}

/** Una mariposa que revolotea alrededor del punto que lleva el grupo. */
export class Mariposa {
  readonly objeto = new THREE.Group();
  private alas: THREE.Mesh[];
  private seg = Math.random() * 20;
  private antes = new THREE.Vector3();
  constructor(n: number) {
    const m = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.03 }, 0.15), [der, izq, cuerpo] = formas(n % ESPECIES.length) as [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry];
    this.alas = [new THREE.Mesh(der, m), new THREE.Mesh(izq, m)];
    this.objeto.add(...this.alas, new THREE.Mesh(cuerpo, m));
  }
  volar(dt: number, vel: THREE.Vector3): void {
    this.seg += dt;
    const s = this.seg, p = this.objeto.position, r = this.objeto.rotation;
    this.antes.copy(p);
    // Vuelo irregular: sube a saltitos y cambia de rumbo todo el tiempo.
    p.set(Math.sin(s * 1.3) * 0.5 + Math.sin(s * 3.1) * 0.12, Math.sin(s * 2.2) * 0.22 + Math.abs(Math.sin(s * 5)) * 0.1, Math.cos(s * 1.1) * 0.5 + Math.cos(s * 2.7) * 0.12);
    const vx = vel.x + (p.x - this.antes.x) / Math.max(dt, 0.001), vz = vel.z + (p.z - this.antes.z) / Math.max(dt, 0.001), falta = Math.atan2(vx, vz) - r.y;
    r.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-dt * 5));
    r.x = -0.35;
    // Aletea y de a ratos planea.
    const abre = Math.sin(s * 0.9) > 0.75 ? 0.25 + Math.sin(s * 5) * 0.08 : 0.35 + Math.sin(s * 21) * 0.95;
    this.alas[0]!.rotation.z = abre;
    this.alas[1]!.rotation.z = -abre;
  }
}
