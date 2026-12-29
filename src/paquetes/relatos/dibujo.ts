import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { TIRONES } from './reglas';

type G = THREE.BufferGeometry;
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), rollo = (r: number, h: number, l = 18, R = r) => new THREE.CylinderGeometry(r, R, h, l);
const comun = materialModelo({ vertexColors: true, roughness: 0.75 }), tela = materialModelo({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), metal = materialModelo({ vertexColors: true, roughness: 0.4, metalness: 0.45 });
const hechas = new Map<string, G>();
/** Cada modelo se arma una sola vez. */
const una = (k: string, f: () => G): G => { let g = hechas.get(k); if (!g) hechas.set(k, (g = f())); return g; };

/* ---- El estandarte ---- */
const ROJO: Color = '#a32a34', ORO: Color = '#e0b24a', CREMA: Color = '#efe3c8', PALO = 5.2;
const EMBLEMAS: readonly (() => G[])[] = [
  () => [pieza(caja(0.62, 0.14, 0.05), ORO, [0, -0.16, 0]), ...[-0.24, 0, 0.24].map((x) => pieza(new THREE.ConeGeometry(0.1, x ? 0.3 : 0.4, 4), ORO, [x, 0.05, 0], [1, 1, 0.35]))],
  () => [pieza(caja(0.11, 0.6, 0.05), '#d9dfe8', [0, 0.06, 0]), pieza(caja(0.38, 0.08, 0.06), ORO, [0, -0.2, 0]), pieza(caja(0.08, 0.16, 0.06), ORO, [0, -0.3, 0])],
  () => [pieza(caja(0.05, 0.62, 0.04), ORO, [0, -0.05, 0]), ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => pieza(bola(0.075, 8), ORO, [s * 0.1, -0.05 + i * 0.12, 0], [0.7, 1.4, 0.5], [0, 0, -s * 0.5])))],
];
const COLORES = [ROJO, '#2f4a7c', '#3f6b43'] as const;
const pano = (i: number): G => una(`pano${i}`, () => unir(piel(paño(18, 26, (u, v) => [(v - 0.5) * 1.5, 0.45 - u * 0.9, Math.sin(v * 5 + u) * 0.03]), (x, y) => (Math.abs(x) > 0.66 || Math.abs(y) > 0.38 ? CREMA : COLORES[i]!), 0.06), // De bulto, para que se lea de los dos lados.
  ...EMBLEMAS[i]!().map((x) => x.scale(1.05, 0.95, 3))));
/** Un palo alto con los tres paños cosidos. Sube con cada tirón y flamea más cuando hay viento. */
export class Estandarte {
  readonly objeto = new THREE.Group();
  private readonly cuelga = new THREE.Group();
  private t = 0;
  private alto: number;
  constructor(pos: Readonly<Vec3>, orden: readonly number[], van: number) {
    this.objeto.add(new THREE.Mesh(una('palo', () => unir(pieza(rollo(0.06, PALO), '#5a3f2b', [0, PALO / 2, 0]), pieza(bola(0.13), ORO, [0, PALO + 0.08, 0]), pieza(rollo(0.2, 0.16, 12, 0.28), '#8f877a', [0, 0.08, 0]))), comun));
    orden.forEach((i, k) => { const m = new THREE.Mesh(pano(i), tela); m.position.set(0.84, -0.45 - k * 0.92, 0); this.cuelga.add(m); });
    this.objeto.add(this.cuelga);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.alto = this.meta(van);
    this.cuelga.position.y = this.alto;
  }
  private meta(van: number): number { return 2.85 + (PALO - 2.85) * Math.min(1, van / TIRONES); }
  actualizar(dt: number, van: number, viento: number): void {
    this.t += dt * (1 + viento * 3);
    this.alto += (this.meta(van) - this.alto) * Math.min(1, dt * 5);
    this.cuelga.position.y = this.alto;
    this.cuelga.rotation.y = Math.sin(this.t * 1.7) * (0.12 + viento * 0.4);
    this.cuelga.children.forEach((o, i) => { o.rotation.x = Math.sin(this.t * 3 + i) * (0.05 + viento * 0.25); });
  }
}

/* ---- La locomotora ---- */
const HIERRO: Color = '#4c4e54', COBRE: Color = '#b8693f', BRONCE: Color = '#d0a052';
const PIEZAS: readonly (() => G)[] = [
  () => unir(pieza(caja(1.1, 0.14, 0.1), HIERRO, [0, 0, 0]), ...[-0.55, 0.55].map((x) => pieza(rollo(0.2, 0.14), BRONCE, [x, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), ...[-0.55, 0.55].map((x) => pieza(rollo(0.09, 0.18), HIERRO, [x, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]))),
  () => unir(pieza(rollo(0.14, 0.5), COBRE, [0, 0, 0]), pieza(rollo(0.22, 0.08), BRONCE, [0, -0.24, 0]), pieza(new THREE.TorusGeometry(0.24, 0.045, 8, 24), '#b8322a', [0, 0.32, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(caja(0.44, 0.05, 0.05), '#b8322a', [0, 0.32, 0])),
  () => unir(pieza(rollo(0.12, 0.34), BRONCE, [0, 0.1, 0]), pieza(bola(0.12), BRONCE, [0, 0.28, 0]), pieza(rollo(0.05, 0.3), COBRE, [0, -0.2, 0]), pieza(caja(0.26, 0.05, 0.05), HIERRO, [0.14, 0.02, 0])),
];
const aroPieza = new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0.5, depthWrite: false });
/** Una pieza tirada en el suelo, que gira apenas para que se la vea. */
export class Pieza {
  readonly objeto = new THREE.Group();
  private readonly gira: THREE.Mesh;
  private t = 0;
  constructor(readonly pos: Readonly<Vec3>, cual: number) {
    this.gira = new THREE.Mesh(una(`pieza${cual}`, PIEZAS[cual]!), metal);
    const aro = new THREE.Mesh(una('aro', () => new THREE.RingGeometry(0.5, 0.6, 28).rotateX(-Math.PI / 2)), aroPieza);
    aro.position.y = 0.05;
    this.objeto.add(this.gira, aro);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  actualizar(dt: number): void { this.t += dt; this.gira.rotation.y = this.t * 1.2; this.gira.position.y = 0.75 + Math.sin(this.t * 2) * 0.08; }
}
/** Un cajón de carbón y una válvula parada: con eso se maneja la máquina de la plaza. */
export const puesto = (cual: 'carbon' | 'valvula', pos: Readonly<Vec3>): THREE.Object3D => {
  const m = new THREE.Mesh(una(cual, () => (cual === 'carbon'
    ? unir(...[-1, 1].flatMap((s) => [pieza(caja(0.8, 0.4, 0.06), '#8a5c38', [0, 0.2, s * 0.3]), pieza(caja(0.06, 0.4, 0.6), '#8a5c38', [s * 0.4, 0.2, 0])]), ...vuelta(9, (c, s, _, i) => pieza(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.03, 0), i % 2 ? '#2a2a2e' : '#38383e', [c * 0.22, 0.36, s * 0.16])), pieza(new THREE.DodecahedronGeometry(0.18, 0), '#2a2a2e', [0, 0.44, 0]), pieza(caja(0.05, 0.9, 0.05), '#a9774b', [0.3, 0.6, 0.1], [1, 1, 1], [0.15, 0, -0.35]))
    : unir(pieza(rollo(0.11, 1), COBRE, [0, 0.5, 0]), pieza(rollo(0.26, 0.1), HIERRO, [0, 0.05, 0]), pieza(new THREE.TorusGeometry(0.3, 0.05, 8, 28), '#b8322a', [0, 1.05, 0.14]), pieza(caja(0.56, 0.05, 0.05), '#b8322a', [0, 1.05, 0.14]), pieza(caja(0.05, 0.56, 0.05), '#b8322a', [0, 1.05, 0.14]), pieza(rollo(0.06, 0.3), BRONCE, [0, 1.05, 0], [1, 1, 1], [Math.PI / 2, 0, 0])))), metal);
  m.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  return m;
};

/** Un tren de humo: la máquina, el ténder y un vagón. Mira hacia +z y el medio de la trompa es el origen. */
const tren = (): G => {
  const V: Color = '#dfe6ee', S: Color = '#a9b6c6', O: Color = '#7f8da0', ruedas = (z: number, r: number) => [-1, 1].map((s) => pieza(new THREE.TorusGeometry(r, 0.08, 8, 22), O, [s * 0.95, r + 0.1, z], [1, 1, 1], [0, Math.PI / 2, 0]));
  return unir(
    pieza(rollo(0.85, 3.6, 22), V, [0, 1.75, -1.9], [1, 1, 1], [Math.PI / 2, 0, 0]), ...[-0.6, -1.9, -3.2].map((z) => pieza(new THREE.TorusGeometry(0.87, 0.05, 6, 26), S, [0, 1.75, z])), pieza(rollo(0.32, 1.1, 14, 0.2), S, [0, 2.95, -0.8]), pieza(bola(0.32), S, [0, 2.6, -2.2]), pieza(rollo(0.24, 0.2), '#ffe9b0', [0, 2.1, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    pieza(new THREE.ConeGeometry(1, 0.9, 4), O, [0, 0.5, 0.1], [1.1, 1, 0.6], [Math.PI / 2, Math.PI / 4, 0]), pieza(caja(1.9, 0.25, 5.6), O, [0, 0.8, -2.8]), pieza(caja(1.9, 1.2, 1.5), V, [0, 1.6, -4.7]), pieza(caja(2.2, 0.15, 1.9), S, [0, 3.2, -4.7]), ...[-0.85, 0.85].flatMap((x) => [-4.05, -5.35].map((z) => pieza(caja(0.14, 1, 0.14), V, [x, 2.7, z]))),
    ...[-1, -2.4, -3.8].flatMap((z) => ruedas(z, 0.5)), pieza(caja(1.8, 1.3, 2.1), S, [0, 1.5, -7]), ...[-6.4, -7.6].flatMap((z) => ruedas(z, 0.38)),
    pieza(caja(2, 0.2, 4.6), O, [0, 0.9, -10.8]), pieza(caja(2, 0.9, 4.4), V, [0, 1.45, -10.8]), pieza(caja(2.3, 0.2, 4.9), S, [0, 3.2, -10.8]), ...[-1, 1].flatMap((s) => [-8.7, -9.75, -10.8, -11.85, -12.9].map((z) => pieza(caja(0.12, 1.3, 0.16), V, [s * 0.94, 2.5, z]))), ...[-9.3, -12.3].flatMap((z) => ruedas(z, 0.38)),
  );
};
export const LARGO_TREN = 13;
const humo = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82, emissive: '#5a6675', depthWrite: true });
export class Tren {
  readonly objeto = new THREE.Group();
  private readonly mat = humo.clone();
  /** Va de un punto al otro en `tarda` segundos y frena al llegar. */
  constructor(private de: Readonly<Vec3>, private a: Readonly<Vec3>, private tarda: number, private frena = true) {
    this.objeto.add(new THREE.Mesh(una('tren', tren), this.mat));
    this.objeto.rotation.y = Math.atan2(a[0] - de[0], a[2] - de[2]);
    this.actualizar(0);
  }
  private t = 0;
  get llego(): boolean { return this.t >= this.tarda; }
  /** La trompa, en el mundo. */
  get pos(): Vec3 { const { x, y, z } = this.objeto.position; return [x, y, z]; }
  actualizar(dt: number): void {
    this.t = Math.min(this.tarda, this.t + dt);
    const u = this.t / this.tarda, k = this.frena ? 1 - (1 - u) ** 2.2 : u, p = this.de.map((v, i) => v + (this.a[i]! - v) * k) as Vec3;
    this.objeto.position.set(...p);
    // Sale de la nada, y si no para se va igual.
    this.mat.opacity = 0.82 * Math.min(1, u * 5) * (this.frena ? 1 : Math.min(1, (1 - u) * 5));
  }
  liberar(): void { this.mat.dispose(); this.objeto.removeFromParent(); }
}

/* ---- El dibujo ---- */
/** Una palabra suelta que flota de cara a quien llega, escrita a mano. */
export class Palabra {
  readonly objeto = new THREE.Group();
  private t = Math.random() * 6;
  private readonly tira: () => void;
  constructor(readonly pos: Readonly<Vec3>, dice: string) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 192;
    const x = c.getContext('2d');
    if (x) {
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 120px Georgia, serif';
      x.lineWidth = 26; x.lineJoin = 'round'; x.strokeStyle = '#ffd36b'; x.strokeText(dice, 256, 100);
      x.fillStyle = '#18171b'; x.fillText(dice, 256, 100);
    }
    const mapa = new THREE.CanvasTexture(c), mat = new THREE.SpriteMaterial({ map: mapa, transparent: true, depthWrite: false }), s = new THREE.Sprite(mat);
    mapa.colorSpace = THREE.SRGBColorSpace;
    s.scale.set(2.4, 0.9, 1);
    this.objeto.add(s);
    this.objeto.position.set(...(pos as Vec3));
    this.tira = () => { mapa.dispose(); mat.dispose(); };
  }
  actualizar(dt: number): void { this.t += dt; this.objeto.position.y = this.pos[1] + 1.35 + Math.sin(this.t * 2.2) * 0.12; }
  liberar(): void { this.tira(); this.objeto.removeFromParent(); }
}
const tinta = materialModelo({ vertexColors: true, roughness: 0.25 });
/** Una mancha que cruza la hoja de lado a lado, estirándose para donde va. */
export class Mancha {
  readonly objeto = new THREE.Mesh(una('mancha', () => unir(pieza(bola(0.55, 18), '#18171b', [0, 0.45, 0], [1, 0.85, 1]), ...vuelta(7, (c, s, _, i) => pieza(bola(0.13 + (i % 3) * 0.05, 8), '#232228', [c * 0.6, 0.12, s * 0.6], [1, 0.6, 1])), ...[-0.17, 0.17].map((z) => pieza(bola(0.11, 10), '#f6f3ea', [-0.44, 0.62, z])), ...[-0.17, 0.17].map((z) => pieza(bola(0.05, 8), '#18171b', [-0.54, 0.62, z])))), tinta);
  private t: number;
  constructor(private x: number, private y: number, private z: number, private ancho: number, private ritmo: number, fase: number) { this.t = fase; this.actualizar(0); }
  get pos(): Vec3 { const { x, y, z } = this.objeto.position; return [x, y, z]; }
  actualizar(dt: number): void {
    this.t += dt * this.ritmo;
    const v = Math.cos(this.t);
    this.objeto.position.set(this.x, this.y, this.z + Math.sin(this.t) * this.ancho);
    this.objeto.scale.set(1 - Math.abs(v) * 0.12, 1 + Math.sin(this.t * 4) * 0.06, 1 + Math.abs(v) * 0.25);
  }
}
/** Una goma enorme que avanza borrando. */
export class Goma {
  readonly objeto = new THREE.Group();
  private t = 0;
  constructor(readonly y: number, readonly z: number) {
    this.objeto.add(new THREE.Mesh(una('goma', () => unir(pieza(caja(2.2, 3.4, 5.6), '#e58fa2', [0, 0, 0]), pieza(caja(2.3, 1.7, 5.7), '#5b7fb5', [0, 1.7, 0]), pieza(tubo([[0, 2.6, 0], [0.3, 3.4, 0.4], [-0.2, 4.2, 0.2], [0.4, 5.2, -0.3]] as Tres[], 0.05), '#18171b', [0, 0, 0]))), comun));
  }
  actualizar(dt: number, x: number, anda: boolean): void {
    this.t += dt;
    this.objeto.position.set(x - 1.1, this.y + 2 + Math.abs(Math.sin(this.t * 6)) * (anda ? 0.25 : 0.05), this.z);
    this.objeto.rotation.z = anda ? Math.sin(this.t * 12) * 0.08 - 0.1 : 0;
  }
}
/** La salida del dibujo: una hoja doblada en la punta. */
export const salida = (pos: Readonly<Vec3>): THREE.Object3D => {
  const m = new THREE.Mesh(una('salida', () => unir(pieza(caja(0.08, 1.7, 1.2), '#f6f3ea', [0, 0.95, 0]), ...[0.12, 1.78].map((y) => pieza(caja(0.12, 0.08, 1.28), '#18171b', [0, y, 0])), ...[-0.62, 0.62].map((z) => pieza(caja(0.12, 1.7, 0.08), '#18171b', [0, 0.95, z])), pieza(new THREE.ConeGeometry(0.22, 0.4, 3), '#c9463d', [0.08, 1, 0], [0.3, 1, 1], [Math.PI / 2, 0, 0]))), comun);
  m.position.set(...(pos as Vec3));
  return m;
};
