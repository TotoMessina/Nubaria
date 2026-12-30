import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { esquina, medir, trozoEn, TROZOS } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { BYTES, esferaDe, mallar } from '../src/render/mallador';
import { Cola } from '../src/render/cola';
import { compactar, enterrado, Regiones, unir } from '../src/render/regiones';

/** Una cara a esa altura, que mira para ese lado, con o sin cielo. */
const cara = (x: number, y: number, z: number, lado: number, cielo: number): number[] => [[0, 0], [1, 0], [1, 1], [0, 1]].flatMap(([a, b]) => [x + a!, y, z + b!, lado, 3, 7, cielo, 0]);
const caras = (g: THREE.BufferGeometry | null) => (g ? g.index!.count / 6 : 0);
const trozo = (r: Regiones, k: number, ...l: number[][]) => { const d = new Uint8Array(l.flat()); r.poner(k, d, esferaDe(d, esquina(k)), new Int8Array(256).fill(-1)); };
const visibles = (r: Regiones) => r.objeto.children.filter((o) => o.visible) as THREE.Mesh[];

describe('regiones', () => {
  it('unir deja cada cara en su lugar y saca sólo lo enterrado', () => {
    const nada = new Int8Array(256).fill(-1), tierra = new Int8Array(256).fill(20);
    const a = new Uint8Array([...cara(3, 30, 4, 2, 4), ...cara(3, 10, 4, 3, 0), ...cara(5, 12, 4, 2, 0), ...cara(5, 40, 4, 3, 0)]), b = new Uint8Array(cara(1, 10, 2, 2, 2));
    const g = unir([{ datos: a, fondo: tierra, esquina: [-32, 16] }, { datos: b, fondo: nada, esquina: [-16, 32] }])!, p = g.getAttribute('position');
    expect(caras(g)).toBe(3);
    expect([p.getX(0), p.getY(0), p.getZ(0)]).toEqual([-29, 30, 20]);
    expect([p.getX(8), p.getY(8), p.getZ(8)]).toEqual([-15, 10, 34]);
    expect((g.getAttribute('aDat') as THREE.InterleavedBufferAttribute).data.array.length).toBe(3 * 4 * BYTES);
    // Sin tierra alrededor, el piso sin cielo queda: se lo puede ver bajo el saliente. Lo que mira para abajo desde tan hondo, no.
    expect(caras(unir([{ datos: a, fondo: nada, esquina: [0, 0] }]))).toBe(3);
    expect(unir([{ datos: new Uint8Array(cara(0, 5, 0, 3, 0)), fondo: nada, esquina: [0, 0] }])).toBeNull();
  });

  it('lo lejano va en una pieza, lo cercano por trozos, y al cambiar un trozo se vuelve a unir', () => {
    medir('tapiz');
    const r = new Regiones(new THREE.MeshBasicMaterial()), k = trozoEn(152, 200), otro = k + 1, ojo = new THREE.Vector3(152, 30, 200), lejos = new THREE.Vector3(0, 30, 200), nada = new Set<number>();
    trozo(r, k, cara(1, 30, 1, 2, 4)); trozo(r, otro, cara(1, 30, 1, 2, 4));
    // Todavía falta calcular uno de la misma región: de lejos no se muestra incompleta.
    r.actualizar(lejos, 500, true, new Set([k + 2]), true);
    expect(visibles(r)).toHaveLength(0);
    r.actualizar(ojo, 500, true, nada, true);
    expect(visibles(r)).toHaveLength(2);
    expect(visibles(r)[0]!.geometry.getAttribute('position').getX(0)).toBe(esquina(k)[0] + 1);
    r.actualizar(lejos, 500, true, nada, true);
    expect(visibles(r)).toHaveLength(1);
    expect(caras(visibles(r)[0]!.geometry)).toBe(2);
    // Si cambia de lejos, se ve la de antes hasta que esté la nueva.
    trozo(r, k, cara(1, 30, 1, 2, 4), cara(4, 30, 1, 2, 4));
    r.actualizar(lejos, 500, true, nada, false);
    expect(caras(visibles(r)[0]!.geometry)).toBe(2);
    r.actualizar(lejos, 500, true, nada, true);
    expect(caras(visibles(r)[0]!.geometry)).toBe(3);
    // Desde muy abajo se dibuja completo, y más allá de la niebla no se dibuja.
    r.actualizar(lejos, 500, false, nada, true);
    expect(visibles(r)).toHaveLength(2);
    r.actualizar(lejos, 100, true, nada, true);
    expect(visibles(r)).toHaveLength(0);
    r.vaciar();
    expect(r.objeto.children).toHaveLength(0);
  });
});

describe('ir lejos y volver', () => {
  it('caminando, todo lo que se llega a ver está armado y dibujado, también al volver', () => {
    medir('tapiz');
    const r = new Regiones(new THREE.MeshBasicMaterial()), cola = new Cola(), sucios = new Set(Array.from({ length: TROZOS * TROZOS }, (_, k) => k)), VE = 172;
    // Un paso por cuadro, un trozo por cuadro, como en una máquina lenta.
    const andar = (z: number, cuadros = 1) => { for (let i = 0; i < cuadros; i++) { cola.avanzar(sucios, 80, z, VE, () => false, (k) => trozo(r, k, cara(1, 30, 1, 2, 4))); r.actualizar(new THREE.Vector3(80, 30, z), VE, true, sucios, true); } };
    const huecos = (z: number, hasta: number): number[] => {
      const l: number[] = [];
      // Una cara por trozo: las que se dibujan, contra las que tendría que haber cerca.
      const hay = new Set(visibles(r).flatMap((m) => { const p = m.geometry.getAttribute('position'); return Array.from({ length: p.count / 4 }, (_, i) => trozoEn(p.getX(i * 4), p.getZ(i * 4))); }));
      for (let k = 0; k < TROZOS * TROZOS; k++) if (Regiones.lejos(k, 80, z) < hasta && !hay.has(k)) l.push(k);
      return l;
    };
    andar(80, 900);
    expect(huecos(80, VE)).toEqual([]);
    for (let z = 80; z > -270; z -= 0.12) andar(z);
    andar(-270, 200);
    expect(huecos(-270, VE - 8)).toEqual([]);
    for (let z = -270; z < 80; z += 0.12) { andar(z); if (Math.abs(z % 40) < 0.12) expect(huecos(z, 120)).toEqual([]); }
    andar(80, 200);
    expect(huecos(80, VE - 8)).toEqual([]);
  }, 120_000);
});

describe('compactar', () => {
  /** Las celdas que tapa cada cara, con lo que lleva. */
  const celdas = (d: Uint8Array): string[] => {
    const l: string[] = [];
    for (let i = 0; i < d.length; i += BYTES * 4) {
      const c = d[i + 3]!, u = ((c >> 1) + 1) % 3, v = ((c >> 1) + 2) % 3, e = (k: number, a: number) => d[i + k * BYTES + a]!, en = (a: number) => [0, 1, 2, 3].map((k) => e(k, a));
      const [u0, u1, v0, v1] = [Math.min(...en(u)), Math.max(...en(u)), Math.min(...en(v)), Math.max(...en(v))];
      if (new Set([0, 1, 2, 3].map((k) => d.slice(i + k * BYTES + 3, i + k * BYTES + BYTES).join())).size > 1 || c > 5) { l.push(d.slice(i, i + BYTES * 4).join()); continue; }
      for (let a = u0; a < u1; a++) for (let b = v0; b < v1; b++) { const p = [e(0, 0), e(0, 1), e(0, 2)]; p[u] = a; p[v] = b; l.push([...p, ...d.slice(i + 3, i + BYTES)].join()); }
    }
    return l.sort();
  };

  it('un piso liso queda en cuatro caras, y uno con un bloque distinto lo respeta', () => {
    const piso = new Uint8Array(Array.from({ length: 256 }, (_, i) => cara(i % 16, 30, i >> 4, 2, 4)).flat());
    expect(compactar(piso.slice())).toBe(4 * 4 * BYTES);
    const otro = piso.slice();
    for (let v = 0; v < 4; v++) otro[37 * 4 * BYTES + v * BYTES + 5] = 9;
    const d = otro.slice(), n = compactar(d);
    expect(n).toBeLessThan(10 * 4 * BYTES);
    expect(celdas(d.slice(0, n))).toEqual(celdas(otro));
  });

  it('en un mundo de verdad tapa exactamente lo mismo', { timeout: 420000 }, () => {
    const registro = crearRegistro(paquetes), m = generar(registro, 7).mundo;
    let antes = 0, ahora = 0;
    for (let k = 0; k < TROZOS * TROZOS; k += 7) {
      const de = mallar(m, k), d = de.slice(), n = compactar(d);
      expect(celdas(d.slice(0, n))).toEqual(celdas(de));
      antes += de.length; ahora += n;
    }
    expect(ahora).toBeLessThan(antes);
    // Nada está enterrado si a la vuelta hay una columna que recibe el cielo desde más abajo.
    for (let k = 3; k < TROZOS * TROZOS; k += 97) {
      const f = enterrado(m, k), [x, z] = esquina(k);
      let n = 127;
      for (let a = x + 5 - 16; a <= x + 5 + 16; a++) for (let b = z + 9 - 16; b <= z + 9 + 16; b++) n = Math.min(n, m.dentro(a, 0, b) ? m.cielo[m.columna(a, b)]! : -1);
      expect(f[5 + 16 * 9]).toBe(n);
    }
  });
});
