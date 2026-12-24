import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { desdeBloque, empuje, enlaces, trazar, type Corriente } from '../src/paquetes/corrientes/trazado';

const registro = crearRegistro(paquetes), QUIETO = { lateral: 0, avance: 0, salta: true, corre: false };
const volar = (j: Jugador, m: Mundo, cs: Corriente[], seg: number, i = QUIETO, fin = () => false) => {
  for (let k = 0; k < seg * 60 && !fin(); k++) { j.ascenso = empuje(cs, j.pos); j.mover(m, registro, i, 1 / 60); }
};

describe('corrientes entre islas', () => {
  it('unen todas las islas y nunca atraviesan una', () => {
    for (const s of [1, 2, 3, 99]) {
      const { mundo, islas } = generar(registro, s), pares = enlaces(islas), { corrientes } = trazar(mundo, islas);
      expect(pares).toHaveLength(islas.length - 1);
      expect(new Set(pares.flat()).size).toBe(islas.length);
      expect(corrientes.length).toBeGreaterThan(8);
      for (const c of corrientes) for (let a = 0; a < 6.28; a += 0.4)
        expect(mundo.cima(Math.floor(c.x + Math.cos(a) * 2.9), Math.floor(c.z + Math.sin(a) * 2.9)), `semilla ${s}`).toBe(-1);
    }
  });
  it('alcanzan para subir y llegar planeando a la otra isla', () => {
    let llega = 0, total = 0, posibles = 0;
    for (const s of [1, 2, 3, 99]) {
      const { mundo, islas } = generar(registro, s), { corrientes, tramos } = trazar(mundo, islas);
      // Las comarcas son partes de una misma tierra: entre ellas no hay vacío que cruzar.
      posibles += (islas.filter((I) => I.tipo !== 'comarca').length - 1) * 2;
      for (const { corriente: c, a } of tramos) {
        const j = new Jugador();
        // Entra cayendo por la parte baja, sube y sale hacia la isla.
        j.pos = [c.x, c.base + 11, c.z]; j.vel = [0, -8, 0];
        volar(j, mundo, corrientes, 12);
        // Como quien juega: va mirando a la isla y da vueltas encima hasta posarse.
        volar(j, mundo, corrientes, 30, { ...QUIETO, avance: 1 }, () => { j.yaw = Math.atan2(a.x - j.pos[0], -(a.z - j.pos[2])); return j.enSuelo; });
        total++;
        if (j.enSuelo && Math.hypot(a.x - j.pos[0], a.z - j.pos[2]) < a.r * 1.3) llega++;
      }
    }
    expect(llega / total).toBeGreaterThan(0.95);
    expect(total / posibles).toBeGreaterThan(0.95);
  });
});

it('sólo levanta a quien planea', () => {
  const m = new Mundo(registro), c: Corriente = { x: 50, z: 50, base: 10, tope: 40, radio: 3 }, sube = new Jugador(), cae = new Jugador();
  sube.pos = [50, 20, 50]; cae.pos = [50, 20, 50];
  volar(sube, m, [c], 3);
  volar(cae, m, [c], 0.5, { ...QUIETO, salta: false });
  expect(sube.pos[1]).toBeGreaterThan(33);
  expect(sube.pos[1]).toBeLessThan(42);
  expect(cae.pos[1]).toBeLessThan(18);
});
it('un respiradero sopla hasta el primer techo', () => {
  const m = new Mundo(registro);
  expect(desdeBloque(m, [5, 10, 5])).toMatchObject({ base: 11, tope: 27 });
  m.poner(5, 15, 5, 1);
  expect(desdeBloque(m, [5, 10, 5]).tope).toBe(15);
});
