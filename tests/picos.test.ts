import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { MINIMO_PICADO, ritmo } from '../src/motor/picado';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

const r = crearRegistro(paquetes), def = (id: string) => r.def(r.num(id)), PICOS = ['herramientas:pico-madera', 'herramientas:cincel', 'maquinas:pico', 'supervivencia:pico-diamante'];
/** Segundos para sacar un bloque con un pico, sin mejoras. */
const tarda = (bloque: string, pico: string | null, mejora = 1) => 1 / ritmo(def(bloque), pico ? def(pico).herramienta!.pica?.[def(bloque).pisada] ?? 1 : 1, mejora);

describe('la escalera de los picos', () => {
  it('cada uno abre el material del que sigue', () => {
    expect(PICOS.map((p) => def(p).herramienta!.nivel)).toEqual([1, 2, 3, 4]);
    const pide = (id: string) => def(id).pide ?? 0;
    expect([pide('base:tronco'), pide('base:pizarra'), pide('supervivencia:mineral-hierro'), pide('supervivencia:mineral-diamante'), pide('base:esquirla')]).toEqual([0, 1, 2, 3, 3]);
  });
  it('ninguno se hace con algo que él mismo tenga que sacar', () => {
    for (const [i, p] of PICOS.entries()) for (const id of Object.keys(r.recetas.find((x) => x.da === p)!.pide)) expect(def(id).pide ?? 0, `${p} con ${id}`).toBeLessThanOrEqual(i);
  });
  it('en la isla de inicio y sus vecinas hay carbón y hierro de sobra', () => {
    for (const s of [1, 2, 3, 7, 99, 12345]) {
      const { mundo: m, islas } = generar(r, s), n = ['supervivencia:mineral-hierro', 'supervivencia:mineral-carbon'].map((id) => { const k = r.num(id); let c = 0; m.celdas.forEach((b, i) => { if (b === k) { const [x, , z] = m.posicion(i); if (Math.hypot(x - islas[0]!.x, z - islas[0]!.z) < 50) c++; } }); return c; });
      expect(Math.min(...n), `semilla ${s}: ${n}`).toBeGreaterThan(12);
    }
  });
});
describe('los tiempos', () => {
  it('con cada pico se tarda menos, pero nunca un instante', () => {
    for (const b of ['base:pizarra', 'supervivencia:mineral-hierro']) { const t = PICOS.map((p) => tarda(b, p)); for (let i = 1; i < t.length; i++) expect(t[i]!).toBeLessThan(t[i - 1]! * 0.9); }
    expect(tarda('base:pizarra', PICOS[3]!)).toBeGreaterThan(0.25);
    expect(tarda('supervivencia:mineral-diamante', 'maquinas:pico')).toBeGreaterThan(1.5);
  });
  it('las mejoras juntas no pasan del mínimo, y lo frágil no se hace más lento por eso', () => {
    expect(tarda('base:pizarra', PICOS[3]!, 20)).toBeCloseTo(MINIMO_PICADO);
    expect(1 / ritmo({ dureza: 0.05 }, 1, 1)).toBeLessThan(MINIMO_PICADO);
  });
});
