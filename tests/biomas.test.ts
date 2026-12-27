import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

const registro = crearRegistro(paquetes);

describe('biomas', () => {
  it('aparecen todos, con su suelo y su decoración, y se empieza en el bosque', () => {
    const propios = { escarcha: 'escarcha:hielo', hongos: 'hongos:sombrero', prisma: 'prisma:cristal', bosque: 'base:fronda' };
    for (const s of [1, 2, 3, 4, 5]) {
      const { islas, mundo } = generar(registro, s);
      expect(islas[0]!.bioma!.id).toBe('bosque');
      expect(new Set(islas.map((i) => i.bioma!.id))).toEqual(new Set([...registro.biomas, ...registro.confines].map((b) => b.id)));
      for (const id of Object.values(propios)) expect(mundo.celdas.filter((b) => b === registro.num(id)).length, `${id}, semilla ${s}`).toBeGreaterThan(20);
    }
  });
  it('se pueden sacar de a uno sin romper el mundo', () => {
    const r = crearRegistro(paquetes.filter((p) => p.id !== 'bioma-hongos'));
    expect(r.biomas).toHaveLength(registro.biomas.length - 1);
    expect(generar(r, 1).datos.faros).toHaveLength(5);
  });
  it('avisan si nombran un bloque que no existe', () => {
    const suelo = { cima: 'x:nada', relleno: 'x:nada', fondo: 'x:nada' };
    expect(() => crearRegistro([{ id: 'x', instalar: (r) => r.bioma({ id: 'x', nombre: 'X', aire: '#ffffff', suelo, decorar() {} }) }])).toThrow('x:nada');
  });
});

it('en el hielo se sigue de largo y en la nieve se frena', () => {
  const desliza = (id: string) => {
    const m = new Mundo(registro), j = new Jugador(), i = { lateral: 0, avance: 0, salta: false, corre: false };
    for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) m.poner(x, 10, z, registro.num(id));
    j.pos = [20, 11, 30];
    j.mover(m, registro, i, 0.1);
    j.vel[2] = -5;
    for (let k = 0; k < 60; k++) j.mover(m, registro, i, 1 / 60);
    return 30 - j.pos[2];
  };
  expect(desliza('escarcha:nieve')).toBeLessThan(0.6);
  expect(desliza('escarcha:hielo')).toBeGreaterThan(2.5);
});

it('quien queda enterrado al cargar sale a la superficie', () => {
  const m = new Mundo(registro), j = new Jugador();
  for (let y = 0; y < 15; y++) m.poner(5, y, 5, 1);
  j.pos = [5.5, 8.3, 5.5];
  j.liberar(m);
  expect(j.pos[1]).toBe(15);
});
