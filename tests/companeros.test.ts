import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Caminante } from '../src/paquetes/companeros/caminante';
import { cuenta, frente, LARGO, puente, refugio } from '../src/paquetes/companeros/obras';
import { Aguante, DESCANSO, deViaje, ENTRE, GOLPES, relato, talento, type DatosViaje, type Guardado } from '../src/paquetes/companeros/rol';
import { alguienNuevo, OFICIOS } from '../src/paquetes/pueblo/gente';

const registro = crearRegistro(paquetes), TABLA = 'base:tabla', T = registro.num(TABLA);
const persona = (id: number) => alguienNuevo([], id, [0, 0, 0], () => 0.4);
/** Dos islas planas a la misma altura, separadas por `hueco` bloques. */
const islas = (hueco: number): Mundo => {
  const m = new Mundo(registro);
  for (let x = 40; x < 100; x++) for (let z = 40; z < 60; z++) if (x < 60 || x >= 60 + hueco) m.poner(x, 20, z, T);
  m.indexar();
  return m;
};

describe('puentes y refugios', () => {
  it('se mira hacia un punto cardinal', () => expect([frente(0), frente(Math.PI / 2), frente(Math.PI), frente(-1.4)]).toEqual([[0, -1], [1, 0], [0, 1], [-1, 0]].map((l) => l.map((v) => expect.closeTo(v, 5)))));
  it('el puente cruza de orilla a orilla, de dos de ancho', () => {
    const m = islas(10), p = puente(m, [57, 21, 50], [1, 0], TABLA)!;
    expect([p.llega, p.pasos.length]).toEqual([true, 20]);
    for (const [q, id] of p.pasos) { expect(m.get(...q)).toBe(0); m.cambiar(...q, registro.num(id)); }
    for (let x = 57; x < 74; x++) expect(m.solido(x, 20, 50), `${x}`).toBe(true);
  });
  it('sin otra orilla avanza hasta donde puede, y sin borde no hace nada', () => {
    const p = puente(islas(38), [57, 21, 50], [1, 0], TABLA)!;
    expect([p.llega, p.pasos.length]).toEqual([false, LARGO * 2]);
    expect(puente(islas(10), [45, 21, 50], [1, 0], TABLA)).toBeNull();
  });
  it('el refugio queda cerrado, con lugar para una persona, y no se hace encima de nada', () => {
    const m = islas(2), l = refugio(m, [45, 21, 50], [1, 0], { pared: TABLA, puerta: 'pueblo:puerta', lampara: 'base:lampara' })!;
    expect(cuenta(l)).toEqual({ [TABLA]: 25 + 30, 'pueblo:puerta': 1, 'base:lampara': 1 });
    expect(new Set(l.map(([p]) => p.join())).size).toBe(l.length);
    for (const [p, id] of l) m.cambiar(...p, registro.num(id));
    expect([m.solido(49, 21, 50), m.solido(49, 22, 50), m.solido(49, 23, 50)]).toEqual([false, false, true]);
    expect(refugio(m, [45, 21, 50], [1, 0], { pared: TABLA, puerta: null, lampara: null })).toBeNull();
    expect(refugio(m, [58, 40, 50], [0, 1], { pared: TABLA, puerta: null, lampara: null })).toBeNull();
  });
});

describe('andar juntos', () => {
  const andar = (m: Mundo, c: Caminante, meta: Vec3, seg: number, firme = true) => { let volvio = 0; for (let i = 0; i < seg * 30; i++) if (c.ir(m, meta, firme, 1 / 30)) volvio++; return volvio; };
  const lejos = (c: Caminante, p: Vec3) => Math.hypot(c.cuerpo.pos[0] - p[0], c.cuerpo.pos[2] - p[2]);
  it('sigue y se queda cerca, sin pegarse', () => {
    const c = new Caminante(persona(1), [45.5, 21, 50.5]), meta: Vec3 = [57.5, 21, 50.5];
    expect(andar(islas(2), c, meta, 6)).toBe(0);
    expect(lejos(c, meta)).toBeGreaterThan(1.5);
    expect(lejos(c, meta)).toBeLessThan(4.5);
  });
  it('rodea una pared', () => {
    const m = islas(2);
    for (let z = 44; z < 56; z++) for (let y = 21; y < 24; y++) m.cambiar(50, y, z, T);
    const c = new Caminante(persona(1), [46.5, 21, 50.5]), meta: Vec3 = [54.5, 21, 50.5];
    andar(m, c, meta, 12, false);
    expect(lejos(c, meta)).toBeLessThan(4.5);
  });
  it('no se tira al vacío, y si quien juega cruzó, aparece al lado', () => {
    const m = islas(12), c = new Caminante(persona(1), [57.5, 21, 50.5]), meta: Vec3 = [80.5, 21, 50.5];
    expect(andar(m, c, meta, 8, false)).toBe(0);
    expect(c.cuerpo.pos[1]).toBeCloseTo(21, 0);
    expect(c.cuerpo.pos[0]).toBeLessThan(60.5);
    expect(andar(m, c, meta, 6)).toBeGreaterThan(0);
    expect(lejos(c, meta)).toBeLessThan(5);
  });
});

it('quien pelea se cansa y se recupera', () => {
  const a = new Aguante(GOLPES);
  let n = 0;
  for (let i = 0; i < 300 && !a.cansado; i++) { a.pasar(0.1); if (a.pegar()) n++; }
  expect([n, a.cansado, a.pegar()]).toEqual([GOLPES, true, false]);
  expect(a.pasar(DESCANSO - 1)).toBe(false);
  expect(a.pasar(2)).toBe(true);
  a.pasar(ENTRE);
  expect(a.pegar()).toBe(true);
});

it('entre todos los oficios hay quien explore, construya y pelee', () => {
  expect(new Set(OFICIOS.map((o) => talento({ ...persona(1), oficio: o.id })))).toEqual(new Set(['explora', 'construye', 'pelea']));
  for (const rol of ['explora', 'construye', 'pelea'] as const) for (const hizo of [0, 1, 5]) expect(relato({ rol, hizo })).toBeTruthy();
});

it('al cambiar de archipiélago nadie se pierde ni se repite', () => {
  const x = (id: number, origen: string, modo: DatosViaje['modo']): DatosViaje => ({ datos: persona(id), origen, rol: 'explora', modo, pos: [0, 0, 0], hizo: 0 });
  const quien = (g: Guardado) => g.lista.map((o) => `${o.origen}/${o.datos.id}/${o.modo}`).sort();
  // Sale de casa con una persona; otra queda esperando en casa.
  const casa: Guardado = { lugar: '0,0', regresos: [], lista: [x(1, '0,0', 'sigue'), x(2, '0,0', 'espera')] };
  const alla = deViaje(casa, undefined);
  expect(quien(alla)).toEqual(['0,0/1/sigue']);
  // Allá le pide que espere, y se vuelve igual: no se queda en un lugar ajeno.
  const lejos: Guardado = { ...alla, lugar: '1,0', lista: alla.lista.map((o) => ({ ...o, modo: 'espera' as const })) };
  expect(quien(deViaje(lejos, casa))).toEqual(['0,0/1/sigue', '0,0/2/espera']);
});
