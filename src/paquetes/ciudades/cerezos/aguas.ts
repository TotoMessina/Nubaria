import * as THREE from 'three';
import type { Vec3 } from '../../../motor/tipos';
import { materialModelo } from '../../../render/materiales';
import { materialVidrio } from '../../../render/vidrio';
import { Pincel } from '../pincel';
import type { Edificio } from '../tipos';
import * as M from './modelos';

type UV = readonly [u: number, v: number];
/** Las dos filas de canales que cruzan el jardín, y las cuatro columnas que las unen. */
export const ARRIBA = -10, ABAJO = -5, COLUMNAS = [-8, -4, 4, 8] as const;
/** Donde se suelta el farol, y donde se mete debajo de la casa. */
export const SALIDA: UV = [-8, -12], BOCA: UV = [-4, -1];
/** Los caños que dejan caer agua sobre el canal. */
export const CHORROS: readonly UV[] = [[-4, -8], [6, ARRIBA]];

const enFila = (v: number, a: number, b: number): UV[] => Array.from({ length: b - a + 1 }, (_, i) => [a + i, v] as const), enColumna = (u: number, a: number, b: number): UV[] => Array.from({ length: b - a + 1 }, (_, i) => [u, a + i] as const);
/** Todas las celdas con agua. */
export const CANAL: readonly UV[] = [...new Map([...enFila(ARRIBA, -8, 8), ...enFila(ABAJO, -8, 8), ...enColumna(-8, SALIDA[1], ABAJO), ...enColumna(-4, ARRIBA, BOCA[1]), ...enColumna(4, ARRIBA, ABAJO), ...enColumna(8, ARRIBA, ABAJO)].map((c) => [c.join(), c])).values()];

/** Los cinco cruces con timón. Cada uno manda el agua a uno de dos lados; `va` es el cruce que sigue, y sin él ahí se termina. */
export const TIMONES: readonly { en: UV; lados: readonly [{ hacia: UV; va?: number }, { hacia: UV; va?: number }] }[] = [
  { en: [-8, ARRIBA], lados: [{ hacia: [-4, ARRIBA], va: 1 }, { hacia: [-8, ABAJO] }] },
  { en: [-4, ARRIBA], lados: [{ hacia: [4, ARRIBA], va: 2 }, { hacia: [-4, ABAJO], va: 4 }] },
  { en: [4, ARRIBA], lados: [{ hacia: [8, ARRIBA] }, { hacia: [4, ABAJO], va: 3 }] },
  { en: [4, ABAJO], lados: [{ hacia: [-4, ABAJO], va: 4 }, { hacia: [8, ABAJO] }] },
  { en: [-4, ABAJO], lados: [{ hacia: [-8, ABAJO] }, { hacia: BOCA }] },
];
/** Como se encuentran: todos al revés. */
export const PUESTOS: readonly number[] = [1, 1, 0, 1, 0];
export type Fin = 'casa' | 'encalla' | 'apaga';

/** Por dónde va un farol con los timones así, y cómo termina. */
export function recorrido(puestos: readonly number[]): { puntos: UV[]; fin: Fin; ultimo: number } {
  const puntos: UV[] = [SALIDA, TIMONES[0]!.en];
  for (let i = 0; ;) {
    const { hacia, va } = TIMONES[i]!.lados[puestos[i]!]!, de = puntos.at(-1)!;
    // Si en el tramo hay un chorro, llega hasta ahí.
    const moja = CHORROS.find(([u, v]) => u >= Math.min(de[0], hacia[0]) && u <= Math.max(de[0], hacia[0]) && v >= Math.min(de[1], hacia[1]) && v <= Math.max(de[1], hacia[1]));
    puntos.push(moja ?? hacia);
    if (moja) return { puntos, fin: 'apaga', ultimo: i };
    if (va === undefined) return { puntos, fin: hacia === BOCA ? 'casa' : 'encalla', ultimo: i };
    i = va;
  }
}
/** El camino bueno, para los que navegan solos. */
const BUENO = [0, 0, 1, 0, 1], PASEAN = 7, METROS = 2.4, AGUA = -0.1, GIRA = 5;
const largo = (l: readonly UV[]): number => l.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - l[i]![0], p[1] - l[i]![1]), 0);
/** En qué punto está después de andar `d` metros. */
function punto(l: readonly UV[], d: number): UV {
  for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1]!, l[i]!], t = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= t) return [a[0] + (b[0] - a[0]) * d / t, a[1] + (b[1] - a[1]) * d / t]; d -= t; }
  return l.at(-1)!;
}

/** Las tablas de los timones y los faroles que navegan: todo lo que se mueve en el jardín. */
export class Aguas {
  readonly objeto = new THREE.Group();
  private formas = { tabla: M.tabla(), balsa: M.balsa(), luz: M.luzBalsa() };
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  private tablas: { malla: THREE.Mesh; ang: number; va: number }[];
  private pasean: THREE.Group[];
  private viaja: THREE.Group;
  private tiempo = 0;
  private viaje: { puntos: readonly UV[]; d: number; largo: number } | null = null;
  private p: Pincel;

  constructor({ pos: [x, y, z], giro }: Edificio) {
    this.p = new Pincel(undefined as never, x, y, z, giro);
    this.tablas = TIMONES.map(({ en }) => { const malla = new THREE.Mesh(this.formas.tabla, this.material); malla.position.set(...this.lugar(en, AGUA + 0.1)); malla.castShadow = true; this.objeto.add(malla); return { malla, ang: 0, va: 0 }; });
    const farol = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(this.formas.balsa, this.material), new THREE.Mesh(this.formas.luz, materialVidrio(true))); g.visible = false; this.objeto.add(g); return g; };
    this.viaja = farol(); this.pasean = Array.from({ length: PASEAN }, farol);
  }
  private lugar([u, v]: UV, h: number): Vec3 { const [x, y, z] = this.p.en(u, 0, v); return [x + 0.5, y + h, z + 0.5]; }
  /** La tabla tapa el lado por donde no se va. */
  poner(puestos: readonly number[], yaMismo = false): void {
    puestos.forEach((k, i) => {
      const { en, lados } = TIMONES[i]!, t = this.tablas[i]!, a = this.lugar(en, 0), b = this.lugar(lados[1 - k]!.hacia, 0);
      t.va = Math.atan2(b[0] - a[0], b[2] - a[2]);
      if (yaMismo) t.malla.rotation.y = t.ang = t.va;
    });
  }
  get navega(): boolean { return !!this.viaje; }
  soltar(puntos: readonly UV[]): void { this.viaje = { puntos, d: 0, largo: largo(puntos) }; }
  private flotar(g: THREE.Group, l: readonly UV[], d: number, n: number): void {
    const [x, y, z] = this.lugar(punto(l, d), AGUA + Math.sin(this.tiempo * 1.7 + n * 2.1) * 0.025);
    g.position.set(x, y, z); g.rotation.set(Math.sin(this.tiempo * 1.3 + n) * 0.05, this.tiempo * 0.25 + n, Math.cos(this.tiempo * 1.1 + n) * 0.05);
  }
  /** Devuelve verdadero cuando el farol que se soltó llega a donde iba. */
  mover(dt: number, fiesta: boolean): boolean {
    this.tiempo += dt;
    for (const t of this.tablas) { const falta = Math.atan2(Math.sin(t.va - t.ang), Math.cos(t.va - t.ang)); t.ang += falta * Math.min(1, dt * GIRA); t.malla.rotation.y = t.ang; }
    const bueno = recorrido(BUENO).puntos, total = largo(bueno);
    this.pasean.forEach((g, i) => { g.visible = fiesta && !this.viaje; if (g.visible) this.flotar(g, bueno, (this.tiempo * 0.55 + (i / PASEAN) * total) % total, i); });
    this.viaja.visible = !!this.viaje;
    if (!this.viaje) return false;
    this.viaje.d += dt * METROS;
    this.flotar(this.viaja, this.viaje.puntos, this.viaje.d, 0);
    if (this.viaje.d < this.viaje.largo) return false;
    this.viaje = null;
    return true;
  }
  borrar(): void { for (const f of Object.values(this.formas)) f.dispose(); this.material.dispose(); this.objeto.removeFromParent(); }
}
