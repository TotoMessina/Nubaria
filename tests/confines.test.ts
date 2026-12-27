import { describe, expect, it } from 'vitest';
import { generar, generarLejos } from '../src/motor/generador';
import { ALTO, DESDE, enConfin, HASTA, type Mundo, ZONA_INTERIOR } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Isla, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { seSale } from '../src/paquetes/cofres/ruinas';
import { TIERRAS } from '../src/paquetes/confines/islas';
import { MARAVILLAS, type Maravilla } from '../src/paquetes/confines/maravillas';

const registro = crearRegistro(paquetes), { desde: A, hasta: B } = ZONA_INTERIOR;
const hechos = [{ s: 1, l: 0, ...generar(registro, 1) }, { s: 7, l: 0, ...generar(registro, 7) }, { s: 3, l: 2, ...generarLejos(registro, 3, 2) }];
const maravillas = (d: Record<string, unknown>) => d.maravillas as Maravilla[];

/** Hasta dónde se llega caminando y saltando de a un bloque, sin romper ni poner nada. */
function alcanza(m: Mundo, desde: Vec3, R: number): Set<number> {
  const libre = (x: number, y: number, z: number) => !m.solido(x, y, z), pie = (x: number, y: number, z: number) => m.solido(x, y - 1, z) && libre(x, y, z) && libre(x, y + 1, z);
  const cola: Vec3[] = [desde], vistos = new Set([m.indice(...desde)]);
  for (let i = 0; i < cola.length; i++) {
    const [x, y, z] = cola[i]!;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const h of [1, 0, -1, -2, -3]) {
      const n: Vec3 = [x + a, y + h, z + c];
      if (Math.hypot(n[0] - desde[0], n[2] - desde[2]) > R || !pie(...n) || (h > 0 && !libre(x, y + 2, z)) || (h < 0 && !Array.from({ length: 1 - h }, (_, q) => libre(n[0], y + 1 - q, n[2])).every(Boolean))) continue;
      const k = m.indice(...n);
      if (!vistos.has(k)) { vistos.add(k); cola.push(n); }
    }
  }
  return vistos;
}

describe('los confines', () => {
  it('no mueven nada de lo que ya estaba: las partidas empezadas encajan', () => {
    const solo = crearRegistro(paquetes);
    solo.confines.splice(0);
    for (const { s, l, mundo, islas, datos } of [hechos[0]!, hechos[2]!]) {
      const antes = l ? generarLejos(solo, s, l) : generar(solo, s);
      let distintas = 0;
      for (let y = 0; y < ALTO; y++) for (let z = A; z < B; z++) for (let x = A; x < B; x++) if (antes.mundo.get(x, y, z) !== mundo.get(x, y, z)) distintas++;
      expect(distintas, `semilla ${s}`).toBe(0);
      expect(islas.slice(0, antes.islas.length)).toEqual(antes.islas);
      // Los tableros, los mercados y las fiestas se ubican con esto.
      expect(datos.ciudades, `ciudades, semilla ${s}`).toEqual(antes.datos.ciudades);
    }
  }, 120_000);

  it('tienen ocho tierras enormes, dos de cada bioma, y muchas islas, enteras y separadas de lo de adentro', () => {
    expect(registro.confines).toHaveLength(4);
    for (const { s, islas, mundo } of hechos) {
      const suyas = islas.filter((I) => enConfin(I.x, I.z)), vastas = suyas.filter((I) => I.tipo === 'vasta');
      expect(vastas, `semilla ${s}`).toHaveLength(TIERRAS);
      for (const b of registro.confines) expect(vastas.filter((I) => I.bioma!.id === b.id), `${b.id}, semilla ${s}`).toHaveLength(2);
      expect(suyas.filter((I) => I.tipo !== 'vasta' && I.tipo !== 'comarca').length, `semilla ${s}`).toBeGreaterThan(35);
      for (const I of suyas) {
        const R = I.r * 1.2, donde = `${I.tipo} ${I.x},${I.z}, semilla ${s}`;
        expect(I.bioma!.confin, donde).toBe(true);
        expect(I.x - R > DESDE && I.x + R < HASTA && I.z - R > DESDE && I.z + R < HASTA, donde).toBe(true);
        expect(I.x + R < A || I.x - R > B || I.z + R < A || I.z - R > B, donde).toBe(true);
        if (I.tipo !== 'comarca') expect(mundo.cima(I.x, I.z), donde).toBeGreaterThan(5);
      }
      expect(islas.filter((I: Isla) => !enConfin(I.x, I.z)).every((I) => !I.bioma!.confin)).toBe(true);
    }
  });

  it('guardan las ocho maravillas, y se sale de todos sus cofres', () => {
    for (const { s, mundo, datos } of hechos) {
      expect(maravillas(datos).map((m) => m.id).sort(), `semilla ${s}`).toEqual(MARAVILLAS.map((d) => d.id).sort());
      const cofres = (datos.ruinas as { cofre: Vec3 }[]).filter((r) => enConfin(r.cofre[0], r.cofre[2]));
      expect(cofres.length).toBeGreaterThan(8);
      for (const { cofre } of cofres) {
        expect(mundo.get(...cofre), `semilla ${s}, ${cofre}`).toBe(registro.num('cofres:cofre'));
        const cual = maravillas(datos).find((m) => Math.hypot(m.centro[0] - cofre[0], m.centro[2] - cofre[2]) < m.radio)?.id ?? 'ruina';
        expect.soft(seSale(mundo, [...cofre]), `${cual}, semilla ${s}, ${cofre}`).toBe(true);
      }
    }
  });

  it('al baobab y a la pirámide se sube caminando desde afuera', () => {
    for (const { s, mundo, datos } of hechos) for (const [id, sube] of [['baobab', 20], ['piramide', 11]] as const) {
      const { centro: [x, y, z], radio } = maravillas(datos).find((m) => m.id === id)!;
      let mas = -99;
      // Desde los cuatro lados: alcanza con que uno sirva.
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const px = x + a * (radio + 1), pz = z + c * (radio + 1);
        let py = y + 6;
        while (py > 1 && !mundo.solido(px, py - 1, pz)) py--;
        for (const k of alcanza(mundo, [px, py, pz], radio * 2 + 4)) { const p = mundo.posicion(k); if (Math.hypot(p[0] - x, p[2] - z) < radio - 1) mas = Math.max(mas, p[1] - y); }
      }
      expect.soft(mas, `${id}, semilla ${s}`).toBeGreaterThanOrEqual(sube);
    }
  });
});
