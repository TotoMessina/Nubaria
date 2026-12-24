import { describe, expect, it } from 'vitest';
import { Caidos } from '../src/motor/caidos';
import { Eventos } from '../src/motor/eventos';
import { aArchivo, deArchivo, desempacar, empacar, VERSION, type Partida } from '../src/motor/guardado';
import { CASILLAS, Inventario, LUGARES, MONTON } from '../src/motor/inventario';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';

const r = crearRegistro(paquetes), tabla = r.num('base:tabla'), pizarra = r.num('base:pizarra'), pico = r.num('herramientas:cincel');
const nuevo = () => { const ev = new Eventos(), inv = new Inventario(r, ev), piso: [number, number][] = []; ev.on('inventario:lleno', ({ num, cantidad }) => piso.push([num, cantidad])); return Object.assign(inv, { piso }); };
/** Bloques distintos, para llenar casillas. */
const varios = r.bloques.filter((b) => b?.colocable && !b.herramienta && !b.equipo && b.num !== tabla && b.num !== pizarra).map((b) => b!.num);
const llena = (libres = 0) => { const inv = nuevo(); varios.slice(0, CASILLAS - libres).forEach((x) => inv.sumar(x, MONTON)); return inv; };
const ver = (inv: Inventario, ...is: number[]) => is.map((i) => [inv.casillas[i]!.num, inv.casillas[i]!.k]);

it('mover en la barra intercambia lugares y sacar de la barra no gasta', () => {
  const inv = nuevo();
  inv.sumar(tabla, 4); inv.sumar(pizarra, 2);
  inv.poner(0, pizarra);
  expect(inv.barra.slice(0, 2)).toEqual([pizarra, tabla]);
  inv.despejar(1);
  expect([inv.barra[1], inv.cuenta(tabla)]).toEqual([0, 4]);
});

describe('casillas', () => {
  it('son 27 y la barra; nunca queda una con cero', () => {
    const inv = nuevo();
    expect([inv.casillas.length, LUGARES]).toEqual([36, 9]);
    inv.sumar(tabla, 3);
    expect(inv.gastar(tabla, 4)).toBe(false);
    inv.gastar(tabla, 3);
    expect([inv.actual, inv.barra[0], inv.cuenta(tabla), inv.cantidades.has(tabla)]).toEqual([0, 0, 0, false]);
  });
  it('completa montones antes de usar otra casilla, y las herramientas van de a una', () => {
    const inv = nuevo();
    inv.sumar(tabla, 60); inv.sumar(pizarra); inv.sumar(tabla, 10); inv.sumar(pico, 2);
    expect(ver(inv, 0, 1, 2, 3, 4)).toEqual([[tabla, 64], [pizarra, 1], [tabla, 6], [pico, 1], [pico, 1]]);
  });
  it('gasta primero lo de la mano y después lo de la mochila', () => {
    const inv = nuevo();
    inv.sumar(tabla, 130);
    inv.pasar(2);
    inv.elegir(1);
    inv.gastar(tabla, 65);
    expect(ver(inv, 0, 1, 9)).toEqual([[tabla, 64], [0, 0], [tabla, 1]]);
  });
  it('lo que no entra queda en el piso, sin perder nada', () => {
    const inv = llena(1);
    expect([inv.lugar(tabla), inv.lugar(varios[0]!)]).toEqual([64, 64]);
    inv.sumar(tabla, 70);
    expect([inv.cuenta(tabla), inv.piso, inv.lugar(tabla)]).toEqual([64, [[tabla, 6]], 0]);
  });
  it('del piso se levanta sólo lo que entra', () => {
    const inv = llena(1), m = new Mundo(r), c = new Caidos(), pies: Vec3 = [5.5, 11, 5.5];
    for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++) m.poner(x, 10, z, pizarra);
    c.soltar(tabla, 90, [5.5, 11, 5.5]);
    for (let k = 0; k < 240; k++) c.actualizar(m, pies, 1 / 60, (o) => inv.sumar(o.num, o.cantidad, o.gasto), (o) => inv.lugar(o.num));
    expect([inv.cuenta(tabla), [...c.lista].map((o) => o.cantidad), inv.piso]).toEqual([64, [26], []]);
    inv.gastar(tabla, 64);
    for (let k = 0; k < 240; k++) c.actualizar(m, pies, 1 / 60, (o) => inv.sumar(o.num, o.cantidad, o.gasto), (o) => inv.lugar(o.num));
    expect([inv.cuenta(tabla), c.lista.size]).toEqual([26, 0]);
  });
});

describe('mover con el mouse', () => {
  it('izquierdo levanta, deja, junta y cambia', () => {
    const inv = nuevo();
    inv.sumar(tabla, 10); inv.sumar(pizarra, 5);
    inv.clic(0);
    expect([inv.mano.k, inv.barra[0]]).toEqual([10, 0]);
    inv.clic(20);
    expect([inv.mano.num, ...ver(inv, 20)]).toEqual([0, [tabla, 10]]);
    inv.clic(20); inv.clic(1);
    expect([[inv.mano.num, inv.mano.k], ...ver(inv, 1)]).toEqual([[pizarra, 5], [tabla, 10]]);
  });
  it('derecho levanta la mitad y deja de a uno', () => {
    const inv = nuevo();
    inv.sumar(tabla, 9);
    inv.clic(0, true);
    expect([inv.mano.k, inv.casillas[0]!.k]).toEqual([5, 4]);
    inv.clic(12, true); inv.clic(12, true);
    expect([inv.mano.k, inv.casillas[12]!.k]).toEqual([3, 2]);
    inv.juntar();
    expect([inv.mano.k, inv.casillas[0]!.k, inv.casillas[12]!.num]).toEqual([9, 0, 0]);
  });
  it('un montón no pasa del límite', () => {
    const inv = nuevo();
    inv.sumar(tabla, 100);
    inv.clic(1); inv.clic(0);
    expect([inv.mano.k, inv.casillas[0]!.k]).toEqual([36, 64]);
  });
  it('al cerrar, lo que se llevaba vuelve o cae al piso', () => {
    const inv = llena(0), antes = varios[3]!;
    inv.clic(3); inv.casillas[3] = { num: tabla, k: 1, gasto: 0 };
    inv.guardarMano();
    expect([inv.mano.num, inv.piso]).toEqual([0, [[antes, 64]]]);
  });
  it('pasar va de la barra a la mochila y vuelve', () => {
    const inv = nuevo();
    inv.sumar(tabla, 7);
    inv.pasar(0);
    expect(ver(inv, 0, 9)).toEqual([[0, 0], [tabla, 7]]);
    inv.pasar(9);
    expect(ver(inv, 0, 9)).toEqual([[tabla, 7], [0, 0]]);
  });
  it('ordenar junta y acomoda la mochila sin tocar la barra ni perder nada', () => {
    const inv = nuevo();
    inv.casillas[2] = { num: tabla, k: 3, gasto: 0 };
    [[30, pizarra, 40], [12, tabla, 50], [20, pizarra, 40], [35, tabla, 5]].forEach(([i, num, k]) => { inv.casillas[i!] = { num: num!, k: k!, gasto: 0 }; });
    inv.casillas[15] = { num: pico, k: 1, gasto: 7 };
    const antes = [inv.cuenta(tabla), inv.cuenta(pizarra)];
    inv.ordenar((a, b) => (a === pico ? 0 : a === tabla ? 1 : 2) - (b === pico ? 0 : b === tabla ? 1 : 2));
    expect(ver(inv, 2, 9, 10, 11, 12, 13)).toEqual([[tabla, 3], [pico, 1], [tabla, 55], [pizarra, 64], [pizarra, 16], [0, 0]]);
    expect([inv.cuenta(tabla), inv.cuenta(pizarra), inv.casillas[9]!.gasto]).toEqual([...antes, 7]);
  });
});

describe('guardado', () => {
  const resto = { version: VERSION, semilla: 1, hora: 0, sistemas: {}, jugador: { pos: [0, 0, 0] as Vec3, nacer: [0, 0, 0] as Vec3, yaw: 0, pitch: 0 } };
  const abrir = (p: Partida, creativo = false) => { const b = nuevo(); if (creativo) b.llenar(); desempacar(r, new Mundo(r), b, deArchivo(aArchivo(p))); return b; };
  const guardar = (inv: Inventario): Partida => ({ ...resto, ...empacar(r, new Mundo(r), inv) } as Partida);
  it('cada cosa vuelve a su casilla, con su desgaste y lo que estaba en el mouse', () => {
    const inv = nuevo();
    inv.sumar(tabla, 70); inv.sumar(pico, 2);
    inv.casillas[3]!.gasto = 40;
    inv.cambiar(3, 25); inv.clic(0);
    const b = abrir(guardar(inv));
    expect(b.casillas[25]).toEqual({ num: pico, k: 1, gasto: 40 });
    expect(b.cuenta(tabla)).toBe(70);
  });
  const vieja = (inventario: Record<string, number>, barra: string[]): Partida => ({ ...resto, paleta: [''], cambios: [], inventario, barra: Array.from({ length: LUGARES }, (_, i) => barra[i] ?? null) } as Partida);
  it('una partida de antes conserva la barra, sin ceros, y no pierde lo que no entra', () => {
    const todo = Object.fromEntries(varios.slice(0, 50).map((x) => [r.def(x).id, 100]));
    const b = abrir(vieja({ ...todo, 'base:tabla': 200, 'base:pizarra': 0 }, ['base:pizarra', 'base:tabla']));
    expect(ver(b, 1)).toEqual([[tabla, 64]]);
    expect(b.casillas.every((c) => c.k > 0 && c.k <= MONTON && c.num !== pizarra)).toBe(true);
    const total = [...b.casillas, ...b.espera].reduce((s, c) => s + c.k, 0);
    expect(total).toBe(50 * 100 + 200);
    // Al hacer lugar entra lo que esperaba, y al volver a guardar sigue estando todo.
    const c = abrir(guardar(b)), quedan = c.espera.length;
    c.sacar(20);
    expect(c.casillas[20]!.num).toBeGreaterThan(0);
    expect(c.espera.length).toBeLessThan(quedan);
  });
  it('en creativo, de una partida de antes queda la barra', () => {
    const b = abrir(vieja({ 'base:tabla': 999, 'base:pizarra': 999 }, ['base:tabla']), true);
    expect([b.barra[0], b.cuenta(pizarra), b.espera.length, b.casillas.filter((c) => c.num).length]).toEqual([tabla, 999, 0, 1]);
  });
  it('guardar algo gastado en una caja y sacarlo no lo deja como nuevo', () => {
    const inv = nuevo(), receta = r.recetas.find((x) => x.da === 'herramientas:cincel')!;
    inv.sumar(pico);
    inv.desgastar(pico, 50);
    inv.guardar(pico);
    const b = abrir(guardar(inv));
    for (const [id, k] of Object.entries(receta.pide)) b.sumar(r.num(id), k);
    b.fabricar(receta);
    expect(b.queda(pico)).toBe(1);
    b.sumar(pico, 2);
    expect(b.casillas.filter((c) => c.num === pico).map((c) => c.gasto).sort((x, y) => x - y)).toEqual([0, 0, 50]);
    expect(b.aparte.size).toBe(0);
  });
  it('rechaza casillas rotas', () => { expect(() => deArchivo(aArchivo({ ...guardar(nuevo()), casillas: [['base:tabla', -1, 0]] }))).toThrow(); });
});
