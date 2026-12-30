import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { corteEn, en, esfera, espejo, lomo, miembro, paño, par, piel, type Corte } from '../../render/animales';
import { entreTonos, forma, Manto, ojazo, parpado, pestanea, sobreojo, type Ojo } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { como, completar } from '../../render/materias';
import { unir } from '../../render/piezas';
import { Dragon, PATAS, type Pose } from './dragon';
import { deCuerpo, deTubo, escamar, placas, type Escama } from '../../render/escamas';

type G = THREE.BufferGeometry;
type Punto = [number, number, number, number];

export interface Piel { nombre: string; lomo: Color; oscuro: Color; panza: Color; tela: Color; hueso: Color }
/** El salvaje es siempre rojo; el propio puede salir de cualquiera de los otros. */
export const SALVAJE: Piel = { nombre: 'rojo', lomo: '#7c2a22', oscuro: '#4a1719', panza: '#c79a5e', tela: '#a84a2c', hueso: '#5d1f1c' };
export const PIELES: readonly Piel[] = [
  { nombre: 'verde', lomo: '#2f6b4a', oscuro: '#1b4231', panza: '#cdbf7c', tela: '#5f9a52', hueso: '#214f38' },
  { nombre: 'azul', lomo: '#2d4a80', oscuro: '#1b2c54', panza: '#a9b9cf', tela: '#5a7fc0', hueso: '#22386a' },
  { nombre: 'violeta', lomo: '#553479', oscuro: '#321c4d', panza: '#cbb0c9', tela: '#8a5cb0', hueso: '#412662' },
  { nombre: 'dorado', lomo: '#a87a2a', oscuro: '#6d4a18', panza: '#ecdcae', tela: '#d3a548', hueso: '#83591d' },
];
const CUERNO = '#e6d8b4', RAIZ = '#6a5340';
const TRAMOS = 7, TRAMO = 0.55, grosor = (i: number) => 0.3 * (1 - i / (TRAMOS + 0.8));
/** Largo del brazo y de la mano de cada ala. */
const BRAZO = 2.1, MANO = 3.1;
const cuero = (g: G) => completar(g, 'cuero');

/** Lomo oscuro que se aclara hacia la panza, con franjas suaves. `x` cambia de una escama a otra. */
const tonoDe = (c: Piel, arriba: number, largo: number, x = 0): Color => {
  const franja = Math.max(0, Math.sin(largo * 4.6) - 0.35) * Math.max(0, arriba + 0.25) * 0.75, base = arriba > 0 ? entreTonos(c.lomo, c.oscuro, arriba ** 2 * 0.6 + franja + x * 0.22) : entreTonos(c.lomo, c.panza, -arriba * 0.55 + x * 0.1);
  return base;
};
const azar = (i: number) => ((i * 7919) % 97) / 97;
const escama = (c: Piel, largo: number, ancho: number, donde = 0, tope = -0.62) => (p: THREE.Vector3, n: THREE.Vector3, _u: number, i: number): Escama | null => {
  if (n.y < tope) return null;
  const tono = tonoDe(c, n.y, p.z + donde, azar(i)), k = 0.9 + azar(i + 31) * 0.2;
  return { largo: largo * k, ancho: ancho * k, tono, punta: entreTonos(tono, c.tela, 0.45) };
};
/** Cresta: una púa chata y curva hacia atrás, del color de la piel en la base y clara en la punta. */
const cresta = (c: Piel, y: number, z: number, k: number) => cuero(piel(en(miembro([[0, -0.1, 0.08, 0.13], [0, 0.1, 0.03, 0.125], [0, 0.26, -0.1, 0.075], [0, 0.4, -0.29, 0.004]], 8, 10), [0, y, z], [0.34 * k, k, k]), (_x, q) => entreTonos(c.oscuro, entreTonos(c.tela, CUERNO, 0.55), (q - y) / (0.36 * k)), 0.04));
const garra = (x: number, y: number, z: number, k: number, baja = 0.07) => cuero(piel(miembro([[x, y + 0.02 * k, z - 0.05 * k, 0.03 * k], [x, y + 0.035 * k, z + 0.05 * k, 0.034 * k], [x, y - baja * 0.3 * k, z + 0.14 * k, 0.022 * k], [x, y - baja * k, z + 0.2 * k, 0.002]], 7, 8), (_x, _y, q) => entreTonos(RAIZ, CUERNO, (q - z + 0.05) / (0.16 * k)), 0.03));

const CUERPO: Corte[] = [[-1.85, 0.03, 0.24, 0.26], [-1.3, 0.03, 0.46, 0.5], [-0.7, -0.01, 0.56, 0.6], [0, -0.06, 0.6, 0.68], [0.6, -0.02, 0.68, 0.8], [1.1, 0.14, 0.58, 0.68], [1.48, 0.36, 0.42, 0.45], [1.8, 0.56, 0.2, 0.2]];
/** Silla de cuero con su manta, los bordes cosidos y la cincha. */
const montura = () => {
  const arco = (z: number, a: number, fuera: number): [number, number, number] => { const [, y, an, al] = corteEn(CUERPO, z); return [Math.sin(a) * (an + fuera), y + Math.cos(a) * (al + fuera), z]; };
  const manta = como('lana', '#8f2f36'), filo = como('lana', '#d9a94e'), suela = como('cuero', '#7a4c2a'), oscura = como('cuero', '#4d2f1a'), oro = como('metal', '#d9a441');
  return unir(
    piel(paño(12, 20, (u, v) => arco(-0.24 + u * 1.02, (v - 0.5) * 2.7, 0.075 + 0.012 * Math.sin(v * 40) * Math.abs(v - 0.5))), (_x, _y, z) => (z < -0.17 || z > 0.71 ? filo : manta), 0.05),
    piel(miembro([[0, 0.92, -0.26, 0.1], [0, 0.83, -0.05, 0.19], [0, 0.79, 0.25, 0.2], [0, 0.86, 0.52, 0.15], [0, 1.04, 0.7, 0.07], [0, 1.1, 0.74, 0.02]], 14, 22), (_x, y) => (y > 1 ? oscura : suela), 0.05),
    ...par(piel(paño(6, 6, (u, v) => arco(0.02 + v * 0.4 + u * 0.03, 0.42 + u * 0.95, 0.105 + 0.02 * Math.sin(u * Math.PI))), suela, 0.05)),
    ...par(piel(en(new THREE.TorusGeometry(0.075, 0.016, 7, 16), [0.76, -0.34, 0.26], [1, 1.2, 1], [0, 1.3, 0]), oro, 0)),
    piel(paño(3, 40, (u, v) => arco(0.2 + u * 0.09, v * Math.PI * 2, 0.085)), oscura, 0.04),
    ...par(piel(en(esfera(0.035, 8), [0.42, 0.56, 0.24], [0.6, 1, 1]), oro, 0)),
  );
};
const cuerpo = (c: Piel, silla: boolean) => {
  const s = deCuerpo(CUERPO);
  return unir(
    cuero(piel(lomo(CUERPO, 22, 24), (_x, _y, z, a) => tonoDe(c, a, z, 0.4), 0.05)),
    escamar(new Manto(), s, 26, 25, escama(c, 0.25, 0.2), -1, 0.03, 0.995).pieza('cuero'),
    ...placas(s, 17, 0.98, (_x, y, z) => entreTonos(entreTonos(c.panza, c.lomo, 0.3), c.panza, 0.35 + Math.sin(z * 30) * 0.12 - y * 0.8), 0.04, 1),
    ...[[-1.62, 0.62], [-1.28, 0.75], [-0.9, 0.88], [-0.5, 0.98], [-0.08, 1.06], [0.36, 1.12], [0.8, 1.12], [1.2, 1.02]].filter(([z]) => !silla || z! < -0.4 || z! > 0.9).map(([z, k]) => { const [, y, , al] = corteEn(CUERPO, z!); return cresta(c, y + al, z!, k!); }),
  );
};
const CUELLO: Punto[] = [[0, -0.12, -0.5, 0.42], [0, 0.0, -0.1, 0.4], [0, 0.28, 0.32, 0.325], [0, 0.66, 0.68, 0.275], [0, 0.92, 1.08, 0.25], [0, 0.98, 1.38, 0.22]];
const cuello = (c: Piel) => {
  const s = deTubo(CUELLO), arriba = (u: number) => s(u, Math.PI / 2);
  return unir(
    cuero(piel(miembro(CUELLO, 18, 22), (_x, _y, z, a) => tonoDe(c, a, z + 1.35, 0.4), 0.05)),
    escamar(new Manto(), s, 18, 17, escama(c, 0.2, 0.16, 1.35, -0.6), -1, 0.08, 0.97).pieza('cuero'),
    ...placas(s, 13, 0.95, (_x, _y, z) => entreTonos(c.panza, c.lomo, 0.12 + Math.sin(z * 40) * 0.08), 0.06, 0.97, 0.024),
    ...[0.2, 0.36, 0.52, 0.67, 0.81].map((u, i) => { const p = arriba(u); return cresta(c, p.y - 0.02, p.z, 0.9 - i * 0.09); }),
  );
};
/** Cráneo ancho atrás, con pómulos, y hocico que se afina y vuelve a abrirse en la nariz. */
const CRANEO: Corte[] = [[-0.36, 0.05, 0.19, 0.2], [-0.14, 0.09, 0.32, 0.29], [0.1, 0.1, 0.345, 0.285], [0.34, 0.05, 0.27, 0.215], [0.6, 0, 0.2, 0.15], [0.84, -0.005, 0.19, 0.135], [0.98, -0.02, 0.15, 0.11], [1.04, -0.03, 0.06, 0.05]];
const OJO: Ojo = { pos: [0.238, 0.175, 0.225], dir: [0.86, 0.14, 0.5], r: 0.112, iris: '#ffffff', pupila: 0.02 };
const diente = (x: number, y: number, z: number, k: number, giro = 0) => completar(piel(en(miembro([[0, 0.03, 0, 0.026], [0, -0.03, 0.006, 0.024], [0, -0.09, -0.008, 0.013], [0, -0.13, -0.03, 0.001]], 6, 7), [x, y, z], [Math.abs(k), k, Math.abs(k)], [0, giro, 0]), '#f6eeda', 0.02), 'loza');
const craneo = (c: Piel) => {
  const s = deCuerpo(CRANEO), boca = '#6d2430', m = new Manto(), ceja = entreTonos(c.oscuro, '#000000', 0.12);
  escamar(m, s, 15, 17, (p, n, _u, i) => {
    // Los ojos y el borde de la boca quedan limpios; en el hocico son chicas.
    if (n.y < -0.35 || p.z > 0.9 || p.y < -0.06 || Math.hypot(Math.abs(p.x) - 0.3, p.y - 0.175, p.z - 0.235) < 0.13) return null;
    const k = p.z > 0.4 ? 0.62 : 1, tono = tonoDe(c, n.y * 0.8, 0.2, azar(i));
    return { largo: 0.14 * k, ancho: 0.115 * k, tono, punta: entreTonos(tono, c.tela, 0.4) };
  });
  const cuernoDe = (puntos: Punto[], anillos: number) => cuero(piel(miembro(puntos.map(([x, y, z, r]) => [x, y, z, r]), 12, 44), (x, y, z) => {
    const t = Math.hypot(x - puntos[0]![0], y - puntos[0]![1], z - puntos[0]![2]);
    return entreTonos(entreTonos(RAIZ, CUERNO, t * 1.5), RAIZ, Math.sin(t * anillos) > 0.45 ? Math.max(0, 0.42 - t * 0.4) : 0);
  }, 0.03));
  // Abanico de la mejilla: tres púas con piel entre medio.
  const puas: [number, number, number][] = [[0.42, 0.3, -0.52], [0.56, 0.07, -0.6], [0.47, -0.16, -0.5]], raiz: [number, number, number][] = [[0.26, 0.17, -0.08], [0.3, 0.06, -0.06], [0.27, -0.06, -0.06]];
  const abanico = paño(12, 5, (u, v) => {
    const t = u * 2, k = Math.min(1, Math.floor(t)), f = t - k, l = v * (1 - 0.24 * Math.sin(f * Math.PI)), q = (i: number) => raiz[k]![i]! + (raiz[k + 1]![i]! - raiz[k]![i]!) * f, w = (i: number) => puas[k]![i]! + (puas[k + 1]![i]! - puas[k]![i]!) * f;
    return [q(0) + (w(0) - q(0)) * l, q(1) + (w(1) - q(1)) * l, q(2) + (w(2) - q(2)) * l];
  });
  return unir(
    cuero(piel(lomo(CRANEO, 24, 30), (x, y, z, a) => (a < -0.8 && z > 0.1 && Math.abs(x) < 0.14 ? boca : tonoDe(c, a * 0.8, 0.2, y < -0.05 ? 0 : 0.35)), 0.04)), m.pieza('cuero'),
    ...par(cuernoDe([[0.15, 0.27, -0.06, 0.085], [0.23, 0.42, -0.26, 0.08], [0.31, 0.5, -0.58, 0.058], [0.33, 0.6, -0.9, 0.034], [0.28, 0.79, -1.12, 0.003]], 62)),
    ...par(cuernoDe([[0.255, 0.21, -0.14, 0.05], [0.35, 0.27, -0.32, 0.042], [0.4, 0.3, -0.5, 0.024], [0.4, 0.37, -0.64, 0.002]], 70)),
    ...par(cuero(piel(abanico, (x) => entreTonos(c.oscuro, c.tela, (x - 0.28) / 0.2), 0.05))),
    ...puas.flatMap((q, i) => { const r = raiz[i]!; return par(cuero(piel(miembro([[...r, 0.036], [(r[0] + q[0]) / 2 + 0.02, (r[1] + q[1]) / 2, (r[2] + q[2]) / 2, 0.024], [...q, 0.003]], 7, 8), (_x, _y, z) => entreTonos(c.oscuro, CUERNO, (-z - 0.1) / 0.45), 0.03))); }),
    // Arco de la ceja: baja hacia el hocico y le da la mirada.
    ...par(cuero(piel(en(miembro([[0.27, 0.325, -0.05, 0.01], [0.305, 0.325, 0.08, 0.036], [0.3, 0.285, 0.23, 0.042], [0.235, 0.215, 0.36, 0.03], [0.16, 0.165, 0.47, 0.005]], 10, 16), [0, 0, 0]), (_x, _y, z) => entreTonos(ceja, c.lomo, z * 0.9), 0.04))),
    ...par(completar(sobreojo({ ...OJO, r: 0.114 }, ceja, 0.5), 'cuero')),
    // El labio, una línea más clara que sube en la punta, y la nariz con su agujero.
    ...par(cuero(piel(miembro([[0.265, -0.11, 0.12, 0.022], [0.24, -0.125, 0.35, 0.03], [0.185, -0.1, 0.62, 0.028], [0.165, -0.085, 0.84, 0.028], [0.1, -0.075, 1.0, 0.022], [0, -0.07, 1.035, 0.02]], 8, 20), entreTonos(c.lomo, c.panza, 0.3), 0.04))),
    ...par(cuero(piel(en(esfera(0.06, 12), [0.098, 0.07, 0.9], [1, 0.75, 1.35], [0.3, 0.35, 0]), tonoDe(c, 0.3, 0.2, 0.2), 0.04))), ...par(completar(piel(en(esfera(0.024, 9), [0.133, 0.086, 0.948], [0.7, 0.6, 1.3], [0.35, 0.6, 0.3]), '#1d0d0d', 0), 'mate')),
    ...par(cresta(c, 0.115, 0.55, 0.26).translate(0.05, 0, 0)), cresta(c, 0.34, -0.02, 0.5), cresta(c, 0.29, -0.24, 0.62),
    ...[[0.142, 0.9, 1.15], [0.166, 0.76, 0.72], [0.172, 0.64, 0.62], [0.186, 0.52, 0.78], [0.21, 0.4, 0.55]].flatMap(([x, z, k]) => par(diente(x!, -0.115 - (z! < 0.6 ? 0.012 : 0), z!, k!))),
  );
};
const quijada = (c: Piel) => {
  const cortes: Corte[] = [[-0.16, -0.01, 0.22, 0.12], [0.08, -0.045, 0.245, 0.115], [0.32, -0.055, 0.2, 0.09], [0.6, -0.04, 0.15, 0.075], [0.84, -0.025, 0.125, 0.07], [0.95, -0.01, 0.05, 0.035]], s = deCuerpo(cortes);
  return unir(
    cuero(piel(lomo(cortes, 20, 20), (x, _y, z, a) => (a > 0.55 && z > 0 ? '#7d2a38' : entreTonos(c.panza, c.lomo, a * 0.6 + 0.25 + (Math.abs(x) > 0.2 ? 0.2 : 0))), 0.04)),
    ...placas(s, 7, 0.9, (_x, _y, z) => entreTonos(c.panza, c.lomo, 0.1 + Math.sin(z * 44) * 0.08), 0.08, 0.95, 0.014, 8),
    completar(piel(en(miembro([[0, 0.05, 0.02, 0.07], [0, 0.075, 0.3, 0.085], [0, 0.08, 0.55, 0.066], [0, 0.1, 0.74, 0.012]], 10, 14), [0, 0, 0], [1, 0.62, 1]), (x) => (Math.abs(x) < 0.012 ? '#a8404e' : '#cf6470'), 0.03), 'piel'),
    ...[[0.1, 0.83, 0.95], [0.128, 0.68, 0.55], [0.142, 0.55, 0.62], [0.168, 0.42, 0.5]].flatMap(([x, z, k]) => par(diente(x!, 0.045, z!, -k!))),
    ...[[0, 0.7, 0.2], [0, 0.52, 0.26], [0, 0.32, 0.32]].flatMap(([x, z, k]) => { const g = cresta(c, 0, 0, k!).scale(1, -1, 1).rotateX(0.2).translate(x!, -0.1, z!), i = g.index ? g.toNonIndexed() : g; return [espejo(i)]; }),
  );
};
/** El iris, con la luz propia de `ojos`, y encima la pupila en rendija con sus brillos. */
const iris = () => {
  const [bola] = ojazo({ ...OJO, r: OJO.r * 1.004 });
  return piel(bola!, (x, y, z) => { const q = new THREE.Vector3(x - OJO.pos[0], y - OJO.pos[1], z - OJO.pos[2]).divideScalar(OJO.r), t = q.angleTo(new THREE.Vector3(...OJO.dir)); return t > 1.13 ? '#1a0f0a' : entreTonos('#ffffff', '#7a4418', t > 1 ? 1 : 0.15 + q.y * 0.75); }, 0);
};
const pupila = () => {
  const d = new THREE.Vector3(...OJO.dir).normalize(), alto = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), lado = new THREE.Vector3().crossVectors(alto, d), [, a, b] = ojazo(OJO);
  return unir(piel(paño(14, 4, (u, v) => { const t = (u - 0.5) * 1.75, w = (v - 0.5) * 0.44 * Math.cos((t * Math.PI) / 1.75) ** 0.7, q = d.clone().addScaledVector(alto, Math.tan(t * 0.9)).addScaledVector(lado, w * 1.15).normalize().multiplyScalar(OJO.r * 1.02); return [OJO.pos[0] + q.x, OJO.pos[1] + q.y, OJO.pos[2] + q.z]; }), como('loza', '#0b0605'), 0), en(a!, [0, 0, 0]).translate(OJO.dir[0] * 0.004, 0, OJO.dir[2] * 0.004), b!.translate(OJO.dir[0] * 0.004, 0, OJO.dir[2] * 0.004));
};

/** `pliega`, de 0 a 1: el ala cerrada junta los dedos y afloja la tela. Las dos formas tienen los mismos puntos, así se pasa de una a otra. */
const conPliegue = (hacer: (pliega: number) => G, lado: 1 | -1): G => {
  const [g, p] = [0, 1].map((k) => { const x = hacer(k); return lado > 0 ? x : espejo(x); }) as [G, G];
  g.morphAttributes.position = [p.getAttribute('position') as THREE.BufferAttribute];
  g.morphAttributes.normal = [p.getAttribute('normal') as THREE.BufferAttribute];
  g.computeBoundingSphere();
  return g;
};
/** Tela del ala: oscura contra los huesos, encendida en el medio y con venas finas. `k`: qué tan cerca del borde; `f`: entre un hueso y otro. */
const tela = (c: Piel, k: number, f: number): Color => entreTonos(entreTonos(c.hueso, c.tela, 0.3 + Math.sin(f * Math.PI) * 0.75), k > 0.93 ? c.oscuro : entreTonos(c.tela, c.panza, 0.35), k > 0.93 ? 0.6 : k * 0.4 * Math.sin(f * Math.PI));
/** Un paño que sabe en qué lugar de la tela está cada punto, para pintarlo igual abierto que cerrado. */
const telon = (filas: number, columnas: number, punto: (u: number, v: number) => [number, number, number], tono: (u: number, v: number) => Color): G => {
  const g = paño(filas, columnas, punto), orden = Array.from(g.index!.array), donde = orden.map((i) => [Math.floor(i / (columnas + 1)) / filas, (i % (columnas + 1)) / columnas] as const);
  let n = 0;
  return cuero(piel(g, () => { const [u, v] = donde[n++]!; return tono(u, v); }, 0.03));
};
const brazo = (c: Piel, pliega: number) => {
  const largos: Punto[] = [[-0.12, -0.06, 0, 0.2], [0.25, 0.02, 0.03, 0.215], [BRAZO * 0.48, 0.09, 0.12, 0.125], [BRAZO * 0.8, 0.05, 0.07, 0.115], [BRAZO, 0, 0, 0.09]], m = new Manto();
  // Escamas hasta el codo, cada vez más chicas.
  const s = deTubo(largos);
  escamar(m, s, 13, 11, (_p, n, u, i) => { const k = 1 - u * 0.45, tono = tonoDe(c, Math.abs(n.y) * 0.75, 0.2, azar(i)); return { largo: 0.2 * k, ancho: 0.14 * k, tono, punta: entreTonos(tono, c.tela, 0.4) }; }, 1, 0.04, 0.9);
  return unir(
    cuero(piel(miembro(largos, 12, 18), (_x, _y, _z, a) => tonoDe(c, Math.abs(a) * 0.7, 0.2, 0.3), 0.04)), m.pieza('cuero'),
    telon(14, 12, (u, v) => {
      const hondo = (1.75 - Math.sin(u * Math.PI) * 0.35 + u * 0.3) * (1 - pliega * 0.45), onda = Math.sin(v * Math.PI) * (0.12 + pliega * 0.1) + pliega * Math.sin(u * 16) * 0.05 * v;
      return [u * BRAZO, 0.02 - onda, 0.05 - v * hondo];
    }, (u, v) => tela(c, v, u)),
  );
};
/** La mano: tres dedos con nudillos que salen de la muñeca, y la tela entre ellos, festoneada en el borde. */
const mano = (c: Piel, pliega: number) => {
  const cierra = 1 - pliega * 0.8, dedos = [0, 0.62, 1.15, 1.571].map((a) => a * cierra), largos = [MANO, 2.75, 2.35, 2.05 + pliega * 0.1], punta = (t: number): [number, number, number] => {
    const k = Math.min(2, Math.floor(t * 3 + 1e-6)), f = t * 3 - k, a = dedos[k]! + (dedos[k + 1]! - dedos[k]!) * f, l = (largos[k]! + (largos[k + 1]! - largos[k]!) * f) * (1 - 0.22 * Math.sin(f * Math.PI));
    return [Math.cos(a) * l, -Math.sin(a) * l, f];
  }, baja = (v: number) => -v * v * 0.16;
  return unir(
    telon(30, 10, (u, v) => { const [x, z, f] = punta(u), hueco = Math.sin(f * Math.PI); return [x * v, baja(v) - hueco * (0.13 + pliega * 0.12) * Math.sin(v * Math.PI * 0.8), z * v]; }, (u, v) => tela(c, v, u * 3 - Math.min(2, Math.floor(u * 3 + 1e-6)))),
    ...[0, 1, 2].map((k) => { const [x, z] = punta(k / 3), r = 1 - k * 0.12; return cuero(piel(miembro([[0, 0.02, 0, 0.085 * r], [x * 0.2, 0.03, z * 0.2, 0.056 * r], [x * 0.42, 0.02 + baja(0.42) * 0.8, z * 0.42, 0.066 * r], [x * 0.5, baja(0.5) + 0.01, z * 0.5, 0.046 * r], [x * 0.78, baja(0.78), z * 0.78, 0.034 * r], [x * 1.03, baja(1) - 0.02, z * 1.03, 0.004]], 8, 20), entreTonos(c.hueso, c.lomo, 0.35), 0.04)); }),
    cuero(piel(en(esfera(0.115, 12), [0, 0.02, 0], [1.15, 0.9, 1]), entreTonos(c.lomo, c.oscuro, 0.3), 0.04)),
    garra(0, 0, 0, 1.9, 0.1).rotateX(-0.5).translate(0.03, 0.05, 0.1),
  );
};
const pata = (c: Piel, atras: boolean) => {
  const g = atras ? 1 : 0.86, h = PATAS - 0.12, z = atras ? 1 : -0.45, m = new Manto();
  const puntos: Punto[] = [[-0.06, 0.24, -0.02, 0.2 * g], [0.03, 0, 0.02, (atras ? 0.37 : 0.31) * g], [0.07, -h * 0.4, 0.2 * z, 0.225 * g], [0.07, -h * 0.68, -0.13 * z, 0.13 * g], [0.06, -h * 0.88, -0.03 * z, 0.115 * g], [0.06, -h * 0.98, 0.04, 0.14 * g]];
  escamar(m, deTubo(puntos), 18, 14, (_p, n, u, i) => { const k = (1 - u * 0.5) * g, tono = tonoDe(c, n.x * 0.5 + 0.25 - u * 0.2, 0.2, azar(i)); return { largo: 0.2 * k, ancho: 0.175 * k, alza: 0.012 * k, cae: 0.018 * k, tono, punta: entreTonos(tono, c.tela, 0.4) }; }, 1, 0.06, 0.93);
  return unir(
    cuero(piel(miembro(puntos, 14, 22), (_x, y) => entreTonos(tonoDe(c, 0.2, 0.2, 0.3), c.oscuro, -y / h - 0.5), 0.04)), m.pieza('cuero'),
    ...[-0.14, 0, 0.14].flatMap((x) => {
      const k = x ? 0.92 : 1.05, d = x * 0.75;
      return [cuero(piel(miembro([[0.06 + x * 0.4, -h + 0.03, 0.02, 0.09 * g], [0.06 + x, -h + 0.035, 0.17 * k, 0.082 * g], [0.06 + x + d * 0.3, -h + 0.0, 0.3 * k, 0.074 * g], [0.06 + x + d * 0.4, -h - 0.02, 0.37 * k, 0.045 * g]], 10, 12), (_x, y) => entreTonos(c.oscuro, c.lomo, (y + h + 0.02) * 7), 0.04)), garra(0.06 + x + d * 0.42, -h - 0.02, 0.38 * k, 1.05 * g)];
    }),
    garra(0, 0, 0, 0.75 * g).rotateY(Math.PI).translate(0.06, -h + 0.03, -0.1),
  );
};
const tramo = (c: Piel, i: number) => {
  const r = grosor(i), q = grosor(i + 1), puntos: Punto[] = [[0, 0, -TRAMO - 0.05, q * 0.98], [0, 0, -TRAMO * 0.7, (r + q * 2) / 3], [0, 0, -TRAMO * 0.3, (r * 2 + q) / 3], [0, 0, 0.12, r * 0.98]], s = deTubo(puntos), k = 1 - i * 0.085, punta = i === TRAMOS - 1;
  // La punta: una hoja con nervio, como la de un naipe.
  const hoja = (lado: number) => paño(10, 5, (u, v) => { const w = Math.sin(Math.PI * Math.min(1, u * 1.02) ** 0.62) * 0.33 * (1 - u * 0.15); return [lado * v * w, 0.03 * (1 - v) - 0.05 * v * v, -TRAMO + 0.06 - u * 0.86 + v * w * 0.35]; });
  return unir(
    cuero(piel(miembro(puntos, 14, 10), (_x, _y, z, a) => tonoDe(c, a, z - 1.6 - i * TRAMO, 0.4), 0.05)),
    escamar(new Manto(), s, 6, Math.max(8, 14 - i), escama(c, 0.19 * k, 0.15 * k, -1.6 - i * TRAMO, -0.58), -1, 0.12, 0.96).pieza('cuero'),
    ...placas(s, 4, 0.92, () => entreTonos(c.panza, c.lomo, 0.15), 0.03, 0.97, 0.018 * k, 8),
    cresta(c, r - 0.02, -0.02, 0.66 - i * 0.06), cresta(c, (r + q) / 2 - 0.02, -TRAMO * 0.52, 0.63 - i * 0.06),
    ...(punta ? [...[1, -1].map((l) => cuero(piel(hoja(l), (x) => entreTonos(c.tela, c.oscuro, Math.abs(x) * 2.6), 0.04))), cuero(piel(miembro([[0, 0.01, -TRAMO + 0.05, 0.05], [0, 0.02, -TRAMO - 0.4, 0.034], [0, 0, -TRAMO - 0.9, 0.003]], 8, 12), (_x, _y, z) => entreTonos(c.oscuro, CUERNO, (-z - TRAMO - 0.3) * 1.6), 0.03))] : []),
  );
};

/** Con el ala cerrada: hacia dónde van el brazo y la mano, y hacia dónde cuelga la tela de cada uno. Es el ala izquierda (+x); la otra es su reflejo. */
const giroDe = (largo: number[], cuelga: number[]): THREE.Quaternion => {
  const x = new THREE.Vector3(...largo).normalize(), z = new THREE.Vector3(...cuelga).negate();
  z.addScaledVector(x, -z.dot(x)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
};
const cerrada = (brazoA: number[], brazoB: number[], manoA: number[], manoB: number[]) => { const hombro = giroDe(brazoA, brazoB); return { hombro, codo: hombro.clone().invert().multiply(giroDe(manoA, manoB)) }; };
const POSADA = cerrada([0.4, 0.74, -0.55], [-0.1, -0.7, -0.7], [-0.13, -0.3, -0.95], [0.1, -1, 0.25]), ECHADA = cerrada([0.62, 0.3, -0.72], [-0.3, -0.5, -0.8], [-0.16, -0.17, -0.97], [0.45, -0.9, 0.1]);
const alReves = (q: THREE.Quaternion, lado: 1 | -1) => (lado > 0 ? q.clone() : new THREE.Quaternion(q.x, -q.y, -q.z, q.w));

const ambos = (g: G): G => unir(...par(g));
/** Todas las piezas de uno de ese color, cada una con su nombre. */
const piezasDe = (c: Piel, silla: boolean): Record<string, () => G> => {
  const l: Record<string, () => G> = {
    quijada: () => quijada(c), craneo: () => craneo(c), pupila: () => ambos(pupila()), iris: () => ambos(iris()), cuello: () => cuello(c), [`cuerpo${silla}`]: () => cuerpo(c, silla),
    parpados: () => cuero(ambos(unir(...parpado(OJO, entreTonos(c.lomo, c.oscuro, 0.4), '#1d0f0d')))), ...(silla ? { silla: montura } : {}),
  };
  for (const k of [1, -1] as const) {
    l[`brazo${k}`] = () => conPliegue((p) => brazo(c, p), k);
    l[`mano${k}`] = () => conPliegue((p) => mano(c, p), k);
    for (const atras of [true, false]) l[`pata${atras}${k}`] = () => { const g = pata(c, atras); return k > 0 ? g : espejo(g); };
  }
  for (let i = 0; i < TRAMOS; i++) l[`cola${i}`] = () => tramo(c, i);
  return l;
};
/** Cada color se arma una sola vez, y queda para el próximo. */
const armar = (c: Piel, id: string, hacer: () => G): G => { hechas.add(`${c.nombre}-${id}`); return forma(`dragon-${c.nombre}-${id}`, hacer); };
const hechas = new Set<string>();
/** Arma una pieza de las que faltan, y dice si ya están todas. Llamada en cada cuadro antes de que aparezca, evita el tirón de armarlo entero de golpe. */
export function alistar(c: Piel = SALVAJE, silla = false): boolean {
  const falta = Object.entries(piezasDe(c, silla)).find(([id]) => !hechas.has(`${c.nombre}-${id}`));
  if (falta) armar(c, ...falta);
  return !falta;
}

interface Ala { lado: 1 | -1; hombro: THREE.Group; codo: THREE.Group; mallas: THREE.Mesh[]; cerrada: Record<'hombro' | 'codo', [posada: THREE.Quaternion, echada: THREE.Quaternion]> }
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
  private readonly mat = materialPersona();
  private readonly ojos = new THREE.MeshBasicMaterial({ color: '#ffd24a', vertexColors: true });
  private readonly brasa = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false });
  private readonly fuego: THREE.Mesh;
  private readonly parpados: THREE.Mesh;
  private readonly aux = new THREE.Quaternion();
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
    const piezas = piezasDe(c, silla), malla = (id: string, mat: THREE.Material = this.mat) => new THREE.Mesh(armar(c, id, piezas[id]!), mat);
    this.cuello.position.set(0, 0.42, 1.35);
    this.cabeza.position.set(0, 0.95, 1.3);
    this.quijada = malla('quijada');
    this.quijada.position.set(0, -0.12, 0.05);
    this.fuego = new THREE.Mesh(esfera(0.2, 10), this.brasa);
    this.fuego.position.set(0, -0.04, 0.72);
    this.parpados = malla('parpados');
    this.cabeza.add(malla('craneo'), malla('pupila'), malla('iris', this.ojos), this.quijada, this.fuego, this.parpados);
    this.cuello.add(malla('cuello'), this.cabeza);
    for (const lado of [1, -1] as const) {
      const hombro = new THREE.Group(), codo = new THREE.Group();
      hombro.position.set(lado * 0.42, 0.55, 0.75);
      codo.position.set(lado * BRAZO, 0, 0);
      const mallas = [malla(`brazo${lado}`), malla(`mano${lado}`)];
      hombro.add(mallas[0]!, codo);
      codo.add(mallas[1]!);
      this.alas.push({ lado, hombro, codo, mallas, cerrada: { hombro: [alReves(POSADA.hombro, lado), alReves(ECHADA.hombro, lado)], codo: [alReves(POSADA.codo, lado), alReves(ECHADA.codo, lado)] } });
      this.todo.add(hombro);
    }
    for (const atras of [true, false]) { for (const k of [1, -1]) { const q = new THREE.Group(); q.position.set(k * (atras ? 0.45 : 0.5), 0, atras ? -0.85 : 0.85); q.add(malla(`pata${atras}${k}`)); this.patas.push({ q, atras }); this.todo.add(q); } }
    let de: THREE.Group = this.todo;
    for (let i = 0; i < TRAMOS; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 0.02, i ? -TRAMO : -1.6); g.add(malla(`cola${i}`)); de.add(g); this.cola.push(g); de = g; }
    this.todo.add(malla(`cuerpo${silla}`), this.cuello);
    if (silla) this.todo.add((this.silla = malla('silla')));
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
    // De cría es cabezón.
    this.cabeza.scale.setScalar(1 + (1 - Math.min(1, d.tam ?? 1)) * 0.5);
    if (this.silla) this.silla.visible = !!d.grande;
    const cabecea = p > 0.5 ? 0 : -Math.atan2(d.vel[1], Math.max(5, Math.hypot(d.vel[0], d.vel[2]))) * 0.6;
    this.todo.rotation.set(cabecea, 0, d.inclina * (1 - p) + c * 1.15);
    this.todo.position.set(this.golpeado > 0 ? Math.sin(this.golpeado * 70) * 0.09 : 0, -0.62 * s - 0.5 * c + Math.sin(seg * 1.3) * 0.03 * p, 0);

    // En picada pega las alas al cuerpo; dando vueltas aletea y planea de a ratos.
    const picada = modo === 'embiste', apuro = modo === 'avisa' || modo === 'baja' ? 7.5 : 4.4, planea = modo === 'ronda' ? 0.45 + 0.55 * Math.max(0, Math.sin(seg * 0.8)) : 1;
    const bate = picada ? 0.5 : Math.sin(seg * apuro) * 0.62 * planea + 0.12, dobla = picada ? -0.5 : Math.sin(seg * apuro - 1) * 0.5 * planea - 0.1, barre = picada ? 0.85 : 0.08;
    const mezcla = (vuela: number, posado: number) => vuela + (posado - vuela) * p;
    for (const { lado, hombro, codo, mallas, cerrada: q } of this.alas) {
      hombro.rotation.set(0, lado * barre, lado * bate);
      codo.rotation.set(0, lado * barre * 0.4, lado * dobla);
      hombro.quaternion.slerp(this.aux.slerpQuaternions(...q.hombro, s), p);
      codo.quaternion.slerp(this.aux.slerpQuaternions(...q.codo, s), p);
      // Respira, y al caer se le abren.
      hombro.rotateZ(lado * (Math.sin(seg * 1.3) * 0.025 * p - c * 0.5));
      for (const m of mallas) m.morphTargetInfluences![0] = p;
    }
    // Dormido se echa sobre las patas, estiradas hacia adelante.
    for (const { q, atras } of this.patas) { q.rotation.x = mezcla(atras ? 1.05 : 0.8, 0) - s * 1.5 + Math.sin((d.paso ?? 0) + (atras === q.position.x > 0 ? 0 : Math.PI)) * 0.45 * this.anda * p; q.position.y = -0.5 * s; }

    // Dormido apoya la cabeza; para morder la levanta, y para soplar la baja.
    const alza = Math.max(0, d.alza), muerde = d.alza < -0.6 ? 1 : 0, sopla = modo === 'sopla' ? 1 : 0;
    this.cuello.rotation.x = ir(this.cuello.rotation.x, 1.2 * s + p * quieto * (0.16 - alza * 0.95 + muerde * 0.45) + sopla * 0.55 + (modo === 'avisa' ? -0.35 : 0) + (picada ? 0.35 : 0) + (d.abordo ? 0.5 : 0) + c * 0.5, 9);
    this.cuello.rotation.y = Math.sin(seg * 0.9) * 0.12 * quieto + 0.35 * s;
    this.cabeza.rotation.x = ir(this.cabeza.rotation.x, -1.05 * s + p * quieto * (0.1 + alza * 0.6) + sopla * 0.35 + (modo === 'avisa' ? 0.3 : 0), 9);
    this.quijada.rotation.x = ir(this.quijada.rotation.x, modo === 'avisa' || sopla ? 0.62 : picada ? 0.4 : alza > 0.1 ? 0.55 : c > 0.3 ? 0.3 : 0.06, 10);
    const arde = modo === 'avisa' && d.ataques % 2 === 0 ? 1 : sopla;
    this.brasa.opacity = ir(this.brasa.opacity, arde * 0.9, 8);
    this.fuego.scale.setScalar(0.7 + Math.sin(seg * 31) * 0.15);
    this.cola.forEach((g, i) => g.rotation.set((0.06 - 0.1 * s) * p * quieto, Math.sin(seg * 1.6 - i * 0.7) * 0.13 * quieto + 0.34 * s, 0));
    this.parpados.visible = s + c > 0.5 || pestanea(seg);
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
