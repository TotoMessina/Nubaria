import { describe, expect, it } from 'vitest';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Cuerpo } from '../src/render/cuerpo';

const registro = crearRegistro(paquetes);
const plano = () => {
  const m = new Mundo(registro);
  for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) m.poner(x, 10, z, registro.num('base:musgo'));
  return m;
};
const i = (p: Partial<Intencion> = {}): Intencion => ({ lateral: 0, avance: 0, salta: false, corre: false, ...p });
const nuevo = (y = 11) => { const j = new Jugador(), m = plano(); j.pos = [30, y, 40]; mover(j, m, i(), 0.1); return { j, m }; };
function mover(j: Jugador, m: Mundo, que: Intencion, seg: number, cada = () => {}) {
  for (let k = 0; k < Math.round(seg * 60); k++) { j.mover(m, registro, que, 1 / 60); cada(); }
}
const rapidez = (j: Jugador) => Math.hypot(j.vel[0], j.vel[2]);
const altura = (seg: number) => {
  const { j, m } = nuevo(); let max = 0;
  const ver = () => { max = Math.max(max, j.pos[1] - 11); };
  mover(j, m, i({ salta: true }), seg, ver); mover(j, m, i(), 1, ver);
  return max;
};

describe('inercia', () => {
  it('arranca de a poco y tarda en frenar', () => {
    const { j, m } = nuevo();
    mover(j, m, i({ avance: 1 }), 0.05);
    expect(rapidez(j)).toBeLessThan(2.5);
    mover(j, m, i({ avance: 1 }), 1);
    expect(rapidez(j)).toBeCloseTo(4.6, 1);
    mover(j, m, i(), 0.05);
    expect(rapidez(j)).toBeGreaterThan(1.5);
    mover(j, m, i(), 0.6);
    expect(rapidez(j)).toBeLessThan(0.05);
  });
  it('sólo se corre hacia adelante, y para atrás se va más lento', () => {
    const v = (p: Partial<Intencion>) => { const { j, m } = nuevo(); mover(j, m, i(p), 1); return rapidez(j); };
    expect(v({ avance: 1, corre: true })).toBeGreaterThan(7);
    expect(v({ avance: -1, corre: true })).toBeLessThan(3.1);
  });
  it('en el aire conserva el impulso', () => {
    const { j, m } = nuevo();
    mover(j, m, i({ avance: 1, corre: true }), 1);
    mover(j, m, i({ avance: 1, corre: true, salta: true }), 0.1);
    mover(j, m, i({ salta: true }), 0.25);
    expect(rapidez(j)).toBeGreaterThan(5);
  });
});

describe('salto', () => {
  it('manteniendo sube un bloque; un toque salta menos', () => {
    expect(altura(0.5)).toBeGreaterThan(1.2);
    expect(altura(0.05)).toBeLessThan(0.9);
  });
  it('mantener la tecla no vuelve a saltar al tocar el piso', () => {
    const { j, m } = nuevo();
    mover(j, m, i({ salta: true }), 3);
    expect([j.enSuelo, j.pos[1]]).toEqual([true, 11]);
  });
  it('se puede saltar apenas pasado el borde', () => {
    const { j, m } = nuevo();
    j.pos = [30, 11, 0.2];
    while (j.enSuelo) mover(j, m, i({ avance: 1 }), 1 / 60);
    mover(j, m, i({ avance: 1, salta: true }), 1 / 60);
    expect(j.vel[1]).toBeGreaterThan(7);
  });
});

describe('agachado', () => {
  const rumbos: [string, Partial<Intencion>][] = [['adelante', { avance: 1 }], ['atrás', { avance: -1 }], ['costado', { lateral: 1 }], ['diagonal', { avance: 1, lateral: -1 }]];
  const enTorre = () => {
    const { j, m } = nuevo();
    m.poner(30, 14, 40, registro.num('base:musgo'));
    j.pos = [30.5, 15, 40.5];
    mover(j, m, i(), 0.1);
    return { j, m };
  };
  it.each(rumbos)('no se cae de un bloque suelto yendo hacia %s, y se asoma', (_, p) => {
    const { j, m } = enTorre();
    mover(j, m, i({ ...p, agacha: true, corre: true }), 4);
    expect([j.enSuelo, j.pos[1]]).toEqual([true, 15]);
    expect(Math.max(Math.abs(j.pos[0] - 30.5), Math.abs(j.pos[2] - 40.5))).toBeGreaterThan(0.7);
    mover(j, m, i(p), 1);
    expect(j.pos[1]).toBeLessThan(15);
  });
  it('frena en el borde aunque venga corriendo', () => {
    const { j, m } = nuevo();
    j.pos = [30, 11, 4];
    mover(j, m, i({ avance: 1, corre: true }), 0.5);
    mover(j, m, i({ avance: 1, agacha: true }), 4);
    expect(j.pos[1]).toBe(11);
  });
  it('se puede saltar, va lento y baja la vista', () => {
    const { j, m } = nuevo(), ojos = j.ojos[1];
    mover(j, m, i({ avance: 1, agacha: true }), 1);
    expect(rapidez(j)).toBeCloseTo(1.5, 1);
    expect(j.ojos[1]).toBeCloseTo(ojos - 0.3, 2);
    mover(j, m, i({ agacha: true, salta: true }), 0.1);
    expect(j.pos[1]).toBeGreaterThan(11.3);
    mover(j, m, i(), 2);
    expect(j.ojos[1]).toBeCloseTo(ojos, 2);
  });
});

it('una caída alta frena un momento; una baja no', () => {
  const tras = (y: number) => {
    const { j, m } = nuevo(y);
    while (!j.enSuelo) mover(j, m, i(), 1 / 60);
    mover(j, m, i({ avance: 1 }), 0.15);
    return rapidez(j);
  };
  expect(tras(18)).toBeLessThan(tras(12) * 0.6);
});

it('pisa a un ritmo parejo y no pisa quieto', () => {
  const { j, m } = nuevo(); let pisadas = 0;
  j.alPisar = () => { pisadas++; };
  mover(j, m, i(), 1);
  expect(pisadas).toBe(0);
  mover(j, m, i({ avance: 1 }), 4);
  expect(pisadas).toBeGreaterThanOrEqual(8);
  expect(pisadas).toBeLessThanOrEqual(11);
});

it('la cámara se hunde al aterrizar, no se pasa y vuelve a su lugar', () => {
  const { j } = nuevo(), c = new Cuerpo();
  c.activo = true;
  c.golpear(38);
  let min = 0;
  for (let k = 0; k < 20; k++) { c.actualizar(j, 0.05); min = Math.min(min, c.vertical); }
  c.golpear(12);
  for (let k = 0; k < 120; k++) { c.actualizar(j, 1 / 60); min = Math.min(min, c.vertical); }
  expect(min).toBeLessThan(-0.05);
  expect(min).toBeGreaterThanOrEqual(-0.38);
  expect(Math.abs(c.vertical)).toBeLessThan(0.002);
});
