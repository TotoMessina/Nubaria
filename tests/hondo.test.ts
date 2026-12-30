import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { AGUANTE, Combate, NUDOS, type Suceso } from '../src/paquetes/hondo/combate';
import { Cuerpo } from '../src/paquetes/hondo/cuerpo';

const hasta = (c: Combate, f: Combate['fase']) => { const s: Suceso[] = []; for (let k = 0; k < 6000 && c.fase !== f; k++) s.push(...c.avanzar(1 / 60)); return s; };

describe('el encuentro', () => {
  it('avisa antes de posarse y sopla después de tomar aire', () => {
    const s = hasta(new Combate(), 'posado');
    expect(s).toEqual(['llora', 'inhala', 'sopla', 'avisa', 'cae']);
  });
  it('sólo se lo puede tocar posado, y si no se le pega vuelve a levantarse', () => {
    const c = new Combate();
    expect(c.golpear(99)).toBeNull();
    hasta(c, 'posado');
    expect(c.golpear(1)).toBe('dano');
    expect(hasta(c, 'lagrimas')).toEqual(['levanta', 'llora']);
    expect([c.golpear(1), c.rotos]).toEqual([null, 0]);
  });
  it('se termina: cinco nudos y queda en calma para siempre', () => {
    const c = new Combate(), logros: unknown[] = [];
    for (let n = 0; n < NUDOS; n++) { hasta(c, 'posado'); let r; do r = c.golpear(1); while (r === 'dano'); logros.push(r); if (c.fase === 'posado') hasta(c, 'lagrimas'); }
    expect(logros).toEqual(['nudo', 'nudo', 'nudo', 'nudo', 'calma']);
    expect([c.avanzar(999), c.golpear(1), c.fase]).toEqual([[], null, 'calma']);
  });
  it('se pone más difícil, y da tiempo de romper un nudo con la mano', () => {
    const golpes = AGUANTE * 0.4, c = new Combate(3);
    expect(hasta(c, 'posado').filter((s) => s === 'llora')).toHaveLength(2);
    expect(c.reloj).toBeGreaterThan(golpes * 2);
  });
  it('si ya no quedaban nudos, sube directo en calma', () => expect(hasta(new Combate(NUDOS), 'calma')).toEqual(['calma']));
});

it('se posa dejando el nudo justo donde se lo puede alcanzar', () => {
  const c = new Cuerpo();
  for (let k = 0; k < NUDOS; k++) for (const a of [0, 1.3, 3, 5]) {
    const { pos, giro } = c.posar([10, 20, 30], a, k);
    c.objeto.position.copy(pos);
    c.objeto.rotation.y = giro;
    c.dondeNudo(k).forEach((v, i) => expect(v).toBeCloseTo([10, 20, 30][i]!, 4));
    // El cuerpo queda del lado de afuera, no encima del faro.
    expect((pos.x - 10) * Math.cos(a) + (pos.z - 30) * Math.sin(a)).toBeGreaterThan(4);
  }
});

it('en el juego se arma de a una pieza por cuadro', () => {
  const c = new Cuerpo(true), vacias = () => { let n = 0; c.objeto.traverse((o) => { const g = (o as { geometry?: import('three').BufferGeometry }).geometry; if (g && !g.getAttribute('position')) n++; }); return n; }, todas = vacias();
  expect(todas).toBeGreaterThan(10);
  c.animar(1 / 60, 0, false, false);
  expect(vacias()).toBe(todas - 1);
  for (let k = 0; k < todas; k++) c.animar(1 / 60, 0, false, false);
  expect(vacias()).toBe(0);
});

it('se puede sacar sin romper el resto', () => {
  const r = crearRegistro(paquetes.filter((p) => p.id !== 'hondo'));
  expect(r.existe('hondo:sueno')).toBe(false);
  expect(r.existe('faros:encendido')).toBe(true);
});
