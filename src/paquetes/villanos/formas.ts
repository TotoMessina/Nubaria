import * as THREE from 'three';
import { en, esfera, espejo, lomo, miembro, paño, par, piel } from '../../render/animales';
import { tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';
import { ROLES, type Rol } from '../poderes/reglas';

type G = THREE.BufferGeometry;
type Tono = Parameters<typeof piel>[1];
/** Cómo está el cuerpo en este cuadro. Todo va de 0 a 1, salvo `t` y `paso`. */
export interface Pulso { /** Segundos. */ t: number; /** Avanza con lo caminado. */ paso: number; anda: number; /** Avisa o está por atacar. */ gesto: number; /** Sin aire. */ flojo: number }
/** Una parte que se mueve sola alrededor de su punto. `luz`: brilla de noche. */
export interface Parte { g: G; en: Tres; luz?: true; mueve?: (o: THREE.Object3D, p: Pulso) => void }
export interface Forma {
  /** Metros de punta a punta, para comparar. */
  mide: number;
  /** Lo que ocupa al caminar. Los gigantes pasan rozando: ocupan menos de lo que miden, así no se traban en cada árbol. */
  medio: number; alto: number;
  /** A dónde hay que pegarle, y a qué altura queda. */
  radio: number; centro: number;
  /** Metros a los que flota. */
  flota?: number;
  partes: () => Parte[];
}
const { sin, cos, PI, abs } = Math;
const caja = (x: number, y: number, z: number, pos: Tres, tono: Tono, giro: Tres = [0, 0, 0]): G => piel(en(new THREE.BoxGeometry(x, y, z), pos, [1, 1, 1], giro), tono, 0.09);
const bola = (r: number, pos: Tres, tono: Tono, tam: Tres = [1, 1, 1], lados = 18): G => piel(en(esfera(r, lados), pos, tam), tono, 0.06);
const tubo = (r: number, l: number, pos: Tres, tono: Tono, giro: Tres = [0, 0, 0], abajo = r): G => piel(en(new THREE.CylinderGeometry(r, abajo, l, 14), pos, [1, 1, 1], giro), tono, 0.06);
const aro = (r: number, k: number, pos: Tres, tono: Tono, giro: Tres = [0, 0, 0], tam: Tres = [1, 1, 1], arco = PI * 2): G => piel(en(new THREE.TorusGeometry(r, k, 9, 28, arco), pos, tam, giro), tono, 0.06);
const roca = (x: number, y: number, z: number, pos: Tres, tono: Tono, giro: Tres = [0, 0, 0]): G => piel(en(tallada(new THREE.BoxGeometry(x, y, z, 2, 2, 2), Math.min(x, y, z) * 0.09), pos, [1, 1, 1], giro), tono, 0.13);
/** Una hoja chata que baja `largo` desde el origen y termina en punta. */
const filo = (largo: number, ancho: number, tono: Tono): G => piel(en(new THREE.ConeGeometry(ancho, largo, 4), [0, -largo / 2, 0], [1, 1, 0.3], [PI, 0, 0]), tono, 0.05);
/** Dos patas o dos brazos iguales, uno de cada lado. `l` vale 1 o -1. */
const lados = (g: () => G, [x, y, z]: Tres, mueve: (o: THREE.Object3D, p: Pulso, l: number) => void): Parte[] => [1, -1].map((l) => ({ g: l > 0 ? g() : espejo(g()), en: [x * l, y, z] as Tres, mueve: (o, p) => mueve(o, p, l) }));
const da = (p: Pulso, fase = 0, cuanto = 0.55): number => sin(p.paso + fase) * cuanto * p.anda;
/** Cuánto está plantado a su manera, de 0 a 1: se va al atacar o sin aire, y queda un poco al andar. Nunca con los brazos arriba, que eso avisa un golpe. */
const planta = (p: Pulso): number => (1 - p.gesto) * (1 - p.flojo) * (1 - p.anda * 0.55);
/** De 0 a 1, un ratito cada `cada` segundos. */
const rato = (t: number, cada: number, dura: number): number => { const u = t % cada; return u > dura ? 0 : sin((u / dura) * PI) ** 0.6; };
/** Algo que da vueltas alrededor, sin tocarlo. */
const orbita = (n: number, r: number, y: number, vel: number, g: (i: number) => G): Parte[] => Array.from({ length: n }, (_, i) => ({ g: g(i), en: [0, y, 0] as Tres, mueve: (o, p) => { const a = (i / n) * PI * 2 + p.t * vel, k = r * (1 - p.flojo * 0.25 + p.gesto * 0.3); o.position.set(sin(a) * k, y * (1 - p.flojo * 0.75) + sin(p.t * 1.7 + i * 2) * 0.12, cos(a) * k); o.rotation.set(p.t * 0.6 + i, p.t * 0.9, 0); } }));

/* ---- Los rivales ---- */
/** Dos metros y medio de tijera: camina sobre las hojas. */
const tijereta = (): Parte[] => {
  const V = '#7e2038', N = '#2b1a22', A = '#cfd6de', R = '#e0566c';
  return [
    { g: unir(piel(lomo([[-0.1, 0, 0.1, 0.09], [0.1, 0, 0.13, 0.1], [0.4, 0, 0.12, 0.09], [0.7, 0, 0.19, 0.11], [0.82, 0, 0.07, 0.07]], 16).rotateX(-PI / 2), (_x, y) => (y % 0.2 < 0.1 ? V : N)), aro(0.15, 0.03, [0, 0, 0], R, [PI / 2, 0, 0]), bola(0.05, [0, 0.05, 0.12], A)), en: [0, 1.5, 0] },
    { g: unir(bola(0.14, [0, 0.16, 0], (_x, y, z) => (y < 0.12 && z > 0 ? N : V), [0.85, 1.25, 0.95]), ...par(aro(0.1, 0.022, [0.1, 0.42, 0], R, [0, 0, -0.3], [0.8, 1.25, 1])), piel(en(new THREE.ConeGeometry(0.035, 0.26, 8), [0, 0.13, 0.22], [1, 1, 1], [PI / 2, 0, 0]), A)), en: [0, 2.32, 0], mueve: (o, p) => { const q = planta(p); o.rotation.set(p.flojo * 0.7, sin(p.t * 1.3) * 0.18, q * 0.32 * sin(p.t * 0.65)); } },
    { g: unir(...par(bola(0.028, [0.06, 0.2, 0.115], '#ffffff', [1.5, 0.6, 0.5]))), en: [0, 2.32, 0], luz: true, mueve: (o, p) => { const q = planta(p); o.rotation.set(p.flojo * 0.7, sin(p.t * 1.3) * 0.18, q * 0.32 * sin(p.t * 0.65)); } },
    ...lados(() => unir(filo(1.52, 0.13, A), aro(0.1, 0.03, [0, 0.02, 0], R, [0, PI / 2, 0])), [0.1, 1.5, 0], (o, p, l) => { o.rotation.set(da(p, l > 0 ? 0 : PI, 0.5), 0, l * (0.05 + p.flojo * 0.35 + (1 - p.anda) * 0.05)); }),
    // Cada brazo es otra tijera, que abre y cierra.
    ...[0, 1].flatMap((h) => lados(() => unir(filo(1.15, 0.085, A), ...(h ? [] : [aro(0.085, 0.024, [0, 0.03, 0], R)])), [0.24, 2.16, 0.02], (o, p, l) => { const abre = 0.1 + abs(sin(p.t * (p.gesto > 0.5 ? 14 : 2))) * (0.12 + p.gesto * 0.3); const q = planta(p), corta = rato(p.t, 3.4, 0.8) * abs(sin(p.t * 16)) * 0.3 * q; o.rotation.set(-0.35 - p.gesto * 1.9 + p.flojo * 0.3 + da(p, l > 0 ? PI : 0, 0.3) + q * 0.2, 0, l * (0.25 + q * (0.75 + sin(p.t * 1.6) * 0.06)) + (h ? 1 : -1) * (abre + corta) * l); })),
    { g: piel(paño(14, 12, (u, v) => { const a = (v - 0.5) * 2, corte = v > 0.35 && v < 0.65 ? 0.55 : 1; return [a * (0.17 + u * 0.12), -u * 1.35 * corte, -0.1 - sin(u * 2.2) * 0.16]; }), (_x, y) => (y < -1.1 ? R : N)), en: [0, 2.24, 0], mueve: (o, p) => { o.rotation.x = p.anda * 0.35 + sin(p.t * 2) * 0.04; } },
  ];
};
/** Lo que quedó de un edificio: casi cuatro metros, con ventanas todavía prendidas y el techo de sombrero. */
const derrumbe = (): Parte[] => {
  const L: Tono = (x, y, z) => ((Math.floor(y * 9) + Math.floor((x + z) * 5 + (Math.floor(y * 9) & 1) * 0.5)) & 1 ? '#b0653f' : '#bf7550'), C = '#8d8a84', O = '#5b4a40', T = '#7a3b34', cae: NonNullable<Parte['mueve']> = (o, p) => { o.rotation.set(p.flojo * 0.28, sin(p.paso) * 0.06 * p.anda, sin(p.paso) * 0.05 * p.anda); o.position.y = 1.15 - p.flojo * 0.3 + abs(cos(p.paso)) * 0.06 * p.anda; };
  return [
    { g: unir(roca(1.5, 0.6, 1.05, [0, 0.12, 0], C), roca(1.85, 0.95, 1.2, [0.04, 0.8, 0], L, [0, 0.05, 0.03]), roca(2.25, 0.8, 1.3, [-0.03, 1.55, -0.02], L, [0, -0.04, -0.04]), ...par(roca(0.75, 0.6, 0.85, [1.12, 1.85, 0], C, [0, 0.3, 0.3])), caja(0.5, 0.75, 0.08, [0.1, 0.62, 0.6], O, [0, 0, 0.09]), caja(0.1, 0.1, 0.06, [-0.02, 0.6, 0.66], '#d9b25a'),
      ...[[-0.6, 1.0], [0.72, 1.05], [-0.55, 1.6], [0.1, 1.62], [0.68, 1.55]].map(([x, y]) => caja(0.42, 0.46, 0.08, [x!, y!, y! > 1.3 ? 0.62 : 0.59], '#cbbfa8', [0, 0, x! * 0.1])), tubo(0.05, 1.1, [-0.98, 1.15, 0.5], C, [0.1, 0, 0.12])), en: [0, 1.15, 0], mueve: cae },
    { g: unir(...[[-0.6, 1.0], [-0.55, 1.6], [0.1, 1.62], [0.68, 1.55]].map(([x, y]) => caja(0.3, 0.34, 0.05, [x!, y!, y! > 1.3 ? 0.65 : 0.62], '#ffd27a', [0, 0, x! * 0.1]))), en: [0, 1.15, 0], luz: true, mueve: cae },
    { g: unir(roca(0.62, 0.5, 0.6, [0, 0.2, 0], C), roca(0.5, 0.17, 0.2, [0, 0.02, 0.28], O), piel(en(new THREE.ConeGeometry(0.62, 0.5, 4), [0.03, 0.66, 0], [1, 1, 1], [0, PI / 4, 0.1]), T, 0.12), caja(0.16, 0.4, 0.16, [0.27, 0.72, -0.05], L, [0, 0, -0.1])), en: [0, 3.0, 0.22], mueve: (o, p) => { o.rotation.set(p.flojo * 0.6, sin(p.t * 0.8) * 0.25, 0); o.position.set(0, 3.0 - p.flojo * 0.65, 0.22 + p.flojo * 0.55); } },
    { g: unir(...par(bola(0.055, [0.14, 0.24, 0.31], '#ffc23d', [1.3, 0.8, 0.6]))), en: [0, 3.0, 0.22], luz: true, mueve: (o, p) => { o.rotation.set(p.flojo * 0.6, sin(p.t * 0.8) * 0.25, 0); o.position.set(0, 3.0 - p.flojo * 0.65, 0.22 + p.flojo * 0.55); } },
    ...lados(() => unir(roca(0.62, 0.7, 0.66, [0, -0.35, 0], L), roca(0.72, 0.5, 0.92, [0, -0.88, 0.1], C)), [0.52, 1.13, 0], (o, p, l) => { o.rotation.x = da(p, l > 0 ? 0 : PI, 0.42); }),
    ...lados(() => unir(roca(0.45, 0.9, 0.48, [0.04, -0.4, 0], O), roca(0.55, 0.75, 0.58, [0.08, -1.1, 0.06], L), roca(0.8, 0.7, 0.8, [0.08, -1.7, 0.12], C)), [1.38, 2.85, 0], (o, p, l) => { const q = planta(p), pega = rato(p.t, 5, 1.8) * q; o.rotation.set(-p.gesto * 2.7 + p.flojo * 0.25 + da(p, l > 0 ? PI : 0, 0.35) - pega * (0.75 + sin(p.t * 9 + (l > 0 ? 0 : PI)) * 0.22), 0, l * (0.12 - p.gesto * 0.12 + q * 0.3 * (1 - pega) - pega * 0.5)); }),
    ...orbita(5, 1.75, 2.5, 0.5, (i) => roca(0.16 + (i % 3) * 0.06, 0.13, 0.16, [0, 0, 0], i % 2 ? '#b0653f' : C)),
  ];
};
/** Una lámpara apagada que flota, con el vestido hecho jirones. Nadie le vio los pies. */
const apagon = (): Parte[] => {
  const N = '#1d1b2a', M = '#37325a', P = '#8f86d8';
  const capa = (r0: number, r1: number, l: number, tono: Tono): G => piel(paño(12, 48, (u, v) => { const a = v * PI * 2, r = r0 + (r1 - r0) * u ** 0.7 + sin(a * 8) * 0.05 * u, pico = u * (l + (abs(((v * 11) % 1) - 0.5) - 0.25) * 0.75 * u); return [sin(a) * r, -pico, cos(a) * r]; }), tono, 0.08), giro = (k: number): NonNullable<Parte['mueve']> => (o, p) => { o.rotation.set(p.anda * 0.3 + p.flojo * 0.25, sin(p.t * 0.7) * k, sin(p.t * 1.1) * 0.05); const s = 1 + p.gesto * 0.28 + sin(p.t * 2) * 0.03; o.scale.set(s, 1 - p.flojo * 0.35, s); };
  return [
    { g: capa(0.1, 0.72, 1.25, (_x, y) => (y < -1.1 ? P : y < -0.95 ? M : N)), en: [0, 1.45, 0], mueve: giro(0.5) },
    { g: capa(0.12, 0.5, 0.62, (_x, y) => (y < -0.5 ? P : M)), en: [0, 1.5, 0], mueve: giro(-0.7) },
    // La cabeza es un foco quemado, con la pantalla encima.
    { g: unir(bola(0.27, [0, 0.12, 0], '#3b394c', [1, 1.1, 1], 24), tubo(0.12, 0.16, [0, 0.44, 0], '#c9c6dd'), piel(torno([[0.52, 0.18], [0.5, 0.2], [0.24, 0.62], [0.2, 0.62], [0.47, 0.19], [0.52, 0.18]], 26), (x, _y, z) => (sin(Math.atan2(x, z) * 13) > 0.8 ? M : N))), en: [0, 1.6, 0], mueve: (o, p) => { o.rotation.set(p.flojo * 0.6 + sin(p.t * 1.3) * 0.05, 0, sin(p.t * 0.9) * 0.09); } },
    { g: unir(...par(bola(0.055, [0.1, 0.12, 0.245], P, [1, 1.5, 0.5]))), en: [0, 1.6, 0], luz: true, mueve: (o, p) => { o.rotation.set(p.flojo * 0.6 + sin(p.t * 1.3) * 0.05, 0, sin(p.t * 0.9) * 0.09); o.scale.y = 1 - p.flojo * 0.4; } },
    ...lados(() => unir(piel(miembro([[0, 0, 0, 0.055], [0.3, -0.12, 0.12, 0.045], [0.62, -0.02, 0.3, 0.035], [0.8, -0.2, 0.42, 0.03]], 8, 18), N), ...[-1, 0, 1].map((i) => piel(miembro([[0.8, -0.2, 0.42, 0.028], [0.88 + i * 0.05, -0.36, 0.47 + abs(i) * 0.03, 0.02], [0.86 + i * 0.09, -0.52, 0.5, 0.004]], 6, 10), M))), [0.16, 1.35, 0], (o, p, l) => { const q = planta(p); o.rotation.set(-p.gesto * 0.9, l * q * 0.75, l * (p.gesto * 0.8 - p.flojo * 0.7 + sin(p.t * 1.6 + l) * 0.12 + q * 0.22)); }),
    ...vuelta(6, (c, s, a, i): Parte => ({ g: piel(miembro([[0, 0, 0, 0.03], [0.05, -0.3, 0, 0.026], [-0.04, -0.65, 0, 0.018], [0.05, -0.95, 0, 0.004]], 6, 16), i % 2 ? P : M), en: [c * 0.34, 0.55, s * 0.34], mueve: (o, p) => { o.rotation.set(sin(p.t * 1.9 + a) * 0.25 + p.anda * 0.7, a, cos(p.t * 1.5 + a) * 0.2); } })),
  ];
};
/** Una caldera con seis patas y dos pinzas: baja, ancha y de costado. */
const oxido = (): Parte[] => {
  const H = '#a9502a', C = '#d98242', V = '#7fae6a', F = '#4b3830', mancha: Tono = (x, y, z) => (sin(x * 17 + y * 13) + sin(z * 15 - y * 14) > 1.1 ? C : sin(y * 19 + x * 9 - z * 7) > 0.93 ? V : H), base: NonNullable<Parte['mueve']> = (o, p) => { o.position.y = 0.82 - p.flojo * 0.42 + sin(p.paso * 2) * 0.03 * p.anda; o.rotation.set(-p.gesto * 0.22, 0, sin(p.paso) * 0.05 * p.anda); };
  return [
    { g: unir(piel(en(esfera(0.62, 26), [0, 0, 0], [1.35, 0.68, 0.95]), mancha), aro(0.61, 0.05, [0, 0, 0], F, [PI / 2, 0, 0], [1.35, 0.95, 1]), ...vuelta(16, (c, s) => bola(0.035, [c * 0.83, 0.05, s * 0.6], C, [1, 1, 1], 8)), tubo(0.13, 0.55, [0.36, 0.55, -0.15], F, [0, 0, -0.12], 0.17), aro(0.135, 0.03, [0.393, 0.82, -0.15], H, [PI / 2, 0, 0]), tubo(0.08, 0.36, [-0.3, 0.5, -0.22], F, [0, 0, 0.15], 0.1), tubo(0.2, 0.1, [0, 0.42, 0.1], F), ...par(tubo(0.028, 0.36, [0.2, 0.4, 0.42], F, [0.35, 0, -0.2])), ...[-2, -1, 0, 1, 2].map((i) => tubo(0.018, 0.2, [i * 0.09, -0.08, 0.585 - abs(i) * 0.012], F))), en: [0, 0.82, 0], mueve: base },
    { g: unir(...par(bola(0.085, [0.245, 0.6, 0.5], '#d9ff9a')), caja(0.3, 0.06, 0.05, [0, 0.13, 0.57], '#ffb04a')), en: [0, 0.82, 0], luz: true, mueve: base },
    ...[0, 1, 2].flatMap((i) => lados(() => unir(piel(miembro([[0, 0, 0, 0.075], [0.4, 0.3, 0, 0.065], [0.62, 0.02, 0, 0.05], [0.74, -0.72, 0, 0.025]], 8, 20), (_x, y) => (y < -0.35 ? F : H)), bola(0.085, [0.42, 0.28, 0], C, [1, 1, 1], 10)), [0.6, 0.74, 0.38 - i * 0.4], (o, p, l) => { const f = i * 2.1 + (l > 0 ? 0 : PI); o.rotation.set(0, l * ((1 - i) * -0.45 + da(p, f, 0.35)), l * (Math.max(0, cos(p.paso + f)) * 0.3 * p.anda + p.flojo * 0.42)); })),
    ...lados(() => unir(piel(miembro([[0, 0, 0, 0.09], [0.26, 0.02, 0.24, 0.08], [0.2, 0.05, 0.55, 0.07]], 8, 16), H), bola(0.17, [0.19, 0.05, 0.68], mancha, [1, 0.75, 1.1]), piel(miembro([[0.26, 0.05, 0.78, 0.075], [0.32, 0.05, 0.98, 0.06], [0.17, 0.05, 1.17, 0.012]], 8, 14), C), piel(miembro([[0.1, 0.05, 0.78, 0.06], [0.02, 0.05, 0.94, 0.05], [0.13, 0.05, 1.12, 0.01]], 8, 14), F)), [0.62, 0.86, 0.42], (o, p, l) => { const q = planta(p); o.rotation.set(-p.gesto * 0.95 + p.flojo * 0.35 + sin(p.t * 2 + l) * 0.05 - (l > 0 ? q * (0.55 + rato(p.t, 3, 1.4) * sin(p.t * 9) * 0.2) : -q * 0.12), l * (0.1 + p.gesto * 0.25 + (l > 0 ? q * 0.45 : -q * 0.35)), 0); }),
  ];
};
/** Un carnero blindado, más alto que quien lo mira. */
const ariete = (): Parte[] => {
  const H = '#eadfc4', T = '#6d4a2e', O = '#3f2c20', D = '#d9b25a', rulo: [number, number, number, number][] = Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = 1.7 - t * 6.4, r = 0.4 - t * 0.2; return [0.17 + t * 0.52, 0.1 + sin(a) * r, -0.06 - cos(a) * r, 0.13 * (1 - t * 0.8)]; }), cabeza: NonNullable<Parte['mueve']> = (o, p) => { const q = planta(p), r = rato(p.t, 4, 1.1) * q; o.rotation.set(p.gesto * 0.75 + p.flojo * 0.65 + (p.anda > 0.9 ? 0.35 : 0) + sin(p.t * 1.5) * 0.04 - q * 0.26 + r * 0.45, 0, r * sin(p.t * 8) * 0.18); };
  return [
    { g: unir(piel(lomo([[-1.05, 0.02, 0.2, 0.22], [-0.8, 0, 0.44, 0.45], [-0.2, -0.02, 0.46, 0.47], [0.4, 0.06, 0.56, 0.58], [0.8, 0.16, 0.4, 0.44], [0.98, 0.24, 0.24, 0.26]], 22), (_x, y) => (y < -0.3 ? O : T)),
      ...Array.from({ length: 42 }, (_, i) => { const a = i * 2.4, t = i / 41; return bola(0.17 + (i % 3) * 0.03, [sin(a) * 0.5, 0.12 + cos(a) * 0.46, 0.02 + t * 0.62], (x, y, z) => (sin(x * 40) + sin(y * 37 + z * 31) > 0.9 ? '#cbbd9b' : H), [1, 1, 1], 9); }),
      ...[-0.75, -0.25].map((z) => aro(0.47, 0.035, [0, 0, z], D)), bola(0.14, [0, 0.12, -1.1], H)), en: [0, 1.3, 0], mueve: (o, p) => { o.position.y = 1.3 - p.flojo * 0.35 + abs(sin(p.paso)) * 0.07 * p.anda; o.rotation.x = sin(p.paso) * 0.05 * p.anda; } },
    { g: unir(piel(lomo([[-0.25, 0.08, 0.2, 0.22], [0, 0.04, 0.23, 0.25], [0.32, -0.08, 0.17, 0.18], [0.52, -0.14, 0.12, 0.12]], 18), (_x, _y, z) => (z > 0.38 ? O : T)), ...par(piel(miembro(rulo, 10, 80), (_x, y, z) => (sin(Math.atan2(y - 0.1, z + 0.06) * 18) > 0.4 ? '#5d3f22' : '#b98a4a'), 0.05)), roca(0.34, 0.36, 0.12, [0, 0.17, 0.2], D, [-0.62, 0, 0]), caja(0.09, 0.3, 0.05, [0, 0.03, 0.42], D, [-1.05, 0, 0]), ...par(piel(miembro([[0.18, 0.12, -0.1, 0.05], [0.42, 0.03, -0.12, 0.06], [0.55, -0.06, -0.12, 0.01]], 7, 12), T))), en: [0, 1.82, 1.02], mueve: cabeza },
    { g: unir(...par(bola(0.045, [0.185, 0.09, 0.2], '#fff3c4'))), en: [0, 1.82, 1.02], luz: true, mueve: cabeza },
    ...[0.55, -0.68].flatMap((z, i) => lados(() => unir(piel(miembro([[0, 0.12, 0, 0.19], [0, -0.35, i ? -0.08 : 0.03, 0.13], [0, -0.68, 0, 0.085], [0, -0.95, 0.02, 0.09]], 10, 18), (_x, y) => (y < -0.55 ? H : T)), tubo(0.1, 0.17, [0, -1.0, 0.03], D, [0, 0, 0], 0.13)), [0.31, 1.08, z], (o, p, l) => { o.rotation.x = da(p, (l > 0 ? 0 : PI) + i * 2, 0.6) - (i ? 0 : p.gesto * 0.5 * (l > 0 ? abs(sin(p.t * 7)) : 0)) + (i ? -1 : 1) * p.flojo * 0.5; })),
  ];
};
/** Un metro de mal carácter, mitad polo norte y mitad polo sur, con dos imanes más grandes que sus manos. */
const polo = (): Parte[] => {
  const B = '#e8f1f8', A = '#5d9fd8', M = '#33507a', R = '#c94f5c', base: NonNullable<Parte['mueve']> = (o, p) => { o.rotation.set(p.flojo * 0.35 - planta(p) * 0.12, 0, sin(p.paso) * 0.2 * p.anda); o.position.y = abs(sin(p.paso)) * 0.06 * p.anda; };
  const iman = (c: string): G => unir(aro(0.17, 0.065, [0, 0, 0], c, [0, 0, 0], [1, 1, 1], PI), ...par(tubo(0.065, 0.15, [0.17, -0.07, 0], c)), ...par(tubo(0.068, 0.09, [0.17, -0.19, 0], B)));
  return [
    { g: unir(piel(en(esfera(0.36, 26), [0, 0.44, 0], [1, 1.12, 0.95]), (x, y, z) => (z > 0.14 && y < 0.62 && abs(x) < 0.23 ? B : x > 0 ? A : R)), piel(en(esfera(0.27, 24), [0, 0.86, 0.02]), (x, y, z) => (z > 0.1 && y < 0.96 && abs(x) < 0.2 ? B : x > 0 ? A : R)), piel(en(new THREE.ConeGeometry(0.07, 0.2, 10), [0, 0.83, 0.36], [1.2, 1, 0.8], [PI / 2, 0, 0]), '#e8a13c'), aro(0.25, 0.05, [0, 0.69, 0], M, [PI / 2, 0, 0]), caja(0.1, 0.26, 0.05, [0.12, 0.56, 0.31], M, [-0.1, 0, 0.12]),
      ...par(caja(0.13, 0.035, 0.03, [0.1, 1.0, 0.25], M, [0, 0, 0.45])), tubo(0.02, 0.2, [0, 1.2, 0], M)), en: [0, 0, 0], mueve: base },
    { g: unir(...par(bola(0.035, [0.1, 0.92, 0.265], '#17304f', [1, 1.3, 0.6])), bola(0.055, [0, 1.32, 0], '#9fe0ff')), en: [0, 0, 0], luz: true, mueve: base },
    ...lados(() => bola(0.12, [0, 0, 0.06], '#e8a13c', [0.85, 0.4, 1.4]), [0.15, 0.05, 0.02], (o, p, l) => { o.position.y = 0.05 + Math.max(0, sin(p.paso + (l > 0 ? 0 : PI))) * 0.12 * p.anda + (l > 0 ? planta(p) * abs(sin(p.t * 5)) * 0.05 : 0); }),
    ...[1, -1].map((l): Parte => ({ g: iman(l > 0 ? A : R), en: [l * 0.62, 0.65, 0.1], mueve: (o, p) => { o.position.set(l * (0.62 + sin(p.t * 1.4) * 0.05 - p.gesto * 0.25), 0.65 + sin(p.t * 2 + l) * 0.07 + p.gesto * 0.65 - p.flojo * 0.4, 0.1 + p.gesto * 0.25); o.rotation.set(p.gesto * 1.3, 0, l * (0.5 - p.gesto * 0.5) + p.flojo * l); const q = planta(p); o.position.x -= l * q * 0.4; o.position.z += q * (l > 0 ? 0.28 : 0.2); o.position.y -= q * 0.08; o.rotation.z -= l * q * 1.5; } })),
  ];
};

/* ---- Los trajes que se levantan solos ---- */
/** El ovillo, con patas de hilo y la aguja al hombro. */
const ovillo = (): Parte[] => {
  const H = '#74e0cc', L = '#efe3cb', N = '#3d4a63', base: NonNullable<Parte['mueve']> = (o, p) => { o.position.y = 0.55 - p.flojo * 0.28 + sin(p.paso * 2) * 0.04 * p.anda; o.rotation.set(-p.gesto * 0.35, 0, 0); };
  return [
    { g: unir(bola(0.33, [0, 0, 0], '#4fb3a4', [1, 1, 1], 20), ...Array.from({ length: 11 }, (_, i) => aro(0.335, 0.026, [0, 0, 0], i % 4 === 3 ? L : H, [i * 0.83, i * 1.37, i * 0.4])), ...par(tubo(0.095, 0.03, [0.125, 0.07, 0.33], N, [PI / 2, 0, 0])), tubo(0.014, 1.0, [0.05, 0.25, -0.28], '#d5dbe2', [0.2, 0, -0.8], 0.004), aro(0.04, 0.012, [0.43, 0.6, -0.21], '#d5dbe2', [0, 0, -0.8], [0.6, 1.4, 1])), en: [0, 0.55, 0], mueve: base },
    { g: unir(...par(unir(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => bola(0.015, [0.125 + a! * 0.028, 0.07 + b! * 0.028, 0.35], '#fff6df', [1, 1, 1], 8))))), en: [0, 0.55, 0], luz: true, mueve: base },
    ...[0, 1, 2, 3].flatMap((i) => lados(() => piel(miembro([[0, 0, 0, 0.03], [0.3, 0.3, 0, 0.026], [0.5, 0, 0, 0.022], [0.56, -0.52, 0, 0.012]], 6, 18), (_x, y) => (y < -0.38 ? N : i % 2 ? L : H)), [0.22, 0.53, 0.2 - i * 0.13], (o, p, l) => { const f = i * 1.6 + (l > 0 ? 0 : PI); o.rotation.set(0, l * ((i - 1.5) * 0.42 + da(p, f, 0.35)), l * (Math.max(0, cos(p.paso + f)) * 0.35 * p.anda + p.flojo * 0.35 + (i === 0 ? p.gesto * 0.9 + (l > 0 ? planta(p) * (0.75 + sin(p.t * 7) * 0.22) : 0) : 0))); })),
  ];
};
/** Tres metros de piedra con el corazón prendido. Camina apoyando los nudillos. */
const pedrusco = (): Parte[] => {
  const P = '#777b82', O = '#565a62', M = '#5f8a52', musgo: Tono = (x, y, z, arriba) => (arriba > 0.55 && sin(x * 5 + z * 7) > -0.2 ? M : sin(x * 9 + y * 7) > 0.6 ? O : P), base: NonNullable<Parte['mueve']> = (o, p) => { o.position.y = 1.35 - p.flojo * 0.35 + abs(sin(p.paso)) * 0.06 * p.anda; o.rotation.set(0.12 + p.flojo * 0.3 - p.gesto * 0.3, sin(p.paso) * 0.07 * p.anda, 0); }, piedra = (r: number, pos: Tres, tam: Tres = [1, 1, 1]): G => piel(en(tallada(new THREE.IcosahedronGeometry(r, 1), r * 0.1), pos, tam), musgo, 0.1);
  return [
    { g: unir(piedra(0.6, [0, 0, -0.05], [1.05, 0.9, 0.95]), piedra(0.95, [0, 0.85, 0.05], [1.2, 0.85, 0.85]), ...par(piedra(0.52, [1.0, 1.15, 0.05])), piedra(0.42, [0, 1.5, 0.42], [1, 0.9, 1]), roca(0.6, 0.15, 0.2, [0, 1.62, 0.75], O)), en: [0, 1.35, 0], mueve: base },
    { g: unir(...par(bola(0.055, [0.15, 1.52, 0.8], '#ffb05a', [1.4, 0.8, 0.6])), bola(0.2, [0, 0.9, 0.8], '#ff8a3a', [1, 1.15, 0.45]), ...[[0.32, 1.1, 0.5], [-0.34, 1.08, -0.6], [0.3, 0.66, -0.5], [-0.28, 0.68, 0.7]].map(([x, y, q]) => caja(0.42, 0.045, 0.05, [x!, y!, 0.78 - abs(x!) * 0.12], '#ff8a3a', [0, x! * 0.6, q!]))), en: [0, 1.35, 0], luz: true, mueve: base },
    ...lados(() => unir(piedra(0.36, [0, -0.3, 0]), piedra(0.38, [0, -0.72, 0.08], [1, 0.75, 1.25])), [0.42, 1.0, -0.1], (o, p, l) => { o.rotation.x = da(p, l > 0 ? 0 : PI, 0.45); }),
    ...lados(() => unir(piedra(0.36, [0.06, -0.4, 0], [1, 1.25, 1]), piedra(0.42, [0.12, -1.1, 0.1], [1, 1.25, 1]), piedra(0.5, [0.12, -1.85, 0.18], [1, 0.8, 1.05])), [1.12, 2.4, 0.1], (o, p, l) => { o.rotation.set(-p.gesto * 2.5 + da(p, l > 0 ? PI : 0, 0.4) + p.flojo * 0.2 - (l > 0 ? planta(p) * (0.85 + rato(p.t, 3.4, 1.2) * sin(p.t * 10) * 0.12) : 0), 0, l * 0.1 - (l > 0 ? planta(p) * 0.62 : 0)); }),
  ];
};
/** Un pájaro de tormenta: el traje se quedó con la capa y la hizo alas. */
const tormenta = (): Parte[] => {
  const N = '#2c3f63', C = '#5a7ea6', D = '#d9b25a', Z = '#ffe066';
  const ala = (): G => piel(paño(14, 8, (u, v) => { const largo = 0.95 - u * 0.45 - (u > 0.1 ? abs(((u * 7) % 1) - 0.5) * 0.35 : 0); return [u * 1.45, sin(u * PI) * 0.2, 0.18 - u * 0.1 - v * largo]; }), (x, _y, z) => (z < -0.42 + x * 0.12 ? Z : z > 0.02 ? D : (x * 5) % 1 < 0.2 ? C : N));
  const cuerpo: NonNullable<Parte['mueve']> = (o, p) => { o.rotation.set(-0.35 + p.anda * 0.35 - p.gesto * 0.4 + p.flojo * 0.5, 0, sin(p.t * 1.2) * 0.06); };
  return [
    { g: unir(piel(lomo([[-0.85, 0.02, 0.03, 0.02], [-0.55, 0, 0.14, 0.12], [-0.1, 0, 0.25, 0.25], [0.28, 0.08, 0.2, 0.22], [0.42, 0.18, 0.13, 0.14]], 18), (x, y) => (y < -0.06 && abs(x) < 0.16 ? '#e9e4d4' : N)), bola(0.19, [0, 0.3, 0.5], N), piel(en(new THREE.ConeGeometry(0.07, 0.28, 8), [0, 0.27, 0.75], [1, 1, 1], [PI / 2, 0, 0]), D), ...[0, 1, 2].map((i) => piel(en(new THREE.ConeGeometry(0.045, 0.36 - i * 0.07, 4), [0, 0.52 - i * 0.05, 0.42 - i * 0.12], [0.5, 1, 1], [-0.7 - i * 0.3, 0, 0]), Z)), ...[-1, 0, 1].map((i) => caja(0.13, 0.03, 0.62, [i * 0.14, 0, -0.95], i ? N : Z, [0, i * 0.25, 0])), ...par(piel(miembro([[0.09, -0.18, 0, 0.035], [0.1, -0.38, -0.06, 0.022], [0.1, -0.46, 0.07, 0.01]], 6, 10), D))), en: [0, 0.6, 0], mueve: cuerpo },
    { g: unir(...par(bola(0.035, [0.13, 0.34, 0.63], '#fff6c8')), ...[[0.06, 0.1, -0.6], [-0.04, -0.02, 0.6], [0.05, -0.13, -0.6]].map(([x, y, q]) => caja(0.045, 0.17, 0.03, [x!, y! + 0.02, 0.3], '#fff0a0', [0, 0, q!]))), en: [0, 0.6, 0], luz: true, mueve: cuerpo },
    ...lados(ala, [0.17, 0.68, 0.08], (o, p, l) => { o.rotation.set(-0.35 + p.anda * 0.3, l * p.flojo * 0.4, l * (sin(p.t * (p.flojo > 0.5 ? 5 : 8)) * (0.45 + p.gesto * 0.25) * (1 - planta(p) * (1 - rato(p.t, 3.2, 1.5)) * 0.85) + 0.12 + p.gesto * 0.3 + planta(p) * 0.16)); }),
  ];
};
/** La armadura sin nadie adentro: el casco, los hombros y los puños flotan cada uno por su lado. */
const hueca = (): Parte[] => {
  const V = '#3f8f86', O = '#2a5f5c', C = '#c07a45', H = '#20262b', placa: Tono = (_x, y) => (y % 0.3 < 0.03 ? C : V);
  return [
    { g: unir(piel(torno([[0.02, 0], [0.24, 0.02], [0.3, 0.2], [0.46, 0.62], [0.42, 0.86], [0.2, 0.95], [0.16, 0.93], [0.36, 0.8], [0.02, 0.5]], 22), placa), tubo(0.15, 0.06, [0, 0.58, 0.44], C, [PI / 2, 0, 0]), aro(0.31, 0.04, [0, 0.18, 0], C, [PI / 2, 0, 0]), ...par(tubo(0.09, 0.42, [0.2, 0.5, -0.42], C)), ...par(tubo(0.12, 0.14, [0.2, 0.24, -0.42], H, [0, 0, 0], 0.15))), en: [0, 0.35, 0], mueve: (o, p) => { o.rotation.set(p.anda * 0.25 + p.flojo * 0.4, 0, sin(p.t * 0.9) * 0.05); } },
    { g: unir(bola(0.1, [0, 0.58, 0.47], '#8ff0ea', [1, 1, 0.5]), ...par(piel(en(new THREE.ConeGeometry(0.11, 0.55, 12), [0.2, -0.1, -0.42], [1, 1, 1], [PI, 0, 0]), (_x, y) => (y > 0 ? '#e9ffff' : '#ff9d4d')))), en: [0, 0.35, 0], luz: true, mueve: (o, p) => { o.rotation.set(p.anda * 0.25 + p.flojo * 0.4, 0, sin(p.t * 0.9) * 0.05); o.scale.y = 1 + sin(p.t * 31) * 0.04; } },
    { g: unir(piel(torno([[0.2, 0], [0.24, 0.05], [0.26, 0.24], [0.2, 0.42], [0.02, 0.5]], 20), placa), caja(0.38, 0.09, 0.1, [0, 0.21, 0.2], H), piel(en(new THREE.ConeGeometry(0.06, 0.36, 4), [0, 0.6, -0.04], [0.5, 1, 2], [-0.25, 0, 0]), C)), en: [0, 1.5, 0], mueve: (o, p) => { o.position.y = 1.5 + sin(p.t * 1.7) * 0.05 - p.flojo * 0.18; o.rotation.set(p.flojo * 0.5, sin(p.t * 0.7) * 0.3, 0); } },
    { g: caja(0.3, 0.035, 0.03, [0, 0.21, 0.255], '#8ff0ea'), en: [0, 1.5, 0], luz: true, mueve: (o, p) => { o.position.y = 1.5 + sin(p.t * 1.7) * 0.05 - p.flojo * 0.18; o.rotation.set(p.flojo * 0.5, sin(p.t * 0.7) * 0.3, 0); } },
    ...lados(() => unir(bola(0.24, [0, 0, 0], placa, [1.1, 0.75, 1]), aro(0.25, 0.025, [0, -0.04, 0], C, [PI / 2, 0, 0])), [0.68, 1.18, 0], (o, p, l) => { o.position.y = 1.18 + sin(p.t * 1.5 + l) * 0.05; o.rotation.z = -l * 0.3; }),
    ...lados(() => unir(tubo(0.13, 0.34, [0, 0.1, 0], placa, [0, 0, 0], 0.17), roca(0.3, 0.28, 0.32, [0, -0.2, 0.02], O), aro(0.165, 0.03, [0, -0.06, 0], C, [PI / 2, 0, 0])), [0.82, 0.62, 0.1], (o, p, l) => { o.position.set(l * (0.82 - p.gesto * 0.4), 0.62 + sin(p.t * 1.9 + l * 2) * 0.07 + p.gesto * 0.45 - p.flojo * 0.3, 0.1 + p.gesto * 0.65 + da(p, l > 0 ? 0 : PI, 0.2)); o.rotation.x = -p.gesto * 1.5; if (l > 0) { const q = planta(p); o.position.x -= q * 0.62; o.position.y += q * 0.36; o.position.z += q * 0.42; o.rotation.set(-p.gesto * 1.5 - q * 0.9, 0, q * 0.9); } }),
  ];
};
/** El escudo se fue solo: dos botas, dos ojos y mucha confianza. */
const escudete = (): Parte[] => {
  const V = '#2f6b4f', M = '#efe4c8', S = '#e9b949', K = '#7a4f33', base: NonNullable<Parte['mueve']> = (o, p) => { o.position.y = 0.82 - p.flojo * 0.18 + abs(sin(p.paso)) * 0.07 * p.anda; o.rotation.set(p.gesto * 0.3 - p.flojo * 0.5 - planta(p) * 0.16, sin(p.t * 1.7) * 0.3 * planta(p), sin(p.paso) * 0.13 * p.anda + sin(p.t * 1.7) * 0.08 * planta(p)); };
  return [
    { g: unir(piel(en(esfera(0.6, 34), [0, 0, -0.02], [1, 1, 0.26]), (x, y) => { const r = Math.hypot(x, y); return r > 0.52 ? S : r > 0.38 ? M : r > 0.33 ? S : V; }), aro(0.59, 0.045, [0, 0, 0], S), ...vuelta(8, (c, s) => bola(0.04, [c * 0.46, s * 0.46, 0.1], S, [1, 1, 0.6], 10)), ...vuelta(8, (c, s, a) => piel(en(new THREE.ConeGeometry(0.045, 0.14, 4), [c * 0.25, -0.08 + s * 0.25, 0.135], [1, 1, 0.4], [0, 0, a - PI / 2]), S)), ...par(caja(0.17, 0.045, 0.04, [0.15, 0.2, 0.17], K, [0, 0, 0.3])), aro(0.2, 0.035, [0, 0, -0.2], K, [0, PI / 2, 0])), en: [0, 0.82, 0], mueve: base },
    { g: unir(...par(bola(0.065, [0.15, 0.1, 0.15], '#ffffff', [1, 1.2, 0.5])), ...par(bola(0.028, [0.145, 0.095, 0.183], '#1c2b22', [1, 1.2, 0.5], 10))), en: [0, 0.82, 0], luz: true, mueve: base },
    ...lados(() => unir(tubo(0.055, 0.24, [0, -0.1, 0], K), bola(0.12, [0, -0.25, 0.05], K, [0.9, 0.62, 1.4]), aro(0.075, 0.028, [0, -0.13, 0], M, [PI / 2, 0, 0])), [0.2, 0.34, 0], (o, p, l) => { o.rotation.x = da(p, l > 0 ? 0 : PI, 0.8); }),
  ];
};
/** La herradura parada en sus dos puntas, como quien usa zancos. */
const herradura = (): Parte[] => {
  const R = '#8c4a5e', H = '#4a515d', E = '#c4cad4', alza: NonNullable<Parte['mueve']> = (o, p) => { o.position.y = 1.55 - p.flojo * 0.35; o.rotation.z = sin(p.paso) * 0.08 * p.anda; o.rotation.x = p.flojo * 0.25; };
  return [
    { g: unir(aro(0.42, 0.17, [0, 0, 0], R, [0, 0, 0], [1, 1.1, 1], PI), ...[-2, -1, 0, 1, 2].map((i) => bola(0.035, [sin(i * 0.5) * 0.42, cos(i * 0.5) * 0.46, 0.16], E, [1, 1, 0.6], 8)), ...par(caja(0.16, 0.04, 0.05, [0.13, 0.6, 0.17], H, [0, 0, -0.25]))), en: [0, 1.55, 0], mueve: alza },
    { g: unir(...par(bola(0.055, [0.13, 0.48, 0.165], '#ffe9f0', [1, 1.3, 0.5]))), en: [0, 1.55, 0], luz: true, mueve: alza },
    ...lados(() => unir(tubo(0.165, 1.0, [0, -0.46, 0], R, [0, 0, 0], 0.15), tubo(0.155, 0.5, [0, -1.2, 0], E, [0, 0, 0], 0.14), tubo(0.19, 0.12, [0, -1.48, 0.02], H, [0, 0, 0], 0.22)), [0.42, 1.55, 0], (o, p, l) => { o.position.y = 1.55 - p.flojo * 0.02; o.rotation.set(da(p, l > 0 ? 0 : PI, 0.42) - (l > 0 ? planta(p) * rato(p.t, 2.6, 1.3) * abs(sin(p.t * 8)) * 0.3 : 0), 0, l * p.flojo * 0.3); }),
    { g: unir(...[-1, 1].map((l) => caja(0.03, 0.42, 0.03, [0, 0.05, 0], '#d08aa4', [0, 0, l * 0.5]))), en: [0, 1.15, 0], luz: true, mueve: (o, p) => { o.rotation.z = p.t * 5; o.scale.setScalar(0.35 + p.gesto * 1.1); } },
    ...orbita(7, 0.95, 1.35, 1.3, (i) => tallada(piel(new THREE.OctahedronGeometry(0.07 + (i % 3) * 0.02), i % 2 ? E : '#c98a5a'), 0)),
  ];
};

/** Los seis rivales. Nadie es el único que sigue pareciendo una persona, sólo que del doble de alto. */
export const RIVALES_FORMAS: Readonly<Record<Rol, Forma>> = {
  hilo: { mide: 2.85, medio: 0.35, alto: 2.3, radio: 1, centro: 1.55, partes: tijereta },
  coloso: { mide: 3.9, medio: 0.75, alto: 2.7, radio: 1.5, centro: 1.9, partes: derrumbe },
  centella: { mide: 2.7, medio: 0.4, alto: 2, radio: 0.85, centro: 1.2, flota: 0.45, partes: apagon },
  armazon: { mide: 1.7, medio: 0.6, alto: 1.3, radio: 0.95, centro: 0.8, partes: oxido },
  baluarte: { mide: 2.3, medio: 0.6, alto: 1.9, radio: 1.1, centro: 1.35, partes: ariete },
  iman: { mide: 1.35, medio: 0.32, alto: 1.2, radio: 0.62, centro: 0.65, partes: polo },
};
export const ALIADOS_FORMAS: Readonly<Record<Rol, Forma>> = {
  hilo: { mide: 0.95, medio: 0.35, alto: 0.9, radio: 0.5, centro: 0.55, partes: ovillo },
  coloso: { mide: 3.2, medio: 0.7, alto: 2.6, radio: 1.4, centro: 1.7, partes: pedrusco },
  centella: { mide: 1.2, medio: 0.4, alto: 1.9, radio: 0.7, centro: 0.7, flota: 1.3, partes: tormenta },
  armazon: { mide: 2.3, medio: 0.45, alto: 2.2, radio: 0.8, centro: 0.9, flota: 0.4, partes: hueca },
  baluarte: { mide: 1.45, medio: 0.38, alto: 1.4, radio: 0.7, centro: 0.8, partes: escudete },
  iman: { mide: 2.2, medio: 0.45, alto: 2.1, radio: 0.8, centro: 1.4, partes: herradura },
};
/** Percha de tres metros: el traje de siempre, estirado. */
export const NADIE_FORMA: Omit<Forma, 'partes'> & { estira: Tres } = { mide: 3.3, medio: 0.4, alto: 2.5, radio: 1, centro: 1.7, estira: [1.3, 1.85, 1.3] };
export const TODAS: readonly Forma[] = ROLES.flatMap((q) => [RIVALES_FORMAS[q], ALIADOS_FORMAS[q]]);
