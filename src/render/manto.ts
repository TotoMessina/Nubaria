import * as THREE from 'three';
import { corteEn, en, esfera, miembro, paño, piel, type Corte, type Tono } from './animales';
import { como, completar, type Materia } from './materias';
import { unir, type Tres } from './piezas';

type G = THREE.BufferGeometry;
/** Las formas se hacen una vez y las comparten todos los iguales. */
const formas = new Map<string, G>();
export const forma = (id: string, hacer: () => G): G => { let g = formas.get(id); if (!g) formas.set(id, (g = hacer())); return g; };
const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const nums = new Map<string, THREE.Color>();
const color = (c: string) => { let x = nums.get(c); if (!x) nums.set(c, (x = new THREE.Color(c))); return x; };
/** Un tono entre dos, en pasos, para que los degradés no llenen la memoria de colores. */
export const entreTonos = (a: string, b: string, t: number): `#${string}` => `#${color(a).clone().lerp(color(b), Math.round(Math.max(0, Math.min(1, t)) * 12) / 12).getHexString()}`;

/** Contorno de una pluma (punta redonda) y de un mechón (en punta): cuánto del largo, y cuánto del ancho. */
const SILUETAS = { pluma: [[0, 0.55], [0.5, 1], [0.84, 0.78], [1, 0.24]], mechon: [[0, 0.7], [0.35, 1], [0.7, 0.58], [1, 0]] } as const;
export interface Hoja {
  de: THREE.Vector3 | readonly number[];
  /** Hacia dónde crece y hacia dónde mira. */
  hacia: THREE.Vector3 | readonly number[];
  mira: THREE.Vector3 | readonly number[];
  largo: number;
  ancho: number;
  /** Cuánto se separa la punta, y cuánto se dobla de vuelta hacia adentro. */
  alza?: number;
  cae?: number;
  /** Cuánto sobresale el medio. */
  grueso?: number;
  tono: string;
  /** Color de la punta. Si no, el mismo, más claro. */
  punta?: string;
  forma?: keyof typeof SILUETAS;
  /** Cuánto más oscura es la raíz que la punta: 1 para plumas que se distinguen una por una, casi 0 para el pelo corto. */
  contraste?: number;
  tramos?: number;
}

/** Muchas plumas o mechones en una sola pieza, con la luz del cuerpo que cubren: así se ven blandos y no como escamas sueltas. */
export class Manto {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  hoja(h: Hoja): this {
    const de = V(h.de instanceof THREE.Vector3 ? h.de.toArray() : h.de), n = V(h.mira instanceof THREE.Vector3 ? h.mira.toArray() : h.mira).normalize(), t = V(h.hacia instanceof THREE.Vector3 ? h.hacia.toArray() : h.hacia);
    t.addScaledVector(n, -t.dot(n)).normalize();
    const lado = new THREE.Vector3().crossVectors(t, n), { largo, ancho, alza = 0, cae = 0, grueso = ancho * 0.16, tramos = 4, contraste = 1 } = h, silueta = SILUETAS[h.forma ?? 'pluma'];
    const base = color(h.tono), punta = h.punta ? color(h.punta) : base, filas: { p: THREE.Vector3; n: THREE.Vector3; c: THREE.Color }[][] = [];
    for (let i = 0; i <= tramos; i++) {
      const u = tramos === 3 ? silueta[i]![0] : i / tramos, k = Math.max(0, silueta.findIndex(([a]) => a >= u) - 1), [a, x] = silueta[k]!, [b, y] = silueta[k + 1]!, an = x + (y - x) * ((u - a) / (b - a));
      filas.push([-1, 0, 1].map((s) => {
        const medio = s ? 0 : grueso;
        return {
          p: de.clone().addScaledVector(t, largo * u).addScaledVector(n, alza * u - cae * u * u + medio * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8))).addScaledVector(lado, s * an * ancho * 0.5),
          n: n.clone().addScaledVector(lado, s * 0.4).addScaledVector(t, cae * u * 1.4 / largo - (alza / largo) * 0.4).normalize(),
          c: base.clone().lerp(punta, Math.max(0, u - 0.45) / 0.55).multiplyScalar(1 + ((0.7 + 0.42 * u) * (s ? 0.93 : 1.04) - 1) * contraste),
        };
      }));
    }
    for (let i = 0; i < tramos; i++) for (let s = 0; s < 2; s++) {
      const a = filas[i]![s]!, b = filas[i]![s + 1]!, c = filas[i + 1]![s]!, d = filas[i + 1]![s + 1]!;
      for (const q of i === tramos - 1 && silueta.at(-1)![1] === 0 ? [a, b, s ? c : d] : [a, b, c, b, d, c]) { this.pos.push(q.p.x, q.p.y, q.p.z); this.nor.push(q.n.x, q.n.y, q.n.z); this.col.push(q.c.r, q.c.g, q.c.b); }
    }
    return this;
  }
  /** Cubre un cuerpo de `lomo`, de atrás para adelante. `cual` dice cómo es la hoja de ese lugar, o null si ahí no va. */
  cubrir(cortes: Corte[], filas: number, porFila: number, cual: (p: THREE.Vector3, n: THREE.Vector3, i: number) => Omit<Hoja, 'de' | 'mira' | 'hacia'> & { hacia?: readonly number[] } | null, desde = 0.05, hasta = 0.95): this {
    const z0 = cortes[0]![0], z1 = cortes.at(-1)![0], punto = (z: number, a: number) => { const [, y, an, al] = corteEn(cortes, z); return new THREE.Vector3(Math.cos(a) * an, y + Math.sin(a) * al, z); };
    for (let f = 0; f < filas; f++) for (let k = 0; k < porFila; k++) {
      const z = z0 + (z1 - z0) * (desde + (hasta - desde) * (f / (filas - 1))), a = ((k + (f % 2) / 2) / porFila) * Math.PI * 2 + Math.PI / 2, p = punto(z, a), atras = punto(z - 0.004, a).sub(punto(z + 0.004, a)), n = punto(z, a - 0.03).sub(punto(z, a + 0.03)).cross(atras).normalize();
      if (n.dot(new THREE.Vector3(p.x, p.y - corteEn(cortes, z)[1], 0)) < 0) n.negate();
      const h = cual(p, n, f * porFila + k);
      if (h) this.hoja({ hacia: atras, ...h, de: p.addScaledVector(n, -0.004), mira: n });
    }
    return this;
  }
  pieza(m: Materia = 'pelaje'): G {
    const g = new THREE.BufferGeometry();
    for (const [k, l] of [['position', this.pos], ['normal', this.nor], ['color', this.col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3));
    return completar(g, m);
  }
}

/** Gira algo hecho mirando hacia +y para que mire hacia ahí, y lo lleva a su lugar. */
const orientar = (g: G, pos: Tres, dir: Tres) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize()))).translate(...pos);
/** Media bola mirando a +y, con anillos en esos ángulos. */
const casco = (r: number, anillos: number[], lados: number) => paño(anillos.length - 1, lados, (u, v) => { const t = anillos[Math.round(u * (anillos.length - 1))]!, a = v * Math.PI * 2; return [Math.sin(t) * Math.cos(a) * r, Math.cos(t) * r, Math.sin(t) * Math.sin(a) * r]; });
export interface Ojo { pos: Tres; dir: Tres; r: number; iris: string; /** Tamaño de la pupila, de 0 a 1. */ pupila?: number; /** Caras alrededor: menos, para ojos muy chicos. */ lados?: number }
/** Ojo de película: iris con degradé, pupila grande, borde oscuro y dos brillos, siempre arriba y adelante. */
export function ojazo({ pos, dir, r, iris, pupila = 0.6, lados = 18 }: Ojo): G[] {
  const IRIS = 1.12, p = IRIS * pupila, L = (c: string) => como('loza', c), negro = L('#0a0706'), borde = L(entreTonos(iris, '#000000', 0.72)), d = V(dir).normalize();
  const bola = piel(orientar(casco(r, [0.001, p * 0.6, p, p + 0.03, (p + IRIS) / 2, IRIS, IRIS + 0.05, 1.75], lados), pos, dir), (x, y, z) => {
    const q = new THREE.Vector3(x - pos[0], y - pos[1], z - pos[2]).divideScalar(r), t = Math.acos(Math.max(-1, Math.min(1, q.dot(d))));
    // Más claro abajo, como si la luz entrara por arriba y saliera por ahí.
    return t < p + 0.01 ? negro : t < IRIS + 0.01 ? L(entreTonos(entreTonos(iris, '#000000', 0.35), entreTonos(iris, '#ffffff', 0.35), 0.45 - (q.y - d.y * 0.8) * 0.9)) : borde;
  }, 0);
  const alto = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), lado = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).addScaledVector(alto, -alto.z).normalize();
  const brillo = (a: number, b: number, t: number) => { const q = d.clone().addScaledVector(alto, a).addScaledVector(lado, b).normalize(); return piel(orientar(en(casco(r * t, [0.001, 0.8, 1.57], Math.max(9, lados >> 1)), [0, 0, 0], [1, 0.12, 1]), [pos[0] + q.x * r * 0.985, pos[1] + q.y * r * 0.985, pos[2] + q.z * r * 0.985], [q.x, q.y, q.z]), '#ffffff', 0); };
  return [bola, brillo(0.42, 0.3, 0.27), brillo(-0.36, -0.28, 0.12)];
}
/** Sólo el iris, apenas por encima del ojo: para los que brillan de noche, con su propio material. */
export function brasa({ pos, dir, r, pupila = 0.6, lados = 14 }: Ojo): G {
  return piel(orientar(casco(r * 1.015, [1.12 * pupila + 0.02, (1.12 * pupila + 1.12) / 2, 1.1], lados), pos, dir), '#ffffff', 0);
}
/** El párpado de arriba, apenas caído: sin él la mirada queda de susto. `abre` es cuánto deja ver por encima del medio, en radianes. */
export function sobreojo({ pos, dir, r }: Ojo, tono: string, abre = 0.5): G {
  const d = V(dir).normalize(), alto = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), cae = 1.5, a = abre + cae, q = d.multiplyScalar(Math.cos(a)).addScaledVector(alto, Math.sin(a));
  return piel(orientar(casco(r * 1.06, [0.001, 0.8, 1.25, cae - 0.06, cae], 16), pos, [q.x, q.y, q.z]), tono, 0.04);
}
/** El párpado cerrado de ese ojo, con la raya de las pestañas. Se muestra sólo al pestañear y al dormir. */
export function parpado({ pos, dir, r }: Ojo, tono: string, raya: string): G[] {
  const d = V(dir).normalize(), alto = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), lado = new THREE.Vector3().crossVectors(alto, d);
  const linea = paño(9, 1, (u, v) => { const a = (u - 0.5) * 2.1, q = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(lado, Math.sin(a)).addScaledVector(alto, -0.42 * Math.cos(a) - 0.02 + (v - 0.5) * 0.17 * Math.cos(a * 0.9)).normalize().multiplyScalar(r * 1.13); return [pos[0] + q.x, pos[1] + q.y, pos[2] + q.z]; });
  return [piel(orientar(casco(r * 1.085, [0.001, 0.5, 1, 1.65], 14), pos, dir), tono, 0.05), piel(linea, raya, 0)];
}
/** Oreja con grosor: nace en el origen, crece hacia +y y mira a +z, con la piel de adentro. `cae`, cuánto se dobla la punta hacia atrás. */
export function orejota(largo: number, ancho: number, tono: Tono, dentro: string, cae = 0.12): G {
  const perfil: [number, number][] = [[0, 0.5], [0.3, 0.92], [0.6, 1], [0.86, 0.62], [1, 0.12]], gordo = 0.32, z = (u: number) => -u * u * largo * cae, r = (u: number) => { const i = Math.max(0, Math.min(3, perfil.findIndex(([a]) => a >= u) - 1)), a = perfil[i]!, b = perfil[i + 1]!; return ancho * (a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])); };
  const g = miembro(perfil.map(([u, k]) => [0, u * largo, z(u) / gordo, k * ancho]), 10, 10).scale(1, 1, gordo);
  g.computeVertexNormals();
  return unir(
    completar(piel(g, tono, 0.05), 'pelaje'),
    piel(paño(6, 4, (u, v) => { const t = 0.06 + u * 0.76, w = r(t), x = (v * 2 - 1) * w * 0.66 * Math.sin(Math.PI * (0.14 + u * 0.8)) ** 0.5; return [x, t * largo, z(t) + gordo * Math.sqrt(Math.max(0, w * w - x * x)) + ancho * 0.12]; }), como('piel', dentro), 0.04),
  );
}
/** Vellón: rizos repartidos sobre un cuerpo, más oscuros donde se juntan. */
export function rizos(cortes: Corte[], cuantos: number, r: number, tono: string, desde = 0.06, hasta = 0.94): G {
  const z0 = cortes[0]![0], z1 = cortes.at(-1)![0], c = color(tono), l: G[] = [];
  for (let i = 0; i < cuantos; i++) {
    const z = z0 + (z1 - z0) * (desde + (hasta - desde) * ((i + 0.5) / cuantos)), a = i * 2.39996, [, y, an, al] = corteEn(cortes, z), k = r * (0.86 + ((i * 7) % 5) * 0.07), centro = new THREE.Vector3(Math.cos(a) * an, y + Math.sin(a) * al, z), afuera = new THREE.Vector3(Math.cos(a) / Math.max(an, 0.01), Math.sin(a) / Math.max(al, 0.01), 0).normalize();
    const g = esfera(k, 6).toNonIndexed(), p = g.getAttribute('position'), n = g.getAttribute('normal'), col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(n, j);
      const luz = 0.68 + 0.4 * Math.max(0, v.dot(afuera)) ** 0.6;
      col.set([c.r * luz, c.g * luz, c.b * luz], j * 3);
      v.lerp(afuera, 0.35).normalize();
      n.setXYZ(j, v.x, v.y, v.z);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    l.push(completar(g.translate(centro.x, centro.y, centro.z), 'pelaje'));
  }
  return unir(...l);
}
/** Para pestañear cada tanto, cada uno a su ritmo. */
export const pestanea = (seg: number) => { const t = seg % 7.3; return t < 0.12 || (t > 3.1 && t < 3.22) || (t > 3.4 && t < 3.5); };
