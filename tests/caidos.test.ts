import { expect, it } from 'vitest';
import { Caidos } from '../src/motor/caidos';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';

const registro = crearRegistro(paquetes), LEJOS: Vec3 = [100, 11, 100];
const armar = () => {
  const m = new Mundo(registro), c = new Caidos(), juntado: [number, number][] = [];
  for (let x = 0; x < 20; x++) for (let z = 0; z < 20; z++) m.poner(x, 10, z, 1);
  const correr = (pies: Vec3, seg: number) => { for (let k = 0; k < seg * 60; k++) c.actualizar(m, pies, 1 / 60, (o) => juntado.push([o.num, o.cantidad])); };
  return { m, c, juntado, correr, uno: () => [...c.lista][0]! };
};

it('cae, se apoya en el piso y espera ahí', () => {
  const { c, correr, juntado, uno } = armar();
  c.soltar(1, 1, [5.5, 14, 5.5], [1, 2, 0]);
  correr(LEJOS, 5);
  expect([uno().pos[1], uno().apoyado, juntado.length]).toEqual([11, true, 0]);
});
it('se recoge una sola vez, al acercarse y después de la espera', () => {
  const { c, correr, juntado } = armar();
  c.soltar(2, 3, [5.5, 11, 5.5], [0, 0, 0], 1);
  correr([5.5, 11, 5.5], 0.8);
  expect(juntado).toEqual([]);
  correr([8.5, 11, 5.5], 2);
  expect(juntado).toEqual([]);
  correr([6.5, 11, 5.5], 1);
  expect([juntado, c.lista.size]).toEqual([[[2, 3]], 0]);
});
it('los iguales que caen juntos se amontonan sin perder ninguno', () => {
  const { c, correr } = armar();
  c.soltar(1, 2, [5.3, 11, 5.5]); c.soltar(1, 3, [5.7, 11, 5.5]); c.soltar(2, 1, [5.5, 11, 5.5]);
  correr(LEJOS, 2);
  expect([...c.lista].map((o) => [o.num, o.cantidad]).sort()).toEqual([[1, 5], [2, 1]]);
});
it('sobre el vacío queda flotando y no atraviesa paredes', () => {
  const { m, c, correr, uno } = armar();
  c.soltar(1, 1, [40, 20, 40], [0, 2, 0]);
  correr(LEJOS, 20);
  expect(uno().pos[1]).toBeGreaterThan(19);
  c.vaciar();
  for (let y = 11; y < 15; y++) for (let z = 0; z < 20; z++) m.poner(8, y, z, 1);
  c.soltar(1, 1, [7, 12, 5.5], [15, 0, 0]);
  correr(LEJOS, 2);
  expect(uno().pos[0]).toBeLessThan(8);
});
it('si le ponen un bloque encima, sale por arriba', () => {
  const { m, c, correr, uno } = armar();
  c.soltar(1, 1, [5.5, 11, 5.5]);
  correr(LEJOS, 1);
  m.poner(5, 11, 5, 1);
  correr(LEJOS, 1);
  expect(uno().pos[1]).toBe(12);
});
it('lo tirado a los pies no vuelve solo: hay que alejarse y volver', () => {
  const { c, correr, juntado } = armar();
  c.soltar(1, 4, [5.5, 12, 5.5], [0, 0, 0], 1.2, true);
  correr([5.5, 11, 5.5], 5);
  expect(juntado).toEqual([]);
  correr([9.5, 11, 5.5], 0.5);
  correr([5.5, 11, 5.5], 1);
  expect(juntado).toEqual([[1, 4]]);
});
