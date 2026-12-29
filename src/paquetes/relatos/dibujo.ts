import * as THREE from 'three';
import type { Color, Vec3 } from '../../motor/tipos';
import { paño, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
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

/* ---- Voltaje ---- */
export const TONOS = [{ color: '#36e0ff', nota: 392, nombre: 'celeste' }, { color: '#ff62cc', nota: 494, nombre: 'rosa' }, { color: '#ffd84a', nota: 587, nombre: 'amarilla' }, { color: '#6dff8a', nota: 740, nombre: 'verde' }] as const;
/** Una lámpara baja con un botón de vidrio, para tocarla. */
export class Lampara {
  readonly objeto = new THREE.Group();
  private readonly mat: THREE.MeshLambertMaterial;
  private brillo = 0;
  constructor(readonly pos: Readonly<Vec3>, i: number) {
    const { color } = TONOS[i]!;
    this.mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.35), emissive: color, emissiveIntensity: 0.1 });
    const bocha = new THREE.Mesh(una('bocha', () => new THREE.SphereGeometry(0.34, 22, 16)), this.mat);
    bocha.position.y = 1.02;
    this.objeto.add(new THREE.Mesh(una('pie-lampara', () => unir(pieza(rollo(0.1, 0.7), '#39424f', [0, 0.4, 0]), pieza(rollo(0.3, 0.1, 8, 0.36), '#2b323d', [0, 0.05, 0]), pieza(rollo(0.26, 0.08), '#7f8da0', [0, 0.74, 0]))), metal), bocha);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  prender(): void { this.brillo = 1; }
  actualizar(dt: number, prendida: boolean): void { this.brillo = prendida ? 1 : Math.max(0, this.brillo - dt * 3.2); this.mat.emissiveIntensity = 0.1 + this.brillo * 1.6; }
  soltar(): void { this.mat.dispose(); }
}
/** Una luz arriba del Núcleo con el color que está soñando: se ve desde cualquier lado de la plaza. */
export class Suenito {
  readonly objeto = new THREE.Mesh(una('suenito', () => new THREE.SphereGeometry(0.55, 24, 18)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  constructor(centro: Readonly<Vec3>) { this.objeto.position.set(centro[0] + 0.5, centro[1] + 4.8, centro[2] + 0.5); }
  actualizar(dt: number, i: number | null): void {
    const m = this.objeto.material, o = m.opacity;
    if (i !== null) m.color.set(TONOS[i]!.color);
    m.opacity = i !== null ? 0.92 : Math.max(0, o - dt * 6);
    this.objeto.scale.setScalar(0.6 + m.opacity * 0.5); this.objeto.visible = m.opacity > 0.01;
  }
  soltar(): void { this.objeto.material.dispose(); }
}
const apagado = new THREE.MeshLambertMaterial({ color: '#4a5563' }), cargado = new THREE.MeshLambertMaterial({ color: '#36e0ff', emissive: '#36e0ff', emissiveIntensity: 1.2 });
/** Un poste dormido. Con la carga se le prende la punta. */
export class Poste {
  readonly objeto = new THREE.Group();
  private readonly punta = new THREE.Mesh(una('punta', () => new THREE.OctahedronGeometry(0.26)), apagado);
  constructor(readonly pos: Readonly<Vec3>, ultimo: boolean) {
    this.objeto.add(new THREE.Mesh(una(ultimo ? 'primera' : 'poste', () => (ultimo
      ? unir(pieza(rollo(0.5, 0.3, 8, 0.6), '#39424f', [0, 0.15, 0]), pieza(rollo(0.12, 2.2), '#8a6a3c', [0, 1.3, 0]), pieza(rollo(0.5, 0.12), '#8a6a3c', [0, 2.35, 0]), ...vuelta(4, (c, s) => pieza(caja(0.06, 0.9, 0.06), '#8a6a3c', [c * 0.42, 2.8, s * 0.42])), pieza(new THREE.ConeGeometry(0.62, 0.4, 8), '#8a6a3c', [0, 3.45, 0]))
      : unir(pieza(rollo(0.22, 0.2, 6, 0.3), '#2b323d', [0, 0.1, 0]), pieza(rollo(0.07, 2.4), '#5d6878', [0, 1.3, 0]), ...[1.4, 1.8, 2.2].map((y) => pieza(new THREE.TorusGeometry(0.2, 0.04, 6, 20), '#8fa0b4', [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]))))), metal), this.punta);
    this.punta.position.y = ultimo ? 2.8 : 2.72;
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  prender(si: boolean): void { this.punta.material = si ? cargado : apagado; }
}

/* ---- Selva Honda ---- */
const seda = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
/** Una tela redonda: rayos y vueltas de hilo. */
const tela8 = (r: number, vueltas: number): G => unir(...vuelta(8, (c, s) => pieza(tubo([[0, 0, 0], [c * r, s * r, 0]] as Tres[], r * 0.012, 1, 2, 4), '#ffffff', [0, 0, 0])), ...Array.from({ length: vueltas }, (_, i) => pieza(new THREE.TorusGeometry(r * (i + 1) / (vueltas + 0.4), r * 0.011, 4, 8), '#ffffff', [0, 0, 0])));
/** Dos ramitas con una tela en el medio, y huellas que van para la siguiente. */
export const rastro = (pos: Readonly<Vec3>, hacia: Readonly<Vec3>): THREE.Object3D => {
  const o = new THREE.Group(), t = new THREE.Mesh(una('telita', () => tela8(0.52, 4)), seda);
  t.position.y = 0.95;
  o.add(new THREE.Mesh(una('ramas', () => unir(...[-1, 1].flatMap((s) => [pieza(tubo([[s * 0.55, 0, 0], [s * 0.6, 0.8, 0.05], [s * 0.42, 1.65, 0]] as Tres[], 0.05, 0.4), '#5a4028', [0, 0, 0]), pieza(tubo([[s * 0.6, 0.8, 0.05], [s * 0.85, 1.15, 0.1]] as Tres[], 0.03, 0.4), '#5a4028', [0, 0, 0])]),
    ...[1, 2, 3, 4].flatMap((n) => [-1, 1].flatMap((s) => [0, 1].map((k) => pieza(new THREE.CircleGeometry(0.1 - k * 0.025, 8), '#f4f8ff', [s * (0.24 + k * 0.2), 0.03, n * 0.75 + k * 0.16], [1, 1.7, 1], [-Math.PI / 2, 0, 0])))))), tela), t);
  o.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  o.rotation.y = Math.atan2(hacia[0] - pos[0], hacia[2] - pos[2]);
  return o;
};
const ojos = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
/** Una araña del tamaño de una persona, peluda y prolija, frente a su telar. Teje de espaldas a quien llega. */
export class Tejedora {
  readonly objeto = new THREE.Group();
  private readonly cuerpo = new THREE.Group();
  private readonly patas: THREE.Mesh[] = [];
  private t = 0;
  private gira = 0;
  constructor(readonly pos: Readonly<Vec3>, llega: Readonly<Vec3>) {
    const PELO: Color = '#5b4a6b', CLARO: Color = '#9a86ad';
    this.cuerpo.add(new THREE.Mesh(una('tejedora', () => unir(pieza(bola(0.72, 20), PELO, [0, 1.15, -0.75], [1, 0.95, 1.2]), ...[-0.35, 0, 0.35].map((x) => pieza(bola(0.16, 10), CLARO, [x, 1.72 - Math.abs(x) * 0.5, -0.8], [1, 0.6, 1.4])), pieza(bola(0.46, 18), PELO, [0, 1.05, 0.25], [1, 0.9, 1]), ...[-0.13, 0.13].map((x) => pieza(tubo([[x, 0.8, 0.6], [x * 1.4, 0.62, 0.72], [x * 0.8, 0.5, 0.68]] as Tres[], 0.05, 0.3), '#2f2638', [0, 0, 0])))), comun),
      new THREE.Mesh(una('ojos', () => unir(...[[0.13, 1.2, 0.09], [0.3, 1.24, 0.065], [0.1, 1.36, 0.055], [0.24, 1.38, 0.045]].flatMap(([x, y, r]) => [-1, 1].map((s) => pieza(bola(r!, 10), '#ffffff', [s * x!, y!, 0.25 + 0.42 * Math.sqrt(1 - (x! / 0.6) ** 2)]))))), ojos));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(una(`pata${s}`, () => unir(pieza(tubo([[0, 0, 0], [s * 0.7, 0.75, 0], [s * 1.25, 0.1, 0], [s * 1.55, -0.95, 0]] as Tres[], 0.075, 0.4, 16, 8), PELO, [0, 0, 0]), pieza(bola(0.1, 8), CLARO, [s * 0.7, 0.75, 0]))), comun);
      p.position.set(s * 0.3, 1, 0.35 - i * 0.22); p.rotation.y = s * (-0.75 + i * 0.5) * -1;
      this.patas.push(p); this.cuerpo.add(p);
    }
    const t = new THREE.Mesh(una('telar', () => tela8(2.3, 9)), seda), nada = new THREE.Mesh(una('nada', () => new THREE.CircleGeometry(1.1, 9)), new THREE.MeshBasicMaterial({ color: '#0b0910', side: THREE.DoubleSide }));
    t.position.set(0, 2.3, 1.75); nada.position.set(0.2, 2.35, 1.82);
    this.objeto.add(this.cuerpo, nada, t);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    // El telar queda del otro lado: así se la ve de atrás al llegar.
    this.objeto.rotation.y = Math.atan2(pos[0] - llega[0], pos[2] - llega[2]);
  }
  actualizar(dt: number, estado: 'teje' | 'frena' | 'mira'): void {
    this.t += dt;
    this.gira += ((estado === 'mira' ? Math.PI : estado === 'frena' ? 0.35 : 0) - this.gira) * Math.min(1, dt * 9);
    this.cuerpo.rotation.y = this.gira;
    this.cuerpo.position.y = Math.sin(this.t * 1.6) * 0.04;
    this.patas.forEach((p, i) => { p.rotation.z = estado === 'teje' ? Math.sin(this.t * 5 + i * 1.3) * (i % 4 === 0 ? 0.28 : 0.05) : estado === 'frena' && i % 4 === 0 ? (i < 4 ? -0.4 : 0.4) : 0; });
  }
}

/* ---- Noche Larga ---- */
/** Un traje de fiesta sin nadie adentro, con galera y guantes. */
export class Novio {
  readonly objeto = new THREE.Group();
  private readonly mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0, emissive: '#3a3f6a' });
  private t = 0;
  private ve = 1;
  constructor(pos: Readonly<Vec3>) {
    this.objeto.add(new THREE.Mesh(una('novio', () => {
      const N: Color = '#4a4f7c', B: Color = '#eef0ff', S: Color = '#2f3358';
      return unir(pieza(rollo(0.21, 0.62, 16, 0.25), N, [0, 1.2, 0], [1, 1, 0.7]), pieza(rollo(0.24, 0.5, 14, 0.06), N, [0, 0.66, 0], [1, 1, 0.7]), ...[-1, 1].flatMap((s) => [pieza(tubo([[s * 0.24, 1.45, 0], [s * 0.38, 1.18, 0.04], [s * 0.3, 0.92, 0.16]] as Tres[], 0.07, 0.8, 10, 8), N, [0, 0, 0]), pieza(bola(0.08, 10), B, [s * 0.3, 0.88, 0.18]), pieza(new THREE.ConeGeometry(0.07, 0.13, 8), '#c9463d', [s * 0.065, 1.5, 0.17], [1, 1, 0.6], [0, 0, s * Math.PI / 2])]), pieza(caja(0.17, 0.42, 0.03), B, [0, 1.28, 0.165]), pieza(rollo(0.17, 0.06), B, [0, 1.53, 0], [1, 1, 0.8]),
        pieza(rollo(0.32, 0.035, 22), S, [0, 1.86, 0]), pieza(rollo(0.21, 0.34, 20), S, [0, 2.04, 0]), pieza(rollo(0.215, 0.06, 20), '#c9463d', [0, 1.91, 0]));
    }), this.mat));
    this.objeto.position.set(...(pos as Vec3));
  }
  get pos(): Vec3 { const { x, y, z } = this.objeto.position; return [x, y, z]; }
  mirar(p: Readonly<Vec3>): void { this.objeto.rotation.y = Math.atan2(p[0] - this.objeto.position.x, p[2] - this.objeto.position.z); }
  /** Va para allá sin pasarse. */
  ir(a: Readonly<Vec3>, dt: number, rapidez: number): void {
    const o = this.objeto.position, x = a[0] - o.x, y = a[1] - o.y, z = a[2] - o.z, d = Math.hypot(x, y, z), k = d ? Math.min(1, (rapidez * dt) / d) : 0;
    if (Math.hypot(x, z) > 0.05) this.objeto.rotation.y = Math.atan2(x, z);
    o.set(o.x + x * k, o.y + y * k, o.z + z * k);
  }
  poner(p: Readonly<Vec3>): void { this.objeto.position.set(...(p as Vec3)); this.mat.opacity = 0; }
  /** Se borra de a poco, o vuelve. */
  asomar(si: boolean): void { this.ve = si ? 1 : 0; }
  actualizar(dt: number): void { this.t += dt; this.mat.opacity += (this.ve * 0.72 - this.mat.opacity) * Math.min(1, dt * 4); this.objeto.children[0]!.position.y = 0.12 + Math.sin(this.t * 2.1) * 0.07; }
  soltar(): void { this.mat.dispose(); }
}
const vela = new THREE.MeshBasicMaterial({ color: '#ffcf7a' }), fria = new THREE.MeshLambertMaterial({ color: '#4b4a5e' });
/** Un farol de pie: el novio puede volver a empezar desde ahí. */
export class Farol {
  readonly objeto = new THREE.Group();
  private readonly luz = new THREE.Mesh(una('llama', () => new THREE.OctahedronGeometry(0.13).scale(1, 1.6, 1)), fria as THREE.Material);
  constructor(readonly pos: Readonly<Vec3>) {
    this.objeto.add(new THREE.Mesh(una('farol', () => unir(pieza(rollo(0.05, 1.9), '#23222c', [0, 0.95, 0]), pieza(rollo(0.16, 0.1, 8, 0.24), '#23222c', [0, 0.05, 0]), pieza(rollo(0.2, 0.05, 6), '#23222c', [0, 1.92, 0]), ...vuelta(6, (c, s) => pieza(caja(0.025, 0.46, 0.025), '#23222c', [c * 0.18, 2.16, s * 0.18])), pieza(new THREE.ConeGeometry(0.27, 0.22, 6), '#23222c', [0, 2.5, 0]))), metal), this.luz);
    this.luz.position.y = 2.14;
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  prender(si: boolean): void { this.luz.material = si ? vela : fria; }
}
/** Dónde va el próximo pie: un aro que se cierra con el compás, y más chico y tenue, el que viene después. */
export class Baldosa {
  readonly objeto = new THREE.Group();
  private readonly aro: THREE.Mesh;
  private readonly sigue: THREE.Mesh;
  constructor() {
    const disco = new THREE.Mesh(una('disco', () => new THREE.CircleGeometry(0.85, 30).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.45, depthWrite: false }));
    this.aro = new THREE.Mesh(una('aro-vals', () => new THREE.RingGeometry(0.88, 1, 34).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
    disco.position.y = 0.05; this.aro.position.y = 0.07;
    this.sigue = new THREE.Mesh(disco.geometry, new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.18, depthWrite: false }));
    this.sigue.scale.setScalar(0.6); this.sigue.position.y = 0.04;
    this.objeto.add(disco, this.aro, this.sigue);
  }
  en(p: Readonly<Vec3>, parte: number, luego?: Readonly<Vec3>): void { this.sigue.visible = !!luego; if (luego) { this.sigue.position.x = luego[0] - p[0]; this.sigue.position.z = luego[2] - p[2]; } this.objeto.position.set(p[0] + 0.5, p[1], p[2] + 0.5); this.aro.scale.setScalar(2.4 - parte * 1.5); }
}

/* ---- Mar de los Palmares ---- */
/** Un loro con opiniones. Vuela hasta donde se le dice y se queda en su percha. */
export class Loro {
  readonly objeto = new THREE.Group();
  private readonly cuerpo = new THREE.Group();
  private readonly alas: THREE.Mesh[] = [];
  private readonly percha: THREE.Mesh;
  private t = 0;
  private va: Vec3 | null = null;
  constructor(pos: Readonly<Vec3>) {
    const V: Color = '#2fa84f', R: Color = '#e0483a', A: Color = '#f4c542', Z: Color = '#2f6fd0', N: Color = '#26221f';
    this.percha = new THREE.Mesh(una('percha', () => unir(pieza(rollo(0.05, 1.5), '#7a5a3a', [0, 0.75, 0]), pieza(rollo(0.04, 0.7), '#7a5a3a', [0, 1.48, 0], [1, 1, 1], [0, 0, Math.PI / 2]), pieza(rollo(0.2, 0.08, 10, 0.26), '#5a4028', [0, 0.04, 0]))), comun);
    this.cuerpo.add(new THREE.Mesh(una('loro', () => unir(pieza(bola(0.17, 16), V, [0, 0.2, 0], [0.9, 1.35, 0.9]), pieza(bola(0.12, 14), R, [0, 0.24, 0.07], [0.85, 1.2, 0.75]), pieza(bola(0.135, 16), V, [0, 0.5, 0.04]), pieza(bola(0.075, 12), A, [0, 0.5, 0.15], [0.8, 0.75, 1]), pieza(new THREE.ConeGeometry(0.05, 0.13, 8), N, [0, 0.45, 0.21], [1, 1, 1], [Math.PI * 0.86, 0, 0]),
      ...[-1, 1].flatMap((s) => [pieza(bola(0.036, 10), '#ffffff', [s * 0.095, 0.54, 0.11]), pieza(bola(0.02, 8), N, [s * 0.112, 0.54, 0.135]), pieza(rollo(0.018, 0.08, 6), '#8a8178', [s * 0.06, 0, 0.02])]), ...[-0.05, 0, 0.05].map((x, i) => pieza(new THREE.ConeGeometry(0.045, 0.42, 6), [R, Z, A][i]!, [x, -0.08, -0.17], [1, 1, 0.5], [-Math.PI * 0.86, 0, 0])), ...[-1, 0, 1].map((k) => pieza(new THREE.ConeGeometry(0.025, 0.15, 6), R, [k * 0.035, 0.66, -0.01], [1, 1, 1], [-0.5, 0, -k * 0.35])))), comun));
    for (const s of [-1, 1]) { const a = new THREE.Mesh(una(`ala-loro${s}`, () => unir(pieza(bola(0.16, 12), V, [s * 0.09, 0, 0], [1, 0.22, 0.75]), pieza(bola(0.13, 12), Z, [s * 0.25, 0, -0.02], [1.2, 0.18, 0.7]))), comun); a.position.set(s * 0.13, 0.32, 0); this.alas.push(a); this.cuerpo.add(a); }
    this.objeto.add(this.percha, this.cuerpo);
    this.poner(pos);
  }
  private poner(p: Readonly<Vec3>): void { this.objeto.position.set(p[0] + 0.5, p[1], p[2] + 0.5); this.cuerpo.position.set(0, 1.52, 0); }
  get centro(): Vec3 { const o = this.objeto.position, c = this.cuerpo.position; return [o.x + c.x, o.y + c.y + 0.3, o.z + c.z]; }
  get vuela(): boolean { return !!this.va; }
  /** Se muda, con percha y todo. */
  irA(p: Readonly<Vec3>): void { const o = this.objeto.position, antes: Vec3 = [o.x, o.y, o.z]; this.poner(p); this.cuerpo.position.set(antes[0] - o.x, 1.52 + antes[1] - o.y, antes[2] - o.z); this.va = [0, 1.52, 0]; }
  actualizar(dt: number, mira: Readonly<Vec3>): void {
    this.t += dt;
    const c = this.cuerpo.position, o = this.objeto.position;
    if (this.va) {
      const x = -c.x, y = 1.52 - c.y, z = -c.z, d = Math.hypot(x, z), k = d ? Math.min(1, (9 * dt) / d) : 1;
      c.x += x * k; c.z += z * k; c.y += (y + Math.min(3, d * 0.4)) * Math.min(1, dt * 3);
      this.cuerpo.rotation.y = Math.atan2(x, z);
      if (d < 0.1) { this.va = null; c.set(0, 1.52, 0); }
    } else this.cuerpo.rotation.y = Math.atan2(mira[0] - o.x, mira[2] - o.z);
    this.alas.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (this.va ? Math.sin(this.t * 22) * 0.9 : -1.25 + Math.max(0, Math.sin(this.t * 0.9) - 0.93) * 9); });
    this.cuerpo.rotation.z = this.va ? 0 : Math.sin(this.t * 1.7) * 0.07;
  }
}
/** Un pozo recién cavado, con lo que había adentro. */
export const pozo = (pos: Readonly<Vec3>, i: number): THREE.Object3D => {
  const o = new THREE.Mesh(una(`pozo${i}`, () => unir(pieza(new THREE.CircleGeometry(0.55, 18), '#4a3a26', [0, 0.03, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]), ...vuelta(9, (c, s, _, k) => pieza(bola(0.17, 8), '#d8c08a', [c * 0.66, 0.04, s * 0.66], [1.2, 0.6 + (k % 3) * 0.2, 1.1])),
    ...(i === 0 ? [pieza(rollo(0.1, 0.34, 12), '#6b4630', [0, 0.24, -0.05]), pieza(bola(0.11, 12), '#6b4630', [0, 0.1, 0.08], [1, 0.8, 1.6]), pieza(rollo(0.12, 0.05, 12), '#4a2f20', [0, 0.41, -0.05])]
      : i === 1 ? [pieza(rollo(0.1, 0.3, 14), '#4f9a78', [0, 0.16, 0], [1, 1, 1], [0, 0, 1.1]), pieza(rollo(0.04, 0.16, 10), '#4f9a78', [-0.2, 0.26, 0], [1, 1, 1], [0, 0, 1.1]), pieza(rollo(0.045, 0.05, 8), '#b98a52', [-0.29, 0.305, 0], [1, 1, 1], [0, 0, 1.1])]
      : [pieza(caja(0.7, 0.32, 0.46), '#7a5230', [0, 0.18, 0]), pieza(rollo(0.23, 0.7, 14), '#8a6038', [0, 0.34, 0], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.26, 0.26].map((x) => pieza(rollo(0.24, 0.06, 14), ORO, [x, 0.34, 0], [1, 1, 1], [0, 0, Math.PI / 2])), pieza(caja(0.12, 0.14, 0.05), ORO, [0, 0.3, 0.24]), pieza(new THREE.TorusGeometry(0.34, 0.014, 5, 20), '#17141a', [0.08, 0.3, 0], [1, 1, 1], [0, Math.PI / 2, 0])]))), comun);
  o.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  return o;
};

/* ---- Escarcha ---- */
const CASILLA = 0.27;
/** Lo que se ve de cualquier barco de la abuela, chico o grande. */
const casco = (): G => {
  const M: Color = '#7a5233', O: Color = '#4f3522', C: Color = '#efe3c8';
  // Un casco de verdad: panzón en el medio y en punta en las dos puntas, con tablas.
  const forma = (u: number, v: number): Tres => { const t = u * 2 - 1, k = v * 2 - 1, w = 0.8 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.7) + 0.03, piso = 0.12 + 0.5 * t ** 4, borde = 0.74 + 0.5 * t ** 4; return [w * Math.sign(k) * Math.pow(Math.abs(k), 0.6), piso + (borde - piso) * Math.abs(k) ** 2.4, t * 2.35]; };
  return unir(piel(paño(26, 20, forma), (_, y) => (Math.floor(y * 9) % 2 ? M : O), 0.05), pieza(caja(1.2, 0.05, 2.5), O, [0, 0.26, 0]), ...[-1, 1].flatMap((s) => [pieza(tubo([[0, 0.6, s * 2.25], [0, 1.1, s * 2.6], [0, 1.6, s * 2.5], [0, 1.5, s * 2.32]] as Tres[], 0.085, 0.6), O, [0, 0, 0]), pieza(caja(0.1, 0.1, 4.4), O, [s * 0.42, 0.06, 0])]),
    ...[-1.1, -0.4, 0.4, 1.1].flatMap((z, i) => [-1, 1].map((s) => pieza(rollo(0.25, 0.05, 16), i % 2 ? '#a32a34' : '#2f4a7c', [s * 0.82, 0.62, z], [1, 1, 1], [0, 0, Math.PI / 2 - s * 0.24]))), pieza(rollo(0.06, 3.3), O, [0, 1.8, 0.35]), pieza(rollo(0.045, 2.2), O, [0, 3.2, 0.35], [1, 1, 1], [0, 0, Math.PI / 2]), pieza(bola(0.09), C, [0, 3.48, 0.35]));
};
const velamen = (): G => piel(paño(12, 14, (u, v) => [(v - 0.5) * 2, 3.15 - u * 1.55, 0.42 + Math.sin(u * Math.PI) * 0.32]), (x) => (Math.floor((x + 1) * 3) % 2 ? '#a32a34' : '#efe3c8'), 0.02);
/** La nave, con la proa hacia +z. */
export class Nave {
  readonly objeto = new THREE.Group();
  private readonly vela = new THREE.Mesh(una('vela', velamen), tela);
  private t = 0;
  constructor() { this.objeto.rotation.order = 'YXZ'; this.objeto.add(new THREE.Mesh(una('casco', casco), comun), this.vela); this.vela.scale.y = 0.2; this.vela.position.y = 2.5; }
  actualizar(dt: number, abre: boolean, ladea = 0): void {
    this.t += dt;
    const k = this.vela.scale.y + ((abre ? 1 : 0.2) - this.vela.scale.y) * Math.min(1, dt * 3);
    this.vela.scale.y = k; this.vela.position.y = 3.15 * (1 - k); this.vela.scale.z = abre ? 1 + Math.sin(this.t * 7) * 0.12 : 0.3;
    this.objeto.rotation.z += (ladea * 0.16 - this.objeto.rotation.z) * Math.min(1, dt * 6);
  }
}
const hielo = new THREE.MeshLambertMaterial({ color: '#bfe6f7', emissive: '#2f5a75', transparent: true, opacity: 0.88 });
/** Un pedazo de hielo en punta. */
export const tempano = (alto: number, i: number): THREE.Mesh => { const o = new THREE.Mesh(una(`tempano${i % 3}`, () => { const g = new THREE.ConeGeometry(0.62, 1, 5 + (i % 3)); return g.translate(0, 0.5, 0); }), hielo); o.scale.set(1, alto, 1); o.rotation.y = i * 1.7; return o; };
/** Una mesa con el mar tallado, sus piedras y el barquito. */
export class Mesada {
  readonly objeto = new THREE.Group();
  private readonly piedras = new THREE.Group();
  private readonly barco = new THREE.Group();
  private readonly puerto: THREE.Mesh;
  private meta: [number, number] = [0, 0];
  private rumbo = 0;
  constructor(readonly pos: Readonly<Vec3>) {
    const L = CASILLA * 7;
    const hoja = new THREE.Mesh(una('mar', () => new THREE.BoxGeometry(L, 0.04, L)), hielo), rayas = new THREE.Mesh(una('rayas', () => unir(...Array.from({ length: 8 }, (_, i) => (i - 3.5) * CASILLA).flatMap((k) => [pieza(caja(0.008, 0.006, L), '#e9f7ff', [k, 0, 0]), pieza(caja(L, 0.006, 0.008), '#e9f7ff', [0, 0, k])]))), comun);
    hoja.position.y = 0.86; rayas.position.y = 0.884;
    this.puerto = new THREE.Mesh(una('puerto', () => new THREE.TorusGeometry(0.1, 0.022, 8, 22).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffb347' }));
    this.barco.add(new THREE.Mesh(una('casco', casco), comun), new THREE.Mesh(una('vela', velamen), tela)); this.barco.scale.setScalar(0.052);
    this.objeto.add(new THREE.Mesh(una('mesada', () => unir(pieza(caja(L + 0.24, 0.12, L + 0.24), '#6b4a30', [0, 0.78, 0]), ...[-1, 1].flatMap((a) => [pieza(caja(0.12, 0.14, L + 0.24), '#8a6238', [a * (L / 2 + 0.06), 0.88, 0]), pieza(caja(L + 0.24, 0.14, 0.12), '#8a6238', [0, 0.88, a * (L / 2 + 0.06)]), ...[-1, 1].map((b) => pieza(caja(0.16, 0.74, 0.16), '#5a3f2b', [a * L * 0.42, 0.37, b * L * 0.42]))]),
      // Un cuerno de cada lado, para soplar.
      ...[0, 1, 2, 3].map((i) => { const c = Math.sin(i * Math.PI / 2), s = -Math.cos(i * Math.PI / 2), r = L / 2 + 0.3; return pieza(new THREE.ConeGeometry(0.1, 0.32, 10), ORO, [c * r, 0.98, s * r], [1, 1, 1], [-s * Math.PI / 2 * -1, 0, c * Math.PI / 2 * -1]); }))), comun), hoja, rayas, this.piedras, this.puerto, this.barco);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  private en([x, y]: readonly [number, number]): Tres { return [(x - 3) * CASILLA, 0.89, (y - 3) * CASILLA]; }
  /** Pone otro mar. */
  armar(piedras: readonly (readonly [number, number])[], barco: readonly [number, number], puerto: readonly [number, number]): void {
    this.piedras.clear();
    piedras.forEach((p, i) => { const o = new THREE.Mesh(una('piedra-mar', () => new THREE.DodecahedronGeometry(0.115)), piedraGris); o.position.set(...this.en(p)); o.rotation.set(i, i * 2, 0); this.piedras.add(o); });
    this.puerto.position.set(...this.en(puerto)); this.barco.position.set(...this.en(barco)); this.meta = [...barco] as [number, number];
  }
  ir(a: readonly [number, number]): void { this.rumbo = Math.atan2(a[0] - this.meta[0], a[1] - this.meta[1]); this.meta = [...a] as [number, number]; }
  /** Dice si el barquito ya paró. */
  actualizar(dt: number): boolean {
    const [x, , z] = this.en(this.meta), p = this.barco.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = d ? Math.min(1, (1.7 * dt) / d) : 1;
    p.x += dx * k; p.z += dz * k; this.barco.rotation.y = this.rumbo;
    return d < 0.01;
  }
}
const piedraGris = new THREE.MeshLambertMaterial({ color: '#66707c' });

/* ---- Tierra Brasa ---- */
const apagada = new THREE.MeshLambertMaterial({ color: '#5a2a1c' }), viva = new THREE.MeshBasicMaterial({ color: '#ffb03a' });
export const yunque = (pos: Readonly<Vec3>): THREE.Object3D => { const o = new THREE.Mesh(una('yunque', () => unir(pieza(rollo(0.42, 0.5, 10, 0.5), '#5a4028', [0, 0.25, 0]), pieza(caja(0.42, 0.22, 0.3), '#3a3f47', [0, 0.6, 0]), pieza(caja(0.95, 0.24, 0.4), '#4a505a', [0, 0.82, 0]), pieza(new THREE.ConeGeometry(0.17, 0.42, 10), '#4a505a', [0.66, 0.84, 0], [1, 1, 1], [0, 0, -Math.PI / 2]))), metal); o.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5); return o; };
/** Una máquina de forjar del alto de una casa: un brazo es un martillo y en el pecho tiene la boca del horno. */
export class Forjador {
  readonly objeto = new THREE.Group();
  private readonly tronco = new THREE.Group();
  private readonly brazo = new THREE.Group();
  private readonly pecho: THREE.Mesh;
  private readonly tapa: THREE.Mesh;
  private readonly piernas: THREE.Mesh[] = [];
  private readonly marca = new THREE.Mesh(una('marca-golpe', () => new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, opacity: 0.85, depthWrite: false }));
  private readonly sombra = new THREE.Mesh(una('sombra-golpe', () => new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, opacity: 0.3, depthWrite: false }));
  /** Lo que se dibuja en el piso va suelto: no gira con él. */
  readonly piso = new THREE.Group();
  private t = 0;
  private giro = 0;
  constructor() {
    const H: Color = '#5b6069', O: Color = '#3b3f46', C: Color = '#b06a35';
    for (const s of [-1, 1]) { const p = new THREE.Mesh(una('pierna', () => unir(pieza(rollo(0.2, 1.05, 12), O, [0, -0.5, 0]), pieza(bola(0.25, 12), C, [0, 0, 0]), pieza(caja(0.5, 0.24, 0.72), H, [0, -1.03, 0.1]))), metal); p.position.set(s * 0.45, 1.15, 0); this.piernas.push(p); this.objeto.add(p); }
    this.tronco.add(new THREE.Mesh(una('forjador', () => unir(pieza(rollo(0.86, 1.45, 14, 0.62), H, [0, 1.95, 0], [1, 1, 0.85]), ...[1.4, 2.6].map((y) => pieza(new THREE.TorusGeometry(y > 2 ? 0.85 : 0.68, 0.07, 8, 26), C, [0, y, 0], [1, 0.85, 1], [Math.PI / 2, 0, 0])), pieza(new THREE.TorusGeometry(0.36, 0.09, 8, 22), C, [0, 1.98, 0.66]), pieza(bola(0.4, 14), O, [0, 2.95, 0.1], [1, 0.85, 1]), pieza(caja(0.62, 0.12, 0.12), '#ffb03a', [0, 2.98, 0.44]), pieza(new THREE.TorusGeometry(0.42, 0.045, 6, 20), '#17141a', [0, 2.72, 0.08], [1, 1, 1], [Math.PI / 2, 0.1, 0]),
      pieza(rollo(0.13, 0.75, 10, 0.17), O, [-0.4, 2.95, -0.45]), pieza(rollo(0.17, 0.1, 10), C, [-0.4, 3.32, -0.45]), pieza(bola(0.36, 12), C, [0.98, 2.4, 0]), pieza(bola(0.36, 12), C, [-0.98, 2.4, 0]), pieza(tubo([[-1, 2.35, 0], [-1.22, 1.75, 0.1], [-1.05, 1.2, 0.35]] as Tres[], 0.17, 0.9, 10, 10), O, [0, 0, 0]), pieza(bola(0.24, 12), H, [-1.03, 1.1, 0.4]))), metal));
    this.brazo.add(new THREE.Mesh(una('brazo-martillo', () => unir(pieza(rollo(0.17, 1.5, 12), O, [0, -0.7, 0]), pieza(rollo(0.24, 0.16, 12), C, [0, -1.2, 0]), pieza(rollo(0.42, 1.15, 12), H, [0, -1.72, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ...[-0.56, 0.56].map((z) => pieza(rollo(0.47, 0.12, 12), C, [0, -1.72, z], [1, 1, 1], [Math.PI / 2, 0, 0])))), metal));
    this.brazo.position.set(0.98, 2.4, 0.1);
    this.pecho = new THREE.Mesh(una('boca', () => new THREE.CircleGeometry(0.34, 22)), apagada); this.pecho.position.set(0, 1.98, 0.72);
    this.tapa = new THREE.Mesh(una('tapa', () => unir(...[-0.18, 0, 0.18].map((x) => pieza(caja(0.08, 0.66, 0.05), O, [x, 0, 0])))), metal); this.tapa.position.set(0, 1.98, 0.77);
    this.tronco.add(this.brazo, this.pecho, this.tapa); this.objeto.add(this.tronco);
    this.piso.add(this.marca, this.sombra); this.piso.visible = false;
  }
  apuntar(p: Readonly<Vec3>, radio: number): void { this.piso.position.set(p[0], p[1] + 0.06, p[2]); this.marca.scale.setScalar(radio); }
  /** `alza`: de 0 a 1, cuánto lleva levantado el brazo. */
  actualizar(dt: number, pos: Readonly<Vec3>, rumbo: number, estado: 'camina' | 'levanta' | 'clavado' | 'saca' | 'templa' | 'vencido' | 'trabaja', alza: number, anda: boolean): void {
    this.t += dt;
    this.objeto.position.set(...(pos as Vec3)); this.objeto.rotation.y = rumbo;
    const abierto = estado === 'clavado' || estado === 'vencido', golpe = estado === 'trabaja' ? Math.max(0, Math.sin(this.t * 2.2)) : 0, quiere = estado === 'levanta' ? -2.7 * Math.min(1, alza * 1.5) : estado === 'clavado' ? -0.55 : estado === 'trabaja' ? -0.5 - golpe * 1.6 : estado === 'vencido' ? 0.1 : -0.15;
    this.giro += (quiere - this.giro) * Math.min(1, dt * (estado === 'clavado' ? 30 : 9)); this.brazo.rotation.x = this.giro;
    const baja = estado === 'vencido' ? 0.6 : estado === 'clavado' ? 0.34 : 0, y = this.tronco.position.y;
    this.tronco.position.y = y + (-baja - y) * Math.min(1, dt * 10); this.tronco.rotation.x = estado === 'clavado' ? 0.24 : estado === 'vencido' ? 0.16 : 0;
    this.pecho.material = abierto || estado === 'trabaja' ? viva : apagada; this.tapa.visible = !abierto;
    this.tronco.position.x = estado === 'templa' ? Math.sin(this.t * 45) * 0.05 : 0;
    this.piernas.forEach((p, i) => { p.rotation.x = anda ? Math.sin(this.t * 6 + i * Math.PI) * 0.45 : estado === 'vencido' ? (i ? -1.1 : 0.7) : 0; });
    this.piso.visible = estado === 'levanta'; this.sombra.scale.setScalar(Math.max(0.01, alza) * this.marca.scale.x);
  }
}

/* ---- Umbría ---- */
const brasaSuave = (color: string, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
/** Una cara de ojos cerrados o abiertos, para cualquier hongo. */
const cara = (abiertos: boolean, r: number, z: number, y: number): G[] => [-1, 1].flatMap((s) => (abiertos ? [pieza(bola(r, 12), '#ffffff', [s * r * 1.5, y, z]), pieza(bola(r * 0.55, 10), '#2a2130', [s * r * 1.4, y, z + r * 0.7])] : [pieza(new THREE.TorusGeometry(r * 0.8, r * 0.17, 6, 14, Math.PI), '#2a2130', [s * r * 1.5, y, z + r * 0.35], [1, 1, 1], [0, 0, Math.PI])]));
/** Un hongo chico que se esconde bajo tierra y asoma cuando alguien llega despacio. */
export class Brote {
  readonly objeto = new THREE.Group();
  /** De 0 a 1, cuánto salió. */
  asomado = 0;
  private readonly cuerpo: THREE.Mesh;
  private t = 0;
  constructor(pos: Readonly<Vec3>) {
    this.cuerpo = new THREE.Mesh(una('brote', () => unir(pieza(rollo(0.15, 0.42, 14, 0.2), '#efe3cf', [0, 0.21, 0]), pieza(torno([[0.02, 0.02], [0.36, 0], [0.4, 0.07], [0.3, 0.24], [0.12, 0.34], [0, 0.36]], 20), '#9a6fb0', [0, 0.38, 0]), ...vuelta(5, (c, s, _, i) => pieza(bola(0.05, 8), '#f3e6ff', [c * 0.24, 0.6 + (i % 2) * 0.06, s * 0.24], [1, 0.6, 1])), ...cara(true, 0.055, 0.15, 0.27))), comun);
    this.objeto.add(this.cuerpo); this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
    this.cuerpo.position.y = -0.9; this.cuerpo.visible = false;
  }
  actualizar(dt: number, asoma: boolean, mira: Readonly<Vec3>): void {
    this.t += dt; this.asomado += ((asoma ? 1 : 0) - this.asomado) * Math.min(1, dt * 5);
    this.cuerpo.visible = this.asomado > 0.04; this.cuerpo.position.y = (this.asomado - 1) * 0.9;
    const k = 1 + Math.max(0, Math.sin(this.t * 9)) * 0.06; this.cuerpo.scale.set(k, 2 - k, k);
    this.objeto.rotation.y = Math.atan2(mira[0] - this.objeto.position.x, mira[2] - this.objeto.position.z);
  }
}
/** El hongo grande: late, se le cierran los ojos y tiene un hilo negro enroscado. */
export class Dormilon {
  readonly objeto = new THREE.Group();
  private readonly cuerpo = new THREE.Group();
  private readonly abiertos: THREE.Mesh;
  private readonly cerrados: THREE.Mesh;
  private readonly rollos: THREE.Mesh[] = [];
  private readonly anillo = new THREE.Mesh(una('anillo-latido', () => new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2)), brasaSuave('#e6b8ff'));
  private readonly borde = new THREE.Mesh(una('anillo-latido', () => new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2)), brasaSuave('#ffffff', 0.45));
  private readonly cabo = new THREE.Mesh(una('cabo', () => rollo(0.022, 1, 6).translate(0, 0.5, 0)), new THREE.MeshLambertMaterial({ color: '#17141a' }));
  private pulso = 0;
  private t = 0;
  constructor(pos: Readonly<Vec3>) {
    this.cuerpo.add(new THREE.Mesh(una('dormilon', () => unir(pieza(torno([[0.95, 0], [0.78, 0.5], [0.66, 1.4], [0.7, 2.6], [0, 2.7]], 26), '#efe3cf', [0, 0, 0]), pieza(torno([[0.5, 0.1], [2.2, -0.1], [2.45, 0.12], [2.2, 0.75], [1.5, 1.35], [0.7, 1.65], [0, 1.72]], 34), '#7d5596', [0, 2.5, 0]), pieza(torno([[0.6, 0.02], [2.1, -0.08], [2.1, -0.13], [0.6, -0.04]], 30), '#e8dcc0', [0, 2.52, 0]),
      ...vuelta(9, (c, s, _, i) => { const r = i % 2 ? 1.75 : 1.05; return pieza(bola(i % 3 ? 0.2 : 0.28, 12), '#f3e6ff', [c * r, 2.5 + (i % 2 ? 1.16 : 1.54), s * r], [1, 0.4, 1]); }), ...[-1, 1].map((s) => pieza(bola(0.13, 10), '#e79bb0', [s * 0.42, 1.28, 0.6], [1, 0.6, 0.4])), pieza(new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI), '#2a2130', [0, 1.22, 0.7], [1, 1, 1], [0, 0, Math.PI]))), comun));
    this.abiertos = new THREE.Mesh(una('ojos-abiertos', () => unir(...cara(true, 0.15, 0.62, 1.58))), comun); this.cerrados = new THREE.Mesh(una('ojos-cerrados', () => unir(...cara(false, 0.17, 0.64, 1.6))), comun);
    this.cuerpo.add(this.abiertos, this.cerrados);
    // El hilo, vuelta sobre vuelta, bien pegado al tronco.
    for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(una('rollo-hilo', () => new THREE.TorusGeometry(0.76, 0.035, 6, 30).rotateX(Math.PI / 2)), this.cabo.material); o.position.y = 0.45 + i * 0.075; o.rotation.set(0.05 * (i % 2 ? 1 : -1), 0, 0.04); o.scale.setScalar(1.06 - i * 0.012); this.rollos.push(o); this.cuerpo.add(o); }
    this.anillo.position.y = this.borde.position.y = 0.08; this.borde.scale.setScalar(1.35);
    this.objeto.add(this.cuerpo, this.anillo, this.borde, this.cabo);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  latir(): void { this.pulso = 1; }
  /** `sueno` e `hilo`: de 0 a 1. `anillo`: cuánto falta para el latido. `tira`: quién tiene la punta del hilo. */
  actualizar(dt: number, { sueno, anillo, hilo, tira }: { sueno: number; anillo: number | null; hilo: number; tira: Readonly<Vec3> | null }): void {
    this.t += dt; this.pulso = Math.max(0, this.pulso - dt * 3);
    const k = 1 + this.pulso * 0.07 * (1 - sueno * 0.5) + (sueno >= 1 ? Math.sin(this.t * 1.3) * 0.02 : 0);
    this.cuerpo.scale.set(k, 2 - k, k);
    this.abiertos.visible = sueno < 1; this.cerrados.visible = sueno >= 1; this.abiertos.scale.y = Math.max(0.12, 1 - sueno); this.abiertos.position.y = 1.58 * (1 - this.abiertos.scale.y);
    this.anillo.visible = this.borde.visible = anillo !== null;
    if (anillo !== null) this.anillo.scale.setScalar(1.35 + (1 - anillo) * 2.6);
    this.rollos.forEach((o, i) => { o.visible = hilo > 0 && i < Math.ceil(hilo * this.rollos.length); });
    this.cabo.visible = !!tira && hilo > 0;
    if (tira) { const o = this.objeto.position, a = Math.atan2(tira[2] - o.z, tira[0] - o.x), de = new THREE.Vector3(Math.cos(a) * 0.78, 0.45 + hilo * 0.6, Math.sin(a) * 0.78), al = new THREE.Vector3(tira[0] - o.x, tira[1] - o.y + 0.95, tira[2] - o.z).sub(de); this.cabo.position.copy(de); this.cabo.scale.y = Math.max(0.01, al.length() - 0.35); this.cabo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), al.normalize()); }
  }
}

/* ---- Prisma ---- */
export const astrolabio = (pos: Readonly<Vec3>): THREE.Object3D => {
  const o = new THREE.Mesh(una('astrolabio', () => unir(pieza(torno([[0.34, 0], [0.3, 0.08], [0.1, 0.16], [0.08, 0.62], [0.18, 0.72], [0, 0.74]], 18), '#e9d9c6', [0, 0, 0]), ...[[0, 0], [Math.PI / 2, 0], [0.6, 0.5], [-0.5, 1.2]].map(([x, y], i) => pieza(new THREE.TorusGeometry(0.36 - i * 0.025, 0.022, 8, 34), i % 2 ? '#c98f3a' : ORO, [0, 1.1, 0], [1, 1, 1], [x!, y!, 0])), pieza(bola(0.1, 16), '#e58fc8', [0, 1.1, 0]), pieza(rollo(0.035, 0.62, 10, 0.055), '#2f3f78', [0.1, 1.32, -0.24], [1, 1, 1], [-1.05, 0, 0]))), metal);
  o.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  return o;
};
/** A cuántos grados del horizonte queda el medio, a cuántos metros se dibuja, y cuántos grados de noche hay alrededor. */
const SUBE_CIELO = 38, LEJOS_CIELO = 20, NOCHE = 25, RAD = Math.PI / 180;
const arribaDeTodo = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
/** Un pedazo de noche con una figura, siempre a la misma distancia de quien mira. */
export class Cielo {
  readonly objeto = new THREE.Group();
  private readonly dirs: THREE.Vector3[];
  private readonly estrellas: THREE.Mesh[];
  private readonly rayas: THREE.Mesh[];
  private readonly cuantas: number;
  private readonly m = { noche: arribaDeTodo('#141a3c', 0.86), borde: arribaDeTodo('#e0b24a', 0.9), tenue: arribaDeTodo('#5d6aa8', 0.8), oro: arribaDeTodo('#ffd76a', 1), blanca: arribaDeTodo('#ffffff', 1), hueco: arribaDeTodo('#8f9bd6', 0.75) };
  private t = 0;
  constructor(rumbo: number, figura: { puntos: readonly (readonly [number, number])[]; lineas: readonly (readonly [number, number])[] }, huecos: readonly (readonly [number, number])[]) {
    const mira = (x: number, y: number) => { const e = (SUBE_CIELO + y) * RAD, a = rumbo + (x * RAD) / Math.cos(SUBE_CIELO * RAD); return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)); };
    this.cuantas = figura.puntos.length;
    this.dirs = [...figura.puntos, ...huecos].map(([x, y]) => mira(x, y));
    const medio = mira(0, 0), poner = (o: THREE.Mesh, d: THREE.Vector3, r: number, orden: number) => { o.position.copy(d).multiplyScalar(r); o.lookAt(0, 0, 0); o.renderOrder = orden; this.objeto.add(o); return o; };
    poner(new THREE.Mesh(una('noche', () => new THREE.CircleGeometry(LEJOS_CIELO * Math.tan(NOCHE * RAD), 64)), this.m.noche), medio, LEJOS_CIELO + 1, 50);
    poner(new THREE.Mesh(una('borde-noche', () => { const r = LEJOS_CIELO * Math.tan(NOCHE * RAD); return new THREE.RingGeometry(r, r + 0.16, 64); }), this.m.borde), medio, LEJOS_CIELO + 1, 51);
    this.rayas = figura.lineas.map(([a, b]) => { const p = this.dirs[a]!.clone().multiplyScalar(LEJOS_CIELO), q = this.dirs[b]!.clone().multiplyScalar(LEJOS_CIELO), o = new THREE.Mesh(una('raya', () => new THREE.CylinderGeometry(1, 1, 1, 6)), this.m.tenue), v = q.clone().sub(p); o.position.copy(p).add(q).multiplyScalar(0.5); o.scale.set(0.05, v.length() - 0.9, 0.05); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); o.renderOrder = 52; this.objeto.add(o); return o; });
    this.estrellas = this.dirs.map((d, i) => poner(new THREE.Mesh(i < this.cuantas ? una('estrella', () => { const f = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.17 : 0.42, a = (k / 10) * Math.PI * 2 + Math.PI / 2; if (k) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(f); }) : una('hueco', () => new THREE.RingGeometry(0.3, 0.38, 26)), i < this.cuantas ? this.m.blanca : this.m.hueco), d, LEJOS_CIELO - 0.2, 53));
  }
  mover(ojos: Readonly<Vec3>): void { this.objeto.position.set(...(ojos as Vec3)); }
  /** La estrella que se está mirando, o −1. Los huecos van después de las estrellas. */
  cual(mirada: Readonly<Vec3>, grados: number): number { let k = -1, mejor = Math.cos(grados * RAD); this.dirs.forEach((d, i) => { const c = d.x * mirada[0] + d.y * mirada[1] + d.z * mirada[2]; if (c > mejor) { mejor = c; k = i; } }); return k; }
  actualizar(dt: number, hechas: ReadonlySet<number> | null, actual: number | null, mira: number): void {
    this.t += dt;
    this.rayas.forEach((o, i) => { const va = !hechas || hechas.has(i); o.material = va ? this.m.oro : this.m.tenue; o.scale.x = o.scale.z = va ? 0.085 : 0.05; });
    this.estrellas.forEach((o, i) => { o.scale.setScalar((i === actual ? 1.5 + Math.sin(this.t * 6) * 0.15 : 1) * (i === mira ? 1.3 : 1)); if (i < this.cuantas) o.material = i === actual || !hechas ? this.m.oro : this.m.blanca; else o.material = i === mira ? this.m.oro : this.m.hueco; });
  }
}
/** Una estrella que cae, con la luz de dónde. Las negras son ovillos. */
export class Fugaz {
  readonly objeto = new THREE.Group();
  private readonly cae: THREE.Mesh;
  private readonly marca: THREE.Mesh;
  private readonly aro: THREE.Mesh;
  constructor(en: Readonly<Vec3>, negra: boolean) {
    this.cae = new THREE.Mesh(negra ? una('ovillo', () => unir(pieza(bola(0.32, 14), '#17141a', [0, 0, 0]), ...[0, 1, 2, 3].map((i) => pieza(new THREE.TorusGeometry(0.33, 0.03, 6, 22), '#3a3344', [0, 0, 0], [1, 1, 1], [i * 0.8, i * 1.1, 0])))) : una('caida', () => unir(...[0, 1, 2].map((i) => pieza(new THREE.OctahedronGeometry(0.42), '#ffd76a', [0, 0, 0], [0.45, 1.15, 0.45], [i === 1 ? Math.PI / 2 : 0, 0, i === 2 ? Math.PI / 2 : 0])), pieza(bola(0.2, 12), '#fff3b8', [0, 0, 0]))), negra ? comun : new THREE.MeshBasicMaterial({ vertexColors: true }));
    const color = negra ? '#1d1826' : '#ffc93a';
    this.marca = new THREE.Mesh(una('marca-cae', () => new THREE.CircleGeometry(1, 34).rotateX(-Math.PI / 2)), brasaSuave(color, negra ? 0.6 : 0.4)); this.aro = new THREE.Mesh(una('aro-cae', () => new THREE.RingGeometry(1.38, 1.5, 40).rotateX(-Math.PI / 2)), brasaSuave(color));
    this.marca.position.y = this.aro.position.y = 0.07;
    this.objeto.add(this.cae, this.marca, this.aro); this.objeto.position.set(en[0] + 0.5, en[1], en[2] + 0.5);
    this.actualizar(0, 1);
  }
  /** `falta`: de 1 a 0. */
  actualizar(dt: number, falta: number): void { const f = Math.max(0, falta); this.cae.position.set(f * 5, 0.6 + f * 17, f * -3); this.cae.rotation.y += dt * 5; this.cae.rotation.x += dt * 3; this.marca.scale.setScalar(0.05 + (1 - f) * 1.33); }
}

/* ---- Valle Cerezo ---- */
const taza = (i: number): G => una(`taza${i}`, () => {
  const c: Color = (['#f4f1ea', '#e08a3c', '#e8604c', '#7fae5a'] as const)[i]!, base = [pieza(torno([[0.05, 0], [0.09, 0.02], [0.12, 0.09], [0.125, 0.17], [0.105, 0.17], [0.09, 0.06], [0, 0.05]], 18), c, [0, 0, 0]), pieza(new THREE.CircleGeometry(0.1, 16), '#b7c26a', [0, 0.14, 0], [1, 1, 1], [-Math.PI / 2, 0, 0])];
  const N: Color = '#2a2430', bicho: G[] = [
    // Pico y corona de grulla, orejas de zorro, aletas de carpa, ojos de sapo.
    [pieza(new THREE.ConeGeometry(0.022, 0.13, 8), '#d9a441', [0, 0.1, 0.17], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(bola(0.035, 8), '#c9343a', [0, 0.18, 0.11], [1, 0.6, 1]), ...[-1, 1].map((s) => pieza(bola(0.014, 6), N, [s * 0.045, 0.13, 0.115]))],
    [...[-1, 1].flatMap((s) => [pieza(new THREE.ConeGeometry(0.035, 0.09, 4), c, [s * 0.08, 0.21, 0.06]), pieza(bola(0.014, 6), N, [s * 0.045, 0.12, 0.115])]), pieza(bola(0.05, 8), '#fff4e4', [0, 0.075, 0.105], [1, 0.7, 0.8]), pieza(bola(0.018, 6), N, [0, 0.09, 0.145])],
    [...[-1, 1].flatMap((s) => [pieza(new THREE.ConeGeometry(0.06, 0.12, 4), '#fff4e4', [s * 0.16, 0.08, 0], [1, 1, 0.3], [0, 0, s * 1.2]), pieza(bola(0.016, 6), N, [s * 0.05, 0.12, 0.115])]), pieza(new THREE.ConeGeometry(0.07, 0.13, 4), '#fff4e4', [0, 0.1, -0.17], [0.4, 1, 1], [-1.2, 0, 0]), pieza(new THREE.TorusGeometry(0.022, 0.01, 6, 12), '#fff4e4', [0, 0.07, 0.125])],
    [...[-1, 1].flatMap((s) => [pieza(bola(0.038, 10), c, [s * 0.065, 0.19, 0.07]), pieza(bola(0.022, 8), N, [s * 0.065, 0.195, 0.095])]), pieza(caja(0.11, 0.012, 0.02), N, [0, 0.08, 0.115])],
  ][i]!;
  return unir(...base, ...bicho);
});
/** Una mesa baja con cuatro almohadones, cuatro tazas de invitados y una quinta en el medio. */
export class MesaTe {
  readonly objeto = new THREE.Group();
  private readonly tazas = [0, 1, 2, 3].map((i) => new THREE.Mesh(taza(i), comun));
  constructor(pos: Readonly<Vec3>) {
    this.objeto.add(new THREE.Mesh(una('mesa-te', () => unir(pieza(rollo(0.88, 0.07, 34), '#8c2f2b', [0, 0.56, 0]), pieza(rollo(0.8, 0.02, 34), '#a8433a', [0, 0.605, 0]), pieza(rollo(0.3, 0.5, 16, 0.42), '#5a2a26', [0, 0.28, 0]), ...vuelta(4, (c, s, _, i) => pieza(bola(0.4, 18), i % 2 ? '#5f7a96' : '#e9b7c4', [c * 1.32, 0.08, s * 1.32], [1, 0.24, 1])),
      // La que sobra, y la tarjeta apoyada en ella.
      pieza(torno([[0.05, 0], [0.09, 0.02], [0.12, 0.09], [0.125, 0.17], [0.105, 0.17], [0.09, 0.06], [0, 0.05]], 18), '#f0c4cf', [0, 0.615, -0.08]), pieza(caja(0.3, 0.2, 0.012), '#fbf3e2', [0, 0.72, 0.1], [1, 1, 1], [-0.35, 0, 0]), ...[0, 1, 2].map((i) => pieza(caja(0.2 - i * 0.04, 0.012, 0.012), '#4a3a40', [-0.02 * i, 0.77 - i * 0.045, 0.092 + i * 0.016], [1, 1, 1], [-0.35, 0, 0])))), comun), ...this.tazas);
    this.objeto.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5);
  }
  /** Una taza por lugar, de cara a la mesa. La levantada queda en el aire. */
  acomodar(tazas: readonly number[], levanta: number | null): void { tazas.forEach((t, i) => { const a = (i * Math.PI) / 2, o = this.tazas[t]!, x = Math.sin(a), z = -Math.cos(a); o.position.set(x * 0.62, 0.615 + (levanta === i ? 0.22 : 0), z * 0.62); o.rotation.y = Math.atan2(x, z); }); }
}
export const tetera = (): THREE.Object3D => new THREE.Mesh(una('tetera', () => unir(pieza(torno([[0.1, 0], [0.19, 0.04], [0.23, 0.14], [0.18, 0.24], [0.1, 0.28], [0, 0.29]], 22), '#3f4a5c', [0, 0, 0]), pieza(bola(0.035, 10), '#f0a3b8', [0, 0.31, 0]), pieza(tubo([[0.2, 0.1, 0], [0.31, 0.16, 0], [0.36, 0.27, 0]] as Tres[], 0.045, 0.6), '#3f4a5c', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.18, 0.018, 8, 24, Math.PI), '#b98a52', [0, 0.22, 0]), ...vuelta(5, (c, s) => pieza(bola(0.03, 8), '#f0a3b8', [-0.06 + c * 0.05, 0.15 + s * 0.05, 0.205], [1, 1, 0.4])))), comun);
/** Un caño de bambú que llena un cuenco de piedra. */
export const fuente = (pos: Readonly<Vec3>): THREE.Object3D => { const o = new THREE.Mesh(una('fuente', () => unir(pieza(torno([[0.4, 0], [0.56, 0.16], [0.6, 0.46], [0.48, 0.48], [0.42, 0.34], [0, 0.32]], 22), '#8b8f8a', [0, 0, 0]), pieza(new THREE.CircleGeometry(0.48, 24), '#8fc7d6', [0, 0.42, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]), ...[-1, 1].map((s) => pieza(rollo(0.05, 1.3, 10), '#7f9a4c', [s * 0.12, 0.65, -0.62])), pieza(rollo(0.065, 0.95, 12), '#93ad57', [0, 1.05, -0.32], [1, 1, 1], [Math.PI / 2 + 0.18, 0, 0]), pieza(rollo(0.022, 0.55, 8), '#c4e6ef', [0, 0.7, 0.1]))), comun); o.position.set(pos[0] + 0.5, pos[1], pos[2] + 0.5); return o; };
const papelVivo = new THREE.MeshBasicMaterial({ vertexColors: true });
/** El farol que se sopla, y los farolitos de tierra que marcan por dónde. */
export class FarolPapel {
  readonly objeto = new THREE.Group();
  readonly guia = new THREE.Group();
  private readonly llamas: THREE.Mesh[];
  private readonly rayo: THREE.Mesh;
  private t = 0;
  constructor(camino: readonly Vec3[]) {
    this.objeto.add(new THREE.Mesh(una('farol-papel', () => unir(pieza(torno([[0.14, -0.3], [0.3, -0.2], [0.36, 0], [0.3, 0.2], [0.14, 0.3]], 18), '#ffd9a0', [0, 0, 0]), ...[-0.2, 0, 0.2].map((y) => pieza(new THREE.TorusGeometry(y ? 0.3 : 0.36, 0.012, 6, 24), '#d9925a', [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), pieza(rollo(0.15, 0.04, 16), '#8c2f2b', [0, -0.31, 0]), pieza(rollo(0.15, 0.04, 16), '#8c2f2b', [0, 0.31, 0]), pieza(caja(0.02, 0.3, 0.02), '#b8324a', [0, -0.48, 0]))), papelVivo));
    this.llamas = camino.map((p) => { const base = new THREE.Mesh(una('farolito', () => unir(pieza(caja(0.42, 0.1, 0.42), '#7b7f7c', [0, 0.05, 0]), pieza(rollo(0.09, 0.5, 10), '#8b8f8a', [0, 0.35, 0]), pieza(new THREE.ConeGeometry(0.42, 0.26, 4), '#6a6f6d', [0, 1.02, 0], [1, 1, 1], [0, Math.PI / 4, 0]))), comun), luz = new THREE.Mesh(una('farolito-luz', () => new THREE.BoxGeometry(0.3, 0.28, 0.3)), apagadito); base.position.set(p[0] + 0.5, p[1], p[2] + 0.5); luz.position.y = 0.74; base.add(luz); this.guia.add(base); return luz; });
    this.rayo = new THREE.Mesh(una('rayo-farol', () => rollo(0.12, 7, 10).translate(0, 4.4, 0)), brasaSuave('#ffc46a', 0.35)); this.guia.add(this.rayo);
  }
  actualizar(dt: number, pos: Readonly<Vec3>, parada: number): void {
    this.t += dt; this.objeto.position.set(...(pos as Vec3)); this.objeto.rotation.set(Math.sin(this.t * 1.6) * 0.08, this.t * 0.4, Math.cos(this.t * 1.3) * 0.08);
    this.llamas.forEach((o, i) => { o.material = i <= parada ? prendido : apagadito; });
    const q = this.llamas[Math.min(this.llamas.length - 1, parada + 1)]!.parent!.position; this.rayo.position.copy(q);
  }
}
const apagadito = new THREE.MeshLambertMaterial({ color: '#cfc4ae' }), prendido = new THREE.MeshBasicMaterial({ color: '#ffc46a' });
