import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { generar } from '../src/motor/generador';
import { desempacar, empacar } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { Jugador } from '../src/motor/jugador';
import { Mundo, trozoEn } from '../src/motor/mundo';
import { crearRegistro, ordenar, Registro } from '../src/motor/registro';
import type { Paquete, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { BYTES, mallar } from '../src/render/mallador';

const registro = crearRegistro(paquetes);
const paquete = (id: string, requiere: string[] = []): Paquete => ({ id, requiere, instalar() {} });

describe('paquetes', () => {
  it('se instalan después de lo que requieren', () => {
    expect(ordenar([paquete('a', ['b']), paquete('c', ['a']), paquete('b')]).map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });
  it('avisan si falta uno o si hay un círculo', () => {
    expect(() => ordenar([paquete('a', ['x'])])).toThrow('requiere "x"');
    expect(() => ordenar([paquete('a', ['b']), paquete('b', ['a'])])).toThrow('en círculo');
  });
  it('avisan si una receta nombra un bloque que no existe', () => {
    const malo: Paquete = { id: 'malo', instalar: (r) => r.receta({ da: 'malo:nada', cantidad: 1, pide: {} }) };
    expect(() => crearRegistro([malo])).toThrow('malo:nada');
  });
});

describe('generación', () => {
  it('repite el mundo con la misma semilla', () => {
    expect(generar(registro, 7).mundo.celdas).toEqual(generar(registro, 7).mundo.celdas);
  });
  it('siempre deja cinco faros y oro de sobra para encenderlos, sin diamantes sueltos', () => {
    for (const s of [1, 2, 3, 99, 12345]) {
      const { mundo, datos } = generar(registro, s), esquirla = registro.num('base:esquirla');
      expect((datos.faros as Vec3[]).every((p) => mundo.get(...p) === registro.num('faros:apagado'))).toBe(true);
      expect(datos.faros).toHaveLength(5);
      expect(mundo.celdas.includes(esquirla)).toBe(false);
      expect(mundo.celdas.filter((b) => b === registro.num('horizonte:oro')).length).toBeGreaterThan(200);
    }
  });
});

it('una partida guardada sobrevive a que cambie el orden de los bloques', () => {
  const armar = (ids: `${string}:${string}`[]) => {
    const r = new Registro();
    ids.forEach((id) => r.bloque({ id, nombre: id, arriba: '#ffffff' }));
    return { r, m: new Mundo(r), inv: new Inventario(r, new Eventos()) };
  };
  const a = armar(['t:uno', 't:dos', 't:viejo']);
  a.m.cambiar(1, 2, 3, a.r.num('t:dos'));
  a.m.cambiar(4, 2, 3, a.r.num('t:viejo'));
  a.inv.sumar(a.r.num('t:dos'), 5);
  const p = JSON.parse(JSON.stringify(empacar(a.r, a.m, a.inv)));

  const b = armar(['t:nuevo', 't:dos', 't:uno'].reverse() as `${string}:${string}`[]);
  desempacar(b.r, b.m, b.inv, p);
  expect(b.m.get(1, 2, 3)).toBe(b.r.num('t:dos'));
  expect(b.m.get(4, 2, 3)).toBe(0);
  expect(b.inv.cuentaDe('t:dos')).toBe(5);
  expect(b.inv.barra[0]).toBe(b.r.num('t:dos'));
});

it('fabricar gasta lo justo y no fabrica si no alcanza', () => {
  const inv = new Inventario(registro, new Eventos()), receta = registro.recetas.find((r) => r.da === 'base:tabla')!;
  inv.sumar(registro.num('base:tronco'), 1);
  expect(inv.fabricar(receta)).toBe(true);
  expect(inv.fabricar(receta)).toBe(false);
  expect([inv.cuentaDe('base:tronco'), inv.cuentaDe('base:tabla')]).toEqual([0, 2]);
});

it('una malla de un bloque suelto tiene seis caras', () => {
  const m = new Mundo(registro);
  m.poner(5, 5, 5, 1);
  m.indexar();
  expect(mallar(m, trozoEn(0, 0)).length).toBe(6 * 4 * BYTES);
});

describe('movimiento', () => {
  const quieto = { lateral: 0, avance: 0, salta: false, corre: false };
  const piso = (id: string) => {
    const m = new Mundo(registro);
    for (let x = 0; x < 20; x++) for (let z = 0; z < 20; z++) m.poner(x, 10, z, registro.num(id));
    return m;
  };
  const caer = (id: string, seg: number, i = quieto) => {
    const j = new Jugador(), m = piso(id);
    j.pos = [10, 20, 10];
    let subio = false;
    for (let k = 0; k < seg * 60; k++) { j.mover(m, registro, i, 1 / 60); subio ||= j.vel[1] > 1; }
    return { j, subio };
  };
  it('cae y se apoya en el piso', () => {
    const { j, subio } = caer('base:musgo', 3);
    expect([j.pos[1], j.enSuelo, subio]).toEqual([11, true, false]);
  });
  it('rebota en la nubita', () => expect(caer('base:nubita', 3).subio).toBe(true));
  it('planear frena la caída', () => {
    const { j } = caer('base:musgo', 2, { ...quieto, salta: true });
    expect(j.planeando).toBe(true);
    expect(j.pos[1]).toBeGreaterThan(15);
  });
});
