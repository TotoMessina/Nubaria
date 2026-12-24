import { beforeEach, describe, expect, it } from 'vitest';
import { Recetario, type Plano } from '../src/motor/crafteo';
import { Eventos } from '../src/motor/eventos';
import { desempacar, empacar } from '../src/motor/guardado';
import { CASILLAS, Inventario } from '../src/motor/inventario';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { FORMAS, LETRAS } from '../src/paquetes/mesa/formas';

const r = crearRegistro(paquetes), num = (id: string) => r.num(id), receta = (da: string) => r.recetas.find((x) => x.da === da)!;
const plano = (...ids: (string | null)[]): Plano => Array.from({ length: 9 }, (_, i) => ids[i] ?? null);
const M = 'base:tabla', T = 'base:tronco', P = 'base:pizarra';

describe('las recetas', () => {
  it('no hay dos que se tapen', () => { expect(r.recetario.choques.map(([a, b]) => `${a.da} y ${b.da}`)).toEqual([]); });
  it('todas salen con lo suyo puesto en la tabla', () => { for (const x of r.recetas) expect(r.recetario.buscar(r.recetario.plano(x))?.da, x.da).toBe(x.da); });
  it('cada dibujo lleva justo lo que pide su receta', () => {
    for (const [da, forma] of FORMAS) {
      expect([...forma].every((l) => ' /'.includes(l) || LETRAS[l]), da).toBe(true);
      expect(r.recetas.some((x) => x.da === da && !r.recetario.suelta(x)), da).toBe(true);
    }
  });
  it('la mesa se hace sin tener una mesa', () => { expect(r.recetario.cabeEnDos(receta('mesa:trabajo'))).toBe(true); expect(r.recetario.cabeEnDos(receta('base:tabla'))).toBe(true); });
  it('vale corrida o espejada, pero no de otra forma', () => {
    expect(r.recetario.buscar(plano(null, null, null, null, M, M, null, M, M))?.da).toBe('mesa:trabajo');
    expect(r.recetario.buscar(plano(P, P, null, T, P, null, T, null, null))).toBeUndefined();
    expect(r.recetario.buscar(plano(P, P, null, T, null, null, T))?.da).toBe('jardin:azada');
    expect(r.recetario.buscar(plano(null, P, P, null, T, null, null, T))?.da).toBe('jardin:azada');
    expect(r.recetario.buscar(plano(P, P, P, T, null, null, T))).toBeUndefined();
    expect(r.recetario.buscar(plano())).toBeUndefined();
  });
  it('avisa si una receta no entra', () => { expect(() => new Recetario([{ da: 'x:y', cantidad: 1, pide: { [M]: 10 } }], [])).toThrow(/entran 9/); });
  it('las máquinas y el fuego también se pueden buscar', () => {
    const en = new Set(r.procesos.map((p) => p.en));
    for (const id of ['maquinas:horno', 'maquinas:sierra', 'maquinas:prensa', 'muebles:hogar']) expect(en.has(id), id).toBe(true);
    for (const p of r.procesos) expect(p.pide.length).toBeGreaterThan(0);
  });
});

describe('la tabla', () => {
  let inv: Inventario, piso: number[];
  beforeEach(() => { const e = new Eventos(); inv = new Inventario(r, e); piso = []; e.on('inventario:lleno', (x) => piso.push(x.num, x.cantidad)); });
  const total = (id: string) => inv.cuentaCon(id) + (inv.mano.num === num(id) ? inv.mano.k : 0);

  it('se arma a mano y al retirar gasta uno de cada casilla', () => {
    inv.sumar(num(M), 10);
    inv.clic(0);
    for (const i of [0, 1, 3, 4]) inv.clic(CASILLAS + i, true);
    expect(inv.hace?.da).toBe('mesa:trabajo');
    inv.clic(0);
    expect(inv.retirar()).toBe(true);
    expect([inv.mano.num, inv.mano.k, inv.hace, total(M)]).toEqual([num('mesa:trabajo'), 1, undefined, 6]);
  });
  it('acomoda sola los materiales, de a uno o todos', () => {
    inv.sumar(num(T), 70);
    const x = receta(M);
    inv.acomodarReceta(x); inv.acomodarReceta(x);
    expect(inv.tabla[0]!.k).toBe(2);
    inv.acomodarReceta(x, true);
    expect([inv.tabla[0]!.k, total(T)]).toEqual([64, 70]);
    inv.retirar(true);
    expect([inv.cuentaDe(M), total(T)]).toEqual([128, 6]);
  });
  it('sin la mesa no acomoda lo que no entra, y sin materiales tampoco', () => {
    inv.sumar(num(P), 8);
    expect(inv.acomodarReceta(receta('maquinas:horno'))).toBe(false);
    inv.ancho = 3;
    expect(inv.acomodarReceta(receta('maquinas:horno'))).toBe(true);
    expect(inv.retirar(true)).toBe(true);
    expect(inv.cuentaDe('maquinas:horno')).toBe(1);
    expect(inv.acomodarReceta(receta('maquinas:horno'))).toBe(false);
  });
  it('todas las recetas se pueden hacer con la mesa', () => {
    for (const x of r.recetas) {
      const i = new Inventario(r, new Eventos());
      i.ancho = 3;
      for (const [id, k] of Object.entries(x.pide)) i.sumar(num(id), k);
      expect(i.acomodarReceta(x), x.da).toBe(true);
      expect(i.retirar(), x.da).toBe(true);
      expect([i.mano.num, i.mano.k, i.tabla.some((c) => c.num)], x.da).toEqual([num(x.da), x.cantidad, false]);
    }
  });
  it('con la mochila llena no hace de más ni pierde nada', () => {
    for (let i = 0; i < CASILLAS; i++) Object.assign(inv.casillas[i]!, { num: num(P), k: 64, gasto: 0 });
    Object.assign(inv.tabla[0]!, { num: num(T), k: 5, gasto: 0 });
    expect(inv.retirar(true)).toBe(false);
    expect(inv.acomodarReceta(receta('maquinas:boton'))).toBe(false);
    expect(inv.tabla[0]!.k).toBe(5);
    inv.cerrar();
    expect(piso).toEqual([num(T), 5]);
  });
  it('al cerrar vuelve todo, y guardar con la mesa abierta no pierde nada', () => {
    inv.sumar(num(T), 5);
    inv.acomodarReceta(receta(M), true);
    const m = new Mundo(r), otro = new Inventario(r, new Eventos());
    desempacar(r, m, otro, empacar(r, m, inv));
    otro.acomodar();
    expect(otro.cuentaDe(T)).toBe(5);
    inv.ancho = 3;
    inv.cerrar();
    expect([inv.cuentaDe(T), inv.ancho, inv.tabla.some((c) => c.num)]).toEqual([5, 2, false]);
  });
  it('Shift + clic devuelve lo de la tabla a la mochila', () => {
    inv.sumar(num(T), 5);
    inv.acomodarReceta(receta(M), true);
    inv.pasar(CASILLAS);
    expect(inv.cuentaDe(T)).toBe(5);
  });
  it('una herramienta usada conserva su desgaste en la tabla', () => {
    const TIJERA = 'granja:tijera';
    inv.ancho = 3;
    inv.sumar(num(TIJERA), 1, 7); inv.sumar(num('maquinas:chapa'), 2); inv.sumar(num('maquinas:engranaje'), 1);
    expect(inv.acomodarReceta(receta('maquinas:esquiladora'))).toBe(true);
    inv.cerrar();
    expect(inv.casillas.find((c) => c.num === num(TIJERA))!.gasto).toBe(7);
  });
  it('en creativo no gasta nada', () => {
    inv.llenar(); inv.ancho = 3;
    expect(inv.acomodarReceta(receta('barco:barco'))).toBe(true);
    expect(inv.retirar()).toBe(true);
    expect(inv.mano.num).toBe(num('barco:barco'));
  });
});
