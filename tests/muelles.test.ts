import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Bote, cuanto, CUPO } from '../src/paquetes/botes/bote';
import { chica, forma, pie } from '../src/paquetes/muelles/dibujo';
import { Grua, GUARDA, PACIENCIA, PUNADO, VUELTA } from '../src/paquetes/muelles/grua';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30, T = 'base:tabla', P = 'base:pizarra';
/** Una laguna, y un canal de 30 que dobla. Termina en (40, 10, 34). */
const canal = () => {
  const m = new Mundo(registro);
  for (let x = 10; x < 50; x++) for (let z = 10; z < 45; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, n('base:musgo'));
  for (let x = 14; x < 20; x++) for (let z = 21; z < 27; z++) m.poner(x, 10, z, n('liquidos:agua'));
  for (let x = 20; x <= 40; x++) m.poner(x, 10, 24, n('liquidos:canal'));
  for (let z = 25; z <= 34; z++) m.poner(40, 10, z, n('liquidos:canal'));
  m.indexar();
  new Canales(m).asentar();
  return m;
};
const correr = (m: Mundo, botes: Bote[], gruas: Grua[], seg: number, cada?: () => void) => { for (let k = 0; k < seg / DT; k++) { for (const b of botes) b.esperar(m, DT); for (const g of gruas) g.actualizar(DT, botes); cada?.(); } };
const lleno = (k: number) => ({ [T]: k });

describe('grúa que carga', () => {
  it('retiene el bote, lo llena de a puñados y lo suelta', () => {
    const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0), g = new Grua([22, 11, 25], false, lleno(GUARDA));
    correr(m, [b], [g], VUELTA * 0.75);
    expect(b.carga).toEqual(lleno(PUNADO));
    correr(m, [b], [g], VUELTA * 20);
    expect(b.pos[0]).toBeLessThan(23);
    correr(m, [b], [g], VUELTA * 20);
    expect([cuanto(b.carga), cuanto(g.todo)]).toEqual([CUPO, 0]);
    correr(m, [b], [g], 30);
    expect(b.pos[2]).toBeGreaterThan(30);
  });
  it('sin nada nuevo lo suelta después de un rato, y vacío no lo suelta', () => {
    const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0), g = new Grua([22, 11, 25], false);
    correr(m, [b], [g], PACIENCIA * 2);
    expect(b.pos[0]).toBeLessThan(23);
    g.meter(T, 3);
    correr(m, [b], [g], PACIENCIA * 0.8);
    expect([cuanto(b.carga), b.pos[0] < 23]).toEqual([3, true]);
    correr(m, [b], [g], PACIENCIA * 0.6);
    expect(b.pos[0]).toBeGreaterThan(25);
  });
  it('no pierde nada si el bote se va o no entra todo, y no guarda de más', () => {
    const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0, lleno(CUPO - 3)), g = new Grua([22, 11, 25], false, { [P]: 20 });
    correr(m, [b], [g], VUELTA * 3);
    expect([cuanto(b.carga), b.carga[P], cuanto(g.todo)]).toEqual([CUPO, 3, 17]);
    const otro = new Bote([22.5, 10.76, 24.5], 0);
    correr(m, [otro], [g], VUELTA * 0.3);
    expect(cuanto(g.cosas)).toBe(9);
    correr(m, [], [g], VUELTA * 2);
    expect([cuanto(g.cosas), g.lleva]).toEqual([17, null]);
    expect(g.meter(T, 1000)).toBe(GUARDA - 17);
    expect(g.meter(T, 1)).toBe(0);
  });
});

describe('grúa que descarga', () => {
  it('vacía el que llega y lo manda de vuelta hasta el comienzo del canal, sin salir a la laguna', () => {
    const m = canal(), b = new Bote([24.5, 10.76, 24.5], 0, { [T]: 20, [P]: 5 }), g = new Grua([41, 11, 33], true);
    correr(m, [b], [g], 25);
    expect(b.pos[2]).toBeGreaterThan(30);
    correr(m, [b], [g], 20);
    expect(g.todo).toEqual({ [T]: 20, [P]: 5 });
    correr(m, [b], [g], 60);
    expect(b.pos[0]).toBeGreaterThan(20);
    expect(b.pos[0]).toBeLessThan(21.5);
    expect(b.vuelve).toBe(false);
  });
  it('llena, espera con el bote ahí', () => {
    const m = canal(), b = new Bote([40.5, 10.76, 34.5], 0, lleno(50)), g = new Grua([41, 11, 33], true, { [P]: GUARDA - 10 });
    correr(m, [b], [g], 30);
    expect([cuanto(b.carga), cuanto(g.todo)]).toEqual([42, GUARDA - 2]);
    g.cosas[P] = 1;
    correr(m, [b], [g], 30);
    expect(cuanto(b.carga)).toBe(0);
  });
  it('un bote vacío que pasa no se detiene', () => {
    const m = canal(), b = new Bote([40.5, 10.76, 34.5], 0), g = new Grua([41, 11, 30], true);
    b.vuelve = true;
    correr(m, [b], [g], 12);
    expect(b.pos[2]).toBeLessThan(27);
  });
});

it('con una en cada punta el bote va y vuelve solo, y no se pierde ni se inventa nada', () => {
  const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0), a = new Grua([22, 11, 25], false), z = new Grua([41, 11, 33], true);
  let puse = 0, viajes = 0, iba = false;
  // Cae algo cada dos segundos, como de una huerta chica.
  correr(m, [b], [a, z], 600, (() => { let t = 0; return () => {
    if ((t += DT) >= 2 && puse < 200) { t = 0; puse += a.meter(T, 1); }
    if (b.vuelve !== iba) { iba = b.vuelve; if (iba) viajes++; }
  }; })());
  correr(m, [b], [a, z], 300);
  expect(viajes).toBeGreaterThan(0);
  expect(cuanto(a.todo) + cuanto(z.todo) + cuanto(b.carga)).toBe(puse);
  expect(cuanto(z.todo)).toBe(200);
}, 60_000);

it('subirse le gana a la grúa', () => {
  const m = canal(), b = new Bote([30.5, 10.76, 24.5], 0);
  b.vuelve = b.abordo = true;
  b.esperar(m, DT);
  expect(b.vuelve).toBe(false);
});

// Las máquinas son un paquete aparte: sin él, la grúa se usa a mano.
it.skipIf(!registro.sistemas.some((s) => s.id === 'maquinas'))('una tolva arriba la carga y una abajo la vacía, sin perder nada', () => {
  const m = canal(), lista = new Set<{ num: number; cantidad: number; pos: number[]; vel: number[]; espera: number }>(), flota = registro.sistemas.find((s) => s.id === 'muelles')!, maquinas = registro.sistemas.find((s) => s.id === 'maquinas')!;
  const j = {
    mundo: m, registro, visibilidad: 60, distancia: 0, render: { objetos: new THREE.Group() }, jugador: { pos: [0, 0, 0], ojos: [0, 1, 0], viento: [0, 0, 0], agachado: false },
    caidos: { lista, soltar: (num: number, cantidad: number, pos: number[], vel: number[], espera = 0) => lista.add({ num, cantidad, pos, vel, espera }) },
  } as unknown as Juego;
  // Caja, tolva y grúa que carga; aparte, grúa que descarga, tolva y caja.
  m.cambiar(22, 13, 25, n('maquinas:caja')); m.cambiar(22, 12, 25, n('maquinas:tolva')); m.cambiar(22, 11, 25, n('muelles:grua'));
  m.cambiar(30, 13, 30, n('muelles:grua-descarga')); m.cambiar(30, 12, 30, n('maquinas:tolva')); m.cambiar(30, 11, 30, n('maquinas:caja'));
  flota.cargar!(j, [{ pos: [30, 13, 30], cosas: { [T]: 15, [P]: 5 } }]);
  for (const s of [flota, maquinas]) s.iniciar!(j);
  lista.add({ num: n(T), cantidad: 9, pos: [22.5, 13.1, 25.5], vel: [0, 0, 0], espera: 9 });
  m.cambiar(22, 13, 25, 0);
  for (let k = 0; k < 10 / DT; k++) for (const s of [flota, maquinas]) s.actualizar!(j, DT);
  expect(flota.guardar!(j)).toEqual([{ pos: [22, 11, 25], cosas: lleno(9) }]);
  const cajas = (maquinas.guardar!(j) as { cajas: [string, { entra: Record<string, number> }][] }).cajas;
  expect(cajas.find(([k]) => k === '30,11,30')?.[1].entra).toEqual({ [T]: 15, [P]: 5 });
  expect(lista.size).toBe(0);
});

it('es liviana', () => {
  const v = pie(false).getAttribute('position').count + (['brazo', 'soga', 'gancho', 'bulto'] as const).reduce((s, k) => s + forma(k).getAttribute('position').count, 0);
  expect(v).toBeLessThan(2500);
  chica().computeBoundingBox();
});
