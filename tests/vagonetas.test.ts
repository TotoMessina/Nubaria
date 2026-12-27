import { describe, expect, it } from 'vitest';
import { generar, generarLejos } from '../src/motor/generador';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { botinDeVuelta } from '../src/paquetes/estructuras/botin';
import { type Cual, type Estructura, IMPULSOR, MAPA, RIEL, trofeo } from '../src/paquetes/estructuras/plano';
import { jefeDe } from '../src/paquetes/estructuras/regreso';
import { POR_CORAZON } from '../src/paquetes/pueblo/vida';
import { estadoNuevo } from '../src/paquetes/vecindad/trato';
import type { Poblado } from '../src/paquetes/vecindad/trazado';
import { Vecino } from '../src/paquetes/vecindad/vecino';
import { anden, CUESTA, EMPUJA, formaDe, IMPULSA, lados, tramos, unida, Vagoneta, type Via } from '../src/paquetes/estructuras/vias';

const registro = crearRegistro(paquetes), num = (id: string) => registro.num(id), DT = 1 / 60, IMP = num(IMPULSOR);
const quieto: Intencion = { avance: 0, lateral: 0, salta: false, corre: false } as Intencion;
const via = (m: Mundo): Via => (x, y, z) => [num(RIEL), IMP].includes(m.get(x, y, z));
/** Un mundo con piso y los rieles que se digan. */
function campo(rieles: Vec3[], impulsores: Vec3[] = []) {
  const m = new Mundo(registro), piedra = num('base:pizarra');
  for (const [x, y, z] of [...rieles, ...impulsores]) m.poner(x, y - 1, z, piedra);
  for (const p of rieles) m.poner(...p, num(RIEL));
  for (const p of impulsores) m.poner(...p, IMP);
  return m;
}
const poner = (m: Mundo, p: Vec3, yaw: number) => { const v = new Vagoneta([...p], via(m), (x, y, z) => m.get(x, y, z) === IMP); v.apuntar(yaw); return v; };
const recta = (n: number, y = 20): Vec3[] => Array.from({ length: n }, (_, i) => [50 + i, y, 50]);
const ESTE = Math.PI / 2;

describe('los rieles', () => {
  it('se unen de a pares, doblan y suben escalones', () => {
    const m = campo([[50, 20, 50], [51, 20, 50], [52, 21, 50], [52, 21, 51]]), v = via(m);
    expect(lados(formaDe(v, [51, 20, 50]))).toEqual([2, 1, 0, 0]);
    expect(lados(formaDe(v, [52, 21, 50]))).toEqual([0, 1, 1, 0]);
    for (const p of [[50, 20, 50], [51, 20, 50], [52, 21, 50], [52, 21, 51]] as Vec3[]) for (let k = 0; k < 4; k++) { const o = unida(v, p, k); if (o) expect(unida(v, o, k ^ 1)).toEqual(p); }
    expect(tramos(formaDe(v, [52, 21, 50]))).toHaveLength(1);
  });
});

describe('andar', () => {
  const viajar = (m: Mundo, v: Vagoneta, seg: number, i: Partial<Intencion>, yaw: number) => {
    const j = new Jugador(); j.yaw = yaw; v.subir(j);
    for (let t = 0; t < seg; t += DT) v.llevar(j, m, { ...quieto, ...i }, DT);
    return j;
  };
  it('se empuja hacia donde se mira, frena en la punta y no se sale', () => {
    const m = campo(recta(20)), v = poner(m, [52, 20, 50], ESTE);
    viajar(m, v, 1.5, { avance: 1 }, ESTE);
    expect(v.v).toBeGreaterThan(4); expect(v.v).toBeLessThanOrEqual(EMPUJA);
    viajar(m, v, 8, { avance: 1 }, ESTE);
    expect(v.celda).toEqual([69, 20, 50]); expect(v.v).toBe(0); expect(v.t).toBeCloseTo(0.5);
    viajar(m, v, 8, { avance: -1 }, ESTE);
    expect(v.celda).toEqual([50, 20, 50]);
  });
  it('en un cruce dobla para donde se mira', () => {
    const cruz = [...recta(9), [54, 20, 51], [54, 20, 52], [54, 20, 53], [54, 20, 49], [54, 20, 48]] as Vec3[];
    for (const [lateral, z] of [[1, 53], [-1, 48]] as const) { const m = campo(cruz), v = poner(m, [50, 20, 50], ESTE); viajar(m, v, 4, { avance: 1, lateral }, ESTE); expect(v.celda).toEqual([54, 20, z]); }
    const m = campo(cruz), v = poner(m, [50, 20, 50], ESTE); viajar(m, v, 4, { avance: 1 }, ESTE); expect(v.celda).toEqual([58, 20, 50]);
  });
  it('baja sola una cuesta, y el impulsor acelera', () => {
    const cuesta = Array.from({ length: 8 }, (_, i): Vec3 => [50 + i, 27 - i, 50]), llano = Array.from({ length: 12 }, (_, i): Vec3 => [58 + i, 20, 50]);
    const m = campo([...cuesta, ...llano]), v = poner(m, [51, 26, 50], ESTE);
    let mas = 0;
    for (let t = 0; t < 6; t += DT) { v.esperar(m, DT); mas = Math.max(mas, v.v); }
    expect(v.celda[0]).toBeGreaterThan(57); expect(mas).toBeGreaterThan(5); expect(mas).toBeLessThanOrEqual(CUESTA);
    const r = recta(30), m2 = campo(r.slice(0, 5).concat(r.slice(15)), r.slice(5, 15)), w = poner(m2, [50, 20, 50], ESTE), j = new Jugador();
    j.yaw = ESTE; w.subir(j); mas = 0;
    for (let t = 0; t < 3; t += DT) { w.llevar(j, m2, { ...quieto, avance: 1 }, DT); mas = Math.max(mas, w.v); }
    expect(mas).toBeGreaterThan(EMPUJA + 2); expect(mas).toBeLessThanOrEqual(IMPULSA);
  });
  it('dos no se enciman, y sin riel queda suelta', () => {
    const m = campo(recta(12)), a = poner(m, [50, 20, 50], ESTE), b = poner(m, [55, 20, 50], ESTE);
    a.otras = b.otras = () => [a, b];
    viajar(m, a, 3, { avance: 1 }, ESTE);
    expect(b.pos[0] - a.pos[0]).toBeGreaterThan(0.95);
    m.poner(...b.celda, 0); b.esperar(m, DT);
    expect(b.suelta).toBe(true);
  });
});

it('en todas las minas se baja en vagoneta hasta el fondo, y se vuelve a subir', () => {
  for (const [s, l] of [[1, 0], [7, 0], [12345, 0], [9, 3]] as const) {
    const { mundo: m, datos } = l ? generarLejos(registro, s, l) : generar(registro, s), e = (datos.estructuras as Estructura[]).find((x) => x.id === 'mina')!, d = `semilla ${s}`;
    expect(e.estacion, d).toBeDefined();
    expect(registro.def(m.get(...e.estacion!)).id, d).toBe(RIEL);
    // Se recorre todo lo unido, y se anota de dónde se vino para poder guiar.
    const v = via(m), vino = new Map<string, Vec3 | null>([[e.estacion!.join(), null]]), cola: Vec3[] = [e.estacion!];
    for (const p of cola) for (let k = 0; k < 4; k++) { const o = unida(v, p, k); if (o && !vino.has(o.join())) { vino.set(o.join(), p); cola.push(o); } }
    for (const y of [-8, -16, -22]) expect(cola.some((c) => c[1] === e.centro[1] - 1 + y), `${d}, nivel ${y}`).toBe(true);
    const fondo = cola.find((c) => c[1] === e.centro[1] - 1 - 22)!, baja: Vec3[] = [];
    for (let q: Vec3 | null = fondo; q; q = vino.get(q.join())!) baja.unshift(q);
    for (const camino of [baja, [...baja].reverse()]) {
      const c = poner(m, camino[0]!, Math.atan2(camino[1]![0] - camino[0]![0], camino[0]![2] - camino[1]![2])), j = new Jugador();
      c.subir(j);
      let t = 0;
      for (; t < 60 && c.celda.join() !== camino.at(-1)!.join(); t += DT) {
        const i = camino.findIndex((p) => p.join() === c.celda.join()), va = camino[i + 2] ?? camino[i + 1];
        // Mira hacia el riel que sigue, como haría quien la maneja.
        if (va) j.yaw = Math.atan2(va[0] + 0.5 - c.pos[0], c.pos[2] - va[2] - 0.5);
        c.llevar(j, m, { ...quieto, avance: 1 }, DT);
      }
      expect(c.celda, `${d}, en ${t.toFixed(0)} s`).toEqual(camino.at(-1));
      expect(m.solido(...(anden(m, c.pos, j.yaw).map((n, k) => Math.floor(n) - (k === 1 ? 1 : 0)) as Vec3))).toBe(true);
    }
  }
}, 240000);

describe('los jefes que vuelven', () => {
  const TODAS: Cual[] = ['mina', 'abandonada', 'templo', 'mazmorra'], existe = (id: string) => registro.existe(id);
  it('cada vez aguantan más, hasta un tope', () => {
    for (const id of TODAS) {
      const vida = [0, 1, 2, 5, 9].map((n) => jefeDe(id, n).extra.rasgos!.vida!);
      expect(vida[0]! < vida[1]! && vida[1]! < vida[2]! && vida[2]! < vida[3]!).toBe(true);
      expect(vida[4]).toBe(vida[3]);
      expect(jefeDe(id, 1).extra.rasgos!.nombre).toMatch(/ II$/);
    }
  });
  it('dejan su trofeo una vez, y después algo distinto', () => {
    for (const id of TODAS) {
      const l = [1, 2, 3, 4].map((n) => botinDeVuelta(existe, 5, id, n));
      expect(l.map((x) => x.some(([c]) => c === trofeo(id)))).toEqual([true, false, false, false]);
      expect(l[1]!.some(([c]) => c === MAPA)).toBe(true);
      for (const x of l) { expect(x.length).toBeGreaterThanOrEqual(4); for (const [c, k] of x) { expect(existe(c)).toBe(true); expect(k).toBeGreaterThan(0); } }
    }
  });
});

it('un pueblo que ya te conoce vende el mapa, y sólo si queda algo por encontrar', () => {
  const { datos } = generar(registro, 1), t = (datos.vecindad as Poblado[])[0]!, arca = { soles: 20 }, e = { ...estadoNuevo(), amistad: POR_CORAZON }, v = new Vecino(0, t, e, () => arca, 1);
  let dicho: Dialogo | null = null, faltan: unknown[] = [{ id: 'estructura:templo', nombre: 'Templo', pos: [90, 30, 0], cerca: 16 }, { id: 'ruina:1', nombre: 'Ruina', pos: [1, 30, 0], cerca: 9 }];
  const inventario = new Inventario(registro, { emitir() {} } as never), marcados: string[] = [];
  const j = { registro, inventario, jugador: { pos: [0, 30, 0] }, datos: { mapa: { faltan: () => faltan, revelar: (l: { id: string }) => marcados.push(l.id) } }, hablar: (d: Dialogo) => { dicho = d; }, avisar: () => undefined, guardar: () => undefined, eventos: { emitir: () => undefined }, interactuables: new Set(), golpeables: new Set() } as unknown as Juego;
  const compra = () => dicho!.opciones.find((o) => o.texto === 'Comprar un mapa del tesoro');
  v.comerciar(j);
  compra()!.accion!();
  expect([arca.soles, inventario.cuentaDe(MAPA)]).toEqual([6, 1]);
  expect(compra()).toBeUndefined();
  // Al leerlo marca primero una estructura, aunque haya una ruina más cerca.
  expect(registro.def(num(MAPA)).enMano!(j, null)).toBe(true);
  expect(marcados).toEqual(['estructura:templo']);
  faltan = []; arca.soles = 50; v.comerciar(j);
  expect(compra()).toBeUndefined();
  expect(registro.def(num(MAPA)).enMano!(j, null)).toBe(false);
});
