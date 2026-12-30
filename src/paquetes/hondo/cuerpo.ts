import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, forma, Manto, ojazo, parpado, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { completar } from '../../render/materias';
import { unir, vuelta } from '../../render/piezas';
import { NUDOS } from './combate';

const ANCHO = 7, LARGO = 6, COLA = -14.5, LADOS = 96;
const LOMO = '#26394b', COSTADO = '#4a6275', PANZA = '#dcd8cb', SOGA = '#c9a76c', RED = '#6d9072', PERCEBE = '#dcd5c2';
type G = THREE.BufferGeometry;
const cuero = (g: G) => completar(g, 'cuero'), soga = (g: G) => completar(g, 'lino');
/** Manchas grandes y suaves, entre −1 y 1. */
const nube = (x: number, y: number, z: number) => (Math.sin(x * 1.3 + z * 0.7) + Math.sin(z * 1.9 - y * 1.1 + 2) + Math.sin(x * 2.3 - z * 1.2 + y * 2.1)) / 3;
/** Azul noche en el lomo, más claro en los costados, y panza crema con el borde irregular. `alto` va de −1 a 1. */
const tonoDe = (alto: number, x: number, y: number, z: number) => {
  const n = nube(x, y, z), k = alto + n * 0.13;
  return k > -0.24 ? entreTonos(entreTonos(COSTADO, LOMO, (k + 0.24) * 1.25), '#6f8797', Math.max(0, n - 0.55) * 0.7) : entreTonos(COSTADO, PANZA, (-0.24 - k) * 7);
};
/** Los nudos van repartidos por delante del hocico. */
const angulo = (k: number) => (k - (NUDOS - 1) / 2) * 0.42;
const enArco = (a: number) => new THREE.Vector3(Math.sin(a) * (ANCHO + 0.3), -1.2, Math.cos(a) * (LARGO + 0.4));
const enBorde = (k: number) => enArco(angulo(k));

/** De la base de la cola al hocico: [largo, alto, medio ancho, medio alto]. */
const CORTES: Corte[] = [[-15.4, 0.7, 0.5, 0.85], [-12, 0.6, 1.2, 1.5], [-8, 0.5, 2.6, 2.4], [-3, 0.5, 4.1, 3.2], [1, 0.4, 4.7, 3.2], [3.4, 0.1, 4.3, 2.7], [4.9, -0.2, 3.1, 1.9], [5.8, -0.45, 1.6, 1.0], [6.1, -0.5, 0.4, 0.3]];
/** Buscar un corte cuesta, y se piden siempre los mismos. */
const cortes = new Map<number, Corte>();
const corte = (z: number): Corte => { let c = cortes.get(z); if (!c) cortes.set(z, (c = corteEn(CORTES, z))); return c; };
/** Un punto sobre la piel. `a` da la vuelta al cuerpo: 0 es el costado y π/2, el lomo. */
const enPiel = (z: number, a: number, afuera = 0): [number, number, number] => { const [, y, an, al] = corte(z); return [Math.cos(a) * (an + afuera), y + Math.sin(a) * (al + afuera), z]; };

/** Boya de pesca: naranja, con una faja clara y su ojal. */
export const boya = (r: number) => unir(
  completar(piel(esfera(r, 28), (_x, y) => (Math.abs(y) < r * 0.2 ? '#efe9dc' : entreTonos('#d9532c', '#8f2f1a', -y / r - 0.2)), 0.05), 'loza'),
  piel(en(new THREE.TorusGeometry(r * 0.2, r * 0.07, 6, 14), [0, r * 1.12, 0]), '#3b3a3c'),
  piel(miembro([[0, r * 1.2, 0, r * 0.05], [r * 0.25, r * 1.6, r * 0.1, r * 0.05], [-r * 0.1, r * 2, 0, r * 0.045], [r * 0.15, r * 2.4, r * 0.05, r * 0.04]], 6), SOGA, 0.2),
);
/** Racimo de percebes: conos con estrías y la boca oscura. */
const percebes = (z: number, a: number, cuantos: number, radio: number) => Array.from({ length: cuantos }, (_, i) => {
  const g = i * 2.4 + Math.sin(i * 5.3) * 0.5, d = Math.sqrt(i / cuantos) * radio * (0.85 + 0.2 * Math.sin(i * 3.7)), r = 0.07 + ((i * 7) % 5) ** 1.5 * 0.014, giro: [number, number, number] = [0, 0, a - Math.PI / 2], donde = (alto: number) => enPiel(z + Math.cos(g) * d, a + (Math.sin(g) * d) / 3.5, alto);
  return unir(
    completar(piel(en(new THREE.CylinderGeometry(r * 0.52, r * 1.1, r * 1.1, 10, 3), donde(r * 0.3), [1, 1, 1], giro), (x, y, zz) => entreTonos(PERCEBE, '#9d927d', Math.sin(Math.atan2(zz - donde(0)[2], x + y) * 9) * 0.35 + 0.2), 0.1), 'mate'),
    completar(piel(en(esfera(r * 0.44, 8), donde(r * 0.84), [1, 0.35, 1], giro), '#2c2a2b', 0), 'mate'),
  );
});
/** Algas que le crecieron encima, colgando. */
const algas = (z: number, a: number, cuantas: number, radio: number) => {
  const m = new Manto();
  for (let i = 0; i < cuantas; i++) {
    const g = i * 2.4, d = Math.sqrt(i / cuantas) * radio, b = a + (Math.sin(g) * d) / 3.5, zz = z + Math.cos(g) * d, p = enPiel(zz, b, -0.01), n = new THREE.Vector3(...enPiel(zz, b, 0.2)).sub(new THREE.Vector3(...p));
    m.hoja({ de: p, hacia: [Math.cos(b) * 0.3, -0.35 + Math.sin(i * 3.3) * 0.25, -1], mira: n, largo: 0.6 + ((i * 5) % 7) * 0.13, ancho: 0.24, alza: 0.16 + (i % 3) * 0.05, cae: 0.1, forma: i % 2 ? 'mechon' : 'pluma', tono: i % 3 ? '#2f5a48' : '#4a6b3a', punta: i % 3 ? '#5b8a55' : '#7d9450', contraste: 0.7 });
  }
  return m.pieza('cuero');
};
/** El cuerpo, con los surcos de la garganta hundidos de verdad, del mentón al ombligo. */
const tronco = () => {
  const g = lomo(CORTES, LADOS, 78), p = g.getAttribute('position') as THREE.BufferAttribute;
  const lugar = (x: number, y: number, z: number) => { const [, cy, an, al] = corte(Math.max(-15.4, Math.min(6.1, z))); return Math.atan2((y - cy) / al, x / an); };
  const hondo = (a: number, z: number) => (z > -4.6 && z < 5.7 ? Math.max(0, Math.min(1, (-Math.sin(a) - 0.3) * 6)) * Math.min(1, (z + 4.6) * 0.7) * Math.min(1, (5.7 - z) * 1.2) * (0.5 - 0.5 * Math.cos(a * 32)) : 0);
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 - 0.034 * hondo(lugar(x, y, z), z); p.setXYZ(i, x * k, corte(Math.max(-15.4, Math.min(6.1, z)))[1] * (1 - k) + y * k, z); }
  g.computeVertexNormals();
  return cuero(piel(g, (x, y, z) => { const a = lugar(x, y, z), t = tonoDe(Math.sin(a), x, y, z); return entreTonos(t, '#51606b', hondo(a, z) * 0.85); }, 0.05));
};
const VE: Ojo = { pos: ((): [number, number, number] => { const [x, y, z] = enPiel(2.15, 0.03, -0.17); return [x, y, z]; })(), dir: [0.93, -0.02, 0.36], r: 0.4, iris: '#a8682c', pupila: 0.62, lados: 40 };
/** Lo que rodea al ojo: el borde y las arrugas de tantos años. */
const parpadosDe = () => {
  const [x, y, z] = VE.pos, arruga = (alto: number, largo: number, r: number) => cuero(piel(miembro([-1, -0.5, 0, 0.5, 1].map((t): [number, number, number, number] => { const zz = z + t * largo, q = enPiel(zz, Math.asin(Math.max(-1, Math.min(1, (y + alto * (1 - t * t * 0.75) - corte(zz)[1]) / corte(zz)[3]))), 0.015); return [...q, r * (1.05 - Math.abs(t))]; }), 7, 16), entreTonos(COSTADO, LOMO, 0.35), 0.05));
  return unir(cuero(piel(en(new THREE.TorusGeometry(VE.r * 1.02, 0.085, 10, 32), [x + 0.09, y, z + 0.03], [1, 0.95, 1], [0, Math.PI / 2 - 0.35, 0]), entreTonos(COSTADO, LOMO, 0.4), 0.05)), arruga(0.58, 0.62, 0.05), arruga(0.74, 0.75, 0.04), arruga(-0.56, 0.6, 0.05), arruga(-0.72, 0.5, 0.035));
};

/** El Hondo: una ballena jorobada con el hocico enredado en redes viejas, atadas en cinco nudos. Mira hacia +z. */
export class Cuerpo {
  readonly objeto = new THREE.Group();
  private cola = new THREE.Group();
  private punta = new THREE.Group();
  private aletas: THREE.Group[] = [];
  private nudos: THREE.Mesh<G, THREE.MeshStandardMaterial>[] = [];
  private redes: THREE.Mesh[] = [];
  private cerrados: THREE.Mesh;
  private abiertos: THREE.Mesh;
  private seg = 0;

  /** Las piezas que faltan armar. */
  private faltan: (() => void)[] = [];

  /** `deApoco`: arma una pieza por cuadro. Llega desde lejos o desde abajo, así que no se nota, y evita el tirón de armarlo entero de golpe. */
  constructor(deApoco = false) {
    this.objeto.name = 'hondo';
    const mat = materialPersona(), poner = (a: THREE.Object3D, id: string, hacer: () => G, m: THREE.Material = mat) => { const x = new THREE.Mesh<G, THREE.Material>(new THREE.BufferGeometry(), m); this.faltan.push(() => { x.geometry = forma(`hondo-${id}`, hacer); }); a.add(x); return x; };
    poner(this.objeto, 'cuerpo', tronco);
    poner(this.objeto, 'bultos', () => unir(
      ...par(parpadosDe()),
      // Aleta del lomo, sobre una joroba baja.
      cuero(piel(paño(12, 8, (u, v) => [(v - 0.5) * 0.5 * (1 - u) ** 0.7 * Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, v))), 0.6 + u * 1.15, -8.2 - u * 1.3 + (0.5 - v) * 2.6 * (1 - u) ** 0.8]).translate(0, 2.1, 0), (_x, y) => entreTonos(LOMO, COSTADO, (y - 3) * 0.7), 0.06)),
      // Boca, larga: baja y después sube apenas debajo del ojo, con el labio de abajo más claro.
      ...par(cuero(piel(miembro([6, 5.7, 5.2, 4.4, 3.4, 2.7, 2.2].map((z, i) => [...enPiel(z, -0.1 - Math.max(0, i - 4) * 0.12, 0.02), i === 6 ? 0.02 : 0.075] as [number, number, number, number]), 7, 30), '#101a22', 0))),
      ...par(cuero(piel(miembro([5.95, 5.6, 5.1, 4.4, 3.4, 2.75].map((z, i) => [...enPiel(z, -0.155 - Math.max(0, i - 3) * 0.1, 0.0), i === 5 ? 0.03 : 0.11] as [number, number, number, number]), 9, 28), entreTonos(COSTADO, PANZA, 0.12), 0.05))),
      // Bultos del hocico, cada uno con su pelo, y cicatrices viejas.
      ...[-0.7, 0, 0.7].flatMap((d) => [2.4, 3.3, 4.2, 5].map((z, i) => cuero(piel(en(esfera(0.2 - i * 0.015, 12), enPiel(z + Math.abs(d) * 0.3, Math.PI / 2 + d, -0.03), [1, 0.75, 1]), entreTonos(LOMO, COSTADO, 0.6), 0.05)))),
      ...par(unir(...[2.95, 3.8, 4.8].map((z) => cuero(piel(en(esfera(0.15, 10), enPiel(z, 0.16, -0.03)), COSTADO, 0.05))))),
      ...([[-1.5, 0.55, 0.5], [-2.1, 0.62, 0.42], [0.2, 2.5, 0.6], [-6, 2.2, 0.4], [-6.5, 2.05, 0.5]] as const).map(([z, a, l]) => cuero(piel(miembro([-1, -0.3, 0.4, 1].map((t): [number, number, number, number] => [...enPiel(z + t * l * 1.5, a + t * l * 0.2, 0.0), 0.05 * (1.02 - Math.abs(t))]), 6, 14), '#a9b9c1', 0.05))),
    ));
    poner(this.objeto, 'encima', () => unir(
      ...percebes(4.9, 1.2, 18, 0.8), ...percebes(3.2, -0.75, 18, 0.9), ...percebes(3.6, Math.PI + 0.6, 16, 0.85), ...percebes(-5, 0.9, 14, 0.85), ...percebes(5.2, -1.3, 9, 0.45),
      algas(-1.8, 1.15, 44, 1.2), algas(-4, Math.PI - 0.95, 40, 1.1), algas(-9.8, 1.35, 26, 0.7),
      // Espiráculos.
      ...par(cuero(piel(en(esfera(0.2, 12), [0.19, corte(0.6)[1] + corte(0.6)[3] - 0.02, 0.6], [0.75, 0.5, 1.9], [0, 0.22, 0]), entreTonos(LOMO, COSTADO, 0.4), 0.04))), ...par(completar(piel(en(esfera(0.13, 10), [0.19, corte(0.6)[1] + corte(0.6)[3] + 0.05, 0.6], [0.4, 0.4, 1.9], [0, 0.22, 0]), '#0b1015', 0), 'mate')),
    ));

    // Cola: la base gira y la punta la sigue.
    this.cola.position.set(0, 0.65, COLA);
    this.objeto.add(this.cola);
    poner(this.cola, 'cola', () => cuero(piel(lomo([[-5, 0, 0.2, 0.34], [-3.6, 0, 0.3, 0.55], [-1.6, 0, 0.45, 0.8], [0.4, 0, 0.72, 1.02]], 28, 26), (x, y, z, a) => tonoDe(a * 0.9 + 0.1, x, y, z + COLA), 0.05)));
    this.punta.position.set(0, 0, -4.7);
    this.cola.add(this.punta);
    const medio = () => paño(34, 12, (u, v) => {
      const x = u * 3.9, filo = 0.4 - u * u * 1.75, atras = -1.5 + Math.sin(u * Math.PI) * 0.35 - u ** 3 * 0.75 + (u < 0.12 ? (0.12 - u) * 4 : 0) + Math.sin(u * 34) * 0.05;
      return [x, Math.sin(u * 2.5) * 0.18 + 0.13 * Math.sin(v * Math.PI) * (1 - u), filo + (atras - filo) * v];
    });
    poner(this.punta, 'punta', () => unir(...par(cuero(piel(medio(), (x, _y, z) => { const filo = 0.4 - (x / 3.9) ** 2 * 1.75; return entreTonos(entreTonos(LOMO, COSTADO, (filo - z) * 0.35), '#c3ccca', Math.max(0, (filo - z) * 0.5 - 0.55 + nube(x * 2, 0, z * 2) * 0.35)); }, 0.05))), cuero(piel(miembro([[0, 0.02, 0.7, 0.22], [0, 0.05, 0, 0.2], [0, 0.03, -1, 0.09], [0, 0, -1.35, 0.01]], 12, 14), LOMO, 0.05))));

    // Aletas de los costados, muy largas y con el borde ondulado.
    for (const k of [1, -1]) {
      const a = new THREE.Group(), g = () => cuero(piel(lomo([[-0.5, 0, 0.75, 0.24], [1, 0, 0.95, 0.24], [3, 0, 0.8, 0.17], [5, 0, 0.55, 0.1], [6.2, 0, 0.12, 0.04]], 24, 44).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)), (x, _y, z, a) => (a < 0 ? entreTonos(COSTADO, PANZA, -a * 2 + nube(x * 2, 0, z * 3) * 0.3) : entreTonos(entreTonos(COSTADO, LOMO, a * 1.1), '#c3ccca', Math.max(0, z - 0.25 + nube(x * 2, 1, z * 3) * 0.3))), 0.05));
      a.position.set(k * 3.9, -1.1, 0.2);
      const bultos = () => [0.4, 1.2, 2.1, 3, 3.9, 4.8].map((x, i) => cuero(piel(en(esfera(0.19 - i * 0.012, 12), [x, 0, 0.84 - i * 0.078], [1.3, 0.8, 1]), entreTonos(COSTADO, '#c3ccca', 0.45), 0.05)));
      const todo = () => unir(g(), ...bultos());
      poner(a, `aleta${k}`, () => (k > 0 ? todo() : par(todo())[1]!));
      this.objeto.add(a);
      this.aletas.push(a);
    }

    // Abierto, con el párpado apenas caído: cansado y manso. Cerrado, con la raya de las pestañas.
    const tapa = entreTonos(COSTADO, LOMO, 0.4);
    this.cerrados = poner(this.objeto, 'cerrados', () => unir(...par(cuero(unir(...parpado({ ...VE, r: VE.r * 0.98 }, tapa, '#0f171d'))))));
    this.abiertos = poner(this.objeto, 'abiertos', () => unir(...par(unir(...ojazo(VE).map((g) => completar(g, 'loza')), cuero(sobreojo(VE, tapa, 0.42))))));

    for (let k = 0; k < NUDOS; k++) {
      const n = poner(this.objeto, 'nudo', () => unir(
        trenza(new THREE.TorusKnotGeometry(0.42, 0.155, 260, 12, 2, 3), SOGA),
        trenza(en(new THREE.TorusKnotGeometry(0.3, 0.1, 220, 9, 3, 2), [0.05, -0.1, 0.05], [1, 1, 1], [1.2, 0.4, 0]), '#9b7b4a'),
        ...vuelta(4, (c, s, _a, i) => soga(piel(miembro([[c * 0.3, -0.3, s * 0.3, 0.055], [c * 0.5, -0.7, s * 0.45, 0.05], [c * 0.42, -1 - (i % 2) * 0.25, s * 0.5, 0.045], [c * 0.4, -1.2 - (i % 2) * 0.25, s * 0.52, 0.085], [c * 0.4, -1.4 - (i % 2) * 0.25, s * 0.5, 0.01]], 8, 16), SOGA, 0.2))),
      ), Object.assign(materialPersona(), { emissive: new THREE.Color('#ff6a2c'), emissiveIntensity: 0.05 })) as THREE.Mesh<G, THREE.MeshStandardMaterial>;
      n.position.copy(enBorde(k));
      this.nudos.push(n);
      this.redes.push(poner(this.objeto, `red${k}`, () => red(k)));
    }
    if (!deApoco) for (const f of this.faltan.splice(0)) f();
  }

  animar(dt: number, rotos: number, activo: boolean, despierto: boolean): void {
    this.seg += dt;
    this.faltan.shift()?.();
    const s = this.seg, r = Math.sin(s * 0.9);
    this.objeto.scale.set(1 + r * 0.012, 1 + r * 0.018, 1);
    this.cola.rotation.x = Math.sin(s * 0.75) * 0.17;
    this.punta.rotation.x = Math.sin(s * 0.75 - 0.9) * 0.34;
    this.aletas.forEach((a, i) => { const k = i ? -1 : 1; a.rotation.set(0.1 + Math.sin(s * 0.55 + 1) * 0.12, k * 0.5, k * (-0.42 + Math.sin(s * 0.55) * 0.2)); });
    this.nudos.forEach((n, k) => {
      const suyo = activo && k === rotos;
      n.visible = this.redes[k]!.visible = k >= rotos;
      n.rotation.set(Math.sin(s * 1.1 + k) * 0.12, angulo(k), Math.sin(s * 0.9 + k * 2) * 0.14);
      n.scale.setScalar(suyo ? 1.2 + Math.sin(s * 9) * 0.1 : 0.95);
      n.material.emissiveIntensity = suyo ? 0.6 + Math.sin(s * 9) * 0.25 : 0.03;
    });
    this.cerrados.visible = !despierto;
    this.abiertos.visible = despierto;
  }

  /** Dónde tiene que estar el cuerpo para que un nudo quede en `punto`, llegando desde el rumbo `a`. */
  posar(punto: Vec3, a: number, nudo: number): { pos: THREE.Vector3; giro: number } {
    const k = Math.min(nudo, NUDOS - 1), giro = Math.atan2(-Math.cos(a), -Math.sin(a)) - angulo(k);
    return { pos: new THREE.Vector3(...punto).sub(enBorde(k).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro)), giro };
  }
  dondeNudo(k: number): Vec3 {
    return enBorde(Math.min(k, NUDOS - 1)).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.objeto.rotation.y).add(this.objeto.position).toArray() as Vec3;
  }
}

/** Soga trenzada: las hebras corren en diagonal a lo largo del tubo. */
function trenza(g: G, tono: string): G {
  const uv = g.getAttribute('uv'), n = g.getAttribute('normal'), p = g.getAttribute('position'), luz: number[] = [];
  for (let i = 0; i < p.count; i++) { const h = Math.abs(Math.sin((uv.getX(i) * 36 + uv.getY(i) * 2) * Math.PI)); luz.push(h); p.setXYZ(i, p.getX(i) + n.getX(i) * h * 0.03, p.getY(i) + n.getY(i) * h * 0.03, p.getZ(i) + n.getZ(i) * h * 0.03); }
  const orden = Array.from(g.index!.array); let k = 0;
  return soga(piel(g, () => entreTonos(entreTonos(tono, '#3a2a18', 0.85), tono, luz[orden[k++]!]! * 1.5), 0.08));
}
/** El paño de red de un nudo: cuerdas que pasan por encima del hocico, cruces y una boya. */
function red(k: number): G {
  const a0 = angulo(k), partes: G[] = [], paso = 0.42;
  // Del arco de adelante hasta el lomo, apoyada en la piel.
  const punto = (a: number, t: number): [number, number, number] => {
    const p = enArco(a), x = p.x * (1 - 0.62 * t), z = p.z - t * 5.2, [, y, an, al] = corte(Math.min(6.05, z)), d = Math.abs(x) / (an + 0.09), suelta = p.y + Math.min(1, t * 6) * 0.5;
    return [x, z < 6.05 && d < 1 ? Math.max(suelta, y + (al + 0.09) * Math.sqrt(1 - d * d)) : suelta, z];
  };
  const cuerda = (n: number, f: (u: number) => [number, number, number], r: number, c: string) => partes.push(soga(piel(miembro(Array.from({ length: n }, (_, i) => [...f(i / (n - 1)), r] as [number, number, number, number]), 6, n * 3), c, 0.2)));
  for (const d of [-0.5, -0.17, 0.17, 0.5]) cuerda(16, (u) => punto(a0 + d * paso * Math.min(1, 0.15 + u * 3), u), 0.045, RED);
  for (const t of [0.36, 0.5, 0.64, 0.8, 1]) cuerda(5, (u) => punto(a0 + (u - 0.5) * paso, t), 0.04, RED);
  // La soga gruesa que une los nudos.
  cuerda(6, (u) => { const p = enArco(a0 + (u - 0.5) * paso); return [p.x, p.y - Math.sin(u * Math.PI * 2) ** 2 * 0.12, p.z]; }, 0.1, SOGA);
  const [x, y, z] = punto(a0 + paso * 0.3, 0.7);
  partes.push(boya(0.36).translate(x, y + 0.3, z));
  return unir(...partes);
}
