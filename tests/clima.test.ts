import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { climas } from '../src/paquetes/clima/climas';
import { Pronostico } from '../src/paquetes/clima/pronostico';
import { elegirBlanco, PARARRAYOS } from '../src/paquetes/clima/rayo';

const registro = crearRegistro(paquetes);

describe('pronóstico', () => {
  it('sólo nombra climas que existen', () => {
    for (const c of Object.values(climas)) for (const id of Object.keys(c.sigue)) expect(climas).toHaveProperty(id);
  });
  it('en una hora pasan todos, respetando qué sigue a qué', () => {
    const p = new Pronostico(crearAzar(3)), vistos = new Set([p.actual]);
    for (let t = 0; t < 3600; t += 0.1) {
      const antes = p.def;
      if (p.avanzar(0.1)) { expect(Object.keys(antes.sigue)).toContain(p.actual); vistos.add(p.actual); }
    }
    expect(vistos.size).toBe(Object.keys(climas).length);
  });
  it('cambia de a poco', () => {
    const p = new Pronostico(crearAzar(1));
    p.cambiar('tormenta', 60);
    p.avanzar(0.1);
    expect(p.ahora.lluvia).toBeLessThan(0.1);
    for (let k = 0; k < 300; k++) p.avanzar(0.1);
    expect(p.ahora.lluvia).toBeGreaterThan(0.95);
  });
  it('elegido a mano cambia en el momento y no se va enseguida', () => {
    const p = new Pronostico(crearAzar(1));
    p.imponer('lluvia');
    expect(p.ahora.lluvia).toBe(climas.lluvia!.lluvia);
    for (let k = 0; k < 6000; k++) expect(p.avanzar(0.1)).toBe(false);
    expect(p.actual).toBe('lluvia');
  });
});

describe('viento', () => {
  const recorre = (y: number, viento: Vec3, salta: boolean, avance = 0) => {
    const m = new Mundo(registro), j = new Jugador();
    for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) m.poner(x, 5, z, 1);
    j.pos = [30, y, 30];
    j.viento = viento;
    for (let k = 0; k < 120; k++) j.mover(m, registro, { lateral: 0, avance, salta, corre: false }, 1 / 60);
    return [j.pos[0] - 30, j.pos[2] - 30] as const;
  };
  it('empuja al planear y no mueve a quien está parado', () => {
    expect(recorre(40, [6, 0, 0], true)[0]).toBeGreaterThan(3);
    expect(Math.abs(recorre(6, [6, 0, 0], false)[0])).toBeLessThan(0.1);
  });
  it('se puede avanzar en contra del más fuerte', () => {
    const maximo = Math.max(...Object.values(climas).map((c) => c.viento));
    expect(recorre(40, [0, 0, maximo], true, 1)[1]).toBeLessThan(0);
  });
});

describe('rayos', () => {
  const plano = () => {
    const m = new Mundo(registro);
    for (let x = 40; x < 120; x++) for (let z = 40; z < 120; z++) m.poner(x, 10, z, 1);
    m.indexar();
    return m;
  };
  const caen = (m: Mundo) => { const azar = crearAzar(5); return Array.from({ length: 200 }, () => elegirBlanco(m, registro.num(PARARRAYOS), [80.5, 11, 80.5], azar)!); };
  const cerca = (p: Vec3) => Math.hypot(p[0] - 80, p[2] - 80) < 3;
  it('buscan a quien está a la intemperie, no a quien tiene techo', () => {
    const m = plano();
    expect(caen(m).some(cerca)).toBe(true);
    m.cambiar(80, 15, 80, 1);
    expect(caen(m).some(cerca)).toBe(false);
  });
  it('un pararrayos los atrae', () => {
    const m = plano();
    m.cambiar(86, 11, 80, registro.num(PARARRAYOS));
    const lista = caen(m);
    expect(lista.some(cerca)).toBe(false);
    expect(lista.some((p) => p[0] === 86 && p[1] === 11 && p[2] === 80)).toBe(true);
  });
  it('no caen si no hay nada abajo', () => {
    expect(elegirBlanco(new Mundo(registro), 1, [80, 20, 80], crearAzar(1))).toBeNull();
  });
});
