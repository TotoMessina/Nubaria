import * as THREE from 'three';
import { ALTO, ANCHO, DESDE, esquina, HASTA, TROZO, type Mundo } from '../motor/mundo';
import { mallarForma, MEDIOS } from './formas';

/** Bytes por vértice, con x y z contados desde la esquina del trozo: x y z cara | oclusión bloque cielo bordes. El bloque no entra en un byte: sus dos bits altos van con la oclusión (ver `alto`). Bordes: 1 u-, 2 u+, 4 v-, 8 v+, donde el bloque termina al aire. */
export const BYTES = 8;

export const alto = (num: number): number => (num >> 8) << 2;

/** Las cuatro esquinas de una cara, en sus dos ejes. */
const EU = [0, 1, 1, 0], EV = [0, 0, 1, 1];
const ao = [0, 0, 0, 0], cielo = [0, 0, 0, 0];
/** Se llena y se copia al final: así no se pide memoria por cada cara. Crece si un trozo no entra. */
let salida = new Uint8Array(1 << 18);

/** Convierte un trozo del mundo en caras visibles. Cada cara son 4 vértices. Corre cada vez que se rompe o se pone un bloque. */
export function mallar(m: Mundo, k: number): Uint8Array<ArrayBuffer> {
  const [x0, z0] = esquina(k), { celdas } = m;
  const lleno = (x: number, y: number, z: number) => (m.cubo(x, y, z) ? 1 : 0);
  const abierto = (x: number, y: number, z: number) => {
    if (!m.dentro(x, 0, z)) return 1;
    const t = m.cielo[m.columna(x, z)]!;
    // Al hueco de una escalera o de un techo también le llega el cielo.
    return y > t || (y === t && m.forma(x, y, z)) ? 1 : 0;
  };
  // Un bloque tapado por los seis lados no tiene nada para mostrar, y son casi todos. En el borde del mundo se mira con cuidado.
  const { cubos } = m.registro, fila = ALTO * ANCHO, adentro = x0 > DESDE && z0 > DESDE && x0 + TROZO < HASTA && z0 + TROZO < HASTA;
  const formas: number[] = [];
  let n = 0;
  for (let y = 0; y < ALTO; y++) for (let z = z0; z < z0 + TROZO; z++) {
    let i = m.indice(x0, y, z);
    for (let x = x0; x < x0 + TROZO; x++, i += ALTO) {
      const num = celdas[i]!;
      if (!num) continue;
      if (adentro && y > 0 && y < ALTO - 1 && cubos[num] && cubos[celdas[i + 1]!] && cubos[celdas[i - 1]!] && cubos[celdas[i + ALTO]!] && cubos[celdas[i - ALTO]!] && cubos[celdas[i + fila]!] && cubos[celdas[i - fila]!]) continue;
      if (!m.cubo(x, y, z)) { if (m.forma(x, y, z)) mallarForma(m, x, y, z, num, [x - x0, y, z - z0], formas, abierto); continue; }
      for (let cara = 0; cara < 6; cara++) {
        // Los ejes de la cara: d es para donde mira; u y v, los otros dos.
        const d = cara >> 1, s = cara & 1 ? -1 : 1, u = (d + 1) % 3, v = (d + 2) % 3;
        const px = x + (d === 0 ? s : 0), py = y + (d === 1 ? s : 0), pz = z + (d === 2 ? s : 0);
        if (lleno(px, py, pz)) continue;
        const ux = u === 0 ? 1 : 0, uy = u === 1 ? 1 : 0, uz = u === 2 ? 1 : 0, vx = v === 0 ? 1 : 0, vy = v === 1 ? 1 : 0, vz = v === 2 ? 1 : 0;
        const base = abierto(px, py, pz);
        const bordes = (lleno(x - ux, y - uy, z - uz) ? 0 : 1) | (lleno(x + ux, y + uy, z + uz) ? 0 : 2) | (lleno(x - vx, y - vy, z - vz) ? 0 : 4) | (lleno(x + vx, y + vy, z + vz) ? 0 : 8);
        for (let e = 0; e < 4; e++) {
          const du = EU[e]! * 2 - 1, dv = EV[e]! * 2 - 1, ax = px + ux * du, ay = py + uy * du, az = pz + uz * du, bx = px + vx * dv, by = py + vy * dv, bz = pz + vz * dv;
          const cx = ax + vx * dv, cy = ay + vy * dv, cz = az + vz * dv, a = lleno(ax, ay, az), b = lleno(bx, by, bz);
          ao[e] = a && b ? 0 : 3 - a - b - lleno(cx, cy, cz);
          cielo[e] = base + abierto(ax, ay, az) + abierto(bx, by, bz) + abierto(cx, cy, cz);
        }
        if (n + 4 * BYTES > salida.length) { const mas = new Uint8Array(salida.length * 2); mas.set(salida); salida = mas; }
        // Parte el cuadrado por la diagonal más clara para que la sombra no se deforme.
        const giro = ao[0]! + ao[2]! < ao[1]! + ao[3]! ? 1 : 0, frente = s > 0 ? 1 : 0;
        for (let j = 0; j < 4; j++) {
          const e = ((s > 0 ? j : 3 - j) + giro) & 3, eu = EU[e]!, ev = EV[e]!;
          salida[n++] = x - x0 + (d === 0 ? frente : 0) + ux * eu + vx * ev;
          salida[n++] = y + (d === 1 ? frente : 0) + uy * eu + vy * ev;
          salida[n++] = z - z0 + (d === 2 ? frente : 0) + uz * eu + vz * ev;
          salida[n++] = cara;
          salida[n++] = ao[e]! | alto(num);
          salida[n++] = num;
          salida[n++] = cielo[e]!;
          salida[n++] = bordes;
        }
      }
    }
  }
  if (!formas.length) return salida.slice(0, n);
  const todo = new Uint8Array(n + formas.length);
  todo.set(salida.subarray(0, n));
  todo.set(formas, n);
  return todo;
}

/** Lo que ocupa de verdad un trozo, con un margen para el pasto y las ramas. Cuanto más justo, menos se dibuja de más. */
export function esferaDe(datos: Uint8Array, [x0, z0]: readonly [number, number]): THREE.Sphere {
  let abajo = ALTO, arriba = 0;
  for (let i = 1; i < datos.length; i += BYTES) { const y = datos[i]!; if (y < abajo) abajo = y; if (y > arriba) arriba = y; }
  if (abajo > arriba) abajo = arriba;
  const medio = TROZO / 2;
  return new THREE.Sphere(new THREE.Vector3(x0 + medio, (abajo + arriba) / 2, z0 + medio), Math.hypot(medio, medio, (arriba - abajo) / 2) + 2);
}

/** `x0` y `z0`: la esquina del trozo. Las posiciones no entran en un byte, así que van aparte. */
export function geometriaDe(datos: Uint8Array<ArrayBuffer>, [x0, z0]: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  const caras = datos.length / BYTES / 4, indices = new Uint32Array(caras * 6), b = new THREE.InterleavedBuffer(datos, BYTES);
  for (let i = 0, n = 0; i < caras * 4; i += 4) {
    indices[n++] = i; indices[n++] = i + 1; indices[n++] = i + 2;
    indices[n++] = i; indices[n++] = i + 2; indices[n++] = i + 3;
  }
  const lugar = new Float32Array(caras * 12);
  for (let v = 0; v < caras * 4; v++) for (let e = 0; e < 3; e++)
    lugar[v * 3 + e] = datos[v * BYTES + e]! + (datos[v * BYTES + 3]! & MEDIOS[e]! ? 0.5 : 0) + (e === 0 ? x0 : e === 2 ? z0 : 0);
  return new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(indices, 1))
    .setAttribute('position', new THREE.BufferAttribute(lugar, 3))
    .setAttribute('aCara', new THREE.InterleavedBufferAttribute(b, 1, 3))
    .setAttribute('aDat', new THREE.InterleavedBufferAttribute(b, 4, 4));
}
