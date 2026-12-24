import * as THREE from 'three';
import { en, esfera, espejo, lomo, miembro, paño, par, piel } from '../../render/animales';
import { unir, vuelta } from '../../render/piezas';
import { Figura } from '../fauna/dibujo';
import type { DeTierra } from '../fauna/suelo';
import { FiguraRes } from '../granja/figuras';
import { CRECE, type Res } from '../granja/reses';
import type { Aguila } from './aguila';

type G = THREE.BufferGeometry;
const PARDO = '#4a3424', OSCURO = '#2c2019', DORADO = '#b98a4e', PICO = '#e0a93a';

/** Cabra montés: más robusta que la del llano, con barba y cuernos anillados hacia atrás. */
export class FiguraMontes extends FiguraRes {
  private dato: Res;
  constructor(k: number) {
    super('cabras', k % 2 ? 2 : 1);
    this.objeto.name = 'cabra-montes';
    this.dato = { especie: 'cabras', color: 0, tam: 1.12 + (k % 3) * 0.05, rinde: 1, pos: [0, 0, 0], casa: [0, 0, 0], edad: CRECE, descanso: 0, busca: 0, falta: 0, contenta: 0, mia: false };
    const curva = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2.5; return [0.055 + i * 0.012, 0.24 + Math.sin(a) * 0.3, 0.12 - (1 - Math.cos(a)) * 0.24, 0.044 * (1 - i * 0.095)] as [number, number, number, number]; });
    this.parte('montes-cuernos', () => unir(...[(g: G) => g, espejo].map((f) => f(unir(
      piel(miembro(curva, 8, 24), '#6b5a45', 0.18),
      ...curva.slice(1, 7).map(([x, y, z, r]) => piel(en(new THREE.TorusGeometry(r * 1.02, r * 0.2, 5, 10), [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]), '#4d4032', 0.1)),
    )))), [0, 0, 0], this.cabeza);
  }
  seguir(l: DeTierra, dt: number): void { this.mover(l, this.dato, dt); }
}

export class FiguraAguila extends Figura {
  private alas: { hombro: THREE.Group; muneca: THREE.Group; k: number }[];
  private plegadas: THREE.Mesh;
  constructor() {
    super();
    this.objeto.name = 'aguila';
    this.parte('aguila-cuerpo', () => unir(
      piel(lomo([[-0.28, 0.17, 0.015, 0.012], [-0.2, 0.165, 0.06, 0.045], [-0.05, 0.16, 0.1, 0.09], [0.08, 0.175, 0.095, 0.095], [0.17, 0.22, 0.06, 0.066], [0.23, 0.255, 0.052, 0.052], [0.28, 0.255, 0.034, 0.036], [0.295, 0.25, 0.014, 0.016]], 16, 30), (_x, y, z) => (z > 0.13 ? DORADO : y < 0.12 ? '#5e4330' : PARDO), 0.14),
      piel(miembro([[0, 0.253, 0.28, 0.022], [0, 0.25, 0.325, 0.018], [0, 0.222, 0.35, 0.004]], 8), (_x, _y, z) => (z > 0.325 ? '#33312f' : PICO), 0.04),
      ...par(unir(piel(en(esfera(0.012, 8), [0.041, 0.27, 0.245], [0.5, 1, 1]), PICO, 0), piel(en(esfera(0.007, 6), [0.045, 0.27, 0.247], [0.5, 1, 1]), '#0b0908', 0))),
      ...[-3, -2, -1, 0, 1, 2, 3].map((q) => piel(en(paño(5, 2, (u, v) => [(v - 0.5) * 0.06, 0, -u * 0.24]), [q * 0.016, 0.168, -0.2], [1, 1, 1], [0, q * 0.12, 0]), (_x, _y, z) => (z < -0.38 ? OSCURO : '#7b5b3d'), 0.08)),
      ...par(unir(piel(miembro([[0.04, 0.1, 0, 0.022], [0.042, 0.05, 0, 0.014], [0.042, 0.02, 0.01, 0.011]], 7), PICO, 0.05), ...[-0.5, 0, 0.5].map((a) => piel(miembro([[0.042, 0.015, 0.01, 0.009], [0.042 + Math.sin(a) * 0.04, 0.008, 0.01 + Math.cos(a) * 0.05, 0.004]], 5), '#33312f', 0)))),
    ));
    this.plegadas = this.parte('aguila-plegadas', () => unir(...par(piel(lomo([[-0.36, 0.17, 0.004, 0.012], [-0.2, 0.17, 0.016, 0.04], [0, 0.18, 0.024, 0.075], [0.12, 0.2, 0.01, 0.04]], 8, 16).translate(0.09, 0, 0), (_x, _y, z) => (z < -0.18 ? OSCURO : PARDO), 0.14))));
    // Las puntas quedan abiertas, como dedos.
    const dentro = () => piel(paño(10, 5, (u, v) => [u * 0.42, 0.014 * Math.sin(v * Math.PI), 0.07 + Math.sin(u * 1.9) * 0.05 - v * 0.24]), (_x, _y, z) => (z < -0.08 ? OSCURO : PARDO), 0.12);
    const fuera = () => unir(piel(paño(6, 5, (u, v) => [u * 0.24, 0.01 * Math.sin(v * Math.PI), -v * 0.24 * (1 - u * 0.25)]), (_x, _y, z) => (z < -0.14 ? OSCURO : PARDO), 0.12),
      ...[0, 1, 2, 3, 4].map((q) => piel(en(paño(5, 2, (u, v) => [u * (0.3 - q * 0.02), 0.03 * u * u, (v - 0.5) * 0.045 * (1 - u * 0.5)]), [0.2, 0.004 * q, -0.015 - q * 0.042], [1, 1, 1], [0, -0.05 + q * 0.17, 0]), OSCURO, 0.06)));
    this.alas = [1, -1].map((k) => {
      const hombro = new THREE.Group(), muneca = new THREE.Group(), lado = (f: () => G) => () => (k > 0 ? f() : espejo(f()));
      hombro.position.set(k * 0.06, 0.22, 0.03);
      muneca.position.set(k * 0.42, 0, 0.115);
      hombro.add(muneca);
      this.objeto.add(hombro);
      this.parte(`aguila-dentro${k}`, lado(dentro), [0, 0, 0], hombro);
      this.parte(`aguila-fuera${k}`, lado(fuera), [0, 0, 0], muneca);
      return { hombro, muneca, k };
    });
  }
  actualizar(g: Aguila, dt: number): void {
    const posada = g.animo === 'posada', pica = g.animo === 'pica', s = this.seg;
    this.ubicar(g.pos, g.rumbo, dt, 1.7);
    this.objeto.rotation.order = 'YXZ';
    this.objeto.rotation.z = g.inclina;
    this.objeto.rotation.x = posada ? 0 : Math.max(-0.5, Math.min(1, -g.vel[1] * 0.08));
    this.plegadas.visible = posada;
    const golpe = g.bate ? Math.sin(s * 6) : 0.12, luego = g.bate ? Math.sin(s * 6 - 0.8) : -0.1;
    for (const a of this.alas) {
      a.hombro.visible = !posada;
      a.hombro.rotation.set(0, pica ? a.k * 0.7 : 0, a.k * (0.1 + golpe * 0.45));
      a.muneca.rotation.set(0, a.k * (pica ? 0.7 : 0.08), a.k * luego * 0.4);
    }
  }
}

/* ---- Lo que se pone o se lleva ---- */
export const palos = (n: number, r: number, alto: number, color: string): G[] => vuelta(n, (c, s, a, i) => piel(en(miembro([[-0.22, 0, 0, 0.018], [0, 0.02, 0, 0.022], [0.22, 0, 0, 0.015]], 5), [c * r, alto + (i % 3) * 0.045, s * r], [1, 1, 1], [0, -a + Math.PI / 2 + (i % 2 ? 0.3 : -0.2), 0]), i % 2 ? color : '#6d543b', 0.2));
