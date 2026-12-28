import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Teclas } from '../src/motor/teclas';

let datos: Record<string, string>;
beforeEach(() => { datos = {}; vi.stubGlobal('localStorage', { getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } }); });
afterEach(() => vi.unstubAllGlobals());

it('cambia una tecla, la recuerda y se puede volver atrás', () => {
  new Teclas().asignar('saltar', 'KeyB');
  const t = new Teclas();
  expect([t.accion('KeyB'), t.accion('Space'), t.nombre('saltar')]).toEqual(['saltar', undefined, 'B']);
  t.restablecer();
  expect(new Teclas().accion('Space')).toBe('saltar');
});
it('una tecla ocupada se intercambia: ninguna acción queda sin tecla', () => {
  const t = new Teclas();
  t.asignar('tirar', 'KeyW');
  expect([t.accion('KeyW'), t.accion('KeyQ')]).toEqual(['tirar', 'avanzar']);
});
it('las reservadas no se pueden usar', () => {
  const t = new Teclas();
  for (const c of ['Escape', 'Digit3', 'ArrowUp', 'Tab', 'F5', '']) expect(t.asignar('correr', c)).toBe(false);
  expect(t.de('correr')).toBe('KeyR');
});
it('Shift y Ctrl valen de los dos lados, y un atajo extra cede si se elige para otra cosa', () => {
  const t = new Teclas();
  expect([t.accion('ShiftRight'), t.accion('ControlRight'), t.accion('KeyI')]).toEqual(['agacharse', 'correr', 'mochila']);
  t.asignar('agacharse', 'ControlRight');
  expect([t.accion('ControlLeft'), t.accion('ShiftLeft')]).toEqual(['agacharse', undefined]);
});
it('datos rotos o repetidos vuelven a las de fábrica', () => {
  for (const g of ['{', 'null', '{"saltar":"KeyW"}', '{"saltar":"Escape"}', '{"saltar":5}']) {
    datos['nubaria-teclas'] = g;
    expect([new Teclas().de('saltar'), new Teclas().de('avanzar')]).toEqual(['Space', 'KeyW']);
  }
});
it('una acción nueva no le saca la tecla a quien ya la usaba para otra cosa', () => {
  datos['nubaria-teclas'] = '{"saltar":"KeyM","tirar":"KeyN"}';
  const t = new Teclas();
  expect([t.de('saltar'), t.de('tirar'), t.de('mapa'), t.de('avanzar')]).toEqual(['KeyM', 'KeyN', 'KeyB', 'KeyW']);
  datos['nubaria-teclas'] = '{"saltar":"KeyF"}';
  expect([new Teclas().de('saltar'), new Teclas().de('mapa')]).toEqual(['KeyF', 'KeyM']);
});
