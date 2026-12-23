import { describe, expect, it } from 'vitest';
import { rayoEsfera } from '../src/motor/fisica';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { danoPorCaida, Salud } from '../src/motor/salud';
import { paquetes } from '../src/paquetes';

const registro = crearRegistro(paquetes);

describe('caídas', () => {
  const dano = (bloques: number, piso: string, planea = false) => {
    const m = new Mundo(registro), j = new Jugador();
    for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) m.poner(x, 5, z, registro.num(piso));
    j.pos = [4.5, 6 + bloques, 4.5];
    let total = 0;
    j.alPisar = (b, caida) => { total += danoPorCaida(caida, b?.amortigua); };
    for (let k = 0; k < 400; k++) j.mover(m, registro, { lateral: 0, avance: 0, salta: planea, corre: false }, 1 / 60);
    return total;
  };
  it('duelen más cuanto más alto', () => {
    expect(dano(3, 'base:musgo')).toBe(0);
    expect(dano(6, 'base:musgo')).toBeGreaterThan(0);
    expect(dano(12, 'base:musgo')).toBeGreaterThan(dano(6, 'base:musgo'));
    expect(dano(12, 'base:musgo')).toBeLessThan(10);
    expect(dano(25, 'base:musgo')).toBeGreaterThanOrEqual(10);
  });
  it('la nieve amortigua; planear y los bloques que rebotan evitan el daño', () => {
    expect(dano(12, 'escarcha:nieve')).toBeLessThan(dano(12, 'base:musgo'));
    expect(dano(25, 'base:musgo', true)).toBe(0);
    expect(dano(20, 'base:nubita')).toBe(0);
  });
});

describe('salud', () => {
  const pasar = (s: Salud, seg: number, luz: boolean) => { for (let k = 0; k < seg * 60; k++) s.actualizar(1 / 60, luz); };
  it('un golpe protege un instante, salvo de las caídas', () => {
    const s = new Salud();
    expect([s.herir(2), s.herir(2), s.vida]).toEqual([true, false, 8]);
    expect(s.herir(1, true)).toBe(true);
    pasar(s, 1, false);
    expect([s.herir(2), s.vida]).toEqual([true, 5]);
  });
  it('se cura sola, y más rápido cerca de la luz, sin pasarse', () => {
    const a = new Salud(), b = new Salud();
    a.herir(6); b.herir(6);
    pasar(a, 8, false); pasar(b, 8, true);
    expect(a.vida).toBe(4);
    expect(b.vida).toBeGreaterThan(6);
    pasar(b, 30, true);
    expect(b.vida).toBe(b.max);
  });
  it('no baja de cero ni revive curando', () => {
    const s = new Salud();
    s.herir(99);
    expect([s.vida, s.curar(3), s.vida]).toEqual([0, false, 0]);
  });
});

it('las lámparas protegen y las esquirlas no', () => {
  const m = new Mundo(registro);
  m.cambiar(50, 20, 50, registro.num('base:lampara'));
  m.cambiar(90, 20, 90, registro.num('base:esquirla'));
  expect(m.luzFuerte([53, 20, 50])).not.toBeNull();
  expect(m.luzFuerte([70, 20, 50])).toBeNull();
  expect(m.luzFuerte([90, 21, 90])).toBeNull();
});

it('la mira sólo toca lo que tiene adelante', () => {
  expect(rayoEsfera([0, 0, 0], [0, 0, -1], [0, 0, -3], 1)).toBeCloseTo(2);
  expect(rayoEsfera([0, 0, 0], [0, 0, -1], [0, 0, 3], 1)).toBeNull();
  expect(rayoEsfera([0, 0, 0], [0, 0, -1], [2, 0, -3], 1)).toBeNull();
});
