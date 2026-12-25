import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { paño, piel } from '../../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const HIERRO = '#5d6168', CLARO = '#8b9098', OSCURO = '#34363b', COBRE = '#b8693f', BRONCE = '#c2914a', MADERA = '#5f4433', CUERO = '#6e4630', PIEDRA = '#4a4a50', PAPEL = '#e6d6b2', ROJO = '#8f2f22', FUEGO = '#ff9a3c', BRASA = '#ff5a1c';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.008), color, pos, [1, 1, 1], giro);
const vara = (p: Tres[], r: number, color: Color, punta = 1, tramos = p.length * 3, lados = 7) => pieza(tubo(p, r, punta, tramos, lados), color, [0, 0, 0]);
const cilindro = (r: number, largo: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], lados = 18) => pieza(new THREE.CylinderGeometry(r, r, largo, lados), color, pos, [1, 1, 1], giro);
const aro = (r: number, g: number, color: Color, pos: Tres, giro: Tres = [Math.PI / 2, 0, 0]) => pieza(new THREE.TorusGeometry(r, g, 7, 28), color, pos, [1, 1, 1], giro);
const ACOSTADO: Tres = [Math.PI / 2, 0, 0], DE_LADO: Tres = [0, 0, Math.PI / 2];

/** Una rueda dentada de frente a +z, centrada en el origen. `r` es el radio donde se toca con otra. */
export function rueda(r: number, dientes: number, color: Color, hondo = 0.16): G {
  const alto = Math.min(0.085, r * 0.2), f = new THREE.Shape(), paso = (Math.PI * 2) / dientes;
  for (let i = 0; i < dientes; i++) for (const [k, q] of [[-0.27, r - alto], [-0.15, r + alto * 0.8], [0.15, r + alto * 0.8], [0.27, r - alto]] as const) {
    const a = (i + k) * paso, x = Math.cos(a) * q, y = Math.sin(a) * q;
    if (!i && k === -0.27) f.moveTo(x, y); else f.lineTo(x, y);
  }
  f.closePath();
  const adentro = r - alto - r * 0.17, cubo = r * 0.27, rayos = r > 1 ? 6 : r > 0.6 ? 5 : 4;
  // Los huecos entre rayo y rayo.
  for (let i = 0; i < rayos; i++) {
    const h = new THREE.Path(), a0 = (i / rayos) * Math.PI * 2, a1 = ((i + 1) / rayos) * Math.PI * 2, m = 0.055 + r * 0.02;
    h.absarc(0, 0, adentro, a0 + m / adentro, a1 - m / adentro, false); h.absarc(0, 0, cubo, a1 - m / cubo, a0 + m / cubo, true); h.closePath();
    f.holes.push(h);
  }
  return unir(pieza(new THREE.ExtrudeGeometry(f, { depth: hondo, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -hondo / 2), color, [0, 0, 0]),
    cilindro(r * 0.17, hondo * 1.7, CLARO, [0, 0, 0], ACOSTADO), cilindro(r * 0.075, hondo * 2.1, OSCURO, [0, 0, 0], ACOSTADO, 6), ...vuelta(rayos, (c, s) => pieza(bola(0.022 + r * 0.008, 7), OSCURO, [c * (adentro + r * 0.08), s * (adentro + r * 0.08), hondo / 2])),
    // Una muesca clara, para que se note que gira.
    cilindro(r * 0.055, 0.02, '#e8c98a', [(adentro + r * 0.09) * Math.cos(Math.PI / rayos), (adentro + r * 0.09) * Math.sin(Math.PI / rayos), hondo / 2 + 0.005], ACOSTADO));
}
/** Un eje que sale de la pared, donde se calza una rueda. */
export const eje = (): G => unir(cilindro(0.17, 0.08, OSCURO, [0, 0.5, -0.45], ACOSTADO), ...vuelta(4, (c, s) => pieza(bola(0.022, 7), CLARO, [c * 0.12, 0.5 + s * 0.12, -0.4])), cilindro(0.07, 0.6, CLARO, [0, 0.5, -0.2], ACOSTADO, 12), cilindro(0.1, 0.05, BRONCE, [0, 0.5, 0.1], ACOSTADO, 6));
/** La rueda de adorno, contra una pared. */
export const engranaje = (): G => unir(rueda(0.4, 12, BRONCE, 0.12).translate(0, 0.5, -0.36), cilindro(0.06, 0.14, OSCURO, [0, 0.5, -0.44], ACOSTADO));

/** La rueda grande de la entrada. */
export const mayor = (): G => unir(rueda(1.45, 22, COBRE, 0.2).translate(0, 0.5, -0.3), rueda(0.5, 9, BRONCE, 0.12).translate(0, 0.5, -0.12));

/** Rejilla de hierro, para caminar arriba de la lava. */
export const rejilla = (): G => unir(...[-0.46, 0.46].flatMap((k) => [caja([1, 0.14, 0.08], OSCURO, [0, 0.93, k]), caja([0.08, 0.14, 1], OSCURO, [k, 0.93, 0])]), ...[-0.3, -0.15, 0, 0.15, 0.3].map((x) => caja([0.045, 0.1, 0.92], HIERRO, [x, 0.94, 0])), ...[-0.22, 0.22].map((z) => caja([0.92, 0.05, 0.05], HIERRO, [0, 0.9, z])));

/** Farol colgante de hierro y cobre, con una brasa adentro. */
export const farol = (): G => unir(
  ...[0.96, 0.88, 0.8].map((y, i) => pieza(new THREE.TorusGeometry(0.035, 0.01, 5, 10), OSCURO, [0, y, 0], [1, 1.35, 1], [0, i % 2 ? Math.PI / 2 : 0, 0])), pieza(torno([[0, 0.76], [0.06, 0.75], [0.2, 0.63], [0.23, 0.6], [0.21, 0.59], [0, 0.62]], 6), COBRE, [0, 0, 0]),
  ...vuelta(6, (c, s) => vara([[c * 0.19, 0.6, s * 0.19], [c * 0.2, 0.42, s * 0.2], [c * 0.13, 0.22, s * 0.13]], 0.013, OSCURO, 1, 5, 5)), aro(0.2, 0.013, OSCURO, [0, 0.42, 0]), pieza(torno([[0, 0.12], [0.05, 0.14], [0.14, 0.2], [0.15, 0.24], [0, 0.24]], 6), COBRE, [0, 0, 0]),
);
export const luzFarol = (): G => vidriar(torno([[0.02, 0.24], [0.115, 0.26], [0.165, 0.42], [0.155, 0.58], [0.02, 0.6]], 12), (_x, y) => (y > 0.5 ? '#ffd48a' : y > 0.36 ? FUEGO : BRASA), 0.8, 1.55);

/** Un cuenco de hierro sobre tres patas. Frío, tiene cenizas. */
const cuenco = (): G[] => [
  pieza(torno([[0, 0.5], [0.2, 0.52], [0.36, 0.64], [0.43, 0.8], [0.4, 0.81], [0.33, 0.68], [0.18, 0.59], [0, 0.58]], 22), HIERRO, [0, 0, 0]), aro(0.42, 0.025, COBRE, [0, 0.8, 0]),
  ...vuelta(3, (c, s) => vara([[c * 0.4, 0, s * 0.4], [c * 0.2, 0.26, s * 0.2], [c * 0.3, 0.6, s * 0.3]], 0.034, OSCURO, 0.8)), aro(0.24, 0.016, OSCURO, [0, 0.24, 0]),
];
export const frio = (): G => unir(...cuenco(), pieza(new THREE.SphereGeometry(0.33, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#6d6763', [0, 0.66, 0], [1, 0.25, 1]));
export const pebetero = (): G => unir(...cuenco(), ...vuelta(7, (c, s, a, i) => pieza(new THREE.DodecahedronGeometry(0.09 + (i % 3) * 0.02), i % 2 ? '#3a2a26' : '#c9482a', [c * 0.2, 0.74, s * 0.2], [1, 0.8, 1], [a, i, 0])));
export const llama = (): G => unir(...([[0, 0, 0.17, 0.62, FUEGO], [0.09, 0.05, 0.11, 0.42, BRASA], [-0.1, 0.02, 0.1, 0.36, BRASA], [0.01, -0.1, 0.1, 0.4, BRASA], [0, 0, 0.08, 0.36, '#ffe9a8']] as const).map(([x, z, r, alto, c]) => vidriar(torno([[0.01, 0], [r, alto * 0.22], [r * 0.7, alto * 0.55], [0.01, alto]], 9).translate(x, 0.7, z), c, 0.78, 1.7)));

/** Paño negro con una rueda dentada y una llama. */
export const estandarte = (): G => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5, corte = u > 0.72 ? 1 - Math.abs(x) * (u - 0.72) * 1.4 : 1; return [x * 0.74, 0.94 - u * 1.5 * corte, -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (y > 0.86 || Math.abs(x) > 0.33 ? COBRE : y < -0.2 && Math.abs(x) < 0.06 ? COBRE : '#2b2527'), 0.05),
  cilindro(0.028, 0.96, HIERRO, [0, 0.97, -0.4], DE_LADO, 8), ...[-0.48, 0.48].map((x) => pieza(new THREE.BoxGeometry(0.07, 0.07, 0.07), COBRE, [x, 0.97, -0.4], [1, 1, 1], [0.7, 0, 0.7])), rueda(0.24, 10, COBRE, 0.02).translate(0, 0.36, -0.365), piel(paño(6, 6, (u, v) => [(v - 0.5) * 0.12 * Math.sin(Math.min(1, u + 0.15) * Math.PI), 0.44 - u * 0.17, -0.345]), '#ffb04a', 0.02),
);

/** El martillo pilón: la base y el cilindro de arriba. Las columnas son vigas, y la maza se dibuja aparte porque se mueve. */
export const martillo = (): G => unir(
  caja([0.98, 0.3, 1.3], PIEDRA, [0, 0.15, 0]), caja([0.9, 0.34, 0.8], HIERRO, [0, 0.46, 0]), caja([1.05, 0.12, 0.92], CLARO, [0, 0.68, 0]),
  ...[-1, 1].map((k) => caja([0.06, 3.4, 0.2], BRONCE, [k * 0.47, 2.3, 0])), cilindro(0.34, 0.9, COBRE, [0, 5.45, 0]), ...[5.05, 5.45, 5.85].map((y) => aro(0.34, 0.035, BRONCE, [0, y, 0])),
  vara([[0.3, 5.6, 0], [0.9, 5.7, 0], [1.62, 5.2, 0], [1.62, 0.02, 0]], 0.06, COBRE, 1, 18), aro(0.16, 0.022, ROJO, [1.62, 1.4, 0.08], [0, 0, 0]),
);
/** La maza, con el vástago. El origen es donde golpea. */
export const maza = (): G => unir(caja([0.72, 0.62, 0.6], CLARO, [0, 0.31, 0]), caja([0.8, 0.12, 0.68], OSCURO, [0, 0.5, 0]), cilindro(0.11, 2.6, '#a7acb3', [0, 1.9, 0]), caja([0.9, 0.18, 0.24], HIERRO, [0, 0.72, 0]));
/** Lo que se está forjando. */
export const pieza_ = (): G => vidriar(new THREE.BoxGeometry(0.44, 0.09, 0.3).translate(0, 0.785, 0), FUEGO, 0.95, 1.7);

/** Un fuelle grande, con palanca. */
export const fuelle = (): G => unir(
  caja([0.94, 0.1, 0.9], MADERA, [0, 0.05, 0]), ...[0.12, 0.24, 0.36, 0.48].map((y, i) => pieza(new THREE.CylinderGeometry(0.36, 0.41, 0.12, 20), i % 2 ? CUERO : '#583626', [0, y + 0.02, 0])), pieza(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), MADERA, [0, 0.59, 0]), aro(0.42, 0.014, HIERRO, [0, 0.59, 0]), ...vuelta(8, (c, s) => pieza(bola(0.018, 6), BRONCE, [c * 0.36, 0.63, s * 0.36])),
  vara([[-0.4, 0.05, -0.38], [-0.4, 1.2, -0.38]], 0.04, HIERRO), vara([[-0.52, 1.2, -0.5], [0, 1.1, 0.02], [0.44, 1.02, 0.44]], 0.036, MADERA), vara([[0, 1.1, 0.02], [0, 0.62, 0]], 0.02, HIERRO), pieza(new THREE.ConeGeometry(0.11, 0.4, 12), COBRE, [0, 0.2, -0.5], [1, 1, 1], [-Math.PI / 2, 0, 0]),
);
/** Un torno de metal: la pieza entre dos puntas, y una rueda grande que lo mueve. */
export const torno_ = (): G => unir(
  caja([0.98, 0.1, 0.4], HIERRO, [0, 0.6, 0]), ...[-0.4, 0.4].map((x) => caja([0.12, 0.56, 0.44], OSCURO, [x, 0.28, 0])), caja([0.2, 0.34, 0.3], HIERRO, [-0.36, 0.8, 0]), caja([0.14, 0.28, 0.24], HIERRO, [0.38, 0.78, 0]), pieza(torno([[0, -0.3], [0.05, -0.3], [0.05, -0.18], [0.11, -0.16], [0.11, -0.02], [0.06, 0], [0.06, 0.12], [0.09, 0.14], [0.09, 0.22], [0.03, 0.28], [0, 0.28]], 18), BRONCE, [0.02, 0.86, 0], [1, 1, 1], DE_LADO),
  rueda(0.28, 14, COBRE, 0.07).rotateY(Math.PI / 2).translate(-0.47, 0.82, 0), caja([0.12, 0.12, 0.2], CLARO, [0.08, 0.7, 0.14]), vara([[0.08, 0.78, 0.2], [0.08, 0.84, 0.08]], 0.014, CLARO), ...[0, 1, 2, 3, 4].map((i) => aro(0.03, 0.006, '#c9b08a', [-0.2 + i * 0.1, 0.02, 0.26 + (i % 2) * 0.08], [Math.PI / 2, 0.4, 0])),
);
/** Una prensa de tornillo, con un volante arriba. */
export const prensa = (): G => unir(
  caja([0.8, 0.24, 0.6], PIEDRA, [0, 0.12, 0]), caja([0.5, 0.1, 0.44], CLARO, [0, 0.29, 0]), ...[-0.33, 0.33].map((x) => vara([[x, 0.2, 0], [x, 1.1, 0]], 0.05, HIERRO)), caja([0.86, 0.16, 0.26], HIERRO, [0, 1.12, 0]), cilindro(0.055, 0.9, BRONCE, [0, 1.05, 0]), ...[0.72, 0.8, 0.88, 0.96, 1.26, 1.34].map((y) => aro(0.058, 0.012, OSCURO, [0, y, 0])), caja([0.42, 0.1, 0.36], OSCURO, [0, 0.62, 0]),
  aro(0.34, 0.03, COBRE, [0, 1.5, 0]), ...vuelta(4, (c, s) => vara([[0, 1.5, 0], [c * 0.34, 1.5, s * 0.34]], 0.018, COBRE, 1, 2, 5)), ...[-1, 1].map((k) => pieza(bola(0.075, 10), OSCURO, [k * 0.34, 1.52, 0])),
);
/** Un crisol volcado sobre moldes, con el metal cayendo. */
export const crisol = (): G => unir(
  ...[-0.42, 0.42].flatMap((x) => [vara([[x, 0, -0.1], [x, 0.95, -0.1]], 0.05, HIERRO), caja([0.16, 0.06, 0.4], OSCURO, [x, 0.03, -0.1])]), cilindro(0.03, 0.92, CLARO, [0, 0.86, -0.1], DE_LADO, 8), pieza(torno([[0, -0.26], [0.2, -0.24], [0.27, -0.1], [0.3, 0.18], [0.33, 0.2], [0.27, 0.21], [0.24, 0.02], [0, -0.16]], 22), OSCURO, [0, 0.84, -0.1], [1, 1, 1], [0.6, 0, 0]),
  caja([0.62, 0.16, 0.34], '#8a6a4c', [0, 0.08, 0.3]), aro(0.34, 0.02, ROJO, [-0.5, 0.86, -0.1], [0, Math.PI / 2, 0]),
);
export const metal = (): G => unir(vidriar(new THREE.CircleGeometry(0.25, 20).rotateX(-Math.PI / 2 + 0.6).translate(0, 0.94, -0.02), FUEGO, 0.95, 1.8), vidriar(tubo([[0, 0.92, 0.15], [0, 0.78, 0.25], [0, 0.16, 0.28]], 0.03, 0.7, 9, 7), '#ffcf6a', 0.95, 1.9), vidriar(new THREE.BoxGeometry(0.5, 0.02, 0.2).translate(0, 0.17, 0.3), BRASA, 0.95, 1.7));

/** Un atril de hierro con el libro de pedidos, y una hoja arrancada. */
export const libro = (): G => unir(
  pieza(torno([[0, 0], [0.26, 0], [0.24, 0.06], [0.06, 0.1], [0.05, 0.74], [0, 0.75]], 14), HIERRO, [0, 0, 0]), caja([0.78, 0.05, 0.56], OSCURO, [0, 0.84, 0], [0.42, 0, 0]), caja([0.74, 0.05, 0.5], ROJO, [0, 0.885, 0.01], [0.42, 0, 0]),
  ...[-1, 1].map((k) => piel(paño(5, 8, (u, v) => { const x = v * 0.34, z = (u - 0.5) * 0.44; return [k * x, 0.925 + Math.sin(v * Math.PI) * 0.03 - z * Math.sin(0.42), z * Math.cos(0.42) + 0.02]; }), (_x, _y, z) => (Math.floor((z + 1) * 26) % 2 ? PAPEL : '#cdbb94'), 0.03)), piel(paño(4, 3, (u, v) => [0.02 + v * 0.05 * (1 + Math.sin(u * 23) * 0.5), 0.97 - (u - 0.5) * 0.17, (u - 0.5) * 0.4 + 0.02]), PAPEL, 0.03),
);
/** La mesa del molde escondido: cinco llaves en hueco y una orden de trabajo. */
export const molde = (): G => unir(
  caja([1, 0.12, 0.7], PIEDRA, [0, 0.62, 0]), ...[-0.38, 0.38].map((x) => caja([0.16, 0.58, 0.56], PIEDRA, [x, 0.29, 0])), caja([0.86, 0.1, 0.42], '#8a6a4c', [0, 0.72, -0.08]),
  ...[0, 1, 2, 3, 4].flatMap((i) => { const x = -0.32 + i * 0.16; return [aro(0.036, 0.013, '#2a1d17', [x, 0.772, -0.2]), caja([0.018, 0.012, 0.2], '#2a1d17', [x, 0.772, -0.06]), ...[0, 1].map((k) => caja([0.05, 0.012, 0.018], '#2a1d17', [x + 0.022, 0.772, 0.0 + k * 0.045 - (i % 2) * 0.02]))]; }),
  caja([0.3, 0.006, 0.2], PAPEL, [0.18, 0.685, 0.24], [0, 0.2, 0]), cilindro(0.028, 0.012, ROJO, [0.28, 0.692, 0.28], [0, 0, 0], 10), pieza(bola(0.05, 8), '#d8b24a', [-0.3, 0.71, 0.24], [1, 0.4, 1]), pieza(bola(0.045, 8), '#d8b24a', [-0.2, 0.7, 0.27], [1, 0.4, 1]),
);
export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
