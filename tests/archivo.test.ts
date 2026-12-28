import { expect, it } from 'vitest';
import { aArchivo, deArchivo, VERSION, type Partida } from '../src/motor/guardado';

const partida = (): Partida => ({
  version: VERSION, semilla: 7, paleta: ['', 'base:tabla'], cambios: [[10, 1], [11, 0]], inventario: { 'base:tabla': 4 },
  barra: ['base:tabla', ...Array(8).fill(null)], jugador: { pos: [1, 2, 3], yaw: 0, pitch: 0, nacer: [1, 2, 3] }, hora: 0.2,
  vida: 7, vidaMax: 12, caidos: [['base:tabla', 2, [1, 2, 3]]], sistemas: { clima: { a: 1 } },
});

it('lo que se descarga se vuelve a cargar igual', () => { expect(deArchivo(aArchivo(partida()))).toEqual(partida()); });
it('acepta partidas viejas, sin vida ni objetos en el piso', () => {
  const { vida: _v, vidaMax: _m, caidos: _c, ...vieja } = partida();
  expect(deArchivo(aArchivo(vieja))).toEqual(vieja);
});
it('rechaza archivos cortados, ajenos o de otra versión', () => {
  const t = aArchivo(partida());
  for (const malo of ['', t.slice(0, -20), '[]', 'null', '{"a":1}', '{"juego":"nubaria"}']) expect(() => deArchivo(malo)).toThrow();
  expect(() => deArchivo(aArchivo({ ...partida(), version: 99 }))).toThrow('otra versión');
});
it('rechaza datos imposibles', () => {
  const malos: object[] = [
    { cambios: [[-1, 0]] }, { cambios: [[1e9, 0]] }, { cambios: [[5, 9]] }, { cambios: 'x' }, { inventario: { 'base:tabla': -3 } }, { inventario: { 'base:tabla': '4' } },
    { barra: [] }, { jugador: { pos: [1, 2], yaw: 0, pitch: 0, nacer: [1, 2, 3] } }, { semilla: null }, { vidaMax: 0 }, { vida: 1e9 }, { caidos: [['a', 1]] }, { sistemas: null },
  ];
  for (const m of malos) expect(() => deArchivo(aArchivo({ ...partida(), ...m } as Partida)), JSON.stringify(m)).toThrow('dañado');
});

it('el archivo recuerda cómo es el mundo, y rechaza una forma que no conoce', () => {
  for (const forma of ['archipielago', 'cosido', 'tapiz'] as const) expect(deArchivo(aArchivo({ ...partida(), forma })).forma).toBe(forma);
  expect(() => deArchivo(aArchivo({ ...partida(), forma: 'redondo' as 'cosido' }))).toThrow('dañado');
});
