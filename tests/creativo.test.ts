import { afterEach, expect, it, vi } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { escribir, leer, VERSION, type Partida } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

const r = crearRegistro(paquetes);
const i = (p: Partial<Intencion> = {}): Intencion => ({ lateral: 0, avance: 0, salta: false, corre: false, ...p });
function parado(puedeVolar: boolean) {
  const m = new Mundo(r), j = new Jugador();
  for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) m.poner(x, 10, z, r.num('base:musgo'));
  j.pos = [30, 11, 40];
  j.puedeVolar = puedeVolar;
  const mover = (que: Intencion, seg: number) => { for (let k = 0; k < Math.round(seg * 60); k++) j.mover(m, r, que, 1 / 60); };
  mover(i(), 0.1);
  return { j, mover, dobleSalto: () => { mover(i({ salta: true }), 0.06); mover(i(), 0.06); mover(i({ salta: true }), 0.06); mover(i(), 0.06); } };
}
afterEach(() => vi.unstubAllGlobals());

it('con dos toques de salto vuela, se queda en el aire y otros dos toques lo terminan', () => {
  const { j, mover, dobleSalto } = parado(true);
  dobleSalto();
  expect(j.volando).toBe(true);
  mover(i({ salta: true }), 1);
  mover(i(), 1);
  const y = j.pos[1];
  expect(y).toBeGreaterThan(17);
  mover(i(), 1);
  expect(j.pos[1]).toBeCloseTo(y, 1);
  dobleSalto();
  mover(i(), 3);
  expect([j.volando, j.enSuelo, j.pos[1]]).toEqual([false, true, 11]);
});
it('bajar hasta el piso termina el vuelo sin atravesarlo', () => {
  const { j, mover, dobleSalto } = parado(true);
  dobleSalto();
  mover(i({ salta: true }), 0.5);
  mover(i({ agacha: true }), 2);
  expect(j.volando).toBe(false);
  expect(j.pos[1]).toBeCloseTo(11, 1);
});
it('fuera del modo creativo no se vuela', () => {
  const { j, dobleSalto } = parado(false);
  dobleSalto();
  expect(j.volando).toBe(false);
});
it('hay de todo sin gastar, menos lo que sólo existe puesto en el mundo', () => {
  const inv = new Inventario(r, new Eventos()), tabla = r.num('base:tabla');
  inv.llenar();
  for (const x of r.recetas) expect(inv.cuentaDe(x.da)).toBeGreaterThan(0);
  expect(inv.gastar(tabla, 5000)).toBe(true);
  inv.sumar(tabla, 3);
  expect(inv.cuenta(tabla)).toBe(999);
  for (const id of ['jardin:baya-1', 'faros:encendido', 'cofres:cofre']) expect(inv.cuentaDe(id)).toBe(0);
});
it('cada modo guarda en su lugar', () => {
  const datos: Record<string, string> = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } });
  const p = (semilla: number) => ({ version: VERSION, semilla }) as Partida;
  escribir(p(1));
  expect(leer(true)).toBeNull();
  escribir(p(2), true);
  expect([leer()?.semilla, leer(true)?.semilla]).toEqual([1, 2]);
});
