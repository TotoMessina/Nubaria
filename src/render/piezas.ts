import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../motor/azar';
import type { Color } from '../motor/tipos';

export type Tres = [number, number, number];

/** Baja un poco la saturación: los colores puros parecen de juguete bajo luz realista. */
function natural(color: Color): THREE.Color {
  const c = new THREE.Color(color), h = c.getHSL({ h: 0, s: 0, l: 0 });
  return c.setHSL(h.h, h.s * 0.78, h.l * 0.8);
}

/** Una pieza de color lista para unir con otras en un modelo. */
export function pieza(g: THREE.BufferGeometry, color: Color, pos: Tres, tam: Tres = [1, 1, 1], giro: Tres = [0, 0, 0]): THREE.BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, c = natural(color), n = s.getAttribute('position').count, colores = new Float32Array(n * 3);
  s.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...tam)));
  // Un poco más clara arriba, para que se lea el volumen; `tono` la aclara o la oscurece punto por punto.
  const p = s.getAttribute('position'), tono = s.getAttribute('tono');
  for (let i = 0; i < n; i++) { const k = (0.8 + Math.max(-0.3, Math.min(0.35, p.getY(i) * 0.4))) * (tono ? tono.getX(i) : 1); colores.set([c.r * k, c.g * k, c.b * k], i * 3); }
  s.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  s.deleteAttribute('uv');
  s.deleteAttribute('tono');
  return s;
}
export const rombo = () => new THREE.OctahedronGeometry(0.5);
export const tallo = () => new THREE.CylinderGeometry(0.03, 0.045, 1, 5);
export const unir = (...piezas: THREE.BufferGeometry[]) => mergeGeometries(piezas);

/** `n` piezas repartidas en círculo. */
export const vuelta = <T>(n: number, f: (cos: number, sen: number, ang: number, i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return f(Math.cos(a), Math.sin(a), a, i); });

/** Pieza torneada: gira un perfil de [radio, altura] alrededor del eje. */
export const torno = (perfil: [radio: number, alto: number][], lados = 14) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados);
export const bola = (r: number, lados = 10) => new THREE.SphereGeometry(r, lados, Math.ceil(lados * 0.7));

/** Rama curva que pasa por los puntos. `punta` es cuánto queda del radio al final. */
export function tubo(puntos: Tres[], radio: number, punta = 1, tramos = 8, lados = 6): THREE.BufferGeometry {
  const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curva, tramos, radio, lados), p = g.getAttribute('position');
  for (let i = 0; i <= tramos; i++) {
    const c = curva.getPointAt(i / tramos), k = 1 + (punta - 1) * (i / tramos);
    for (let l = 0; l <= lados; l++) { const n = i * (lados + 1) + l; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k); }
  }
  return g;
}
/** Cordón enrollado alrededor de un palo. */
export function cordon(radio: number, desde: number, hasta: number, vueltas: number, grosor = 0.009): THREE.BufferGeometry {
  const n = vueltas * 8, puntos = Array.from({ length: n + 1 }, (_, i): Tres => [Math.cos((i / 8) * Math.PI * 2) * radio, desde + ((hasta - desde) * i) / n, Math.sin((i / 8) * Math.PI * 2) * radio]);
  return tubo(puntos, grosor, 1, n, 4);
}

/** Hoja, pétalo o pluma: sale del origen hacia +X, con el nervio más claro, doblada a lo largo y con la punta caída. */
export function lamina(largo: number, ancho: number, caida = 0.15, pliegue = 0.35, tramos = 6): THREE.BufferGeometry {
  const pos: number[] = [], tono: number[] = [], idx: number[] = [];
  for (let i = 0; i <= tramos; i++) {
    const t = i / tramos, w = ancho * 0.5 * Math.max(0.08, Math.sin(Math.PI * t ** 0.8)) * (i === tramos ? 0 : 1);
    for (let k = -2; k <= 2; k++) {
      const u = k / 2;
      pos.push(t * largo, Math.abs(u) * w * pliegue - caida * t * t, u * w);
      tono.push(k ? 0.86 + (i % 2) * 0.12 : 1.25);
      if (i < tramos && k < 2) { const a = i * 5 + k + 2; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tono', new THREE.Float32BufferAttribute(tono, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Como partida a golpes: mueve apenas cada vértice y deja las caras planas. */
export function tallada(g: THREE.BufferGeometry, cuanto = 0.06): THREE.BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'), n = (v: number) => Math.round(v * 1000);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], de = (k: number) => (hash2(n(x) + k * 31, n(z) - k * 17, n(y)) - 0.5) * 2 * cuanto;
    p.setXYZ(i, x + de(1), y + de(2), z + de(3));
  }
  s.computeVertexNormals();
  return s;
}
/** Cristal de seis lados con punta, de 1 de alto y apoyado en y = 0. */
export const cristal = () => tallada(torno([[0, 0], [0.36, 0.02], [0.5, 0.45], [0.42, 0.72], [0, 1]], 6), 0.03);

/** Mango torneado, con pomo y cordón donde va la mano. */
export function mango(desde: number, hasta: number, r: number, madera: Color, cuero: Color): THREE.BufferGeometry[] {
  const l = hasta - desde, en = (k: number) => desde + l * k, agarre = Math.min(0.3, l * 0.6);
  return [
    pieza(torno([[0, desde - 0.03], [r * 1.25, desde - 0.02], [r * 1.4, desde + 0.01], [r, desde + 0.045], [r * 1.08, en(0.35)], [r * 0.88, en(0.7)], [r * 0.95, hasta]], 10), madera, [0, 0, 0]),
    pieza(cordon(r * 1.1, desde + 0.06, desde + 0.06 + agarre, Math.round(agarre / 0.022)), cuero, [0, 0, 0]),
  ];
}
