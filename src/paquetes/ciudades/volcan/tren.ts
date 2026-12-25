import * as THREE from 'three';
import type { Vec3 } from '../../../motor/tipos';
import { materialModelo } from '../../../render/materiales';
import { maza, rueda } from './modelos';
import { TREN } from './trazado';

/** Las tres ruedas que hay: el radio donde se tocan y cuántos dientes tienen. Sus sumas dan justo las distancias entre ejes. */
export const RUEDAS = [{ r: Math.SQRT1_2, dientes: 10, nombre: 'chica' }, { r: 2 - Math.SQRT1_2, dientes: 18, nombre: 'mediana' }, { r: 1 + Math.SQRT1_2, dientes: 24, nombre: 'grande' }] as const;
/** La primera y la última no se cambian. */
export const FIJA = 1;
/** Las que se encuentran puestas: ninguna es la que va. */
export const PUESTAS: readonly number[] = [0, 2, 1, 2];
const COLORES = ['#c2914a', '#b8693f', '#8b9098'] as const, VUELTA = 0.55, SUBE = 1.35;

const todas = (puestas: readonly number[]): number[] => [FIJA, ...puestas, FIJA];
/** Entre una rueda y la siguiente: menos que cero no se tocan, cero encajan, más que cero se traban. */
export function encaje(puestas: readonly number[], i: number): number {
  const l = todas(puestas), [a, b] = [TREN[i]!, TREN[i + 1]!], k = RUEDAS[l[i]!]!.r + RUEDAS[l[i + 1]!]!.r - Math.hypot(a[0] - b[0], a[1] - b[1]);
  return Math.abs(k) < 0.02 ? 0 : Math.sign(k);
}
/** Cuántas ruedas giran, contando la primera. */
export function giran(puestas: readonly number[]): number { let n = 1; while (n < TREN.length && !encaje(puestas, n - 1)) n++; return n; }

/** Las ruedas en la pared y la maza del martillo, que se mueven. */
export class Tren {
  readonly objeto = new THREE.Group();
  private ruedas: { malla: THREE.Mesh; talla: number; ang: number }[] = [];
  private maza: THREE.Mesh;
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, metalness: 0.15, roughness: 0.55 });
  private formas = RUEDAS.map(({ r, dientes }, i) => rueda(r, dientes, COLORES[i]!, 0.18));
  private tiempo = 0;
  private abajo = false;

  /** `ejes` van en el orden del tren y `frente` es hacia dónde mira la pared. */
  constructor(private ejes: readonly Vec3[], frente: readonly [number, number], martillo: Vec3) {
    this.objeto.rotation.y = 0;
    const giro = Math.atan2(frente[0], frente[1]);
    ejes.forEach(([x, y, z], i) => {
      const malla = new THREE.Mesh(this.formas[FIJA]!, this.material);
      // Apenas adelante una de otra, para que no parpadeen si se pisan.
      malla.position.set(x + 0.5 - frente[0] * (0.12 - i * 0.004), y + 0.5, z + 0.5 - frente[1] * (0.12 - i * 0.004));
      malla.rotation.order = 'YXZ'; malla.rotation.y = giro; malla.castShadow = malla.receiveShadow = true;
      this.objeto.add(malla); this.ruedas.push({ malla, talla: FIJA, ang: 0 });
    });
    this.maza = new THREE.Mesh(maza(), this.material);
    this.maza.position.set(martillo[0] + 0.5, martillo[1] + 0.86, martillo[2] + 0.5); this.maza.rotation.y = giro; this.maza.castShadow = true;
    this.objeto.add(this.maza);
  }
  /** Calza las ruedas que hay. Las que encajan quedan con el diente de una en el hueco de la otra. */
  calzar(puestas: readonly number[]): void {
    const l = todas(puestas);
    l.forEach((talla, i) => {
      const q = this.ruedas[i]!;
      q.talla = talla; q.malla.geometry = this.formas[talla]!;
      if (!i) return;
      const antes = this.ruedas[i - 1]!, [a, b] = [TREN[i - 1]!, TREN[i]!], na = RUEDAS[antes.talla]!.dientes, nb = RUEDAS[talla]!.dientes, hacia = Math.atan2(b[1] - a[1], b[0] - a[0]), paso = Math.PI * 2;
      // En qué parte del diente está la de antes, justo donde se tocan.
      const fase = ((hacia - antes.ang) * na) / paso;
      q.ang = hacia + Math.PI + ((fase + 0.5) * paso) / nb;
    });
    this.pintar();
  }
  private pintar(): void { for (const { malla, ang } of this.ruedas) malla.rotation.z = ang; }
  /** `andan` es cuántas ruedas giran. Avisa cuando la maza golpea. */
  mover(dt: number, andan: number, martilla: boolean): boolean {
    let sentido = 1;
    for (let i = 0; i < andan; i++, sentido = -sentido) { const q = this.ruedas[i]!; q.ang += sentido * dt * VUELTA * (RUEDAS[FIJA]!.dientes / RUEDAS[q.talla]!.dientes); }
    this.pintar();
    if (!martilla) return false;
    this.tiempo = (this.tiempo + dt / 2.4) % 1;
    // Sube despacio y cae de golpe.
    const t = this.tiempo, alto = t < 0.78 ? Math.sin((t / 0.78) * Math.PI / 2) : t < 0.86 ? 1 - ((t - 0.78) / 0.08) ** 2 : 0, golpe = t >= 0.86 && !this.abajo;
    this.maza.position.y = this.ejes[0]![1] - TREN[0]![1] + 1 + 0.86 + alto * SUBE;
    this.abajo = t >= 0.86;
    return golpe;
  }
  borrar(): void { for (const f of this.formas) f.dispose(); this.maza.geometry.dispose(); this.material.dispose(); }
}
