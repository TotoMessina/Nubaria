import { expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { idDe, type Clase } from '../src/paquetes/maquinas/clases';
import { delAgua } from '../src/paquetes/maquinas/fuerza';
import { Taller, type Puesta } from '../src/paquetes/maquinas/taller';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), CERRADA = n('liquidos:compuerta'), ABIERTA = n('liquidos:compuerta-abierta');

it('una señal abre y cierra la compuerta, y entre medio se la puede mover a mano', () => {
  const m = new Mundo(registro), clases = new Map<number, Clase>();
  for (const on of [false, true]) clases.set(n(idDe('palanca', 0, on)), { tipo: 'palanca', rumbo: 0, on });
  clases.set(n('maquinas:cable'), { tipo: 'cable', rumbo: 0, on: false });
  clases.set(CERRADA, { tipo: 'compuerta', rumbo: 0, on: false }).set(ABIERTA, { tipo: 'compuerta', rumbo: 0, on: true });
  m.indexar();
  const j = { mundo: m, registro, caidos: { lista: [] }, jugador: { pos: [0, 0, 0], viento: [0, 0, 0] }, ponerBloque: (p: [number, number, number], id: string) => m.cambiar(...p, n(id)) } as unknown as Juego;
  const t = new Taller(j, clases), pasar = () => { for (let k = 0; k < 20; k++) t.actualizar(0.1); return m.get(12, 10, 10); };
  m.cambiar(10, 10, 10, n(idDe('palanca'))); m.cambiar(11, 10, 10, n('maquinas:cable')); m.cambiar(12, 10, 10, CERRADA);
  expect(pasar()).toBe(CERRADA);
  m.cambiar(12, 10, 10, ABIERTA);
  expect(pasar()).toBe(ABIERTA);
  m.cambiar(10, 10, 10, n(idDe('palanca', 0, true)));
  expect(pasar()).toBe(ABIERTA);
  m.cambiar(10, 10, 10, n(idDe('palanca')));
  expect(pasar()).toBe(CERRADA);
  m.cambiar(10, 10, 10, n(idDe('palanca', 0, true)));
  expect(pasar()).toBe(ABIERTA);
  m.cambiar(12, 10, 10, CERRADA);
  expect(pasar()).toBe(CERRADA);
});
it('el agua que corre por un canal también mueve una rueda', () => {
  const m = new Mundo(registro), agua = registro.liquidos.find((l) => l.def.riega)!.def;
  const p = { pos: [10, 11, 10], rumbo: 0 } as unknown as Puesta;
  for (let x = 9; x <= 11; x++) m.cauces.set(m.indice(x, 10, 10), { def: agua, lados: 3, vierte: 0, corre: [1, 0, 0] });
  expect(delAgua(m, p)).toBe(12);
  m.cauces.clear();
  expect(delAgua(m, p)).toBe(0);
});
