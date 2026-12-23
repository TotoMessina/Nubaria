import { expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

it('mover en la barra intercambia lugares y sacar de la barra no gasta', () => {
  const r = crearRegistro(paquetes), inv = new Inventario(r, new Eventos()), tabla = r.num('base:tabla'), pizarra = r.num('base:pizarra');
  inv.sumar(tabla, 4); inv.sumar(pizarra, 2);
  inv.poner(0, pizarra);
  expect(inv.barra.slice(0, 2)).toEqual([pizarra, tabla]);
  inv.despejar(1);
  expect([inv.barra[1], inv.cuenta(tabla)]).toEqual([0, 4]);
});
