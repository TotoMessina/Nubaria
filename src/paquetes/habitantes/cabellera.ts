import * as THREE from 'three';
import { hash2 } from '../../motor/azar';
import { miembro, paño, piel } from '../../render/animales';
import { unir } from '../../render/piezas';
import { CABEZA, CRANEO, enTabla } from './cara';

type G = THREE.BufferGeometry;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const azar = (i: number, k: number) => hash2(i * 7 + 3, k * 13 + 5, 91);
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;

const ABAJO = -0.014, ARRIBA = 0.252, corte = enTabla(CRANEO), lisa = enTabla(CABEZA);
/** Un punto sobre el cráneo: `a` es 0 adelante y π en la nuca; `g`, cuánto se separa. */
const sobre = (a: number, y: number, g: number) => { const [, z, an, fo] = corte(y) as [number, number, number, number]; return V(Math.sin(a) * (an + g), y + g * paso(0.19, 0.25, y), z + Math.cos(a) * (fo + g)); };
const CENTRO = V(0, 0.15, -0.006);
/** El punto del cráneo que está en esa dirección desde el centro. */
function hacia(d: THREE.Vector3, g: number): THREE.Vector3 {
  let a = 0.02, b = 0.16;
  const p = V(0, 0, 0);
  for (let i = 0; i < 14; i++) {
    const m = (a + b) / 2, [, z, an, fo] = corte(p.copy(CENTRO).addScaledVector(d, m).y) as [number, number, number, number];
    if (p.y > ARRIBA || p.y < ABAJO || (p.x / an) ** 2 + ((p.z - z) / fo) ** 2 > 1) b = m; else a = m;
  }
  return p.copy(CENTRO).addScaledVector(d, (a + b) / 2 + g);
}

interface Forma {
  /** Medio ancho y alto en lo más gordo. */
  ancho: number;
  alto: number;
  /** Ancho en la raíz y en la punta, de 0 a 1. */
  raiz?: number;
  punta?: number;
  tono: number;
  tramos?: number;
  /** De dónde sale: el mechón mira hacia afuera de ese punto. Si no, del eje de la cabeza. */
  centro?: THREE.Vector3;
  /** Sin el surco: la mitad de caras. */
  simple?: boolean;
}
const PERFIL = { x: [-1, -0.55, 0, 0.55, 1], alto: [-0.55, 0.75, 0.62, 0.8, -0.55], luz: [0.66, 1.08, 0.86, 1, 0.66] }, SIMPLE = { x: [-1, 0, 1], alto: [-0.55, 0.85, -0.55], luz: [0.6, 1.08, 0.68] };
const PELO = 'pelo';
/** Si es pelo, y no un sombrero o un adorno: brilla distinto. */
export const esPelo = (g: G): boolean => !!g.userData[PELO];

/** Junta muchos mechones en una sola pieza. */
class Madeja {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  constructor(private color: THREE.Color) {}
  /** Una cinta abombada que pasa por esos puntos, nace angosta y termina en punta. */
  mechon(puntos: THREE.Vector3[], f: Forma): this {
    const { pos, col, idx, color } = this, { x: xs, alto, luz } = f.simple ? SIMPLE : PERFIL, m = xs.length, desde = pos.length / 3, tramos = puntos.length - 1, { raiz = 0.45, punta = 0 } = f, t = V(0, 0, 0), n = V(0, 0, 0), b = V(0, 0, 0), q = V(0, 0, 0);
    puntos.forEach((p, i) => {
      const u = i / tramos;
      t.copy(puntos[Math.min(tramos, i + 1)]!).sub(puntos[Math.max(0, i - 1)]!).normalize();
      n.copy(p).sub(f.centro ?? q.set(0, p.y - 0.015, -0.006));
      n.addScaledVector(t, -n.dot(t)).normalize();
      b.crossVectors(t, n);
      const k = mezcla(raiz, 1, Math.min(1, u * 3.2) ** 0.7) * mezcla(punta, 1, Math.min(1, ((1 - u) / 0.62) ** 0.8)), an = f.ancho * k, al = f.alto * Math.min(1, k * 1.15);
      for (let j = 0; j < m; j++) {
        q.copy(p).addScaledVector(b, xs[j]! * an).addScaledVector(n, al * alto[j]!);
        pos.push(q.x, q.y, q.z);
        // Raíz oscura, punta clara, y sombra en los bordes y en el surco.
        const l = f.tono * mezcla(0.78, 1.14, u) * luz[j]!;
        col.push(color.r * l, color.g * l, color.b * l);
        if (i < tramos && j < m - 1) { const a = desde + i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
      }
    });
    return this;
  }
  /** Lo mismo, por una curva que pasa por pocos puntos. */
  curva(camino: THREE.Vector3[], f: Forma): this { return this.mechon(new THREE.CatmullRomCurve3(camino).getPoints(f.tramos ?? 7), f); }
  pieza(...mas: G[]): G {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const s = mas.length ? unir(g.toNonIndexed(), ...mas) : g.toNonIndexed();
    s.userData[PELO] = true;
    return s;
  }
}
/** Lo de abajo de los mechones, pegado al cuero: tapa los huecos. `borde` es hasta dónde baja. */
function base(borde: (a: number) => number, color: THREE.Color, grueso: number): G {
  const g = paño(9, 44, (u, v) => { const a = (v - 0.5) * Math.PI * 2, y = mezcla(ARRIBA, borde(a), u ** 1.6), p = sobre(a, y, grueso * Math.min(1, (1 - u) * 5 + 0.34)); return [p.x, p.y, p.z]; });
  return liso(g, color);
}
function liso(g: G, color: THREE.Color): G {
  const s = g.index ? g.toNonIndexed() : g, l = new Float32Array(s.getAttribute('position').count * 3);
  for (let i = 0; i < l.length; i += 3) color.toArray(l, i);
  s.setAttribute('color', new THREE.BufferAttribute(l, 3));
  s.deleteAttribute('uv');
  return s;
}

/** Pelo recogido en un rodete, con flequillo de costado y mechones que se escapan. */
export function rodete(pelo: string, fino = true): G[] {
  const c = new THREE.Color(pelo), hondo = c.clone().multiplyScalar(0.5), l: G[] = [], m = new Madeja(c), simple = !fino, RODETE = V(0, 0.27, -0.062), R = 0.04;
  // Dónde nace: baja en las sienes, pasa por encima de la oreja y termina en la nuca.
  const nace = (a0: number) => { const a = Math.abs(a0); return 0.19 - 0.052 * paso(0.35, 1.25, a) + 0.004 * paso(1.25, 1.5, a) - 0.095 * paso(1.72, 2.25, a) + 0.0022 * Math.sin(a0 * 23) + 0.0016 * Math.sin(a0 * 41 + 1); };
  l.push(base(nace, hondo, 0.005));
  // De todo el borde hacia el rodete, siguiendo la cabeza. Dos capas: la de arriba tapa las uniones.
  const llega = V(0, 0.262, -0.052).sub(CENTRO).normalize();
  for (let capa = 0; capa < 2; capa++) {
    const n = Math.round((capa ? 21 : 30) * (fino ? 1 : 0.66)), gordo = fino ? 1 : 1.45;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * capa) / n - 0.5) * Math.PI * 2 + (azar(i, capa) - 0.5) * 0.09, y = nace(a) + (capa ? 0.014 + azar(i, 5) * 0.022 : -0.001 + azar(i, 4) * 0.004), de = sobre(a, y, 0).sub(CENTRO).normalize(), tuerce = (azar(i, 7) - 0.5) * 0.16;
      const camino = [0, 0.16, 0.38, 0.62, 0.84, 1].map((t) => hacia(de.clone().lerp(llega, t).applyAxisAngle(V(0, 1, 0), tuerce * Math.sin(t * Math.PI)).normalize(), mezcla(0.0015, 0.0055 + capa * 0.0035, Math.min(1, t * 4)) + 0.004 * Math.sin(Math.PI * t)));
      m.curva(camino, { ancho: (capa ? 0.0115 : 0.0125) * gordo, alto: 0.0052, raiz: 0.55, punta: 0.45, tono: 0.84 + azar(i, 9 + capa) * 0.34, tramos: fino ? 7 : 5, simple });
    }
  }
  // Flequillo: de la raya, a un costado, cruza la frente y se mete detrás de la oreja.
  const cruza = (lado: number, i: number, n: number) => {
    const t = i / Math.max(1, n - 1), sube = (1 - t) * 0.022, ruido = (azar(i, 21 + lado) - 0.5) * 0.006;
    const pasos: [a: number, y: number, g: number][] = lado < 0
      ? [[0.26 - t * 0.05, 0.236 - t * 0.012, 0.006], [0.02, 0.216 - t * 0.012 + sube * 0.4, 0.014], [-0.42, 0.183 + sube + ruido, 0.0165], [-0.86, 0.163 + sube + ruido, 0.0145], [-1.22, 0.148 + sube, 0.012], [-1.56, 0.144 + sube * 0.8, 0.0125], [-1.95, 0.15 + sube, 0.008]]
      : [[0.3 + t * 0.03, 0.236 - t * 0.01, 0.006], [0.52, 0.211 + sube * 0.5, 0.0135], [0.84, 0.178 + sube + ruido, 0.0145], [1.18, 0.154 + sube, 0.012], [1.55, 0.146 + sube * 0.8, 0.0125], [1.95, 0.15 + sube, 0.008]];
    m.curva(pasos.map(([a, y, g]) => sobre(a, y, g)), { ancho: fino ? 0.0095 : 0.0135, alto: 0.006, raiz: 0.35, punta: 0.15, tono: 0.9 + azar(i, 23 + lado) * 0.3, tramos: fino ? 11 : 8, simple });
  };
  const [izq, der] = fino ? [6, 4] : [4, 3];
  for (let i = 0; i < izq; i++) cruza(-1, i, izq);
  for (let i = 0; i < der; i++) cruza(1, i, der);
  // Los que se sueltan: junto a la cara y en la nuca.
  const suelto = (pasos: [number, number, number][], ancho: number, i: number) => m.curva(pasos.map(([a, y, g]) => sobre(a, y, g)), { ancho, alto: ancho * 0.55, raiz: 0.5, tono: 0.95 + azar(i, 31) * 0.25, tramos: fino ? 10 : 6, simple });
  suelto([[-1.1, 0.165, 0.012], [-1.17, 0.135, 0.0135], [-1.12, 0.1, 0.0115], [-1.2, 0.068, 0.0145], [-1.1, 0.04, 0.021]], 0.0052, 1);
  suelto([[-1.2, 0.16, 0.011], [-1.27, 0.128, 0.0125], [-1.21, 0.1, 0.012], [-1.29, 0.076, 0.018]], 0.0034, 2);
  suelto([[1.08, 0.168, 0.012], [1.16, 0.137, 0.0135], [1.1, 0.108, 0.011], [1.19, 0.08, 0.0145], [1.13, 0.056, 0.02]], 0.0048, 3);
  for (let i = 0; i < 5; i++) { const a = 2.45 + i * 0.36, k = azar(i, 33); suelto([[a, 0.062, 0.005], [a + 0.04, 0.038, 0.008], [a - 0.05, 0.012 - k * 0.012, 0.006 + k * 0.01]], 0.0042, 4 + i); }

  // El rodete: mechones enroscados que suben alrededor de un centro oscuro.
  l.push(liso(new THREE.SphereGeometry(R * 0.86, 12, 9).translate(RODETE.x, RODETE.y, RODETE.z), hondo));
  for (let i = 0, n = fino ? 10 : 8; i < n; i++) {
    const gira = (i / n) * Math.PI * 2 + azar(i, 41) * 0.3, abre = 0.92 + azar(i, 42) * 0.18, camino = Array.from({ length: 7 }, (_, k) => {
      const t = k / 6, f = gira + t * 2.9, alto = mezcla(-0.85, 1.25, t), r = R * abre * (1 + 0.05 * Math.sin(t * 9 + i));
      return V(RODETE.x + Math.cos(alto) * Math.cos(f) * r * 1.08, RODETE.y + Math.sin(alto) * r * 0.9, RODETE.z + Math.cos(alto) * Math.sin(f) * r);
    });
    m.curva(camino, { ancho: fino ? 0.0128 : 0.0158, alto: 0.0072, raiz: 0.6, punta: 0.25, tono: 0.86 + azar(i, 43) * 0.34, tramos: fino ? 10 : 8, centro: RODETE, simple });
  }
  // Puntas que se escapan del rodete.
  if (fino) for (const [f, y, i] of [[0.5, 0.6, 0], [2.4, 0.9, 1], [4.1, 0.3, 2]] as const) {
    const d = V(Math.cos(f), y, Math.sin(f)).normalize(), p = (k: number, cae: number) => RODETE.clone().addScaledVector(d, R * k).add(V(-d.z * cae, -cae * 0.5, d.x * cae));
    m.curva([p(0.8, 0), p(1.2, 0.006), p(1.5, 0.018)], { ancho: 0.0036, alto: 0.002, tono: 1.05 + i * 0.05, tramos: 6, centro: RODETE });
  }
  return [m.pieza(...l)];
}

/** Pelo blanco que asoma del gorro, barba tupida en capas y bigote. */
export function canoso(pelo: string, fino = true): G[] {
  const c = new THREE.Color(pelo), hondo = c.clone().multiplyScalar(0.55), l: G[] = [], m = new Madeja(c), simple = !fino, tramos = fino ? 7 : 5;
  // Nada por encima del borde del gorro: ahí no se ve.
  const cuero = (a0: number) => { const a = Math.abs(a0); return 0.17 - 0.035 * paso(0.9, 1.2, a) + 0.002 * Math.sin(a0 * 19) - 0.095 * paso(1.75, 2.2, a); };
  l.push(liso(paño(5, 40, (u, v) => { const a = (v - 0.5) * Math.PI * 2, p = sobre(a, mezcla(0.176, Math.min(0.172, cuero(a)), u), 0.004); return [p.x, p.y, p.z]; }), hondo));
  for (const lado of [-1, 1]) {
    // Patillas, que bajan hasta la barba.
    for (let i = 0; i < 6; i++) { const a = 0.98 + i * 0.075, k = azar(i, 51 + lado), onda = 0.05 * (k - 0.5); m.curva([sobre(lado * a, 0.176, 0.006), sobre(lado * (a + 0.04 + onda), 0.145, 0.0095), sobre(lado * (a + 0.02 - onda), 0.112, 0.0085), sobre(lado * (a - 0.02), 0.07 + k * 0.012, 0.0115)], { ancho: 0.0072, alto: 0.0048, raiz: 0.7, tono: 0.86 + k * 0.18, tramos, simple }); }
    // Por encima de la oreja y hacia atrás.
    for (let i = 0; i < 4; i++) { const k = azar(i, 53 + lado), y = 0.168 - i * 0.008; m.curva([sobre(lado * 1.22, y + 0.004, 0.006), sobre(lado * 1.5, y - 0.004, 0.012), sobre(lado * 1.8, y - 0.016, 0.0135), sobre(lado * 2.05, y - 0.045 - k * 0.012, 0.012)], { ancho: 0.0085, alto: 0.005, raiz: 0.6, tono: 0.86 + k * 0.18, tramos, simple }); }
  }
  // Atrás, dos capas largas con las puntas hacia afuera, hasta la bufanda.
  for (let capa = 0; capa < 2; capa++) for (let i = 0; i < 13; i++) {
    const a = 1.86 + ((i + capa * 0.5) / 13) * (Math.PI * 2 - 3.72), k = azar(i, 55 + capa), fin = 0.034 + k * 0.016 + capa * 0.024, onda = (azar(i, 57 + capa) - 0.5) * 0.12;
    m.curva([sobre(a, 0.176, 0.006 + capa * 0.003), sobre(a + onda * 0.4, 0.14, 0.01 + capa * 0.004), sobre(a - onda, mezcla(0.14, fin, 0.6), 0.012 + capa * 0.005), sobre(a + onda, fin, 0.021 + capa * 0.005 + k * 0.006)], { ancho: 0.0125, alto: 0.0058, raiz: 0.75, tono: 0.84 + azar(i, 59 + capa) * 0.2, tramos, simple });
  }

  // Barba. `a` recorre la mandíbula; `baja`, de 0 en el borde de arriba a 1 en la punta.
  const orilla = (a: number) => 0.08 - 0.056 * Math.exp(-((a / 0.4) ** 2)) + 0.012 * paso(0.85, 1.3, Math.abs(a));
  const largo = (a: number) => 0.098 * Math.exp(-((a / 0.62) ** 2)) + 0.036;
  const barba = (a: number, baja: number, g: number) => {
    const y = orilla(a) - baja * (orilla(a) - 0.004 + largo(a)), cae = Math.max(0, 0.012 - y), p = sobre(a, Math.max(0.012, y), g);
    // Bajo el mentón cuelga: se junta al medio y va hacia adelante.
    return V(p.x * (1 - Math.min(0.62, cae * 5.6)), y, p.z + cae * 0.12);
  };
  l.push(liso(paño(8, 26, (u, v) => { const a = (v - 0.5) * 2.86, p = barba(a, u * 0.86, 0.002 + 0.009 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05))); return [p.x, p.y, p.z]; }), hondo));
  // De abajo hacia arriba, así cada capa cae sobre la anterior.
  for (const [capa, n, de, a0, g] of [[0, 17, 0.5, 1.0, 0.009], [1, 19, 0.24, 1.3, 0.012], [2, 23, 0, 1.42, 0.0105]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2 * a0 + (azar(i, 61 + capa) - 0.5) * 0.05, k = azar(i, 63 + capa), hasta = de + mezcla(0.46, 0.56, k), onda = (azar(i, 65 + capa) - 0.5) * 0.13;
    const camino = [0, 0.25, 0.55, 0.8, 1].map((t) => barba(a + onda * Math.sin(t * 4.4) * (0.3 + t), mezcla(de, Math.min(1.06, hasta), t), mezcla(capa === 2 ? 0.001 : 0.007, g, Math.min(1, t * 3)) + 0.004 * Math.sin(t * Math.PI) * k));
    m.curva(camino, { ancho: mezcla(0.0098, 0.0125, k), alto: 0.0062, raiz: capa === 2 ? 0.4 : 0.7, punta: 0.04, tono: 0.84 + azar(i, 67 + capa) * 0.2, tramos, simple });
  }
  // Bigote: sale de abajo de la nariz y se curva hacia los costados.
  for (const lado of [-1, 1]) for (let i = 0; i < 7; i++) {
    const t = i / 6, k = azar(i, 71 + lado), x = (a: number) => lado * a;
    const camino = [sobre(x(0.02 + t * 0.09), 0.0615 - t * 0.001, 0.007), sobre(x(0.17 + t * 0.1), 0.0585 + t * 0.003, 0.0135 - t * 0.002), sobre(x(0.34 + t * 0.08), 0.0485 + t * 0.006, 0.013 - t * 0.001), sobre(x(0.47 + t * 0.09), 0.036 + t * 0.009 + k * 0.003, 0.0135), sobre(x(0.55 + t * 0.1), 0.0315 + t * 0.013 + k * 0.004, 0.0165)];
    m.curva(camino, { ancho: 0.0052, alto: 0.0044, raiz: 0.6, tono: 0.9 + k * 0.16, tramos, simple });
  }
  return [m.pieza(...l)];
}

/* ---- Los cortes de todos los demás, en piezas livianas ---- */
const vuelta = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Donde apoya el pelo a esa altura, sobre `CABEZA`: por debajo de la mandíbula cae y se abre, y las orejas quedan tapadas. */
const caida = (a: number, y: number, grueso: number, g = 0) => {
  const [, z, an, fo] = lisa(Math.max(0.09, y)), cae = Math.max(0, 0.09 - y), oreja = 0.016 * Math.exp(-(((vuelta(a) - 1.72) / 0.42) ** 2) - ((y - 0.11) / 0.046) ** 2), sube = Math.max(0, Math.min(1, (y - 0.19) / 0.062)), q = (grueso + g) * (1 - 0.45 * sube) + cae * (0.12 + 0.1 * paso(1.9, 2.9, vuelta(a))) + oreja;
  return V(Math.sin(a) * (an + q), y + (grueso + g) * Math.max(0, Math.min(1, (y - 0.13) / 0.1)), z + Math.cos(a) * (fo + q));
};
/** Un número propio de cada color, para que no se peinen todos para el mismo lado. */
const deColor = (c: string) => [...c].reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 997, 7);
const fondo = (borde: (a: number) => number, grueso: number, color: THREE.Color): G => liso(paño(9, 30, (u, v) => { const a = (v - 0.5) * Math.PI * 2, p = caida(a, mezcla(ARRIBA, borde(a) + 0.004, u ** 1.7), grueso * 0.55 * Math.min(1, u * 5, (1 - u) * 6 + 0.25)); return u ? [p.x, p.y, p.z] : [0, p.y + 0.002, -0.012]; }), color);

/** Pelo que nace en la coronilla y cae hasta `borde(ángulo)`, con 0 adelante y π en la nuca. */
export function melena(pelo: string, borde: (a: number) => number, grueso: number, fino = false): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), s = deColor(pelo), lado = s % 2 ? 1 : -1, raya = lado * (0.25 + (s % 5) * 0.08), tramos = fino ? 9 : 7;
  // El flequillo se abre en la raya y baja hacia los costados.
  const nace = (a: number) => borde(vuelta(a)) + 0.017 * Math.exp(-(((a - raya) / 0.34) ** 2));
  for (let capa = 0; capa < 2; capa++) for (let i = 0, n = Math.round((capa ? 20 : 28) * (fino ? 1.3 : 1)); i < n; i++) {
    const k = azar(i, 81 + capa), a0 = ((i + 0.5 * capa) / n - 0.5) * Math.PI * 2 + (azar(i, 83 + capa) - 0.5) * 0.12, v = vuelta(a0), adelante = 1 - paso(0.7, 1.5, v), final = a0 - lado * adelante * 0.16, largo = ARRIBA - nace(final), onda = (azar(i, 85 + capa) - 0.5) * 0.16 * Math.min(1, largo * 5);
    // Las puntas, desparejas; las de adelante no llegan a las cejas.
    const fin = nace(final) + (capa ? largo * (0.05 + 0.2 * k) * (1 - adelante * 0.6) : (0.4 - k) * 0.035 * Math.min(1, largo * 3) * (1 - adelante * 0.75)), puntos: THREE.Vector3[] = [];
    for (let j = 0; j <= tramos; j++) {
      const t = j / tramos, a = a0 + (raya - a0) * 0.6 * adelante * (1 - t) ** 2 - lado * adelante * 0.16 * t * t + onda * Math.sin(t * 5 + i) * t;
      puntos.push(caida(a, mezcla(ARRIBA, fin, t ** 1.55), grueso * (0.45 + capa * 0.2) * Math.min(1, 0.3 + t * 4), t > 0.85 && fin < 0.13 ? (t - 0.85) * 0.02 : 0));
    }
    m.mechon(puntos, { ancho: ((0.27 + Math.max(0, 0.09 - fin) * 0.35) / n) * (capa ? 1.35 : 1.5), alto: Math.min(0.0055, grueso * 0.36), raiz: 0.16, tono: 0.8 + azar(i, 87 + capa) * 0.42, simple: !fino });
  }
  return m.pieza(fondo(nace, grueso, c.clone().multiplyScalar(0.5)));
}
/** Un rodete de mechones enroscados. */
export function moño(pelo: string, en: readonly [number, number, number], r: number, tam: readonly [number, number, number] = [1, 0.86, 1]): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), o = V(...en), n = 8;
  for (let i = 0; i < n; i++) {
    const gira = (i / n) * Math.PI * 2 + azar(i, 91) * 0.3;
    m.mechon(Array.from({ length: 9 }, (_, j) => { const t = j / 8, f = gira + t * 2.8, alto = mezcla(-0.95, 1.3, t), q = r * (0.93 + 0.04 * Math.sin(t * 9 + i)); return V(o.x + Math.cos(alto) * Math.cos(f) * q * tam[0], o.y + Math.sin(alto) * q * tam[1], o.z + Math.cos(alto) * Math.sin(f) * q * tam[2]); }), { ancho: r * 0.38, alto: r * 0.17, raiz: 0.6, punta: 0.25, tono: 0.84 + azar(i, 93) * 0.36, centro: o, simple: true });
  }
  return m.pieza(liso(new THREE.SphereGeometry(r * 0.88, 10, 7).scale(...tam).translate(...en), c.clone().multiplyScalar(0.5)));
}
/** Una trenza que sigue esos puntos: gajos que se cruzan de un lado al otro. `r` es el grueso en cada uno. */
function trenzada(puntos: THREE.Vector3[], r: (i: number) => number, pelo: string, afuera?: (p: THREE.Vector3) => THREE.Vector3): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), t = V(0, 0, 0), n = V(0, 0, 0), b = V(0, 0, 0);
  puntos.forEach((p, i) => {
    t.copy(puntos[Math.min(puntos.length - 1, i + 1)]!).sub(puntos[Math.max(0, i - 1)]!).normalize();
    if (afuera) n.copy(afuera(p)); else n.set(p.x * 3, 0, 0.1);
    n.addScaledVector(t, -n.dot(t)).normalize();
    b.crossVectors(t, n);
    const q = r(i), paso1 = (x: number, y: number, z: number) => p.clone().addScaledVector(b, x * q).addScaledVector(t, y * q).addScaledVector(n, z * q);
    // Por adelante y por atrás, así se ve bien de los dos lados.
    for (const k of [-1, 1]) for (const z of [1, -1]) m.mechon([paso1(k * 0.75, -0.9, 0.1 * z), paso1(k * 0.95, -0.15, 0.35 * z), paso1(k * 0.6, 0.6, 0.62 * z), paso1(-k * 0.1, 1.25, 0.45 * z)], { ancho: q * 0.62, alto: q * 0.4, raiz: 0.7, punta: 0.3, tono: 0.86 + azar(i, 95 + k) * 0.3, centro: p, simple: true });
  });
  // La punta suelta, abajo de la atadura.
  const fin = puntos.at(-1)!, q = r(puntos.length - 1);
  for (const x of [-0.5, 0, 0.5]) m.mechon([0, 1.2, 2.6].map((y) => fin.clone().addScaledVector(t, y * q).addScaledVector(b, x * y * q * 0.5)), { ancho: q * 0.5, alto: q * 0.3, tono: 1.05, simple: true });
  return m.pieza(piel(miembro(puntos.map((p, i): [number, number, number, number] => [p.x, p.y, p.z, r(i) * 0.62]), 6, puntos.length * 2), `#${c.clone().multiplyScalar(0.55).getHexString()}`, 0));
}
/** Cae por delante del hombro, a esa distancia del medio. */
export const trenza = (x: number, largo: number, pelo: string): G[] => [trenzada(Array.from({ length: largo }, (_, i) => V(x + Math.sin(i * 1.6) * 0.002, 0.06 - i * 0.029, 0.05 + Math.min(i, 3) * 0.022 + (i > 3 ? 0.012 : 0))), (i) => 0.021 - i * 0.0011, pelo)];
/** Dos, de atrás de las orejas al pecho, con su atadura. */
export const trenzasLargas = (pelo: string): G[] => [1, -1].map((k) => {
  const camino = new THREE.CatmullRomCurve3([[0.074, 0.075, -0.035], [0.094, 0.005, -0.012], [0.104, -0.045, 0.04], [0.1, -0.095, 0.1], [0.092, -0.17, 0.142], [0.086, -0.25, 0.15]].map(([x, y, z]) => V(x! * k, y!, z!)));
  return trenzada(Array.from({ length: 14 }, (_, i) => camino.getPointAt(i / 13)), (i) => 0.02 - i * 0.0006, pelo);
});
/** Una sola, de la nuca a media espalda. */
export const espiga = (pelo: string): G => trenzada(Array.from({ length: 11 }, (_, i) => V(Math.sin(i * 1.5) * 0.002, 0.085 - i * 0.029, -0.112 - Math.min(i, 4) * 0.012 - Math.max(0, i - 4) * 0.003)), (i) => 0.024 - i * 0.0011, pelo);
/** Una trenza que da la vuelta a la cabeza, como una corona. */
export const coronaTrenzada = (pelo: string): G => trenzada(Array.from({ length: 25 }, (_, i) => { const a = Math.PI + (i / 24) * Math.PI * 2, c = Math.cos(a); return sobre(a, 0.2 - (1 - c) * 0.012, 0.012); }), () => 0.0165, pelo, (p) => V(p.x, 0.03, p.z + 0.006));
/** Dos atadas a los costados, que rebotan. */
export function coletas(pelo: string, alto = 0.15): G {
  const m = new Madeja(new THREE.Color(pelo));
  for (const k of [-1, 1]) for (let i = 0; i < 11; i++) {
    const f = (i / 11) * Math.PI * 2, q = azar(i, 131 + k), x = Math.cos(f), z = Math.sin(f), d = i % 2 ? 0.65 : 1;
    m.curva([V(k * 0.086, alto + x * 0.006, -0.045 + z * 0.008), V(k * (0.112 + x * 0.008), alto + 0.012 + x * 0.012, -0.05 + z * 0.016), V(k * (0.135 + x * 0.024 * d), alto - 0.055, -0.048 + z * 0.026 * d), V(k * (0.128 + x * 0.02 * d), alto - 0.125, -0.036 + z * 0.02 * d), V(k * 0.12, alto - 0.18 - q * 0.03, -0.022 + z * 0.006)], { ancho: 0.0115, alto: 0.0055, raiz: 0.55, tono: 0.82 + q * 0.4, tramos: 8, centro: V(k * 0.125, alto - 0.06, -0.045), simple: true });
  }
  return m.pieza();
}
/** Corto a los costados y peinado hacia arriba adelante. */
export function jopo(pelo: string): G[] {
  const m = new Madeja(new THREE.Color(pelo));
  for (let fila = 0; fila < 3; fila++) for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5 * (fila % 2)) / 10 - 0.5) * 1.75, k = azar(i, 133 + fila), y = 0.186 - Math.abs(a) * 0.012 + fila * 0.018, alto = 0.024 - fila * 0.004 - Math.abs(a) * 0.009 + k * 0.006;
    m.curva([sobre(a, y, 0.002), sobre(a * 0.97, y + 0.02, alto), sobre(a * 0.9, Math.min(0.247, y + 0.05), alto + 0.008), V(Math.sin(a) * 0.055, 0.268 + alto * 0.5, 0.012 - fila * 0.012), V(Math.sin(a) * 0.045, 0.262, -0.052 - fila * 0.01 - k * 0.012)], { ancho: 0.0135, alto: 0.006, raiz: 0.55, punta: 0.1, tono: 0.84 + k * 0.38, tramos: 8, simple: true });
  }
  return [melena(pelo, (a) => 0.196 - 0.108 * paso(0.95, 1.7, a) - 0.066 * paso(1.9, 2.7, a), 0.008), m.pieza()];
}
/** Sólo por los costados y atrás: arriba no le queda nada. */
export function calva(pelo: string): G {
  const m = new Madeja(new THREE.Color(pelo));
  for (let capa = 0; capa < 2; capa++) for (let i = 0; i < 25; i++) {
    const a = 1.22 + ((i + capa * 0.5) / 25) * (Math.PI * 2 - 2.44), k = azar(i, 135 + capa), y = 0.172 - capa * 0.024 + k * 0.01, fin = mezcla(0.088, 0.038, paso(1.4, 2.4, vuelta(a))) + k * 0.012;
    m.curva([caida(a, y, 0.002), caida(a + 0.03, mezcla(y, fin, 0.35), 0.0085 + capa * 0.003), caida(a - 0.02, mezcla(y, fin, 0.7), 0.0095 + capa * 0.003), caida(a, fin, 0.008, k * 0.006)], { ancho: 0.0125, alto: 0.005, raiz: 0.5, tono: 0.84 + k * 0.34, tramos: 5, simple: true });
  }
  return m.pieza();
}
/** Atada arriba y suelta hasta la nuca. */
export function cola(pelo: string): G {
  const m = new Madeja(new THREE.Color(pelo));
  for (let i = 0; i < 16; i++) {
    const f = (i / 16) * Math.PI * 2, k = azar(i, 97), x = Math.cos(f), z = Math.sin(f), adentro = i % 2 ? 0.7 : 1;
    m.curva([V(x * 0.01, 0.185 + z * 0.01, -0.094), V(x * 0.022, 0.18 + z * 0.018, -0.128), V(x * 0.028 * adentro, 0.1, -0.15 - z * 0.024 * adentro), V(x * 0.024 * adentro, 0.015, -0.142 - z * 0.02 * adentro), V(x * 0.012, -0.055 - k * 0.045, -0.13 - z * 0.01)], { ancho: 0.0105, alto: 0.0055, raiz: 0.6, tono: 0.82 + k * 0.4, tramos: 9, centro: V(0, 0.06, -0.142), simple: true });
  }
  return m.pieza();
}
/** Mechones parados, de la frente a la nuca. */
export function cresta(pelo: string): G {
  const m = new Madeja(new THREE.Color(pelo));
  for (let i = 0; i < 63; i++) {
    const fila = Math.floor(i / 3), t = -0.98 + fila * 0.148, x = ((i % 3) - 1) * 0.011, k = azar(i, 99), alto = (0.03 + 0.05 * Math.sin(Math.PI * (0.18 + (fila / 20) * 0.7))) * (0.85 + k * 0.35), s = Math.sin(t), c = Math.cos(t), pie = V(x, 0.145 + c * 0.1, -0.008 - s * 0.092);
    m.mechon([0, 0.35, 0.7, 1].map((u) => pie.clone().add(V(x * u * 0.7 + (k - 0.5) * 0.012 * u, c * alto * u, -s * alto * u - u * u * 0.018))), { ancho: 0.0125, alto: 0.006, raiz: 0.85, tono: 0.82 + k * 0.4, centro: V(-x * 3, pie.y, pie.z), simple: true });
  }
  return m.pieza();
}
/** Rulos en caracol por toda la cabeza. Debajo de un sombrero, sólo asoman por los costados. */
export function rizos(pelo: string, borde: (a: number) => number, grueso: number, { tapado = false, fino = false } = {}): G[] {
  const c = new THREE.Color(pelo), m = new Madeja(c), n = fino ? 190 : 120, techo = tapado ? 0.16 : 0.251, piso = borde(Math.PI) + 0.006, vueltas = fino ? 12 : 9;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, y = piso + ((techo - piso) * (i + 0.5)) / n, k = azar(i, 101);
    if (y < borde(vuelta(a)) + 0.006) continue;
    const p = caida(a, y, grueso * 0.55, k * 0.005), afuera = p.clone().sub(CENTRO).normalize(), x = V(0, 1, 0).cross(afuera).normalize(), z = afuera.clone().cross(x), gira = k * 6.28, r = (0.0165 + azar(i, 103) * 0.006) * (fino ? 0.92 : 1.08), sentido = i % 2 ? 1 : -1;
    m.mechon(Array.from({ length: vueltas + 1 }, (_, j) => { const t = j / vueltas, f = gira + sentido * t * 7.6, q = r * (1 - t * 0.78); return p.clone().addScaledVector(x, Math.cos(f) * q).addScaledVector(z, Math.sin(f) * q).addScaledVector(afuera, t * 0.008); }), { ancho: r * 0.36, alto: 0.0065, raiz: 0.55, punta: 0.55, tono: 0.84 + azar(i, 105) * 0.45, centro: CENTRO, simple: true });
  }
  return [m.pieza(fondo((a) => borde(vuelta(a)), grueso * 1.3, c.clone().multiplyScalar(0.55)))];
}

/** Desde dónde sale la barba: deja libre la boca y sube hacia las patillas. */
const orilla = (a: number) => 0.078 - Math.max(0, 1 - Math.abs(a) * 1.6) * 0.05 + 0.012 * paso(0.95, 1.35, Math.abs(a));
/** Barba en capas, hasta `largo` por debajo del mentón, con bigote si es tupida. */
export function barba(pelo: string, largo: number): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), hasta = (a: number) => -0.004 - largo * Math.exp(-((a / 0.62) ** 2)) + 0.03 * paso(0.7, 1.4, Math.abs(a));
  const en = (a: number, baja: number, g: number) => { const y = mezcla(orilla(a), hasta(a), baja), cae = Math.max(0, 0.012 - y), h = Math.max(0.012, y), [, z, an, fo] = lisa(h); return V(Math.sin(a) * (an + g) * (1 - Math.min(0.6, cae * 5.4)), y, z + Math.cos(a) * (fo + g) + cae * 0.14); };
  for (const [capa, n, de, a0, g] of [[0, 13, 0.45, 1.05, 0.012], [1, 15, 0.2, 1.3, 0.015], [2, 17, 0, 1.45, 0.013]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2 * a0 + (azar(i, 111 + capa) - 0.5) * 0.06, k = azar(i, 113 + capa), onda = (azar(i, 115 + capa) - 0.5) * 0.14, fin = Math.min(1.06, de + 0.5 + k * 0.12);
    m.mechon([0, 0.2, 0.42, 0.64, 0.84, 1].map((t) => en(a + onda * Math.sin(t * 4.4) * (0.3 + t), mezcla(de, fin, t), mezcla(capa === 2 ? 0.003 : 0.009, g, Math.min(1, t * 3)))), { ancho: 0.0135 + k * 0.003, alto: 0.0065, raiz: capa === 2 ? 0.45 : 0.7, punta: 0.04, tono: 0.82 + azar(i, 117 + capa) * 0.34, simple: true });
  }
  if (largo >= 0.05) bigote(m);
  return m.pieza(liso(paño(7, 22, (u, v) => { const p = en((v - 0.5) * 2.86, u * 0.84, 0.002 + 0.009 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05))); return [p.x, p.y, p.z]; }), c.clone().multiplyScalar(0.55)));
}
/** Sale de abajo de la nariz y se curva hacia los costados. */
function bigote(m: Madeja): void {
  for (const lado of [-1, 1]) for (let i = 0; i < 4; i++) {
    const t = i / 3, k = azar(i, 119 + lado), p = (a: number, y: number, g: number) => { const [, z, an, fo] = lisa(y); return V(Math.sin(a * lado) * (an + g), y, z + Math.cos(a) * (fo + g)); };
    m.curva([p(0.03 + t * 0.08, 0.0605, 0.004), p(0.18 + t * 0.09, 0.058 + t * 0.003, 0.0085), p(0.35 + t * 0.07, 0.048 + t * 0.006, 0.0095), p(0.5 + t * 0.09, 0.034 + t * 0.011 + k * 0.003, 0.0125)], { ancho: 0.0066, alto: 0.0045, raiz: 0.6, tono: 0.9 + k * 0.25, tramos: 5, simple: true });
  }
}
/** Al ras: mechones cortos que siguen la mandíbula y rodean la boca. */
export function barbita(pelo: string): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), arriba = (a: number) => 0.03 + Math.min(1, Math.abs(a) / 0.45) ** 2 * 0.035 + Math.max(0, Math.abs(a) - 0.9) * 0.06, en = (a: number, u: number, g: number) => { const y = mezcla(arriba(a), -0.002, u), h = Math.max(0.004, y), [, z, an, fo] = lisa(h); return V(Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)); };
  for (const [capa, n] of [[0, 23], [1, 25]] as const) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * 2.9, k = azar(i, 121 + capa), de = capa ? 0 : 0.42; m.mechon([0, 0.35, 0.7, 1].map((t) => en(a + (k - 0.5) * 0.1 * t, de + t * (0.54 + k * 0.1), 0.0015 + 0.0045 * Math.min(1, t * 2.5))), { ancho: 0.0085, alto: 0.0032, raiz: 0.5, tono: 0.84 + k * 0.32, simple: true }); }
  bigote(m);
  return m.pieza(liso(paño(5, 28, (u, v) => { const p = en((v - 0.5) * 2.9, u, 0.0035 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.12))); return [p.x, p.y, p.z]; }), c.clone().multiplyScalar(0.6)));
}

/** Corto y con volumen: mechones gruesos, peinados hacia un costado y con las puntas para afuera. */
export function despeinado(pelo: string): G[] {
  const c = new THREE.Color(pelo), m = new Madeja(c), lado = deColor(pelo) % 2 ? 1 : -1, nace = (a0: number) => { const a = Math.abs(a0); return 0.187 - 0.05 * paso(0.6, 1.25, a) - 0.05 * paso(1.85, 2.3, a) - 0.05 * paso(2.3, 2.9, a); };
  const hilera = (n: number, y: (a: number) => number, largo: number, alza: number, corre: number, k0: number): void => { for (let i = 0; i < n; i++) {
    const k = azar(i, k0), a = ((i + 0.5 + (k - 0.5) * 0.5) / n - 0.5) * Math.PI * 2, v = Math.abs(a), adelante = 1 - paso(0.75, 1.45, v), y0 = y(a) + (azar(i, k0 + 1) - 0.5) * 0.008, l = largo * (0.8 + k * 0.45), s = lado * corre * (0.45 + 0.55 * adelante) + (v > 1.2 ? Math.sign(a) * 0.12 : 0), g = alza * (0.75 + k * 0.5);
    // Adelante suben antes de caer; atrás bajan y se abren en la punta.
    m.curva([sobre(a, y0, 0.001), sobre(a + s * 0.25, y0 + 0.012 * adelante - l * 0.2 * (1 - adelante), g * 0.75), sobre(a + s * 0.65, y0 + 0.006 * adelante - l * 0.58, g * (1 + adelante * 0.35)), sobre(a + s, y0 - l * (0.95 - adelante * 0.2), g * (0.85 + 0.55 * (1 - adelante) * k))], { ancho: 0.0165 + k * 0.004, alto: 0.0078, raiz: 0.7, punta: 0.06, tono: 0.84 + azar(i, k0 + 2) * 0.34, tramos: 8 });
  } };
  hilera(17, (a) => nace(a) + 0.03 + 0.012 * paso(1.4, 2.2, Math.abs(a)), 0.044, 0.012, 0.3, 141);
  hilera(15, (a) => 0.212 - 0.012 * paso(1.2, 2, Math.abs(a)), 0.05, 0.02, 0.42, 147);
  hilera(11, () => 0.232, 0.05, 0.026, 0.55, 153);
  hilera(6, () => 0.247, 0.04, 0.03, 0.8, 159);
  // El jopo: cuatro mechones grandes que se levantan sobre la frente.
  for (let i = 0; i < 5; i++) { const a = lado * (-0.62 + i * 0.27), k = azar(i, 163); m.curva([sobre(a, 0.196, 0.003), sobre(a + lado * 0.08, 0.222, 0.026 + k * 0.006), sobre(a + lado * 0.34, 0.226, 0.041 - i * 0.003), sobre(a + lado * 0.66, 0.2 - k * 0.008, 0.034 - i * 0.003)], { ancho: 0.021, alto: 0.0095, raiz: 0.7, punta: 0.06, tono: 0.98 + k * 0.25, tramos: 9 }); }
  return [m.pieza(base(nace, c.clone().multiplyScalar(0.5), 0.0055))];
}
/** Peinado hacia atrás, tirante, hasta donde se ata: `ata` es ese punto. */
export function tirante(pelo: string, ata: readonly [number, number, number]): G {
  const c = new THREE.Color(pelo), m = new Madeja(c), fin = V(...ata), nace = (a0: number) => { const a = Math.abs(a0); return 0.19 - 0.05 * paso(0.4, 1.25, a) - 0.075 * paso(1.75, 2.4, a); };
  for (let capa = 0; capa < 2; capa++) for (let i = 0, n = capa ? 19 : 27; i < n; i++) {
    const a = ((i + 0.5 * capa) / n - 0.5) * Math.PI * 2, k = azar(i, 167 + capa), p0 = sobre(a, nace(a) + capa * 0.004, 0.003), d0 = p0.clone().sub(CENTRO).normalize(), d1 = fin.clone().sub(CENTRO).normalize(), alza = 0.012 + capa * 0.005 + 0.008 * (1 - paso(0.2, 1.1, Math.abs(a)));
    const puntos = Array.from({ length: 9 }, (_, j) => { const t = j / 8; return j === 0 ? p0 : hacia(d0.clone().lerp(d1, t ** 1.1).normalize(), 0.004 + alza * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12))); });
    puntos[8] = fin.clone();
    m.mechon(puntos, { ancho: 0.0155, alto: 0.0062, raiz: 0.7, punta: 0.35, tono: 0.82 + k * 0.36 });
  }
  // Dos mechones que se escapan junto a la cara.
  for (const s of [1, -1]) m.curva([sobre(s * 0.72, 0.186, 0.004), sobre(s * 1.0, 0.16, 0.012), sobre(s * 1.13, 0.115, 0.016), sobre(s * 1.02, 0.07, 0.014)], { ancho: 0.008, alto: 0.004, raiz: 0.6, tono: 1.1 });
  return m.pieza(base(nace, c.clone().multiplyScalar(0.5), 0.005));
}
/** La cola que cuelga de ahí: gorda, con caída y una punta que se da vuelta. */
export function colaDe(pelo: string, [x, y, z]: readonly [number, number, number]): G {
  const m = new Madeja(new THREE.Color(pelo));
  for (let i = 0; i < 15; i++) { const f = (i / 15) * Math.PI * 2 + (i % 2) * 0.2, q = i % 3 ? 1 : 0.55, k = azar(i, 171), cx = Math.cos(f) * q, cz = Math.sin(f) * q; m.curva([V(x + cx * 0.008, y, z + cz * 0.008), V(x + cx * 0.022, y + 0.02 + cz * 0.012, z - 0.034 + cz * 0.012), V(x + cx * 0.036, y - 0.05, z - 0.062 + cz * 0.026), V(x + cx * 0.033, y - 0.13 - k * 0.012, z - 0.048 + cz * 0.026), V(x + cx * 0.012 + 0.012, y - 0.2 - k * 0.03, z - 0.062 + cz * 0.012)], { ancho: 0.0165, alto: 0.0075, raiz: 0.5, tono: 0.84 + k * 0.36, tramos: 11, centro: V(x, y - 0.08, z - 0.05) }); }
  return m.pieza();
}
/** Largo y con cuerpo: cae en ondas por detrás de los hombros, con la raya al costado. */
export function ondas(pelo: string): G[] {
  const c = new THREE.Color(pelo), m = new Madeja(c), lado = deColor(pelo) % 2 ? 1 : -1, raya = lado * 0.34, frente = (v: number) => 0.186 - 0.03 * paso(0.35, 1.05, v);
  for (let capa = 0; capa < 3; capa++) for (let i = 0, n = [26, 22, 15][capa]!; i < n; i++) {
    const k = azar(i, 173 + capa), a0 = ((i + 0.5 * (capa % 2)) / n - 0.5) * Math.PI * 2, v = vuelta(a0), adelante = 1 - paso(0.55, 1.15, v), hacia0 = a0 >= raya ? 1 : -1;
    // Lo de adelante se corre hacia el costado y cae por fuera de la cara.
    const final = a0 + hacia0 * adelante * Math.max(0, 1.26 - Math.abs(a0)) , fin = [-0.155, -0.12, -0.04][capa]! + k * 0.05 - (v > 2 ? 0.02 : 0), alto0 = [0.215, 0.236, 0.249][capa]!;
    const puntos = Array.from({ length: 12 }, (_, j) => { const t = j / 11, a = a0 + (final - a0) * Math.min(1, t * 4.2) + Math.sin(t * 8 + i * 1.3) * 0.045 * t, y = mezcla(alto0, Math.max(fin, adelante > 0.6 && Math.abs(a0) < 0.1 ? frente(0) : fin), t ** 1.25); return caida(a, y, 0.013 + capa * 0.004, 0.004 * Math.sin(t * 7 + i) + 0.006 * Math.sin(Math.PI * Math.min(1, t * 2.2)) + (t > 0.85 ? (t - 0.85) * 0.06 : 0)); });
    m.mechon(puntos, { ancho: 0.0205 + capa * 0.001, alto: 0.0075, raiz: 0.4, punta: 0.1, tono: 0.82 + azar(i, 177 + capa) * 0.38 });
  }
  return [m.pieza(fondo((a) => (vuelta(a) < 0.95 ? frente(vuelta(a)) : 0.156 - paso(0.95, 1.3, vuelta(a)) * 0.27), 0.013, c.clone().multiplyScalar(0.48)))];
}
