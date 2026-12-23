import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { Caidos } from '../src/motor/caidos';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Albor } from '../src/paquetes/criaturas/albor';
import { Andante } from '../src/paquetes/criaturas/andante';
import { FiguraAlbor, FiguraPizpa, FiguraTopon } from '../src/paquetes/criaturas/dibujo';
import { LLEVA, Pizpa } from '../src/paquetes/criaturas/pizpa';
import { Topon, VIDA } from '../src/paquetes/criaturas/topon';

const registro = crearRegistro(paquetes), DT = 1 / 60;
/** Una isla cuadrada de 30 × 30 con el suelo en y = 11. */
const isla = () => { const m = new Mundo(registro); for (let x = 10; x < 40; x++) for (let z = 10; z < 40; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1); return m; };
const pared = (m: Mundo, z: number) => { for (let x = 10; x < 40; x++) for (let y = 11; y < 15; y++) m.poner(x, y, z, 1); };
const adentro = ([x, y, z]: Vec3) => y > 10 && x > 9.5 && x < 40.5 && z > 9.5 && z < 40.5;

describe('andante', () => {
  it('sube un escalón, no sube dos y no se cae si cuida el borde', () => {
    const m = isla();
    for (let x = 10; x < 40; x++) for (let z = 25; z < 40; z++) m.poner(x, 11, z, 1);
    const a = new Andante([25, 11, 20], 0.4, 0.9);
    for (let k = 0; k < 900; k++) a.andar(m, 0, 1, 4, DT, true);
    expect(a.pos[1]).toBe(12);
    expect(a.pos[2]).toBeGreaterThan(38);
    expect(a.enSuelo).toBe(true);
    pared(m, 30);
    a.pos[2] = 27;
    for (let k = 0; k < 200; k++) a.andar(m, 0, 1, 4, DT, true);
    expect(a.pos[2]).toBeLessThan(30);
  });
});

describe('topón', () => {
  const correr = (m: Mundo, t: Topon, presa: { pos: Vec3; aSalvo: boolean }, seg: number, esquiva?: (animo: string) => void) => {
    const s: string[] = [];
    for (let k = 0; k < seg * 60; k++) { const x = t.actualizar(m, presa, DT); if (x) s.push(x); esquiva?.(t.animo); if (x === 'cae' || x === 'seVa') break; }
    return s;
  };
  it('avisa antes de embestir y golpea a quien se queda quieto', () => {
    const s = correr(isla(), new Topon([25, 11, 18], crearAzar(1)), { pos: [25, 11, 26], aSalvo: false }, 4);
    expect(s.slice(0, 3)).toEqual(['avisa', 'embiste', 'golpea']);
  });
  it('si lo esquivan contra una pared queda aturdido y ahí duele el doble', () => {
    const m = isla(), t = new Topon([25, 11, 18], crearAzar(1)), presa = { pos: [25, 11, 26] as Vec3, aSalvo: false };
    pared(m, 28);
    const s = correr(m, t, presa, 3, (a) => { if (a === 'embiste') presa.pos = [31, 11, 24]; });
    expect(s).toEqual(['avisa', 'embiste', 'choca']);
    expect(t.choco).toBe(true);
    t.golpear(1, [0, 0, 1], 1, 0);
    expect(t.vida).toBe(VIDA - 2);
  });
  it('en diagonal también choca, y un escalón de un bloque lo sube', () => {
    for (const alto of [1, 2]) {
      const m = isla(), t = new Topon([18, 11, 20], crearAzar(1)), presa = { pos: [23.5, 11, 25.5] as Vec3, aSalvo: false };
      for (let x = 10; x < 40; x++) for (let y = 11; y < 11 + alto; y++) m.poner(x, y, 27, 1);
      const s = correr(m, t, presa, 3.2, (a) => { if (a === 'embiste') presa.pos = [35, 11, 15]; });
      expect(s.includes('choca'), `pared de ${alto}`).toBe(alto === 2);
    }
  });
  it('si lo esquivan en un borde, se cae', () => {
    const m = isla(), t = new Topon([25, 11, 30], crearAzar(1)), presa = { pos: [25, 11, 38] as Vec3, aSalvo: false };
    const s = correr(m, t, presa, 8, (a) => { if (a === 'embiste') presa.pos = [33, 11, 36]; });
    expect(s).toEqual(['avisa', 'embiste', 'cae']);
  });
  it('no ataca a quien está a salvo ni a través de una pared, y la luz lo espanta', () => {
    expect(correr(isla(), new Topon([25, 11, 18], crearAzar(1)), { pos: [25, 11, 26], aSalvo: true }, 6)).toEqual([]);
    const m = isla();
    pared(m, 22);
    expect(correr(m, new Topon([25, 11, 18], crearAzar(1)), { pos: [25, 11, 26], aSalvo: false }, 3)).toEqual([]);
    const l = isla(), t = new Topon([25, 11, 20], crearAzar(1));
    l.poner(25, 11, 23, registro.num('base:lampara'));
    l.indexar();
    correr(l, t, { pos: [25, 11, 24], aSalvo: false }, 8);
    expect(l.luzFuerte(t.centro, -1)).toBeNull();
  });
});

describe('pizpa', () => {
  const robar = (k = 10) => {
    const m = isla(), c = new Caidos();
    c.soltar(1, k, [25, 11, 25]);
    for (let i = 0; i < 60; i++) c.actualizar(m, [80, 11, 80], DT, () => {});
    return { m, c, p: new Pizpa([38, 20, 30], [...c.lista][0]!, crearAzar(3)) };
  };
  const total = (c: Caidos) => [...c.lista].reduce((n, x) => n + x.cantidad, 0);
  it('se lleva pocas cosas, escapa sin salir de la isla y después se va', () => {
    const { m, c, p } = robar(), s: string[] = [], quien: Vec3 = [15, 11, 15];
    let afuera = 0;
    for (let k = 0; k < 60 * 30; k++) {
      const x = p.actualizar(m, c, quien, DT);
      if (x) s.push(x);
      if (p.animo === 'huye' && !adentro(p.pos)) afuera++;
      if (x === 'seFue') break;
    }
    expect(s).toEqual(['roba', 'escapa', 'seFue']);
    expect(total(c)).toBe(10 - LLEVA);
    expect(afuera).toBe(0);
  });
  it('se la puede alcanzar corriendo, y devuelve todo', () => {
    let alcanzadas = 0;
    for (let semilla = 1; semilla <= 10; semilla++) {
      const { m, c } = robar(2), p = new Pizpa([38, 20, 30], [...c.lista][0]!, crearAzar(semilla)), quien: Vec3 = [25, 11, 15];
      for (let k = 0; k < 60 * 30; k++) {
        p.actualizar(m, c, quien, DT);
        if (p.animo === 'sube') break;
        if (p.animo !== 'huye') continue;
        const dx = p.pos[0] - quien[0], dz = p.pos[2] - quien[2], l = Math.hypot(dx, dz);
        quien[0] += (dx / l) * 7.2 * DT; quien[2] += (dz / l) * 7.2 * DT;
        if (Math.hypot(l, p.centro[1] - quien[1] - 1.5) < 3.5) { expect(p.soltar()).toEqual({ num: 1, cantidad: 2 }); alcanzadas++; break; }
      }
    }
    expect(alcanzadas).toBeGreaterThanOrEqual(8);
  });
  it('se asusta si hay alguien al lado, y se va si ya no está lo que buscaba', () => {
    const a = robar(), s: string[] = [];
    for (let k = 0; k < 600; k++) { const x = a.p.actualizar(a.m, a.c, [25, 11, 26], DT); if (x) s.push(x); if (x === 'seFue') break; }
    expect(s).toEqual(['asusta', 'seFue']);
    expect(total(a.c)).toBe(10);
    const b = robar();
    b.c.vaciar();
    b.p.actualizar(b.m, b.c, [80, 11, 80], DT);
    expect(b.p.animo).toBe('sube');
  });
});

describe('albor', () => {
  /** Alguien que camina hacia él; devuelve la menor distancia y lo que pasó. */
  const acercarse = (agachado: boolean, rapidez: number) => {
    const m = isla(), a = new Albor([25, 11, 25], crearAzar(5)), pos: Vec3 = [25, 11, 11], s: string[] = [];
    let menor = Infinity;
    for (let k = 0; k < 60 * 25; k++) {
      const [x, , z] = a.cuerpo.pos, l = Math.hypot(x - pos[0], z - pos[2]);
      if (a.tranquilo) menor = Math.min(menor, l);
      if (l < 2.5) break;
      pos[0] += ((x - pos[0]) / l) * rapidez * DT; pos[2] += ((z - pos[2]) / l) * rapidez * DT;
      const e = a.actualizar(m, { pos, agachado, rapidez }, DT);
      if (e) s.push(e);
      expect(adentro(a.cuerpo.pos)).toBe(true);
      if (e === 'seVa') break;
    }
    return { menor, s };
  };
  it('agachado se llega hasta tocarlo', () => expect(acercarse(true, 1.5)).toMatchObject({ s: [], menor: expect.closeTo(2.5, 1) }));
  it('de pie huye, y a la tercera se va', () => {
    const { s, menor } = acercarse(false, 4.6);
    expect(s).toEqual(['asusta', 'asusta', 'seVa']);
    expect(menor).toBeGreaterThan(5); // nunca queda al alcance de la mano
  });
  it('si le pegan, desaparece', () => {
    const a = new Albor([25, 11, 25]);
    a.espantar();
    expect(a.actualizar(isla(), { pos: [25, 11, 24], agachado: true, rapidez: 0 }, DT)).toBe('seVa');
  });
});

it('las tres figuras se arman y se animan sin valores rotos', () => {
  const m = isla(), c = new Caidos();
  c.soltar(1, 1, [25, 11, 25]);
  const t = new Topon([25, 11, 20]), p = new Pizpa([25, 14, 25], [...c.lista][0]!), a = new Albor([25, 11, 30]);
  const ft = new FiguraTopon(), fp = new FiguraPizpa('#ff0000'), fa = new FiguraAlbor();
  for (let k = 0; k < 60; k++) { t.actualizar(m, { pos: [25, 11, 28], aSalvo: false }, DT); p.actualizar(m, c, [90, 11, 90], DT); a.actualizar(m, { pos: [90, 11, 90], agachado: false, rapidez: 0 }, DT); ft.actualizar(t, DT); fp.actualizar(p, DT); fa.actualizar(a, DT); }
  for (const f of [ft, fp, fa]) { f.objeto.updateMatrixWorld(true); f.objeto.traverse((o) => expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true)); f.liberar(); }
});
