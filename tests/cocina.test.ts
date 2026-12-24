import { describe, expect, it } from 'vitest';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { COCCION, ESPERA, Fogon } from '../src/paquetes/cocina/fogon';
import { COMIDAS, quemadoServido, sarten } from '../src/paquetes/cocina/modelos';
import { INGREDIENTES, platoCon, PLATOS } from '../src/paquetes/cocina/platos';

const registro = crearRegistro(paquetes), HUEVO = 'fauna:huevo', ZANAHORIA = 'jardin:nabo', ARANDANO = 'jardin:baya', SARDINA = 'pesca:brumina';

describe('platos', () => {
  it('todos existen, se dibujan y son livianos', () => {
    for (const id of Object.keys(INGREDIENTES)) expect(registro.existe(id), id).toBe(true);
    for (const { id } of PLATOS) {
      expect(registro.existe(id), id).toBe(true);
      for (const g of [COMIDAS[id]!(), registro.def(registro.num(id)).miniatura!(), sarten(), quemadoServido()]) {
        const p = g.getAttribute('position');
        expect(Array.from(p.array).every(Number.isFinite), id).toBe(true);
        expect(p.count / 3, id).toBeLessThan(6000);
      }
    }
  });
  it('el orden no importa y lo que no combina no da nada', () => {
    expect(platoCon([ARANDANO, HUEVO])).toBe(platoCon([HUEVO, ARANDANO]));
    expect(platoCon([HUEVO, ARANDANO])!.id).toBe('cocina:panqueques');
    expect(platoCon([ARANDANO, ARANDANO])).toBeNull();
    expect(platoCon(['base:tabla'])).toBeNull();
    expect(new Set(PLATOS.map((p) => [...p.lleva].sort().join())).size).toBe(PLATOS.length);
  });
  it('se llega a todos agregando de a uno', () => {
    const ejemplo = { huevo: HUEVO, pescado: SARDINA, zanahoria: ZANAHORIA, arandano: ARANDANO, miel: 'corral:miel', trigo: 'jardin:trigo', papa: 'jardin:papa', harina: 'molienda:harina', tomate: 'jardin:tomate', calabaza: 'jardin:calabaza', maiz: 'jardin:maiz', leche: 'granja:leche', queso: 'granja:queso' };
    for (const p of PLATOS) {
      const f = new Fogon([0, 0, 0]), l = p.lleva.map((i) => ejemplo[i]);
      const ordenes = l.length < 3 ? [l] : [[l[0]!, l[2]!, l[1]!]];
      expect(ordenes[0]!.every((id) => f.echar(id)), p.id).toBe(true);
      expect(f.plato).toBe(p);
    }
  });
});

it('la comida se hace, espera y se quema; agregar algo vuelve a empezar', () => {
  const f = new Fogon([0, 0, 0]);
  expect(f.avanzar(99)).toBe(false);
  f.echar(HUEVO);
  f.avanzar(COCCION - 1);
  expect([f.estado, f.falta]).toEqual(['crudo', 1]);
  expect(f.echar('base:tabla')).toBe(false);
  f.echar(ZANAHORIA);
  expect([f.reloj, f.plato!.id]).toEqual([0, 'cocina:revuelto']);
  expect(f.avanzar(COCCION)).toBe(true);
  expect([f.estado, f.echar(SARDINA)]).toEqual(['listo', false]);
  expect(f.avanzar(1)).toBe(false);
  expect(f.avanzar(ESPERA)).toBe(true);
  expect(f.estado).toBe('quemado');
  f.vaciar();
  expect([f.estado, f.reloj]).toEqual(['vacio', 0]);
});

it('con brío se corre más y con aire se baja más despacio', () => {
  const mundo = new Mundo(registro);
  for (let x = 2; x < 60; x++) for (let z = 2; z < 60; z++) mundo.poner(x, 5, z, 1);
  mundo.indexar();
  const probar = (cambio: Partial<Jugador>, alto: number, i: Partial<Intencion>) => {
    const j = new Jugador();
    Object.assign(j, cambio, { pos: [30, alto, 40] });
    for (let k = 0; k < 60; k++) j.mover(mundo, registro, { lateral: 0, avance: 0, salta: false, corre: false, ...i }, 1 / 60);
    return j.pos;
  };
  const corre = { avance: 1, corre: true }, planea = { salta: true };
  expect(40 - probar({ brio: 1.25 }, 6, corre)[2]).toBeCloseTo((40 - probar({}, 6, corre)[2]) * 1.25, 1);
  expect(probar({ planeo: 0.6 }, 25, planea)[1]).toBeGreaterThan(probar({}, 25, planea)[1] + 0.3);
});
