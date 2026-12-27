import * as THREE from 'three';
import { en, esfera, miembro, par, piel, torso, type Tono } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { bola, cristal, pieza, tallada, unir } from '../../render/piezas';
import { hash2 } from '../../motor/azar';
import { arco } from './modelos';
import type { Extra } from './criadero';
import type { Clase, Monstruo } from './monstruo';

type G = THREE.BufferGeometry;
/** Las partes de un cuerpo. Brazos y piernas cuelgan de su articulación, que queda en el origen. */
interface Partes { tronco: G; cabeza: G; ojos: G; brazo: G; otroBrazo: G; pierna: G; otraPierna: G; /** Alturas y anchos de las articulaciones. */ cuello: number; hombro: [number, number]; cadera: [number, number]; brilla: string }

const PIEL = '#7f8c6c', TELA = '#4a5560', PANTALON = '#3d352c', HUESO = '#d9d2bd', SOMBRA = '#a59c84';

function errante(): Partes {
  // Ropa gastada: manchas y agujeros por donde asoma la piel.
  const tela = (c: string, roto: string): Tono => (x, y, z) => { const h = hash2(Math.round(x * 22), Math.round(z * 22), Math.round(y * 22)); return h > 0.9 ? roto : h < 0.2 ? '#2f343a' : c; };
  const brazo = (largo: number) => unir(
    piel(miembro([[0, 0.02, 0, 0.062], [0, -0.14, 0, 0.056], [0, -0.27, 0.01, 0.05]], 8), tela(TELA, PIEL), 0.2),
    piel(miembro([[0, -0.24, 0.01, 0.04], [0, -0.4, 0.02, 0.034], [0, -largo, 0.03, 0.028]], 8), PIEL, 0.2),
    piel(en(esfera(0.042, 8), [0, -largo - 0.03, 0.035], [0.7, 1.2, 1]), PIEL, 0.2),
    ...[-1, 0, 1].map((k) => piel(miembro([[k * 0.018, -largo - 0.05, 0.04, 0.011], [k * 0.024, -largo - 0.13, 0.055, 0.007]], 5), '#6a755a', 0.1)),
  );
  const pierna = (baja: number) => unir(
    piel(miembro([[0, 0.02, 0, 0.085], [0, -0.3, 0.015, 0.066], [0, baja, 0, 0.06]], 8), tela(PANTALON, PIEL), 0.2),
    piel(miembro([[0, baja + 0.05, 0, 0.042], [0, -0.74, 0, 0.036]], 7), PIEL, 0.2),
    piel(en(esfera(0.06, 9), [0, -0.765, 0.045], [0.8, 0.6, 1.7]), '#3a2d22', 0.15),
  );
  return {
    tronco: unir(
      piel(torso([[0.72, 0, 0.13, 0.09], [0.86, 0, 0.15, 0.1], [1.05, 0.01, 0.17, 0.115], [1.24, -0.01, 0.2, 0.115], [1.36, -0.02, 0.13, 0.08], [1.41, -0.01, 0.055, 0.055]], 14, 14), tela(TELA, PIEL), 0.25),
      // Jirones que cuelgan de la ropa.
      ...[0, 1, 2, 3, 4, 5].map((k) => { const a = k * 1.05 + 0.3; return piel(miembro([[Math.cos(a) * 0.13, 0.8, Math.sin(a) * 0.09, 0.03], [Math.cos(a) * 0.15, 0.68 - (k % 3) * 0.04, Math.sin(a) * 0.11, 0.006]], 5), TELA, 0.3); }),
    ),
    cabeza: unir(
      piel(torso([[-0.04, 0, 0.04, 0.045], [0.02, 0.025, 0.06, 0.075], [0.09, 0.01, 0.082, 0.095], [0.17, 0, 0.085, 0.1], [0.25, -0.01, 0.045, 0.055]], 14, 14), (_x, y, z) => (y > 0.18 && z < 0.06 ? '#33302a' : PIEL), 0.2),
      piel(en(esfera(0.03, 8), [0, 0.035, 0.092], [1.3, 0.55, 0.5]), '#2a1c1a', 0),
      piel(en(esfera(0.018, 6), [0, 0.09, 0.1], [0.8, 1.2, 0.8]), '#6a755a', 0.1),
      ...par(piel(en(esfera(0.024, 8), [0.036, 0.125, 0.082], [1, 0.8, 0.6]), '#22261d', 0)),
    ),
    ojos: unir(...par(piel(en(esfera(0.009, 6), [0.036, 0.125, 0.098]), '#ffffff', 0))),
    brazo: brazo(0.5), otroBrazo: brazo(0.5), pierna: pierna(-0.6), otraPierna: pierna(-0.45),
    cuello: 1.4, hombro: [0.215, 1.3], cadera: [0.085, 0.8], brilla: '#d8e86a',
  };
}

function esqueleto(): Partes {
  const h = (puntos: Parameters<typeof miembro>[0], c = HUESO) => piel(miembro(puntos, 6), c, 0.14);
  const nudo = (x: number, y: number, z: number, r: number) => piel(en(esfera(r, 7), [x, y, z]), HUESO, 0.14);
  const extremidad = (a: number, b: number, pie: boolean) => unir(
    nudo(0, 0, 0, 0.035), h([[0, 0, 0, 0.022], [0, -a / 2, 0, 0.016], [0, -a, 0, 0.022]]), nudo(0, -a, 0, 0.029),
    h([[0.012, -a, 0, 0.014], [0.012, -a - b, 0, 0.012]]), h([[-0.012, -a, 0, 0.012], [-0.012, -a - b, 0, 0.011]], SOMBRA),
    ...(pie ? [h([[0, -a - b, -0.03, 0.02], [0, -a - b - 0.02, 0.05, 0.022], [0, -a - b - 0.03, 0.13, 0.012]])]
      : [-1, 0, 1].map((k) => h([[k * 0.012, -a - b, 0, 0.01], [k * 0.02, -a - b - 0.09, 0.015, 0.006]]))),
  );
  const tira = unir(extremidad(0.28, 0.26, false), arco().scale(0.95, 0.95, 0.95).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -0.6, 0.02));
  return {
    tronco: unir(
      h([[0, 0.8, 0, 0.032], [0, 0.95, -0.015, 0.026], [0, 1.2, -0.035, 0.026], [0, 1.42, -0.005, 0.022]]),
      // Costillas: aros abiertos adelante, y el esternón.
      ...[0, 1, 2, 3, 4].flatMap((k) => { const y = 1.06 + k * 0.066, r = [0.1, 0.125, 0.135, 0.13, 0.1][k]!; return par(h([[0.01, y + 0.02, -0.05, 0.012], [r, y, -0.02, 0.011], [r * 0.85, y - 0.03, 0.06, 0.01], [0.015, y - 0.02, 0.09, 0.009]])); }),
      h([[0, 1.05, 0.092, 0.012], [0, 1.34, 0.085, 0.016]]),
      ...par(h([[0.01, 1.35, 0.06, 0.012], [0.1, 1.38, 0.03, 0.012], [0.185, 1.36, 0, 0.014]])),
      ...par(piel(en(esfera(0.07, 9), [0.06, 0.82, 0], [1, 0.8, 0.6]), HUESO, 0.14)),
      piel(torso([[0.62, 0, 0.11, 0.08], [0.78, 0, 0.125, 0.09], [0.86, 0, 0.12, 0.085]], 12, 8), '#4d4238', 0.3),
    ),
    cabeza: unir(
      piel(torso([[0.03, 0.03, 0.05, 0.06], [0.08, 0.015, 0.068, 0.085], [0.15, 0, 0.08, 0.098], [0.21, -0.005, 0.065, 0.08], [0.25, -0.01, 0.025, 0.035]], 14, 12), HUESO, 0.1),
      piel(en(esfera(0.05, 9), [0, -0.005, 0.045], [0.95, 0.55, 0.9]), SOMBRA, 0.12),
      ...[-2, -1, 0, 1, 2].map((k) => piel(en(new THREE.BoxGeometry(0.012, 0.02, 0.01), [k * 0.015, 0.022, 0.088 - Math.abs(k) * 0.004]), '#efe9d8', 0)),
      ...par(piel(en(esfera(0.026, 9), [0.034, 0.125, 0.076], [1, 0.95, 0.6]), '#16130f', 0)),
      piel(en(esfera(0.013, 6), [0, 0.078, 0.092], [0.8, 1.2, 0.6]), '#16130f', 0),
    ),
    ojos: unir(...par(piel(en(esfera(0.008, 6), [0.034, 0.125, 0.09]), '#ffffff', 0))),
    brazo: extremidad(0.28, 0.26, false), otroBrazo: tira, pierna: extremidad(0.38, 0.36, true), otraPierna: extremidad(0.38, 0.36, true),
    cuello: 1.42, hombro: [0.19, 1.36], cadera: [0.075, 0.79], brilla: '#ff8a4a',
  };
}

function golem(): Partes {
  const roca = (an: number, al: number, fo: number, x: number, y: number, z: number, c: '#7d7f82' | '#6a6c70' | '#8f9194' = '#7d7f82') => pieza(tallada(new THREE.BoxGeometry(an, al, fo, 2, 2, 2), 0.028), c, [x, y, z]);
  const gema = (x: number, y: number, z: number, t: number, giro: [number, number, number]) => pieza(cristal(), '#7fe6da', [x, y, z], [t * 0.4, t, t * 0.4], giro);
  const brazo = () => unir(roca(0.24, 0.26, 0.26, 0, -0.04, 0, '#8f9194'), roca(0.18, 0.34, 0.19, 0, -0.32, 0.01, '#6a6c70'), roca(0.27, 0.36, 0.28, 0, -0.62, 0.03), roca(0.25, 0.15, 0.27, 0, -0.85, 0.05, '#6a6c70'));
  const pierna = () => unir(roca(0.22, 0.3, 0.24, 0, -0.12, 0, '#6a6c70'), roca(0.25, 0.26, 0.27, 0, -0.37, 0.01), roca(0.28, 0.12, 0.36, 0, -0.54, 0.05, '#8f9194'));
  return {
    tronco: unir(
      roca(0.5, 0.3, 0.34, 0, 0.72, 0, '#6a6c70'), roca(0.72, 0.42, 0.46, 0, 1.06, 0), roca(0.84, 0.3, 0.5, 0, 1.34, -0.02, '#8f9194'),
      ...[[-0.2, 1.42, -0.12, 0.34], [0.05, 1.46, -0.16, 0.42], [0.25, 1.4, -0.1, 0.28]].map(([x, y, z, t], i) => gema(x!, y!, z!, t!, [-0.4, i, (1 - i) * 0.4])),
      gema(0.12, 1.02, 0.2, 0.2, [1.2, 0, 0.3]),
    ),
    cabeza: unir(roca(0.36, 0.3, 0.34, 0, 0.12, 0.04), roca(0.4, 0.08, 0.14, 0, 0.2, 0.2, '#6a6c70'), roca(0.28, 0.09, 0.12, 0, -0.01, 0.19, '#8f9194')),
    ojos: unir(...par(pieza(bola(0.028, 6), '#ffffff', [0.08, 0.12, 0.22], [1.3, 0.7, 0.6]))),
    brazo: brazo(), otroBrazo: brazo(), pierna: pierna(), otraPierna: pierna(),
    cuello: 1.5, hombro: [0.5, 1.4], cadera: [0.17, 0.6], brilla: '#7ff5e6',
  };
}

/** Una armadura vacía: el fuego de adentro asoma por las junturas. */
function forjado(): Partes {
  const placa = (an: number, al: number, fo: number, x: number, y: number, z: number, c: `#${string}` = '#8d858a', giro: [number, number, number] = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(an, al, fo, 2, 2, 2), 0.012), c, [x, y, z], [1, 1, 1], giro);
  const brasa = (r: number, x: number, y: number, z: number, alto = 1) => pieza(bola(r, 8), '#ffe3a0', [x, y, z], [1, alto, 1]), BORDE = '#d08a4a', OSCURO = '#554c50';
  const brazo = (martillo: boolean) => unir(
    placa(0.2, 0.15, 0.22, 0, 0.02, 0), placa(0.21, 0.03, 0.23, 0, -0.06, 0, BORDE), brasa(0.055, 0, -0.13, 0, 1.4), placa(0.13, 0.2, 0.14, 0, -0.26, 0, OSCURO), brasa(0.05, 0, -0.38, 0),
    placa(0.15, 0.2, 0.16, 0, -0.5, 0.01), placa(0.12, 0.1, 0.13, 0, -0.65, 0.02, OSCURO),
    ...(martillo ? [pieza(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 7).rotateX(Math.PI / 2), '#5a3a2a', [0, -0.66, 0.2]), placa(0.15, 0.3, 0.15, 0, -0.66, 0.5), placa(0.17, 0.05, 0.17, 0, -0.52, 0.5, '#ffe3a0'), placa(0.17, 0.05, 0.17, 0, -0.8, 0.5, '#ffe3a0')] : []),
  );
  const pierna = () => unir(brasa(0.06, 0, -0.03, 0, 1.3), placa(0.17, 0.26, 0.19, 0, -0.2, 0), brasa(0.05, 0, -0.36, 0), placa(0.18, 0.08, 0.2, 0, -0.37, 0.03, BORDE), placa(0.16, 0.24, 0.18, 0, -0.52, 0, OSCURO), placa(0.18, 0.1, 0.29, 0, -0.68, 0.05));
  return {
    tronco: unir(
      brasa(0.17, 0, 0.92, 0, 1.2), placa(0.36, 0.12, 0.24, 0, 0.78, 0, OSCURO), placa(0.4, 0.04, 0.27, 0, 0.85, 0, BORDE),
      placa(0.46, 0.34, 0.3, 0, 1.2, 0), placa(0.12, 0.3, 0.04, -0.13, 1.2, 0.155, OSCURO), placa(0.12, 0.3, 0.04, 0.13, 1.2, 0.155, OSCURO),
      ...[1.1, 1.18, 1.26].map((y) => placa(0.11, 0.025, 0.05, 0, y, 0.15, '#fff0c0')), placa(0.34, 0.06, 0.28, 0, 1.39, 0, BORDE),
      ...[-1, 1].map((k) => placa(0.07, 0.24, 0.07, k * 0.12, 1.38, -0.19, OSCURO, [-0.3, 0, 0])),
    ),
    cabeza: unir(brasa(0.09, 0, 0.0, 0), placa(0.25, 0.26, 0.27, 0, 0.14, 0), placa(0.27, 0.04, 0.29, 0, 0.21, 0, BORDE), placa(0.2, 0.05, 0.03, 0, 0.14, 0.135, '#1a1214'), placa(0.04, 0.14, 0.32, 0, 0.3, -0.02, '#f0a04a'), ...[-0.05, 0, 0.05].map((x) => placa(0.018, 0.07, 0.02, x, 0.05, 0.138, '#1a1214'))),
    ojos: unir(...par(pieza(bola(0.021, 6), '#ffffff', [0.05, 0.14, 0.15], [1.4, 0.7, 0.5]))),
    brazo: brazo(false), otroBrazo: brazo(true), pierna: pierna(), otraPierna: pierna(),
    cuello: 1.45, hombro: [0.32, 1.3], cadera: [0.11, 0.73], brilla: '#ffa03c',
  };
}

const HACER: Record<Clase, () => Partes> = { errante, esqueleto, golem, forjado }, hechas = new Map<Clase, Partes & { luz: THREE.Material }>();
/** Las formas se arman una vez y las comparten todos los de la misma clase. */
function partes(c: Clase): Partes & { luz: THREE.Material } {
  let p = hechas.get(c);
  if (!p) { const q = HACER[c](); hechas.set(c, (p = { ...q, luz: new THREE.MeshBasicMaterial({ color: q.brilla, fog: false }) })); }
  return p;
}
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
const NORMAL = new THREE.Color('#ffffff'), HELADO = new THREE.Color('#9fd0f0'), HERIDO = new THREE.Color('#ff7a66');

/** El cuerpo de un monstruo. Mira hacia +z. */
export class FiguraMonstruo {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.88 }, 0.7);
  private tronco = new THREE.Group();
  private cabeza = new THREE.Group();
  private brazos: THREE.Mesh[];
  private piernas: THREE.Mesh[];
  private seg = Math.random() * 9;
  private golpe = 0;
  private escala: number;

  private normal = NORMAL;

  constructor(readonly clase: Clase, { id, escala = 1, tono }: Partial<Extra> = {}) {
    this.escala = escala;
    if (tono) this.normal = new THREE.Color(tono);
    const p = partes(clase), malla = (g: G, m: THREE.Material = this.material) => { const x = new THREE.Mesh(g, m); x.castShadow = m === this.material; x.receiveShadow = x.castShadow; return x; };
    this.objeto.name = id ?? clase;
    this.cabeza.position.y = p.cuello;
    this.cabeza.add(malla(p.cabeza), malla(p.ojos, p.luz));
    this.brazos = [malla(p.brazo), malla(p.otroBrazo)];
    this.brazos.forEach((b, i) => b.position.set((i ? 1 : -1) * p.hombro[0], p.hombro[1], 0));
    this.piernas = [malla(p.pierna), malla(p.otraPierna)];
    this.piernas.forEach((b, i) => b.position.set((i ? 1 : -1) * p.cadera[0], p.cadera[1], 0));
    this.tronco.add(malla(p.tronco), this.cabeza, ...this.brazos);
    this.objeto.add(this.tronco, ...this.piernas);
    this.material.color.copy(this.normal);
    this.objeto.scale.setScalar(escala);
    this.pose(0, 0, 'ronda', 1);
  }
  actualizar(a: Monstruo, dt: number): void {
    const o = this.objeto, [x, y, z] = a.cuerpo.pos, v = Math.hypot(a.cuerpo.vel[0], a.cuerpo.vel[2]);
    o.position.x = x; o.position.z = z;
    o.position.y = Math.abs(y - o.position.y) > 1.5 ? y : acercar(o.position.y, y, dt * 14);
    o.rotation.y += (((a.cuerpo.rumbo - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 9);
    // Sale de la tierra y vuelve a hundirse.
    o.scale.setScalar((0.35 + 0.65 * a.presencia) * this.escala);
    o.visible = a.presencia > 0.02;
    this.material.color.copy(a.helado > 0 ? HELADO : a.dolor < 0.18 ? HERIDO : this.normal);
    if (a.helado > 0) return;
    this.seg += dt * (1.2 + v * (this.clase === 'golem' ? 2.2 : 3.2));
    this.golpe = a.animo === 'descansa' ? Math.min(1, this.golpe + dt * 7) : 0;
    this.pose(Math.min(1, v / 1.4), this.golpe, a.animo, dt * 9);
  }
  private pose(anda: number, golpe: number, animo: Monstruo['animo'], k: number): void {
    const s = Math.sin(this.seg), avisa = animo === 'avisa', caza = animo !== 'ronda', [b, c] = this.brazos as [THREE.Mesh, THREE.Mesh];
    this.piernas.forEach((g, i) => { g.rotation.x = acercar(g.rotation.x, (i ? s : -s) * 0.62 * anda, k); });
    let izq = s * 0.5 * anda, der = -s * 0.5 * anda, inclina = 0.04, abre = 0.06;
    if (this.clase === 'errante') { inclina = 0.16 + Math.abs(s) * 0.05; if (caza) { izq = -1.35 + s * 0.08; der = -1.25 - s * 0.08; } if (avisa) { izq = der = -2.3; inclina = -0.12; } else if (golpe) { izq = der = -0.7; inclina = 0.4; } }
    // Apunta con el arco adelante y tira la cuerda hacia atrás con la otra mano.
    else if (this.clase === 'esqueleto') { if (caza) { der = -1.5; izq = avisa ? -1.35 : -0.6; } }
    else { abre = 0.12; if (avisa) { izq = der = -2.7; inclina = -0.2; } else if (golpe) { izq = der = -0.45; inclina = 0.45; } }
    const r = avisa ? k * 0.8 : golpe ? k * 2.5 : k;
    b.rotation.x = acercar(b.rotation.x, izq, r); c.rotation.x = acercar(c.rotation.x, der, r);
    b.rotation.z = -abre; c.rotation.z = abre;
    if (this.clase === 'esqueleto') b.rotation.y = acercar(b.rotation.y, avisa ? 0.5 : 0, r);
    this.tronco.rotation.x = acercar(this.tronco.rotation.x, inclina, r);
    this.tronco.rotation.z = s * 0.045 * anda;
    this.cabeza.rotation.z = this.clase === 'errante' ? 0.2 + Math.sin(this.seg * 0.5) * 0.08 : 0;
    this.cabeza.rotation.y = caza ? 0 : Math.sin(this.seg * 0.35) * 0.4;
  }
  liberar(): void { this.material.dispose(); }
}
