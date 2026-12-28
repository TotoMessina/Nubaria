import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA: Color = '#9a6f45', OSCURA: Color = '#5f4329', CLARA: Color = '#b98a5a', HIERRO: Color = '#45413f', LONA: Color = '#e9dcc0', ROJO: Color = '#a8443c', ORO: Color = '#e0b354';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.006), color, pos, [1, 1, 1], giro);
const LADOS = [-1, 1] as const;
export const material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.35);
const luz = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
/** Radio de las ruedas y altura del piso del carro. */
const RADIO = 0.46;
export const PISO = 0.74, ASIENTO = 1.12;

/** El carro mira hacia +z. */
const carro = (): G => unir(
  ...[-3, -2, -1, 0, 1, 2, 3].map((i) => caja([0.2, 0.06, 2.5], i % 2 ? MADERA : CLARA, [i * 0.205, PISO - 0.03, 0])),
  ...LADOS.flatMap((k) => [caja([0.05, 0.16, 2.5], MADERA, [k * 0.72, PISO + 0.12, 0]), caja([0.05, 0.12, 2.5], CLARA, [k * 0.74, PISO + 0.33, 0]), ...[-1.15, -0.4, 0.4, 1.15].map((z) => caja([0.06, 0.48, 0.07], OSCURA, [k * 0.73, PISO + 0.18, z]))]),
  caja([1.46, 0.36, 0.05], MADERA, [0, PISO + 0.18, -1.23]), caja([1.3, 0.08, 0.34], CLARA, [0, ASIENTO - 0.04, 0.95]), ...LADOS.map((k) => caja([0.07, 0.34, 0.3], OSCURA, [k * 0.55, PISO + 0.16, 0.95])),
  ...[-0.78, 0.78].map((z) => pieza(new THREE.CylinderGeometry(0.045, 0.045, 1.66, 8), HIERRO, [0, RADIO, z], [1, 1, 1], [0, 0, Math.PI / 2])), ...[-0.78, 0.78].flatMap((z) => LADOS.map((k) => caja([0.09, 0.26, 0.12], OSCURA, [k * 0.55, 0.58, z]))),
  // La vara, entre los dos ciervos, y el yugo.
  caja([0.07, 0.07, 2.1], OSCURA, [0, 0.78, 2.2]), caja([1.25, 0.06, 0.06], OSCURA, [0, 0.98, 2.95]), caja([0.05, 0.2, 0.05], OSCURA, [0, 0.88, 2.95]),
  // Un poste con farol atrás y banderines.
  caja([0.06, 1.7, 0.06], OSCURA, [0.66, PISO + 0.85, -1.18]), caja([0.06, 1.7, 0.06], OSCURA, [-0.66, PISO + 0.85, -1.18]), caja([1.38, 0.05, 0.05], OSCURA, [0, PISO + 1.68, -1.18]),
  ...[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => pieza(new THREE.CylinderGeometry(0.1, 0.0, 0.24, 3), i % 2 ? ROJO : ORO, [x, PISO + 1.53, -1.18], [1, 1, 0.12])),
  // Mantas y baúl.
  caja([0.62, 0.34, 0.4], OSCURA, [0.36, PISO + 0.18, -0.95]), caja([0.64, 0.05, 0.42], ORO, [0.36, PISO + 0.33, -0.95]), ...[0, 1, 2].map((i) => pieza(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 14), [ROJO, LONA, '#3f6f8c' as Color][i]!, [-0.36, PISO + 0.1 + (i === 2 ? 0.17 : 0), -0.98 + (i === 1 ? 0.21 : i === 2 ? 0.1 : 0)], [1, 1, 1], [0, 0, Math.PI / 2])),
);
const rueda = (): G => unir(
  pieza(new THREE.TorusGeometry(RADIO - 0.04, 0.04, 8, 28), OSCURA, [0, 0, 0], [1, 1, 1.3], [0, Math.PI / 2, 0]), pieza(new THREE.TorusGeometry(RADIO, 0.014, 6, 28), HIERRO, [0, 0, 0], [1, 1, 3], [0, Math.PI / 2, 0]),
  pieza(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12), HIERRO, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), ...vuelta(8, (c, s, a) => pieza(new THREE.CylinderGeometry(0.018, 0.022, RADIO - 0.08, 6), CLARA, [0, c * (RADIO / 2), s * (RADIO / 2)], [1, 1, 1], [a * 0 + Math.atan2(s, c), 0, 0])),
);
const saco = (): G => unir(pieza(torno([[0, 0], [0.17, 0.01], [0.22, 0.12], [0.2, 0.27], [0.1, 0.38], [0.07, 0.41], [0.13, 0.48], [0, 0.46]], 16), '#c9ab78', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.075, 0.016, 6, 16), ROJO, [0, 0.405, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
/** Una nubecita bajo cada casco. */
const nube = (): G => unir(...([[0, 0, 0.16], [0.13, 0.01, 0.11], [-0.13, 0.01, 0.11], [0, 0.01, 0.12]] as const).map(([x, y, r], i) => pieza(bola(r, 10), '#f7f4ff', [x, y, i === 3 ? 0.13 : 0], [1, 0.45, 1])));
const hechos = new Map<string, G>(), de = (id: string, f: () => G) => { let g = hechos.get(id); if (!g) hechos.set(id, (g = f())); return g; };
/** Las geometrías se comparten: no se sueltan. */
export const mallaSaco = (): THREE.Mesh => new THREE.Mesh(de('saco', saco), material);
export const mallaNube = (): THREE.Mesh => new THREE.Mesh(de('nube', nube), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false }));
export const DONDE: readonly Tres[] = [[-0.45, PISO, -0.45], [0.45, PISO, -0.45], [-0.45, PISO, 0.05], [0.45, PISO, 0.05]];
export class DibujoCarro {
  readonly objeto = new THREE.Group();
  private ruedas: THREE.Mesh[];
  private sacos: THREE.Mesh[];
  constructor() {
    this.objeto.name = 'caravana';
    this.objeto.add(new THREE.Mesh(de('carro', carro), material));
    this.ruedas = LADOS.flatMap((k) => [-0.78, 0.78].map((z) => { const r = new THREE.Mesh(de('rueda', rueda), material); r.position.set(k * 0.86, RADIO, z); this.objeto.add(r); return r; }));
    this.sacos = DONDE.map((p, i) => { const s = mallaSaco(); s.position.set(...p); s.rotation.y = i * 1.3; this.objeto.add(s); return s; });
    const f = new THREE.Mesh(de('farol', () => bola(0.09, 10)), luz); f.position.set(0, PISO + 1.32, -1.18); this.objeto.add(f);
  }
  actualizar(anda: number, sacos: number): void { for (const r of this.ruedas) r.rotation.x += anda / RADIO; this.sacos.forEach((s, i) => { s.visible = i < sacos; }); }
}

/* ---- La posta ---- */
export const posta = (): G => unir(
  caja([0.12, 1.75, 0.12], OSCURA, [0, 0.875, 0]), caja([0.5, 0.05, 0.06], OSCURA, [0.24, 1.62, 0]), pieza(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5), HIERRO, [0.42, 1.54, 0]),
  pieza(torno([[0, 0.2], [0.09, 0.16], [0.075, 0.15], [0.075, 0.02], [0.09, 0.0], [0, 0]], 6), HIERRO, [0.42, 1.28, 0], [0.8, 1, 0.8]), pieza(bola(0.075, 10), '#ffd98a', [0.42, 1.36, 0]),
  caja([0.74, 0.3, 0.05], CLARA, [0, 1.15, 0.085]), caja([0.66, 0.22, 0.02], LONA, [0, 1.15, 0.115]), pieza(new THREE.TorusGeometry(0.075, 0.012, 6, 16), ROJO, [-0.13, 1.12, 0.128]), pieza(new THREE.TorusGeometry(0.075, 0.012, 6, 16), ROJO, [0.13, 1.12, 0.128]), caja([0.42, 0.06, 0.012], ROJO, [0, 1.21, 0.128]),
  ...vuelta(5, (c, s) => pieza(bola(0.11, 7), '#8d8a84', [c * 0.17, 0.05, s * 0.17], [1, 0.75, 1])),
);
export const postaChica = (): G => posta().scale(0.42, 0.42, 0.42).translate(0, -0.36, 0);
