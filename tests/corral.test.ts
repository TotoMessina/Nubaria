import { describe, expect, it } from 'vitest';
import { BLOQUES } from '../src/motor/registro';
import { crearAzar } from '../src/motor/azar';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { rumboPorton, uniones } from '../src/paquetes/corral/cercas';
import { alimentar, BUSCA, CRECE, DESCANSA, esCria, juntar, LLENA, nuevoManso, pasar, POR_FRASCO, TOPE, type Colmena } from '../src/paquetes/corral/cria';
import { cerca, colmena, FiguraPollito, frascoMiel, porton } from '../src/paquetes/corral/modelos';
import { CONEJO, DeTierra, GALLINA, type Visita } from '../src/paquetes/fauna/suelo';
import { Cultivo, idEtapa, polen } from '../src/paquetes/jardin/cultivo';
import { plantas } from '../src/paquetes/jardin/plantas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(`corral:${id}`), DT = 1 / 60;
const isla = () => { const m = new Mundo(registro); for (let x = 10; x < 30; x++) for (let z = 10; z < 30; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1); return m; };
/** Un corral de 7 × 7 por fuera, con el portón en (20, 17). */
const corral = (entrada: string) => { const m = isla(); for (let k = 17; k <= 23; k++) for (const [x, z] of [[k, 17], [k, 23], [17, k], [23, k]]) m.poner(x!, 11, z!, n('cerca')); m.poner(20, 11, 17, n(entrada)); m.indexar(); return m; };
const LEJOS: Visita = { pos: [90, 11, 90], agachado: false, rapidez: 0, convida: false };
const adentro = ([x, , z]: Vec3) => x > 17 && x < 24 && z > 17 && z < 24;

describe('cercas', () => {
  it('ni gallinas ni conejos se escapan, aunque los asusten', () => {
    for (const e of [GALLINA, CONEJO]) for (let s = 0; s < 4; s++) {
      const m = corral('porton'), a = new DeTierra(e, [20.5, 11, 20.5], [20.5, 11, 20.5], crearAzar(s));
      for (let k = 0; k < 60 * 60; k++) {
        if (k % 300 === 0) a.asustar([a.cuerpo.pos[0] + 0.5, 11, a.cuerpo.pos[2] + (k % 600 ? 1 : -1)]);
        a.actualizar(m, LEJOS, false, DT);
        if (!adentro(a.cuerpo.pos) || a.cuerpo.pos[1] > 11.9) throw Error(`se escapó en ${a.cuerpo.pos}`);
      }
    }
  });
  it('por el portón abierto salen detrás de la comida, y cerrado no', () => {
    for (const [entrada, sale] of [['porton-abierto', true], ['porton', false]] as const) {
      const m = corral(entrada), a = new DeTierra(GALLINA, [20.5, 11, 20.5], [20.5, 11, 20.5], crearAzar(1));
      for (let k = 0; k < 60 * 10; k++) a.actualizar(m, { ...LEJOS, pos: [20.5, 11, 13], convida: true }, false, DT);
      expect(adentro(a.cuerpo.pos)).toBe(!sale);
    }
  });
  it('se unen con lo que tienen al lado, y el portón sigue la línea', () => {
    const m = corral('porton-abierto'), abierto = n('porton-abierto');
    expect(uniones(m, [17, 11, 17], abierto)).toBe(0b0101); // esquina: +x y +z
    expect(uniones(m, [19, 11, 17], abierto)).toBe(0b0011); // al lado del portón
    m.poner(27, 11, 27, n('cerca'));
    expect(uniones(m, [27, 11, 27], abierto)).toBe(0);
    m.poner(28, 11, 27, 1);
    expect(uniones(m, [27, 11, 27], abierto)).toBe(0b0001);
    expect(rumboPorton(m, [20, 11, 17])).toBe(0);
    m.poner(17, 11, 20, n('porton'));
    expect(rumboPorton(m, [17, 11, 20])).toBeCloseTo(Math.PI / 2);
  });
  it('un escalón común se sigue subiendo', () => {
    const m = isla(), a = new DeTierra(GALLINA, [20.5, 11, 20.5], [20.5, 11, 20.5], crearAzar(1));
    for (let x = 10; x < 30; x++) m.poner(x, 11, 17, 1);
    for (let k = 0; k < 60 * 10; k++) a.actualizar(m, { ...LEJOS, pos: [20.5, 11, 13], convida: true }, false, DT);
    expect(a.cuerpo.pos[2]).toBeLessThan(16);
  });
});

describe('cría', () => {
  const dos = (tipo: 'gallinas' | 'conejos' = 'gallinas') => [nuevoManso(tipo, 0, [20, 11, 20]), nuevoManso(tipo, 1, [22, 11, 20])] as const;
  it('nace una cuando comen dos que están cerca, y después descansan', () => {
    const [a, b] = dos();
    expect(alimentar(a, [a, b]).que).toBe('busca');
    expect(alimentar(a, [a, b]).que).toBe('lleno');
    const r = alimentar(b, [a, b]);
    if (r.que !== 'nace') throw Error(r.que);
    expect([esCria(r.cria), r.cria.pos, r.cria.tipo]).toEqual([true, [21, 11, 20], 'gallinas']);
    expect([a, b].map((x) => alimentar(x, [a, b]).que)).toEqual(['lleno', 'lleno']);
    pasar(a, DESCANSA + 1);
    expect(alimentar(a, [a, b]).que).toBe('busca');
  });
  it('no se juntan si están lejos, si son de otro tipo, si pasó mucho o si es una cría', () => {
    const [a, b] = dos(), [c] = dos('conejos');
    alimentar(a, [a, b, c]);
    expect(alimentar(c, [a, b, c]).que).toBe('busca');
    b.pos = [40, 11, 20];
    expect(alimentar(b, [a, b, c]).que).toBe('busca');
    const [d, e] = dos();
    alimentar(d, [d, e]);
    pasar(d, BUSCA + 1);
    expect(alimentar(e, [d, e]).que).toBe('busca');
    const chico = nuevoManso('gallinas', 0, [20, 11, 20], 0);
    expect([alimentar(chico, [chico, e]).que, chico.edad > 0]).toEqual(['crece', true]);
    expect([pasar(chico, CRECE), pasar(chico, 1), esCria(chico)]).toEqual([true, false, false]);
  });
  it('hay un tope por tipo', () => {
    const todos = Array.from({ length: TOPE }, () => nuevoManso('conejos', 0, [20, 11, 20]));
    expect(alimentar(todos[0]!, todos).que).toBe('tope');
  });
});

it('la colmena junta miel según las flores, hasta llenarse, y ayuda a las plantas', () => {
  const c: Colmena = { pos: [20, 11, 20], miel: 0, avance: 0 };
  expect(juntar(c, 0, POR_FRASCO * 9)).toBe(false);
  expect(juntar(c, 3, POR_FRASCO * 1.9)).toBe(false);
  expect(juntar(c, 3, POR_FRASCO * 0.2)).toBe(true);
  for (let k = 0; k < 20; k++) juntar(c, 99, POR_FRASCO);
  expect(c.miel).toBe(LLENA);
  const m = isla(), p = plantas[0]!, cultivo = new Cultivo(registro), e = { mundo: m, registro, esNoche: false, lluvia: 0 }, i = m.indice(20, 11, 20);
  m.cambiar(20, 11, 20, registro.num(idEtapa(p, 1)));
  const solo = cultivo.ritmo(p, e, i);
  polen.hay = () => true;
  expect(cultivo.ritmo(p, e, i)).toBeCloseTo(solo * 1.5);
  polen.hay = () => false;
});

it('los modelos son livianos y todavía queda lugar para más bloques', () => {
  const pollito = new FiguraPollito();
  let total = 0;
  pollito.objeto.traverse((o) => { if ('geometry' in o) total += (o as unknown as { geometry: { getAttribute(s: string): { count: number } } }).geometry.getAttribute('position').count / 3; });
  expect(total).toBeLessThan(5000);
  for (const g of [...Array.from({ length: 16 }, (_, k) => cerca(k)), porton(true), porton(false), colmena(), frascoMiel()]) {
    const a = g.getAttribute('position');
    expect(a.count / 3).toBeLessThan(5000);
    expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
  }
  expect(BLOQUES - registro.bloques.length).toBeGreaterThan(20);
});
