import { describe, expect, it } from 'vitest';
import { Caidos } from '../src/motor/caidos';
import { choca } from '../src/motor/fisica';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Ciervo } from '../src/paquetes/criaturas/ciervo';
import { FiguraAlbor, FiguraPizpa } from '../src/paquetes/criaturas/dibujo';
import { COMIDA_CIERVO, COMIDA_URRACA } from '../src/paquetes/criaturas/mansos';
import { Urraca } from '../src/paquetes/criaturas/urraca';

const registro = crearRegistro(paquetes), DT = 1 / 60, NADA: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
/** Una isla de 30 × 30 con el suelo en y = 11, y otra igual separada por `hueco` bloques hacia +z. */
const islas = (hueco = 0) => {
  const m = new Mundo(registro);
  for (let x = 10; x < 40; x++) for (let z = 10; z < 40 + (hueco ? hueco + 30 : 0); z++) if (z < 40 || z >= 40 + hueco) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
  return m;
};
/** Mirando hacia +z. */
const jinete = (m: Mundo, pos: Vec3 = [25, 11, 20]) => { const j = new Jugador(), c = new Ciervo(pos); j.yaw = Math.PI; j.pos = [...pos]; expect(c.montar(m, j)).toBe(true); return { j, c }; };
const andar = (m: Mundo, j: Jugador, seg: number, i: Partial<Intencion> | ((k: number) => Partial<Intencion>)) => { for (let k = 0; k < seg * 60; k++) j.mover(m, registro, { ...NADA, ...(typeof i === 'function' ? i(k) : i) }, DT); };

it('las comidas existen y se pueden llevar en la mano', () => {
  for (const id of [...COMIDA_URRACA, ...COMIDA_CIERVO]) { expect(registro.existe(id), id).toBe(true); expect(registro.def(registro.num(id)).colocable, id).toBe(true); }
});

describe('ciervo', () => {
  it('galopando es más rápido que corriendo a pie, y sube escalones', () => {
    const m = islas(30), { j } = jinete(m, [25, 11, 12]), pie = new Jugador();
    pie.yaw = Math.PI; pie.pos = [25, 11, 12];
    andar(m, j, 2, { avance: 1, corre: true });
    andar(m, pie, 2, { avance: 1, corre: true });
    expect(j.pos[2] - 12).toBeGreaterThan((pie.pos[2] - 12) * 1.35);
    const e = islas();
    for (let x = 10; x < 40; x++) for (let z = 25; z < 40; z++) e.poner(x, 11, z, 1);
    const s = jinete(e);
    andar(e, s.j, 1.2, { avance: 1 });
    expect(s.c.cuerpo.pos[1]).toBe(12);
  });
  it('salta dos bloques y un vacío de seis, pero no uno de doce', () => {
    const m = islas();
    for (let x = 10; x < 40; x++) for (let y = 11; y < 13; y++) for (let z = 28; z < 40; z++) m.poner(x, y, z, 1);
    const { j, c } = jinete(m);
    andar(m, j, 2, { avance: 1, corre: true, salta: true });
    expect(c.cuerpo.pos[1]).toBeGreaterThanOrEqual(13);
    for (const [hueco, llega] of [[6, true], [12, false]] as const) {
      const v = islas(hueco), g = jinete(v, [25, 11, 25]);
      andar(v, g.j, 3, () => ({ avance: 1, corre: true, salta: g.c.cuerpo.pos[2] > 38.6 }));
      expect(g.c.cuerpo.pos[1] >= 11, `vacío de ${hueco}`).toBe(llega);
    }
  });
  it('quieto y hacia atrás mira hacia donde se mira', () => {
    const m = islas(), { j, c } = jinete(m);
    expect(c.animo).toBe('mira');
    for (const i of [{}, { avance: -1 }]) {
      j.yaw = Math.PI / 2;
      andar(m, j, 0.5, i);
      expect(Math.sin(c.cuerpo.rumbo)).toBeCloseTo(1);
    }
    expect(c.cuerpo.pos[0]).toBeLessThan(25);
  });
  it('subirse agachado no baja; volver a agacharse, sí, y se queda en un lugar libre', () => {
    const m = islas(), { j, c } = jinete(m);
    andar(m, j, 0.3, { agacha: true });
    expect(c.pideBajar).toBe(false);
    andar(m, j, 0.2, {});
    andar(m, j, 0.1, { agacha: true });
    expect(c.pideBajar).toBe(true);
    c.bajar(m, j);
    expect(j.montura).toBeNull();
    expect(choca(m, ...j.pos, 0.3, 1.72)).toBe(false);
    andar(m, j, 0.5, {});
    expect(j.enSuelo).toBe(true);
  });
  it('bajo un techo no se monta', () => {
    const m = islas(), j = new Jugador(), c = new Ciervo([25.5, 11, 20.5]);
    m.poner(25, 13, 20, 1);
    expect(c.montar(m, j)).toBe(false);
    expect(j.montura).toBeNull();
  });
  it('sigue sin caerse, cruza apareciendo al lado, y si le dicen que espere, espera', () => {
    const m = islas(12), c = new Ciervo([25, 11, 15]);
    for (let k = 0; k < 300; k++) c.seguir(m, [25, 11, 35], true, DT);
    expect(Math.abs(c.cuerpo.pos[2] - 35)).toBeLessThan(5);
    let salto = false;
    for (let k = 0; k < 600; k++) { if (c.seguir(m, [25, 11, 60], true, DT)) salto = true; expect(c.cuerpo.pos[1]).toBeGreaterThan(10); }
    expect(salto).toBe(true);
    expect(Math.abs(c.cuerpo.pos[2] - 60)).toBeLessThan(5);
    c.quieto = true;
    const z = c.cuerpo.pos[2];
    for (let k = 0; k < 600; k++) c.seguir(m, [25, 11, 15], true, DT);
    expect(c.cuerpo.pos[2]).toBeCloseTo(z, 0);
  });
});

describe('urraca', () => {
  const quien = { pos: [25, 11, 20] as Vec3, rapidez: 0, firme: true };
  const correr = (m: Mundo, u: Urraca, c: Caidos, seg: number) => { const s: string[] = []; for (let k = 0; k < seg * 60; k++) { c.actualizar(m, quien.pos, DT, () => {}); const x = u.actualizar(m, c, quien, DT); if (x) s.push(x); if (x === 'entrega') u.botin = null; } return s; };
  it('trae lo que quedó lejos, también lo que flota en el vacío', () => {
    for (const pos of [[33, 12, 27], [25, 9, 5]] as Vec3[]) {
      const m = islas(), c = new Caidos(), u = new Urraca([25, 14, 20]);
      c.soltar(3, 5, pos);
      expect(correr(m, u, c, 8)).toEqual(['junta', 'entrega']);
      expect(c.lista.size).toBe(0);
    }
  });
  it('no devuelve lo que se tiró a propósito, ni busca si le dijeron que se quede', () => {
    const m = islas(), c = new Caidos(), u = new Urraca([25, 14, 20]);
    c.soltar(3, 1, [25, 12.4, 20.5], [0, 2, 9], 1.2, true);
    expect(correr(m, u, c, 8)).toEqual([]);
    expect(c.lista.size).toBe(1);
    const q = new Urraca([25, 11, 22]), d = new Caidos();
    q.quieta = true;
    d.soltar(3, 1, [25, 12, 28]);
    expect(correr(m, q, d, 5)).toEqual([]);
  });
  it('con quien está quieto se posa en el piso, y paseando vuelve con algo', () => {
    const m = islas(), c = new Caidos(), u = new Urraca([25, 14, 20]);
    correr(m, u, c, 8);
    expect(u.apoyada).toBe(true);
    expect(u.pos[1]).toBeLessThan(11.1);
    u.pasear(quien.pos, () => 0.3);
    expect(correr(m, u, c, 12)).toEqual(['encuentra', 'entrega']);
  });
  it('las figuras aguantan todos los ánimos', () => {
    const m = islas(), c = new Caidos(), u = new Urraca([25, 14, 20]), f = new FiguraPizpa('#ffffff'), v = new Ciervo([25, 11, 15]), g = new FiguraAlbor(true);
    for (let k = 0; k < 600; k++) { u.actualizar(m, c, quien, DT); v.seguir(m, quien.pos, true, DT); f.actualizar(u, DT); g.actualizar(v, DT); }
    for (const o of [f.objeto, g.objeto]) { o.updateMatrixWorld(true); o.traverse((x) => expect(x.matrixWorld.elements.every(Number.isFinite)).toBe(true)); }
  });
});
