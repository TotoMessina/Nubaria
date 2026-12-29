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
