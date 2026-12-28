import * as THREE from 'three';
import { en, esfera, espejo, lomo, miembro, paño, par, piel, type Tono } from '../../render/animales';
import type { Color } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';
import { Dragon, PATAS, type Pose } from './dragon';

export interface Piel { nombre: string; lomo: Color; oscuro: Color; panza: Color; tela: Color; hueso: Color }
/** El salvaje es siempre rojo; el propio puede salir de cualquiera de los otros. */
export const SALVAJE: Piel = { nombre: 'rojo', lomo: '#7c2a22', oscuro: '#4a1719', panza: '#c79a5e', tela: '#a84a2c', hueso: '#5d1f1c' };
export const PIELES: readonly Piel[] = [
  { nombre: 'verde', lomo: '#2f6b4a', oscuro: '#1b4231', panza: '#cdbf7c', tela: '#5f9a52', hueso: '#214f38' },
  { nombre: 'azul', lomo: '#2d4a80', oscuro: '#1b2c54', panza: '#a9b9cf', tela: '#5a7fc0', hueso: '#22386a' },
  { nombre: 'violeta', lomo: '#553479', oscuro: '#321c4d', panza: '#cbb0c9', tela: '#8a5cb0', hueso: '#412662' },
  { nombre: 'dorado', lomo: '#a87a2a', oscuro: '#6d4a18', panza: '#ecdcae', tela: '#d3a548', hueso: '#83591d' },
];
const CUERNO = '#ddcfae';
/** Lomo rojo con manchas y panza clara. */
const cuero = ({ lomo: LOMO, oscuro: OSCURO, panza: PANZA }: Piel): Tono => (x, y, z, arriba) => (arriba < -0.45 ? PANZA : (Math.round(x * 5) + Math.round(z * 4) * 3 + Math.round(y * 5)) % 5 === 0 ? OSCURO : LOMO);
const pua = (y: number, z: number, k: number) => piel(en(new THREE.ConeGeometry(0.085 * k, 0.42 * k, 5), [0, y, z], [0.6, 1, 1.2], [-0.5, 0, 0]), CUERNO);
/** Silla de cuero con su manta y la cincha. */
const montura = () => unir(
  piel(paño(8, 10, (u, v) => { const a = (v - 0.5) * 2.5; return [Math.sin(a) * 0.76, 0.02 + Math.cos(a) * 0.8, -0.2 + u * 0.95]; }), '#8f2f36', 0.1),
  piel(miembro([[0, 0.9, -0.22, 0.13], [0, 0.82, 0.05, 0.2], [0, 0.82, 0.4, 0.2], [0, 0.96, 0.68, 0.1]], 10), '#6b4426', 0.12),
  piel(en(new THREE.TorusGeometry(0.75, 0.04, 6, 24), [0, 0, 0.3], [1, 1.07, 1]), '#4d2f1a', 0.05),
);
const TRAMOS = 7, TRAMO = 0.55, grosor = (i: number) => 0.27 * (1 - i / (TRAMOS + 0.6));
/** Largo del brazo y de la mano de cada ala. */
const BRAZO = 2.1, MANO = 3.1;

const cuerpo = (c: Piel, silla: boolean) => unir(
  piel(lomo([[-1.75, 0.02, 0.2, 0.22], [-1.1, 0, 0.48, 0.5], [-0.3, -0.05, 0.66, 0.68], [0.6, 0.02, 0.7, 0.76], [1.2, 0.25, 0.46, 0.52], [1.6, 0.42, 0.3, 0.34]], 16), cuero(c)),
  ...[[0.42, -1.4, 0.7], [0.58, -0.95, 0.9], [0.7, -0.45, 1], [0.78, 0.05, 1.1], [0.86, 0.55, 1.1], [0.84, 1.02, 1]].filter(([, z]) => !silla || z! < -0.3 || z! > 1).map(([y, z, k]) => pua(y!, z!, k!)),
);
const cuello = (c: Piel) => unir(
  piel(miembro([[0, -0.08, -0.35, 0.4], [0, 0.25, 0.3, 0.33], [0, 0.68, 0.72, 0.27], [0, 0.92, 1.25, 0.25]], 12), cuero(c)),
  ...[[0.62, 0.15, 0.95], [0.98, 0.55, 0.85], [1.2, 0.95, 0.75]].map(([y, z, k]) => pua(y!, z!, k!)),
);
const diente = (x: number, y: number, z: number, k: number) => piel(en(new THREE.ConeGeometry(0.03, 0.13, 5), [x, y, z], [1, k, 1]), '#f1e9d2', 0);
const craneo = ({ lomo: LOMO, oscuro: OSCURO }: Piel) => unir(
  piel(miembro([[0, 0.02, -0.25, 0.26], [0, 0.1, 0.05, 0.3], [0, 0.06, 0.4, 0.21], [0, 0.02, 0.75, 0.17], [0, 0, 0.95, 0.12]], 12), (_x, y) => (y < -0.1 ? OSCURO : LOMO), 0.12),
  // Cuernos hacia atrás, cejas y hocico.
  ...par(piel(miembro([[0.16, 0.24, -0.02, 0.075], [0.26, 0.46, -0.3, 0.06], [0.3, 0.58, -0.68, 0.035], [0.27, 0.76, -0.98, 0.008]], 7), CUERNO)),
  ...par(piel(miembro([[0.22, 0.02, -0.12, 0.05], [0.36, 0.04, -0.36, 0.035], [0.42, 0.12, -0.58, 0.006]], 6), CUERNO)),
  ...par(piel(en(esfera(0.09, 8), [0.19, 0.25, 0.2], [0.7, 0.55, 1.8], [0.25, 0, 0]), OSCURO)),
  ...par(piel(en(esfera(0.05, 7), [0.08, 0.13, 0.86], [1, 0.8, 1.2]), OSCURO)),
  ...[0.4, 0.56, 0.72, 0.86].flatMap((z) => par(diente(0.17 - (z - 0.4) * 0.14, -0.13, z, -1))),
);
const quijada = ({ panza: PANZA }: Piel) => unir(
  piel(miembro([[0, -0.02, -0.05, 0.17], [0, -0.05, 0.3, 0.16], [0, -0.03, 0.66, 0.12], [0, 0, 0.86, 0.07]], 10), (_x, y) => (y > 0.05 ? '#8f3038' : PANZA), 0.12),
  ...[0.45, 0.62, 0.78].flatMap((z) => par(diente(0.11 - (z - 0.45) * 0.12, 0.1, z, 0.8))),
);
const tela = ({ hueso: HUESO, tela: TELA }: Piel): Tono => (x, _y, z) => (Math.abs(Math.sin(x * 2.1 + z * 0.8)) < 0.1 ? HUESO : TELA);
const brazo = (c: Piel) => unir(
  piel(miembro([[0, 0, 0, 0.17], [BRAZO * 0.5, 0.1, 0.12, 0.12], [BRAZO, 0, 0, 0.1]], 8), c.lomo),
  piel(paño(8, 6, (u, v) => [u * BRAZO, 0.02 - Math.sin(v * Math.PI) * 0.12, 0.05 - v * (1.7 + Math.sin(u * Math.PI) * -0.25 + u * 0.35)]), tela(c), 0.08),
);
/** La mano: tres dedos que salen de la muñeca y la tela entre ellos, con ondas en el borde. */
const mano = (c: Piel) => {
  const dedos = [0, 0.62, 1.15, 1.571], largos = [MANO, 2.75, 2.3, 2.05], punta = (t: number): [number, number] => {
    const k = Math.min(2, Math.floor(t * 3)), f = t * 3 - k, a = dedos[k]! + (dedos[k + 1]! - dedos[k]!) * f, l = (largos[k]! + (largos[k + 1]! - largos[k]!) * f) * (1 - 0.2 * Math.sin(f * Math.PI));
    return [Math.cos(a) * l, -Math.sin(a) * l];
  };
  return unir(
    piel(paño(18, 6, (u, v) => { const [x, z] = punta(u); return [x * v, -0.1 * Math.sin(v * Math.PI) - v * v * 0.12, z * v]; }), tela(c), 0.08),
    ...[0, 1, 2].map((k) => { const [x, z] = punta(k / 3); return piel(miembro([[0, 0.02, 0, 0.08], [x * 0.5, 0.02, z * 0.5, 0.05], [x, -0.12, z, 0.015]], 6), c.hueso); }),
    piel(en(new THREE.ConeGeometry(0.05, 0.32, 5), [0.02, 0.05, 0.18], [1, 1, 1], [1.3, 0, 0]), CUERNO),
  );
};
const pata = (c: Piel, grande: boolean) => {
  const g = grande ? 1 : 0.78, h = PATAS - 0.12;
  return unir(
    piel(miembro([[0, 0.1, 0, 0.3 * g], [0.06, -h * 0.4, grande ? 0.22 : -0.12, 0.21 * g], [0.06, -h * 0.72, grande ? -0.16 : 0.02, 0.12 * g], [0.06, -h * 0.96, 0.06, 0.12 * g]], 9), cuero(c)),
    ...[-0.13, 0, 0.13].flatMap((x) => [piel(en(esfera(0.085, 7), [0.06 + x, -h, 0.2], [0.8, 0.6, 1.7]), c.lomo), piel(en(new THREE.ConeGeometry(0.04, 0.17, 5), [0.06 + x, -h - 0.02, 0.4], [1, 1, 1], [1.7, 0, 0]), CUERNO)]),
  );
};
const tramo = (c: Piel, i: number) => {
  const r = grosor(i), s = grosor(i + 1);
  return unir(piel(miembro([[0, 0, 0.1, r], [0, 0, -TRAMO / 2, (r + s) / 2], [0, 0, -TRAMO, s]], 10), cuero(c)), pua(r + 0.05, -TRAMO * 0.45, 0.75 - i * 0.07),
    ...(i === TRAMOS - 1 ? [piel(en(new THREE.ConeGeometry(0.24, 0.62, 4), [0, 0, -TRAMO - 0.24], [1, 1, 0.28], [-Math.PI / 2, 0, 0]), CUERNO)] : []));
};

interface Ala { lado: 1 | -1; hombro: THREE.Group; codo: THREE.Group }
/** El cuerpo entero, con cuello, alas, patas y cola que se mueven por separado. */
export class FiguraDragon {
  readonly objeto = new THREE.Group();
  private readonly todo = new THREE.Group();
  private readonly cuello = new THREE.Group();
  private readonly cabeza = new THREE.Group();
  private readonly quijada: THREE.Mesh;
  private readonly alas: Ala[] = [];
  private readonly cola: THREE.Group[] = [];
  private readonly patas: { q: THREE.Group; atras: boolean }[] = [];
  private readonly mat = materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.8);
  private readonly ojos = new THREE.MeshBasicMaterial({ color: '#ffd24a' });
  private readonly brasa = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false });
  private readonly fuego: THREE.Mesh;
  private readonly parpados: THREE.Mesh[] = [];
  private seg = Math.random() * 10;
  private golpeado = 0;
  /** De 0 (en el aire, alas abiertas) a 1 (apoyado, plegadas), y cuánto está dormido y caído. */
  private plegado = 1;
  private sueno = 1;
  private caido = 0;
  /** Sólo la lleva uno propio, cuando ya se lo puede montar. */
  private silla: THREE.Mesh | null = null;
  private anda = 0;

  constructor(c: Piel = SALVAJE, silla = false) {
    this.objeto.name = silla ? 'dragon:mio' : 'dragon';
    const malla = (g: THREE.BufferGeometry) => new THREE.Mesh(g, this.mat);
    this.cuello.position.set(0, 0.42, 1.35);
    this.cabeza.position.set(0, 0.95, 1.3);
    this.quijada = malla(quijada(c));
    this.quijada.position.set(0, -0.12, 0.05);
    this.fuego = new THREE.Mesh(esfera(0.2, 10), this.brasa);
    this.fuego.position.set(0, -0.04, 0.72);
    for (const k of [-1, 1]) { const o = new THREE.Mesh(esfera(0.055, 9), this.ojos); o.position.set(k * 0.215, 0.17, 0.24); this.parpados.push(o); }
    this.cabeza.add(malla(craneo(c)), this.quijada, this.fuego, ...this.parpados);
    this.cuello.add(malla(cuello(c)), this.cabeza);
    const b = brazo(c), m = mano(c), bi = espejo(b), mi = espejo(m);
    for (const lado of [1, -1] as const) {
      const hombro = new THREE.Group(), codo = new THREE.Group();
      hombro.position.set(lado * 0.42, 0.55, 0.75);
      codo.position.set(lado * BRAZO, 0, 0);
      codo.add(malla(lado > 0 ? m : mi));
      hombro.add(malla(lado > 0 ? b : bi), codo);
      this.alas.push({ lado, hombro, codo });
      this.todo.add(hombro);
    }
    for (const atras of [true, false]) { const g = pata(c, atras), e = espejo(g); for (const k of [1, -1]) { const q = new THREE.Group(); q.position.set(k * (atras ? 0.45 : 0.5), 0, atras ? -0.85 : 0.85); q.add(malla(k > 0 ? g : e)); this.patas.push({ q, atras }); this.todo.add(q); } }
    let de: THREE.Group = this.todo;
    for (let i = 0; i < TRAMOS; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 0.02, i ? -TRAMO : -1.6); g.add(malla(tramo(c, i))); de.add(g); this.cola.push(g); de = g; }
    this.todo.add(malla(cuerpo(c, silla)), this.cuello);
    if (silla) this.todo.add((this.silla = malla(montura())));
    this.objeto.add(this.todo);
  }
  sacudir(): void { this.golpeado = 0.22; }
  actualizar(d: Pose, dt: number): void {
    const { modo } = d, ir = (de: number, a: number, k: number) => de + (a - de) * (1 - Math.exp(-dt * k));
    this.seg += dt; this.golpeado -= dt;
    this.plegado = ir(this.plegado, d.enPiso ? 1 : 0, 5);
    this.sueno = ir(this.sueno, modo === 'duerme' ? 1 : 0, 4);
    this.caido = ir(this.caido, modo === 'muere' ? 1 : 0, 2);
    this.anda = ir(this.anda, Math.hypot(d.vel[0], d.vel[2]) > 0.4 ? 1 : 0, 8);
    const { seg, plegado: p, sueno: s, caido: c } = this, quieto = 1 - s;
    this.objeto.position.set(...d.pos);
    this.objeto.rotation.y = d.gira;
    this.objeto.scale.setScalar(d.tam ?? 1);
    if (this.silla) this.silla.visible = !!d.grande;
    const cabecea = p > 0.5 ? 0 : -Math.atan2(d.vel[1], Math.max(5, Math.hypot(d.vel[0], d.vel[2]))) * 0.6;
    this.todo.rotation.set(cabecea, 0, d.inclina * (1 - p) + c * 1.15);
    this.todo.position.set(this.golpeado > 0 ? Math.sin(this.golpeado * 70) * 0.09 : 0, -0.62 * s - 0.5 * c + Math.sin(seg * 1.3) * 0.03 * p, 0);

    // En picada pega las alas al cuerpo; dando vueltas aletea y planea de a ratos.
    const picada = modo === 'embiste', apuro = modo === 'avisa' || modo === 'baja' ? 7.5 : 4.4, planea = modo === 'ronda' ? 0.45 + 0.55 * Math.max(0, Math.sin(seg * 0.8)) : 1;
    const bate = picada ? 0.5 : Math.sin(seg * apuro) * 0.62 * planea + 0.12, dobla = picada ? -0.5 : Math.sin(seg * apuro - 1) * 0.5 * planea - 0.1, barre = picada ? 0.85 : 0.08;
    const mezcla = (vuela: number, posado: number) => vuela + (posado - vuela) * p;
    for (const { lado, hombro, codo } of this.alas) {
      hombro.rotation.set(0, lado * mezcla(barre, 0.85), lado * (mezcla(bate, 0.95 - 0.45 * s + Math.sin(seg * 1.3) * 0.03) - c * 0.5));
      codo.rotation.set(0, lado * mezcla(barre * 0.4, 0.55), lado * mezcla(dobla, -1.55 + 0.35 * s));
    }
    // Dormido se echa sobre las patas, estiradas hacia adelante.
    for (const { q, atras } of this.patas) { q.rotation.x = mezcla(atras ? 1.05 : 0.8, 0) - s * 1.5 + Math.sin((d.paso ?? 0) + (atras === q.position.x > 0 ? 0 : Math.PI)) * 0.45 * this.anda * p; q.position.y = -0.5 * s; }

    // Dormido apoya la cabeza; para morder la levanta, y para soplar la baja.
    const alza = Math.max(0, d.alza), muerde = d.alza < -0.6 ? 1 : 0, sopla = modo === 'sopla' ? 1 : 0;
    this.cuello.rotation.x = ir(this.cuello.rotation.x, 1.2 * s + p * quieto * (0.35 - alza * 0.95 + muerde * 0.45) + sopla * 0.55 + (modo === 'avisa' ? -0.35 : 0) + (picada ? 0.35 : 0) + (d.abordo ? 0.5 : 0) + c * 0.5, 9);
    this.cuello.rotation.y = Math.sin(seg * 0.9) * 0.12 * quieto + 0.35 * s;
    this.cabeza.rotation.x = ir(this.cabeza.rotation.x, -1.05 * s + p * quieto * (0.1 + alza * 0.6) + sopla * 0.35 + (modo === 'avisa' ? 0.3 : 0), 9);
    this.quijada.rotation.x = ir(this.quijada.rotation.x, modo === 'avisa' || sopla ? 0.62 : picada ? 0.4 : alza > 0.1 ? 0.55 : c > 0.3 ? 0.3 : 0.06, 10);
    const arde = modo === 'avisa' && d.ataques % 2 === 0 ? 1 : sopla;
    this.brasa.opacity = ir(this.brasa.opacity, arde * 0.9, 8);
    this.fuego.scale.setScalar(0.7 + Math.sin(seg * 31) * 0.15);
    this.cola.forEach((g, i) => g.rotation.set((0.06 - 0.1 * s) * p * quieto, Math.sin(seg * 1.6 - i * 0.7) * 0.13 * quieto + 0.34 * s, 0));
    for (const o of this.parpados) o.scale.y = Math.max(0.08, 1 - s - c);
    this.ojos.color.set(d.furioso ? '#ff5a2a' : '#ffd24a');
    this.mat.emissive.setRGB(this.golpeado > 0 ? 0.35 : 0, this.golpeado > 0 ? 0.12 : 0, this.golpeado > 0 ? 0.08 : 0);
  }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); this.mat.dispose(); this.ojos.dispose(); this.brasa.dispose(); }
}
/** Para el cuaderno: parado, con las alas a medio abrir. */
export function retrato(): THREE.Group {
  const f = new FiguraDragon(), d = new Dragon([0, 0, 0], () => 0);
  d.modo = 'cansado';
  for (let i = 0; i < 40; i++) f.actualizar(d, 0.05);
  f.objeto.position.set(0, 0, 0);
  return f.objeto;
}
