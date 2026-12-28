import { beforeAll, describe, expect, it } from 'vitest';
import { despejado, dondeNacer } from '../src/motor/arranque';
import { generar, hacer } from '../src/motor/generador';
import { celda, codigo } from '../src/motor/guardado';
import { ALTO, ANCHO, CENTRO, COSIDO, DESDE, HASTA, medir, type Mundo, ZONA_COSIDA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Isla, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { dominiosDe } from '../src/paquetes/cosido/dominios';
import { type Cosido, HILO } from '../src/paquetes/cosido/tejido';
import { LLANO, Tela } from '../src/paquetes/cosido/tela';

const registro = crearRegistro(paquetes), DOMINIOS = dominiosDe('cosido');
let mundo: Mundo, islas: Isla[], datos: Record<string, unknown>, a: Set<number>, nacer: Vec3;

/** Todo lo que se alcanza caminando: se sube de a un bloque y se baja de a tres. El agua se cruza nadando. */
function aPie(m: Mundo, [x, y, z]: Vec3): Set<number> {
  const moja = (i: number) => registro.niveles[m.celdas[i]!], aire = (X: number, Y: number, Z: number) => !m.solido(X, Y, Z), firme = (X: number, Y: number, Z: number) => m.solido(X, Y - 1, Z) || !!moja(m.indice(X, Y - 1, Z)) || !!moja(m.indice(X, Y, Z));
  const inicio = m.indice(Math.floor(x), Math.floor(y), Math.floor(z)), visto = new Set([inicio]), cola = [inicio];
  for (let k = 0; k < cola.length; k++) {
    const [cx, cy, cz] = m.posicion(cola[k]!);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let dy = 1; dy >= -3; dy--) {
      const X = cx + dx, Y = cy + dy, Z = cz + dz;
      if (Y < 1 || Y > ALTO - 3 || !m.dentro(X, Y, Z) || !aire(X, Y, Z) || !aire(X, Y + 1, Z)) { if (dy < 1) break; continue; }
      if (dy === 1 && !aire(cx, cy + 2, cz)) continue;
      if (!firme(X, Y, Z)) continue;
      const i = m.indice(X, Y, Z);
      if (!visto.has(i)) { visto.add(i); cola.push(i); }
      break;
    }
  }
  return visto;
}
const llega = ([x, y, z]: Readonly<Vec3>, r = 6): boolean => {
  for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (mundo.dentro(x + dx, y + dy, z + dz) && a.has(mundo.indice(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz))) return true;
  return false;
};

beforeAll(() => {
  ({ mundo, islas, datos } = generar(registro, 2024, 'cosido'));
  nacer = dondeNacer(mundo, registro);
  a = aPie(mundo, nacer);
}, 270_000);

describe('la tela', () => {
  it('cada dominio tiene su lugar, y su medio le pertenece', () => {
    for (const s of [1, 77, 2024]) { const t = new Tela(s, 'cosido'); for (const d of DOMINIOS) if (d.id !== 'costura') { const p = t.en(...t.medio(d)); expect(p.dominio.id).toBe(d.id); expect(p.borde).toBeGreaterThan(60); } }
    expect(new Set(DOMINIOS.map((d) => d.antes!.join())).size).toBe(9);
  });
  it('los biomas que nombra existen', () => { for (const d of DOMINIOS) for (const b of [d.bioma, ...d.otros]) expect(registro.tierras.some((t) => t.id === b), b).toBe(true); });
});

describe('el Mundo Cosido', () => {
  it('mide 1024 y no se sale del borde', () => {
    expect([ANCHO, DESDE, HASTA]).toEqual([COSIDO, ZONA_COSIDA.desde, ZONA_COSIDA.hasta]);
    expect(mundo.celdas.length).toBe(COSIDO * COSIDO * ALTO);
    for (let k = DESDE; k < HASTA; k++) for (const [x, z] of [[k, DESDE], [k, HASTA - 1], [DESDE, k], [HASTA - 1, k]] as const) expect(mundo.techo[mundo.columna(x, z)]! < 0 || mundo.cima(x, z) < 0).toBe(true);
  });
  it('se empieza en el medio, en un lugar despejado', () => {
    expect(despejado(mundo, registro, Math.floor(nacer[0]), Math.floor(nacer[2]))).toBe(true);
    expect(Math.hypot(nacer[0] - CENTRO, nacer[2] - CENTRO)).toBeLessThan(10);
  });
  it('desde la casa se llega caminando a los nueve dominios, los faros, los pueblos y los personajes', () => {
    const { tela } = datos.cosido as Cosido, por = new Map<string, number>();
    for (const i of a) { const [x, , z] = mundo.posicion(i), p = tela.en(x, z); if (p.borde > 0) por.set(p.dominio.id, (por.get(p.dominio.id) ?? 0) + 1); }
    for (const d of DOMINIOS) expect(por.get(d.id) ?? 0, d.nombre).toBeGreaterThan(30_000);
    const faros = datos.faros as Vec3[], gente = datos.habitantes as Record<string, Vec3>;
    expect(faros).toHaveLength(5);
    for (const f of faros) expect(llega(f), `faro ${f}`).toBe(true);
    expect(Object.keys(gente).sort()).toEqual(['lirio', 'ormo', 'pipa', 'tila']);
    for (const [id, p] of Object.entries(gente)) expect(llega(p, 2), id).toBe(true);
    const pueblos = datos.vecindad as { nombre: string; centro: Vec3 }[];
    expect(pueblos.length).toBeGreaterThanOrEqual(4);
    for (const p of pueblos) expect(llega(p.centro, 8), p.nombre).toBe(true);
  });
  it('los faros están en el suelo, no arriba de un árbol', () => { for (const [x, y, z] of datos.faros as Vec3[]) { expect(y).toBe(LLANO + 2); expect(mundo.solido(x + 4, LLANO, z)).toBe(true); } });
  it('los faros quedan en cinco dominios distintos', () => {
    const { tela } = datos.cosido as Cosido;
    expect(new Set((datos.faros as Vec3[]).map(([x, , z]) => tela.en(x, z).dominio.id))).toEqual(new Set(DOMINIOS.filter((d) => d.faro).map((d) => d.id)));
  });
  it('las costuras están cosidas, y hay cuevas en las comarcas', () => {
    expect((datos.puntadas as unknown[]).length).toBeGreaterThan(50);
    expect(mundo.celdas.includes(registro.num(HILO))).toBe(true);
    expect((datos.cuevas as unknown[]).length).toBeGreaterThan(60);
    expect(islas.filter((i) => i.tipo === 'comarca').length).toBeGreaterThan(150);
  });
  it('cada celda cambiada se guarda con un código propio, hasta en las puntas', () => {
    const vistos = new Set<number>(), puntas = [DESDE, DESDE + 1, -1, 0, 159, 160, HASTA - 1];
    for (const x of puntas) for (const z of puntas) for (const y of [0, 1, ALTO - 1]) { const i = mundo.indice(x, y, z), c = codigo(mundo, i); vistos.add(c); expect(celda(mundo, c)).toBe(i); }
    expect(vistos.size).toBe(puntas.length ** 2 * 3);
    expect([...vistos].every((c) => Number.isSafeInteger(c) && c >= 0)).toBe(true);
  });
});

it('un mundo de islas hecho después de uno cosido vuelve a su medida', () => {
  medir('cosido');
  hacer(registro, 1).next();
  expect([ANCHO, DESDE, HASTA]).toEqual([800, -320, 480]);
});

it('un mundo de nueve dominios sale igual que cuando se empezó: lo guardado son sólo las diferencias', () => {
  const { tela } = datos.cosido as Cosido, texto = JSON.stringify([tela.rasgones, islas.map((I) => [I.x, I.y, I.z, I.r, I.tipo, I.bioma?.id]), datos.faros, datos.puntadas]);
  let h = 7; for (let i = 0; i < texto.length; i++) h = (Math.imul(h, 31) + texto.charCodeAt(i)) | 0;
  expect([texto.length, h]).toEqual([9951, 2097970341]);
});
