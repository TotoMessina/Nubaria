import { expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { casillas, CASILLAS, Cofres, meter, ordenar, poner, sacar } from '../src/paquetes/baules/cofre';
import { enchufes } from '../src/paquetes/maquinas/extension';

const T = 'base:tronco', M = 'base:tabla', PICO = 'maquinas:pico', tope = (id: string) => (id === PICO ? 1 : 64);
const en = (x: number, z: number, rumbo = 0): { pos: Vec3; rumbo: number } => ({ pos: [x, 5, z], rumbo });
const total = (c: Cofres, id: string) => casillas([...c.todos.values()]).reduce((s, p) => s + (p?.[0] === id ? p[1] : 0), 0);

it('se fabrica, y las tolvas y cintas lo reconocen en todas sus posiciones', () => {
  const r = crearRegistro(paquetes);
  expect(r.recetario.choques).toEqual([]);
  for (const b of r.bloques) if (b?.id.startsWith('baules:')) expect(enchufes.has(b.id), b.id).toBe(true);
});
it('guarda por casillas, con el límite de cada cosa', () => {
  const c = new Cofres(); c.leer([en(1, 1)]);
  const p = c.par('1,5,1');
  expect([poner(p, 3, T, 100, tope), poner(p, 3, M, 1, tope), poner(p, 4, PICO, 2, tope), poner(p, 99, T, 1, tope)]).toEqual([64, 0, 1, 0]);
  expect([sacar(p, 3, 14), p[0]!.cosas[3], sacar(p, 3, 99), p[0]!.cosas[3], sacar(p, 0, 5)]).toEqual([14, [T, 50], 50, null, 0]);
  expect(meter(p, T, 64 * 40, tope)).toBe(64 * (CASILLAS - 1));
});
it('dos pegados se unen; el tercero queda aparte y no cambia a los otros', () => {
  const c = new Cofres();
  c.leer([en(2, 1), en(3, 1)]);
  expect(c.par('3,5,1').map((x) => x.pos[0])).toEqual([2, 3]);
  c.leer([en(1, 1), en(2, 1), en(3, 1), en(2, 2), en(4, 1, 1)]);
  expect(['1,5,1', '2,5,1', '2,5,2', '4,5,1'].map((k) => c.par(k).length)).toEqual([1, 2, 1, 1]);
  c.leer([en(1, 5, 1), en(1, 6, 1)]);
  expect(c.par('1,5,5')).toHaveLength(2);
});
it('al romper una mitad sale sólo lo de esa mitad', () => {
  const c = new Cofres(); c.leer([en(2, 1), en(3, 1)]);
  meter(c.par('2,5,1'), T, 64 * 30, tope);
  const fuera = c.leer([en(3, 1)]);
  expect([casillas(fuera).reduce((s, p) => s + (p?.[1] ?? 0), 0), total(c, T), c.par('3,5,1').length]).toEqual([64 * 27, 64 * 3, 1]);
});
it('ordenar junta las iguales y no pierde nada; guardar y cargar tampoco', () => {
  const c = new Cofres(); c.leer([en(2, 1), en(3, 1)]);
  const p = c.par('2,5,1');
  poner(p, 40, T, 30, tope); poner(p, 7, T, 50, tope); poner(p, 20, M, 3, tope); poner(p, 21, PICO, 1, tope); poner(p, 30, PICO, 1, tope);
  ordenar(p, tope, (a, b) => a.localeCompare(b));
  expect(casillas(p).filter(Boolean)).toEqual([[M, 3], [T, 64], [T, 16], [PICO, 1], [PICO, 1]]);
  const o = new Cofres(JSON.parse(JSON.stringify(c.guardar())), (id) => id !== M);
  o.leer([en(2, 1), en(3, 1)]);
  expect([total(o, T), total(o, M), o.par('2,5,1').length]).toEqual([80, 0, 2]);
});
