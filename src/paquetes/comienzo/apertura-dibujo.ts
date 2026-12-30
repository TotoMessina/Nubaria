import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

const ROJO: Color = '#c9463d', ACERO: Color = '#dfe5ee', PIEL: Color = '#d8a582', UNA: Color = '#efc9ad', MANGA: Color = '#6f4a78', FORRO: Color = '#8a5f8f', CORTEZA: Color = '#7a5a3c', CORTE: Color = '#d9b483';
const comun = materialModelo({ vertexColors: true, roughness: 0.75 }), metal = materialModelo({ vertexColors: true, roughness: 0.3, metalness: 0.5 });
const hechas = new Map<string, THREE.BufferGeometry>(), una = (k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };
export const suave = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

/** Una puntada del piso: entra, asoma y vuelve a entrar. */
export const puntada = (): THREE.Mesh => new THREE.Mesh(una('puntada', () => pieza(tubo([[0, -0.05, -0.3], [0, 0.07, -0.2], [0, 0.1, 0], [0, 0.07, 0.2], [0, -0.05, 0.3]], 0.05, 1, 14, 8), ROJO, [0, 0, 0])), comun);

const LARGO = 1.5;
/** Lo que se tuerce el brazo para entrar de costado, y lo grande que es. */
const GIRA = 1.05, GRANDE = 1.5;
/** La aguja con la que cose: larga como un brazo, con la punta en el origen. */
const geoAguja = () => una('aguja', () => unir(pieza(torno([[0, 0], [0.012, 0.05], [0.042, 0.5], [0.05, LARGO - 0.3], [0.04, LARGO - 0.16], [0, LARGO - 0.15]], 16), ACERO, [0, 0, 0]), pieza(new THREE.TorusGeometry(0.075, 0.022, 8, 24), ACERO, [0, LARGO - 0.08, 0], [0.75, 1.4, 1])));
const AGUJON = 1.25;
export const aguja = (): THREE.Mesh => { const o = new THREE.Mesh(geoAguja(), metal); o.scale.setScalar(AGUJON); return o; };

/** Tres troncos parados que sostienen el borde. */
export const trabas = (): THREE.Mesh => new THREE.Mesh(una('trabas', () => unir(...[-1.25, 0.1, 1.35].flatMap((x, i) => {
  const alto = 2.3 - Math.abs(x) * 0.42, cae: Tres = [(i - 1) * 0.06, i, 0.08 - i * 0.07];
  return [pieza(new THREE.CylinderGeometry(0.15, 0.18, alto, 12), CORTEZA, [x, alto / 2, 0], [1, 1, 1], cae), pieza(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12), CORTE, [x - Math.sin(cae[2]) * alto / 2, alto + 0.005, 0], [1, 1, 1], cae)];
}))), comun);

/** La mano de la Costurera, enorme, que sale del agujero: +z es hacia afuera. Lo que todavía no cruzó no se ve. */
export class Mano {
  readonly objeto = new THREE.Group();
  readonly aguja = aguja();
  private readonly brazo = new THREE.Group();
  private readonly dedos: THREE.Group[] = [];
  private readonly corte = new THREE.Plane();
  private readonly materiales: THREE.Material[];
  constructor() {
    const piel = materialModelo({ vertexColors: true, roughness: 0.62, emissive: '#5a2f1c', emissiveIntensity: 0.5 }, 0.35), tela = materialModelo({ vertexColors: true, roughness: 0.95, emissive: '#2c1a34', emissiveIntensity: 0.25 });
    this.materiales = [piel, tela];
    for (const m of this.materiales) m.clippingPlanes = [this.corte];
    const manga = new THREE.Mesh(una('manga', () => unir(
      pieza(torno([[0.3, -2.4], [0.33, -1.2], [0.35, -0.55], [0.37, -0.32], [0.34, -0.3], [0.2, -0.42]], 26).rotateX(Math.PI / 2), MANGA, [0, 0, 0]),
      pieza(new THREE.TorusGeometry(0.36, 0.035, 8, 34), ROJO, [0, 0, -0.33]), pieza(new THREE.TorusGeometry(0.365, 0.03, 8, 34), FORRO, [0, 0, -0.46]),
      // El remiendo del codo no: el de la muñeca, con sus puntadas.
      ...vuelta(9, (c, s, a) => pieza(new THREE.BoxGeometry(0.03, 0.1, 0.03), ROJO, [c * 0.375, s * 0.375, -0.4], [1, 1, 1], [0, 0, a + 0.7])),
    )), tela);
    const palma = new THREE.Mesh(una('palma', () => unir(
      pieza(bola(0.3, 26), PIEL, [0, 0, 0.12], [0.98, 0.5, 1.12]), pieza(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 20).rotateX(Math.PI / 2), PIEL, [0, 0, -0.32], [1.12, 0.86, 1]),
      pieza(bola(0.15, 16), PIEL, [0.22, -0.06, 0.02], [0.9, 0.8, 1.35]),
    )), piel);
    this.brazo.add(manga, palma);
    /** Un dedo en dos tramos, con su uña. */
    const dedo = (x: number, z: number, largo: number, gordo: number, giro: Tres): void => {
      const g = new THREE.Group(), punta = new THREE.Group();
      g.add(new THREE.Mesh(una(`falange${gordo}${largo}`, () => unir(pieza(new THREE.CapsuleGeometry(gordo, largo * 0.5, 8, 16).rotateX(Math.PI / 2), PIEL, [0, 0, largo * 0.25]), pieza(bola(gordo * 1.08, 14), PIEL, [0, 0, largo * 0.52]))), piel));
      punta.add(new THREE.Mesh(una(`punta${gordo}${largo}`, () => unir(pieza(new THREE.CapsuleGeometry(gordo * 0.92, largo * 0.38, 8, 16).rotateX(Math.PI / 2), PIEL, [0, 0, largo * 0.2]), pieza(bola(gordo * 0.62, 12), UNA, [0, gordo * 0.55, largo * 0.4], [1, 0.5, 1.35]))), piel));
      punta.position.z = largo * 0.52; punta.rotation.x = 0.55;
      g.position.set(x, 0.02, z); g.rotation.set(...giro); g.add(punta);
      this.dedos.push(g); this.brazo.add(g);
    };
    dedo(0.2, 0.36, 0.5, 0.075, [0.35, -0.1, 0]); dedo(0.07, 0.43, 0.54, 0.078, [0.5, -0.02, 0]); dedo(-0.07, 0.42, 0.5, 0.074, [0.72, 0.03, 0]); dedo(-0.2, 0.35, 0.4, 0.064, [0.9, 0.1, 0]);
    dedo(0.3, 0.1, 0.46, 0.085, [0.42, -0.12, 0]);
    // Un dedal en el dedo del medio.
    this.dedos[1]!.children[1]!.add(new THREE.Mesh(una('dedal', () => pieza(torno([[0.098, 0], [0.092, 0.1], [0.08, 0.17], [0.05, 0.2], [0, 0.21]], 18).rotateX(Math.PI / 2), '#d8b25a', [0, 0, 0.12])), metal));
    this.aguja.position.set(0.2, -0.85, 0.82); this.aguja.rotation.set(0.12, 0, 0.1);
    this.aguja.scale.setScalar(AGUJON / GRANDE);
    this.brazo.scale.setScalar(GRANDE);
    this.brazo.add(this.aguja);
    this.objeto.add(this.brazo);
    this.actualizar(0, 0, 0, false);
  }
  /** `sale`: de 0, del otro lado, a 1. `cose`: el vaivén de las puntadas. `abre`: 1 con la mano abierta, buscando la aguja. */
  actualizar(sale: number, cose: number, abre: number, con: boolean): void {
    const s = suave(sale);
    this.objeto.visible = sale > 0.01;
    // Entra de costado: así se ven los dedos y no sólo los nudillos.
    const atras = (1 - s) * 3.6, vaiven = Math.sin(cose * Math.PI * 2);
    this.brazo.position.set(0.95 - Math.sin(GIRA) * atras + Math.sin(cose * Math.PI) * 0.45, 1.62 + Math.abs(Math.cos(cose * Math.PI * 2)) * 0.22 - abre * 0.3, 1.05 - Math.cos(GIRA) * atras + vaiven * 0.12);
    this.brazo.rotation.set(0.16 + vaiven * 0.16 + abre * 0.2, GIRA, vaiven * 0.1);
    this.dedos.forEach((d, i) => { d.children[1]!.rotation.x = 0.55 - abre * 0.42 + (abre ? Math.sin(cose * 9 + i) * 0.08 : 0); });
    this.aguja.visible = con;
    // El plano del agujero, en el mundo.
    this.objeto.updateWorldMatrix(true, false);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(this.objeto.matrixWorld);
    this.corte.setFromNormalAndCoplanarPoint(n, new THREE.Vector3().setFromMatrixPosition(this.objeto.matrixWorld));
  }
  /** Dónde está el ojo de la aguja, en el mundo. */
  ojo(): Vec3 { const v = new THREE.Vector3(0, LARGO - 0.08, 0).applyMatrix4(this.aguja.matrixWorld); return [v.x, v.y, v.z]; }
  liberar(): void { for (const m of this.materiales) m.dispose(); }
}

/** El hilo que quedó suelto, en arco por el aire, hasta quien sabe de hilos. */
export function hiloHasta(a: Readonly<Vec3>, b: Readonly<Vec3>): THREE.Mesh<THREE.TubeGeometry, THREE.MeshLambertMaterial> {
  const de = new THREE.Vector3(...(a as Tres)), va = new THREE.Vector3(...(b as Tres)), largo = de.distanceTo(va), l: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) { const k = i / 14, p = de.clone().lerp(va, k); p.y += Math.sin(k * Math.PI) * Math.min(16, largo * 0.28) + Math.sin(k * 11) * 0.35 * Math.sin(k * Math.PI); l.push(p); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 120, 0.07, 7), new THREE.MeshLambertMaterial({ color: ROJO, emissive: new THREE.Color(ROJO).multiplyScalar(0.45) }));
  m.frustumCulled = false;
  return m;
}
