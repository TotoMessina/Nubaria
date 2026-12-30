import { expect, test } from 'vitest';
import { deTiras, dePlano, enPlano, enTiras } from '../src/motor/copia';
import { deCorrido, type Hecho, hacer } from '../src/motor/generador';
import type { Forma } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import type { Cosido } from '../src/paquetes/cosido/tejido';

/** La primera diferencia entre dos cosas, o null. También mira que lo que era lo mismo en una siga siéndolo en la otra. */
function distinto(a: unknown, b: unknown, ruta: string, van = new Map<object, object>()): string | null {
  if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : ruta;
  if (b === null || typeof b !== 'object' || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return ruta;
  if (van.has(a)) return van.get(a) === b ? null : `${ruta} ya no es lo mismo`;
  van.set(a, b);
  if (ruta.endsWith('.bioma')) return a === b ? null : ruta;
  if (ArrayBuffer.isView(a)) { const x = a as Uint16Array, y = b as Uint16Array; return x.length === y.length && x.every((v, k) => v === y[k]) ? null : ruta; }
  const partes = (v: object): [unknown, unknown][] => (v instanceof Map ? [...v] : v instanceof Set ? [...v].map((x, k) => [k, x]) : Object.entries(v)), x = partes(a), y = partes(b);
  if (x.length !== y.length) return `${ruta} (${x.length} y ${y.length})`;
  for (let k = 0; k < x.length; k++) { const d = distinto(x[k]![0], y[k]![0], `${ruta}<clave>`, van) ?? distinto(x[k]![1], y[k]![1], Array.isArray(a) ? `${ruta}#` : `${ruta}.${String(x[k]![0])}`, van); if (d) return d; }
  return null;
}
const sinTela = ({ mundo, islas, datos }: Hecho) => { const { cosido: _, ...resto } = datos, { registro: __, ...suyo } = mundo; return { suyo, islas, datos: resto, claves: Object.keys(datos) }; };

test.each<[Forma, number, number]>([['tapiz', 31, 0], ['cosido', 555, 0], ['archipielago', 9, 2]])('el mundo que se trae de la copia es el mismo: %s', (f, semilla, lejos) => {
  const r = crearRegistro(paquetes), h = deCorrido(hacer(r, semilla, f, lejos));
  // Así lo guarda el navegador.
  const plano = structuredClone(enPlano(r, h)), otro = dePlano(r, semilla, f, lejos, plano, enTiras(h.mundo.celdas));
  // Lo que hace el juego con cualquiera de los dos antes de usarlo.
  h.mundo.indexar(); otro.mundo.indexar();
  expect(distinto(sinTela(h), sinTela(otro), 'mundo')).toBeNull();
  expect(plano.datos.filter(([, v]) => v === undefined).map(([k]) => k)).toEqual(lejos ? [] : ['cosido']);
  const a = h.datos.cosido as Cosido | undefined, b = otro.datos.cosido as Cosido | undefined;
  expect(!b).toBe(!a);
  if (!a || !b) return;
  expect(b.solares).toEqual(a.solares);
  for (let z = -500; z < 660; z += 7) for (let x = -500; x < 660; x += 7) if (a.biomaEn(x, z) !== b.biomaEn(x, z) || a.dominioEn(x, z) !== b.dominioEn(x, z)) throw Error(`Cambió el suelo en ${x}, ${z}`);
}, 180_000);

test('las tiras aguantan tramos largos y no aceptan un mundo de otro tamaño', () => {
  const c = new Uint16Array(200_000);
  c.set([5, 5, 0, 7], 100_000);
  const t = enTiras(c), d = new Uint16Array(c.length).fill(3);
  deTiras(t, d);
  expect(d).toEqual(c);
  expect(() => deTiras(t, new Uint16Array(10))).toThrow();
});
