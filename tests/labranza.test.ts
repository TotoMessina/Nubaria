import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { gusta } from '../src/paquetes/fauna/adopcion';
import { CONEJO, DeTierra } from '../src/paquetes/fauna/suelo';
import { Cultivo, esFertil, idEtapa, idSemilla } from '../src/paquetes/jardin/cultivo';
import { azada } from '../src/paquetes/jardin/modelos';
import { desentierra, Labranza, MOJADA, SE_PIERDE, SECA } from '../src/paquetes/jardin/labranza';
import { plantas } from '../src/paquetes/jardin/plantas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), trigo = plantas.find((p) => p.id === 'trigo')!, papa = plantas.find((p) => p.id === 'papa')!;
const AQUI: Vec3 = [20, 10, 20];
const campo = (suelo = 'base:musgo') => {
  const m = new Mundo(registro);
  for (let x = 5; x < 40; x++) for (let z = 5; z < 40; z++) { m.poner(x, 9, z, n('base:arcilla')); m.poner(x, 10, z, n(suelo)); }
  m.indexar();
  return m;
};
const id = (m: Mundo, p: Vec3 = AQUI) => registro.bloques[m.get(...p)]?.id;
const pasar = (l: Labranza, seg: number, lluvia = 0) => { for (let t = 0; t < seg; t++) l.pasar(lluvia, 1); };

describe('tierra labrada', () => {
  it('se labra el suelo de cualquier isla y la tierra suelta, no la piedra ni lo que está tapado', () => {
    for (const s of ['base:musgo', 'base:arcilla', 'escarcha:nieve', 'hongos:turba', 'prisma:arena']) expect(new Labranza(campo(s), registro).sePuede(AQUI), s).toBe(true);
    for (const s of ['base:pizarra', 'base:tabla']) expect(new Labranza(campo(s), registro).sePuede(AQUI), s).toBe(false);
    const m = campo();
    m.cambiar(20, 11, 20, n('base:tabla'));
    expect(new Labranza(m, registro).sePuede(AQUI)).toBe(false);
  });
  it('se oscurece con agua a cuatro bloques o con lluvia, y se seca sin ellas', () => {
    const m = campo(), l = new Labranza(m, registro);
    l.labrar(AQUI);
    expect(id(m)).toBe(SECA);
    pasar(l, 1, 1);
    expect(id(m)).toBe(MOJADA);
    pasar(l, 1);
    expect(id(m)).toBe(SECA);
    m.cambiar(24, 10, 20, n('liquidos:agua'));
    pasar(l, 1);
    expect(id(m)).toBe(MOJADA);
    m.cambiar(24, 10, 20, n('liquidos:lava'));
    pasar(l, 1);
    expect(id(m)).toBe(SECA);
  });
  it('seca y vacía se pierde y queda como lo de alrededor; plantada, aguanta', () => {
    for (const s of ['base:musgo', 'escarcha:nieve']) {
      const m = campo(s), l = new Labranza(m, registro);
      l.labrar(AQUI);
      pasar(l, SE_PIERDE - 1);
      expect(id(m)).toBe(SECA);
      pasar(l, 1);
      expect(id(m)).toBe(s);
      expect(l.celdas.size).toBe(0);
    }
    const m = campo(), l = new Labranza(m, registro);
    l.labrar(AQUI);
    m.cambiar(20, 11, 20, n(idEtapa(trigo, 1)));
    pasar(l, SE_PIERDE * 2);
    expect(id(m)).toBe(SECA);
  });
  it('se reconoce al cargar, y construir encima la tapa', () => {
    const m = campo();
    new Labranza(m, registro).labrar(AQUI);
    const l = new Labranza(m, registro);
    expect(l.celdas.size).toBe(1);
    m.cambiar(20, 11, 20, n('base:pizarra'));
    pasar(l, 1);
    expect(id(m)).toBe('base:musgo');
  });
});

describe('semillas', () => {
  it('la primera labrada da trigo y la cuarta papa, sin depender de la suerte', () => {
    expect(desentierra(plantas, 'bosque', 1, () => 0.999)).toBe(trigo);
    expect(desentierra(plantas, 'bosque', 4, () => 0.999)).toBe(papa);
    expect(desentierra(plantas, 'bosque', 2, () => 0.999)).toBeNull();
  });
  it('en el bosque sale más trigo y en los hongos más papa', () => {
    const contar = (bioma: string) => { const azar = crearAzar(5), c = { trigo: 0, papa: 0 }; for (let k = 0; k < 2000; k++) { const p = desentierra(plantas, bioma, 9, azar); if (p) c[p.id as 'trigo' | 'papa']++; } return c; };
    const b = contar('bosque'), h = contar('hongos');
    expect(b.trigo).toBeGreaterThan(b.papa * 2);
    expect(h.papa).toBeGreaterThan(h.trigo * 2);
    expect(b.papa).toBeGreaterThan(50);
  });
  it('todas van en tierra labrada', () => {
    for (const t of [SECA, MOJADA]) expect(esFertil(registro, n(t))).toBe(true);
    for (const p of plantas) expect(gusta.gallinas(idSemilla(p))).toBe(true);
    expect(gusta.gallinas('jardin:trigo')).toBe(true);
  });
});

it('regado madura en pocos minutos; seco tarda diez veces más', () => {
  const madura = (agua: boolean) => {
    const m = campo(), c = new Cultivo(registro);
    m.cambiar(...AQUI, n(SECA));
    if (agua) m.cambiar(22, 10, 20, n('liquidos:agua'));
    m.cambiar(20, 11, 20, n(idEtapa(trigo, 1)));
    for (let t = 1; t < 9000; t++) { c.crecer({ mundo: m, registro, esNoche: false, lluvia: 0 }, 1); if (m.get(20, 11, 20) === n(idEtapa(trigo, 3))) return t; }
    return Infinity;
  };
  const con = madura(true), sin = madura(false);
  expect(con).toBeLessThan(90);
  expect(sin / con).toBeCloseTo(10, 0);
});

it('un conejo con antojo llega al cultivo, y una cerca lo deja afuera', () => {
  const cerca = (vallado: boolean) => {
    const m = campo(), azar = crearAzar(3);
    if (vallado) for (let d = -2; d <= 2; d++) for (const [x, z] of [[20 + d, 18], [20 + d, 22], [18, 20 + d], [22, 20 + d]] as const) m.cambiar(x, 11, z, n('corral:cerca'));
    const c = new DeTierra(CONEJO, [28.5, 11, 20.5], [28.5, 11, 20.5], azar);
    c.antojo = [20.5, 11, 20.5];
    let menor = Infinity;
    for (let k = 0; k < 60 * 60; k++) { c.actualizar(m, { pos: [200, 11, 200], agachado: false, rapidez: 0, convida: false }, false, 1 / 60); menor = Math.min(menor, Math.hypot(c.cuerpo.pos[0] - 20.5, c.cuerpo.pos[2] - 20.5)); }
    return menor;
  };
  expect(cerca(false)).toBeLessThan(1);
  expect(cerca(true)).toBeGreaterThan(1);
});

it('las plantas y la azada son livianas', () => {
  for (const p of [trigo, papa]) for (const g of [p.dibujo(1, p.hoja, p.color), p.dibujo(2, p.hoja, p.color), p.dibujo(3, p.hoja, p.color), p.miniatura(p.hoja, p.color), azada()]) {
    expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true);
    expect((g.index?.count ?? g.getAttribute('position').count) / 3, p.id).toBeLessThan(2600);
  }
});
