import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Abeja, Gaviota } from '../src/paquetes/fauna/aire';
import { FiguraAbeja, FiguraConejo, FiguraGallina, FiguraGaviota, FiguraNido, tortilla } from '../src/paquetes/fauna/dibujo';
import { apoyar, hogares } from '../src/paquetes/fauna/lugares';
import { CONEJO, DeTierra, GALLINA, type Visita } from '../src/paquetes/fauna/suelo';

const registro = crearRegistro(paquetes), DT = 1 / 60;
/** Una isla de 20 × 20 con el suelo en y = 11. */
const isla = () => { const m = new Mundo(registro); for (let x = 10; x < 30; x++) for (let z = 10; z < 30; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1); return m; };
const LEJOS: Visita = { pos: [90, 11, 90], agachado: false, rapidez: 0, convida: false };
const d = (a: DeTierra, p: Vec3) => Math.hypot(a.cuerpo.pos[0] - p[0], a.cuerpo.pos[2] - p[2]);

describe('animales de tierra', () => {
  it('pasean sin caerse ni alejarse mucho de su casa, también cuando se asustan', () => {
    for (const e of [GALLINA, CONEJO]) for (let s = 0; s < 4; s++) {
      const m = isla(), azar = crearAzar(s), a = new DeTierra(e, [20, 11, 20], [20, 11, 20], azar);
      let anduvo = 0;
      for (let k = 0; k < 60 * 60; k++) {
        if (k % 900 === 0) a.asustar([20, 11, 20]);
        const [x, , z] = a.cuerpo.pos;
        a.actualizar(m, LEJOS, false, DT);
        anduvo += Math.hypot(a.cuerpo.pos[0] - x, a.cuerpo.pos[2] - z);
        expect(a.cuerpo.pos[1]).toBeGreaterThanOrEqual(11);
      }
      expect(anduvo).toBeGreaterThan(8);
    }
  });
  it('el conejo se escapa de quien está de pie y deja acercarse a quien va agachado', () => {
    const m = isla(), pos: Vec3 = [20, 11, 17], parado = new DeTierra(CONEJO, [20, 11, 20], [20, 11, 20], crearAzar(1)), quieto = new DeTierra(CONEJO, [20, 11, 20], [20, 11, 20], crearAzar(1));
    expect(parado.actualizar(m, { ...LEJOS, pos }, false, DT)).toBe('asusta');
    for (let k = 0; k < 60; k++) parado.actualizar(m, { ...LEJOS, pos }, false, DT);
    expect(d(parado, pos)).toBeGreaterThan(5);
    for (let k = 0; k < 60; k++) expect(quieto.actualizar(m, { ...LEJOS, pos, agachado: true }, false, DT)).toBeNull();
  });
  it('siguen a quien les muestra comida, sin encimarse', () => {
    for (const e of [GALLINA, CONEJO]) {
      const m = isla(), pos: Vec3 = [20, 11, 13], a = new DeTierra(e, [20, 11, 20], [20, 11, 20], crearAzar(2));
      for (let k = 0; k < 60 * 12; k++) a.actualizar(m, { ...LEJOS, pos, convida: true }, false, DT);
      expect(a.animo).toBe('sigue');
      expect(d(a, pos)).toBeLessThan(2);
      expect(d(a, pos)).toBeGreaterThan(0.4);
    }
  });
  it('de noche vuelven a su casa', () => {
    const m = isla(), a = new DeTierra(GALLINA, [26, 11, 26], [20, 11, 20], crearAzar(3));
    for (let k = 0; k < 60 * 15; k++) a.actualizar(m, LEJOS, true, DT);
    expect([a.animo, d(a, [20, 11, 20]) < 2]).toEqual(['duerme', true]);
  });
});

it('la gaviota da vueltas, se posa donde le dicen y se va si alguien se acerca', () => {
  const g = new Gaviota([60, 30, 20], [20, 28, 20], 20, () => [20, 11, 20], crearAzar(4)), quien: Vec3 = [90, 11, 90];
  let k = 0;
  while (g.animo !== 'posada' && k++ < 60 * 120) { g.actualizar(quien, DT); expect(Math.hypot(g.pos[0] - 20, g.pos[2] - 20)).toBeLessThan(60); }
  expect(g.pos).toEqual([20, 11, 20]);
  expect(g.actualizar([21, 11, 20], DT)).toBe('asusta');
  for (let i = 0; i < 180; i++) g.actualizar([21, 11, 20], DT);
  expect(g.pos[1]).toBeGreaterThan(13);
});

it('la abeja anda entre las flores', () => {
  const a = new Abeja([20, 13, 20], crearAzar(5)), flores: Vec3[] = [[20, 11, 20], [24, 11, 22]], visitadas = new Set<number>();
  for (let k = 0; k < 60 * 60; k++) { a.actualizar(flores, DT); flores.forEach((f, i) => { if (Math.hypot(a.pos[0] - f[0] - 0.5, a.pos[1] - f[1] - 0.7, a.pos[2] - f[2] - 0.5) < 0.6) visitadas.add(i); }); }
  expect(visitadas.size).toBe(2);
});

describe('hogares', () => {
  const mundos = [1, 2, 3, 99].map((s) => { const g = generar(registro, s); g.mundo.indexar(); return { ...g, s, casas: hogares(g.mundo, registro, g.islas, s) }; });
  it('siempre hay gallinas y conejos en la isla de inicio, y no cambian de lugar', () => {
    for (const { mundo, islas, s, casas } of mundos) {
      const c = islas.findIndex((i) => i.tipo === 'central');
      expect(casas.map((h) => h.id)).toEqual(expect.arrayContaining([`gallinas-${c}`, `conejos-${c}`]));
      expect(hogares(mundo, registro, islas, s)).toEqual(casas);
      expect(new Set(casas.map((h) => h.id)).size).toBe(casas.length);
    }
  });
  it('están sobre el suelo, y el nido baja si cavan debajo', () => {
    for (const { mundo: m, casas } of mundos) for (const { pos } of casas) expect(apoyar(m, pos)).toEqual(pos);
    const m = isla();
    m.poner(20, 10, 20, 0);
    expect(apoyar(m, [20.5, 11, 20.5])).toEqual([20.5, 10, 20.5]);
    for (const y of [9, 8]) m.poner(20, y, 20, 0);
    expect(apoyar(m, [20.5, 11, 20.5])).toBeNull();
  });
});

it('todos los modelos se arman, se animan y son livianos', () => {
  const m = isla(), t = new DeTierra(GALLINA, [20, 11, 20], [20, 11, 20]), g = new Gaviota([20, 20, 20], [20, 20, 20], 10, () => null), nido = new FiguraNido();
  const f = [0, 1, 2, 3].map((k) => new FiguraGallina(k)), c = [0, 1, 2].map((k) => new FiguraConejo(k)), v = new FiguraGaviota(), a = new FiguraAbeja();
  t.asustar([19, 11, 19]);
  for (let k = 0; k < 90; k++) { t.actualizar(m, LEJOS, false, DT); g.actualizar([90, 0, 90], DT); for (const x of [...f, ...c]) x.actualizar(t, DT); v.actualizar(g, DT); a.actualizar(new Abeja([1, 1, 1]), DT); }
  nido.mostrar(2);
  for (const x of [...f, ...c, v, a, nido]) {
    let n = 0;
    x.objeto.traverse((o) => { if ('geometry' in o) { const p = (o as unknown as { geometry: { getAttribute(s: string): { count: number; array: ArrayLike<number> } } }).geometry.getAttribute('position'); n += p.count / 3; expect(Array.from(p.array).every(Number.isFinite)).toBe(true); } });
    expect(n).toBeLessThan(9000);
  }
  expect(tortilla().getAttribute('position').count).toBeGreaterThan(100);
});

describe('la gallina y el conejo', () => {
  const vida = (animo: string, mas = {}) => ({ animo, fase: 0, cuerpo: { pos: [0, 0, 0], vel: [0, 0, 0], rumbo: 0 }, ...mas }) as unknown as DeTierra;
  const caja = (o: THREE.Object3D) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o, true); };
  const parpados = (f: FiguraGallina | FiguraConejo) => (f as unknown as { parpados: THREE.Mesh }).parpados;
  const correr = (f: FiguraGallina | FiguraConejo, v: DeTierra, seg: number, cada?: () => void) => { f.aparecer(); for (let t = 0; t < seg; t += DT) { f.actualizar(v, DT); cada?.(); } };
  it('apoyan las patas en el suelo, sin flotar ni hundirse', () => {
    for (const f of [0, 1, 2, 3].map((k) => new FiguraGallina(k)).concat([0, 1, 2].map((k) => new FiguraConejo(k)) as never[])) {
      correr(f, vida('pasea'), 1);
      expect(Math.abs(caja(f.objeto).min.y), f.objeto.name).toBeLessThan(0.015);
    }
  });
  it('las cuatro patas del conejo tocan, no sólo las de adelante', () => {
    const f = new FiguraConejo(0);
    correr(f, vida('pasea'), 1);
    for (const p of [f['atras'], f['adelante']]) expect(Math.abs(caja(p).min.y)).toBeLessThan(0.015);
  });
  it('el pico de la gallina llega hasta la comida, sin enterrarse', () => {
    for (const k of [0, 3]) {
      const f = new FiguraGallina(k), y: number[] = [];
      correr(f, vida('come'), 9, () => y.push(caja(f['cabeza']).min.y));
      expect(Math.min(...y)).toBeLessThan(0.05);
      expect(Math.min(...y)).toBeGreaterThan(-0.03);
    }
  });
  it('pestañean de a ratos, y duermen con los ojos cerrados y echados', () => {
    for (const f of [new FiguraGallina(1), new FiguraConejo(1)]) {
      let cerrados = 0, n = 0;
      correr(f, vida('pasea'), 15, () => { n++; if (parpados(f).visible) cerrados++; });
      expect(cerrados).toBeGreaterThan(0);
      expect(cerrados / n).toBeLessThan(0.1);
      const alto = caja(f.objeto).max.y;
      correr(f, vida('duerme'), 2);
      expect(parpados(f).visible).toBe(true);
      expect(caja(f.objeto).max.y).toBeLessThan(alto);
      expect(caja(f.objeto).min.y).toBeGreaterThan(-0.04);
    }
  });
});

it('se puede sacar sin romper el resto', () => {
  expect(crearRegistro(paquetes.filter((p) => !['granja', 'fauna', 'cocina', 'corral'].includes(p.id))).existe('fauna:huevo')).toBe(false);
});
