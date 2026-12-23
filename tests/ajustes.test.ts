import { afterEach, expect, it, vi } from 'vitest';
import { Ajuste } from '../src/motor/ajustes';

afterEach(() => vi.unstubAllGlobals());
const memoria = (datos: Record<string, string> = {}) => vi.stubGlobal('localStorage', { getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } });

it('recuerda lo elegido y respeta los límites', () => {
  memoria();
  const a = new Ajuste('x', 71, 50, 110);
  expect(a.valor).toBe(71);
  a.valor = 95;
  expect(new Ajuste('x', 71, 50, 110).valor).toBe(95);
  a.valor = 500;
  expect(a.valor).toBe(110);
});
it('con datos rotos o sin almacenamiento usa el valor inicial', () => {
  memoria({ x: 'hola', y: '' });
  expect(new Ajuste('x', 71, 50, 110).valor).toBe(71);
  expect(new Ajuste('y', 71, 50, 110).valor).toBe(71);
  vi.stubGlobal('localStorage', undefined);
  const a = new Ajuste('x', 71, 50, 110);
  a.valor = 80;
  expect(a.valor).toBe(80);
});
