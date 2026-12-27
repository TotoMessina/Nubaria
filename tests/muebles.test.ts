import { describe, expect, it } from 'vitest';
import { choca, rayo } from '../src/motor/fisica';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo, trozoEn } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { VENTA } from '../src/paquetes/muebleria/index';
import { Asiento } from '../src/paquetes/muebles/asiento';
import { rumboFrente, rumboSilla, rumboVentana } from '../src/paquetes/muebles/rumbos';
import { BYTES, mallar } from '../src/render/mallador';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(`muebles:${id}`), DT = 1 / 60;
const muebles = registro.bloques.filter((b) => b?.id.startsWith('muebles:')).map((b) => b!);
/** Un piso en y = 5. */
const piso = () => { const m = new Mundo(registro); for (let x = 2; x < 14; x++) for (let z = 2; z < 14; z++) m.poner(x, 5, z, 1); m.indexar(); return m; };
const QUIETO: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };

describe('ventana', () => {
  it('frena el paso y cierra la pared, pero deja ver lo de atrás', () => {
    const m = piso(), caras = () => mallar(m, trozoEn(0, 0)).length / BYTES / 4;
    m.cambiar(6, 6, 6, 1);
    const antes = caras();
    m.cambiar(7, 6, 6, n('ventana'));
    expect(choca(m, 7.5, 6, 6.5, 0.3, 1.7)).toBe(true);
    expect(m.solido(7, 6, 6)).toBe(true);
    expect(m.cubo(7, 6, 6)).toBe(false);
    expect(caras()).toBe(antes); // la cara del vecino se sigue dibujando
    expect(m.sueltos.get(m.indice(7, 6, 6))).toBe(n('ventana'));
    expect(rayo(m, [7.5, 6.5, 9], [0, 0, -1], 5)?.num).toBe(n('ventana'));
    m.cambiar(7, 6, 6, 0);
    expect([m.sueltos.size, m.solido(7, 6, 6)]).toEqual([0, false]);
  });
  it('sigue la línea de la pared, también al lado de otra ventana', () => {
    const m = piso();
    m.poner(6, 6, 6, 1); m.poner(7, 6, 6, n('ventana')); m.poner(8, 6, 6, n('ventana'));
    expect(rumboVentana(m, [7, 6, 6])).toBe(0);
    m.poner(10, 6, 9, 1); m.poner(10, 6, 11, 1);
    expect(rumboVentana(m, [10, 6, 10])).toBeCloseTo(Math.PI / 2);
  });
});

it('los muebles dan la espalda a la pared y las sillas miran a la mesa', () => {
  for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    const m = piso();
    m.poner(7 - dx, 6, 7 - dz, 1);
    const a = rumboFrente(m, [7, 6, 7]);
    expect([Math.round(Math.sin(a)), Math.round(Math.cos(a))]).toEqual([dx + 0, dz + 0]);
    m.poner(7 - dx, 6, 7 - dz, n('mesa'));
    const b = rumboSilla(m, [7, 6, 7], n('mesa'), n('hogar'));
    expect([Math.sin(b) * -dx + Math.cos(b) * -dz]).toEqual([expect.closeTo(1)]);
  }
});

describe('silla', () => {
  it('mira al fuego si no hay mesa ni nada en el medio', () => {
    const m = piso(), rumbo = () => rumboSilla(m, [7, 6, 7], n('mesa'), n('hogar'));
    m.poner(10, 6, 7, n('hogar'));
    expect(rumbo()).toBeCloseTo(Math.PI / 2);
    m.poner(8, 6, 7, 1);
    expect(rumbo()).not.toBeCloseTo(Math.PI / 2);
  });
  const sentar = () => { const m = piso(), j = new Jugador(); m.cambiar(7, 6, 7, n('silla')); j.pos = [7.5, 6, 9]; j.montura = new Asiento([7, 6, 7], n('silla')); return { m, j, a: j.montura as Asiento }; };
  it('se levanta al moverse, pero no con la tecla con la que llegó', () => {
    const { m, j } = sentar(), anda = { ...QUIETO, avance: 1 };
    for (let k = 0; k < 30; k++) j.mover(m, registro, anda, DT);
    expect(j.montura).not.toBeNull();
    expect(j.pos[1]).toBeLessThan(6);
    j.mover(m, registro, QUIETO, DT);
    j.mover(m, registro, anda, DT);
    expect([j.montura, ...j.pos]).toEqual([null, 7.5, 6, 7.5]);
  });
  it('descansar cura de a poco, y si se rompe la silla no queda sentado en el aire', () => {
    const { m, j, a } = sentar();
    for (let k = 0; k < 60 * 11; k++) j.mover(m, registro, QUIETO, DT);
    expect([a.descanso(), a.descanso()]).toEqual([2, 0]);
    m.cambiar(7, 6, 7, 0);
    j.mover(m, registro, QUIETO, DT);
    expect([j.montura, j.pos[1]]).toEqual([null, 6]);
  });
  it('hace falta lugar para la cabeza', () => {
    const m = piso();
    expect(Asiento.entra(m, [7, 6, 7])).toBe(true);
    m.cambiar(7, 7, 7, 1);
    expect(Asiento.entra(m, [7, 6, 7])).toBe(false);
  });
});

it('los faroles y el hogar protegen como una lámpara', () => {
  for (const id of ['farol-mesa', 'farol-colgante', 'farol-pared', 'hogar']) {
    const m = piso();
    m.cambiar(7, 6, 7, n(id));
    expect(m.luzFuerte([10, 6, 7]), id).not.toBeNull();
  }
});

it('se fabrican o se compran, entran en su celda y son livianos', () => {
  // Los de la mueblería no tienen receta, y algunos son altos como una persona.
  const seCompra = (id: string) => VENTA.some((v) => v.id === id);
  expect(muebles.filter((b) => !seCompra(b.id)).length).toBe(11);
  expect(muebles.filter((b) => seCompra(b.id)).length).toBe(VENTA.length);
  for (const b of muebles) {
    expect(registro.recetas.some((r) => r.da === b.id), b.id).toBe(!seCompra(b.id));
    for (const [g, tope] of [[b.modelo!(), 0.55], [b.vidrio?.(), 0.55], [b.miniatura!(), 0.35]] as const) {
      if (!g) continue;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(Math.max(-min.x, max.x, -min.z, max.z), b.id).toBeLessThan(tope);
      if (tope > 0.5) { expect(min.y, b.id).toBeGreaterThan(-0.03); expect(max.y, b.id).toBeLessThan(seCompra(b.id) ? 2 : 1.05); }
      expect(g.getAttribute('position').count / 3, b.id).toBeLessThan(5000);
      expect(Array.from(g.getAttribute('color').array).every(Number.isFinite)).toBe(true);
    }
  }
});

it('se puede sacar sin romper el resto', () => {
  expect(crearRegistro(paquetes.filter((p) => !['muebles', 'cocina', 'leyendas'].includes(p.id))).existe('muebles:mesa')).toBe(false);
});
