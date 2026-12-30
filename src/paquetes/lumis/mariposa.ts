import * as THREE from 'three';
import { en, esfera, lomo, miembro, paño, par, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { entreTonos, Manto, ojazo } from '../../render/manto';
import { unir } from '../../render/piezas';

/** Monarca, morfo azul y limonera: color del ala, del borde y si se le marcan las venas. */
const ESPECIES = [['#e0701a', '#17110e', true], ['#2f74c9', '#0f141f', false], ['#f0cf3f', '#5a4a1c', false]] as const;
const RAD = Math.PI / 180;
/** Largo del ala según el ángulo: un lóbulo adelante y otro atrás. */
const largo = (a: number) => Math.max(0.21 * Math.max(0, Math.cos((a - 36 * RAD) * 1.75)) ** 0.42, 0.155 * Math.max(0, Math.cos((a + 40 * RAD) * 1.7)) ** 0.38, 0.012);

function ala([fondo, borde, venas]: (typeof ESPECIES)[number]): THREE.BufferGeometry {
  const claro = entreTonos(fondo, '#fff0c0', 0.45), hondo = entreTonos(fondo, borde, 0.35);
  return piel(paño(12, 64, (u, v) => { const a = (84 - v * 172) * RAD, r = largo(a) * u * (1 - 0.035 * u * (0.5 + 0.5 * Math.cos(a * 17))); return [Math.cos(a) * r, Math.sin(u * 3) * 0.006 + 0.004 * u * Math.cos(a * 17), Math.sin(a) * r]; }), (x, _y, z) => {
    const a = Math.atan2(z, x), t = Math.hypot(x, z) / largo(a), adelante = a > -0.06;
    if (t > 0.86 && Math.sin(a * 34) > 0.35 && t < 0.97) return '#fff6e4';
    if (t > 0.78 || (venas && t > 0.22 && Math.cos(a * 17) > 0.88)) return borde;
    // Un lunar en cada lóbulo, y el color que se aclara desde el cuerpo.
    if (!venas && Math.hypot(t - 0.58, (a - (adelante ? 0.62 : -0.72)) * 0.8) < 0.1) return adelante ? borde : '#fff6e4';
    return t < 0.45 ? entreTonos(hondo, fondo, t / 0.45) : entreTonos(fondo, claro, (t - 0.45) / 0.4);
  }, 0.03);
}
const pelusa = () => { const p = new Manto(); for (let i = 0; i < 24; i++) { const y = 1 - ((i + 0.5) / 24) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * r, Math.sin(a) * r, y] as const; p.hoja({ de: [d[0] * 0.0135, 0.002 + d[1] * 0.0135, 0.027 + d[2] * 0.018], hacia: [d[0] * 0.4, d[1] * 0.4, -1], mira: d, largo: 0.014, ancho: 0.008, alza: 0.004, contraste: 0.4, tramos: 3, forma: 'mechon', tono: '#5a4334', punta: '#a5866a' }); } return p.pieza(); };
/** Las formas se hacen una vez y las comparten todas. */
const hechas = new Map<number, THREE.BufferGeometry[]>();
function formas(especie: number): THREE.BufferGeometry[] {
  let g = hechas.get(especie);
  if (g) return g;
  const [der, izq] = par(ala(ESPECIES[especie]!)) as [THREE.BufferGeometry, THREE.BufferGeometry];
  hechas.set(especie, (g = [der, izq, unir(
    piel(lomo([[-0.1, -0.008, 0.002, 0.002], [-0.075, -0.006, 0.0095, 0.0095], [-0.035, -0.001, 0.0105, 0.0105], [-0.008, 0, 0.008, 0.008], [0.025, 0.002, 0.0145, 0.0145], [0.052, 0.002, 0.009, 0.009]], 10, 20), (_x, _y, z) => (z < -0.012 && Math.sin(z * 330) > 0.5 ? '#6b5240' : '#33251f'), 0.05),
    // El pecho peludo, la cabeza con sus ojos y las antenas en bolita.
    pelusa(), piel(en(esfera(0.0125, 10), [0, 0.004, 0.062]), '#33251f', 0.05),
    ...par(unir(...ojazo({ pos: [0.0085, 0.0065, 0.066], dir: [0.8, 0.25, 0.55], r: 0.0078, iris: '#4a3428', pupila: 0.55, lados: 12 }))),
    ...par(unir(piel(miembro([[0.004, 0.013, 0.068, 0.0014], [0.016, 0.028, 0.098, 0.0011], [0.028, 0.031, 0.122, 0.0011]], 5, 8), '#33251f', 0), piel(en(esfera(0.0036, 7), [0.0285, 0.031, 0.124]), '#33251f', 0))),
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
