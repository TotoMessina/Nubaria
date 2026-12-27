import { describe, expect, it } from 'vitest';
import { Efectos } from '../src/motor/dotes';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Caldero, LLENO, MONTON, TANDA, TARDA, TURBIA, type Saber } from '../src/paquetes/pociones/caldero';
import { buscar, clave, DIAMANTE, idDe, INGREDIENTES, POCIONES } from '../src/paquetes/pociones/mezclas';

const r = crearRegistro(paquetes);
const nuevo = (saber: Saber = { conocidas: new Set(), fallidas: new Set() }) => ({ saber, c: new Caldero([1, 2, 3], saber) });
const cargar = (c: Caldero, ids: readonly string[], frascos = 3, k = 1) => { ids.forEach((id, i) => expect(c.poner(i, id, k)).toBe(k)); c.embotellar(frascos); };

describe('las mezclas', () => {
  it('todas existen, son distintas y tienen su página y su versión larga', () => {
    expect(new Set(POCIONES.map((p) => clave(p.lleva))).size).toBe(POCIONES.length);
    for (const id of INGREDIENTES) expect(r.existe(id), id).toBe(true);
    for (const p of POCIONES) {
      expect(r.existe(idDe(p)) && (p.unica || r.existe(idDe(p, true))), p.id).toBe(true);
      expect(r.fichas.some((f) => f.objeto === idDe(p)), p.id).toBe(true);
      expect(buscar([...p.lleva].reverse())).toBe(p);
      // La pista no dice el nombre de lo que lleva.
      for (const id of p.lleva) expect(p.pista.toLowerCase()).not.toContain(r.def(r.num(id)).nombre.toLowerCase());
    }
  });
  it('sin los paquetes que nombran, el juego arranca igual', () => {
    const solo = crearRegistro(paquetes.filter((p) => ['base', 'pociones', 'museo'].includes(p.id)));
    expect([solo.existe('pociones:mesa'), solo.existe('pociones:alivio'), solo.existe('museo:vitrina')]).toEqual([true, false, true]);
  });
});
describe('la mesa', () => {
  it('gasta una de cada cosa y hace hasta tres frascos', () => {
    const { c, saber } = nuevo();
    cargar(c, ['jardin:baya', 'corral:miel'], 5, 4);
    expect([c.empezar(), c.empezar(), c.frascos, c.cosas[0]]).toEqual([true, false, 5 - TANDA, ['jardin:baya', 3]]);
    expect(c.avanzar(TARDA / 2)).toBeNull();
    expect(c.avance).toBeCloseTo(0.5);
    expect(c.avanzar(TARDA)).toMatchObject({ id: 'pociones:alivio', nueva: true });
    expect([c.sale, saber.conocidas.has('alivio'), c.empezar()]).toEqual([['pociones:alivio', 3], true, false]);
  });
  it('lo que no va junto sale turbio y queda anotado', () => {
    const { c, saber } = nuevo();
    cargar(c, ['jardin:baya', 'escarcha:hielo'], 1);
    c.empezar(); c.avanzar(TARDA);
    expect([c.sale, saber.fallidas.size, saber.conocidas.size]).toEqual([[TURBIA, 1], 1, 0]);
    c.sale = null; cargar(c, ['escarcha:hielo', 'jardin:baya'], 1);
    expect(c.pronostico((x) => x)).toContain('turbia');
  });
  it('el diamante sólo se acepta en una mezcla conocida, y no se gasta si no', () => {
    const { c, saber } = nuevo();
    cargar(c, ['jardin:baya', DIAMANTE, 'corral:miel']);
    expect([c.empezar(), c.cosas[1]]).toEqual([false, [DIAMANTE, 1]]);
    saber.conocidas.add('alivio');
    c.empezar(); c.avanzar(TARDA);
    expect(c.sale).toEqual(['pociones:alivio-larga', 3]);
  });
  it('no acepta cualquier cosa, ni repetida, ni de más', () => {
    const { c } = nuevo();
    expect([c.poner(0, 'base:tabla', 1), c.poner(0, 'jardin:baya', 99), c.poner(1, 'jardin:baya', 1), c.embotellar(99)]).toEqual([0, MONTON, 0, MONTON]);
  });
  it('guarda y sigue por donde iba, y al romperla devuelve los frascos', () => {
    const { c, saber } = nuevo();
    cargar(c, ['jardin:baya', 'corral:miel'], 4, 2);
    c.empezar(); c.avanzar(5);
    const d = new Caldero(c.pos, saber, JSON.parse(JSON.stringify(c.guardar())));
    expect(d.guardar()).toEqual(c.guardar());
    expect(d.contenido).toEqual([['jardin:baya', 1], ['corral:miel', 1], [LLENO, 4]]);
  });
});
it('dos efectos iguales no se acumulan: queda el más fuerte', () => {
  const e = new Efectos();
  e.sumar({ pica: 1.7, caida: 0 }); e.sumar({ pica: 1.2, caida: 0.5, vista: 1 });
  expect([e.pica, e.caida, e.vista, e.salto]).toEqual([1.7, 0, 1, 1]);
  e.reiniciar();
  expect(e).toEqual(new Efectos());
});
