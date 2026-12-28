import { describe, expect, it } from 'vitest';
import { encierro } from '../src/motor/encierro';
import { choca } from '../src/motor/fisica';
import { generar } from '../src/motor/generador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { LATIDO } from '../src/paquetes/cofres/botin';
import { botin } from '../src/paquetes/cuevas';
import { Arana } from '../src/paquetes/cuevas/arana';
import { estalactita, estalagmita, FiguraArana, FiguraTriton, ramillete } from '../src/paquetes/cuevas/dibujo';
import { COFRE, CRISTAL, tapar, type Cueva } from '../src/paquetes/cuevas/trazado';
import { Triton } from '../src/paquetes/cuevas/triton';

const registro = crearRegistro(paquetes), sin = crearRegistro(paquetes.filter((p) => !['altura', 'confines', 'ciudades', 'plaza', 'estilos', 'granja', 'cuevas', 'vecindad', 'leyendas', 'liquidos', 'brasas', 'mar', 'supervivencia', 'estructuras', 'dragon'].includes(p.id))), SEMILLAS = [1, 2, 3, 99, 12345], DT = 1 / 60;
const hechos = new Map(SEMILLAS.map((s) => { const g = generar(registro, s); g.mundo.indexar(); return [s, { ...g, cuevas: g.datos.cuevas as Cueva[] }]; }));
const solas = crearRegistro(paquetes.filter((p) => !['altura', 'confines', 'ciudades', 'plaza', 'estilos', 'granja', 'vecindad', 'leyendas', 'liquidos', 'brasas', 'mar', 'supervivencia', 'estructuras', 'dragon'].includes(p.id)));
const medio = ([x, y, z]: Vec3): Vec3 => [x + 0.5, y, z + 0.5];

describe('trazado', () => {
  it('hay varias por mundo, hondas, con cofre, cristales y nidos; siempre una en la isla de inicio', () => {
    for (const [s, { mundo: m, cuevas, islas }] of hechos) {
      expect(cuevas.length, `semilla ${s}`).toBeGreaterThanOrEqual(5);
      expect(Math.hypot(cuevas[0]!.boca[0] - islas[0]!.x, cuevas[0]!.boca[2] - islas[0]!.z)).toBeLessThan(islas[0]!.r);
      let cristales = 0;
      for (const c of cuevas) {
        expect(c.boca[1] - c.cofre[1]).toBeGreaterThanOrEqual(6);
        expect(m.get(...c.cofre)).toBe(registro.num(COFRE));
        expect(encierro(m, [c.cofre[0] + 0.5, c.cofre[1] + 1, c.cofre[2] + 0.5])).toBeGreaterThan(0.35);
        expect(c.nidos.length).toBeGreaterThan(0);
        for (const n of c.nidos) expect(choca(m, ...medio(n), 0.3, 0.55)).toBe(false);
      }
      for (const n of m.celdas) if (n === registro.num(CRISTAL)) cristales++;
      expect(cristales / cuevas.length).toBeGreaterThan(5);
    }
  });
  it('se entra y se sale caminando', () => {
    for (const [s, { mundo: m, cuevas }] of hechos) for (const { ruta, cofre } of cuevas) {
      expect(ruta.at(-1)).toEqual(cofre);
      expect(m.techo[m.columna(ruta[0]![0], ruta[0]![2])], `semilla ${s}`).toBeLessThan(ruta[0]![1]);
      ruta.forEach(([x, y, z], i) => {
        expect(m.solido(x, y - 1, z) && !m.solido(x, y, z) && !m.solido(x, y + 1, z), `semilla ${s}, paso ${i} de ${ruta.length}`).toBe(true);
        const a = ruta[i - 1];
        if (!a) return;
        expect(Math.abs(a[0] - x) + Math.abs(a[2] - z)).toBe(1);
        expect(Math.abs(a[1] - y)).toBeLessThanOrEqual(1);
      });
    }
  });
  it('no tocan faros, gente, ruinas ni corrientes, y al taparlas queda el mundo de siempre', () => {
    for (const s of hechos.keys()) {
      // Los pueblos vecinos, las lagunas y las maravillas eligen su lugar según las cuevas, así que acá se compara sin ellos.
      const { mundo, datos } = generar(solas, s), otro = generar(sin, s), id = (r: typeof registro, n: number) => r.bloques[n]?.id;
      for (const k of ['faros', 'habitantes', 'corrientes']) expect(datos[k]).toEqual(otro.datos[k]);
      for (const { cofre } of datos.ruinas as { cofre: Vec3 }[]) expect(id(solas, mundo.get(...cofre))).toMatch(/^cofres:/);
      tapar(mundo, datos.cuevas as Cueva[]);
      let malas = 0;
      mundo.celdas.forEach((b, i) => { if (id(solas, b) !== id(sin, otro.mundo.celdas[i]!)) malas++; });
      expect(malas).toBe(0);
      expect(mundo.cambios.size).toBe(0);
    }
  });
  it('al taparlas no se toca lo que cambió quien juega', () => {
    const { mundo, datos } = generar(registro, 1), cuevas = datos.cuevas as Cueva[], p = cuevas[0]!.ruta.at(-3)!, tabla = registro.num('base:tabla');
    mundo.indexar();
    mundo.cambiar(...p, tabla);
    tapar(mundo, cuevas);
    expect(mundo.get(...p)).toBe(tabla);
  });
});

it('el botín existe, se repite y hay un solo latido', () => {
  const todo = Array.from({ length: 7 }, (_, i) => botin(registro, 5, i));
  expect(todo).toEqual(Array.from({ length: 7 }, (_, i) => botin(registro, 5, i)));
  for (const [id, k] of todo.flat()) { expect(registro.existe(id)).toBe(true); expect(k).toBeGreaterThan(0); }
  expect(todo.flat().filter(([id]) => id === LATIDO)).toHaveLength(1);
});

it('un techo de casa no es una cueva, y cavar hondo sí', () => {
  const m = new Mundo(registro);
  for (let x = 10; x < 30; x++) for (let z = 10; z < 30; z++) { m.poner(x, 14, z, 1); for (let y = 20; y < 30; y++) m.poner(x, y, z, 1); }
  for (let x = 40; x < 60; x++) for (let z = 10; z < 30; z++) { m.poner(x, 14, z, 1); m.poner(x, 15, z, 1); }
  expect(encierro(m, [20, 12, 20])).toBe(1);
  expect(encierro(m, [50, 12, 20])).toBe(0);
  expect(encierro(m, [20, 35, 20])).toBe(0);
});

describe('araña', () => {
  const sala = () => { const m = new Mundo(registro); for (let x = 5; x < 45; x++) for (let z = 5; z < 45; z++) m.poner(x, 10, z, 1); return m; };
  const correr = (m: Mundo, a: Arana, quien: () => Vec3, seg: number, aSalvo = false) => { const s: string[] = []; for (let k = 0; k < seg * 60; k++) { const x = a.actualizar(m, { pos: quien(), aSalvo }, DT); if (x) s.push(x); } return s; };
  it('avisa antes de saltar, le pega al que se queda quieto y no al que se corre', () => {
    const a = new Arana([20.5, 11, 20.5]);
    expect(correr(sala(), a, () => [20.5, 11, 26.5], 3).slice(0, 4)).toEqual(['despierta', 'avisa', 'salta', 'golpea']);
    const b = new Arana([20.5, 11, 20.5]), pos: Vec3 = [20.5, 11, 26.5];
    let salto = 0;
    const s = correr(sala(), b, () => { if (b.animo === 'avisa' || b.animo === 'salta') pos[0] += 4 * DT; if (b.animo === 'retrocede') salto++; return pos; }, 2.6);
    expect(s).toContain('salta');
    expect(s).not.toContain('golpea');
  });
  it('no sale de su territorio, le teme a la luz y a quien está a salvo no lo ataca', () => {
    const lejos = new Arana([20.5, 11, 20.5]), m = sala();
    expect(correr(m, lejos, () => [20.5, 11, 40], 4)).toEqual([]);
    expect(correr(m, lejos, () => [20.5, 11, 25], 4, true)).toEqual([]);
    const c = new Arana([20.5, 11, 20.5]);
    m.cambiar(20, 11, 24, registro.num('base:lampara'));
    expect(correr(m, c, () => [20.5, 11, 25.5], 4)).toEqual([]);
    expect(c.cuerpo.pos[2]).toBeLessThan(20.5);
  });
  it('perseguida de verdad en las cuevas no queda adentro de la roca', () => {
    const { mundo: m, cuevas } = hechos.get(2)!;
    for (const c of cuevas) for (const n of c.nidos) {
      const a = new Arana(medio(n)), ruta = c.ruta.slice(-14);
      let k = 0;
      correr(m, a, () => medio(ruta[Math.floor(k++ / 40) % ruta.length]!), 9);
      expect(choca(m, ...a.cuerpo.pos, 0.3, 0.5)).toBe(false);
      expect(Math.abs(a.cuerpo.pos[1] - n[1])).toBeLessThan(13);
    }
  });
});

it('el tritón espera, guía hasta el cofre por todas las cuevas y vuelve a empezar', () => {
  for (const { mundo: m, cuevas } of hechos.values()) for (const c of cuevas) {
    const t = new Triton(c.ruta, 3), inicio = [...t.cuerpo.pos];
    for (let k = 0; k < 120; k++) t.actualizar(m, [0, 400, 0], DT);
    expect(Math.hypot(t.cuerpo.pos[0] - inicio[0]!, t.cuerpo.pos[2] - inicio[2]!)).toBeLessThan(0.4);
    let llego = 0, quien = 0;
    for (let k = 0; k < 60 * 60 && !llego; k++) {
      // Quien juega camina por la misma ruta, un poco más lento.
      quien = Math.min(c.ruta.length - 1, quien + DT * 2.5);
      if (t.actualizar(m, medio(c.ruta[Math.floor(quien)]!), DT)) llego++;
    }
    expect(llego).toBe(1);
    for (let k = 0; k < 60; k++) t.actualizar(m, medio(c.cofre), DT);
    expect(Math.hypot(t.cuerpo.pos[0] - c.cofre[0] - 0.5, t.cuerpo.pos[2] - c.cofre[2] - 0.5)).toBeLessThan(1.7);
    t.actualizar(m, [0, 400, 0], DT);
    expect(t.llego).toBe(false);
  }
});

it('los modelos se arman y aguantan los movimientos', () => {
  for (const g of [ramillete(), estalactita(), estalagmita()]) { g.computeBoundingBox(); expect(g.boundingBox!.max.y).toBeLessThan(1.3); expect(g.boundingBox!.min.y).toBeGreaterThan(-0.2); }
  const m = new Mundo(registro);
  for (let x = 5; x < 45; x++) for (let z = 5; z < 45; z++) m.poner(x, 10, z, 1);
  const a = new Arana([20.5, 11, 20.5]), t = new Triton([[20, 11, 20], [21, 11, 20], [22, 11, 20], [23, 11, 20]], 0), f = new FiguraArana(), g = new FiguraTriton();
  for (let k = 0; k < 400; k++) { a.actualizar(m, { pos: [20.5, 11, 25], aSalvo: false }, DT); t.actualizar(m, [22, 11, 20], DT); f.actualizar(a, DT); g.actualizar(t, DT); }
  for (const o of [f.objeto, g.objeto]) { o.updateMatrixWorld(true); o.traverse((x) => expect(x.matrixWorld.elements.every(Number.isFinite)).toBe(true)); }
  f.liberar(); g.liberar();
});
