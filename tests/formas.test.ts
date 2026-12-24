import { describe, expect, it } from 'vitest';
import { BLOQUES } from '../src/motor/registro';
import { Caidos } from '../src/motor/caidos';
import { choca, rayo } from '../src/motor/fisica';
import { RUMBOS } from '../src/motor/formas';
import type { Juego } from '../src/motor/juego';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo, trozoEn } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Andante } from '../src/paquetes/criaturas/andante';
import { rumboDe } from '../src/paquetes/formas';
import { alcanzar, celdaDe } from '../src/paquetes/pueblo/caminos';
import { reconocer } from '../src/paquetes/pueblo/casas';
import { BYTES, geometriaDe, mallar } from '../src/render/mallador';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(`formas:${id}`);
const LOSA = n('losa-madera'), ALTA = n('losa-madera-alta'), PIEDRA = registro.num('base:pizarra');
/** Hacia dónde sube: 0 +z, 1 +x, 2 −z, 3 −x. */
const con = (clase: 'escalera' | 'techo', rumbo: number, de = 'madera') => n(`${clase}-${de}${rumbo ? `-${rumbo}` : ''}`);
const plano = () => {
  const m = new Mundo(registro);
  for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) m.poner(x, 10, z, PIEDRA);
  m.indexar();
  return m;
};
const que = (p: Partial<Intencion> = {}): Intencion => ({ lateral: 0, avance: 0, salta: false, corre: false, ...p });
const parado = (m: Mundo, pos: Vec3, yaw = 0) => { const j = new Jugador(); j.pos = [...pos]; j.yaw = yaw; mover(j, m, que(), 0.3); return j; };
function mover(j: Jugador, m: Mundo, i: Intencion, seg: number, cada = () => {}) { for (let k = 0; k < Math.round(seg * 60); k++) { j.mover(m, registro, i, 1 / 60); cada(); } }

describe('pisar', () => {
  it('se sube a medio bloque sin saltar, pero no a uno entero', () => {
    const m = plano();
    for (let x = 28; x < 33; x++) { m.cambiar(x, 11, 37, LOSA); m.cambiar(x, 11, 36, LOSA); m.cambiar(x, 11, 33, PIEDRA); }
    const j = parado(m, [30, 11, 40]);
    let alto = 0;
    mover(j, m, que({ avance: 1 }), 0.8, () => { alto = Math.max(alto, j.pos[1]); });
    expect(alto).toBeCloseTo(11.5);
    mover(j, m, que({ avance: 1 }), 3);
    expect(j.pos[1]).toBeCloseTo(11);
    expect(j.pos[2]).toBeCloseTo(34.3, 1);
  });
  it.each(['escalera', 'techo'] as const)('por %s se sube y se baja caminando, sin despegarse del piso', (clase) => {
    const m = plano();
    for (let k = 0; k < 4; k++) for (let x = 28; x < 33; x++) {
      for (let y = 11; y < 11 + k; y++) m.cambiar(x, y, 36 - k, PIEDRA);
      m.cambiar(x, 11 + k, 36 - k, con(clase, 2));
    }
    for (let z = 28; z < 33; z++) for (let x = 28; x < 33; x++) m.cambiar(x, 14, z, PIEDRA);
    const j = parado(m, [30, 11, 40]);
    mover(j, m, que({ avance: 1 }), 2.2, () => expect(j.enSuelo).toBe(true));
    expect(j.pos[1]).toBeCloseTo(15);
    j.yaw = Math.PI;
    let golpe = 0;
    j.alPisar = (_, caida) => { golpe = Math.max(golpe, caida); };
    mover(j, m, que(), 0.6);
    mover(j, m, que({ avance: 1 }), 2.2, () => expect(j.enSuelo).toBe(true));
    expect(j.pos[1]).toBeCloseTo(11);
    expect(golpe).toBe(0);
  });
  it('se cae hasta la altura justa y nunca se queda adentro', () => {
    for (const num of [LOSA, ALTA, ...[0, 1, 2, 3].flatMap((r) => [con('escalera', r), con('techo', r)])]) {
      const m = plano();
      m.cambiar(30, 11, 30, num);
      for (const dx of [0.1, 0.5, 0.9]) {
        const j = parado(m, [30 + dx, 13, 30.5]);
        mover(j, m, que(), 1);
        expect(j.enSuelo).toBe(true);
        expect(j.pos[1]).toBeGreaterThan(11.3);
        expect(j.pos[1]).toBeLessThanOrEqual(12);
        expect(choca(m, ...j.pos, 0.3, 1.72)).toBe(false);
      }
    }
  });
  it('bajo un medio bloque alto no se pasa de pie en un hueco de un bloque y medio', () => {
    const m = plano();
    m.cambiar(30, 12, 30, ALTA);
    expect(choca(m, 30.5, 11, 30.5, 0.3, 1.4)).toBe(false);
    expect(choca(m, 30.5, 11, 30.5, 0.3, 1.72)).toBe(true);
  });
  it('agachado baja medio bloque, pero no uno entero', () => {
    const m = plano();
    for (let x = 28; x < 33; x++) { for (let z = 38; z < 42; z++) m.cambiar(x, 11, z, PIEDRA); m.cambiar(x, 11, 37, LOSA); }
    const j = parado(m, [30, 12, 40]);
    mover(j, m, que({ avance: 1, agacha: true }), 5);
    expect(j.pos[1]).toBeCloseTo(11);
    const otro = plano();
    for (let x = 28; x < 33; x++) for (let z = 38; z < 42; z++) otro.cambiar(x, 11, z, PIEDRA);
    const k = parado(otro, [30, 12, 40]);
    mover(k, otro, que({ avance: 1, agacha: true }), 5);
    expect(k.pos[1]).toBeCloseTo(12);
  });
  it('los objetos quedan apoyados encima', () => {
    const m = plano(), c = new Caidos();
    m.cambiar(30, 11, 30, LOSA);
    c.soltar(PIEDRA, 1, [30.5, 13, 30.5]);
    for (let k = 0; k < 120; k++) c.actualizar(m, [0, 11, 0], 1 / 60, () => {});
    expect([...c.lista][0]!.pos[1]).toBeCloseTo(11.5);
  });
  it('los animales suben y la gente del pueblo encuentra el camino', () => {
    const m = plano();
    for (let k = 0; k < 3; k++) { for (let y = 11; y < 11 + k; y++) m.cambiar(30, y, 30 + k, PIEDRA); m.cambiar(30, 11 + k, 30 + k, con('escalera', 0)); }
    for (let z = 33; z < 36; z++) m.cambiar(30, 13, z, PIEDRA);
    const a = new Andante([30.5, 11, 28.5], 0.26, 1.7);
    for (let k = 0; k < 60 * 4 && a.pos[2] < 34; k++) {
      a.andar(m, 0, 1, 1.7, 1 / 60, true);
      if (a.enSuelo) expect(celdaDe(m, a.pos)).not.toBeNull();
    }
    expect(a.pos[1]).toBeCloseTo(14, 1);
    expect(alcanzar(m, [30, 11, 28], 5000, (p) => p.join() === '30,14,34').hallado).not.toBeNull();
  });
});

describe('apuntar y poner', () => {
  it('el rayo pega en la parte llena y pasa por el hueco', () => {
    const m = plano();
    m.cambiar(30, 11, 30, LOSA);
    m.cambiar(30, 11, 29, PIEDRA);
    const arriba = rayo(m, [30.5, 13, 30.5], [0, -1, 0], 5)!;
    expect(arriba.normal).toEqual([0, 1, 0]);
    expect(arriba.punto[1]).toBeCloseTo(11.5);
    expect(rayo(m, [30.5, 11.7, 33], [0, 0, -1], 5)!.pos).toEqual([30, 11, 29]);
    expect(rayo(m, [30.5, 11.2, 33], [0, 0, -1], 5)!).toMatchObject({ pos: [30, 11, 30], normal: [0, 0, 1] });
    expect(rayo(m, [30.5, 11.2, 33], [0, 0, -1], 1.9)).toBeNull();
  });
  it('la escalera y el techo suben hacia donde se mira', () => {
    for (const clase of ['escalera', 'techo'] as const) RUMBOS.forEach(([x, z], k) => {
      const yaw = Math.atan2(x, -z), def = registro.def(con(clase, 0));
      expect(rumboDe(yaw)).toBe(k);
      expect(registro.formas[def.alColocar!({ jugador: { yaw } } as Juego, {} as never)]).toEqual({ clase, rumbo: k });
    });
  });
  it('el medio bloque queda abajo o arriba según dónde se apunte', () => {
    const pone = (normal: Vec3, y: number) => registro.def(LOSA).alColocar!({} as Juego, { pos: [5, 11, 5], normal, num: 1, punto: [5, y, 5] });
    expect(pone([0, 1, 0], 12)).toBe(LOSA);
    expect(pone([0, -1, 0], 11)).toBe(ALTA);
    expect(pone([1, 0, 0], 11.2)).toBe(LOSA);
    expect(pone([1, 0, 0], 11.8)).toBe(ALTA);
  });
  it('al romperlos se recupera el que se lleva en la mochila', () => {
    for (const b of registro.bloques) if (b?.forma && !b.colocable) {
      const [id] = Object.keys(b.suelta!);
      expect(registro.def(registro.num(id!)).colocable).toBe(true);
      expect(registro.def(registro.num(id!)).nombre).toBe(b.nombre);
    }
    expect(registro.bloques.filter((b) => b?.forma && !b.id.startsWith('ciudades:'))).toHaveLength(30);
    expect(BLOQUES - registro.bloques.length).toBeGreaterThan(60);
  });
});

describe('casas', () => {
  it('un techo a dos aguas y una pared de medios bloques cierran la casa', () => {
    const m = plano(), CAMA = registro.num('pueblo:cama'), PUERTA = registro.num('pueblo:puerta');
    // Por dentro va de 31 a 34 en x y en z.
    for (let x = 30; x <= 35; x++) for (let z = 30; z <= 35; z++) {
      if (x === 30 || x === 35 || z === 30 || z === 35) { m.cambiar(x, 11, z, PIEDRA); m.cambiar(x, 12, z, LOSA); }
      const k = Math.min(x - 30, 35 - x);
      m.cambiar(x, 13 + k, z, con('techo', x < 33 ? 1 : 3));
      if (z === 30 || z === 35) for (let y = 13; y < 13 + k; y++) m.cambiar(x, y, z, PIEDRA);
    }
    m.cambiar(32, 12, 30, 0); m.cambiar(32, 11, 30, PUERTA);
    m.cambiar(31, 11, 34, CAMA); m.cambiar(34, 12, 34, registro.num('base:lampara'));
    expect(reconocer(m, [31, 11, 34], CAMA, PUERTA).falta).toBeNull();
    m.cambiar(32, 15, 32, 0);
    expect(reconocer(m, [31, 11, 34], CAMA, PUERTA).falta).toBe('cerrar');
  });
});

describe('dibujo', () => {
  /** Suma de las áreas con su dirección: en un cuerpo cerrado da cero. También revisa que cada cara mire para afuera. */
  const revisar = (m: Mundo) => {
    const g = geometriaDe(mallar(m, trozoEn(5, 5))), p = g.getAttribute('position').array, c = g.getAttribute('aCara'), i = g.index!.array, suma = [0, 0, 0];
    let volumen = 0;
    for (let t = 0; t < i.length; t += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => [0, 1, 2].map((e) => p[i[t + k]! * 3 + e]!)) as [number[], number[], number[]];
      const u = b.map((v, e) => v - a[e]!), w = d.map((v, e) => v - a[e]!);
      const s = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
      const cara = c.getX(i[t]!) & 15, r = RUMBOS[cara - 6], dir = r ? [-r[0], 1, -r[1]] : [0, 1, 2].map((e) => (e === cara >> 1 ? (cara & 1 ? -1 : 1) : 0));
      if (Math.hypot(...s) > 0) { const pro = s.reduce((q, v, e) => q + v * dir[e]!, 0) / Math.hypot(...s) / Math.hypot(...dir); expect(pro).toBeCloseTo(1); }
      s.forEach((v, e) => { suma[e]! += v / 2; });
      volumen += s.reduce((q, v, e) => q + v * a[e]!, 0) / 6;
    }
    suma.forEach((v) => expect(v).toBeCloseTo(0));
    return volumen;
  };
  const solo = (...puestos: [Vec3, number][]) => { const m = new Mundo(registro); for (const [q, num] of puestos) m.cambiar(...q, num); return m; };
  it('cada forma es un cuerpo cerrado, con el volumen que corresponde', () => {
    expect(revisar(solo([[5, 5, 5], LOSA]))).toBeCloseTo(0.5);
    expect(revisar(solo([[5, 5, 5], ALTA]))).toBeCloseTo(0.5);
    for (let r = 0; r < 4; r++) {
      expect(revisar(solo([[5, 5, 5], con('escalera', r)]))).toBeCloseTo(0.75);
      expect(revisar(solo([[5, 5, 5], con('techo', r)]))).toBeCloseTo(0.5);
    }
  });
  it('en las esquinas doblan solas, hacia afuera y hacia adentro', () => {
    for (let a = 0; a < 4; a++) for (const b of [(a + 1) % 4, (a + 3) % 4]) {
      const [dx, dz] = RUMBOS[a]!, de = (clase: 'escalera' | 'techo', lado: number) => revisar(solo([[5, 5, 5], con(clase, a)], [[5 + dx * lado, 5, 5 + dz * lado], con(clase, b)]));
      expect(de('escalera', 1)).toBeCloseTo(0.625 + 0.75);
      expect(de('escalera', -1)).toBeCloseTo(0.875 + 0.75);
      expect(de('techo', 1)).toBeCloseTo(1 / 3 + 0.5);
      expect(de('techo', -1)).toBeCloseTo(2 / 3 + 0.5);
    }
  });
  it('no esconden la cara del bloque de al lado y usan pocas caras', () => {
    const caras = (m: Mundo) => mallar(m, trozoEn(5, 5)).length / BYTES / 4;
    expect(caras(solo([[5, 5, 5], PIEDRA], [[6, 5, 5], LOSA]))).toBe(6 + 5);
    for (const b of registro.bloques) if (b?.forma) expect(caras(solo([[5, 5, 5], b.num]))).toBeLessThanOrEqual(20);
  });
});
