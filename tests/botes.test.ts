import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Bote, CUPO, cuanto, orilla, REMA, superficie } from '../src/paquetes/botes/bote';
import { guardarEn, sacarDe } from '../src/paquetes/botes/carga';
import { forma, maqueta } from '../src/paquetes/botes/dibujo';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 60;
const AGUA = n('liquidos:agua'), CANAL = n('liquidos:canal'), CERRADA = n('liquidos:compuerta'), ABIERTA = n('liquidos:compuerta-abierta'), MUSGO = n('base:musgo');
/** Suelo hasta y = 10, una laguna de 10 × 9 a ras del piso, y un canal que sale de ella hacia +x y después dobla hacia +z. */
const lugar = (poner?: (m: Mundo) => void) => {
  const m = new Mundo(registro);
  for (let x = 10; x < 80; x++) for (let z = 10; z < 60; z++) for (let y = 7; y <= 10; y++) m.poner(x, y, z, MUSGO);
  for (let x = 20; x < 30; x++) for (let z = 20; z < 29; z++) m.poner(x, 10, z, AGUA);
  for (let x = 30; x <= 45; x++) m.poner(x, 10, 24, CANAL);
  for (let z = 25; z <= 40; z++) m.poner(45, 10, z, CANAL);
  poner?.(m);
  m.indexar();
  const c = new Canales(m);
  c.asentar();
  return { m, c };
};
const NADA: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
const abordar = (pos: Vec3, yaw = Math.PI / 2) => { const b = new Bote(pos, yaw), j = new Jugador(); j.yaw = yaw; b.subir(j); return { b, j }; };
const remar = (m: Mundo, j: Jugador, seg: number, i: Partial<Intencion> = { avance: 1 }) => { for (let k = 0; k < seg * 60; k++) j.mover(m, registro, { ...NADA, ...i }, DT); };
const solo = (m: Mundo, b: Bote, seg: number) => { for (let k = 0; k < seg * 60; k++) b.esperar(m, DT); };

describe('en la laguna', () => {
  it('flota, avanza hacia donde se mira y frena en la orilla sin subirse', () => {
    const { m } = lugar(), { b, j } = abordar([22, 10.9, 22]);
    remar(m, j, 1.5);
    expect(b.pos[0]).toBeGreaterThan(24);
    expect(Math.abs(b.pos[1] - 10.88)).toBeLessThan(0.02);
    remar(m, j, 6);
    expect(b.pos[0]).toBeGreaterThan(29);
    expect(b.pos[0]).toBeLessThan(29.3);
    for (const yaw of [0, 1, 2.5, 4, 5.5]) { j.yaw = yaw; remar(m, j, 5); expect(superficie(m, ...b.pos), String(yaw)).not.toBeNull(); }
    expect(j.pos).toEqual(b.puesto);
    expect(j.mojado).toBeNull();
  });
  it('la proa sigue al movimiento, y hacia atrás no se da vuelta', () => {
    const { m } = lugar(), { b, j } = abordar([25, 10.9, 24], 0);
    remar(m, j, 1, { avance: -1 });
    expect(b.pos[2]).toBeGreaterThan(24.5);
    expect(Math.abs(b.rumbo)).toBeLessThan(0.05);
    j.yaw = Math.PI / 2;
    remar(m, j, 1.2);
    expect(Math.sin(b.rumbo)).toBeGreaterThan(0.9);
  });
  it('sin nadie se queda quieto, y dos no se enciman', () => {
    const { m } = lugar(), otro = new Bote([26, 10.88, 24.5], 0, { 'base:tabla': 5 }), { b, j } = abordar([22, 10.88, 24.5]);
    solo(m, otro, 5);
    expect(otro.pos[0]).toBe(26);
    b.otros = () => [b, otro];
    remar(m, j, 5);
    expect(b.pos[0]).toBeLessThan(24.4);
    j.yaw = -Math.PI / 2;
    remar(m, j, 1);
    expect(b.pos[0]).toBeLessThan(23.5);
  });
  it('no navega en lava, ni bajo un techo bajo, ni sin agua: ahí cae hasta el fondo', () => {
    const { m } = lugar((w) => { w.poner(60, 10, 50, n('liquidos:lava')); w.poner(24, 11, 24, MUSGO); w.poner(24, 12, 26, MUSGO); });
    expect(superficie(m, 60.5, 10.9, 50.5)).toBeNull();
    expect(superficie(m, 24.5, 10.9, 24.5)).toBeNull();
    expect(superficie(m, 24.5, 10.9, 26.5)).not.toBeNull();
    expect(superficie(m, 24.5, 10.9, 26.5, true)).toBeNull();
    const b = new Bote([26, 10.88, 24], 0);
    for (let x = 20; x < 30; x++) for (let z = 20; z < 29; z++) m.cambiar(x, 10, z, 0);
    solo(m, b, 3);
    expect(b.flota).toBe(false);
    expect(b.pos[1]).toBeCloseTo(10.16, 1);
  });
});

describe('en los canales', () => {
  it('entra desde la laguna aunque no esté justo enfrente, va por el medio y dobla', () => {
    const { m } = lugar(), { b, j } = abordar([27, 10.88, 24.2]);
    remar(m, j, 4);
    expect(b.pos[0]).toBeGreaterThan(33);
    expect(b.pos[2]).toBeCloseTo(24.5, 2);
    expect(b.enCanal).toBe(true);
    remar(m, j, 6);
    expect(b.pos[0]).toBeCloseTo(45.5, 1);
    j.yaw = Math.PI;
    remar(m, j, 3);
    expect(b.pos[2]).toBeGreaterThan(30);
    expect(b.pos[0]).toBeCloseTo(45.5, 2);
  });
  it('contra la corriente también se puede, más despacio, y se vuelve a la laguna', () => {
    const { m } = lugar(), ir = abordar([31, 10.76, 24.5]), volver = abordar([44, 10.76, 24.5], -Math.PI / 2);
    remar(m, ir.j, 3); remar(m, volver.j, 3);
    expect(ir.b.pos[0] - 31).toBeGreaterThan(44 - volver.b.pos[0] + 2);
    expect(44 - volver.b.pos[0]).toBeGreaterThan(REMA);
    remar(m, volver.j, 6);
    expect(volver.b.pos[0]).toBeLessThan(28);
  });
  it('cargado baja solo hasta el final, y vacío se queda', () => {
    const { m } = lugar(), con = new Bote([32.5, 10.76, 24.5], 0, { 'base:tabla': 1 }), sin = new Bote([32.5, 10.76, 24.5], 0);
    solo(m, con, 60); solo(m, sin, 10);
    expect(con.pos[0]).toBeCloseTo(45.5, 1);
    expect(con.pos[2]).toBeCloseTo(40.5, 1);
    expect(sin.pos[0]).toBe(32.5);
  });
  it('una compuerta cerrada lo frena, y abierta lo deja seguir', () => {
    const { m, c } = lugar((w) => w.poner(38, 10, 24, CERRADA)), b = new Bote([32.5, 10.76, 24.5], 0, { 'base:tabla': 1 });
    solo(m, b, 20);
    expect(b.pos[0]).toBeCloseTo(37.5, 1);
    m.cambiar(38, 10, 24, ABIERTA);
    for (let k = 0; k < 60 * 20; k++) { c.actualizar(DT); m.alterados.clear(); b.esperar(m, DT); }
    expect(b.pos[0]).toBeGreaterThan(43);
  });
  it('si se seca, queda apoyado adentro del canal', () => {
    const { m } = lugar(), b = new Bote([35.5, 10.76, 24.5], 0);
    m.cauces.clear();
    solo(m, b, 2);
    expect(b.flota).toBe(false);
    expect(b.pos[1]).toBeCloseTo(10.46, 2);
  });
});

it('al bajar se queda parado en la orilla, y lejos de todo, en el agua', () => {
  const { m } = lugar(), p = orilla(m, [29.2, 10.88, 26.5], Math.PI / 2);
  expect(p[1]).toBe(11);
  expect(p[0]).toBeGreaterThan(30);
  const agua = orilla(m, [25, 10.88, 24.5], 0);
  expect(m.liquido(Math.floor(agua[0]), Math.floor(agua[1]), Math.floor(agua[2]))).toBeDefined();
  // Desde un canal enterrado, a los costados hay piso.
  expect(orilla(m, [36.5, 10.76, 24.5], 0)[1]).toBe(11);
});

it('la carga pasa entera de un lado al otro y respeta el lugar', () => {
  const inventario = new Inventario(registro, { emitir() {} } as never), j = { inventario, registro } as unknown as Juego, c = {};
  inventario.sumar(n('base:tabla'), CUPO + 50);
  guardarEn(j, c, 'base:tabla');
  expect([cuanto(c), inventario.cuentaDe('base:tabla')]).toEqual([CUPO, 50]);
  guardarEn(j, c, 'base:tabla');
  expect([cuanto(c), inventario.cuentaDe('base:tabla')]).toEqual([CUPO, 50]);
  sacarDe(j, c, 'base:tabla'); sacarDe(j, c, 'base:tabla');
  expect([cuanto(c), inventario.cuentaDe('base:tabla')]).toEqual([0, CUPO + 50]);
});

it('es liviano, y abajo del borde entra en un canal', () => {
  const g = forma('cuerpo'), p = g.getAttribute('position');
  expect(p.count + forma('cajon').getAttribute('position').count).toBeLessThan(9000);
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.2) expect(Math.abs(p.getX(i))).toBeLessThan(0.37);
  maqueta().computeBoundingBox();
});
