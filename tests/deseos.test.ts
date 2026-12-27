import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { alDia, anotar, avanzar, completo, deseo, DESEOS, inventar, nuevo, POR_DIA, progresar, SUENOS, textoDe, type Entorno, type Mundo } from '../src/paquetes/deseos/reglas';
import { Necesidades } from '../src/paquetes/necesidades/reglas';
import type { Conocido } from '../src/paquetes/trato/index';

const registro = crearRegistro(paquetes);
const tila: Conocido = { id: 'tila', nombre: 'Tila', corazones: 0, pareja: false, nino: false, regalar: false };
const entorno = (mas: Partial<Entorno> = {}): Entorno => ({ dia: 9, nivel: () => 80, gente: [], nuevos: 0, existe: () => true, ...mas });
const mundo = (mas: Partial<Mundo> = {}): Mundo => ({ conocidos: 0, amigos: () => 0, vecinos: 0, cerca: 0, pareja: false, hijos: 0, ...mas });
const todos = (e: Entorno) => { const s = new Set<string>(); for (let k = 0; k < 400; k++) for (const p of inventar(e, POR_DIA)) s.add(p.id); return s; };

describe('deseos de cada día', () => {
  it('salen tres distintos, y lo que nombran existe en el juego', () => {
    for (let k = 0; k < 200; k++) { const l = inventar(entorno(), POR_DIA); expect(l.length).toBe(3); expect(new Set(l.map((p) => p.id)).size).toBe(3); }
    for (const d of DESEOS) if (d.pide) expect(registro.existe(d.pide), d.pide).toBe(true);
    expect(new Set(DESEOS.map((d) => d.id)).size).toBe(DESEOS.length);
  });
  it('el primer día alcanzan aunque no se conozca a nadie, y ninguno es difícil', () => {
    const s = todos(entorno({ dia: 1 }));
    expect(s.size).toBeGreaterThan(POR_DIA);
    for (const id of s) { expect(deseo(id)!.a).toBeUndefined(); expect(deseo(id)!.desde ?? 1).toBe(1); }
    expect(s.has('conocer')).toBe(false);
  });
  it('sólo se desea lo que se puede con cada persona', () => {
    const de = (c: Partial<Conocido>) => todos(entorno({ gente: [{ ...tila, ...c }] }));
    expect(de({}).has('reir')).toBe(true);
    expect(de({}).has('abrazo')).toBe(false);
    expect(de({ corazones: 3 }).has('abrazo')).toBe(true);
    expect(de({ corazones: 5 }).has('beso')).toBe(false);
    expect(de({ corazones: 5, pareja: true }).has('beso')).toBe(true);
    expect(de({ corazones: 5, pareja: true, nino: true }).has('beso')).toBe(false);
  });
  it('se desea más lo que falta', () => {
    const cuantos = (bajo: number) => { let n = 0; for (let k = 0; k < 1500; k++) n += Number(inventar(entorno({ nivel: (c) => (c === 'higiene' ? bajo : 100) }), 1).some((p) => deseo(p.id)!.cual === 'higiene')); return n; };
    expect(cuantos(0)).toBeGreaterThan(cuantos(100) * 1.6);
  });
  it('se cumple con la persona y la cantidad justas, una sola vez', () => {
    const p = { id: 'reir', quien: 'tila', nombre: 'Tila', van: 0 };
    expect(textoDe(p)).toBe('Hacer reír a Tila');
    expect(avanzar(p, { que: 'chiste', quien: 'ormo' })).toBe(false);
    expect(avanzar(p, { que: 'chiste', quien: 'tila' })).toBe(true);
    expect(avanzar(p, { que: 'chiste', quien: 'tila' })).toBe(false);
    const q = { id: 'cosechar', van: 0 };
    for (let k = 0; k < 4; k++) expect(avanzar(q, { que: 'cosechar', cosa: 'x' })).toBe(false);
    expect(avanzar(q, { que: 'cosechar', cosa: 'x' })).toBe(true);
    expect(avanzar({ id: 'tina', van: 0 }, { que: 'usar', cosa: 'sillon' })).toBe(false);
  });
});

describe('sueños', () => {
  it('se cumplen etapa por etapa y no vuelven atrás', () => {
    const g = nuevo(), s = SUENOS.find((x) => x.id === 'familia')!;
    g.elegido = s.id;
    expect(progresar(g, mundo())).toBeNull();
    expect(progresar(g, mundo({ vecinos: 2 }))).toMatchObject({ etapa: 0, fin: false });
    expect(progresar(g, mundo({ cerca: 4 }))!.etapa).toBe(1);
    expect(progresar(g, mundo({ pareja: true }))!.etapa).toBe(2);
    expect(progresar(g, mundo())).toBeNull();
    expect(progresar(g, mundo({ hijos: 1 }))).toMatchObject({ etapa: 3, fin: true });
    expect(completo(g, s)).toBe(true);
    expect(progresar(g, mundo({ hijos: 3 }))).toBeNull();
  });
  it('todos se pueden terminar, y cambiar de sueño no pierde nada', () => {
    const g = nuevo(), m = mundo({ conocidos: 9, amigos: () => 5, vecinos: 5, cerca: 5, pareja: true, hijos: 1 });
    for (let k = 0; k < 600; k++) for (const que of ['casa', 'chiste', 'cosechar', 'construir', 'dormir', 'cofre', 'faro', 'cueva', 'planear']) anotar(g.vida, { que });
    for (let k = 0; k < 40; k++) { anotar(g.vida, { que: 'cocinar', cosa: `p${k % 8}` }); anotar(g.vida, { que: 'publico', quien: `q${k % 9}` }); anotar(g.vida, { que: 'usar', cosa: 'guitarra' }); anotar(g.vida, { que: 'mueble', cosa: `m${k % 6}` }); }
    for (const s of SUENOS) { g.elegido = s.id; let n = 0; while (progresar(g, m)) n++; expect(n, s.id).toBe(s.etapas.length); }
    expect(SUENOS.every((s) => completo(g, s))).toBe(true);
    for (const s of SUENOS) expect(s.alivia || s.corazon, s.id).toBeTruthy();
  });
  it('una partida vieja o rota se arregla', () => {
    expect(alDia({})).toEqual(nuevo());
    const g = alDia({ hoy: [{ id: 'ya-no-esta', van: 0 }, { id: 'reir', van: 0 }], elegido: 'nada', etapas: { nada: 2, musica: 99 } });
    expect(g.hoy.map((p) => p.id)).toEqual(['reir']);
    expect([g.elegido, g.etapas]).toEqual([null, { musica: 4 }]);
  });
  it('el premio hace que la barra baje más lento', () => {
    const a = new Necesidades({ hambre: 100 }), b = new Necesidades({ hambre: 100 });
    b.alivio.hambre = 0.6;
    for (let k = 0; k < 300; k++) { a.pasar(1); b.pasar(1); }
    expect(100 - b.niveles.hambre).toBeCloseTo((100 - a.niveles.hambre) * 0.6);
  });
});
