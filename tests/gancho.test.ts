import { describe, expect, it } from 'vitest';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { danoPorCaida } from '../src/motor/salud';
import { generar } from '../src/motor/generador';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { botin, ENGRANAJE } from '../src/paquetes/cofres/botin';
import { ALCANCE, apuntar, Tiro, type Suceso } from '../src/paquetes/gancho/tiro';

const registro = crearRegistro(paquetes);
const armar = (pos: Vec3, a: Vec3) => {
  const m = new Mundo(registro), j = new Jugador(), t = new Tiro(), pasos: Suceso[] = [];
  for (let x = 0; x < 60; x++) for (let z = 0; z < 20; z++) m.poner(x, 10, z, 1);
  let golpe = 0;
  j.pos = [...pos];
  j.alPisar = (_, c) => { golpe = Math.max(golpe, c); };
  const o = j.ojos, d = a.map((v, i) => v - o[i]!) as Vec3;
  j.yaw = Math.atan2(d[0], -d[2]); j.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  const correr = (seg: number, salta = false, avance = 0, dt = 1 / 60) => {
    for (let k = 0; k < seg / dt; k++) { j.mover(m, registro, { lateral: 0, avance, salta, corre: false }, dt); const s = t.actualizar(m, j, salta, dt); if (s) pasos.push(s); }
  };
  return { m, j, t, pasos, correr, golpe: () => golpe };
};
const pared = (m: Mundo, alto: number) => { for (let y = 11; y <= alto; y++) for (let z = 0; z < 20; z++) for (let x = 20; x < 24; x++) m.poner(x, y, z, 1); };

describe('gancho', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) it(`apuntando al borde de una pared, te sube encima (a ${Math.round(1 / dt)} cuadros)`, () => {
    const { m, j, t, pasos, correr } = armar([8.5, 11, 10.5], [20, 20.5, 10.5]);
    pared(m, 20);
    expect(t.lanzar(m, j)).toBe(true);
    correr(3, false, 0, dt);
    expect(pasos).toEqual(['clava', 'llega']);
    expect(j.pos[1]).toBe(21);
    expect(t.estado).toBe('libre');
  });
  it('al aire o más allá del alcance vuelve vacío y no mueve a nadie', () => {
    const { m, j, t, pasos, correr } = armar([8.5, 11, 10.5], [40, 12.5, 10.5]);
    correr(0.2);
    for (let y = 11; y < 16; y++) for (let z = 0; z < 20; z++) m.poner(9 + ALCANCE + 2, y, z, 1);
    expect(apuntar(m, j.ojos, j.mirada)).toBeNull();
    t.lanzar(m, j);
    correr(2);
    expect(pasos).toEqual(['erra']);
    expect(j.pos[0]).toBeCloseTo(8.5);
  });
  it('salta y se suelta con el impulso, pero no por venir con Espacio apretado', () => {
    const { m, j, t, pasos, correr } = armar([8.5, 11, 10.5], [20, 20.5, 10.5]);
    pared(m, 24);
    correr(0.1, true);
    t.lanzar(m, j);
    correr(0.5, true);
    expect(pasos).toEqual(['clava']);
    correr(0.02, false); correr(0.02, true);
    expect(pasos).toEqual(['clava', 'suelta']);
    expect(j.vel[0]).toBeGreaterThan(5);
  });
  it('frena una caída larga y llega al suelo sin lastimar', () => {
    const { m, j, t, pasos, correr, golpe } = armar([8.5, 32, 10.5], [16, 11, 10.5]);
    j.vel = [0, -30, 0];
    t.lanzar(m, j);
    correr(4);
    expect(pasos).toEqual(['clava', 'llega']);
    expect(j.enSuelo).toBe(true);
    expect(danoPorCaida(golpe())).toBe(0);
  });
  it('se suelta si rompen el bloque o si algo se cruza', () => {
    const a = armar([8.5, 11, 10.5], [20, 20.5, 10.5]);
    pared(a.m, 24);
    a.t.lanzar(a.m, a.j);
    a.correr(0.35);
    a.m.poner(...a.t.celda!, 0);
    a.correr(0.1);
    expect(a.pasos).toEqual(['clava', 'suelta']);
    const b = armar([8.5, 11, 10.5], [20, 20.5, 10.5]);
    pared(b.m, 24);
    b.t.lanzar(b.m, b.j);
    b.correr(0.2);
    for (let y = 11; y < 40; y++) for (let z = 0; z < 20; z++) b.m.poner(15, y, z, 1);
    b.correr(3);
    expect(b.t.estado).toBe('libre');
    expect(b.j.pos[0]).toBeLessThan(15);
  });
  it('no sale contra algo pegado ni dos veces a la vez', () => {
    const { m, j, t } = armar([18.5, 11, 10.5], [20, 12.5, 10.5]);
    pared(m, 24);
    expect(t.lanzar(m, j)).toBe(false);
    j.pos[0] = 8.5;
    expect([t.lanzar(m, j), t.lanzar(m, j)]).toEqual([true, false]);
  });
});

it('en todo mundo hay engranajes para el gancho y para algún respiradero', () => {
  const pide = registro.recetas.find((r) => r.da === 'gancho:gancho')!.pide[ENGRANAJE]!;
  for (const s of [1, 2, 3, 99, 12345]) {
    const total = (generar(registro, s).datos.ruinas as { antiguo: boolean }[]).flatMap((c, i) => botin(registro, s, i, c.antiguo)).filter(([id]) => id === ENGRANAJE).reduce((n, x) => n + x[1], 0);
    expect(total).toBeGreaterThanOrEqual(pide + 3);
  }
});
