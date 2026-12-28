import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id);
const herramientas = registro.bloques.filter((b) => b?.herramienta).map((b) => b!);

const GANADAS = ['estructuras:espada-guardian', 'estructuras:martillo-fragua', 'magia:varita', 'magia:varita-sol', 'magia:varita-guardian', 'magia:varita-circulo'];
it('todas se pueden fabricar, se explican y tienen un modelo que entra en la mano', () => {
  // Cada paquete puede sumar las suyas.
  expect(herramientas.length).toBeGreaterThan(8);
  for (const h of herramientas) {
    // Las que dejan los jefes no se fabrican: hay que ganárselas. La varita la da el primer faro. Las del yunque se forjan.
    if (!GANADAS.includes(h.id)) expect(registro.recetas.some((r) => r.da === h.id) || registro.procesos.some((p) => h.id in p.da), h.id).toBe(true);
    expect(h.detalle).toBeTruthy();
    const g = h.herramienta!.modelo();
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeLessThan(1.2);
    expect(g.boundingBox!.min.y).toBeGreaterThan(-0.5);
  }
});

it('de las que se gastan se pueden hacer de repuesto; de las demás, una sola', () => {
  const inv = new Inventario(registro, new Eventos()), pico = registro.recetas.find((x) => x.da === 'herramientas:cincel')!, gancho = registro.recetas.find((x) => x.da === 'gancho:gancho')!;
  inv.sumar(n('base:tronco'), 10);
  inv.sumar(n('base:pizarra'), 10);
  expect([inv.fabricar(pico), inv.fabricar(pico)]).toEqual([true, true]);
  expect([inv.cuentaDe('base:tronco'), inv.cuentaDe(pico.da)]).toEqual([6, 2]);
  for (const [id, k] of Object.entries(gancho.pide)) inv.sumar(n(id), k * 2);
  expect([inv.fabricar(gancho), inv.fabricar(gancho)]).toEqual([true, false]);
});

describe('bloques iguales conectados', () => {
  const m = new Mundo(registro);
  for (let x = 0; x < 9; x++) for (let y = 0; y < 9; y++) for (let z = 0; z < 9; z++) m.poner(x, y, z, 1);
  it('respeta el máximo y la distancia', () => {
    expect(m.vecinosIguales([4, 4, 4], 1, 8)).toHaveLength(8);
    const todos = m.vecinosIguales([4, 4, 4], 1, 99);
    expect(todos).toHaveLength(26);
    expect(new Set(todos.map(String)).size).toBe(26);
  });
  it('no toca otros materiales ni bloques sueltos', () => {
    const q = new Mundo(registro);
    q.poner(4, 4, 4, 1); q.poner(5, 4, 4, 2); q.poner(4, 5, 5, 1);
    expect(q.vecinosIguales([4, 4, 4], 1, 8)).toEqual([]);
  });
});

it('al sacar un bioma se va también su herramienta', () => {
  const r = crearRegistro(paquetes.filter((p) => p.id !== 'bioma-prisma'));
  expect(r.existe('prisma:resonador')).toBe(false);
  expect(r.existe('herramientas:cincel')).toBe(true);
});
