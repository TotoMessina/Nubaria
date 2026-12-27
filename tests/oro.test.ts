import { describe, expect, it } from 'vitest';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { botin as deCofre } from '../src/paquetes/cofres/botin';
import { botin as deCueva } from '../src/paquetes/cuevas';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { deViaje, leerReino, monedero, reinoNuevo } from '../src/paquetes/pueblo/reino';

const r = crearRegistro(paquetes), MONEDA = 'base:moneda', n = r.num(MONEDA);
const mochila = () => new Inventario(r, { emitir() {} } as never);
const armar = (soles = 0) => { const inventario = mochila(), j = { registro: r, inventario } as unknown as Juego, g = leerReino(r, { ...reinoNuevo(), soles }); monedero(j, g); return { inventario, j, g }; };

describe('las monedas', () => {
  it('son el dinero de todos lados: cobrar y pagar mueve la mochila', () => {
    const { inventario: i, g } = armar();
    g.soles += 30;
    expect([g.soles, i.cuentaDe(MONEDA)]).toEqual([30, 30]);
    g.soles -= 12;
    expect(i.cuentaDe(MONEDA)).toBe(18);
    i.sumar(n, 5);
    expect(g.soles).toBe(23);
  });
  it('entran muchas en una casilla', () => {
    const i = mochila();
    i.sumar(n, 900);
    expect(i.casillas.filter((c) => c.num)).toHaveLength(1);
  });
  it('lo ahorrado en una partida de antes pasa a la mochila una sola vez', () => {
    const { inventario: i, j, g } = armar(140);
    expect(i.cuentaDe(MONEDA)).toBe(140);
    const guardado = JSON.parse(JSON.stringify(g)), otra = leerReino(r, guardado);
    expect('soles' in guardado).toBe(false);
    monedero(j, otra);
    expect([otra.soles, i.cuentaDe(MONEDA)]).toEqual([140, 140]);
  });
  it('viajar no las duplica ni las pierde', () => {
    const { inventario: i, j, g } = armar(50);
    const alla = leerReino(r, deViaje(g, { ...reinoNuevo(), soles: 999 }));
    monedero(j, alla);
    expect(i.cuentaDe(MONEDA)).toBe(50);
    // De Las Brasas se vuelve con lo del pueblo tal como se guardó, que puede ser de antes.
    const vuelta = leerReino(r, deViaje({ ...reinoNuevo(), soles: 8 }, undefined));
    monedero(j, vuelta);
    expect(i.cuentaDe(MONEDA)).toBe(58);
  });
  it('un mineral de oro rinde lo mismo acuñado que vendido', () => {
    const receta = r.recetas.find((x) => x.da === MONEDA)!;
    expect(receta.pide).toEqual({ 'horizonte:oro': 1 });
    expect(receta.cantidad).toBe(PRECIOS['horizonte:oro']![1]);
  });
});

it('ni los cofres comunes ni los de las cuevas dan diamantes', () => {
  for (let k = 0; k < 60; k++) for (const [id] of [...deCofre(r, 5, k, k % 9 === 0), ...deCueva(r, 5, k)]) expect(id).not.toBe('base:esquirla');
});
