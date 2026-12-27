import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { sinTronco } from '../src/paquetes/hojarasca/copa';
import { crecer } from '../src/paquetes/hojarasca/arbol';

const r = crearRegistro(paquetes), n = (id: string) => r.num(id);
const esHoja = (x: number) => r.bloques[x]?.follaje === 'hojas', esTronco = (x: number) => r.bloques[x]?.texturas[1] === 'corteza';
const arbol = (m: Mundo, x: number, z: number) => {
  for (let y = 10; y < 15; y++) m.poner(x, y, z, n('base:tronco'));
  for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (Math.hypot(a, c) <= 3.3) m.poner(x + a, 15, z + c, n('base:fronda'));
};
const talar = (m: Mundo, x: number, z: number, desde = 10) => { for (let y = desde; y < 15; y++) m.poner(x, y, z, 0); return sinTronco(m, [x, 14, z] as Vec3, esHoja, esTronco); };

it('un árbol en pie, o con un pedazo de tronco arriba, conserva todas sus hojas', () => {
  const m = new Mundo(r);
  arbol(m, 50, 50);
  expect(sinTronco(m, [50, 12, 50], esHoja, esTronco)).toEqual([]);
  m.poner(50, 10, 50, 0);
  expect(sinTronco(m, [50, 10, 50], esHoja, esTronco)).toEqual([]);
});
it('sin tronco caen todas, pero no las del árbol de al lado', () => {
  const m = new Mundo(r);
  arbol(m, 50, 50);
  expect(talar(m, 50, 50).length).toBeGreaterThan(30);
  const q = new Mundo(r);
  arbol(q, 50, 50); arbol(q, 58, 50);
  const caen = talar(q, 50, 50);
  expect(caen.length).toBeGreaterThan(20);
  expect(caen.every(([x]) => x < 55)).toBe(true);
});
it('ningún pico pide para fabricarse algo que sólo saca uno mejor', () => {
  const picos = r.bloques.filter((b) => b?.herramienta?.nivel).map((b) => b!);
  expect(new Set(picos.map((b) => b.herramienta!.nivel))).toEqual(new Set([1, 2, 3, 4]));
  for (const p of picos) for (const id of Object.keys(r.recetas.find((x) => x.da === p.id)?.pide ?? {})) expect(r.def(n(id)).pide ?? 0, `${p.nombre}: ${id}`).toBeLessThan(p.herramienta!.nivel!);
  for (const b of r.bloques) expect(b?.pide ?? 0).toBeLessThanOrEqual(4);
});

describe('brotes', () => {
  const pos: Vec3 = [50, 10, 50];
  it.each(['paraguas', 'nube'] as const)('un árbol %s conserva todas sus hojas después de crecer', (forma) => {
    for (let k = 0; k < 30; k++) {
      const m = new Mundo(r), a = crecer(pos, forma, () => true)!;
      for (const p of a.hojas) m.poner(...p, n('base:fronda'));
      for (const p of a.tronco) m.poner(...p, n('base:tronco'));
      expect(a.tronco.length).toBeGreaterThanOrEqual(4);
      expect(a.hojas.length).toBeGreaterThan(12);
      expect(sinTronco(m, a.tronco[a.tronco.length - 1]!, esHoja, esTronco)).toEqual([]);
    }
  });
  it('con poco techo sale más bajo, y sin lugar espera', () => {
    const techo = (y: number) => (p: Vec3) => p[1] < y;
    expect(crecer(pos, 'paraguas', techo(16), () => 0.99)!.tronco).toHaveLength(4);
    expect(crecer(pos, 'paraguas', techo(15), () => 0.99)).toBeNull();
  });
});
