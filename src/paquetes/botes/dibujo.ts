import * as THREE from 'three';
import { en, miembro, paño, piel, type Tono } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { tubo, unir, type Tres } from '../../render/piezas';
import { BANCO, cuanto, type Bote } from './bote';

/* La proa apunta hacia −z y el agua está en y = 0. Hasta el borde de un canal (0,24) no puede pasar de 0,36 a cada lado. */
const LARGO = 1.76, ESCALAMO = -0.16, MADERA = '#8f6540', OSCURA = '#5f4128', CLARA = '#b98d5c';
const ancho = (u: number) => Math.min(1, Math.sin(Math.PI * Math.min(0.5, 0.001 + u * 0.8)) ** 0.8) * (1 - Math.max(0, u - 0.7) ** 1.4 * 1.3);
const borde = (u: number) => 0.3 + 0.55 * Math.max(0, 0.35 - u) ** 1.7 + 0.25 * Math.max(0, u - 0.75) ** 1.4;
const largo = (u: number) => (u - 0.5) * LARGO;
const tablas: Tono = (_x, y) => (Math.abs((((y + 1) * 9) % 1) - 0.5) > 0.4 ? OSCURA : MADERA);

const casco = (adentro: number) => paño(12, 26, (u, v) => {
  const a = (v - 0.5) * Math.PI, y0 = -0.15 + adentro + 0.2 * Math.max(0, 0.2 - u), b = borde(u), y = b - (b - y0) * Math.max(0, Math.cos(a)) ** 0.5;
  // Derecho hasta pasar el borde de un canal, y desde ahí se abre.
  return [Math.sign(a) * Math.abs(Math.sin(a)) ** 0.5 * Math.max(0.004, ancho(u) * (0.35 + Math.max(0, y - 0.2) * 0.6) - adentro), y, largo(u)];
});
const caja = (tam: Tres, pos: Tres) => en(new THREE.BoxGeometry(...tam), pos);
const cuerpo = () => {
  const baranda = (l: number): Tres[] => Array.from({ length: 11 }, (_, i) => { const u = i / 10, b = borde(u); return [l * ancho(u) * (0.35 + Math.max(0, b - 0.2) * 0.6), b, largo(u)]; });
  return unir(
    piel(casco(0), tablas, 0.12), piel(casco(0.03), '#70502f', 0.12),
    // El piso queda arriba del agua, para que no se vea adentro.
    piel(paño(10, 8, (u, v) => { const k = 0.05 + u * 0.92; return [(v - 0.5) * 2 * ancho(k) * 0.335, 0.03, largo(k)]; }), CLARA, 0.12),
    piel(paño(4, 10, (u, v) => { const w = ancho(1), b = borde(1), x = (v - 0.5) * 2 * w * 0.37; return [x, -0.12 + u * (b + 0.12), largo(1)]; }), OSCURA, 0.1),
    // La roda cierra la proa.
    piel(miembro([[0, -0.13, largo(0) + 0.05, 0.024], [0, 0.12, largo(0) - 0.005, 0.03], [0, borde(0) + 0.05, largo(0) - 0.03, 0.026]], 7, 6), OSCURA, 0.1),
    ...[-1, 1].map((l) => piel(tubo(baranda(l), 0.022, 1, 20, 6), OSCURA, 0.1)),
    piel(caja([0.66, 0.035, 0.2], [0, 0.2, BANCO]), CLARA, 0.1), piel(caja([0.5, 0.03, 0.12], [0, 0.18, 0.74]), CLARA, 0.1),
    ...[-1, 1].map((l) => piel(caja([0.03, 0.09, 0.05], [l * 0.38, 0.35, -0.16]), '#4a4642', 0.05)),
  );
};
/** Un cajón abierto delante del banco. */
const cajon = () => unir(
  ...[-1, 1].flatMap((l) => [piel(caja([0.5, 0.2, 0.025], [0, 0.14, -0.33 + l * 0.19]), MADERA, 0.12), piel(caja([0.025, 0.2, 0.38], [l * 0.24, 0.14, -0.33]), MADERA, 0.12)]),
  piel(caja([0.46, 0.02, 0.36], [0, 0.05, -0.33]), OSCURA, 0.1),
);
const bultos = () => unir(...([[-0.11, 0.19, -0.42, '#c9b288'], [0.11, 0.2, -0.38, '#b59a6c'], [0, 0.22, -0.23, '#d3bf98']] as const).map(([x, y, z, c]) => piel(en(new THREE.SphereGeometry(0.12, 9, 7), [x, y, z], [1, 0.8, 0.95]), c, 0.15)));
/** Sale del escálamo hacia +x, con el mango adentro. */
const remo = () => unir(piel(miembro([[-0.3, 0, 0, 0.017], [0.75, 0, 0, 0.014]], 6, 4), CLARA, 0.1), piel(caja([0.3, 0.012, 0.11], [0.86, 0, 0]), MADERA, 0.12));

export const maqueta = (): THREE.BufferGeometry => unir(cuerpo(), cajon(), remo().rotateY(Math.PI / 2 - 0.12).translate(0.3, 0.33, 0.3)).scale(0.19, 0.19, 0.19).rotateY(Math.PI / 2 - 0.4).translate(0, -0.02, 0);

const formas = { cuerpo, cajon, bultos, remo }, hechas = new Map<string, THREE.BufferGeometry>();
/** Las formas se comparten entre todos los botes. */
export const forma = (k: keyof typeof formas): THREE.BufferGeometry => { let g = hechas.get(k); if (!g) hechas.set(k, (g = formas[k]())); return g; };
let material: THREE.Material | undefined;

export class DibujoBote {
  readonly objeto = new THREE.Group();
  private carga: THREE.Mesh;
  private remos: THREE.Mesh[];
  private seg = Math.random() * 9;
  private guardados = 1;

  constructor() {
    material ??= materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }, 0.55);
    const sumar = (k: keyof typeof formas) => { const x = new THREE.Mesh(forma(k), material); x.castShadow = x.receiveShadow = true; this.objeto.add(x); return x; };
    sumar('cuerpo'); sumar('cajon');
    this.carga = sumar('bultos');
    this.remos = [1, -1].map((l) => { const x = sumar('remo'); x.position.set(l * 0.39, 0.39, ESCALAMO); x.rotation.order = 'YZX'; return x; });
  }
  actualizar(b: Bote, dt: number): void {
    this.seg += dt;
    const { objeto: o, seg } = this, k = b.flota ? (b.abordo ? 0.4 : 1) : 0;
    o.position.set(b.pos[0], b.pos[1] + Math.sin(seg * 1.7) * 0.012 * k, b.pos[2]);
    o.rotation.set(Math.sin(seg * 1.1) * 0.012 * k, -b.rumbo, Math.sin(seg * 1.4) * 0.025 * k, 'YXZ');
    this.carga.visible = cuanto(b.carga) > 0;
    // En un canal no hay lugar para abrirlos, y sin nadie quedan adentro.
    this.guardados += ((b.enCanal || !b.abordo ? 1 : 0) - this.guardados) * (1 - Math.exp(-dt * 6));
    const g = this.guardados, f = b.remada * Math.PI * 2, barre = Math.sin(f) * 0.5, hunde = -0.42 - Math.cos(f) * 0.16;
    this.remos.forEach((r, i) => {
      const l = i ? -1 : 1, y = (i ? Math.PI : 0) + l * (barre * (1 - g) + 1.46 * g);
      r.rotation.set(0, y, hunde * (1 - g) + 0.02 * g);
      r.position.x = l * (0.39 - 0.07 * g);
      r.position.z = ESCALAMO + 0.3 * g;
    });
  }
}
