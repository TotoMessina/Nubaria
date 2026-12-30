import { BufferAttribute, BufferGeometry, Color, TorusGeometry } from 'three';
import { hash2 } from '../motor/azar';
import { en, esfera, lomo, miembro, piel, type Tono } from './animales';
import { estampa } from './estampa';
import { completar, type Materia } from './materias';
import { unir, type Tres } from './piezas';

export const TEZ = '#bf8660';
const NUDILLO = new Color('#b2744f'), PLIEGUE = new Color('#a0654a'), PALMA = new Color('#cc9270'), YEMA = new Color('#c67f60'), BASE = new Color(TEZ), UNA = '#cf9b7e', MANGA = '#7a6a4c', PUNO = '#8a6a48', COSTURA = '#d9c79c';
/**
 * Cómo se cierra la mano: apretada sin nada, alrededor de un mango, abierta y ahuecada, con la punta de dos dedos,
 * colgando algo de su asa, o abierta del todo contra un bloque.
 */
export type Agarre = 'vacia' | 'puno' | 'palma' | 'pinza' | 'asa' | 'bloque';

/** `dobla`: cuánto se dobla cada falange respecto de la palma, en grados, del índice al meñique. `abre`: cuánto se separan. `pulgar`: por dónde pasa. */
interface Forma { dobla: readonly [Tres, Tres, Tres, Tres]; abre: number; pulgar: readonly Tres[] }
const iguales = (a: number, b: number, c: number, mas = 0): Forma['dobla'] => [0, 1, 2, 3].map((i): Tres => [a + mas * i, b + mas * i, c + mas * i]) as unknown as Forma['dobla'];
const FORMAS: Record<Agarre, Forma> = {
  vacia: { dobla: iguales(74, 168, 232), abre: 0, pulgar: [[0.05, 0.006, 0.028], [0.05, 0.034, -0.012], [0.026, 0.05, -0.034], [-0.002, 0.05, -0.036]] },
  puno: { dobla: iguales(30, 88, 138, 2), abre: 0, pulgar: [[0.056, 0.01, 0.03], [0.064, 0.042, 0.006], [0.06, 0.07, -0.016], [0.054, 0.077, -0.042]] },
  palma: { dobla: [[8, 26, 42], [11, 30, 46], [15, 36, 52], [20, 42, 58]], abre: 6, pulgar: [[0.068, 0, 0.036], [0.09, 0.02, 0.008], [0.1, 0.044, -0.014], [0.1, 0.064, -0.03]] },
  pinza: { dobla: [[30, 74, 100], [52, 112, 150], [60, 126, 168], [66, 134, 178]], abre: 2, pulgar: [[0.062, 0.012, 0.026], [0.066, 0.036, -0.012], [0.057, 0.057, -0.04], [0.047, 0.066, -0.063]] },
  asa: { dobla: iguales(56, 140, 206, 2), abre: 0, pulgar: [[0.056, 0.01, 0.026], [0.062, 0.038, -0.004], [0.046, 0.058, -0.028], [0.022, 0.06, -0.038]] },
  bloque: { dobla: [[2, 6, 10], [2, 6, 10], [3, 8, 12], [4, 10, 14]], abre: 11, pulgar: [[0.078, -0.012, 0.03], [0.112, 0.004, 0.008], [0.123, 0.036, -0.004], [0.121, 0.066, -0.01]] },
};
/** De qué lado sale cada dedo de la palma, cuánto mide y qué tan grueso es. */
const DEDOS = [[0.0415, -0.026, 0.108, 0.0158], [0.0138, -0.033, 0.118, 0.0163], [-0.014, -0.028, 0.11, 0.0157], [-0.0398, -0.014, 0.088, 0.0138]] as const;
const RAD = Math.PI / 180, FONDO = -0.0215;

/** Los nudos de un dedo: la base y el final de cada falange. La palma mira hacia +y y los dedos hacia −z. */
function nudos(i: number, { dobla, abre }: Forma): Tres[] {
  const [x, z, largo] = DEDOS[i]!, lado = (1.35 - i) * abre * RAD, n: Tres[] = [[x, FONDO, z]];
  [0.44, 0.31, 0.25].forEach((parte, k) => { const a = dobla[i]![k]! * RAD, l = largo * parte, [p, q, r] = n.at(-1)!; n.push([p + Math.sin(lado) * Math.cos(a) * l, q + Math.sin(a) * l, r - Math.cos(lado) * Math.cos(a) * l]); });
  return n;
}
/** Dónde se encuentran el índice y el pulgar. */
const yema = (f: Forma): Tres => { const a = nudos(0, f)[3]!, b = f.pulgar.at(-1)!; return a.map((v, e) => (v + b[e]!) / 2) as Tres; };

/** Un hueso con su carne: de `a` a `b`, con un grosor en cada punta. `afuera` es el lado de la uña y los nudillos. */
interface Hueso { a: Tres; b: Tres; ra: number; rb: number; afuera: Tres }
const junto = (a: number, b: number, k: number): number => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
function hasta({ a, b, ra, rb }: Hueso, x: number, y: number, z: number): number {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - ra - (rb - ra) * t;
}
/** La carne de la palma: los huesos que van de la muñeca a cada nudillo, y los bultos de la base del pulgar y del borde. */
const CARNE: Hueso[] = [
  ...DEDOS.map(([x, z, , r], i): Hueso => ({ a: [x * 0.42, FONDO, 0.098], b: [x, FONDO, z + 0.006], ra: 0.0215, rb: r * 1.12 + (i === 3 ? 0.001 : 0), afuera: [0, -1, 0] })),
  { a: [0.0075, FONDO, 0.09], b: [0.0065, FONDO, 0.134], ra: 0.0232, rb: 0.0225, afuera: [0, -1, 0] }, { a: [-0.0075, FONDO, 0.09], b: [-0.0065, FONDO, 0.134], ra: 0.0232, rb: 0.0225, afuera: [0, -1, 0] },
  { a: [0.022, -0.0165, 0.088], b: [0.043, -0.0165, 0.034], ra: 0.0205, rb: 0.0185, afuera: [0.3, -0.95, 0] }, { a: [-0.022, -0.017, 0.086], b: [-0.037, -0.017, 0.02], ra: 0.0185, rb: 0.0165, afuera: [0, -1, 0] },
];
/** Los tres huesos de un dedo, un poco más gruesos en las articulaciones. */
const huesos = (n: readonly Tres[], r: number, afuera: (k: number) => Tres): Hueso[] => n.slice(1).map((b, k) => ({ a: n[k]!, b, ra: r * [1.04, 1, 0.94][k]!, rb: r * [1, 0.94, 0.76][k]!, afuera: afuera(k) }));

/** Mano derecha con la palma hacia arriba, en y = 0, los dedos hacia −z y el pulgar hacia +x. Es una sola superficie: cada punto se lleva a donde la carne de todos los huesos se funde. */
function mano(id: Agarre): BufferGeometry {
  const f = FORMAS[id], largos = DEDOS.map((_, i) => nudos(i, f)), gordo: Tres[] = [...f.pulgar] as Tres[];
  const dedos = largos.map((n, i) => { const abre = (1.35 - i) * f.abre * RAD; return huesos(n, DEDOS[i]![3], (k) => { const a = f.dobla[i]![k]! * RAD; return [Math.sin(abre) * Math.sin(a), -Math.cos(a), -Math.cos(abre) * Math.sin(a)]; }); });
  dedos.push(huesos(gordo, 0.0178, (k) => alCostado(gordo[k]!, gordo[k + 1]!)));
  const carne: Hueso[] = [...CARNE, { a: [0.032, -0.0155, 0.074], b: gordo[0]!, ra: 0.0195, rb: 0.0183, afuera: [0.6, -0.8, 0] }];
  // Un dedo que queda lejos no pesa: no hace falta medirlo.
  const bolas = dedos.map((de) => { const c = de[1]!.a, r = Math.max(...de.flatMap((h) => [h.a, h.b]).map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + 0.05; return { c, r2: r * r }; });
  const campo = (x: number, y: number, z: number): number => {
    let palma = 1, d = 1;
    for (const h of carne) palma = junto(palma, hasta(h, x, y, z), 0.02);
    for (let i = 0; i < dedos.length; i++) { const de = dedos[i]!, { c, r2 } = bolas[i]!; if ((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 > r2) continue; let uno = 1; for (const h of de) uno = junto(uno, hasta(h, x, y, z), 0.005); d = junto(d, uno, 0.002); }
    return junto(palma, d, 0.013);
  };
  const cuerda = (n: readonly Tres[], r: number, desde: Tres): BufferGeometry => { const [a, b] = [n.at(-2)!, n.at(-1)!], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), va = (k: number) => b.map((v, e) => v + ((v - a[e]!) / l) * r * k) as Tres; return miembro([[...desde, r], ...n.map((p): [number, number, number, number] => [...p, r]), [...va(0.35), r * 0.7], [...va(0.7), r * 0.3]], 13, 34); };
  const partes = [
    lomo([[-0.052, FONDO, 0.04, 0.006], [-0.036, FONDO, 0.052, 0.0165], [0.035, FONDO, 0.058, 0.0225], [0.075, FONDO, 0.045, 0.0245], [0.108, FONDO, 0.0335, 0.0245], [0.135, FONDO, 0.03, 0.0235], [0.152, FONDO, 0.02, 0.016], [0.157, FONDO, 0.003, 0.003]], 32, 32),
    ...largos.map((n, i) => cuerda(n, DEDOS[i]![3], [n[0]![0] * 0.9, FONDO, n[0]![2] + 0.02])), cuerda(gordo, 0.0178, [0.036, -0.016, 0.062]),
  ];
  const c = new Color(), todos = [...carne, ...dedos.flat()], articula = dedos.flatMap((de) => de.map((h, k) => ({ p: h.a, o: h.afuera, r: h.ra, k }))).filter(({ k }) => k > 0), yemas = dedos.map((de) => de[2]!);
  const pintar = (x: number, y: number, z: number, nx: number, ny: number, nz: number): Color => {
    let cerca = todos[0]!, d = 1;
    for (const h of todos) { const q = hasta(h, x, y, z); if (q < d) { d = q; cerca = h; } }
    const o = cerca.afuera, mira = nx * o[0] + ny * o[1] + nz * o[2], k = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    c.copy(BASE).lerp(PALMA, k(0.15, -0.55, mira) * k(0.125, 0.07, z));
    for (const h of yemas) c.lerp(YEMA, 0.7 * k(h.rb * 1.7, h.rb * 0.8, Math.hypot(x - h.b[0], y - h.b[1], z - h.b[2])));
    // Las arrugas de cada articulación, del lado de afuera: una mancha y tres rayitas.
    for (const { p, o: s, r } of articula) {
      const q = Math.hypot(x - p[0] - s[0] * r, y - p[1] - s[1] * r, z - p[2] - s[2] * r);
      if (q < r) c.lerp(NUDILLO, 0.75 * k(r, r * 0.3, q));
    }
    for (const h of dedos.slice(0, 4)) { const { a, ra } = h[0]!, q = Math.hypot(x - a[0], y - a[1] + ra, z - a[2]); c.lerp(NUDILLO, 0.6 * k(ra * 1.15, ra * 0.3, q)); }
    for (const { p, o: s, r } of articula) { const q = Math.hypot(x - p[0] - s[0] * r, y - p[1] - s[1] * r, z - p[2] - s[2] * r); c.lerp(PLIEGUE, 0.4 * k(r * 0.32, r * 0.1, q)); }
    return c;
  };
  const E = 0.0006, hechas = partes.map((g) => {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i), gx = 0, gy = 0, gz = 0;
      for (let v = 0; v < 4; v++) {
        const d = campo(x, y, z);
        gx = campo(x + E, y, z) - d; gy = campo(x, y + E, z) - d; gz = campo(x, y, z + E) - d;
        const l = Math.hypot(gx, gy, gz) || 1;
        gx /= l; gy /= l; gz /= l;
        if (v === 3) break;
        if (Math.abs(d) < 0.0002) break;
        x -= gx * d; y -= gy * d; z -= gz * d;
      }
      p.setXYZ(i, x, y, z); n.setXYZ(i, gx, gy, gz);
      const t = pintar(x, y, z, gx, gy, gz), v = 1 + (hash2(Math.round(x * 400), Math.round(z * 400), Math.round(y * 400)) - 0.5) * 0.04;
      col.set([t.r * v, t.g * v, t.b * v], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    return deFrente(g);
  });
  return completar(unir(...hechas, ...yemas.map((h, i) => una(h, i === 4 ? 0.0118 : 0.0094 * (h.ra / 0.0149)))), 'piel');
}
/** Donde dos piezas se pisan, los puntos se juntan y alguna cara queda del revés: se saca, porque la otra pieza ya tapa ese lugar. */
function deFrente(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), i = g.getIndex()!, va: number[] = [];
  for (let t = 0; t < i.count; t += 3) {
    const [a, b, c] = [i.getX(t), i.getX(t + 1), i.getX(t + 2)], ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a), uz = p.getZ(b) - p.getZ(a), vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a), vz = p.getZ(c) - p.getZ(a);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    if (l < 1e-10) continue;
    if ([a, b, c].every((v) => x * n.getX(v) + y * n.getY(v) + z * n.getZ(v) > l * 0.15)) va.push(a, b, c);
  }
  return g.setIndex(va).toNonIndexed();
}
/** El revés del pulgar mira hacia afuera de la palma, derecho a su propio largo. */
function alCostado(a: Tres, b: Tres): Tres {
  const d = b.map((v, e) => v - a[e]!) as Tres, l = Math.hypot(...d), u = d.map((v) => v / l) as Tres, o: Tres = [0.8, 0.45, 0.4], k = o.reduce((s, v, e) => s + v * u[e]!, 0), q = o.map((v, e) => v - u[e]! * k) as Tres, h = Math.hypot(...q);
  return q.map((v) => v / h) as Tres;
}
/** La uña, acostada sobre la última falange. */
function una({ a, b, ra, rb, afuera: f }: Hueso, tam: number): BufferGeometry {
  const d = b.map((v, e) => v - a[e]!) as Tres, l = Math.hypot(...d), u = d.map((v) => v / l) as Tres, w: Tres = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
  const t = 0.86, r = ra + (rb - ra) * t, c = a.map((v, e) => v + d[e]! * t + f[e]! * (r - tam * 0.2)) as Tres, g = piel(esfera(1, 14), UNA, 0), p = g.getAttribute('position'), n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++) for (const [at, k, o] of [[p, [tam * 1.2, tam * 0.34, tam * 0.92], c], [n, [0.5, 1, 0.6], [0, 0, 0]]] as const) {
    const q = at.getX(i) * k[0], s = at.getY(i) * k[1], m = at.getZ(i) * k[2], v = [0, 1, 2].map((e) => o[e]! + u[e]! * q + f[e]! * s + w[e]! * m), h = at === n ? Math.hypot(...v) || 1 : 1;
    at.setXYZ(i, v[0]! / h, v[1]! / h, v[2]! / h);
  }
  return g;
}

/** Cuánto se corre la mano cerrada para que el mango quede en el eje y. */
const CORRE = 0.034;
/** Con los nudillos hacia −z y la palma hacia −x: así se cierra alrededor de algo parado. */
const parada = (g: BufferGeometry) => g.rotateZ(Math.PI / 2).translate(CORRE, 0, 0.012);
/** Puño apretado, sin nada adentro. Mira igual que `puno`. */
export const vacia = (): BufferGeometry => parada(mano('vacia'));
/** Mano derecha cerrada alrededor del eje y. */
export const puno = (): BufferGeometry => parada(mano('puno'));
/** Mano derecha abierta con la palma hacia arriba, en y = 0, y los dedos hacia −z. */
export const palma = (): BufferGeometry => mano('palma');
/** Lo que se agarra queda en el origen, entre el índice y el pulgar. */
export const pinza = (): BufferGeometry => { const [x, y, z] = yema(FORMAS.pinza); return mano('pinza').translate(-x, -y, -z); };
/** Los dedos pasan por abajo del asa, que cruza de lado a lado por el origen; el dorso queda hacia arriba. */
export const asa = (): BufferGeometry => mano('asa').translate(0, -0.03, 0.022).rotateZ(Math.PI).rotateX(-0.5);
/** Bien abierta, con el pulgar contra el costado del bloque. */
export const bloque = (): BufferGeometry => mano('bloque');
const FORMA: Record<Agarre, () => BufferGeometry> = { vacia, puno, palma, pinza, asa, bloque }, hechas: Partial<Record<Agarre, BufferGeometry>> = {};
export const AGARRES = Object.keys(FORMA) as Agarre[];
/** Cada forma se calcula una sola vez y la usan las dos manos. */
export const manoDe = (a: Agarre): BufferGeometry => (hechas[a] ??= FORMA[a]());
export const estaHecha = (a: Agarre): boolean => !!hechas[a];
/** Dónde se une cada mano con el brazo. */
const enPalma: Tres = [0, FONDO, 0.132], [PX, PY, PZ] = yema(FORMAS.pinza);
const deAsa = (): Tres => { const y = -(FONDO - 0.03), z = 0.132 + 0.022, c = Math.cos(-0.5), s = Math.sin(-0.5); return [0, y * c - z * s, y * s + z * c]; };
export const MUNECA: Record<Agarre, Tres> = {
  vacia: [CORRE - FONDO, 0, 0.144], puno: [CORRE - FONDO, 0, 0.144], palma: enPalma, bloque: enPalma, pinza: [-PX, FONDO - PY, 0.132 - PZ], asa: deAsa(),
};

/** De qué es la manga. Con `corta`, el antebrazo va descubierto. */
export interface Tela { manga: Tono; puno: string; costura: string; corta?: boolean; /** De qué es, si no lo dice el color. */ tela?: Materia; /** Cuánto más gruesos van los brazos: 1 es lo de siempre. */ grueso?: number; /** Algo armado aparte que va en lugar de la manga, desde la muñeca hacia +z. */ hecha?: () => BufferGeometry }
export const DE_VIAJE: Tela = { manga: MANGA, puno: PUNO, costura: COSTURA };
/** El antebrazo desnudo, desde la muñeca (el origen) hacia +z. */
export const antebrazo = (): BufferGeometry => completar(piel(lomo([[-0.0225, 0, 0.004, 0.003], [-0.018, 0, 0.018, 0.0135], [-0.009, 0, 0.0265, 0.0205], [0.003, 0, 0.0292, 0.0226], [0.03, 0, 0.0296, 0.0242], [0.09, 0, 0.034, 0.0305], [0.2, 0, 0.044, 0.041]], 24, 26), TEZ, 0.03), 'piel');
/** Lo que lo cubre: puño con costura y tela con pliegues o, con manga corta, el resto del brazo. */
export const manga = (t: Tela = DE_VIAJE): BufferGeometry => (t.hecha ? completar(t.hecha(), t.tela ?? 'seda') : t.corta ? completar(piel(lomo([[0.18, 0, 0.0425, 0.0395], [0.32, 0, 0.053, 0.05], [0.5, 0, 0.058, 0.056], [0.8, 0, 0.058, 0.058], [1.2, 0, 0.062, 0.062]], 20, 18), TEZ, 0.03), 'piel') : completar(unir(
  piel(lomo([[0.028, 0, 0.028, 0.024], [0.03, 0, 0.041, 0.036], [0.037, 0, 0.0445, 0.0395], [0.072, 0, 0.0475, 0.0425], [0.1, 0, 0.0485, 0.0435], [0.106, 0, 0.044, 0.04]], 26, 30), (_x, _y, z) => (Math.abs(z - 0.042) < 0.0028 || Math.abs(z - 0.094) < 0.0028 ? t.costura : t.puno), 0.05),
  // La tela se junta sobre el puño y cae en pliegues cada vez más separados.
  estampa(plegada(Array.from({ length: 22 }, (_, i): [number, number, number, number] => { const k = i / 21, z = 0.1 + k * 1.1, r = 0.05 + k ** 0.6 * 0.05; return [z, 0, r + Math.sin(z * 58 - k * 20) * 0.0036 * (1 - k * 0.5), r * 0.95 + Math.sin(z * 58 - k * 20 + 0.5) * 0.0036]; })), t.manga, 0.07),
), t.tela ?? 'algodon'));
/** Tuerce un poco los pliegues, que en una tela nunca dan la vuelta parejos. */
function plegada(cortes: [number, number, number, number][]): BufferGeometry {
  const g = lomo(cortes, 28, 84), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = 1 + Math.sin(a * 2 + z * 21) * 0.035 + Math.sin(a * 3 - z * 47 + 1) * 0.022;
    p.setXYZ(i, x * k, y * k, z);
  }
  g.computeVertexNormals();
  return g;
}
export const brazo = (t?: Tela): BufferGeometry => unir(antebrazo(), manga(t));

/** Marca de dónde se agarra algo que no se nota por su forma: lo que cuelga de un asa o de una argolla, y lo finito. */
export const seToma = (agarre: Agarre, g: BufferGeometry, ...en: Tres): BufferGeometry => { g.userData.agarre = { agarre, en }; return g; };
/** Con qué agarre se lleva algo que no es una herramienta, y de qué punto. `chato`: se apoya en las puntas de los dedos. */
export function comoSeLleva(g: BufferGeometry): { agarre: Agarre; en: Tres; chato?: true } {
  if (g.userData.agarre) return g.userData.agarre as { agarre: Agarre; en: Tres };
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox!, w = max.x - min.x, h = max.y - min.y, d = max.z - min.z, p = g.getAttribute('position'), cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
  // Un palo parado, como una antorcha: fino en toda la parte de abajo.
  let r = 0, x = 0, z = 0, n = 0;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < min.y + h * 0.55) { x += p.getX(i); z += p.getZ(i); n++; }
  x /= n || 1; z /= n || 1;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < min.y + h * 0.55) r = Math.max(r, Math.hypot(p.getX(i) - x, p.getZ(i) - z));
  if (h > 0.24 && r < 0.055) return { agarre: 'puno', en: [x, min.y + Math.min(0.1, h * 0.3), z] };
  if (h < 0.13 && Math.max(w, d) > 0.26 && Math.min(w, d) > 0.16) return { agarre: 'palma', en: [cx, min.y, cz], chato: true };
  // Lo finito o chiquito, con la punta de dos dedos.
  const orden = [w, h, d].sort((a, b) => a - b) as Tres;
  if (orden[1] < 0.085 || orden[2] < 0.15) return { agarre: 'pinza', en: [cx, (min.y + max.y) / 2, cz] };
  return { agarre: 'palma', en: [cx, min.y, cz] };
}

/** ¿Tiene un mango para cerrar la mano alrededor? Si es ancho donde va la mano, se lo sostiene de abajo. */
export function tieneMango(g: BufferGeometry): boolean {
  const p = g.getAttribute('position');
  let alcanza = false;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < -0.12) alcanza = true;
    if (y > -0.12 && y < 0.02 && Math.hypot(p.getX(i), p.getZ(i)) > 0.09) return false;
  }
  return alcanza;
}

/** Rueda de timón con manijas, mirando hacia +z y con el centro en el origen. `radio` es el del aro. */
export const rueda = (radio: number): BufferGeometry => unir(
  piel(new TorusGeometry(radio, 0.021, 9, 48), '#6d4a2e', 0.12),
  piel(new TorusGeometry(radio * 0.93, 0.008, 6, 48).translate(0, 0, 0.014), '#b88a3e', 0.05),
  ...Array.from({ length: 8 }, (_, i) => piel(miembro([[0, 0.03, 0, 0.017], [0, radio * 0.5, 0, 0.022], [0, radio, 0, 0.015], [0, radio + 0.05, 0, 0.021], [0, radio + 0.11, 0, 0.012]], 8, 14).rotateZ(((i + 0.5) / 8) * Math.PI * 2), '#8a5f3a', 0.12)),
  piel(en(esfera(0.055, 12), [0, 0, 0], [1, 1, 0.7]), '#b88a3e', 0.05),
);
