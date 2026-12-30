import * as THREE from 'three';
import type { Color, Reaccion } from '../../motor/tipos';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, torso, type Corte } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { materialModelo, materialPersona } from '../../render/materiales';
import { como, completar, igualQue, materiaDe, otroComo, type Materia } from '../../render/materias';
import { lamina, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { canoso, esPelo, melena, rizos, rodete } from './cabellera';
import { acomodar, CABEZA, esculpir, senas } from './cara';
import { type Mano, type Rumbo } from './gestos';
import { MOVIMIENTOS, porteDe, type IdPorte, type Porte } from './portes';
import type { Personaje } from './personajes';
import { deTexto, rasgosDe } from './rasgos';
import { Semblante, type Expresion } from './semblante';
import { vestirVecino } from './vestuario';
import { ANTEBRAZO, CODO, mangas, mano, Molde, partir, queAbre, talleDe } from './talle';

type G = THREE.BufferGeometry;

export { CABEZA };
/** Dónde está la piel de la cara a esa altura y ese costado. */
export const cara = (x: number, y: number) => { const [, z, an, fo] = corteEn(CABEZA, y); return z + fo * Math.sqrt(Math.max(0, 1 - (x / an) ** 2)); };

/** Pelo que nace en la coronilla y baja hasta `borde(ángulo)`, con 0 adelante y π en la nuca. */
export const pelo = (borde: (a: number) => number, grueso: number, mechas = 17) => paño(16, 64, (u, v) => {
  const a = (v - 0.5) * Math.PI * 2, baja = 0.252 - (0.252 - borde(Math.abs(a))) * u ** 1.7, [, z, an, fo] = corteEn(CABEZA, Math.max(0.09, baja));
  // Las orejas quedan debajo.
  const cae = Math.max(0, 0.09 - baja), oreja = 0.007 * Math.exp(-(((Math.abs(a) - 1.68) / 0.3) ** 2) - ((baja - 0.108) / 0.035) ** 2), g = oreja + (grueso + cae * 0.12) * (1 + 0.2 * Math.sin(a * mechas) * u + 0.12 * Math.sin(a * 41 + 1) * u) * Math.min(1, u * 4);
  return u ? [Math.sin(a) * (an + g), baja + grueso * Math.max(0, Math.min(1, (baja - 0.13) / 0.1)), z + Math.cos(a) * (fo + g)] : [0, baja + grueso, z];
});
export const frente = (alto: number, sien: number, nuca: number) => (a: number) => {
  const t = Math.min(1, a / 1.15), s = Math.min(1, Math.max(0, (a - 1.15) / 0.75));
  return alto + (sien - alto) * t ** 3 + (nuca - sien) * s * s * (3 - 2 * s);
};

const marcas = (p: Personaje): G[] => senas(p, cara).map(({ g, tono }) => piel(g, tono, 0));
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

/** Los retoques hechos antes de dibujarla no cuentan: `Lejos` toma por cambiante a lo que tiene otra versión y no lo une. */
function estrenar(g: G): G { for (const a of Object.values(g.attributes)) (a as THREE.BufferAttribute).version = 0; return g; }

/** Dónde va un brazo: hombro (adelante y atrás, hacia afuera) y codo (lo mismo). */
export type Pose = readonly [hombroX: number, hombroZ: number, codoX: number, codoZ: number];
const POSES = {
  suelta: [0.03, 0.07, -0.2, 0], cadera: [0.2, 0.72, -0.1, -1.5], atras: [0.5, 0.12, -0.12, -0.85], cinto: [-0.05, 0.24, -1.1, -0.78],
  farol: [0.08, 0.06, -1.5, 0], falda: [-0.28, 0.12, -0.75, -0.15],
} as const satisfies Record<string, Pose>;
/** Cómo se para cada uno: el brazo libre y, si no lleva el farol, también el otro. */
const PARADOS: readonly (readonly [Pose, Pose])[] = [[POSES.suelta, POSES.suelta], [POSES.cadera, POSES.suelta], [POSES.cinto, POSES.cinto], [POSES.atras, POSES.atras], [POSES.suelta, POSES.cadera]];
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Las partes que mueve quien acomoda el cuerpo. `rodilla`: 1 es doblada en ángulo recto. */
export interface Partes { tronco: THREE.Object3D; cabeza: THREE.Object3D; piernas: readonly THREE.Mesh[]; derecho: Brazo; izquierdo: Brazo; cadera: number; rodilla(i: number, k: number): void; subir(y: number): void }
export class Brazo {
  readonly hombro = new THREE.Group();
  readonly codo = new THREE.Group();
  constructor(private lado: 1 | -1) { this.hombro.add(this.codo); this.codo.position.set(CODO[0] * lado, CODO[1], CODO[2]); }
  /** Lo lleva hacia esa pose: con `k` en 1, del todo. */
  a([x, z, cx, cz]: Pose, k = 1): void {
    const h = this.hombro.rotation, c = this.codo.rotation, l = this.lado;
    h.set(mezcla(h.x, x, k), 0, mezcla(h.z, z * l, k)); c.set(mezcla(c.x, cx, k), 0, mezcla(c.z, cz * l, k));
  }
  /** Lleva la mano hasta un punto del tronco, con el codo hacia abajo y afuera. */
  hasta({ en, eje, palma }: Mano, k: number): void {
    const l = this.lado, s = this.hombro.position, va = V1.set(...en).sub(s), largo = Math.max(0.12, Math.min(BRAZO + MANO - 0.004, va.length()));
    va.normalize();
    // El triángulo de hombro, codo y mano.
    const c = Math.max(-1, Math.min(1, (BRAZO * BRAZO + largo * largo - MANO * MANO) / (2 * BRAZO * largo))), polo = V2.set(l * 0.55, -1, -0.45);
    polo.addScaledVector(va, -polo.dot(va)).normalize();
    const codo = V3.copy(va).multiplyScalar(BRAZO * c).addScaledVector(polo, BRAZO * Math.sqrt(1 - c * c)), abajo = V4.copy(va).multiplyScalar(largo).sub(codo).normalize().negate();
    Q1.setFromUnitVectors(V5.copy(this.codo.position).normalize(), codo.normalize());
    // El antebrazo gira para que los dedos rodeen lo que agarran, o para que la palma mire a donde va.
    if (eje) { V6.set(...eje); V6.addScaledVector(abajo, -V6.dot(abajo)); if (V6.lengthSq() < 1e-4) V6.set(0, 1, 0).addScaledVector(abajo, -abajo.y); V6.normalize(); V5.crossVectors(abajo, V6); }
    else { V5.set(...(palma ?? [-l, 0, 0])).multiplyScalar(-l); V5.addScaledVector(abajo, -V5.dot(abajo)); if (V5.lengthSq() < 1e-4) V5.set(l, 0, 0).addScaledVector(abajo, -l * abajo.x); V5.normalize(); V6.crossVectors(V5, abajo); }
    Q2.setFromRotationMatrix(M.makeBasis(V5, abajo, V6)).premultiply(Q3.copy(Q1).invert());
    this.hombro.quaternion.slerp(Q1, k); this.codo.quaternion.slerp(Q2, k);
  }
}
/** Del codo a donde se agarra. */
export const MANO = ANTEBRAZO + 0.052;
const BRAZO = Math.hypot(...CODO);
const [V1, V2, V3, V4, V5, V6] = Array.from({ length: 6 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], M = new THREE.Matrix4(), INVERSA = new THREE.Matrix4();
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();

/** Una persona de pie, de 1,7 m. Mira hacia +z y se apoya en y = 0. */
export class Persona {
  readonly objeto = new THREE.Group();
  private tronco = new THREE.Group();
  private cabeza = new THREE.Group();
  /** El del farol y el otro. */
  private brazo = new Brazo(-1);
  private libre = new Brazo(1);
  private farol = new THREE.Group();
  private parpados: THREE.Mesh;
  /** Sólo quien tiene la cara esculpida: mueve cejas, boca, párpados y mirada. */
  private semblante: Semblante | null = null;
  private fuego: THREE.Mesh;
  private seg = Math.random() * 9;
  private pestaneo = 2;
  private piernas: THREE.Mesh[];
  /** La pollera, o la caída del delantal. */
  private pollera: THREE.Mesh | null = null;
  /** Lleva pollera, que tapa los muslos. */
  private tapada = false;
  private largoPaso = 0.5;
  private paso = 0;
  /** Cuánto se corrió la cadera hacia un costado. */
  private corre = 0;
  private molde: Molde;
  /** Cómo le gusta pararse, y hasta cuándo se queda así. */
  private gustos: readonly [number, number];
  private parado = 0;
  private cambia = 4 + Math.random() * 9;
  private pose: [Pose, Pose];
  /** Lleva algo en la mano libre. */
  private ocupada = false;
  /** Lo que le pasa ahora y lo que le queda, en segundos. */
  private reaccion: Reaccion | null = null;
  private queda = 0;
  /** El gesto de su oficio, con lo que usa para hacerlo. Se queda un momento mientras lo termina. */
  private gesto: { id: IdPorte; de: Porte; util: THREE.Mesh | null; otro: THREE.Mesh | null; suelto: THREE.Mesh | null; piso: THREE.Mesh | null } | null = null;
  /** De 0 a 1: cuánto está haciendo el gesto y cuánto le presta atención. */
  private hace = 0;
  private atento = 1;
  /** Cómo se planta quien importa en la historia. */
  readonly porte: IdPorte | null;

  constructor(p: Omit<Personaje, 'pinta'> & { pinta: Personaje['pinta'] | ((p: Personaje) => Ropa) }) {
    // Un solo material para todo: de qué es cada punto lo dice la forma. Así cada parte del cuerpo se dibuja de una vez.
    const comun = materialPersona(), hecho = (de: Materia, ...g: G[]) => completar(unir(...g), de);
    const poner = (a: THREE.Object3D, m: THREE.Material, ...g: G[]) => { const x = new THREE.Mesh(g.length > 1 ? unir(...g) : estrenar(g[0]!), m); a.add(x); return x; };
    // Los brazos y las piernas que quedan al aire van pintados del mismo color que la cara.
    como('piel', p.piel);
    const { cabeza, cabello, ropa, piernas, manga, puno, corta, brazos, guante, enBrazo, sinCara, tela = 'algodon' } = (typeof p.pinta === 'function' ? p.pinta : PINTAS[p.pinta])(p as Personaje);
    // Nadie anda con pantalones de lana tejida, de terciopelo ni de metal.
    const deAbajo: Materia = tela === 'lana' || tela === 'terciopelo' || tela === 'metal' ? 'algodon' : tela;
    this.porte = p.porte === undefined ? porteDe(p) : p.porte;
    const molde = (this.molde = new Molde(talleDe(p))), t = molde.t, quien = deTexto(`${p.id}${p.nombre}${p.semilla ?? p.pelo}`);
    this.gustos = [quien % PARADOS.length, (quien >>> 5) % PARADOS.length];
    this.pose = [PARADOS[this.gustos[0]]![0], PARADOS[this.gustos[0]]![1]];
    // Lo que cambia de forma va con su propio material: compartirlo obliga a la placa a cambiar de programa a cada rato.
    const viva = materialPersona(), dobla = (x: THREE.Mesh) => { x.userData.dobla = true; x.customDepthMaterial = SOMBRA; return x; };
    // Las dos últimas piezas son las piernas, que giran desde la cadera; el resto es la pollera.
    const falda = piernas.length > 2, sueltas = ropa.map((g) => (g.userData.cuelga ? partir(g) : null)), abajo = sueltas.flatMap((x) => (x ? [x[1]] : []));
    this.tapada = falda;
    if (falda || abajo.length) {
      // Cuanto más larga la pollera, más corto el paso.
      let paso = 0.44;
      const telas = falda ? [queAbre(molde.vestir(unir(...piernas.slice(0, -2))), molde.cadera, true, (largo) => (largo > 0.42 ? 0.3 : 0.44))] : [];
      if (telas[0]) this.largoPaso = paso = telas[0].angulo;
      for (const x of abajo) telas.push(queAbre(molde.vestir(x), molde.cadera, false, () => paso));
      this.pollera = dobla(poner(this.objeto, viva, hecho(tela, ...telas.map((x) => x.g))));
    }
    this.piernas = piernas.slice(-2).map((g, i) => { const lado = Math.sign(centro(g)) || (i ? -1 : 1), x = dobla(poner(this.objeto, viva, completar(molde.pierna(g, lado, this.tapada), deAbajo))); x.userData.rodilla = true; x.position.set(lado * molde.separa(this.tapada), molde.cadera, 0); x.userData.lado = lado; return x; });
    this.objeto.add(this.tronco);
    poner(this.tronco, comun, hecho(tela, ...ropa.map((g, i) => molde.vestir(sueltas[i]?.[0] ?? g))));

    this.cabeza.position.set(...molde.cuello);
    this.cabeza.scale.setScalar(t.cabeza);
    this.tronco.add(this.cabeza);
    const rasgos = p.cara === undefined ? rasgosDe(p) : p.cara, nuevo = rasgos ? esculpir(p as Personaje, rasgos, !!p.cara) : null;
    const puesto = rasgos ? cabeza.map((g) => acomodar(g, rasgos)) : cabeza, telas = puesto.filter((g) => !esPelo(g)), mechas = [...puesto.filter(esPelo), ...(cabello ?? [])];
    poner(this.cabeza, comun, ...(sinCara ? [] : [hecho('piel', nuevo ? unir(nuevo.fija, nuevo.brillos) : rostro(p as Personaje))]), ...(telas.length ? [hecho(tela, ...telas)] : []), ...(mechas.length ? [hecho('pelo', ...mechas)] : []));
    if (nuevo) {
      const [ox, oy, oz] = nuevo.eje, humedo = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.16 }, 0);
      // Sin `unir`: perdería los gestos.
      const cara = new THREE.Mesh(completar(nuevo.cara, 'piel'), materialPersona()), ojos = nuevo.ojos.map((g, i) => { const o = poner(this.cabeza, humedo, g); o.position.set(i ? ox : -ox, oy, oz); return o; });
      cara.userData.gestos = true;
      cara.customDepthMaterial = SOMBRA_DE_CARA;
      this.cabeza.add(cara);
      this.parpados = poner(this.cabeza, comun, completar(nuevo.parpados, 'piel'));
      const bajos = poner(this.cabeza, comun, completar(nuevo.bajos, 'piel'));
      for (const x of [this.parpados, bajos]) x.position.set(0, oy, oz);
      this.semblante = new Semblante(nuevo, cara, ojos, this.parpados, bajos);
    } else this.parpados = poner(this.cabeza, comun, hecho('piel', ...par(piel(en(esfera(0.0148, 12), [0.03, 0.118, cara(0.03, 0.118) - 0.0065], [1.1, 0.8, 1]), p.piel, 0.03))));

    // Cada brazo, en dos partes que se doblan en el codo.
    const [hx, hy, hz] = molde.hombro;
    [this.libre, this.brazo].forEach((b, i) => {
      const lado = i ? -1 : 1, espejo = (g: G) => (i ? par(g)[1]! : g), [sube, baja] = brazos ?? mangas(t, manga, puno, corta);
      b.hombro.position.set(hx * lado, hy, hz);
      const arriba = espejo(sube), abajo = espejo(baja), palma = espejo(mano(guante ?? p.piel, i ? 1 : 0.22, t.manos)).translate(0, -ANTEBRAZO, 0.004);
      poner(b.hombro, comun, hecho(tela, arriba));
      poner(b.codo, comun, hecho(tela, abajo), completar(palma, 'piel'));
      this.tronco.add(b.hombro);
    });
    if (enBrazo) poner(this.brazo.codo, comun, hecho(tela, enBrazo));

    this.farol.position.set(-0.006, -ANTEBRAZO - 0.068 * t.manos, -0.02);
    this.brazo.codo.add(this.farol);
    const metal: Color = '#3b3a3c';
    poner(this.farol, comun, hecho('hierro',
      piel(miembro([[-0.05, -0.115, 0, 0.004], [-0.05, -0.04, 0, 0.004], [0, 0, 0, 0.005], [0.05, -0.04, 0, 0.004], [0.05, -0.115, 0, 0.004]], 6, 16), metal, 0.1),
      pieza(torno([[0, -0.07], [0.018, -0.075], [0.022, -0.095], [0.055, -0.115], [0.058, -0.125], [0, -0.125]], 16), metal, [0, 0, 0]),
      pieza(torno([[0, -0.262], [0.05, -0.262], [0.056, -0.25], [0.05, -0.228], [0, -0.226]], 16), metal, [0, 0, 0]),
      ...vuelta(4, (c, s) => pieza(tubo([[c * 0.047, -0.12, s * 0.047], [c * 0.052, -0.175, s * 0.052], [c * 0.047, -0.232, s * 0.047]], 0.003), metal, [0, 0, 0])),
    ));
    const vidrio = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.1, 14, 1, true), new THREE.MeshBasicMaterial({ color: p.llama, transparent: true, opacity: 0.28, depthWrite: false }));
    vidrio.position.y = -0.176;
    this.fuego = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 8), new THREE.MeshBasicMaterial({ color: p.llama }));
    this.fuego.position.y = -0.185;
    this.farol.add(this.fuego, vidrio);
  }

  private rodilla(i: number, k: number): void { this.piernas[i]!.morphTargetInfluences![0] = k; }
  /** Sube o baja todo el cuerpo, con las piernas. */
  private subir(y: number): void { this.tronco.position.y += y; for (const p of this.piernas) p.position.y += y; if (this.pollera) this.pollera.position.y += y; }
  /** El farol cuelga derecho, esté como esté el brazo. */
  private colgar(): void {
    // El tronco se inclina desde la cadera, no desde los pies.
    const { rotation: r, position: q } = this.tronco, alto = this.molde.cadera;
    q.x = this.corre + alto * Math.sin(r.z); q.z = -alto * Math.sin(r.x);
    GIRO.setFromEuler(this.brazo.hombro.rotation).multiply(OTRO.setFromEuler(this.brazo.codo.rotation)).invert(); this.farol.quaternion.copy(GIRO).multiply(OTRO.setFromEuler(VAIVEN.set(Math.sin(this.seg * 1.6) * 0.05, 0, Math.sin(this.seg * 1.3) * 0.06)));
  }
  /** Mueve piernas y brazos según lo rápido que camina. Con `dt` negativo va hacia atrás, y con `corre` en 1 da zancadas. Va después de `animar`. */
  caminar(dt: number, rapidez: number, corre = 0): void {
    const k = Math.min(1, rapidez / 1.4);
    if (k < 0.01) return;
    const a = this.largoPaso * k * (1 + corre * 0.75), alto = this.molde.cadera;
    // Los pies avanzan lo mismo que el cuerpo: no patinan.
    this.paso += (dt * rapidez * Math.PI) / (2 * alto * Math.sin(a));
    const s = Math.sin(this.paso), c = Math.cos(this.paso);
    this.piernas.forEach((x, i) => {
      const l = i ? -1 : 1;
      // La que viene de atrás se dobla para no arrastrar el pie, y las dos se abren al cambiar.
      x.rotation.x = l * s * a - Math.max(0, -l * c) * (0.32 + corre * 0.3) * k;
      x.rotation.z *= 1 - k;
      this.rodilla(i, mezcla(this.piernas[i]!.morphTargetInfluences![0]!, 0.05 + Math.max(0, -l * c) ** 1.3 * (0.55 + corre * 0.4) + Math.max(0, l * s) * 0.1, k));
    });
    this.subir(-alto * (1 - Math.cos(s * a)) * 0.75);
    if (this.pollera) this.pollera.morphTargetInfluences![0] = k * (0.45 + Math.abs(s) * 0.55);
    this.tronco.rotation.x = (0.045 + corre * 0.13) * k;
    this.tronco.rotation.y = s * 0.09 * k * (this.piernas[0]!.userData.lado as number);
    this.corre *= 1 - k;
    this.tronco.rotation.z = mezcla(this.tronco.rotation.z, c * 0.018, k);
    // Cada brazo va con la pierna del otro lado.
    const de = this.piernas[0]!.userData.lado === 1 ? -s : s, bajo = this.ocupada ? 0 : -0.28 - corre * 1.05, bra = 0.42 + corre * 0.4;
    this.libre.a([de * bra, 0.07, bajo - Math.max(0, -de) * 0.3, 0], k);
    if (!this.farol.visible) this.brazo.a([-de * bra, 0.07, -0.28 - corre * 1.05 - Math.max(0, de) * 0.3, 0], k); else this.brazo.hombro.rotation.x -= de * 0.1 * k;
    this.colgar();
  }
  /** Golpea o amasa con la mano libre. Va después de `animar`. */
  trabajar(): void { const s = Math.sin(this.seg * 5.5); this.libre.a([-0.55 + s * 0.3, 0.1, this.ocupada ? -0.5 + s * 0.3 : -0.85 + s * 0.35, -0.15]); this.cabeza.rotation.x = 0.3; this.tronco.rotation.x = 0.1 + s * 0.02; this.colgar(); }
  /** Se planta a su manera. Va después de `animar`; con `quieto` en falso, porque camina o está en otra cosa, la va dejando. Devuelve si lleva el farol. */
  plantarse(quieto: boolean, dt: number): boolean { const p = quieto && !this.ocupada ? this.porte : null; this.hacer(p, dt); return !p || !!MOVIMIENTOS[p].farol; }
  /** Hace el gesto de su oficio, o lo va dejando con null. `cerca`: hay alguien al lado, y cada tanto lo mira. Va después de `animar` y de `caminar`. */
  hacer(id: IdPorte | null, dt: number, cerca = false): void {
    const quiere = id !== null && (!this.gesto || this.gesto.id === id);
    this.hace = quiere ? Math.min(1, this.hace + dt * 2.2) : Math.max(0, this.hace - dt * 3);
    if (!this.hace) { if (this.gesto) this.guardar(); return; }
    const g = (this.gesto ??= this.preparar(id!)), s = this.seg, q = g.de.cuadro(s), k = this.hace * this.hace * (3 - 2 * this.hace), { tronco, cabeza } = this, seVe = k > 0.3;
    for (const x of [g.util, g.otro, g.suelto, g.piso]) if (x) x.visible = seVe;
    this.atento += ((cerca && Math.sin(s * 0.7) > 0.1 ? 0.15 : 1) - this.atento) * (1 - Math.exp(-dt * 3));
    const [tx, ty, tz] = q.torso ?? [0, 0, 0], r = tronco.rotation, m = k * this.atento;
    r.set(mezcla(r.x, tx, k), mezcla(r.y, ty, k), mezcla(r.z, tz, k));
    if (q.mira) { cabeza.rotation.x = mezcla(cabeza.rotation.x, q.mira[0], m); cabeza.rotation.y = mezcla(cabeza.rotation.y, q.mira[1], m); }
    if (q.salta) this.subir(q.salta * k);
    this.colgar();
    if (g.piso) {
      // Lo que está en el piso no se inclina con el cuerpo: las manos van a donde está de verdad.
      tronco.updateMatrix(); INVERSA.copy(tronco.matrix).invert();
      const punto = (p: Tres): Tres => V1.set(...p).applyMatrix4(INVERSA).toArray() as Tres, rumbo = (p: Tres): Tres => V1.set(...p).transformDirection(INVERSA).toArray() as Tres;
      for (const m of [q.der, q.izq]) { m.en = punto(m.en); if (m.eje) m.eje = rumbo(m.eje); if (m.palma) m.palma = rumbo(m.palma); }
      if (q.util) q.util = { eje: rumbo(q.util.eje), frente: rumbo(q.util.frente) };
    }
    this.brazo.hasta(q.der, k); this.libre.hasta(q.izq, k);
    apuntar(g.util, this.brazo, q.util); apuntar(g.otro, this.libre, q.otro);
    if (g.suelto && q.suelto) g.suelto.position.set(...q.suelto);
    this.colgar();
  }
  private preparar(id: IdPorte): NonNullable<Persona['gesto']> {
    const de = MOVIMIENTOS[id], poner = (a: THREE.Object3D, g?: () => G) => { if (!g) return null; const x = new THREE.Mesh(estrenar(g()), materialPersona()); x.castShadow = this.objeto.children.some((o) => o.castShadow); x.position.set(0, -MANO, 0.004); a.add(x); return x; }, piso = poner(this.objeto, de.piso);
    piso?.position.set(0, 0, 0);
    return { id, de, util: poner(this.brazo.codo, de.util), otro: poner(this.libre.codo, de.otro), suelto: poner(de.piso ? this.objeto : this.tronco, de.suelto), piso };
  }
  private guardar(): void { for (const x of [this.gesto?.util, this.gesto?.otro, this.gesto?.suelto, this.gesto?.piso]) if (x) { x.removeFromParent(); x.geometry.dispose(); (x.material as THREE.Material).dispose(); } this.gesto = null; }
  /** En el piso, con las rodillas levantadas, o en una silla. La pollera, de pie, atravesaría el suelo. Va después de `animar`. */
  sentar(si: boolean, silla = false): void {
    if (this.pollera) this.pollera.visible = !si;
    if (!si) return;
    this.corre = 0; this.tronco.rotation.z = 0;
    this.piernas.forEach((p, i) => { p.rotation.set(silla ? -1.52 : -2.02 + i * 0.12, 0, 0); p.position.x = (p.userData.lado as number) * this.molde.separa(this.tapada); this.rodilla(i, silla ? 1 : 0.92 - i * 0.05); });
    if (!this.ocupada) this.libre.a(POSES.falda);
    if (!this.farol.visible) this.brazo.a(POSES.falda);
    this.colgar();
  }
  /** Levanta los brazos y salta en el lugar. Va después de `animar`. */
  bailar(): void {
    const s = this.seg * 6, m = Math.sin(s / 2);
    this.libre.a([-2.35 + Math.sin(s) * 0.3, 0.25, -0.5 + Math.sin(s + 1) * 0.35, 0]);
    if (!this.farol.visible) this.brazo.a([-2.35 - Math.sin(s) * 0.3, 0.25, -0.5 - Math.sin(s + 1) * 0.35, 0]);
    this.tronco.rotation.z = m * 0.09;
    this.tronco.rotation.y = m * 0.15;
    this.piernas.forEach((x, i) => { const k = Math.max(0, i ? m : -m); x.rotation.set(k * -0.5, 0, 0); this.rodilla(i, k * 0.6); });
    this.subir(Math.abs(m) * 0.05);
    this.colgar();
  }
  /** Se queda en esa postura, como en un retrato. Va después de `animar`. */
  posar({ libre, otro, abre, gira = 0, inclina = 0, cabeza = [0, 0], adelanta = 0 }: Postura): void {
    this.pararse(0);
    this.piernas.forEach((x) => { const l = x.userData.lado as number; x.rotation.set(-l * adelanta, l * 0.2, l * abre); this.rodilla(x === this.piernas[0] ? 0 : 1, adelanta && l > 0 ? adelanta * 0.7 : 0); });
    this.subir(-this.molde.cadera * (1 - Math.cos(Math.max(abre, adelanta))) * 0.9);
    this.tronco.rotation.set(inclina, gira, 0);
    this.cabeza.rotation.set(cabeza[0], cabeza[1], 0);
    this.libre.a(libre); this.brazo.a(otro);
    this.colgar();
  }
  /** Muestra con el cuerpo lo que le pareció algo. */
  reaccionar(r: Reaccion): void { this.reaccion = r; this.queda = DURA[r]; this.semblante?.poner(r, DURA[r]); }
  /** Sólo con la cara, sin mover el cuerpo. Las caras de siempre no cambian. */
  poner(e: Expresion | null, segundos?: number): void { this.semblante?.poner(e, segundos); }
  /** Mueve la boca con lo que dice, hasta terminar o hasta `callar`. */
  decir(texto: string): void { this.semblante?.decir(texto); }
  callar(): void { this.semblante?.callar(); }
  /** Va al final, después de `animar` y de lo que esté haciendo. */
  sentir(dt: number): void {
    const r = this.reaccion;
    if (!r) return;
    if ((this.queda -= dt) <= 0) { this.reaccion = null; this.cabeza.rotation.z = 0; return; }
    // Entra y sale de a poco.
    const s = this.seg, k = Math.min(1, (DURA[r] - this.queda) * 4, this.queda * 4), { brazo, libre, cabeza, tronco } = this, solo = !this.farol.visible, codo = this.ocupada ? 0.3 : 1;
    if (r === 'rie') { cabeza.rotation.x = -0.28 * k; tronco.rotation.x = (-0.05 + Math.sin(s * 17) * 0.035) * k; tronco.position.y += Math.abs(Math.sin(s * 17)) * 0.012 * k; libre.a([-0.1, 0.3, -1.25 * codo, -0.75 * codo], k); if (solo) brazo.a([-0.1, 0.3, -1.25, -0.75], k); }
    else if (r === 'abraza') { libre.a([-1.2, 0.18, -0.45 * codo, -0.75 * codo], k); if (solo) brazo.a([-1.2, 0.18, -0.45, -0.75], k); else brazo.hombro.rotation.x = mezcla(brazo.hombro.rotation.x, -0.4, k); tronco.rotation.x = 0.14 * k; }
    else if (r === 'asiente') { cabeza.rotation.x = Math.sin(s * 9) * 0.16 * k; libre.a([-0.3, 0.2, -1.1 * codo, 0.15], k); }
    else if (r === 'niega') { cabeza.rotation.y += Math.sin(s * 11) * 0.12 * k; tronco.rotation.x = -0.05 * k; libre.a([-0.45, 0.25, -1.5 * codo, Math.sin(s * 11) * 0.35 * codo], k); }
    else if (r === 'enoja') { cabeza.rotation.x = 0.16 * k; cabeza.rotation.z = Math.sin(s * 14) * 0.05 * k; libre.a([-0.85 + Math.sin(s * 15) * 0.25, 0.15, (-1.2 + Math.sin(s * 15) * 0.25) * codo, 0], k); if (solo) brazo.a(POSES.cadera, k); tronco.rotation.x = 0.07 * k; }
    else this.bailar();
    this.colgar();
  }
  /** Le da el cuerpo a otro para que lo acomode, por ejemplo a quien juega. Va después de `animar` y de `caminar`. */
  mover(f: (p: Partes) => void): void { const { tronco, cabeza, piernas } = this; f({ tronco, cabeza, piernas, derecho: this.brazo, izquierdo: this.libre, cadera: this.molde.cadera, rodilla: (i, k) => this.rodilla(i, k), subir: (y) => this.subir(y) }); this.colgar(); }
  /** De 0 a 1. Cuanto más chico, más grande es la cabeza respecto del cuerpo. `ancho`: lo rellenito, para los bebés. */
  crecer(k: number, ancho = 1): void { this.objeto.scale.set(k * ancho, k, k * ancho); const c = (1 + (1 - k) * 0.7) * this.molde.t.cabeza; this.cabeza.scale.set(c / Math.sqrt(ancho), c, c / Math.sqrt(ancho)); }
  /** Tiene algo en la mano libre, que un porte le sacaría de lugar. */
  get llena(): boolean { return this.ocupada; }
  /** Pone algo en la mano libre: se mueve con el brazo. */
  empunar(o: THREE.Object3D): void { this.ocupada = true; o.position.set(0.01, -ANTEBRAZO - 0.03, 0.025); o.rotation.set(1.25, 0, 0); this.libre.codo.add(o); }
  /** Los chicos andan con las manos libres. */
  private conFarol = true;
  llevarFarol(si: boolean): void { if (si !== this.conFarol) { this.conFarol = si; this.farol.visible = si; } }
  /** Más fina o más ancha, con la cabeza del mismo tamaño. */
  ensanchar(k: number): void { const c = this.molde.t.cabeza; this.objeto.scale.set(k, 1, k); this.cabeza.scale.set(c / k, c, c / k); }
  /** Para dormir se deja la lámpara, se estiran brazos y piernas y se cierran los ojos. */
  dormir(si: boolean): void {
    this.farol.visible = !si && this.conFarol;
    // Queda debajo de la frazada, y la atravesaría.
    if (this.pollera) this.pollera.visible = !si;
    if (!si) return;
    if (this.semblante) this.semblante.dormir(); else this.parpados.visible = true;
    this.brazo.a([0, 0.05, 0, 0]);
    this.libre.a([0, 0.05, 0, 0]);
    this.tronco.rotation.set(0, 0, 0);
    this.cabeza.rotation.set(0, 0, 0);
    this.pararse(0);
    for (const p of this.piernas) p.rotation.set(0, 0, 0);
  }

  /** Las piernas de quien está quieto, con el peso cargado hacia un lado: `peso` va de -1 a 1. */
  private pararse(peso: number): void {
    const corre = (this.corre = peso * 0.02), { cadera } = this.molde, eje = this.molde.separa(this.tapada);
    this.tronco.position.set(corre, 0, 0);
    if (this.pollera) { this.pollera.position.set(corre * 0.6, 0, 0); this.pollera.morphTargetInfluences![0] = 0; }
    this.piernas.forEach((p, i) => {
      const lado = p.userData.lado as number, flojo = Math.max(0, -peso * lado);
      p.position.set(lado * eje + corre, cadera, 0);
      // El pie se queda donde está; la rodilla sin peso se afloja.
      p.rotation.set(-flojo * 0.13, lado * (0.13 + flojo * 0.1), -corre / cadera + lado * 0.012);
      this.rodilla(i, flojo * 0.16);
    });
  }
  /** `giro` e `inclina`: hacia dónde mira la cabeza respecto del cuerpo. */
  animar(dt: number, giro: number, inclina: number, llama: boolean): void {
    this.seg += dt;
    const s = this.seg, r = this.cabeza.rotation, cara = this.semblante;
    // Con cara esculpida, primero van los ojos y la cabeza los sigue más despacio.
    const k = 1 - Math.exp(-dt * (cara ? 3.6 : 6));
    r.y += (Math.max(-0.9, Math.min(0.9, giro)) - r.y) * k;
    r.x += (Math.max(-0.4, Math.min(0.4, inclina)) + Math.sin(s * 0.7) * 0.03 - r.x) * k;
    // Cambia el peso de una pierna a la otra, y se queda un rato en cada una.
    const peso = Math.tanh(Math.sin(s * 0.33) * 2.6);
    this.pararse(peso);
    // Respira: suben el pecho y los hombros.
    const aire = Math.sin(s * 1.7);
    this.tronco.position.y = aire * 0.004;
    this.tronco.rotation.set(-aire * 0.006, 0, peso * 0.028);
    if ((this.cambia -= dt) < 0) { this.cambia = 8 + Math.random() * 10; this.parado = 1 - this.parado; }
    const quiere = PARADOS[this.gustos[this.parado as 0 | 1]]!, va = 1 - Math.exp(-dt * 2.6), solo = !this.farol.visible;
    this.pose = this.pose.map((p, i) => { const q: Pose = i ? (solo ? quiere[1] : POSES.farol) : this.ocupada ? OCUPADA : quiere[0]; return p.map((n, e) => n + (q[e]! - n) * va) as unknown as Pose; }) as [Pose, Pose];
    this.libre.a(this.pose[0]);
    this.brazo.a(this.pose[1]);
    this.libre.hombro.rotation.x += Math.sin(s * 0.9) * 0.03;
    this.libre.hombro.rotation.z += aire * 0.008;
    this.brazo.hombro.rotation.x += Math.sin(s * 1.1) * 0.03;
    this.colgar();
    if ((this.pestaneo -= dt) < -0.13) this.pestaneo = 1.5 + Math.random() * 4;
    if (cara) cara.actualizar(dt, giro - r.y, inclina - r.x, this.pestaneo < 0 ? Math.sin(Math.PI * Math.min(1, -this.pestaneo / 0.13)) : 0);
    else this.parpados.visible = this.pestaneo < 0;
    const t = (llama ? 1.35 : 0.85) + Math.sin(s * 11) * 0.06;
    this.fuego.scale.set(0.014 * t, 0.034 * t, 0.014 * t);
  }
}

/** Para la herramienta como dice el gesto, esté como esté el antebrazo. */
export function apuntar(x: THREE.Object3D | null, b: Brazo, r: Rumbo | undefined): void {
  if (!x || !r) return;
  V1.set(...r.eje).normalize(); V2.set(...r.frente); V2.addScaledVector(V1, -V2.dot(V1)).normalize(); V3.crossVectors(V1, V2);
  x.quaternion.setFromRotationMatrix(M.makeBasis(V3, V1, V2)).premultiply(Q1.copy(b.hombro.quaternion).multiply(b.codo.quaternion).invert());
}
const OCUPADA: Pose = [0, 0.05, 0, 0];
const GIRO = new THREE.Quaternion(), OTRO = new THREE.Quaternion(), VAIVEN = new THREE.Euler();
/** Las sombras de lo que cambia de forma. Uno para cada clase, por lo mismo que `viva`. */
const SOMBRA = new THREE.MeshDepthMaterial(), SOMBRA_DE_CARA = SOMBRA.clone();
/** De qué lado está una pieza. */
const centro = (g: G): number => { const p = g.getAttribute('position'); let x = 0; for (let i = 0; i < p.count; i += 7) x += p.getX(i); return x; };

/** Segundos que dura cada gesto. */
const DURA: Record<Reaccion, number> = { rie: 2.2, abraza: 2, asiente: 1.6, niega: 1.6, enoja: 2, baila: 4 };
export interface Ropa { /** De qué es lo que no dice otra cosa; si falta, algodón. */ tela?: Materia; cabeza: G[]; /** Pelo por mechones: brilla más que la tela. */ cabello?: G[]; ropa: G[]; piernas: G[]; manga: string; puno: string; /** Manga corta: el color de la piel del brazo. */ corta?: Color; /** En vez de las mangas: del hombro al codo y del codo a la muñeca, del lado de +x. */ brazos?: readonly [G, G]; /** El color de los guantes. */ guante?: Color; /** Algo que va sólo en el antebrazo del farol, el de −x. */ enBrazo?: G; /** La máscara tapa todo: abajo no va ninguna cara. */ sinCara?: true }
/** Cómo se planta para que lo miren: el brazo libre, el otro, cuánto abre las piernas y hacia dónde van el cuerpo y la cabeza. */
export interface Postura { libre: Pose; otro: Pose; abre: number; gira?: number; inclina?: number; cabeza?: readonly [number, number]; adelanta?: number }
/** Se piden una y otra vez al pintar cada punto. */
const oscuros = new Map<number, Map<string, Color>>();
export const oscurecer = (c: string, k: number): Color => { let l = oscuros.get(k); if (!l) oscuros.set(k, (l = new Map())); let x = l.get(c); if (!x) l.set(c, (x = igualQue(c, `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`))); return x; };
export const TRONCO: Corte[] = [[0.82, 0, 0.13, 0.1], [0.88, 0, 0.158, 0.115], [0.98, 0, 0.145, 0.105], [1.1, 0.004, 0.146, 0.108], [1.22, 0.008, 0.158, 0.114], [1.31, 0, 0.16, 0.1], [1.365, -0.006, 0.125, 0.08], [1.4, -0.006, 0.066, 0.064]];
export const pecho = (x: number, y: number, afuera: number) => { const [, z, an, fo] = corteEn(TRONCO, y); return z + (fo + afuera) * Math.sqrt(Math.max(0, 1 - (x / (an + afuera)) ** 2)); };
/** Prenda que sigue el tronco, un poco más afuera. `clave`: el nombre de su dibujo, para cortarlo una sola vez. */
export const prenda = (color: Parameters<typeof piel>[1], afuera = 0, abajo = 0, clave?: string) => estampa(torso(TRONCO.slice(abajo).map(([y, z, a, f]) => [y, z, a + afuera, f + afuera]), 40, 22), color, 0.07, clave && `${clave}:${afuera}:${abajo}`);
/** La bota es de cuero, salvo que ya venga dicho de qué es. */
export const pantalon = (color: string | ((alto: number) => string), calzado: string, alta = 0.12, bota = materiaDe(calzado) ? calzado : otroComo('cuero', calzado)) => par(unir(
  estampa(miembro([[0.07, 0.93, 0, 0.08], [0.082, 0.84, 0, 0.088], [0.09, 0.5, 0.008, 0.06], [0.092, 0.3, -0.004, 0.056], [0.094, 0.08, -0.01, 0.052]], 14, 18), (_x, y) => (y < alta ? bota : typeof color === 'string' ? color : color(y)), 0.08),
  estampa(en(lomo([[-0.075, 0.045, 0.03, 0.035], [-0.05, 0.05, 0.043, 0.05], [0.03, 0.043, 0.045, 0.043], [0.1, 0.032, 0.05, 0.032], [0.155, 0.028, 0.03, 0.022]], 14, 18), [0.094, 0, 0]), (_x, y) => (y < 0.014 ? '#1b1614' : bota), 0.08),
));
/** Las rodilleras van unidas a su pierna: lo que quede suelto se toma por pollera. */
export const conRodilleras = (piernas: G[], par: G[]): G[] => piernas.map((g, i) => unir(g, par[i]!));
/** Tela que cae en pliegues: angosta arriba, ancha y despareja abajo. */
export const falda = (arriba: number, abajo: number, alto: number, pliegues: number) => paño(10, pliegues * 6, (u, v) => {
  const a = v * Math.PI * 2, onda = Math.cos(a * pliegues + Math.sin(a * 2) * 0.8), r = (arriba + (abajo - arriba) * u ** 0.8) * (1 + onda * 0.07 * u);
  return [Math.cos(a) * r, -u * alto, Math.sin(a) * r * 0.8];
});
export const bufanda = (color: Color): G[] => [
  pieza(new THREE.TorusGeometry(0.072, 0.03, 8, 22), color, [0, 1.405, 0.004], [1.1, 1, 0.9], [Math.PI / 2 + 0.12, 0, 0]),
  pieza(new THREE.TorusGeometry(0.068, 0.026, 8, 22), color, [0.004, 1.44, 0.002], [1.05, 1, 0.8], [Math.PI / 2 - 0.05, 0.08, 0]),
  estampa(en(paño(12, 6, (u, v) => [(v - 0.5) * 0.085, -u * 0.3, Math.sin(v * 9 + u * 3) * 0.005 + Math.sin(u * 2.6) * 0.045]), [0.05, 1.4, 0.106]), (_x, y) => (Math.sin(y * 130) > 0.75 ? oscurecer(color, 0.6) : color), 0.08),
].map((g) => completar(g, 'lana'));
export const boton = (y: number, z: number, x = 0) => piel(en(esfera(0.009, 8), [x, y, z], [1, 1, 0.4]), '#e9dcc0', 0);

export const PINTAS: Record<Personaje['pinta'], (p: Personaje) => Ropa> = {
  /** Lo que le tocó del ropero, según su semilla. */
  vecindad: (p) => vestirVecino(p),
  /** Saco de lana abierto sobre camisa clara, pollera larga y rodete. */
  pollera: (p) => ({
    tela: 'lana',
    ...(p.mechones ? { cabello: rodete(p.pelo) } : {}),
    manga: p.ropa, puno: oscurecer(p.ropa, 0.75),
    cabeza: [
      ...(p.mechones ? [] : rodete(p.pelo, false)),
      ...[0, 1, 2].map((i) => pieza(lamina(0.05, 0.022, 0.006), '#5f8f3f', [0.079, 0.186, -0.054], [1, 1, 1], [0.4, 1.6 + i * 0.7, 1.1])),
    ],
    ropa: [
      prenda((x, y, z) => (Math.abs(Math.atan2(x, z)) < 0.3 ? '#efe6d4' : y < 0.9 ? oscurecer(p.ropa, 0.75) : p.ropa), 0.006),
      ...[1.0, 1.08, 1.16, 1.24].map((y) => boton(y, 0.121 + (y > 1.1 ? 0.008 : 0))),
    ],
    piernas: [
      estampa(en(falda(0.15, 0.25, 0.66, 13), [0, 0.93, 0]), (_x, y) => (y < 0.31 ? '#4a3226' : '#6d4a38'), 0.07),
      ...pantalon('#3a3230', '#4b3226', 0.3),
    ],
  }),
  /** Buzo de lana gruesa, gorro tejido, bufanda y barba blanca. */
  farero: (p) => ({
    tela: 'lana',
    ...(p.mechones ? { cabello: canoso(p.pelo) } : {}),
    manga: p.ropa, puno: oscurecer(p.ropa, 0.7),
    cabeza: [
      ...(p.mechones ? [] : canoso(p.pelo, false)),
      // Gorro, con el borde doblado.
      piel(pelo(() => 0.168, 0.02, 30), '#8c3029', 0.1),
      piel(paño(5, 48, (u, v) => { const a = v * Math.PI * 2, y = 0.158 + u * 0.045, [, z, an, fo] = corteEn(CABEZA, y), g = 0.02 + Math.sin(u * Math.PI) * 0.012 + Math.sin(a * 30) * 0.0018; return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)]; }), '#a23b32', 0.08),
    ],
    ropa: [
      prenda((_x, y) => (y < 0.9 ? oscurecer(p.ropa, 0.7) : p.ropa), 0.017),
      ...bufanda('#b5493b'),
    ],
    piernas: pantalon('#4b4a48', '#2a2422', 0.27),
  }),
  /** Mameluco de jean sobre remera, rulos y anteojos. */
  mameluco: (p) => ({
    manga: '#e2b13c', puno: '#c99a2e',
    cabeza: [
      ...rizos(p.pelo, frente(0.19, 0.13, 0.05), 0.012, { fino: !!p.mechones }),
      ...par(unir(
        piel(en(new THREE.TorusGeometry(0.0215, 0.0022, 6, 22), [0.031, 0.117, 0.107], [1.05, 0.95, 1], [0, 0.18, 0]), '#8c2f2a', 0),
        piel(miembro([[0.053, 0.121, 0.102, 0.002], [0.074, 0.12, 0.05, 0.002], [0.08, 0.116, -0.004, 0.002]], 5), '#8c2f2a', 0),
      )),
      piel(miembro([[-0.009, 0.12, 0.11, 0.0018], [0, 0.123, 0.113, 0.0018], [0.009, 0.12, 0.11, 0.0018]], 5), '#8c2f2a', 0),
    ],
    ropa: [
      prenda((_x, y) => (y < 1.02 ? '#43608a' : '#e2b13c'), 0.004),
      // Pechera con bolsillo, tiradores y hebillas.
      estampa(paño(8, 10, (u, v) => { const x = (v - 0.5) * 0.2; return [x, 1.0 + u * 0.24, 0.134 - x * x * 1.6]; }), (x, y) => (Math.abs(x) > 0.093 || y > 1.23 ? '#6f8cb5' : '#43608a'), 0.08),
      estampa(paño(4, 6, (u, v) => { const x = (v - 0.5) * 0.095; return [x, 1.1 + u * 0.08, 0.138 - x * x * 1.6]; }), (_x, y) => (y > 1.165 ? '#6f8cb5' : '#4d6d9b'), 0.08),
      ...par(unir(
        piel(paño(16, 2, (u, v) => { const a = u * Math.PI; return [0.082 + (v - 0.5) * 0.034 - Math.sin(a) * 0.004, 1.225 + Math.sin(a) * 0.166, Math.cos(a) * 0.122 + 0.003]; }), '#3b567d', 0.08),
        boton(1.215, 0.129, 0.082),
      )),
    ],
    piernas: pantalon('#43608a', '#7a4a2a', 0.16),
  }),
  /** Tapado largo, pelo suelto y sombrero de fieltro con una pluma. */
  tapado: (p) => ({
    tela: 'lana',
    manga: p.ropa, puno: oscurecer(p.ropa, 0.7),
    cabeza: [
      melena(p.pelo, (a) => (a < 0.75 ? 0.18 : a < 1.3 ? 0.18 - ((a - 0.75) / 0.55) * 0.31 : -0.13 - (a - 1.3) * 0.045), 0.013, !!p.mechones),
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
    piernas: [estampa(en(falda(0.162, 0.215, 0.5, 9), [0, 0.99, 0]), p.ropa, 0.07), ...pantalon('#33303a', '#3a2723', 0.36)],
  }),
};
