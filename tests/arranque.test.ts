import { expect, it } from 'vitest';
import { despejado, dondeNacer } from '../src/motor/arranque';
import { generar } from '../src/motor/generador';
import { CENTRO } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

// En estos mundos, el centro queda con las hojas de un árbol pegadas a los ojos.
it.each([5039337, 7238646, 7657562])('se empieza en un lugar despejado, cerca del centro (mundo %i)', (semilla) => {
  const r = crearRegistro(paquetes), { mundo: m } = generar(r, semilla);
  expect(despejado(m, r, CENTRO, CENTRO)).toBe(false);
  const [x, y, z] = dondeNacer(m, r);
  expect(despejado(m, r, Math.floor(x), Math.floor(z))).toBe(true);
  expect(m.solido(Math.floor(x), y - 1, Math.floor(z))).toBe(true);
  expect(Math.hypot(x - CENTRO, z - CENTRO)).toBeLessThan(10);
});
