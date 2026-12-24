import * as THREE from 'three';
import { ALTO, esquina, TROZO, type Mundo } from '../motor/mundo';
import { mallarForma, MEDIOS } from './formas';

const ESQUINAS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
/** Bytes por vértice, con x y z contados desde la esquina del trozo: x y z cara | oclusión bloque cielo bordes. Bordes: 1 u-, 2 u+, 4 v-, 8 v+, donde el bloque termina al aire. */
export const BYTES = 8;

/** Convierte un trozo del mundo en caras visibles. Cada cara son 4 vértices. */
export function mallar(m: Mundo, k: number): Uint8Array<ArrayBuffer> {
  const [x0, z0] = esquina(k), out: number[] = [];
  const lleno = (p: number[]) => (m.cubo(p[0]!, p[1]!, p[2]!) ? 1 : 0);
  const abierto = (p: number[]) => {
    const [x, y, z] = p as [number, number, number];
    if (!m.dentro(x, 0, z)) return 1;
    const t = m.techo[m.columna(x, z)]!;
    // Al hueco de una escalera o de un techo también le llega el cielo.
    return y > t || (y === t && m.forma(x, y, z)) ? 1 : 0;
  };
  const c = [0, 0, 0], p = [0, 0, 0], t = [0, 0, 0], ao = [0, 0, 0, 0], cielo = [0, 0, 0, 0];
  for (let y = 0; y < ALTO; y++) for (let z = z0; z < z0 + TROZO; z++) for (let x = x0; x < x0 + TROZO; x++) {
    const num = m.celdas[m.indice(x, y, z)]!;
    if (!num) continue;
    if (!m.cubo(x, y, z)) { if (m.forma(x, y, z)) mallarForma(m, x, y, z, num, [x - x0, y, z - z0], out, (...q) => abierto(q)); continue; }
    c[0] = x; c[1] = y; c[2] = z;
    for (let cara = 0; cara < 6; cara++) {
      const d = cara >> 1, s = cara & 1 ? -1 : 1, u = (d + 1) % 3, v = (d + 2) % 3;
      p[0] = x; p[1] = y; p[2] = z; p[d]! += s;
      if (lleno(p)) continue;
      const base = abierto(p);
      let bordes = 0;
      [u, v].forEach((e, i) => [-1, 1].forEach((paso, n) => {
        t[0] = x; t[1] = y; t[2] = z; t[e]! += paso;
        if (!lleno(t)) bordes |= 1 << (i * 2 + n);
      }));
      ESQUINAS.forEach(([eu, ev], i) => {
        const du = eu * 2 - 1, dv = ev * 2 - 1;
        t[d] = p[d]!; t[u] = p[u]! + du; t[v] = p[v]!;
        const a = lleno(t), ca = abierto(t);
        t[u] = p[u]!; t[v] = p[v]! + dv;
        const b = lleno(t), cb = abierto(t);
        t[u] = p[u]! + du;
        ao[i] = a && b ? 0 : 3 - a - b - lleno(t);
        cielo[i] = base + ca + cb + abierto(t);
      });
      // Parte el cuadrado por la diagonal más clara para que la sombra no se deforme.
      const giro = ao[0]! + ao[2]! < ao[1]! + ao[3]! ? 1 : 0;
      for (let j = 0; j < 4; j++) {
        const i = ((s > 0 ? j : 3 - j) + giro) & 3, [eu, ev] = ESQUINAS[i]!;
        t[d] = c[d]! + (s > 0 ? 1 : 0); t[u] = c[u]! + eu; t[v] = c[v]! + ev;
        out.push(t[0]! - x0, t[1]!, t[2]! - z0, cara, ao[i]!, num, cielo[i]!, bordes);
      }
    }
  }
  return new Uint8Array(out);
}

/** `x0` y `z0`: la esquina del trozo. Las posiciones no entran en un byte, así que van aparte. */
export function geometriaDe(datos: Uint8Array<ArrayBuffer>, [x0, z0]: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  const caras = datos.length / BYTES / 4, indices = new Uint32Array(caras * 6), b = new THREE.InterleavedBuffer(datos, BYTES);
  for (let i = 0; i < caras; i++) indices.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  const lugar = new Float32Array(caras * 12);
  for (let v = 0; v < caras * 4; v++) for (let e = 0; e < 3; e++)
    lugar[v * 3 + e] = datos[v * BYTES + e]! + (datos[v * BYTES + 3]! & MEDIOS[e]! ? 0.5 : 0) + (e === 0 ? x0 : e === 2 ? z0 : 0);
  return new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(indices, 1))
    .setAttribute('position', new THREE.BufferAttribute(lugar, 3))
    .setAttribute('aCara', new THREE.InterleavedBufferAttribute(b, 1, 3))
    .setAttribute('aDat', new THREE.InterleavedBufferAttribute(b, 4, 4));
}
