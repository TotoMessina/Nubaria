import * as THREE from 'three';
import { corteEn, en, esfera, miembro, paño, par, piel, torso, type Corte, type Tono } from '../../render/animales';
import { deCuerpo, deTubo, escamar, type Superficie } from '../../render/escamas';
import { brasa, entreTonos, Manto, ojazo, sobreojo, type Ojo } from '../../render/manto';
import { como, completar, type Materia } from '../../render/materias';
import { cristal, unir, vuelta, type Tres } from '../../render/piezas';
import { arco, flecha } from './modelos';

type G = THREE.BufferGeometry;
type Punto = [x: number, y: number, z: number, r: number];
export const PARTES = ['tronco', 'cabeza', 'ojos', 'brazo', 'otroBrazo', 'pierna', 'otraPierna'] as const;
export type Parte = (typeof PARTES)[number];
/** Un cuerpo. Cada parte se arma recién cuando hace falta. Brazos y piernas cuelgan de su articulación, que queda en el origen; el segundo de cada par es el de +x. */
export interface Molde { partes: Record<Parte, () => G>; /** Alturas y anchos de las articulaciones. */ cuello: number; hombro: [number, number]; cadera: [number, number]; brilla: string }

/* ---- Herramientas ---- */
const de = (m: Materia) => (g: G, tono: Tono, variacion = 0.07): G => completar(piel(g, tono, variacion), m);
const carne = de('piel'), trapo = de('algodon'), venda = de('lino'), cuero = de('cuero'), hierro = de('hierro'), metal = de('metal'), mate = de('mate'), fuego = de('fuego'), loza = de('loza');
const nube = (x: number, y: number, z: number) => (Math.sin(x * 23 + z * 11) + Math.sin(y * 19 - z * 17 + 2) + Math.sin(x * 13 - y * 29 + z * 9)) / 3;
/** La piel de un `torso`. `a` da la vuelta: −π/2 es adelante y 0, +x. */
const deTorso = (cortes: Corte[]): Superficie => { const s = deCuerpo(cortes.map(([alto, z, an, fo]) => [alto, -z, an, fo])); return (u, a, f) => { const p = s(u, a, f); return p.set(p.x, p.z, -p.y); }; };
const FRENTE = -Math.PI / 2;
/** Una tela apoyada sobre esa piel. */
const sobre = (s: Superficie, filas: number, columnas: number, f: (u: number, v: number) => [u: number, a: number, fuera: number]) => paño(filas, columnas, (u, v) => { const [t, a, fuera] = f(u, v), p = s(Math.max(0, Math.min(1, t)), a, fuera); return [p.x, p.y, p.z]; });
/** Banda que da la vuelta, inclinada, con los bordes metidos hacia adentro. */
const banda = (s: Superficie, u0: number, ancho: number, { ladea = 0, fase = 0, fuera = 0.014, desde = 0, hasta = Math.PI * 2, columnas = 24 } = {}) =>
  sobre(s, 4, columnas, (u, v) => { const a = desde + (hasta - desde) * v; return [u0 + ladea * Math.sin(a + fase) + (u - 0.5) * ancho, a, fuera * (0.25 + 0.75 * Math.sin(Math.PI * u))]; });
/** Borde de tela rota: cae desde `y` en puntas desparejas. */
const jiron = (x: number, y: number, z: number, rx: number, rz: number, largo: number, puntas: number, abre = 0.16) => paño(5, puntas * 6, (u, v) => {
  const a = v * Math.PI * 2, d = v * puntas, i = Math.floor(d) % puntas, f = d - Math.floor(d), l = largo * (0.4 + (0.35 + 0.25 * Math.sin(i * 5.1)) * Math.sin(Math.PI * f)), k = 1 + abre * u + 0.04 * Math.sin(a * puntas);
  return [x + Math.cos(a) * rx * k, y - u * l, z + Math.sin(a) * rz * k];
});
/** Mancha de borde limpio pintada sobre la cara de un `torso`: `borde` da el medio ancho y el medio alto para cada ángulo. */
const mancha = (cortes: Corte[], cx: number, cy: number, borde: (a: number) => [number, number], fuera = 0.0025) => {
  const s = cortes.map(([alto, z, an, fo]): Corte => [alto, z, an, fo]), z = (x: number, y: number) => { const [, c, an, fo] = corteEn(s, y); return c + (fo + fuera) * Math.sqrt(Math.max(0, 1 - (x / (an + fuera)) ** 2)); };
  return paño(5, 28, (u, v) => { const a = v * Math.PI * 2, [rx, ry] = borde(a), x = cx + Math.cos(a) * rx * u, y = cy + Math.sin(a) * ry * u; return [x, y, z(x, y)]; });
};
/** Bloque de esquinas gastadas; `tono` recibe cuánto de borde tiene ese punto, de 0 a 1, además de hacia dónde mira. */
function bloque(an: number, al: number, fo: number, pos: Tres, tono: (borde: number, arriba: number, n: number) => string, m: Materia = 'mate', { giro = [0, 0, 0] as Tres, filo = 5, irregular = 0.05, lados = 20 } = {}): G {
  const g = new THREE.SphereGeometry(1, lados, Math.round(lados * 0.7)), p = g.getAttribute('position'), s = pos[0] * 7 + pos[1] * 13 + pos[2] * 5, medio = [an / 2, al / 2, fo / 2] as const;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)] as const, k = (Math.abs(v[0]) ** filo + Math.abs(v[1]) ** filo + Math.abs(v[2]) ** filo) ** (-1 / filo) * (1 + irregular * (Math.sin(v[0] * 3.1 + s) + Math.sin(v[1] * 4.3 + s * 2) + Math.sin(v[2] * 3.7 - s)) * 0.6);
    p.setXYZ(i, v[0] * k * medio[0], v[1] * k * medio[1], v[2] * k * medio[2]);
  }
  g.computeVertexNormals();
  const matriz = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(1, 1, 1)), vuelve = matriz.clone().invert(), q = new THREE.Vector3();
  return completar(piel(g.applyMatrix4(matriz), (x, y, z, arriba) => {
    q.set(x, y, z).applyMatrix4(vuelve);
    const l = [Math.abs(q.x) / medio[0], Math.abs(q.y) / medio[1], Math.abs(q.z) / medio[2]].sort((a, b) => b - a);
    return tono(Math.max(0, Math.min(1, (l[1]! - 0.72) * 4)), arriba, nube(x + s, y, z));
  }, 0.05), m);
}
/** Lenguas de fuego que salen de un punto. */
const llamas = (lista: [x: number, y: number, z: number, alto: number, dx: number, dz: number][], r = 0.035, baja = 1) => unir(...lista.map(([x, y, z, alto, dx, dz], i) => fuego(
  miembro([[x, y, z, r * 0.9], [x + dx * 0.3, y + alto * 0.3 * baja, z + dz * 0.3, r], [x + dx * 0.9 + (i % 2 ? 0.02 : -0.02), y + alto * 0.65 * baja, z + dz * 0.75, r * 0.55], [x + dx, y + alto * baja, z + dz, 0.003]], 8, 12),
  (_x, yy) => entreTonos('#ffc85a', '#f2440c', ((yy - y) * baja) / alto * 1.25), 0)));
/** Cúpula abierta abajo, del radio 1 al de cada eje. */
const cupula = (r: Tres, pos: Tres, abre = 1.6, giro: Tres = [0, 0, 0]) => en(paño(7, 20, (u, v) => { const t = 0.001 + u * abre, a = v * Math.PI * 2; return [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; }), pos, r, giro);
const mirada = (ojos: Ojo[], tapa: string, abre: number[]) => unir(...ojos.flatMap((o, i) => [...ojazo(o).map((g) => completar(g, 'loza')), carne(sobreojo(o, tapa, abre[i]), tapa)]));

/* ---- Errantes ---- */
interface Errado { piel: string; hondo: string; tela: string; otra: string; roto: string; pantalon: string; pelo: string; capataz?: boolean }
const CABEZA: Corte[] = [[-0.06, 0, 0.055, 0.055], [0, 0.03, 0.08, 0.09], [0.06, 0.045, 0.12, 0.125], [0.14, 0.02, 0.15, 0.15], [0.23, 0, 0.165, 0.165], [0.32, -0.02, 0.135, 0.14], [0.37, -0.03, 0.065, 0.075], [0.385, -0.03, 0.01, 0.012]];
const PECHO: Corte[] = [[0.7, 0, 0.15, 0.11], [0.82, 0, 0.165, 0.12], [1, 0.015, 0.175, 0.13], [1.18, 0, 0.205, 0.135], [1.3, -0.015, 0.16, 0.11], [1.37, -0.005, 0.075, 0.075]];
const OJOS: Ojo[] = [{ pos: [0.072, 0.205, 0.118], dir: [0.14, -0.02, 1], r: 0.056, iris: '#c9d64a', pupila: 0.34, lados: 16 }, { pos: [-0.072, 0.195, 0.122], dir: [-0.14, 0.02, 1], r: 0.045, iris: '#c9d64a', pupila: 0.4, lados: 16 }];
const mano = (y: number, tono: string, una: string) => unir(
  carne(en(esfera(0.045, 12), [0, y, 0.035], [0.9, 1.15, 0.75]), tono),
  ...[-1.5, -0.5, 0.5, 1.5].flatMap((k) => { const l = 0.115 - Math.abs(k) * 0.012; return [carne(miembro([[k * 0.017, y - 0.03, 0.04, 0.015], [k * 0.024, y - 0.035 - l * 0.5, 0.058, 0.0145], [k * 0.025, y - 0.03 - l, 0.046, 0.011]], 7, 9), tono), cuero(miembro([[k * 0.025, y - 0.022 - l, 0.05, 0.009], [k * 0.026, y - 0.05 - l, 0.05, 0.001]], 5, 5), una)]; }),
  carne(miembro([[0.035, y + 0.01, 0.045, 0.015], [0.055, y - 0.03, 0.07, 0.014], [0.05, y - 0.065, 0.08, 0.009]], 7, 9), tono),
);
const bota = (y: number, tono: string) => unir(
  cuero(miembro([[0, y + 0.2, 0, 0.066], [0, y + 0.1, 0, 0.062], [0, y + 0.045, 0.01, 0.06]], 14, 9), tono), cuero(en(esfera(0.07, 14), [0, y + 0.045, 0.06], [0.95, 0.72, 1.55]), tono),
  mate(en(esfera(0.074, 14), [0, y + 0.014, 0.052], [0.98, 0.2, 1.58]), '#2a211c'), cuero(en(new THREE.TorusGeometry(0.066, 0.012, 8, 18).rotateX(Math.PI / 2), [0, y + 0.2, 0]), entreTonos(tono, '#ffffff', 0.15)),
);
function errado(p: Errado): Molde {
  const tono: Tono = (x, y, z) => { const n = nube(x * 1.3, y * 1.3, z * 1.3); return n > 0.35 ? entreTonos(p.piel, p.hondo, (n - 0.35) * 1.1) : p.piel; };
  const s = deTorso(PECHO), sc = deTorso(CABEZA), tela: Tono = (x, y, z) => { const n = nube(x, y, z); return p.capataz && (Math.abs(((x + 1) * 24) % 2 - 1) < 0.24 || Math.abs((y * 24) % 2 - 1) < 0.24) ? p.otra : entreTonos(p.tela, '#20242a', Math.max(0, n) * 0.35 + Math.max(0, 0.86 - y) * 1.6); };
  const brazo = (roto: boolean) => unir(
    trapo(miembro([[0, 0.035, 0, 0.055], [0, -0.02, 0, 0.073], [0, -0.12, 0, 0.068], [0, -0.21, 0.005, 0.064]], 16, 12), (x, y, z) => tela(x, y + 1, z, 0)), trapo(jiron(0, -0.19, 0.004, 0.063, 0.063, 0.09, roto ? 5 : 7, 0.1), entreTonos(p.tela, '#20242a', 0.2)),
    carne(miembro([[0, -0.14, 0, 0.04], [0, -0.27, 0.008, 0.042], [0, -0.36, 0.022, 0.039], [0, -0.48, 0.034, 0.029]], 12, 14), tono),
    ...(roto ? [0, 1, 2].map((k) => venda(banda(deTubo([[0, -0.26, 0.008, 0.042], [0, -0.36, 0.022, 0.039], [0, -0.48, 0.034, 0.029]]), 0.3 + k * 0.2, 0.26, { ladea: 0.05, fase: k * 2, fuera: 0.009 }), entreTonos('#cbbf9f', '#8d8064', k * 0.3))) : []),
    mano(-0.515, p.piel, '#4c4a38'),
  );
  const pantalon: Tono = (x, y, z) => entreTonos(p.pantalon, '#1e1a18', Math.max(0, nube(x, y, z)) * 0.4 + Math.max(0, -y - 0.35)), pierna = (baja: number, calzado: boolean) => unir(
    trapo(miembro([[0, 0.05, 0, 0.085], [0, -0.06, 0.004, 0.094], [0, -0.3, 0.016, 0.076], [0, baja, 0.004, 0.072]], 16, 16), pantalon), trapo(jiron(0, baja + 0.02, 0.004, 0.072, 0.072, 0.1, 6, 0.08), entreTonos(p.pantalon, '#1e1a18', 0.3)),
    ...(calzado ? [] : [trapo(sobre(deTubo([[0, 0, 0.004, 0.094], [0, -0.3, 0.016, 0.076]]), 5, 7, (u, v) => [0.75 + u * 0.32, -Math.PI / 2 + (v - 0.5) * 1.3, 0.007]), p.roto)]),
    carne(miembro([[0, baja + 0.1, 0, 0.045], [0, -0.6, -0.008, 0.044], [0, -0.75, 0, 0.034]], 12, 10), tono),
    ...(calzado ? [bota(-0.8, '#4a3526')] : [carne(en(esfera(0.055, 12), [0, -0.768, 0.05], [0.95, 0.55, 1.6]), tono), ...[-1.5, -0.5, 0.5, 1.5].map((k) => carne(en(esfera(0.017 + (k < -1 ? 0.007 : 0), 8), [k * 0.024, -0.778, 0.135 - Math.abs(k + 0.7) * 0.008]), p.piel))]),
  );
  const casco = () => [
    hierro(cupula([0.187, 0.17, 0.2], [0, 0.262, -0.012], 1.62), (x, y, z) => entreTonos('#d39a2f', '#7a5a34', Math.max(0, nube(x, y, z)) * 0.9)), hierro(en(new THREE.TorusGeometry(0.19, 0.016, 8, 32).rotateX(Math.PI / 2), [0, 0.255, 0.004], [1.03, 0.8, 1.2]), '#8b642b'),
    hierro(miembro([[0, 0.3, 0.19, 0.016], [0, 0.42, 0.08, 0.02], [0, 0.44, -0.05, 0.02], [0, 0.32, -0.2, 0.016]], 8, 18), '#a87927'),
    metal(en(new THREE.CylinderGeometry(0.05, 0.04, 0.05, 18).rotateX(Math.PI / 2), [0, 0.345, 0.185]), '#8d8f94'), metal(en(new THREE.TorusGeometry(0.047, 0.009, 8, 20), [0, 0.345, 0.212]), '#c9a35a'), fuego(en(esfera(0.041, 14), [0, 0.345, 0.207], [1, 1, 0.45]), '#ffe7a6', 0),
  ];
  const barba = () => { const m = new Manto(); escamar(m, sc, 9, 26, (q, n, _u, i) => (n.z < 0.1 && q.z < 0.02) || (q.y > 0.115 && Math.abs(q.x) < 0.085) || q.y > 0.17 ? null : { largo: 0.09 + (i % 5) * 0.008, ancho: 0.036, forma: 'mechon', alza: 0.03, tono: p.pelo, punta: entreTonos(p.pelo, '#ffffff', 0.35) }, -1, 0.1, 0.55); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) m.hoja({ de: [k * (0.008 + i * 0.008), 0.128 - i * 0.002, 0.178 - i * 0.003], hacia: [k, -0.45 - i * 0.05, 0.1], mira: [0, 0.2, 1], largo: 0.1, ancho: 0.034, alza: 0.02, cae: 0.02, forma: 'mechon', tono: entreTonos(p.pelo, '#ffffff', 0.12), punta: entreTonos(p.pelo, '#ffffff', 0.45) }); return m.pieza('pelo'); };
  return {
    partes: {
      tronco: () => unir(
        trapo(torso(PECHO, 32, 28), (x, y, z) => { const d = Math.hypot((x + 0.1) / 0.06, (y - 1.1) / 0.075); return z > 0 && d < 1 && !p.capataz ? como('piel', Math.abs(((y * 40) % 2) - 1) < 0.35 ? p.hondo : p.piel) : z > 0 && d < 1.25 && !p.capataz ? entreTonos(p.tela, '#20242a', 0.6) : tela(x, y, z, 0); }),
        trapo(jiron(0, 0.76, 0, 0.158, 0.118, 0.2, 9), (x, y, z) => tela(x, y, z, 0)), carne(miembro([[0, 1.3, -0.01, 0.07], [0, 1.4, 0, 0.056]], 12, 6), tono),
        trapo(en(new THREE.TorusGeometry(0.083, 0.022, 9, 24).rotateX(Math.PI / 2 + 0.16), [0, 1.348, 0.004]), entreTonos(p.tela, '#ffffff', 0.12)),
        // Remiendo cosido a las apuradas.
        trapo(sobre(s, 6, 7, (u, v) => [0.17 + u * 0.24, FRENTE + 0.25 + v * 0.72, 0.008]), p.roto),
        ...[0, 1, 2, 3].flatMap((k) => [[0.2 + k * 0.06, FRENTE + 0.2], [0.2 + k * 0.06, FRENTE + 1.02]].map(([u, a]) => { const q = s(u!, a! - 0.07, 0.012), w = s(u! + 0.01, a! + 0.07, 0.012); return venda(miembro([[q.x, q.y, q.z, 0.004], [w.x, w.y, w.z, 0.004]], 5, 4), '#d8cfb4'); })),
        ...(p.capataz ? [
          ...par(cuero(miembro([0.12, 0.35, 0.6, 0.8, 0.95].map((u): Punto => { const q = s(u, FRENTE + 0.62, 0.006); return [q.x, q.y, q.z, 0.017]; }), 6, 18), '#3c2a1f')), ...par(cuero(miembro([0.12, 0.35, 0.6, 0.8, 0.95].map((u): Punto => { const q = s(u, -FRENTE - 0.5, 0.006); return [q.x, q.y, q.z, 0.017]; }), 6, 18), '#3c2a1f')),
          cuero(en(new THREE.TorusGeometry(0.165, 0.024, 8, 32).rotateX(Math.PI / 2), [0, 0.79, 0], [1.02, 1, 0.78]), '#3c2a1f'), metal(bloque(0.07, 0.055, 0.02, [0, 0.79, 0.135], () => '#c9a35a', 'metal'), '#c9a35a'),
          ...par(metal(en(esfera(0.016, 8), [0.1, 0.84, 0.112]), '#c9a35a')),
        ] : [venda(en(new THREE.TorusGeometry(0.163, 0.013, 8, 36).rotateX(Math.PI / 2 + 0.05), [0, 0.8, 0], [1.03, 1, 0.76]), '#b39a6a'), venda(miembro([[0.05, 0.8, 0.128, 0.012], [0.07, 0.73, 0.145, 0.011], [0.06, 0.66, 0.14, 0.013]], 7, 9), '#b39a6a'), venda(miembro([[0.05, 0.8, 0.128, 0.012], [0.02, 0.74, 0.14, 0.011], [0.03, 0.7, 0.142, 0.012]], 7, 9), '#b39a6a')]),
      ),
      cabeza: () => {
        const m = new Manto();
        if (!p.capataz) escamar(m, sc, 8, 22, (q, n, u, i) => (q.z > 0.02 && u < 0.84) || (u < 0.7 && (i * 7) % 5 === 0) || n.z > 0.75 ? null : { largo: 0.1 + (i % 4) * 0.022, ancho: 0.058, forma: 'mechon', alza: 0.024 + (i % 3) * 0.012, contraste: 0.6, tono: p.pelo, punta: entreTonos(p.pelo, '#ffffff', 0.18) }, -1, 0.58, 0.99);
        const diente = (x: number, y: number, alto: number, k = 1) => loza(en(esfera(0.013, 8), [x, y, 0.177 - Math.abs(x) * 0.25], [0.85, alto, 0.6], [k > 0 ? 0 : Math.PI, 0, x * 3]), '#e3d9b4');
        return unir(
          carne(torso(CABEZA, 36, 34), (x, y, z) => { const d = Math.hypot((Math.abs(x) - 0.072) / 0.078, (y - 0.195) / 0.072); return z > 0.03 && d < 1 ? entreTonos(p.piel, p.hondo, (1.05 - d) * 2.4) : z > 0 && Math.abs(y - 0.1) < 0.03 && Math.abs(x) > 0.085 ? entreTonos(p.piel, p.hondo, 0.5) : y > 0.345 && !p.capataz ? entreTonos(p.pelo, p.piel, 0.2) : tono(x, y, z, 0); }, 0.04),
          mirada(OJOS, entreTonos(p.piel, p.hondo, 0.35), [0.42, 0.16]),
          // Cejas en pena: caídas hacia afuera.
          carne(miembro([[0.022, 0.272, 0.166, 0.013], [0.075, 0.283, 0.155, 0.019], [0.125, 0.25, 0.115, 0.01]], 8, 10), entreTonos(p.piel, p.hondo, 0.25)), carne(miembro([[-0.022, 0.272, 0.166, 0.013], [-0.075, 0.262, 0.16, 0.019], [-0.125, 0.232, 0.122, 0.01]], 8, 10), entreTonos(p.piel, p.hondo, 0.25)),
          carne(miembro([[0, 0.215, 0.163, 0.013], [0, 0.17, 0.18, 0.02], [0, 0.148, 0.187, 0.024]], 10, 9), entreTonos(p.piel, p.hondo, 0.12)),
          ...(p.capataz ? [barba(), ...casco()] : [
            cuero(en(esfera(0.045, 16), [0.008, 0.082, 0.151], [1.4, 0.62, 0.55], [0, 0, 0.1]), '#321a20'), diente(-0.032, 0.098, 1.5), diente(0.012, 0.101, 1.3), diente(0.036, 0.066, 1.5, -1), diente(-0.012, 0.062, 1.4, -1),
            carne(miembro([[-0.062, 0.076, 0.152, 0.009], [-0.03, 0.055, 0.168, 0.013], [0.02, 0.052, 0.17, 0.014], [0.072, 0.082, 0.15, 0.009]], 8, 12), entreTonos(p.piel, p.hondo, 0.3)), m.pieza('pelo'),
            // Costura en el pómulo.
            cuero(miembro([[0.128, 0.15, 0.108, 0.005], [0.112, 0.115, 0.128, 0.005], [0.105, 0.08, 0.128, 0.005]], 6, 8), p.hondo), ...[0.14, 0.115, 0.09].map((y) => cuero(miembro([[0.103, y + 0.004, 0.134, 0.004], [0.134, y - 0.004, 0.11, 0.004]], 5, 4), '#3a2f33')),
          ]),
          ...par(unir(carne(en(esfera(0.05, 14), [0.166, 0.17, -0.012], [0.42, 1.15, 0.78], [0, 0.3, -0.18]), tono), carne(en(esfera(0.032, 10), [0.179, 0.17, 0.002], [0.35, 1.15, 0.75], [0, 0.4, -0.18]), entreTonos(p.piel, p.hondo, 0.6)))),
        );
      },
      ojos: () => unir(...OJOS.map((o) => brasa(o))),
      brazo: () => brazo(false),
      otroBrazo: () => p.capataz ? unir(brazo(false), mate(miembro([[0, -0.54, -0.14, 0.018], [0, -0.55, 0.2, 0.019], [0, -0.555, 0.46, 0.022]], 10, 12), '#7a5636'), hierro(miembro([[0, -0.86, 0.36, 0.004], [0, -0.72, 0.43, 0.022], [0, -0.555, 0.46, 0.032], [0, -0.39, 0.43, 0.022], [0, -0.25, 0.36, 0.004]], 8, 20).scale(1, 1, 1), (_x, y) => entreTonos('#6d7076', '#c4c9cf', Math.abs(y + 0.555) * 3 - 0.1))) : brazo(true),
      pierna: () => pierna(-0.58, true), otraPierna: () => pierna(p.capataz ? -0.56 : -0.44, !!p.capataz),
    },
    cuello: 1.36, hombro: [0.215, 1.27], cadera: [0.088, 0.8], brilla: '#e6f06a',
  };
}

/* ---- Esqueleto ---- */
const HUESO = '#e6dcc0', VIEJO = '#a8946c';
const deHueso = de('cuero'), hueseado = (x: number, y: number, z: number): string => entreTonos(HUESO, VIEJO, Math.max(0, nube(x, y, z)) * 0.75);
/** Hueso de dibujo animado: finito en el medio y con dos bochas en cada punta. */
const hueso = (a: Tres, b: Tres, r: number) => { const m = (t: number): Tres => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; return unir(deHueso(miembro([[...a, r * 1.25], [...m(0.16), r], [...m(0.5), r * 0.72], [...m(0.84), r], [...b, r * 1.25]], 9, 14), hueseado), ...[a, b].flatMap((q) => [-1, 1].map((k) => deHueso(en(esfera(r * 1.15, 10), [q[0] + k * r * 0.72, q[1], q[2]]), hueseado)))); };
function esqueleto(): Molde {
  const craneo: Corte[] = [[0.05, 0.025, 0.06, 0.08], [0.085, 0.03, 0.09, 0.115], [0.15, 0.012, 0.135, 0.145], [0.24, -0.015, 0.165, 0.17], [0.32, -0.03, 0.14, 0.145], [0.37, -0.035, 0.068, 0.072], [0.387, -0.035, 0.01, 0.012]];
  const cuenca = (a: number): [number, number] => [0.05 * (1 - 0.12 * Math.sin(a)), 0.05 * (1 + 0.1 * Math.cos(a))];
  const brazo = () => unir(hueso([0, 0, 0], [0, -0.27, 0], 0.026), hueso([0.012, -0.29, 0], [0.012, -0.53, 0.01], 0.018), deHueso(miembro([[-0.022, -0.3, 0, 0.013], [-0.026, -0.41, 0, 0.01], [-0.018, -0.53, 0.01, 0.013]], 7, 10), VIEJO), deHueso(en(esfera(0.03, 10), [0, -0.56, 0.014], [1.1, 0.8, 0.7]), hueseado), ...[-1.5, -0.5, 0.5, 1.5].flatMap((k) => [0, 1].map((t) => deHueso(miembro([[k * (0.015 + t * 0.004), -0.578 - t * 0.045, 0.02 + t * 0.008, 0.0105], [k * (0.018 + t * 0.003), -0.598 - t * 0.043, 0.028, 0.0075], [k * (0.019 + t * 0.003), -0.616 - t * 0.043, 0.028 - t * 0.012, 0.0095 - t * 0.004]], 6, 7), hueseado))));
  const pierna = () => unir(hueso([0, 0, 0], [0, -0.36, 0.01], 0.032), deHueso(en(esfera(0.034, 10), [0, -0.38, 0.034], [1, 1.1, 0.6]), hueseado), hueso([0.008, -0.4, 0.006], [0, -0.7, 0], 0.024), deHueso(miembro([[-0.028, -0.42, 0, 0.013], [-0.032, -0.55, -0.005, 0.01], [-0.024, -0.7, 0, 0.013]], 7, 10), VIEJO), deHueso(en(esfera(0.036, 10), [0, -0.745, -0.022], [1, 0.8, 1.2]), hueseado), ...[-1.5, -0.5, 0.5, 1.5].map((k) => deHueso(miembro([[k * 0.012, -0.73, 0.01, 0.015], [k * 0.02, -0.745, 0.075, 0.012], [k * 0.024, -0.762, 0.115, 0.014], [k * 0.026, -0.772, 0.15, 0.008]], 7, 12), hueseado)));
  return {
    partes: {
      tronco: () => unir(
        ...Array.from({ length: 11 }, (_, i) => { const y = 0.84 + i * 0.051, z = -0.02 - Math.sin((i / 10) * Math.PI) * 0.03; return unir(deHueso(en(esfera(0.034 - i * 0.0008, 10), [0, y, z], [1.05, 0.62, 0.95]), hueseado), deHueso(en(esfera(0.014, 8), [0, y - 0.004, z - 0.036], [0.7, 0.8, 1.6]), VIEJO)); }),
        ...[0, 1, 2, 3, 4].flatMap((k) => { const y = 1.05 + k * 0.066, r = [0.118, 0.145, 0.155, 0.148, 0.112][k]!; return par(deHueso(miembro([[0.012, y + 0.02, -0.048, 0.015], [r * 0.75, y + 0.012, -0.075, 0.017], [r, y - 0.012, -0.005, 0.0165], [r * 0.8, y - 0.035, 0.08, 0.016], [0.022, y - 0.026, 0.115, 0.014]], 8, 20), hueseado)); }),
        deHueso(miembro([[0, 1.02, 0.112, 0.012], [0, 1.1, 0.12, 0.023], [0, 1.24, 0.116, 0.022], [0, 1.335, 0.095, 0.032]], 9, 14).scale(1, 1, 1), hueseado),
        ...par(deHueso(miembro([[0.018, 1.345, 0.085, 0.017], [0.09, 1.37, 0.06, 0.014], [0.19, 1.355, 0.005, 0.021]], 8, 12), hueseado)), ...par(deHueso(en(esfera(0.07, 12), [0.1, 1.27, -0.09], [0.85, 1.1, 0.25], [0.1, -0.3, 0.2]), hueseado)),
        ...par(deHueso(en(esfera(0.085, 14), [0.065, 0.835, -0.005], [1, 0.85, 0.62], [0, 0.4, 0.35]), hueseado)),
        // Taparrabos, cinto y carcaj con lo que le queda.
        trapo(jiron(0, 0.86, 0, 0.135, 0.1, 0.27, 8, 0.12), (x, y, z) => entreTonos('#6d3f38', '#2c1d1f', Math.max(0, 0.78 - y) * 3 + Math.max(0, nube(x, y, z)) * 0.4)), cuero(en(new THREE.TorusGeometry(0.135, 0.02, 9, 32).rotateX(Math.PI / 2), [0, 0.86, 0], [1.03, 1, 0.78]), '#4d3524'), metal(en(new THREE.TorusGeometry(0.026, 0.008, 8, 16), [0, 0.86, 0.112]), '#b98d4a'),
        cuero(miembro([[0.15, 1.36, -0.02, 0.013], [0.1, 1.33, 0.11, 0.015], [-0.03, 1.16, 0.142, 0.015], [-0.14, 1, 0.07, 0.015], [-0.12, 0.98, -0.06, 0.013]], 7, 24), '#5a3d28'),
        ...[en(new THREE.CylinderGeometry(0.056, 0.045, 0.38, 16, 4), [0, 0, 0])].map((g) => cuero(g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.45)).translate(0.03, 1.2, -0.15), (x, y, z) => entreTonos('#6b472c', '#3a2618', Math.max(0, nube(x, y, z)) * 0.6))),
        ...[-0.02, 0.012, 0.034].map((k, i) => completar(flecha().rotateX(-Math.PI / 2).scale(1, 0.85, 1).applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.45 - k)).rotateX(Math.PI * 0).translate(0.075 + k, 1.3 + i * 0.012, -0.15 + k * 0.6), 'mate')),
        // Bufanda deshilachada.
        trapo(en(new THREE.TorusGeometry(0.076, 0.035, 10, 28).rotateX(Math.PI / 2 - 0.1), [0, 1.385, 0], [1.1, 0.95, 1.05]), (x, y, z) => entreTonos('#a8483c', '#5e2626', Math.max(0, nube(x, y, z)) * 0.8)), ...[0, 1].map((k) => trapo(paño(9, 4, (u, v) => [-0.06 - k * 0.045 + (v - 0.5) * 0.075 * (1 - u * 0.25) + Math.sin(u * 3 + k) * 0.03, 1.39 - u * (0.3 - k * 0.07) - (v % 0.5) * 0.05 * u, -0.085 - Math.sin(u * 2.2) * 0.06 - u * 0.07]), (_x, y) => entreTonos('#a8483c', '#5e2626', (1.4 - y) * 2.6))),
      ),
      cabeza: () => {
        const [bordeX, bordeY] = [(a: number) => 0.068 + Math.cos(a) * cuenca(a)[0], (a: number) => 0.19 + Math.sin(a) * cuenca(a)[1]], cara = (x: number, y: number) => { const [, c, an, fo] = corteEn(craneo, y); return c + fo * Math.sqrt(Math.max(0, 1 - (x / an) ** 2)); };
        const muela = (y: number, i: number, n: number, alto: number) => { const a = ((i - (n - 1) / 2) / n) * 1.7; return deHueso(en(esfera(0.0135, 8), [Math.sin(a) * 0.082, y, 0.05 + Math.cos(a) * 0.088], [0.85, alto, 0.6], [0, a, 0]), i === 5 && y < 0.03 ? '#d9a441' : '#f2ead2'); };
        return unir(
          deHueso(torso(craneo, 34, 30), hueseado, 0.04),
          // Cuencas: el fondo oscuro, con el borde de hueso levantado alrededor.
          ...par(mate(mancha(craneo, 0.068, 0.19, cuenca), '#1a1215', 0)), ...par(mate(mancha(craneo, 0.012, 0.116, (a) => [0.011, 0.02 * (1 - 0.35 * Math.cos(a))]), '#1a1215', 0)),
          ...par(deHueso(miembro(Array.from({ length: 13 }, (_, i): Punto => { const a = (i / 12) * Math.PI * 2 + 0.6, x = bordeX(a), y = bordeY(a); return [x, y, cara(x, y) + 0.001, 0.0125 + 0.004 * Math.max(0, Math.sin(a))]; }), 8, 36), hueseado)),
          ...par(deHueso(miembro([[0.05, 0.12, 0.128, 0.014], [0.1, 0.13, 0.098, 0.02], [0.138, 0.15, 0.03, 0.013]], 8, 10), hueseado)),
          deHueso(torso([[-0.05, 0.07, 0.03, 0.03], [-0.035, 0.055, 0.068, 0.07], [0, 0.042, 0.086, 0.088], [0.018, 0.04, 0.08, 0.085]], 24, 12), hueseado), ...par(deHueso(miembro([[0.07, -0.02, 0.05, 0.022], [0.1, 0.03, 0.02, 0.02], [0.112, 0.1, 0.005, 0.014]], 8, 10), hueseado)),
          ...Array.from({ length: 8 }, (_, i) => muela(0.055, i, 8, 1.4)), ...Array.from({ length: 8 }, (_, i) => muela(0.026, i, 8, 1.2)),
          mate(miembro([[0.03, 0.358, 0.06, 0.004], [0.045, 0.33, 0.1, 0.005], [0.03, 0.302, 0.122, 0.0045], [0.05, 0.275, 0.137, 0.002]], 5, 14), '#4d3f31'), mate(miembro([[0.03, 0.302, 0.123, 0.004], [0.008, 0.29, 0.136, 0.002]], 5, 5), '#4d3f31'),
        );
      },
      ojos: () => unir(...par(unir(piel(en(esfera(0.021, 14), [0.066, 0.188, 0.135], [1, 1, 0.6]), '#ffffff', 0)))),
      brazo, otroBrazo: () => unir(brazo(), completar(arco().rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, -0.6, 0.02), 'mate')), pierna, otraPierna: pierna,
    },
    cuello: 1.38, hombro: [0.195, 1.345], cadera: [0.078, 0.782], brilla: '#ff9a4a',
  };
}

/* ---- Gólems ---- */
interface Roca { base: string; claro: string; oscuro: string; gema: string; punta: string; musgo?: [string, string]; oro?: string }
function golem(p: Roca): Molde {
  const musgo = p.musgo?.map((c) => como('pelaje', c)), pinta = (k: number) => (borde: number, arriba: number, n: number) => musgo && arriba > 0.55 && n + arriba * 0.5 > 0.45 ? musgo[n > 0.1 ? 0 : 1]! : Math.abs(n) < 0.035 ? entreTonos(p.oscuro, '#000000', 0.25) : entreTonos(entreTonos(p.oscuro, p.base, 0.45 + k * 0.3 + arriba * 0.25 + n * 0.3), p.claro, borde * 0.6);
  const roca = (an: number, al: number, fo: number, x: number, y: number, z: number, k = 1, giro: Tres = [0, 0, 0], lados = 22) => bloque(an, al, fo, [x, y, z], pinta(k), 'mate', { giro, irregular: 0.07, filo: 4.5, lados });
  const gema = (x: number, y: number, z: number, t: number, giro: Tres, g = 0.38) => fuego(en(cristal(), [x, y, z], [t * g, t, t * g], giro), (_x, yy, _z) => entreTonos(p.gema, p.punta, ((yy - y) / t) * 1.1), 0.08);
  const aro = (y: number, an: number, fo: number) => p.oro ? [metal(en(new THREE.TorusGeometry(0.5, 0.055, 8, 28).rotateX(Math.PI / 2), [0, y, 0.02], [an, 0.8, fo]), p.oro)] : [];
  const runa = (y: number, z: number) => p.oro ? [fuego(miembro([[-0.05, y + 0.07, z, 0.009], [0.04, y + 0.03, z + 0.006, 0.009], [-0.04, y - 0.02, z + 0.006, 0.009], [0.05, y - 0.08, z, 0.009]], 6, 14), p.gema, 0)] : [];
  const brazo = () => unir(
    roca(0.34, 0.32, 0.34, 0, 0, 0, 1, [0, 0.3, 0.1]), roca(0.19, 0.26, 0.2, 0, -0.24, 0.01, 0.2), roca(0.3, 0.38, 0.32, 0, -0.52, 0.03, 0.9, [0.1, 0, 0]), ...aro(-0.4, 0.33, 0.35), ...runa(-0.53, 0.196),
    roca(0.27, 0.16, 0.25, 0, -0.76, 0.05, 0.4), ...[-1, 0, 1].map((k) => roca(0.085, 0.15, 0.12, k * 0.088, -0.87, 0.09, 0.8, [0.35, 0, k * 0.08], 14)), roca(0.085, 0.13, 0.09, 0.13, -0.8, 0.15, 0.8, [0.5, 0, 0.5], 14),
    ...(p.oro ? [gema(0, 0.1, -0.02, 0.24, [-0.2, 0, 0])] : []),
  );
  const pierna = () => unir(roca(0.22, 0.26, 0.24, 0, -0.08, 0, 0.3), roca(0.27, 0.26, 0.29, 0, -0.32, 0.015, 0.9), ...aro(-0.3, 0.3, 0.32), roca(0.31, 0.17, 0.4, 0, -0.515, 0.055, 0.7), ...[-1, 0, 1].map((k) => roca(0.095, 0.09, 0.1, k * 0.092, -0.55, 0.25, 0.9, [0, 0, 0], 12)));
  return {
    partes: {
      tronco: () => unir(
        roca(0.48, 0.26, 0.36, 0, 0.68, 0, 0.3), roca(0.6, 0.34, 0.44, 0, 0.93, 0.01, 0.7), roca(0.9, 0.44, 0.54, 0, 1.27, -0.01, 1, [0, 0, 0], 30), ...par(roca(0.36, 0.24, 0.4, 0.27, 1.47, -0.05, 0.9, [0, 0, -0.18])), ...par(roca(0.3, 0.2, 0.14, 0.2, 1.24, 0.24, 1, [0.1, 0.2, 0.05])),
        // El corazón, metido en el pecho, con las grietas por donde sale la luz.
        mate(en(new THREE.TorusGeometry(0.085, 0.028, 8, 20), [0, 1.17, 0.272]), entreTonos(p.oscuro, '#000000', 0.3)), fuego(en(esfera(0.078, 12), [0, 1.17, 0.262], [1, 1, 0.55]), (x, y) => entreTonos(p.punta, p.gema, Math.hypot(x, y - 1.17) * 14), 0),
        ...([[[0.09, 1.2, 0.285], [0.15, 1.3, 0.29], [0.2, 1.33, 0.29]], [[-0.09, 1.14, 0.28], [-0.17, 1.1, 0.262], [-0.2, 1.02, 0.235]], [[0.04, 1.09, 0.275], [0.07, 1, 0.232], [0.05, 0.92, 0.236]], [[-0.05, 1.25, 0.28], [-0.09, 1.36, 0.28], [-0.07, 1.42, 0.25]]] as Tres[][]).map((l) => fuego(miembro(l.map((q, i): Punto => [...q, 0.013 - i * 0.004]), 6, 12), p.gema, 0)),
        ...([[-0.27, 1.5, -0.16, 0.36, 0.5], [-0.09, 1.5, -0.2, 0.55, 0.16], [0.12, 1.5, -0.2, 0.46, -0.2], [0.29, 1.5, -0.15, 0.32, -0.55], [0.02, 1.38, -0.26, 0.36, 0]] as const).map(([x, y, z, t, l]) => gema(x, y, z, t, [-0.55, 0, l])),
        ...(p.oro ? [metal(en(new THREE.TorusGeometry(0.5, 0.05, 8, 36).rotateX(Math.PI / 2), [0, 0.8, 0], [0.62, 0.9, 0.47]), p.oro)] : []),
      ),
      cabeza: () => {
        const m = new Manto();
        if (musgo) for (let i = 0; i < 64; i++) { const a = i * 2.4, d = Math.sqrt(1 - i / 64), x = Math.cos(a) * d * 0.17, z = 0.03 + Math.sin(a) * d * 0.14; m.hoja({ de: [x, 0.326 - d * d * 0.03, z], hacia: [x, 0, z + 0.01], mira: [x * 1.5, 0.8, z * 1.5], largo: 0.085 + (i % 4) * 0.018, ancho: 0.05, alza: 0.07 - d * 0.035, cae: 0.05, forma: 'mechon', tono: p.musgo![i % 2]!, punta: entreTonos(p.musgo![0], '#e8e28a', 0.45) }) }
        if (musgo) for (let i = 0; i < 3; i++) for (let k = -3; k <= 3; k++) m.hoja({ de: [k * 0.042, -0.055, 0.24 - Math.abs(k) * 0.006], hacia: [k * 0.08, -1, 0], mira: [0, 0, 1], largo: 0.11 - Math.abs(k) * 0.012 + (i % 3) * 0.014, ancho: 0.034, alza: 0.02, forma: 'mechon', tono: p.musgo![(i + k + 4) % 2]!, punta: entreTonos(p.musgo![0], '#e8e28a', 0.3) });
        return unir(
          roca(0.4, 0.34, 0.36, 0, 0.16, 0.04, 0.9, [0, 0, 0], 28), roca(0.34, 0.15, 0.24, 0, -0.005, 0.12, 0.7), roca(0.11, 0.12, 0.1, 0, 0.115, 0.215, 1, [0, 0, 0], 14),
          ...par(roca(0.2, 0.085, 0.13, 0.1, 0.232, 0.205, 1, [0.1, 0.1, p.oro ? 0.28 : -0.12], 16)), ...par(mate(en(esfera(0.052, 16), [0.092, 0.15, 0.206], [1.15, 0.85, 0.4]), '#15171a', 0)), ...par(roca(0.09, 0.16, 0.13, 0.215, 0.14, 0.02, 0.5, [0, 0, 0], 14)),
          mate(miembro([[-0.1, 0.052, 0.226, 0.007], [-0.03, 0.062, 0.244, 0.009], [0.04, 0.06, 0.244, 0.009], [0.1, 0.052, 0.226, 0.007]], 6, 12), '#15171a', 0),
          ...(musgo ? [m.pieza('pelaje'),
            // Un hongo y una flor: hace mucho que no se mueve de su lugar.
            loza(miembro([[0.13, 0.3, 0.06, 0.014], [0.14, 0.36, 0.065, 0.012]], 8, 6), '#efe6cf'), loza(cupula([0.05, 0.04, 0.05], [0.142, 0.352, 0.066], 1.7, [0, 0, -0.15]), '#c9503c'), ...[[0.142, 0.39, 0.085], [0.115, 0.372, 0.082], [0.17, 0.37, 0.08]].map((q) => loza(en(esfera(0.009, 7), q as Tres), '#f6efdc'))]
            : [...par(mate(miembro([[0.15, 0.26, 0, 0.065], [0.27, 0.34, -0.02, 0.06], [0.33, 0.48, 0.01, 0.042], [0.29, 0.62, 0.06, 0.004]], 12, 20), (x, y, z) => entreTonos(p.oscuro, p.claro, (y - 0.28) * 2.2 + nube(x, y, z) * 0.2))), ...par(metal(en(new THREE.TorusGeometry(0.058, 0.014, 8, 20), [0.275, 0.35, -0.02], [1, 1, 1], [1.2, 0.2, 0.2]), p.oro ?? '#c9a35a')), metal(en(new THREE.TorusGeometry(0.2, 0.024, 8, 32).rotateX(Math.PI / 2), [0, 0.285, 0.04], [1.02, 1, 0.94]), p.oro ?? '#c9a35a'), gema(0, 0.27, 0.235, 0.12, [0.1, 0, 0], 0.6)]),
        );
      },
      ojos: () => unir(...par(piel(en(esfera(0.032, 14), [0.09, 0.15, 0.226], [1.15, p.oro ? 0.6 : 0.95, 0.4], [0, 0, p.oro ? 0.25 : 0]), '#ffffff', 0))),
      brazo, otroBrazo: brazo, pierna, otraPierna: pierna,
    },
    cuello: 1.5, hombro: [0.52, 1.36], cadera: [0.18, 0.6], brilla: entreTonos(p.gema, p.punta, 0.6),
  };
}

/* ---- Forjados: una armadura vacía, con el fuego de adentro asomando por las junturas ---- */
interface Fragua { chapa: string; oscura: string; borde: string; maestro?: boolean }
function forjado(p: Fragua): Molde {
  const gastado = (c: string): Tono => (x, y, z) => entreTonos(c, '#2a2224', Math.max(0, nube(x, y, z)) * 0.55), nucleo = (puntos: Punto[]) => fuego(miembro(puntos, 12, 12), (x, y, z) => entreTonos('#ffb43c', '#f04a10', nube(x * 1.6, y * 1.6, z * 1.6) * 0.5 + 0.35), 0);
  const chapa = (g: G, c = p.chapa) => hierro(g, gastado(c)), filete = (rx: number, rz: number, pos: Tres, r = 0.013, giro: Tres = [0, 0, 0]) => metal(en(new THREE.TorusGeometry(1, r / Math.sqrt(rx * rz), 8, 30).rotateX(Math.PI / 2).scale(rx, Math.sqrt(rx * rz), rz), pos, [1, 1, 1], giro), p.borde), remache = (x: number, y: number, z: number) => metal(en(esfera(0.013, 8), [x, y, z]), p.borde);
  const brazo = (martillo: boolean) => {
    const t = p.maestro ? 1.25 : 1, yo = -0.665;
    return unir(
      nucleo([[0, 0.02, 0, 0.05], [0, -0.16, 0, 0.055], [0, -0.33, 0, 0.05], [0, -0.42, 0.005, 0.052], [0, -0.6, 0.015, 0.04]]),
      chapa(cupula([0.145, 0.125, 0.15], [0, -0.005, 0], 1.5)), filete(0.146, 0.151, [0, -0.002, 0]), chapa(cupula([0.125, 0.1, 0.13], [0, -0.055, 0], 1.75), p.oscura), filete(0.124, 0.129, [0, -0.07, 0], 0.01), ...vuelta(5, (c, s) => remache(c * 0.128, 0.05, s * 0.132)),
      chapa(miembro([[0, -0.15, 0, 0.07], [0, -0.21, 0, 0.074], [0, -0.28, 0, 0.066]], 16, 8), p.oscura), chapa(en(esfera(0.066, 14), [0, -0.355, -0.012], [1, 0.8, 1])), ...(p.maestro ? [metal(en(new THREE.ConeGeometry(0.03, 0.11, 10), [0, -0.355, -0.1], [1, 1, 1], [-Math.PI / 2, 0, 0]), p.borde)] : []),
      chapa(miembro([[0, -0.44, 0.008, 0.066], [0, -0.5, 0.01, 0.082], [0, -0.58, 0.014, 0.07]], 16, 9)), filete(0.076, 0.076, [0, -0.445, 0.008], 0.011), filete(0.07, 0.07, [0, -0.585, 0.014], 0.011),
      chapa(en(esfera(0.066, 14), [0, yo, 0.022], [1, 1.02, 0.95]), p.oscura), ...[-1.5, -0.5, 0.5, 1.5].map((k) => chapa(miembro([[k * 0.03, yo + 0.045, 0.075, 0.019], [k * 0.031, yo - 0.005, 0.094, 0.02], [k * 0.03, yo - 0.05, 0.062, 0.017]], 8, 9))), chapa(miembro([[0.058, yo + 0.03, 0.04, 0.019], [0.07, yo + 0.005, 0.085, 0.018], [0.045, yo - 0.02, 0.105, 0.015]], 8, 8)),
      ...(p.maestro ? [metal(en(new THREE.ConeGeometry(0.035, 0.17, 12), [0, 0.17, 0]), p.borde)] : []),
      ...(martillo ? [
        mate(miembro([[0, yo, -0.2 * t, 0.02], [0, yo, 0.15, 0.021], [0, yo, 0.52 * t, 0.024]], 10, 12), '#5a3a2a'), ...[0, 1, 2, 3].map((k) => cuero(en(new THREE.TorusGeometry(0.024, 0.007, 7, 14), [0, yo, -0.16 + k * 0.03]), '#2f2220')), metal(en(esfera(0.03, 10), [0, yo, -0.22 * t]), p.borde),
        bloque(0.17 * t, 0.24 * t, 0.17 * t, [0, yo, 0.5 * t], (b, _a, n) => entreTonos(entreTonos(p.oscura, p.chapa, 0.4 + n * 0.4), '#c9c4c6', b * 0.55), 'hierro', { filo: 8, irregular: 0.01, lados: 28 }),
        ...[1, -1].flatMap((k) => [filete(0.096 * t, 0.096 * t, [0, yo + k * 0.095 * t, 0.5 * t], 0.016), fuego(en(esfera(0.088 * t, 20), [0, yo + k * 0.108 * t, 0.5 * t], [1, 0.42, 1]), (_x, y) => entreTonos('#f0480f', '#ffc458', (Math.abs(y - yo) / t - 0.11) * 26), 0)]),
      ] : []),
    );
  };
  const pierna = () => unir(
    nucleo([[0, 0.05, 0, 0.06], [0, -0.2, 0.004, 0.056], [0, -0.38, 0.006, 0.05], [0, -0.62, 0, 0.045]]), chapa(miembro([[0, -0.03, 0, 0.088], [0, -0.13, 0.004, 0.096], [0, -0.27, 0.004, 0.078]], 18, 10)), filete(0.09, 0.09, [0, -0.035, 0], 0.012),
    chapa(en(esfera(0.07, 14), [0, -0.345, 0.026], [1, 1, 0.95])), metal(en(esfera(0.034, 12), [0, -0.345, 0.085], [1, 1, 0.5]), p.borde), chapa(miembro([[0, -0.42, 0.006, 0.078], [0, -0.5, 0, 0.088], [0, -0.63, 0, 0.068]], 18, 10), p.oscura), chapa(miembro([[0, -0.42, 0.082, 0.012], [0, -0.52, 0.088, 0.018], [0, -0.62, 0.066, 0.01]], 8, 9)), filete(0.07, 0.07, [0, -0.635, 0], 0.012),
    ...[0, 1, 2].map((k) => chapa(en(esfera(0.084 - k * 0.006, 16), [0, -0.683 - k * 0.006, 0.015 + k * 0.05], [0.95, 0.66 - k * 0.1, 0.95]), k % 2 ? p.oscura : p.chapa)), metal(en(esfera(0.05, 12), [0, -0.7, 0.155], [1.05, 0.55, 0.8]), p.borde), mate(en(esfera(0.082, 14), [0, -0.717, 0.05], [0.98, 0.16, 1.7]), '#1f1819'),
  );
  const CASCO: Corte[] = [[-0.04, 0.012, 0.1, 0.115], [0.02, 0.015, 0.125, 0.145], [0.1, 0.01, 0.142, 0.158], [0.2, -0.002, 0.145, 0.158], [0.28, -0.012, 0.11, 0.122], [0.325, -0.015, 0.03, 0.035]], PETO: Corte[] = [[0.98, 0.002, 0.15, 0.118], [1.05, 0.012, 0.19, 0.15], [1.18, 0.022, 0.24, 0.182], [1.31, 0.004, 0.225, 0.162], [1.4, -0.006, 0.125, 0.11]], sp = deTorso(PETO), sk = deTorso(CASCO), falda = deTorso([[0.6, 0, 0.235, 0.2], [0.72, 0, 0.21, 0.17], [0.86, 0, 0.165, 0.125]]);
  return {
    partes: {
      tronco: () => unir(
        nucleo([[0, 0.74, 0, 0.1], [0, 0.86, 0, 0.115], [0, 1.02, 0, 0.12]]), ...[0.885, 0.935].map((y) => filete(0.123, 0.113, [0, y, 0], 0.018)), chapa(torso(PETO, 36, 24)), filete(0.153, 0.121, [0, 0.985, 0.002], 0.018), filete(0.13, 0.115, [0, 1.395, -0.005], 0.024), nucleo([[0, 1.36, -0.005, 0.085], [0, 1.47, 0, 0.075]]),
        // La boca del horno, con su reja.
        fuego(en(esfera(0.1, 18), [0, 1.17, 0.176], [1, 1, 0.36]), (x, y) => entreTonos('#ffd070', '#f04a10', Math.hypot(x, y - 1.15) * 11), 0), metal(en(new THREE.TorusGeometry(0.103, 0.021, 10, 32), [0, 1.17, 0.2]), p.borde), ...[-0.055, 0, 0.055].map((x) => chapa(miembro([[x, 1.17 - Math.sqrt(0.0106 - x * x), 0.208, 0.009], [x, 1.17, 0.224, 0.01], [x, 1.17 + Math.sqrt(0.0106 - x * x), 0.208, 0.009]], 8, 8), p.oscura)), ...vuelta(8, (c, s) => remache(c * 0.103, 1.17 + s * 0.103, 0.212)),
        ...par(hierro(sobre(sp, 3, 12, (u, v) => [0.4 + v * 0.52, FRENTE + 0.72 + u * 0.12, 0.008]), p.oscura)),
        // Dos caños de escape en la espalda.
        ...par(unir(chapa(miembro([[0.09, 1.12, -0.17, 0.034], [0.1, 1.3, -0.21, 0.036], [0.12, 1.5, -0.24, 0.034]], 12, 12), p.oscura), filete(0.036, 0.036, [0.12, 1.5, -0.24], 0.011), fuego(en(esfera(0.028, 10), [0.12, 1.5, -0.24], [1, 0.5, 1]), '#ff8a2c', 0))),
        chapa(torso([[0.7, 0, 0.13, 0.1], [0.76, 0, 0.165, 0.128], [0.84, 0, 0.15, 0.115]], 28, 10), p.oscura), filete(0.158, 0.12, [0, 0.835, 0], 0.02),
        ...vuelta(6, (_c, _s, a) => chapa(sobre(falda, 7, 7, (u, v) => [0.92 - u * (0.55 + (p.maestro ? 0.1 : 0)) - Math.sin(v * Math.PI) * u * 0.1, a + Math.PI / 6 + (v - 0.5) * 0.92, 0.008 + 0.014 * Math.sin(v * Math.PI)]))),
        ...(p.maestro ? [
          cuero(paño(14, 12, (u, v) => { const a = (v - 0.5) * 1.5, q = falda(Math.max(0, 0.98 - u * 0.98), FRENTE + a, 0.035); return [q.x, u > 0.8 ? q.y - (u - 0.8) * (0.9 + 0.2 * Math.sin(v * 21)) : q.y, q.z + u * 0.03]; }), (x, y, z) => entreTonos('#6b4029', '#1f1412', Math.max(0, 0.62 - y) * 5 + Math.max(0, nube(x, y, z)) * 0.5)),
          metal(en(new THREE.TorusGeometry(0.035, 0.011, 8, 18), [0, 0.82, 0.155]), p.borde), ...par(metal(en(new THREE.TorusGeometry(0.02, 0.007, 7, 14), [0.1, 0.8, 0.135], [1, 1.3, 1]), p.borde)),
        ] : [metal(en(new THREE.TorusGeometry(0.03, 0.01, 8, 18), [0, 0.835, 0.128]), p.borde)]),
      ),
      cabeza: () => unir(
        chapa(torso(CASCO, 40, 30)), filete(0.103, 0.118, [0, -0.035, 0.012], 0.016), filete(0.147, 0.16, [0, 0.212, -0.002], 0.013),
        hierro(sobre(sk, 5, 22, (u, v) => [0.5 + (u - 0.5) * 0.13, FRENTE + (v - 0.5) * 1.9, 0.004]), '#0f0a0b', 0), metal(miembro([0.12, 0.3, 0.5, 0.7, 0.9].map((u): Punto => { const q = sk(u, FRENTE, 0.004); return [q.x, q.y, q.z, 0.015]; }), 8, 20), p.borde),
        ...par(unir(...[0.3, 0.52, 0.74].map((a, i) => fuego(sobre(sk, 5, 2, (u, v) => [0.16 + u * (0.2 - i * 0.03), FRENTE + a + (v - 0.5) * 0.09, 0.004]), '#ff8a2c', 0)), ...[0.2, 0.55, 0.95].map((a) => { const q = sk(0.6, FRENTE + a, 0.004); return remache(q.x, q.y, q.z); }))),
        ...(p.maestro ? [
          ...par(mate(miembro([[0.12, 0.23, -0.01, 0.05], [0.24, 0.26, -0.02, 0.046], [0.31, 0.38, 0.01, 0.032], [0.28, 0.52, 0.06, 0.003]], 12, 20), (_x, y) => entreTonos('#3a2a26', '#e0b27a', (y - 0.27) * 3.4))), ...par(metal(en(new THREE.TorusGeometry(0.046, 0.014, 8, 20), [0.17, 0.242, -0.015], [1, 1, 1], [0, Math.PI / 2, 0.15]), p.borde)),
          llamas([[0, 0.3, 0.04, 0.2, 0, 0], [0.05, 0.3, 0, 0.17, 0.05, -0.02], [-0.05, 0.3, 0, 0.17, -0.05, -0.02], [0, 0.3, -0.06, 0.24, 0.01, -0.06], [0.03, 0.29, -0.1, 0.17, 0.03, -0.12]], 0.044),
          // La barba también es de fuego.
          llamas([[0, 0, 0.145, 0.24, 0, 0.05], [0.045, 0.01, 0.138, 0.2, 0.02, 0.045], [-0.045, 0.01, 0.138, 0.2, -0.02, 0.045], [0.085, 0.02, 0.11, 0.15, 0.045, 0.03], [-0.085, 0.02, 0.11, 0.15, -0.045, 0.03]], 0.036, -1),
        ] : [chapa(en(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 14), [0, 0.325, -0.015]), p.oscura), llamas([[0, 0.33, 0.01, 0.15, 0, 0], [0, 0.33, -0.03, 0.21, 0.01, -0.05], [0, 0.32, -0.07, 0.17, -0.01, -0.12], [0.02, 0.33, -0.02, 0.12, 0.05, -0.03], [-0.02, 0.33, -0.02, 0.12, -0.05, -0.03]], 0.034)]),
      ),
      ojos: () => unir(...par(piel(en(esfera(0.03, 14), [0.058, 0.142, 0.15], [1.25, p.maestro ? 0.55 : 0.72, 0.4], [0, 0.35, p.maestro ? 0.32 : 0.12]), '#ffffff', 0))),
      brazo: () => brazo(false), otroBrazo: () => brazo(true), pierna, otraPierna: pierna,
    },
    cuello: 1.45, hombro: [0.315, 1.31], cadera: [0.11, 0.735], brilla: '#ffd070',
  };
}

/* ---- Momias ---- */
const VENDAS = ['#e6d8b4', '#d6c499', '#c6b184', '#ddcca2'], SECA = '#4c3a30', ORO = '#e3ae3c', AZUL = '#2b5fa8', TURQUESA = '#3fb5ac';
const vendar = (s: Superficie, cuantas: number, desde: number, hasta: number, semilla: number, ancho = 1.5, salta: (u: number) => object | null = () => ({})) => Array.from({ length: cuantas }, (_, i) => {
  const u = desde + ((hasta - desde) * (i + 0.5)) / cuantas, paso = (hasta - desde) / cuantas, k = (i * 7 + semilla) % 5, o = salta(u);
  return o ? [venda(banda(s, u, paso * ancho, { ladea: paso * (0.4 + k * 0.2) * (i % 2 ? 1 : -1), fase: k * 1.7 + semilla, fuera: 0.013 + (i % 2) * 0.006, ...o }), (x, y, z) => entreTonos(VENDAS[(i + semilla) % 4]!, '#8a7450', Math.max(0, nube(x, y, z)) * 0.7))] : [];
}).flat();
/** Punta de venda suelta. */
const suelta = (x: number, y: number, z: number, largo: number, dx: number, dz: number) => venda(paño(8, 2, (u, v) => [x + dx * u + (v - 0.5) * 0.045, y - largo * u, z + dz * Math.sin(u * 2.4) + Math.sin(u * 7) * 0.012]), (_x, yy) => entreTonos(VENDAS[0]!, '#8a7450', ((y - yy) / largo) * 0.9));
function momia(faraon: boolean): Molde {
  const sc = deTorso(CABEZA), s = deTorso(PECHO), iris = faraon ? '#54d8e6' : '#f0b63c', ojos: Ojo[] = faraon ? [1, -1].map((k): Ojo => ({ pos: [k * 0.07, 0.2, 0.128], dir: [k * 0.14, 0, 1], r: 0.046, iris, pupila: 0.36, lados: 16 })) : [{ pos: [0.072, 0.2, 0.125], dir: [0.14, 0, 1], r: 0.06, iris, pupila: 0.38, lados: 18 }];
  const tuboBrazo: Punto[] = [[0, 0.04, 0, 0.05], [0, -0.03, 0, 0.066], [0, -0.22, 0.005, 0.05], [0, -0.36, 0.018, 0.046], [0, -0.5, 0.034, 0.034]], tuboPierna: Punto[] = [[0, 0.05, 0, 0.08], [0, -0.06, 0, 0.088], [0, -0.32, 0.012, 0.066], [0, -0.52, -0.004, 0.056], [0, -0.75, 0, 0.042]];
  const brazalete = (y: number, r: number, z = 0) => [metal(en(new THREE.CylinderGeometry(r, r, 0.05, 22, 1, true), [0, y, z]), ORO), ...[1, -1].map((k) => metal(en(new THREE.TorusGeometry(r, 0.008, 7, 22).rotateX(Math.PI / 2), [0, y + k * 0.025, z]), ORO)), ...vuelta(6, (c, q) => loza(en(esfera(0.012, 8), [c * r, y, z + q * r]), TURQUESA))];
  const brazo = (cayado: boolean) => unir(
    carne(miembro(tuboBrazo, 14, 18), SECA), ...vendar(deTubo(tuboBrazo), 9, 0.02, 0.98, cayado ? 2 : 0), mano(-0.52, SECA, '#2a211c'), ...[0, 1].map((k) => venda(en(new THREE.TorusGeometry(0.043 - k * 0.002, 0.011, 7, 18).rotateX(Math.PI / 2 + 0.2 - k * 0.4), [0, -0.5 - k * 0.022, 0.034], [1, 1, 0.85]), VENDAS[k]!)),
    ...(faraon ? [...brazalete(-0.12, 0.074), ...brazalete(-0.43, 0.06, 0.026)] : [suelta(0.03, -0.36, 0.04, cayado ? 0.2 : 0.3, 0.05, -0.05)]),
    ...(faraon && cayado ? [metal(miembro([[0, -0.555, -0.3, 0.018], [0, -0.555, 0.2, 0.018], [0, -0.555, 0.62, 0.019], [0, -0.49, 0.75, 0.02], [0, -0.38, 0.72, 0.02], [0, -0.35, 0.62, 0.018], [0, -0.38, 0.58, 0.012]], 10, 48), ORO), ...Array.from({ length: 9 }, (_, i) => loza(en(new THREE.CylinderGeometry(0.0205, 0.0205, 0.045, 12, 1, true).rotateX(Math.PI / 2), [0, -0.555, -0.24 + i * 0.09]), AZUL))] : []),
  );
  const pierna = (k: number) => unir(carne(miembro(tuboPierna, 14, 18), SECA), ...vendar(deTubo(tuboPierna), 10, 0.02, 0.98, k + 1), venda(en(esfera(0.057, 14), [0, -0.762, 0.05], [0.95, 0.62, 1.6]), VENDAS[1]!), ...[0, 1, 2].map((i) => venda(en(new THREE.TorusGeometry(0.047 - i * 0.003, 0.012, 7, 18), [0, -0.757 - i * 0.004, 0.02 + i * 0.04], [1.05, 0.72, 1], [0.2 - i * 0.2, 0, 0]), VENDAS[(i + k) % 4]!)),
    ...(faraon ? [mate(en(esfera(0.064, 14), [0, -0.79, 0.048], [0.98, 0.14, 1.75]), ORO)] : k ? [suelta(-0.03, -0.42, 0.05, 0.26, -0.03, 0.03)] : []));
  const rayado = (t: number) => (Math.floor(t) % 2 ? ORO : como('loza', AZUL));
  /** Tela a rayas: cada una es su propia pieza, así el corte entre dos colores queda limpio. */
  const rayas = (n: number, columnas: number, f: (u: number, v: number) => Tres) => unir(...Array.from({ length: n }, (_, i) => metal(paño(1, columnas, (u, v) => f((i + u) / n, v)), i % 2 ? ORO : como('loza', AZUL), 0.03)));
  return {
    partes: {
      tronco: () => unir(
        carne(torso(PECHO, 28, 22), (_x, y) => entreTonos(SECA, '#2c211c', Math.abs(((y * 36) % 2) - 1) * 0.5)), carne(miembro([[0, 1.3, -0.01, 0.07], [0, 1.42, 0, 0.055]], 12, 6), SECA), ...vendar(s, 12, 0.02, 0.97, 3, 1.55), ...vendar(deTubo([[0, 1.32, -0.006, 0.07], [0, 1.42, 0, 0.056]]), 2, 0.1, 0.9, 1),
        ...(faraon ? [
          // Collar ancho, en vueltas de oro, turquesa y cornalina.
          metal(sobre(s, 9, 40, (u, v) => [0.985 - u * 0.33, v * Math.PI * 2, 0.024 + u * 0.022]), (_x, y) => [ORO, como('loza', TURQUESA), ORO, como('loza', '#b8432e'), ORO, como('loza', AZUL), ORO][Math.max(0, Math.min(6, Math.floor((1.365 - y) * 38)))]!), metal(en(new THREE.TorusGeometry(0.045, 0.012, 8, 22), [0, 1.13, 0.178]), ORO), loza(en(esfera(0.036, 14), [0, 1.13, 0.176], [1, 1, 0.5]), TURQUESA), ...par(metal(paño(4, 8, (u, v) => [0.045 + u * 0.1, 1.13 + Math.sin(u * 2) * 0.05 + (v - 0.5) * 0.05 * (1 - u * 0.4), 0.178 - u * u * 0.02]), (x) => rayado(x * 60))),
          venda(paño(9, 60, (u, v) => { const a = v * Math.PI * 2, k = 1 + u * 0.32 + 0.025 * Math.sin(a * 30) * u; return [Math.cos(a) * 0.172 * k, 0.86 - u * 0.33, Math.sin(a) * 0.128 * k]; }), (x, y, z) => (y < 0.565 ? como('metal', ORO) : entreTonos('#f2e8cf', '#c9b88c', 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 30)))),
          metal(en(new THREE.TorusGeometry(0.172, 0.026, 10, 36).rotateX(Math.PI / 2), [0, 0.86, 0], [1.02, 1, 0.77]), ORO), rayas(11, 5, (u, v) => [(v - 0.5) * (0.085 + u * 0.05), 0.87 - u * 0.36, 0.142 + u * 0.062 + 0.008 * Math.cos((v - 0.5) * 3)]),
        ] : [suelta(0.1, 0.78, 0.1, 0.34, 0.03, 0.05), suelta(-0.13, 0.8, -0.05, 0.28, -0.05, -0.05), suelta(-0.05, 1.2, -0.15, 0.4, -0.05, -0.07), venda(miembro([[0.06, 1.36, 0.06, 0.007], [0.05, 1.22, 0.145, 0.007], [0, 1.12, 0.158, 0.007], [-0.05, 1.22, 0.145, 0.007], [-0.06, 1.36, 0.06, 0.007]], 6, 20), '#5a4330'), loza(en(esfera(0.034, 14), [0, 1.1, 0.158], [0.85, 1.1, 0.5]), TURQUESA), metal(en(new THREE.TorusGeometry(0.034, 0.008, 7, 18), [0, 1.1, 0.158], [0.88, 1.12, 1]), ORO)]),
      ),
      cabeza: () => {
        const pinta: Tono = (x, y, z) => entreTonos(ORO, '#a86f22', Math.max(0, nube(x, y, z)) * 0.5), NOCHE = '#16243f', raya = (l: [number, number][], r: number) => loza(miembro(l.map(([x, y], i): Punto => { const [, c, an, fo] = corteEn(CABEZA, y); return [x, y, c + fo * Math.sqrt(1 - (x / an) ** 2), i === l.length - 1 ? 0.002 : r]; }), 8, 16), NOCHE, 0);
        return faraon ? unir(
          metal(torso(CABEZA, 32, 30), pinta, 0.03), ...par(loza(mancha(CABEZA, 0.072, 0.2, (a) => [0.06, 0.05 - 0.008 * Math.cos(a)]), NOCHE, 0)), ...par(raya([[0.11, 0.198], [0.135, 0.192], [0.153, 0.18]], 0.009)), ...par(raya([[0.025, 0.262], [0.07, 0.275], [0.115, 0.262], [0.14, 0.24]], 0.008)), mirada(ojos, '#a87424', [0.3, 0.3]), metal(miembro([[0, 0.23, 0.162, 0.012], [0, 0.17, 0.182, 0.018], [0, 0.15, 0.187, 0.022]], 10, 9), ORO), metal(miembro([[-0.042, 0.094, 0.162, 0.007], [0, 0.098, 0.176, 0.013], [0.042, 0.094, 0.162, 0.007]], 8, 10), '#c98f2c'), metal(miembro([[-0.034, 0.078, 0.163, 0.006], [0, 0.074, 0.175, 0.013], [0.034, 0.078, 0.163, 0.006]], 8, 10), '#c98f2c'),
          loza(miembro([[0, 0.03, 0.13, 0.022], [0, -0.05, 0.155, 0.024], [0, -0.13, 0.185, 0.028], [0, -0.155, 0.2, 0.018]], 12, 20), AZUL), ...[-0.02, -0.055, -0.09, -0.125].map((y) => metal(en(new THREE.TorusGeometry(0.026, 0.006, 7, 18).rotateX(Math.PI / 2 - 0.25), [0, y, 0.147 - y * 0.29]), ORO)),
          // Tocado a rayas, con las dos caídas sobre los hombros.
          rayas(15, 40, (u, v) => { const a = FRENTE + 0.78 + v * (Math.PI * 2 - 1.56), t = 1 - u * 0.86, q = sc(t, a, 0.03 + Math.sin(u * 2.6) * 0.045), lado = Math.abs(Math.cos(a)); return [q.x * (1 + lado * u * 0.42), q.y + (u < 0.1 ? 0.02 : 0), q.z]; }), metal(cupula([0.155, 0.06, 0.165], [0, 0.335, -0.02], 1.5), como('loza', AZUL)),
          ...par(rayas(13, 6, (u, v) => [0.135 + u * 0.012 + (v - 0.5) * 0.095, 0.09 - u * 0.33, 0.085 + Math.sin(u * 1.8) * 0.095 + 0.014 * Math.sin(v * Math.PI) - v * 0.03])), metal(sobre(sc, 4, 30, (u, v) => [0.8 + (u - 0.5) * 0.09, FRENTE + (v - 0.5) * 3.4, 0.038 + 0.008 * Math.sin(u * Math.PI)]), ORO),
          // Cobra de la frente.
          metal(miembro([[0, 0.3, 0.178, 0.014], [0, 0.35, 0.2, 0.016], [0, 0.4, 0.192, 0.026], [0, 0.44, 0.205, 0.02], [0, 0.45, 0.235, 0.009]], 10, 18), (_x, y) => (y > 0.375 && y < 0.415 ? como('loza', AZUL) : ORO)), ...par(loza(en(esfera(0.006, 6), [0.014, 0.448, 0.217]), '#b8432e')),
        ) : unir(
          carne(torso(CABEZA, 28, 26), SECA), ...vendar(sc, 13, 0.06, 0.985, 1, 1.5, (u) => (u > 0.5 && u < 0.67 ? { desde: FRENTE + 0.92, hasta: FRENTE + Math.PI * 2 - 0.02, ladea: 0.012 } : {})), mirada(ojos, '#6d5644', [0.36]),
          // La venda que le cruza el otro ojo, y las puntas que se le soltaron.
          venda(banda(sc, 0.62, 0.17, { ladea: 0.16, fase: 0.3, fuera: 0.032, desde: FRENTE + 1.6, hasta: FRENTE + Math.PI * 2 - 0.12 }), VENDAS[0]!), suelta(-0.12, 0.33, -0.1, 0.3, -0.08, -0.09), suelta(0.1, 0.12, -0.11, 0.26, 0.06, -0.06), suelta(-0.145, 0.14, 0.03, 0.2, -0.03, 0.03),
          cuero(miembro([[-0.045, 0.088, 0.178, 0.006], [-0.01, 0.08, 0.188, 0.009], [0.045, 0.09, 0.178, 0.006]], 7, 10), '#2a1c18'),
        );
      },
      ojos: () => unir(...ojos.map((o) => brasa(o))),
      brazo: () => brazo(false), otroBrazo: () => brazo(true), pierna: () => pierna(0), otraPierna: () => pierna(1),
    },
    cuello: 1.36, hombro: [0.212, 1.27], cadera: [0.088, 0.8], brilla: faraon ? '#8ff4ff' : '#ffd75e',
  };
}

/** Los que tienen cuerpo propio, además de los comunes de cada clase. */
export const MOLDES: Record<string, Molde> = {
  errante: errado({ piel: '#93a578', hondo: '#4d4a5e', tela: '#4f6478', otra: '#4f6478', roto: '#96704a', pantalon: '#5a4a3c', pelo: '#38322f' }),
  capataz: errado({ piel: '#a39c8c', hondo: '#574c58', tela: '#8c3f34', otra: '#3a2826', roto: '#8d7a55', pantalon: '#3e4a5c', pelo: '#6d655c', capataz: true }),
  esqueleto: esqueleto(),
  golem: golem({ base: '#85898c', claro: '#b4b6b0', oscuro: '#54585d', gema: '#2fb9a8', punta: '#a8fff0', musgo: ['#7f9c46', '#55753a'] }),
  guardian: golem({ base: '#6a5c86', claro: '#a493c4', oscuro: '#372d4d', gema: '#a04cff', punta: '#ecc8ff', oro: '#d9a441' }),
  forjado: forjado({ chapa: '#8d8a94', oscura: '#54505a', borde: '#d08f42' }),
  'maestro-fragua': forjado({ chapa: '#5d4f54', oscura: '#372e33', borde: '#e0823a', maestro: true }),
  momia: momia(false), faraon: momia(true),
};
