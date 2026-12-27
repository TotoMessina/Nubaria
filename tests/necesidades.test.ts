import { describe, expect, it } from 'vitest';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { ACTIVIDADES, Actividad } from '../src/paquetes/necesidades/actividad';
import { comer } from '../src/paquetes/jardin/plantas';
import { BAJA, INICIAL, NECESIDADES, Necesidades } from '../src/paquetes/necesidades/reglas';

const registro = crearRegistro(paquetes);
const correr = (n: Necesidades, seg: number, h = {}) => { const l = []; for (let t = 0; t < seg; t += 0.5) l.push(...n.pasar(0.5, h)); return l; };

describe('necesidades', () => {
  it('bajan de a poco: en el primer día no molesta ninguna', () => {
    const n = new Necesidades();
    expect(correr(n, 480)).toEqual([]);
    for (const { id } of NECESIDADES) { expect(n.niveles[id]).toBeLessThan(INICIAL); expect(n.niveles[id]).toBeGreaterThan(BAJA); }
    expect(n.ritmo).toBeGreaterThanOrEqual(1);
  });
  it('cada una avisa una vez al bajar y otra al vaciarse', () => {
    const l = correr(new Necesidades(), 4000);
    for (const { id } of NECESIDADES) expect(l.filter((a) => a.cual.id === id).map((a) => a.vacia), id).toEqual([false, true]);
  });
  it('estar mal molesta, pero tiene un piso; estar bien ayuda', () => {
    const n = new Necesidades({ hambre: 0, energia: 100, diversion: 100, compania: 100, higiene: 100 });
    expect(n.ritmo).toBeCloseTo(0.88);
    expect(n.estado).toBe('mal');
    correr(n, 5000);
    expect(n.ritmo).toBeCloseTo(0.7);
    expect(new Necesidades({ hambre: 100, energia: 90, diversion: 90, compania: 90, higiene: 90 }).ritmo).toBeGreaterThan(1);
  });
  it('lo mismo muy seguido rinde menos', () => {
    const n = new Necesidades({ diversion: 0 });
    n.llenar('diversion', 20, 'libro'); expect(n.niveles.diversion).toBe(20);
    n.llenar('diversion', 20, 'libro'); expect(n.niveles.diversion).toBe(26);
    correr(n, 60); const antes = n.niveles.diversion;
    n.llenar('diversion', 20, 'libro'); expect(n.niveles.diversion - antes).toBeCloseTo(20);
  });
  it('nadar limpia y la compañía se nota', () => {
    const n = new Necesidades({ higiene: 10, compania: 50 });
    correr(n, 20, { nada: true, acompanado: true });
    expect(n.niveles.higiene).toBe(100);
    expect(n.niveles.compania).toBeGreaterThan(50);
  });
  it('una partida rota o vieja no rompe nada', () => {
    const n = new Necesidades({ hambre: NaN, energia: 900, higiene: -4 } as never);
    expect([n.niveles.hambre, n.niveles.energia, n.niveles.higiene, n.niveles.compania]).toEqual([INICIAL, 100, 0, INICIAL]);
  });
  it('un baño termina solo, y se sale caminando sin quedar trabado', () => {
    const m = new Mundo(registro), tina = registro.num('necesidades:tina'), quieto = { lateral: 0, avance: 0, salta: false, corre: false };
    for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) m.poner(x, 10, z, registro.num('base:pizarra'));
    m.poner(4, 11, 4, tina);
    const j = new Jugador(), n = new Necesidades({ higiene: 20 }), a = new Actividad(ACTIVIDADES.tina, [4, 11, 4], tina);
    j.pos = [6, 11, 4.5]; j.montura = a;
    let seg = 0;
    for (; seg < 60; seg += 1 / 60) { j.mover(m, registro, quieto, 1 / 60); if (a.rendir(n, 1 / 60, false)) break; }
    expect(seg).toBeGreaterThan(5); expect(seg).toBeLessThan(15);
    a.dejar(j, m);
    expect(j.montura).toBeNull();
    const b = (j.montura = new Actividad(ACTIVIDADES.tina, [4, 11, 4], tina));
    for (let k = 0; k < 10; k++) j.mover(m, registro, quieto, 1 / 60);
    expect(j.montura).toBe(b);
    for (let k = 0; k < 60; k++) j.mover(m, registro, { ...quieto, avance: 1 }, 1 / 60);
    expect(j.montura).toBeNull();
    expect(j.pos[1]).toBeCloseTo(11, 1);
    expect(Math.hypot(j.pos[0] - 4.5, j.pos[2] - 4.5)).toBeGreaterThan(1);
  });
  it('con hambre se come aunque la vida esté completa, y sin hambre no se gasta', () => {
    const comido: number[] = [], j = { salud: { vida: 10, max: 10, curar: () => {} }, curar: () => {}, dotes: { comida: 1 }, jugador: { conHambre: false }, avisar: () => {}, render: { gesto: () => {} }, eventos: { emitir: (e: string, d: { puntos: number }) => { if (e === 'jugador:come') comido.push(d.puntos); } } } as never as Parameters<typeof comer>[0];
    expect(comer(j, 4)).toBe(false);
    j.jugador.conHambre = true;
    expect(comer(j, 4)).toBe(true);
    expect(comido).toEqual([4]);
  });
  it('los cinco muebles se pueden hacer', () => {
    for (const id of ['tina', 'lavamanos', 'sillon', 'guitarra', 'tablero']) expect(registro.recetas.some((x) => x.da === `necesidades:${id}`), id).toBe(true);
  });
});
