import { describe, expect, it } from 'vitest';
import { Jugador, type Intencion } from '../src/motor/jugador';
import type { Mundo } from '../src/motor/mundo';
import { HASTA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { comeEso } from '../src/paquetes/dragon/crianza';
import { FiguraDragon, PIELES } from '../src/paquetes/dragon/figura';
import { ALTO, ASIENTO, COMIDAS, Mio } from '../src/paquetes/dragon/mio';

const registro = crearRegistro(paquetes);
/** Piso hasta y = 10; con `extra`, algo más. */
const mundo = (extra: (x: number, y: number, z: number) => boolean = () => false, piso = (_x: number, _z: number) => true): Mundo =>
  ({ dentro: () => true, forma: () => undefined, liquido: () => undefined, get: (x: number, y: number, z: number) => Number((y < 10 && piso(x, z)) || extra(x, y, z)), solido: (x: number, y: number, z: number) => (y < 10 && piso(x, z)) || extra(x, y, z) }) as unknown as Mundo;
const nada: Intencion = { lateral: 0, avance: 0, salta: false, corre: false, agacha: false };
const listo = (m: Mundo) => { const d = new Mio([0, 10, 0], COMIDAS), j = new Jugador(); d.gira = Math.PI; expect(d.montar(m, j)).toBe(true); return { d, j, llevar: (i: Partial<Intencion>, seg: number) => { for (let t = 0; t < seg; t += 0.05) d.llevar(j, m, { ...nada, ...i }, 0.05); } }; };

describe('montarlo', () => {
  it('una cría no se deja, y bajo un techo bajo no entra', () => {
    expect(new Mio([0, 10, 0], COMIDAS - 1).montar(mundo(), new Jugador())).toBe(false);
    expect(new Mio([0, 10, 0], COMIDAS).montar(mundo((_x, y) => y === 12), new Jugador())).toBe(false);
  });
  it('levanta vuelo, va hacia donde se mira, se sostiene quieto en el aire y vuelve a bajar', () => {
    const { d, j, llevar } = listo(mundo());
    llevar({}, 0.2); llevar({ salta: true }, 1.5);
    expect(d.volando).toBe(true);
    expect(d.pie[1]).toBeGreaterThan(15);
    llevar({ avance: 1 }, 3);
    expect(d.pie[2]).toBeLessThan(-20);
    expect(j.pos[1]).toBeCloseTo(d.pie[1] + ASIENTO);
    llevar({}, 4);
    const y = d.pie[1];
    llevar({}, 3);
    expect(Math.abs(d.pie[1] - y)).toBeLessThan(0.2);
    llevar({ agacha: true }, 10);
    expect(d.volando).toBe(false);
    expect(d.pie[1]).toBeCloseTo(10, 1);
    expect(d.pideBajar).toBe(false);
    llevar({}, 0.2); llevar({ agacha: true }, 0.1);
    expect(d.pideBajar).toBe(true);
    d.bajar(mundo(), j);
    expect(j.montura).toBeNull();
    expect(j.pos[1]).toBeCloseTo(10);
  });
  it('no atraviesa paredes, sube un escalón y no se pasa del final del archipiélago', () => {
    const contra = listo(mundo((_x, y, z) => z < -8 && y < 60));
    contra.llevar({ salta: true }, 0.1); contra.llevar({ avance: 1, corre: true }, 4);
    expect(contra.d.pie[2]).toBeGreaterThan(-8);
    const sube = listo(mundo((_x, y, z) => y === 10 && z < -3));
    sube.llevar({ avance: 1 }, 3);
    expect(sube.d.pie[2]).toBeLessThan(-5);
    expect(sube.d.pie[1]).toBeCloseTo(11, 1);
    const lejos = listo(mundo());
    lejos.d.pie[0] = HASTA; lejos.j.yaw = Math.PI / 2;
    lejos.llevar({}, 0.2); lejos.llevar({ salta: true }, 0.3); lejos.llevar({ avance: 1 }, 5);
    expect(lejos.d.salida).toEqual([1, 0]);
  });
  it('si camina al vacío abre las alas', () => {
    const { d, llevar } = listo(mundo(undefined, (_x, z) => z > -5));
    llevar({ avance: 1 }, 4);
    expect(d.volando).toBe(true);
    expect(d.pie[1]).toBeGreaterThan(-4);
  });
});

describe('suelto', () => {
  const esperar = (d: Mio, m: Mundo, quien: Vec3, seg: number) => { for (let t = 0; t < seg; t += 0.05) d.esperar(m, quien, true, 0.05); };
  it('sigue de cerca, se queda si se lo piden, y viene de lejos cuando lo llaman', () => {
    for (const comidas of [0, COMIDAS]) {
      const m = mundo(), d = new Mio([0, 10, 0], comidas), a: Vec3 = [30, 10, 0], al = () => Math.hypot(d.pie[0] - a[0], d.pie[2] - a[2]);
      esperar(d, m, a, 12);
      expect(al()).toBeLessThan(11);
      expect(d.enPiso).toBe(true);
      d.quieto = true;
      const antes = [...d.pie];
      a[0] = 300;
      esperar(d, m, a, 5);
      expect(d.pie).toEqual(antes);
      expect(d.llamar(m, a)).toBe(true);
      esperar(d, m, a, 12);
      expect(al()).toBeLessThan(11);
      expect(d.pie[1]).toBe(10);
    }
  });
  it('donde no entra, no va', () => { expect(new Mio([0, 10, 0], COMIDAS).llamar(mundo((_x, y) => y >= 11), [40, 10, 0])).toBe(false); });
});

it('come pescado, de cualquier clase, y nada más', () => {
  const come = registro.bloques.flatMap((b) => (b && comeEso(b.id) ? [b.id] : []));
  expect(come).toEqual(expect.arrayContaining(['pesca:brumina', 'pesca:farolito', 'pesca:manta', 'mar:pez-payaso', 'cocina:pescado-asado']));
  for (const id of ['base:tronco', 'jardin:nabo', 'pesca:cana']) expect(comeEso(id)).toBe(false);
});
it('cada piel tiene su figura, y crece con las comidas', () => {
  const d = new Mio([0, 10, 0]);
  for (const p of PIELES) { const f = new FiguraDragon(p, true); f.actualizar(d, 0.05); expect(f.objeto.scale.x).toBe(d.tam); f.liberar(); }
  const antes = d.tam;
  d.comidas = COMIDAS;
  expect(d.tam).toBeGreaterThan(antes);
  expect(d.grande && ALTO > 2).toBe(true);
});
