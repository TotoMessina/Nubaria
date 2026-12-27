import { beforeAll, describe, expect, it } from 'vitest';
import { BLOQUES } from '../src/motor/registro';
import { Caidos } from '../src/motor/caidos';
import { rayo } from '../src/motor/fisica';
import { generar } from '../src/motor/generador';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { altoDe, Corriente, empuje, inmerso, regado } from '../src/motor/liquidos';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Andante } from '../src/paquetes/criaturas/andante';
import { respetar, type Ojo } from '../src/paquetes/liquidos/lagunas';
import { parable } from '../src/paquetes/pueblo/caminos';
import { mallarLiquido } from '../src/render/liquidos';

const registro = crearRegistro(paquetes), PIEDRA = registro.num('base:pizarra'), AGUA = registro.num('liquidos:agua'), LAVA = registro.num('liquidos:lava');
/** Piso en y = 10, de 20 a 60. */
const plano = () => {
  const m = new Mundo(registro);
  for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, PIEDRA);
  m.indexar();
  return m;
};
const correr = (m: Mundo, seg = 30, tomar?: (n: number) => void) => {
  const c = new Corriente(m, registro.liquidos, (id) => registro.num(id), (x, y, z, b) => { tomar?.(b); m.cambiar(x, y, z, b); });
  c.despertar();
  for (let t = 0; t < seg; t += 0.1) c.actualizar(0.1);
  return c;
};
const nivel = (m: Mundo, x: number, z: number, y = 11) => m.liquido(x, y, z)?.valor ?? 0;
const pozo = (m: Mundo, hondo: number, r = 3) => { for (let x = 40 - r; x <= 40 + r; x++) for (let z = 40 - r; z <= 40 + r; z++) for (let k = 0; k < hondo; k++) m.cambiar(x, 10 - k, z, AGUA); };
const que = (p: Partial<Intencion> = {}): Intencion => ({ lateral: 0, avance: 0, salta: false, corre: false, ...p });
const mover = (j: Jugador, m: Mundo, i: Intencion, seg: number) => { for (let k = 0; k < seg * 60; k++) j.mover(m, registro, i, 1 / 60); };

describe('correr', () => {
  it('en llano se desparrama perdiendo alto, y al sacar la fuente se seca del todo', () => {
    const m = plano();
    m.cambiar(40, 11, 40, AGUA);
    const c = correr(m);
    expect([0, 1, 2, 5, 6, 7].map((d) => nivel(m, 40 + d, 40))).toEqual([7, 6, 5, 2, 1, 0]);
    expect(nivel(m, 42, 43)).toBe(2);
    expect(m.liquidos.size).toBe(85);
    expect(c.quieta).toBe(true);
    m.cambiar(40, 11, 40, 0);
    correr(m);
    expect(m.liquidos.size).toBe(0);
  });
  it('una pared lo frena y un hueco en la pared lo deja pasar', () => {
    const m = plano();
    for (let z = 20; z < 60; z++) m.cambiar(42, 11, z, PIEDRA);
    m.cambiar(40, 11, 40, AGUA);
    correr(m);
    expect([...m.liquidos.keys()].every((i) => m.posicion(i)[0] < 42)).toBe(true);
    m.cambiar(42, 11, 40, 0);
    correr(m);
    expect(nivel(m, 43, 40)).toBe(4);
  });
  it('va hacia el desnivel, cae, y abajo vuelve a correr', () => {
    const m = plano();
    for (let x = 30; x < 40; x++) for (let z = 36; z < 45; z++) for (let y = 11; y < 15; y++) m.cambiar(x, y, z, PIEDRA);
    m.cambiar(37, 15, 40, AGUA);
    correr(m);
    expect(nivel(m, 39, 40, 15)).toBe(5);
    expect(nivel(m, 36, 40, 15)).toBe(0);
    expect(m.liquido(40, 13, 40)?.clase).toBe('cae');
    expect(empuje(m, 38, 15, 40)[0]).toBeGreaterThan(0.9);
    expect(nivel(m, 41, 40)).toBe(6);
  });
  it('desde el borde del mundo flotante cae hasta el fondo y no se desparrama en el aire', () => {
    const m = plano();
    m.cambiar(59, 11, 40, AGUA);
    correr(m);
    for (let y = 0; y < 11; y++) expect(m.liquido(60, y, 40)?.clase).toBe('cae');
    expect(m.liquido(61, 5, 40)).toBeUndefined();
  });
  it('un pozo de tres con agua en las puntas no se acaba; uno de dos baldes sueltos, sí', () => {
    const m = plano();
    for (const x of [39, 40, 41]) m.cambiar(x, 10, 40, 0);
    m.cambiar(39, 10, 40, AGUA); m.cambiar(41, 10, 40, AGUA);
    correr(m, 3);
    expect(m.get(40, 10, 40)).toBe(AGUA);
    m.cambiar(40, 10, 40, 0);
    correr(m, 3);
    expect(m.get(40, 10, 40)).toBe(AGUA);
    m.cambiar(30, 10, 30, AGUA);
    m.cambiar(30, 10, 30, 0);
    correr(m, 3);
    expect(m.get(30, 10, 30)).toBe(0);
  });
  it('la lava corre menos, y al tocar agua se hace obsidiana si estaba quieta', () => {
    const m = plano();
    m.cambiar(40, 11, 40, LAVA);
    correr(m);
    expect(m.liquidos.size).toBe(25);
    m.cambiar(41, 11, 40, AGUA);
    correr(m);
    expect(m.get(40, 11, 40)).toBe(registro.num('volcan:obsidiana'));
    expect([...m.liquidos.values()].some((n) => registro.niveles[n]!.def.id === 'liquidos:lava')).toBe(false);
  });
  it('no arrastra plantas ni muebles, y se puede construir adentro', () => {
    const m = plano(), planta = registro.num('jardin:baya-3');
    m.cambiar(41, 11, 40, planta);
    m.cambiar(40, 11, 40, AGUA);
    correr(m);
    expect(m.get(41, 11, 40)).toBe(planta);
    m.cambiar(40, 11, 40, PIEDRA);
    correr(m);
    expect(m.liquidos.size).toBe(0);
  });
  it('quieta no gasta y no vuelve a escribir nada', () => {
    const m = plano();
    pozo(m, 2);
    correr(m);
    let n = 0;
    correr(m, 10, () => n++);
    expect(n).toBe(0);
  });
});

describe('estar en el agua', () => {
  it('se flota con la cabeza afuera, se bucea agachado y se sale por la orilla', () => {
    const m = plano();
    for (let x = 30; x < 50; x++) for (let z = 30; z < 50; z++) for (let y = 5; y < 8; y++) m.cambiar(x, y, z, PIEDRA);
    pozo(m, 4);
    const j = new Jugador();
    j.pos = [40.5, 12, 40.5];
    mover(j, m, que(), 4);
    expect(j.nadando).toBe(true);
    expect(j.sumergido).toBe(false);
    expect(j.mojado!.hondo).toBeCloseTo(1.3, 0);
    mover(j, m, que({ agacha: true }), 1.5);
    expect(j.sumergido).toBe(true);
    mover(j, m, que({ salta: true, avance: 1 }), 5);
    expect(j.pos[1]).toBeGreaterThanOrEqual(11);
    expect(j.pos[2]).toBeLessThan(37);
    expect(j.mojado).toBeNull();
  });
  it('amortigua la caída', () => {
    const golpe = (agua: boolean) => {
      const m = plano(); let peor = 0;
      if (agua) pozo(m, 2);
      const j = new Jugador();
      j.pos = [40.5, 45, 40.5];
      j.alPisar = (_, c) => { peor = Math.max(peor, c); };
      mover(j, m, que(), 6);
      return peor;
    };
    expect(golpe(false)).toBeGreaterThan(20);
    expect(golpe(true)).toBe(0);
  });
  it('la corriente empuja a quien juega y a los objetos, que flotan', () => {
    const m = plano();
    for (let x = 30; x < 50; x++) for (const z of [39, 41]) m.cambiar(x, 11, z, PIEDRA);
    m.cambiar(39, 11, 40, PIEDRA); m.cambiar(40, 11, 40, AGUA);
    correr(m);
    const j = new Jugador();
    j.pos = [41.5, 11, 40.5];
    mover(j, m, que(), 3);
    expect(j.pos[0]).toBeGreaterThan(42.5);
    const c = new Caidos();
    c.soltar(PIEDRA, 1, [41.5, 11.5, 40.5]);
    for (let k = 0; k < 240; k++) c.actualizar(m, [0, 0, 0], 1 / 60, () => {});
    expect([...c.lista][0]!.pos[0]).toBeGreaterThan(43);
    const quieta = plano(), d = new Caidos();
    pozo(quieta, 2);
    d.soltar(PIEDRA, 1, [40.5, 9.1, 40.5]);
    for (let k = 0; k < 240; k++) d.actualizar(quieta, [0, 0, 0], 1 / 60, () => {});
    expect([...d.lista][0]!.pos[1]).toBeGreaterThan(10.3);
  });
  it('los animales flotan y salen; la gente del pueblo no camina por lo hondo ni por la lava', () => {
    const m = plano();
    pozo(m, 2);
    const a = new Andante([40.5, 9, 40.5], 0.3, 0.8);
    for (let k = 0; k < 60 * 6; k++) a.andar(m, 1, 0, 1.5, 1 / 60, false);
    expect(a.pos[0]).toBeGreaterThan(44);
    expect(a.pos[1]).toBeCloseTo(11, 1);
    expect(parable(m, 40, 9, 40)).toBe(false);
    m.cambiar(50, 11, 50, LAVA);
    expect(parable(m, 50, 11, 50)).toBe(false);
    m.cambiar(50, 11, 50, AGUA);
    expect(parable(m, 50, 11, 50)).toBe(true);
  });
  it('la mira pasa de largo, salvo con el balde', () => {
    const m = plano();
    pozo(m, 1);
    expect(rayo(m, [40.5, 13, 40.5], [0, -1, 0], 6)!.pos).toEqual([40, 9, 40]);
    expect(rayo(m, [40.5, 13, 40.5], [0, -1, 0], 6, false, true)!.pos).toEqual([40, 10, 40]);
  });
  it('riega hasta cuatro bloques', () => {
    const m = plano();
    m.cambiar(40, 10, 40, AGUA);
    expect(regado(m, [44, 11, 40])).toBe(true);
    expect(regado(m, [45, 11, 40])).toBe(false);
    m.cambiar(40, 10, 40, LAVA);
    expect(regado(m, [41, 11, 40])).toBe(false);
  });
});

describe('dibujo', () => {
  it('sólo caras de afuera, finitas, y sin mostrar las de adentro de la laguna', () => {
    const m = plano();
    pozo(m, 2);
    const d = mallarLiquido(m, [...m.liquidos.keys()]);
    expect(d.pos.length / 12).toBe(49);
    expect(d.pos.every(Number.isFinite)).toBe(true);
    m.cambiar(50, 11, 50, AGUA);
    correr(m);
    const e = mallarLiquido(m, [...m.liquidos.keys()]);
    expect(e.pos.every(Number.isFinite)).toBe(true);
    // Cada triángulo mira para el lado de su normal.
    for (let i = 0; i < e.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => e.pos.slice(e.indices[i + k]! * 3, e.indices[i + k]! * 3 + 3)) as [number[], number[], number[]], n = e.normal.slice(e.indices[i]! * 3, e.indices[i]! * 3 + 3);
      const u = b.map((v, k) => v - a[k]!), w = c.map((v, k) => v - a[k]!);
      expect((u[1]! * w[2]! - u[2]! * w[1]!) * n[0]! + (u[2]! * w[0]! - u[0]! * w[2]!) * n[1]! + (u[0]! * w[1]! - u[1]! * w[0]!) * n[2]!).toBeGreaterThan(-1e-9);
    }
  });
  it('una celda llena tiene más alto que una que recién llega', () => {
    const m = plano();
    m.cambiar(40, 11, 40, AGUA);
    correr(m);
    expect(altoDe(m, 40, 11, 40)).toBeGreaterThan(altoDe(m, 45, 11, 40));
    expect(inmerso(m, [40.5, 11, 40.5])!.hondo).toBeCloseTo(0.88);
  });
});

describe('en el mundo', () => {
  let hechos: { s: number; mundo: Mundo; ojos: Ojo[]; islas: ReturnType<typeof generar>['islas']; pueblos: { centro: number[] }[] | undefined }[];
  beforeAll(() => { hechos = [1, 2, 7].map((s) => { const g = generar(registro, s); g.mundo.indexar(); return { s, mundo: g.mundo, islas: g.islas, ojos: g.datos.liquidos as Ojo[], pueblos: g.datos.vecindad as { centro: number[] }[] | undefined }; }); }, 180000);
  it('hay lagunas cerca del inicio, cascadas y lava, y al empezar no se mueve nada', () => {
    for (const { mundo, ojos, islas } of hechos) {
      const de = (c: Ojo['clase']) => ojos.filter((o) => o.clase === c), centro = islas.find((i) => i.tipo === 'central')!;
      expect(de('laguna').length).toBeGreaterThan(6);
      expect(de('cascada').length).toBeGreaterThan(2);
      expect(de('lava').length).toBeGreaterThan(2);
      expect(de('laguna').some((o) => Math.hypot(o.pos[0] - centro.x, o.pos[2] - centro.z) < centro.r)).toBe(true);
      let n = 0;
      correr(mundo, 5, () => n++);
      expect(n).toBe(0);
    }
  });
  it('no inundan los pueblos vecinos', () => {
    for (const { ojos, pueblos } of hechos) for (const p of pueblos ?? []) for (const o of ojos) if (o.clase !== 'lava') expect(Math.hypot(o.pos[0] - p.centro[0]!, o.pos[2] - p.centro[2]!)).toBeGreaterThan(17);
  });
  it('en una partida de antes se saca lo que quedó cerca de lo construido', () => {
    const { datos, mundo } = generar(registro, 2), ojos = datos.liquidos as Ojo[], cerca = ojos.find((o) => o.clase === 'laguna')!, [x, y, z] = cerca.pos;
    mundo.celdas[mundo.indice(x, y + 3, z)] = PIEDRA;
    mundo.cambios.set(mundo.indice(x, y + 3, z), PIEDRA);
    mundo.indexar();
    const quedan = respetar(mundo, ojos);
    expect(quedan).not.toContain(cerca);
    expect(quedan.length).toBeGreaterThan(ojos.length - 4);
    for (const [i, num] of cerca.antes) expect(mundo.celdas[i]).toBe(num);
  });
  it('entra en el límite de bloques', () => expect(BLOQUES - registro.bloques.length).toBeGreaterThan(40));
});
