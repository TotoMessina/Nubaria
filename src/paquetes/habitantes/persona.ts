import * as THREE from 'three';
import type { Color, Reaccion } from '../../motor/tipos';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, torso, type Corte } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { lamina, pieza, torno, tubo, unir, vuelta } from '../../render/piezas';
import type { Personaje } from './personajes';

type G = THREE.BufferGeometry;

/** Cabeza de abajo hacia arriba, con el cuello en y = 0: [alto, adelante, medio ancho, medio fondo]. */
export const CABEZA: Corte[] = [[-0.012, 0.05, 0.02, 0.018], [0.008, 0.038, 0.044, 0.05], [0.045, 0.022, 0.059, 0.07], [0.09, 0.012, 0.07, 0.083], [0.14, 0.004, 0.076, 0.093], [0.19, -0.004, 0.074, 0.092], [0.232, -0.01, 0.05, 0.064], [0.252, -0.012, 0.004, 0.005]];
/** Dónde está la piel de la cara a esa altura y ese costado. */
export const cara = (x: number, y: number) => { const [, z, an, fo] = corteEn(CABEZA, y); return z + fo * Math.sqrt(Math.max(0, 1 - (x / an) ** 2)); };

/** Pelo que nace en la coronilla y baja hasta `borde(ángulo)`, con 0 adelante y π en la nuca. */
export const pelo = (borde: (a: number) => number, grueso: number, mechas = 17) => paño(16, 64, (u, v) => {
  const a = (v - 0.5) * Math.PI * 2, baja = 0.252 - (0.252 - borde(Math.abs(a))) * u ** 1.7, [, z, an, fo] = corteEn(CABEZA, Math.max(0.09, baja));
  const cae = Math.max(0, 0.09 - baja), g = (grueso + cae * 0.12) * (1 + 0.2 * Math.sin(a * mechas) * u + 0.12 * Math.sin(a * 41 + 1) * u) * Math.min(1, u * 4);
  return [Math.sin(a) * (an + g), baja + grueso * Math.max(0, Math.min(1, (baja - 0.13) / 0.1)), z + Math.cos(a) * (fo + g)];
});
/** Mechas más claras y más oscuras del mismo pelo. */
export const mechado = (c: string) => { const claro = new THREE.Color(c).multiplyScalar(1.55).getStyle(), oscuro = new THREE.Color(c).multiplyScalar(0.7).getStyle(); return (x: number, _y: number, z: number) => { const k = Math.sin(Math.atan2(x, z) * 37 + z * 60) + Math.sin(Math.atan2(x, z) * 13); return k > 1 ? claro : k < -0.9 ? oscuro : c; }; };
export const frente = (alto: number, sien: number, nuca: number) => (a: number) => {
  const t = Math.min(1, a / 1.15), s = Math.min(1, Math.max(0, (a - 1.15) / 0.75));
  return alto + (sien - alto) * t ** 3 + (nuca - sien) * s * s * (3 - 2 * s);
};

/** Pecas en las mejillas y la nariz, un lunar o una cicatriz vieja. */
function marcas(p: Personaje): G[] {
  const tono = (k: string, t: number): Color => `#${new THREE.Color(p.piel).lerp(new THREE.Color(k), t).getHexString()}`, punto = (x: number, y: number, r: number, c: Color) => piel(en(esfera(r, 6), [x, y, cara(x, y)], [1, 1, 0.35]), c, 0);
  if (p.marca === 'pecas') return Array.from({ length: 22 }, (_, i) => { const lado = i % 2 ? 1 : -1, x = lado * (0.013 + ((i * 0.618) % 1) * 0.036), y = 0.078 + ((i * 0.381) % 1) * 0.024; return punto(x, y, 0.0011 + (i % 3) * 0.0003, tono('#7a3a1c', 0.5)); });
  if (p.marca === 'lunar') return [punto(0.029, 0.054, 0.0024, tono('#1d0f0a', 0.75))];
  if (p.marca === 'cicatriz') return [piel(miembro([[-0.044, 0.158, cara(0.044, 0.158), 0.0008], [-0.038, 0.136, cara(0.038, 0.136) + 0.0025, 0.0017], [-0.043, 0.098, cara(0.043, 0.098) + 0.0008, 0.0018], [-0.04, 0.078, cara(0.04, 0.078), 0.0007]], 6), tono('#f6c9bd', 0.55), 0)];
  return [];
}
function rostro(p: Personaje): G {
  const ceja = p.cejas ?? 1, c = p.piel, labio = new THREE.Color(c).lerp(new THREE.Color('#a3453f'), 0.45).getStyle(), sombra = new THREE.Color(c).multiplyScalar(0.72).getStyle(), mejilla = new THREE.Color(c).lerp(new THREE.Color('#c9604f'), 0.18).getStyle(), ojo = (x: number, y: number) => cara(x, y);
  return unir(
    piel(torso(CABEZA, 28, 30), (x, y, z) => (z > 0.05 && y > 0.05 && y < 0.095 && Math.abs(x) > 0.026 ? mejilla : c), 0.03),
    piel(miembro([[0, -0.11, -0.012, 0.056], [0, -0.05, -0.005, 0.048], [0, 0.03, 0.006, 0.05]], 14), c, 0.03),
    // Nariz: puente, punta y aletas.
    piel(miembro([[0, 0.132, cara(0, 0.132) - 0.006, 0.008], [0, 0.105, cara(0, 0.105) + 0.003, 0.0095], [0, 0.08, cara(0, 0.08) + 0.01, 0.0135], [0, 0.07, cara(0, 0.07) + 0.002, 0.009]], 10), c, 0.03),
    ...par(piel(en(esfera(0.0085, 8), [0.0105, 0.075, cara(0, 0.075) + 0.001]), c, 0.03)),
    ...par(piel(en(esfera(0.003, 6), [0.006, 0.0685, cara(0, 0.07) + 0.0065]), sombra, 0)),
    ...marcas(p),
    // Labios.
    piel(en(esfera(0.02, 12), [0, 0.0435, cara(0, 0.0435) - 0.0015], [1.1, 0.2, 0.3]), labio, 0.02),
    piel(en(esfera(0.02, 12), [0, 0.0365, cara(0, 0.0365) - 0.001], [0.95, 0.25, 0.32]), labio, 0.02),
    piel(miembro([[-0.024, 0.0455, cara(0.024, 0.0455) + 0.0005, 0.001], [0, 0.04, cara(0, 0.04) + 0.0045, 0.0014], [0.024, 0.0455, cara(0.024, 0.0455) + 0.0005, 0.001]], 5), sombra, 0),
    // Ojos, párpados y cejas.
    ...par(unir(
      piel(en(esfera(0.0135, 14), [0.03, 0.118, ojo(0.03, 0.118) - 0.0075], [1.1, 0.68, 1]), '#f3eee8', 0),
      piel(en(esfera(0.0066, 12), [0.03, 0.118, ojo(0.03, 0.118) + 0.0035], [1, 1, 0.45]), p.ojos, 0),
      piel(en(esfera(0.0034, 8), [0.03, 0.118, ojo(0.03, 0.118) + 0.0056], [1, 1, 0.5]), '#0b0807', 0),
      piel(en(esfera(0.0012, 5), [0.032, 0.1205, ojo(0.03, 0.118) + 0.0072]), '#ffffff', 0),
      piel(miembro([[0.014, 0.119, ojo(0.014, 0.119) + 0.001, 0.0016], [0.03, 0.1295, ojo(0.03, 0.1295) + 0.0035, 0.0028], [0.046, 0.12, ojo(0.046, 0.12) + 0.002, 0.0018]], 6), sombra, 0),
      piel(miembro([[0.013, 0.1405, ojo(0.013, 0.1405) + 0.001, 0.0024 * ceja], [0.03, 0.1475, ojo(0.03, 0.1475) + 0.0015, 0.0035 * ceja], [0.05, 0.1405, ojo(0.05, 0.1405) + 0.001, 0.0014 * ceja]], 6), p.pelo, 0.2),
      piel(en(esfera(0.02, 10), [0.0765, 0.1, -0.002], [0.35, 1.3, 0.8], [0.12, 0.35, 0]), c, 0.03),
      piel(en(esfera(0.011, 8), [0.0815, 0.102, 0.002], [0.3, 1.3, 0.8], [0.12, 0.35, 0]), sombra, 0),
    )),
  );
}

/** Mano con la palma hacia adentro. `cierra` va de 0, abierta, a 1, en puño. */
function mano(color: string, cierra: number): G {
  return unir(
    piel(en(esfera(0.036, 12), [0, -0.035, 0], [0.55, 1.15, 0.95]), color, 0.03),
    ...[-1.5, -0.5, 0.5, 1.5].map((d) => {
      const z = d * 0.0155, l = 0.055 - Math.abs(d + 0.4) * 0.008, k = -cierra;
      return piel(miembro([[0, -0.06, z, 0.0092], [k * 0.02, -0.06 - l * (0.55 - cierra * 0.25), z * 1.05, 0.0086], [k * 0.05 - 0.004, -0.06 - l * (1 - cierra * 0.85), z, 0.007]], 7), color, 0.03);
    }),
    piel(miembro([[0, -0.02, 0.028, 0.012], [-0.008, -0.045, 0.045, 0.0105], [-0.016, -0.068, 0.046, 0.008]], 7), color, 0.03),
  );
}

/** Una persona de pie, de 1,7 m. Mira hacia +z y se apoya en y = 0. */
export class Persona {
  readonly objeto = new THREE.Group();
  private tronco = new THREE.Group();
  private cabeza = new THREE.Group();
  private brazo = new THREE.Group();
  private brazoLibre = new THREE.Group();
  private farol = new THREE.Group();
  private parpados: THREE.Mesh;
  private fuego: THREE.Mesh;
  private seg = Math.random() * 9;
  private pestaneo = 2;
  private piernas: THREE.Mesh[];
  private pollera: THREE.Mesh | null = null;
  private largoPaso: number;
  private paso = 0;
  /** Lo que le pasa ahora y lo que le queda, en segundos. */
  private reaccion: Reaccion | null = null;
  private queda = 0;

  constructor(p: Omit<Personaje, 'pinta'> & { pinta: Personaje['pinta'] | ((p: Personaje) => Ropa) }) {
    const suave = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 }, 0.12), tela = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 }, 0.6);
    const poner = (a: THREE.Object3D, m: THREE.Material, ...g: G[]) => { const x = new THREE.Mesh(unir(...g), m); a.add(x); return x; };
    const { cabeza, ropa, piernas, manga, puno, corta } = (typeof p.pinta === 'function' ? p.pinta : PINTAS[p.pinta])(p as Personaje);
    // Las dos últimas piezas son las piernas, que giran desde la cadera; el resto es la pollera.
    if (piernas.length > 2) this.pollera = poner(this.objeto, tela, ...piernas.slice(0, -2));
    this.largoPaso = piernas.length > 2 ? 0.3 : 0.5;
    this.piernas = piernas.slice(-2).map((g) => { const x = poner(this.objeto, tela, g.translate(0, -CADERA, 0)); x.position.y = CADERA; return x; });
    this.objeto.add(this.tronco);
    poner(this.tronco, tela, ...ropa);

    this.cabeza.position.set(0, 1.44, 0);
    this.tronco.add(this.cabeza);
    poner(this.cabeza, suave, rostro(p as Personaje));
    poner(this.cabeza, tela, ...cabeza);
    this.parpados = poner(this.cabeza, suave, ...par(piel(en(esfera(0.0148, 12), [0.03, 0.118, cara(0.03, 0.118) - 0.0065], [1.1, 0.8, 1]), p.piel, 0.03)));

    // Brazo suelto a un lado; el otro, doblado, lleva la lámpara.
    this.brazoLibre.position.set(0.16, 1.32, 0);
    poner(this.brazoLibre, tela, piel(miembro([[-0.05, 0.03, 0, 0.026], [-0.012, 0.008, 0, 0.047], [0.014, -0.06, 0, 0.05], [0.035, -0.26, -0.008, 0.045], [0.045, -0.46, 0.035, 0.036], [0.046, -0.5, 0.045, 0.036]], 12, corta ? 60 : undefined), (_x, y) => (corta ? (y < -0.2 ? corta : manga) : y < -0.47 ? puno : manga), 0.08));
    poner(this.brazoLibre, suave, en(mano(p.piel, 0.25), [0.047, -0.495, 0.047], [1, 1, 1], [-0.15, 0, 0]));
    this.brazo.position.set(-0.16, 1.32, 0);
    poner(this.brazo, tela, piel(miembro([[0.05, 0.03, 0, 0.026], [0.012, 0.008, 0, 0.047], [-0.014, -0.06, 0, 0.05], [-0.04, -0.24, -0.01, 0.046], [-0.035, -0.285, 0.05, 0.043], [-0.02, -0.25, 0.2, 0.037], [-0.018, -0.24, 0.235, 0.037]], 12, corta ? 60 : 20), (_x, y, z) => (corta ? (y < -0.2 ? corta : manga) : z > 0.21 ? puno : manga), 0.08));
    poner(this.brazo, suave, en(par(mano(p.piel, 1))[1]!, [-0.016, -0.238, 0.225], [1, 1, 1], [-Math.PI / 2, 0, 0]));
    this.tronco.add(this.brazo, this.brazoLibre);

    this.farol.position.set(-0.016, -0.262, 0.3);
    this.brazo.add(this.farol);
    const metal: Color = '#3b3a3c';
    poner(this.farol, tela,
      piel(miembro([[-0.05, -0.115, 0, 0.004], [-0.05, -0.04, 0, 0.004], [0, 0, 0, 0.005], [0.05, -0.04, 0, 0.004], [0.05, -0.115, 0, 0.004]], 6, 16), metal, 0.1),
      pieza(torno([[0, -0.07], [0.018, -0.075], [0.022, -0.095], [0.055, -0.115], [0.058, -0.125], [0, -0.125]], 16), metal, [0, 0, 0]),
      pieza(torno([[0, -0.262], [0.05, -0.262], [0.056, -0.25], [0.05, -0.228], [0, -0.226]], 16), metal, [0, 0, 0]),
      ...vuelta(4, (c, s) => pieza(tubo([[c * 0.047, -0.12, s * 0.047], [c * 0.052, -0.175, s * 0.052], [c * 0.047, -0.232, s * 0.047]], 0.003), metal, [0, 0, 0])),
    );
    const vidrio = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.1, 14, 1, true), new THREE.MeshBasicMaterial({ color: p.llama, transparent: true, opacity: 0.28, depthWrite: false }));
    vidrio.position.y = -0.176;
    this.fuego = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 8), new THREE.MeshBasicMaterial({ color: p.llama }));
    this.fuego.position.y = -0.185;
    this.farol.add(this.fuego, vidrio);
  }

  /** Mueve piernas y brazo según lo rápido que camina. Va después de `animar`. */
  caminar(dt: number, rapidez: number): void {
    this.paso += dt * rapidez * 4.2;
    const k = Math.min(1, rapidez / 1.4), s = Math.sin(this.paso);
    this.piernas.forEach((x, i) => { x.rotation.x = (i ? -s : s) * this.largoPaso * k; });
    this.tronco.position.y += Math.abs(Math.cos(this.paso)) * 0.025 * k;
    this.brazoLibre.rotation.x += s * 0.45 * k;
  }
  /** Golpea o amasa con la mano libre. Va después de `animar`. */
  trabajar(): void { this.brazoLibre.rotation.x = -0.95 + Math.sin(this.seg * 5.5) * 0.45; this.cabeza.rotation.x = 0.3; }
  /** En el piso, con las piernas estiradas. La pollera, de pie, atravesaría el suelo. Va después de `animar`. */
  sentar(si: boolean): void {
    if (this.pollera) this.pollera.visible = !si;
    if (si) for (const p of this.piernas) p.rotation.x = -1.45;
  }
  /** Levanta los brazos y salta en el lugar. Va después de `animar`. */
  bailar(): void {
    const s = this.seg * 6;
    this.brazoLibre.rotation.x = -2.5 + Math.sin(s) * 0.35;
    this.tronco.rotation.z = Math.sin(s / 2) * 0.09;
    this.tronco.position.y += Math.abs(Math.sin(s / 2)) * 0.05;
    this.piernas.forEach((x, i) => { x.rotation.x = Math.max(0, i ? Math.sin(s / 2) : -Math.sin(s / 2)) * -0.35; });
  }
  /** Muestra con el cuerpo lo que le pareció algo. */
  reaccionar(r: Reaccion): void { this.reaccion = r; this.queda = DURA[r]; }
  /** Va al final, después de `animar` y de lo que esté haciendo. */
  sentir(dt: number): void {
    const r = this.reaccion;
    if (!r) return;
    if ((this.queda -= dt) <= 0) { this.reaccion = null; this.brazo.rotation.set(0, 0, 0); this.brazoLibre.rotation.z = 0; this.tronco.rotation.x = 0; this.cabeza.rotation.z = 0; return; }
    // Entra y sale de a poco.
    const s = this.seg, k = Math.min(1, (DURA[r] - this.queda) * 4, this.queda * 4), { brazo, brazoLibre: libre, cabeza, tronco } = this;
    if (r === 'rie') { cabeza.rotation.x = -0.28 * k; tronco.rotation.x = Math.sin(s * 17) * 0.035 * k; tronco.position.y += Math.abs(Math.sin(s * 17)) * 0.012 * k; libre.rotation.x = -0.7 * k; libre.rotation.z = -0.35 * k; }
    else if (r === 'abraza') { libre.rotation.x = -1.35 * k; libre.rotation.z = -0.4 * k; brazo.rotation.x = -0.55 * k; brazo.rotation.z = 0.3 * k; tronco.rotation.x = 0.14 * k; }
    else if (r === 'asiente') { cabeza.rotation.x = Math.sin(s * 9) * 0.16 * k; libre.rotation.x = -0.35 * k; }
    else if (r === 'niega') { cabeza.rotation.y += Math.sin(s * 11) * 0.12 * k; tronco.rotation.x = -0.05 * k; }
    else if (r === 'enoja') { cabeza.rotation.x = 0.16 * k; cabeza.rotation.z = Math.sin(s * 14) * 0.05 * k; libre.rotation.x = (-1.1 + Math.sin(s * 15) * 0.35) * k; tronco.rotation.x = 0.07 * k; }
    else this.bailar();
  }
  /** De 0 a 1. Cuanto más chico, más grande es la cabeza respecto del cuerpo. `ancho`: lo rellenito, para los bebés. */
  crecer(k: number, ancho = 1): void { this.objeto.scale.set(k * ancho, k, k * ancho); const c = 1 + (1 - k) * 0.7; this.cabeza.scale.set(c / Math.sqrt(ancho), c, c / Math.sqrt(ancho)); }
  /** Pone algo en la mano libre: se mueve con el brazo. */
  empunar(o: THREE.Object3D): void { o.position.set(0.05, -0.5, 0.07); o.rotation.set(1.25, 0, 0); this.brazoLibre.add(o); }
  /** Los chicos andan con las manos libres. */
  private conFarol = true;
  llevarFarol(si: boolean): void { if (si !== this.conFarol) { this.conFarol = si; this.farol.visible = si; } }
  /** Más fina o más ancha, con la cabeza del mismo tamaño. */
  ensanchar(k: number): void { this.objeto.scale.set(k, 1, k); this.cabeza.scale.set(1 / k, 1, 1 / k); }
  /** Para dormir se deja la lámpara, se estiran brazos y piernas y se cierran los ojos. */
  dormir(si: boolean): void {
    this.farol.visible = !si && this.conFarol;
    // Queda debajo de la frazada, y la atravesaría.
    if (this.pollera) this.pollera.visible = !si;
    if (!si) return;
    this.parpados.visible = true;
    this.brazo.rotation.x = 0.8;
    this.brazoLibre.rotation.x = 0;
    this.cabeza.rotation.set(0, 0, 0);
    for (const p of this.piernas) p.rotation.x = 0;
  }

  /** `giro` e `inclina`: hacia dónde mira la cabeza respecto del cuerpo. */
  animar(dt: number, giro: number, inclina: number, llama: boolean): void {
    this.seg += dt;
    const s = this.seg, k = 1 - Math.exp(-dt * 6), r = this.cabeza.rotation;
    r.y += (Math.max(-0.9, Math.min(0.9, giro)) - r.y) * k;
    r.x += (Math.max(-0.4, Math.min(0.4, inclina)) + Math.sin(s * 0.7) * 0.03 - r.x) * k;
    // Respira y cambia el peso de una pierna a la otra.
    this.tronco.position.y = Math.sin(s * 1.7) * 0.004;
    this.tronco.rotation.z = Math.sin(s * 0.45) * 0.018;
    this.brazoLibre.rotation.x = Math.sin(s * 0.9) * 0.05;
    this.brazo.rotation.x = Math.sin(s * 1.1) * 0.03;
    this.farol.rotation.set(-this.brazo.rotation.x + Math.sin(s * 1.6) * 0.05, 0, Math.sin(s * 1.3) * 0.06);
    if ((this.pestaneo -= dt) < -0.13) this.pestaneo = 1.5 + Math.random() * 4;
    this.parpados.visible = this.pestaneo < 0;
    const t = (llama ? 1.35 : 0.85) + Math.sin(s * 11) * 0.06;
    this.fuego.scale.set(0.014 * t, 0.034 * t, 0.014 * t);
  }
}

/** Segundos que dura cada gesto. */
const DURA: Record<Reaccion, number> = { rie: 2.2, abraza: 2, asiente: 1.6, niega: 1.6, enoja: 2, baila: 4 };
export interface Ropa { cabeza: G[]; ropa: G[]; piernas: G[]; manga: string; puno: string; /** Manga corta: el color de la piel del brazo. */ corta?: Color }
export const oscurecer = (c: string, k: number): Color => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
const CADERA = 0.9;
export const TRONCO: Corte[] = [[0.82, 0, 0.13, 0.1], [0.88, 0, 0.158, 0.115], [0.98, 0, 0.145, 0.105], [1.1, 0.004, 0.146, 0.108], [1.22, 0.008, 0.158, 0.114], [1.31, 0, 0.16, 0.1], [1.365, -0.006, 0.125, 0.08], [1.4, -0.006, 0.066, 0.064]];
export const pecho = (x: number, y: number, afuera: number) => { const [, z, an, fo] = corteEn(TRONCO, y); return z + (fo + afuera) * Math.sqrt(Math.max(0, 1 - (x / (an + afuera)) ** 2)); };
/** Prenda que sigue el tronco, un poco más afuera. */
export const prenda = (color: Parameters<typeof piel>[1], afuera = 0, abajo = 0) => piel(torso(TRONCO.slice(abajo).map(([y, z, a, f]) => [y, z, a + afuera, f + afuera]), 60, 34), color, 0.07);
export const pantalon = (color: string | ((alto: number) => string), bota: string, alta = 0.12) => par(unir(
  piel(miembro([[0.07, 0.93, 0, 0.08], [0.082, 0.84, 0, 0.088], [0.09, 0.5, 0.008, 0.06], [0.092, 0.3, -0.004, 0.056], [0.094, 0.08, -0.01, 0.052]], 14, typeof color === 'string' ? 18 : 80), (_x, y) => (y < alta ? bota : typeof color === 'string' ? color : color(y)), 0.08),
  piel(en(lomo([[-0.075, 0.045, 0.03, 0.035], [-0.05, 0.05, 0.043, 0.05], [0.03, 0.043, 0.045, 0.043], [0.1, 0.032, 0.05, 0.032], [0.155, 0.028, 0.03, 0.022]], 14, 18), [0.094, 0, 0]), (_x, y) => (y < 0.014 ? '#1b1614' : bota), 0.08),
));
/** Tela que cae en pliegues: angosta arriba, ancha y despareja abajo. */
export const falda = (arriba: number, abajo: number, alto: number, pliegues: number) => paño(10, pliegues * 6, (u, v) => {
  const a = v * Math.PI * 2, onda = Math.cos(a * pliegues + Math.sin(a * 2) * 0.8), r = (arriba + (abajo - arriba) * u ** 0.8) * (1 + onda * 0.07 * u);
  return [Math.cos(a) * r, -u * alto, Math.sin(a) * r * 0.8];
});
export const bufanda = (color: Color) => [
  pieza(new THREE.TorusGeometry(0.072, 0.03, 8, 22), color, [0, 1.405, 0.004], [1.1, 1, 0.9], [Math.PI / 2 + 0.12, 0, 0]),
  pieza(new THREE.TorusGeometry(0.068, 0.026, 8, 22), color, [0.004, 1.44, 0.002], [1.05, 1, 0.8], [Math.PI / 2 - 0.05, 0.08, 0]),
  piel(en(paño(12, 6, (u, v) => [(v - 0.5) * 0.085, -u * 0.3, Math.sin(v * 9 + u * 3) * 0.005 + Math.sin(u * 2.6) * 0.045]), [0.05, 1.4, 0.106]), (_x, y) => (Math.sin(y * 130) > 0.75 ? oscurecer(color, 0.6) : color), 0.08),
];
export const boton = (y: number, z: number, x = 0) => piel(en(esfera(0.009, 8), [x, y, z], [1, 1, 0.4]), '#e9dcc0', 0);

const PINTAS: Record<Personaje['pinta'], (p: Personaje) => Ropa> = {
  /** Saco de lana abierto sobre camisa clara, pollera larga y rodete. */
  pollera: (p) => ({
    manga: p.ropa, puno: oscurecer(p.ropa, 0.75),
    cabeza: [
      piel(pelo(frente(0.185, 0.115, 0.06), 0.013, 23), mechado(p.pelo), 0.18),
      piel(en(esfera(0.05, 14), [0, 0.272, -0.06], [1.05, 0.85, 1]), mechado(p.pelo), 0.22),
      ...[0, 1, 2].map((i) => pieza(lamina(0.05, 0.022, 0.006), '#5f8f3f', [0.066, 0.175, -0.05], [1, 1, 1], [0.4, 1.6 + i * 0.7, 1.1])),
    ],
    ropa: [
      prenda((x, y, z) => (Math.abs(Math.atan2(x, z)) < 0.3 ? '#efe6d4' : y < 0.9 ? oscurecer(p.ropa, 0.75) : p.ropa), 0.006),
      ...[1.0, 1.08, 1.16, 1.24].map((y) => boton(y, 0.121 + (y > 1.1 ? 0.008 : 0))),
    ],
    piernas: [
      piel(en(falda(0.15, 0.25, 0.66, 13), [0, 0.93, 0]), (_x, y) => (y < 0.31 ? '#4a3226' : '#6d4a38'), 0.07),
      ...pantalon('#3a3230', '#4b3226', 0.3),
    ],
  }),
  /** Buzo de lana gruesa, gorro tejido, bufanda y barba blanca. */
  farero: (p) => ({
    manga: p.ropa, puno: oscurecer(p.ropa, 0.7),
    cabeza: [
      piel(pelo(frente(0.17, 0.09, 0.035), 0.009), mechado(p.pelo), 0.12),
      // Barba y bigote.
      piel(paño(12, 26, (u, v) => {
        const a = (v - 0.5) * 2.9, y = 0.078 - Math.max(0, 1 - Math.abs(a) * 1.6) * 0.052 - u * (0.075 + 0.06 * Math.cos(a)), [, z, an, fo] = corteEn(CABEZA, Math.max(0.012, y)), g = 0.008 + 0.016 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)) + Math.sin(v * 70 + u * 4) * 0.0022;
        return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)];
      }), p.pelo, 0.12),
      ...par(piel(miembro([[0.002, 0.056, cara(0, 0.056) + 0.004, 0.008], [0.022, 0.05, cara(0.022, 0.05) + 0.004, 0.0085], [0.042, 0.034, cara(0.042, 0.034) + 0.004, 0.003]], 8), p.pelo, 0.12)),
      // Gorro, con el borde doblado.
      piel(pelo(() => 0.168, 0.02, 30), '#8c3029', 0.1),
      piel(paño(5, 48, (u, v) => { const a = v * Math.PI * 2, y = 0.158 + u * 0.045, [, z, an, fo] = corteEn(CABEZA, y), g = 0.02 + Math.sin(u * Math.PI) * 0.012 + Math.sin(a * 30) * 0.0018; return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)]; }), '#a23b32', 0.08),
    ],
    ropa: [
      prenda((x, y, z) => (y < 0.9 ? oscurecer(p.ropa, 0.7) : Math.sin(Math.atan2(x, z) * 34) > 0.55 ? oscurecer(p.ropa, 0.86) : p.ropa), 0.017),
      ...bufanda('#b5493b'),
    ],
    piernas: pantalon('#4b4a48', '#2a2422', 0.27),
  }),
  /** Mameluco de jean sobre remera, rulos y anteojos. */
  mameluco: (p) => ({
    manga: '#e2b13c', puno: '#c99a2e',
    cabeza: [
      piel(pelo(frente(0.19, 0.13, 0.05), 0.016), mechado(p.pelo), 0.2),
      ...Array.from({ length: 74 }, (_, i) => {
        const h = 0.06 + ((i * 0.618) % 1) * 0.2, a = i * 2.4, [, z, an, fo] = corteEn(CABEZA, Math.min(0.225, h)), s = Math.sin(a), c = Math.cos(a), t = h > 0.225 ? 0.5 : 1;
        return c > 0.35 && h < 0.2 || (Math.abs(s) > 0.8 && h < 0.13) ? null : piel(en(new THREE.TorusGeometry(0.019, 0.0095, 6, 9), [s * (an + 0.02) * t, h + 0.012, z + c * (fo + 0.02) * t], [1, 1, 1], [i, a, i * 0.7]), p.pelo, 0.2);
      }).filter((g): g is G => !!g),
      ...par(unir(
        piel(en(new THREE.TorusGeometry(0.0215, 0.0022, 6, 22), [0.031, 0.117, 0.107], [1.05, 0.95, 1], [0, 0.18, 0]), '#8c2f2a', 0),
        piel(miembro([[0.053, 0.121, 0.102, 0.002], [0.074, 0.12, 0.05, 0.002], [0.08, 0.116, -0.004, 0.002]], 5), '#8c2f2a', 0),
      )),
      piel(miembro([[-0.009, 0.12, 0.11, 0.0018], [0, 0.123, 0.113, 0.0018], [0.009, 0.12, 0.11, 0.0018]], 5), '#8c2f2a', 0),
    ],
    ropa: [
      prenda((_x, y) => (y < 1.02 ? '#43608a' : '#e2b13c'), 0.004),
      // Pechera con bolsillo, tiradores y hebillas.
      piel(paño(8, 10, (u, v) => { const x = (v - 0.5) * 0.2; return [x, 1.0 + u * 0.24, 0.134 - x * x * 1.6]; }), (x, y) => (Math.abs(x) > 0.093 || y > 1.23 ? '#6f8cb5' : '#43608a'), 0.08),
      piel(paño(4, 6, (u, v) => { const x = (v - 0.5) * 0.095; return [x, 1.1 + u * 0.08, 0.138 - x * x * 1.6]; }), (_x, y) => (y > 1.165 ? '#6f8cb5' : '#4d6d9b'), 0.08),
      ...par(unir(
        piel(paño(16, 2, (u, v) => { const a = u * Math.PI; return [0.082 + (v - 0.5) * 0.034 - Math.sin(a) * 0.004, 1.225 + Math.sin(a) * 0.166, Math.cos(a) * 0.122 + 0.003]; }), '#3b567d', 0.08),
        boton(1.215, 0.129, 0.082),
      )),
    ],
    piernas: pantalon('#43608a', '#7a4a2a', 0.16),
  }),
  /** Tapado largo, pelo suelto y sombrero de fieltro con una pluma. */
  tapado: (p) => ({
    manga: p.ropa, puno: oscurecer(p.ropa, 0.7),
    cabeza: [
      piel(pelo((a) => (a < 0.75 ? 0.18 : a < 1.3 ? 0.18 - ((a - 0.75) / 0.55) * 0.31 : -0.13 - (a - 1.3) * 0.045), 0.013, 27), mechado(p.pelo), 0.16),
      pieza(torno([[0, 0.29], [0.04, 0.297], [0.075, 0.288], [0.09, 0.25], [0.098, 0.19], [0.13, 0.182], [0.172, 0.187], [0.174, 0.18], [0.13, 0.174], [0.09, 0.178]], 32), '#4a3a38', [0, 0.005, -0.004], [1, 1, 1.12], [-0.07, 0, 0]),
      pieza(torno([[0.096, 0.187], [0.1, 0.19], [0.097, 0.213], [0.093, 0.213]], 32), oscurecer(p.ropa, 0.8), [0, 0.005, -0.004], [1.01, 1, 1.13], [-0.07, 0, 0]),
      pieza(lamina(0.17, 0.034, 0.03, 0.15, 10), '#d8d2c6', [0.106, 0.2, 0.03], [1, 1, 1], [0, 1.25, 0.8]),
    ],
    ropa: [
      prenda((x, y, z) => (Math.abs(Math.atan2(x, z)) < 0.03 && y < 1.24 ? oscurecer(p.ropa, 0.6) : p.ropa), 0.014),
      // Solapas y cinturón.
      piel(paño(8, 6, (u, v) => { const y = 1.23 + u * 0.155, x = (v - 0.5) * u * 0.13; return [x, y, pecho(x, y, 0.017)]; }), '#efe9df', 0.05),
      ...par(piel(paño(8, 3, (u, v) => { const y = 1.2 + u * 0.18, x = 0.004 + u * 0.058 + v * 0.05 * Math.sin(Math.PI * (0.2 + u * 0.6)); return [x, y, pecho(x, y, 0.021)]; }), oscurecer(p.ropa, 0.8), 0.08)),
      pieza(new THREE.TorusGeometry(0.155, 0.014, 8, 30), oscurecer(p.ropa, 0.55), [0, 0.99, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0]),
      ...[1.06, 1.14].map((y) => boton(y, 0.128, 0.03)),
    ],
    piernas: [piel(en(falda(0.162, 0.215, 0.5, 9), [0, 0.99, 0]), p.ropa, 0.07), ...pantalon('#33303a', '#3a2723', 0.36)],
  }),
};
