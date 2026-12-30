import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Montana } from '../src/paquetes/altura/lugares';
import { Dragon, OYE, PATAS, VIDA, type Modo, type Suceso } from '../src/paquetes/dragon/dragon';
import { alistar, FiguraDragon, PIELES } from '../src/paquetes/dragon/figura';
import { botin, elegir, ESCAMA, ESCUDO, nuevo, PETO, rumboA, vencer, vidaDe, vive, VUELVE } from '../src/paquetes/dragon/reglas';

const registro = crearRegistro(paquetes), llano = () => 10;
/** Deja pasar el tiempo y anota lo que hizo. */
function correr(d: Dragon, seg: number, pos: Vec3 = [0, 10, 0], agachado = false): { sucesos: Suceso[]; modos: Set<Modo>; lejos: number } {
  const sucesos: Suceso[] = [], modos = new Set<Modo>();
  let lejos = 0;
  for (let t = 0; t < seg; t += 0.05) { const s = d.actualizar(0.05, { pos, agachado }); if (s) sucesos.push(s); modos.add(d.modo); lejos = Math.max(lejos, Math.hypot(d.pos[0] - pos[0], d.pos[2] - pos[2])); expect(d.pos.every(Number.isFinite)).toBe(true); }
  return { sucesos, modos, lejos };
}

describe('cómo pelea', () => {
  it('sigue dormido con alguien lejos o agachado, y se despierta con alguien de pie', () => {
    const cerca: Vec3 = [OYE - 2, 10, 0];
    expect(correr(new Dragon([0, 10, 0], llano), 5, [OYE + 3, 10, 0]).sucesos).toEqual([]);
    expect(correr(new Dragon([0, 10, 0], llano), 5, cerca, true).sucesos).toEqual([]);
    expect(correr(new Dragon([0, 10, 0], llano), 1, cerca).sucesos[0]).toBe('despierta');
  });
  it('avisa antes de cada ataque, alterna fuego y embestida, y baja a descansar', () => {
    const d = new Dragon([0, 10, 0], llano);
    d.salir([40, 28, 0]);
    const { sucesos, modos, lejos } = correr(d, 60), clave = sucesos.filter((s) => s === 'ruge' || s === 'sopla' || s === 'choca' || s === 'aterriza');
    expect(clave.slice(0, 5)).toEqual(['ruge', 'sopla', 'ruge', 'choca', 'aterriza']);
    expect([...modos]).toEqual(expect.arrayContaining(['ronda', 'avisa', 'sopla', 'embiste', 'baja', 'cansado']));
    expect(lejos).toBeLessThan(45);
  });
  it('quien se corre a tiempo no recibe la embestida', () => {
    const d = new Dragon([0, 10, 0], llano), p: Vec3 = [0, 10, 0], sucesos: Suceso[] = [];
    d.salir([30, 24, 0]);
    for (let t = 0; t < 40; t += 0.05) { if (d.modo === 'embiste') p[2] += 6 * 0.05; const s = d.actualizar(0.05, { pos: p }); if (s) sucesos.push(s); }
    expect(sucesos).toContain('aterriza');
    expect(sucesos).not.toContain('choca');
  });
  it('en el piso queda al alcance, y muerde sólo al que tiene enfrente', () => {
    const llegar = () => { const d = new Dragon([0, 10, 0], llano); d.salir([30, 24, 0]); for (let t = 0; t < 60 && d.modo !== 'cansado'; t += 0.05) d.actualizar(0.05, { pos: [0, 10, 0] }); return d; };
    const d = llegar();
    expect(d.modo).toBe('cansado');
    expect(d.pos[1]).toBeCloseTo(10 + PATAS);
    expect(Math.hypot(d.pos[0], d.pos[2])).toBeLessThan(6);
    const al = (x: Dragon, a: number): Vec3 => [x.pos[0] + Math.sin(x.rumbo + a) * 3, 10, x.pos[2] + Math.cos(x.rumbo + a) * 3];
    expect(correr(d, 1.5, al(d, 0)).sucesos).toContain('muerde');
    const otro = llegar();
    expect(correr(otro, 1.5, al(otro, Math.PI)).sucesos).not.toContain('muerde');
  });
  it('el frío lo baja del aire, dormido duele el doble, y sin vida cae', () => {
    const d = new Dragon([0, 10, 0], llano);
    d.golpear(5);
    expect(d.vida).toBe(VIDA - 10);
    expect(d.modo).toBe('ronda');
    d.salir([8, 18, 0]);
    d.golpear(0, 3);
    expect(correr(d, 4).sucesos).toContain('aterriza');
    expect(d.golpear(999)).toBe(true);
    correr(d, 4);
    expect(d.modo).toBe('muere');
    expect(d.golpear(5)).toBe(false);
  });
  it('sin piso cerca no se cae al vacío, y al irse vuelve a dormir a su cumbre', () => {
    const d = new Dragon([60, 30, 0], () => null);
    d.salir([20, 24, 0]);
    correr(d, 40);
    expect(d.pos[1]).toBeGreaterThan(8);
    d.irse();
    expect(correr(d, 60).sucesos.at(-1)).toBe('llega');
    expect(d.modo).toBe('duerme');
    expect(d.pos).toEqual([60, 30 + PATAS, 0]);
  });
});

describe('las reglas', () => {
  it('vencido deja la cumbre vacía unos días, y el que viene aguanta más', () => {
    const g = nuevo(3);
    expect(vive(g)).toBe(true);
    vencer(g);
    expect(vive(g)).toBe(false);
    g.dia += VUELVE;
    expect(vive(g)).toBe(true);
    expect(g.proximo).toBeGreaterThan(g.vuelve);
    expect(vidaDe(1)).toBeGreaterThan(vidaDe(0));
    expect(vidaDe(9)).toBe(vidaDe(4));
  });
  it('el botín existe, los diamantes son pocos, y la primera vez alcanza para el escudo y el peto', () => {
    for (const v of [0, 1, 5]) { const b = botin(v, crearAzar(4)); for (const [id] of b) expect(registro.existe(id), id).toBe(true); expect(b.find(([id]) => id === 'base:esquirla')![1]).toBeLessThanOrEqual(3); }
    const pide = [ESCUDO, PETO].map((id) => registro.recetas.find((x) => x.da === id)!.pide[ESCAMA]!);
    expect(botin(0).find(([id]) => id === ESCAMA)![1]).toBeGreaterThanOrEqual(pide[0]! + pide[1]!);
  });
  it('dice para qué lado queda', () => { expect([rumboA(0, -1), rumboA(1, 0), rumboA(0, 1), rumboA(-1, 0), rumboA(-1, -1)]).toEqual(['norte', 'este', 'sur', 'oeste', 'noroeste']); });
  it('elige la cumbre más alta sin nada construido, y hay una con lugar en cada mundo', () => {
    for (const s of [7]) {
      const { mundo, datos } = generar(registro, s), montes = datos.montes as Montana[], m = elegir(montes, () => false)!;
      expect(m, `${s}`).toBeDefined();
      expect(montes.every((x) => x.cima[1] <= m.cima[1])).toBe(true);
      expect(mundo.solido(m.cima[0], m.cima[1] - 1, m.cima[2])).toBe(true);
      expect(elegir(montes, (x) => x === m)?.id).not.toBe(m.id);
    }
  });
});

it('se arma de a una pieza por vez, y después aparece sin armar nada', () => {
  let n = 0;
  while (!alistar(PIELES[3], true)) expect(++n).toBeLessThan(40);
  expect(n).toBeGreaterThan(15);
  const t = performance.now(), f = new FiguraDragon(PIELES[3], true);
  expect(performance.now() - t).toBeLessThan(40);
  f.liberar();
  expect(alistar(PIELES[3], true)).toBe(true);
});
it('posado cierra las alas, y volando las abre; las dos son un espejo', () => {
  const f = new FiguraDragon(), d = new Dragon([0, 10, 0], llano), alto = () => { f.objeto.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(f.objeto, true); return c.getSize(new THREE.Vector3()).x; };
  const pasar = (modo: typeof d.modo) => { d.modo = modo; for (let i = 0; i < 60; i++) f.actualizar(d, 0.05); return alto(); };
  const abierto = pasar('ronda'), cerrado = pasar('cansado');
  expect(abierto).toBeGreaterThan(8);
  expect(cerrado).toBeLessThan(4);
  const caja = new THREE.Box3().setFromObject(f.objeto, true);
  expect(Math.abs(caja.max.x + caja.min.x)).toBeLessThan(0.5);
  f.liberar();
});
it('la figura sigue al dragón en todo lo que hace', () => {
  const f = new FiguraDragon(), d = new Dragon([0, 10, 0], llano);
  for (const modo of ['duerme', 'ronda', 'avisa', 'sopla', 'embiste', 'baja', 'cansado', 'seVa', 'muere'] as const) {
    d.modo = modo;
    for (let i = 0; i < 20; i++) f.actualizar(d, 0.05);
    f.objeto.updateMatrixWorld(true);
    f.objeto.traverse((o) => expect(o.matrixWorld.elements.every(Number.isFinite), modo).toBe(true));
  }
  f.liberar();
});
