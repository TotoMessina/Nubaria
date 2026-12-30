import * as THREE from 'three';
import type { Corte } from '../../render/animales';
import { miembro, piel } from '../../render/animales';
import { unir } from '../../render/piezas';
import { enTabla } from './cara';
import type { Personaje } from './personajes';
import { azarDe, canas, deTexto } from './rasgos';

type G = THREE.BufferGeometry;
/** Cómo es un cuerpo. Todo es respecto del de siempre: 1 lo deja igual. */
export interface Talle {
  /** Largo de las piernas y del tronco. */
  piernas: number;
  tronco: number;
  hombros: number;
  pecho: number;
  cintura: number;
  cadera: number;
  /** Lo que sale adelante, de 0 a 1. */
  panza: number;
  busto: number;
  /** Grosor de brazos y piernas, y tamaño de manos y cabeza. */
  miembros: number;
  manos: number;
  cabeza: number;
  /** Cuánto se encorva, de 0 a 1. */
  encorva: number;
  /** Cuánto se marcan los brazos y el pecho, de 0 a 1. Sólo en quien juega. */
  musculo?: number;
  /** De −1, cara chupada, a 1, bien redonda. Sólo en quien juega. */
  cachetes?: number;
}
/** De este salen los demás. También lo llevan los trajes con máscara y los robots. */
export const MEDIO: Talle = { piernas: 1, tronco: 1, hombros: 1, pecho: 1, cintura: 0.93, cadera: 1, panza: 0, busto: 0, miembros: 1, manos: 1.06, cabeza: 1, encorva: 0 };
const con = (t: Partial<Talle>): Talle => ({ ...MEDIO, cabeza: 1.07, ...t });
const TALLES = {
  delgado: con({ hombros: 0.92, pecho: 0.86, cintura: 0.8, cadera: 0.88, miembros: 0.86, piernas: 1.02 }),
  atletico: con({ hombros: 1.1, pecho: 1.06, cintura: 0.88, cadera: 0.95, miembros: 1.06 }),
  redondo: con({ hombros: 1, pecho: 1.1, cintura: 1.22, cadera: 1.13, panza: 0.75, miembros: 1.12, piernas: 0.95 }),
  fornido: con({ hombros: 1.17, pecho: 1.17, cintura: 1.1, cadera: 1.04, panza: 0.3, miembros: 1.2, manos: 1.14, piernas: 0.96 }),
  largo: con({ hombros: 0.97, pecho: 0.9, cintura: 0.84, cadera: 0.9, miembros: 0.9, piernas: 1.05, tronco: 1.03, cabeza: 1.02 }),
  curvo: con({ hombros: 0.93, pecho: 0.98, cintura: 0.86, cadera: 1.14, busto: 0.7, miembros: 1.02, piernas: 0.98 }),
} satisfies Record<string, Talle>;
const LISTA: readonly Talle[] = Object.values(TALLES);
/** Los que elige quien juega. */
export const DE_QUIEN_JUEGA = { fina: con({ piernas: 1.05, tronco: 0.96, hombros: 0.98, pecho: 0.9, cintura: 0.78, cadera: 0.92, miembros: 0.88, manos: 1.1, cabeza: 1.21 }), media: con({ piernas: 1.04, tronco: 0.97, hombros: 1.09, pecho: 1.01, cintura: 0.88, cadera: 0.96, miembros: 1, manos: 1.17, cabeza: 1.21 }), ancha: con({ piernas: 0.99, tronco: 0.99, hombros: 1.2, pecho: 1.17, cintura: 1.1, cadera: 1.06, panza: 0.4, miembros: 1.18, manos: 1.26, cabeza: 1.22 }) } as const;
/** Hace dulces, y los prueba. */
export const TALLE_TILA = con({ hombros: 0.92, pecho: 0.98, cintura: 0.88, cadera: 1.13, busto: 0.6, miembros: 0.98 });
/** Cincuenta años de subir escaleras con barriles de aceite. */
export const TALLE_ORMO = con({ hombros: 1.14, pecho: 1.16, cintura: 1.14, cadera: 1.03, panza: 0.6, miembros: 1.16, manos: 1.16, piernas: 0.95, encorva: 0.45 });
/** Bajita, con las manos siempre metidas en algo. */
export const TALLE_PIPA = con({ hombros: 0.96, pecho: 0.96, cintura: 1, cadera: 1.04, panza: 0.15, miembros: 1.02, manos: 1.18, cabeza: 1.13, piernas: 0.91, tronco: 0.95 });
export const TALLE_LIRIO = con({ hombros: 0.9, pecho: 0.84, cintura: 0.78, cadera: 0.88, miembros: 0.82, manos: 1, piernas: 1.06, tronco: 1.03, cabeza: 1.02 });

/** El cuerpo de alguien, siempre igual para la misma persona. */
export function talleDe(p: Pick<Personaje, 'id' | 'nombre' | 'piel' | 'pelo' | 'ojos' | 'semilla' | 'ella' | 'nino' | 'cara' | 'talle'>): Talle {
  if (p.talle) return p.talle;
  if (p.cara === null) return MEDIO;
  const azar = azarDe(deTexto(`cuerpo:${p.id}:${p.nombre}:${p.semilla ?? `${p.piel}${p.pelo}${p.ojos}`}`)), a = LISTA[Math.floor(azar() * LISTA.length)]!, b = LISTA[Math.floor(azar() * LISTA.length)]!, t = azar() * 0.45, r = { ...MEDIO };
  for (const k of Object.keys(r) as Exclude<keyof Talle, 'musculo' | 'cachetes'>[]) r[k] = a[k] + (b[k] - a[k]) * t;
  if (p.ella === true) { r.hombros *= 0.94; r.miembros *= 0.94; r.cadera *= 1.04; r.busto = Math.max(r.busto, 0.35 + azar() * 0.35); } else if (p.ella === false) { r.hombros *= 1.03; r.busto = 0; r.cadera = Math.min(r.cadera, 1.06); }
  const alto = 0.975 + azar() * 0.05;
  r.piernas *= alto; r.tronco *= alto;
  if (canas(p.pelo)) r.encorva = 0.3 + azar() * 0.6;
  // Los chicos: tronco corto, pancita y todo lo demás a medio crecer.
  return p.nino ? { ...MEDIO, piernas: 0.96, hombros: 0.86, pecho: 0.9 + (r.pecho - 1) * 0.4, cintura: 1 + (r.cintura - 1) * 0.4, cadera: 0.94, panza: 0.35, miembros: 0.94 + (r.miembros - 1) * 0.4, manos: 1.02, cabeza: 1.04 } : r;
}

const PIE = 0.1, CADERA = 0.9, CUELLO = 1.44, EJE = 0.092, RODILLA = 0.48;
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** El mismo cambio de forma para el cuerpo y para todo lo que lleva puesto: así la ropa sigue calzando. */
export class Molde {
  /** Lo ancho y el corrimiento de la espalda; lo hondo adelante y atrás. */
  private a: (y: number) => Corte;
  private b: (y: number) => Corte;
  constructor(readonly t: Talle) {
    const baja = mezcla(1, t.cadera, 0.6), e = t.encorva;
    this.a = enTabla([[0, 0, baja, 0], [0.5, 0, baja, 0], [0.74, 0, t.cadera, 0], [0.88, 0, t.cadera, 0], [1.02, 0.006, t.cintura, 0], [1.2, -0.008 - e * 0.012, t.pecho, 0], [1.31, -0.008 - e * 0.006, t.hombros, 0], [1.37, 0 + e * 0.012, mezcla(1, t.hombros, 0.6), 0], [1.44, 0.006 + e * 0.032, 1, 0], [1.6, 0.006 + e * 0.032, 1, 0]]);
    const hondo = (k: number) => mezcla(1, k, 0.75);
    this.b = enTabla([[0, 0, baja, baja], [0.5, 0, baja + t.panza * 0.04, baja], [0.74, 0, hondo(t.cadera) + t.panza * 0.14, hondo(t.cadera) * 1.02], [0.88, 0, hondo(t.cadera) + t.panza * 0.3, hondo(t.cadera) * 1.07], [1.02, 0, hondo(t.cintura) + t.panza * 0.46, hondo(t.cintura)], [1.12, 0, hondo(mezcla(t.cintura, t.pecho, 0.6)) + t.panza * 0.3 + t.busto * 0.05, hondo(t.pecho)], [1.2, 0, hondo(t.pecho) + t.panza * 0.1 + t.busto * 0.2, hondo(t.pecho)], [1.31, 0, hondo(t.pecho), hondo(t.pecho)], [1.4, 0, 1, 1], [1.6, 0, 1, 1]]);
  }
  /** A qué altura queda lo que estaba a esa. Los pies no cambian. */
  alto(y: number): number {
    const { piernas, tronco } = this.t, hasta = PIE + (CADERA - PIE) * piernas;
    return y < PIE ? y : y < CADERA ? PIE + (y - PIE) * piernas : hasta + (y - CADERA) * tronco;
  }
  get cadera(): number { return this.alto(CADERA); }
  get cuello(): [number, number, number] { return [0, this.alto(CUELLO), this.a(CUELLO)[1]]; }
  /** Dónde nace el brazo, del lado de x positiva. */
  get hombro(): [number, number, number] { return [0.16 * this.a(1.31)[2] - (this.t.miembros - 1) * 0.03, this.alto(1.32), this.a(1.31)[1]]; }
  /** Para el tronco, la pollera y lo que cuelgue de ellos. */
  vestir(g: G): G {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), D = 0.004;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [, s, f] = this.a(y), [, , del, atras] = this.b(y), h = z > 0 ? del : atras;
      const a0 = this.a(y - D), a1 = this.a(y + D), b0 = this.b(y - D), b1 = this.b(y + D), e = z > 0 ? 2 : 3;
      const nx = n.getX(i) / f, nz = n.getZ(i) / h, ny = n.getY(i) - (nx * x * (a1[2] - a0[2]) + nz * (z * (b1[e]! - b0[e]!) + a1[1] - a0[1])) / (2 * D), l = Math.hypot(nx, ny, nz) || 1;
      p.setXYZ(i, x * f, this.alto(y), z * h + s);
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
    return g;
  }
  /** Para cada pierna: `lado` es 1 o -1. Queda con el origen en la cadera. Debajo de una pollera, los muslos van más finos para no asomar. */
  pierna(g: G, lado: number, tapada: boolean): G {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), { miembros, cadera } = this.t, alto = this.cadera, eje = this.eje, muslo = tapada ? 0.66 : 1;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), x = p.getX(i) - lado * EJE, z = p.getZ(i), arriba = paso(0.5, 0.82, y), bota = paso(0.2, 0.05, y);
      // Muslo, rodilla más fina, pantorrilla que sale hacia atrás.
      const k = mezcla(mezcla(miembros * (0.93 + 0.05 * Math.exp(-(((y - 0.34) / 0.1) ** 2))), mezcla(miembros, cadera, 0.5) * 1.03, arriba), 1.05, bota), gemelo = z < 0 ? 0.12 * Math.exp(-(((y - 0.34) / 0.09) ** 2)) : 0;
      // Arriba sigue a la cadera, así no se sale de la ropa.
      const ancho = mezcla(x * k, ((lado * EJE + x) * cadera - lado * eje) * muslo, arriba), hondo = z * mezcla(k + gemelo, cadera * muslo, arriba);
      p.setXYZ(i, ancho, this.alto(y) - alto, hondo);
      const nx = n.getX(i) / k, ny = n.getY(i), nz = n.getZ(i) / (k + gemelo), l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
    return doblar(g, this.alto(RODILLA) - alto);
  }
  /** Separación entre el medio y cada pierna. Debajo de una pollera van más juntas. */
  separa(tapada: boolean): number { return this.eje * (tapada ? 0.78 : 1); }
  private get eje(): number { return EJE * mezcla(1, this.t.cadera, 0.6); }
}
/** Le agrega la rodilla doblada en ángulo recto, para mezclarla de 0 a 1. */
function doblar(g: G, rodilla: number): G {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), dp = new Float32Array(p.count * 3), dn = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - rodilla, z = p.getZ(i), a = (Math.PI / 2) * paso(0.075, -0.075, y);
    if (!a) continue;
    const c = Math.cos(a), s = Math.sin(a), ny = n.getY(i), nz = n.getZ(i);
    dp[i * 3 + 1] = y * c - z * s - y; dp[i * 3 + 2] = y * s + z * c - z;
    dn[i * 3 + 1] = ny * c - nz * s - ny; dn[i * 3 + 2] = ny * s + nz * c - nz;
  }
  return conForma(g, dp, dn);
}
function conForma(g: G, dp: Float32Array, dn: Float32Array): G {
  g.morphAttributes.position = [new THREE.BufferAttribute(dp, 3)];
  g.morphAttributes.normal = [new THREE.BufferAttribute(dn, 3)];
  g.morphTargetsRelative = true;
  return g;
}
/** Marca un delantal: de la cintura para abajo va suelto y acompaña a la pollera, o al paso si lleva pantalón. */
export function cuelga(g: G): G { g.userData.cuelga = true; return g; }
/** Lo de arriba y lo de abajo de lo que cuelga, encimados un poco para que no se vea el corte al moverse. */
export function partir(g: G): [G, G] {
  const partes: [number[], number[]] = [[], []], y = g.getAttribute('position');
  for (let i = 0; i < y.count; i += 3) {
    const alto = (y.getY(i) + y.getY(i + 1) + y.getY(i + 2)) / 3;
    if (alto > 0.9) partes[0].push(i, i + 1, i + 2);
    if (alto < 0.97) partes[1].push(i, i + 1, i + 2);
  }
  return partes.map((cuales) => {
    const n = new THREE.BufferGeometry();
    for (const [nombre, a] of Object.entries(g.attributes)) {
      const de = a.array as Float32Array, k = a.itemSize, v = new (de.constructor as Float32ArrayConstructor)(cuales.length * k);
      cuales.forEach((c, i) => { for (let e = 0; e < k; e++) v[i * k + e] = de[c * k + e]!; });
      n.setAttribute(nombre, new THREE.BufferAttribute(v, k, a.normalized));
    }
    return n;
  }) as [G, G];
}
/** Le agrega a una pollera cómo se abre, adelante y atrás, con un paso de `angulo`: si no, las piernas la atraviesan. Devuelve también su largo. */
export function queAbre(g: G, cadera: number, entallada: boolean, angulo: (largo: number) => number): { g: G; angulo: number } {
  const p = g.getAttribute('position');
  let abajo = Infinity;
  for (let i = 0; i < p.count; i++) abajo = Math.min(abajo, p.getY(i));
  const largo = cadera - abajo, a = angulo(largo), dp = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    // La cintura entra debajo de lo de arriba.
    const y = p.getY(i), entra = !entallada ? 1 : mezcla(0.87, 1, paso(-0.02, 0.09, cadera - y)), x = p.getX(i) * entra, z = p.getZ(i) * entra, cae = Math.max(0, cadera - y), r = Math.hypot(x, z) || 1, pide = (Math.sin(a + 0.17) * cae * 1.1 + 0.1 * Math.min(1, cae / 0.15)) * (1 - 0.22 * (x / r) ** 2), hondo = 0.8 * Math.max(0, pide - Math.abs(z)) * paso(0.04, 0.5, Math.abs(z / r));
    p.setXYZ(i, x, y, z);
    dp[i * 3] = x * 0.14 * Math.min(1, cae / 0.25);
    dp[i * 3 + 2] = Math.sign(z) * hondo;
    // La tela que se va hacia adelante, sube un poco.
    dp[i * 3 + 1] = hondo * 0.2;
  }
  return { g: conForma(g, dp, new Float32Array(p.count * 3)), angulo: a };
}

export const CODO: readonly [number, number, number] = [0.02, -0.255, 0], ANTEBRAZO = 0.238;
/** Del hombro al codo y del codo a la muñeca, del lado de x positiva. `corta`: la piel, si la manga no llega al codo. */
export function mangas(t: Talle, manga: string, puno: string, corta: string | undefined): [G, G] {
  const k = t.miembros, r = (x: number) => x * k;
  return [
    piel(miembro([[-0.055, 0.022, 0, r(0.03)], [-0.014, 0.008, 0, r(0.048)], [0.01, -0.055, 0, r(0.051)], [0.017, -0.15, 0.002, r(0.046)], [0.02, -0.235, 0, r(0.0405)], [0.02, -0.28, 0, r(0.036)]], 12, corta ? 44 : 18), (_x, y) => (corta && y < -0.17 ? corta : manga), 0.08),
    piel(miembro([[0, 0.03, 0, r(0.036)], [0, -0.005, -0.003, r(0.0405)], [0, -0.07, 0, r(0.042)], [0, -0.16, 0.003, r(0.034)], [0, -0.21, 0.004, corta ? r(0.028) : r(0.031)], [0, -0.225, 0.004, corta ? r(0.027) : r(0.035)], [0, -0.244, 0.004, corta ? r(0.026) : r(0.034)]], 12, 22), (_x, y) => corta ?? (y < -0.206 ? puno : manga), 0.08),
  ];
}
/** Mano con la palma hacia adentro, del lado de x positiva. `cierra` va de 0, abierta, a 1, en puño. */
export function mano(color: string, cierra: number, tam = 1): G {
  const oscuro = `#${new THREE.Color(color).multiplyScalar(0.9).getHexString()}`, chata = (g: G) => g.scale(0.56, 1, 1);
  // Cada dedo, en tres falanges que se doblan cada vez más.
  const dedo = (z: number, largo: number, grueso: number, dobla: number): G => {
    const puntos: [number, number, number, number][] = [[0, -0.056, z * 0.92, grueso * 1.05]];
    let x = 0, y = -0.068, a = 0;
    puntos.push([x, y, z, grueso * 1.08]);
    [0.42, 0.32, 0.26].forEach((f, i) => { a += dobla * [0.9, 1.25, 0.95][i]!; x -= Math.sin(a) * largo * f; y -= Math.cos(a) * largo * f; puntos.push([x, y, z * (1 + 0.05 * (i + 1) * (1 - cierra)), grueso * [1, 0.94, 0.74][i]!]); });
    return piel(miembro(puntos, 7, 11), color, 0.02);
  };
  const g = unir(
    piel(chata(miembro([[0, 0.022, 0, 0.026], [0, -0.004, 0, 0.0265], [0, -0.03, 0.001, 0.0355], [0, -0.062, 0, 0.037], [0, -0.078, -0.001, 0.031]], 12, 12)), (_x, y) => (y < -0.066 ? oscuro : color), 0.02),
    ...([[0.0265, 0.057, 0.0098], [0.0092, 0.064, 0.0101], [-0.0085, 0.06, 0.0097], [-0.0252, 0.047, 0.0086]] as const).map(([z, l, r], i) => dedo(z, l, r, mezcla(0.17 + i * 0.05, 1.32, cierra))),
    // El pulgar sale de la base de la palma y se apoya sobre los otros.
    piel(miembro([[-0.002, -0.012, 0.016, 0.0125], [-0.008, -0.034, 0.036, 0.0128], mezcla(0, 1, cierra) > 0.5 ? [-0.026, -0.056, 0.036, 0.0105] : [-0.013, -0.058, 0.044, 0.0104], cierra > 0.5 ? [-0.034, -0.068, 0.018, 0.0082] : [-0.018, -0.078, 0.043, 0.0082]], 8, 10), color, 0.02),
  );
  return g.scale(tam, tam, tam);
}
