import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Bote, cuanto, flota } from '../src/paquetes/botes/bote';
import { Grua } from '../src/paquetes/muelles/grua';
import { alAgua, chico, puesto } from '../src/paquetes/puerto/dibujo';
import { BOLSA, entregar, falta, LISTAS, nuevoDia, paga, PLAZO, precio, PRIMA, Puesto, type Encargo, type Libro } from '../src/paquetes/puerto/trato';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30, HARINA = 'molienda:harina', PAN = 'cocina:pan', T = 'base:tabla', RARO = 'base:musgo';
const existe = (id: string) => registro.existe(id), azarDe = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const encargo = (id: string, pide: number, soles = 20): Encargo => ({ id, pide, van: 0, enBote: 0, soles, quien: 'Alguien', dias: PLAZO });
const libro = (...encargos: Encargo[]): Libro => ({ encargos, bolsa: BOLSA });
/** Una laguna y un canal que dobla: termina en (40, 10, 34). */
const canal = () => {
  const m = new Mundo(registro);
  for (let x = 10; x < 50; x++) for (let z = 10; z < 45; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, n('base:musgo'));
  for (let x = 14; x < 20; x++) for (let z = 21; z < 27; z++) m.poner(x, 10, z, n('liquidos:agua'));
  for (let x = 20; x <= 40; x++) m.poner(x, 10, 24, n('liquidos:canal'));
  for (let z = 25; z <= 34; z++) m.poner(40, 10, z, n('liquidos:canal'));
  m.indexar();
  new Canales(m).asentar();
  return m;
};
const LUGAR: Vec3 = [41, 11, 33], punta = (carga: Record<string, number>) => new Bote([40.5, 10.76, 34.5], 0, carga);

describe('los encargos', () => {
  it('uno de cada lista, posibles, y pagan más que vender suelto', () => {
    for (let s = 1; s < 80; s++) {
      const l = nuevoDia(existe, ['A'], azarDe(s * 7919));
      expect(l.encargos.length).toBe(LISTAS.length);
      expect(new Set(l.encargos.map((e) => e.id)).size).toBe(LISTAS.length);
      for (const e of l.encargos) {
        const [lote, soles] = precio(e.id)!;
        expect([existe(e.id), e.pide % lote, e.pide > 0 && e.pide <= 60], e.id).toEqual([true, 0, true]);
        expect(e.soles).toBeGreaterThanOrEqual((e.pide / lote) * soles * PRIMA);
      }
    }
  });
  it('sin empezar vencen; empezados esperan, y no se repiten', () => {
    const azar = azarDe(5);
    let l = nuevoDia(existe, ['A'], azar);
    const [a, b] = l.encargos as [Encargo, Encargo];
    entregar(l, a.id, 1, false, []);
    for (let d = 0; d < PLAZO; d++) l = nuevoDia(existe, ['B'], azar, l);
    expect(l.encargos.find((e) => e.id === a.id)).toMatchObject({ van: 1, quien: 'A' });
    expect(l.encargos.some((e) => e.quien === 'A' && e.id === b.id)).toBe(false);
    expect(l.encargos.length).toBe(LISTAS.length);
  });
  it('lo que llega en bote se paga mejor, y no se toma de más', () => {
    const l = libro(encargo(HARINA, 10)), listos: Encargo[] = [];
    expect([entregar(l, HARINA, 6, true, listos), entregar(l, T, 5, true, listos), entregar(l, HARINA, 9, false, listos)]).toEqual([6, 0, 4]);
    expect([l.encargos.length, listos.length, paga(listos[0]!)]).toEqual([0, 1, 23]);
  });
});

describe('el puesto', () => {
  const correr = (m: Mundo, p: Puesto, l: Libro, b: Bote, seg: number) => { const listos: Encargo[] = []; let gana = 0; for (let k = 0; k < seg / DT; k++) { b.esperar(m, DT); gana += p.actualizar(DT, l, [b], listos); } return { listos, gana }; };
  it('saca del bote sólo lo encargado', () => {
    const b = punta({ [T]: 9, [HARINA]: 30 }), l = libro(encargo(HARINA, 20)), p = new Puesto(LUGAR), { listos, gana } = correr(canal(), p, l, b, 15);
    expect([b.carga, listos.length, gana, p.cosas]).toEqual([{ [T]: 9, [HARINA]: 10 }, 1, 0, {}]);
  });
  it('si se lo piden vende el resto hasta donde alcanza la bolsa, y lo que nadie compra queda en el bote', () => {
    const b = punta({ [RARO]: 2, [HARINA]: 120 }), l = libro(encargo(HARINA, 20)), p = new Puesto(LUGAR, true), { gana } = correr(canal(), p, l, b, 90);
    expect([b.carga, gana, l.bolsa, p.cosas]).toEqual([{ [RARO]: 2 }, BOLSA, 0, { [HARINA]: 20 }]);
  });
  it('no toca el bote si alguien lo rema ni si está lejos', () => {
    const l = libro(encargo(HARINA, 20)), p = new Puesto(LUGAR, true), b = punta({ [HARINA]: 5 });
    b.abordo = true;
    for (let k = 0; k < 90; k++) p.actualizar(DT, l, [b, new Bote([30.5, 10.76, 24.5], 0, { [HARINA]: 5 })], []);
    expect([b.carga[HARINA], falta(l.encargos[0]!)]).toEqual([5, 20]);
  });
  it('con una grúa que carga, el bote hace los viajes solo y no se pierde nada', () => {
    const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0), g = new Grua([22, 11, 25], false, { [HARINA]: 40 }), p = new Puesto(LUGAR), l = libro(encargo(HARINA, 60)), listos: Encargo[] = [];
    for (let k = 0; k < 260 / DT; k++) { if (k === Math.round(110 / DT)) g.meter(HARINA, 20); b.esperar(m, DT); g.actualizar(DT, [b]); p.actualizar(DT, l, [b], listos); }
    expect([listos.length, listos[0]?.enBote, cuanto(g.todo) + cuanto(b.carga)]).toEqual([1, 60, 0]);
    expect(b.pos[0]).toBeLessThan(25);
  });
});

/** Un juego de mentira, con lo justo para el paquete. */
const jugar = (m: Mundo, lleva: Record<string, number> = {}) => {
  const piso: [string, number][] = [], avisos: string[] = [], dialogos: Dialogo[] = [], mochila = { ...lleva };
  const j = {
    mundo: m, registro, hora: 0.5, visibilidad: 60, distancia: 0, creativo: false, datos: {}, render: { objetos: new THREE.Group() }, jugador: { pos: [40, 11, 33], ojos: [40, 12, 33], viento: [0, 0, 0], agachado: false },
    caidos: { lista: new Set(), soltar: (num: number, k: number) => piso.push([registro.def(num).id, k]) }, eventos: { emitir() {} }, guardar() {}, avisar: (t: string) => avisos.push(t), hablar: (d: Dialogo) => dialogos.push(d),
    inventario: { cuentaDe: (id: string) => mochila[id] ?? 0, gastar: (num: number, k: number) => { const id = registro.def(num).id; if ((mochila[id] ?? 0) < k) return false; mochila[id]! -= k; return true; }, sumar: (num: number, k: number) => { const id = registro.def(num).id; mochila[id] = (mochila[id] ?? 0) + k; } },
  } as unknown as Juego;
  const tocar = (texto: RegExp) => dialogos.at(-1)!.opciones.find((o) => texto.test(o.texto))!.accion!();
  return { j, piso, avisos, dialogos, mochila, tocar };
};
const s = registro.sistemas.find((x) => x.id === 'puerto')!, def = () => registro.def(n('puerto:mercado'));
const arca = (j: Juego) => registro.sistemas.find((x) => x.id === 'pueblo')!.guardar!(j) as { soles: number };
const abierto = (l: Libro, lleva: Record<string, number> = {}, puestos: unknown[] = []) => {
  const m = canal(), x = jugar(m, lleva);
  m.cambiar(...LUGAR, n('puerto:mercado'));
  s.cargar!(x.j, { libro: l, puestos });
  s.iniciar!(x.j);
  arca(x.j).soles = 0;
  return { ...x, m };
};

describe('en el juego', () => {
  it('cobra en los soles del pueblo lo que llega en bote', () => {
    const { j, avisos } = abierto(libro(encargo(HARINA, 16))), b = punta({ [HARINA]: 16 });
    flota.add(b);
    for (let t = 0; t < 4; t += DT) { b.esperar(j.mundo, DT); s.actualizar!(j, DT); }
    flota.delete(b);
    expect([arca(j).soles, avisos.length, b.vuelve]).toEqual([25, 1, true]);
  });
  it('a mano se entrega de a partes y se vende suelto', () => {
    const { j, mochila, tocar } = abierto(libro(encargo(HARINA, 10), encargo('no:existe', 3)), { [HARINA]: 4, [PAN]: 20 });
    def().alUsar!(j, LUGAR);
    tocar(/^Entregar 4/);
    expect([mochila[HARINA], arca(j).soles]).toEqual([0, 0]);
    mochila[HARINA] = 30;
    def().alUsar!(j, LUGAR);
    tocar(/^Entregar 6/);
    expect([mochila[HARINA], arca(j).soles]).toEqual([24, 20]);
    tocar(/^Vender$/); tocar(/Pan casero/);
    expect([mochila[PAN], arca(j).soles]).toEqual([7, 20 + 39]);
  });
  it('guarda, y al romperlo deja lo que esperaba en el piso', () => {
    const puestos = [{ pos: LUGAR, compra: true, cosas: { [HARINA]: 3, 'no:existe': 2 } }], { j, m, piso } = abierto({ encargos: [], bolsa: 0 }, {}, puestos);
    expect(JSON.parse(JSON.stringify(s.guardar!(j)))).toEqual({ libro: { encargos: [], bolsa: 0 }, puestos: [{ pos: LUGAR, compra: true, cosas: { [HARINA]: 3 } }] });
    m.cambiar(...LUGAR, 0);
    s.actualizar!(j, DT);
    expect(piso).toEqual([[HARINA, 3]]);
  });
  it('a la mañana trae encargos nuevos, y otra partida empieza de cero', () => {
    const { j } = abierto({ encargos: [], bolsa: 0 }), l = () => (s.guardar!(j) as { libro: Libro | null }).libro;
    j.hora = 0.95; s.actualizar!(j, DT);
    j.hora = 0.01; s.actualizar!(j, DT);
    expect([l()!.encargos.length, l()!.bolsa]).toEqual([LISTAS.length, BOLSA]);
    Object.assign(j, { mundo: canal() });
    s.iniciar!(j);
    expect(l()).toBeNull();
  });
  it.skipIf(!registro.sistemas.some((x) => x.id === 'maquinas'))('una tolva arriba le deja sólo lo que pide', () => {
    const { j, m } = abierto(libro(encargo(HARINA, 10))), q = registro.sistemas.find((x) => x.id === 'maquinas')!;
    m.cambiar(41, 13, 33, n('maquinas:caja')); m.cambiar(41, 12, 33, n('maquinas:tolva'));
    q.cargar!(j, { cajas: [['41,13,33', { entra: { [HARINA]: 14 }, sale: {}, avance: 0, lena: 0 }]] });
    q.iniciar!(j);
    for (let t = 0; t < 20; t += DT) { q.actualizar!(j, DT); s.actualizar!(j, DT); }
    expect(arca(j).soles).toBe(20);
  });
  // Va última: el segundo registro se queda con los enchufes de las tolvas.
  it('sin pueblos lleva su propia caja y la guarda', () => {
    const solo = crearRegistro(paquetes.filter((p) => ['base', 'botes', 'muelles', 'puerto'].includes(p.id))), q = solo.sistemas.find((x) => x.id === 'puerto')!, m = new Mundo(solo), { j } = jugar(m, { [T]: 9 });
    Object.assign(j, { registro: solo });
    m.cambiar(...LUGAR, solo.num('puerto:mercado'));
    q.cargar!(j, { libro: libro(encargo(T, 9)), puestos: [], caja: 5 });
    q.iniciar!(j);
    (j.inventario as unknown as { gastar: () => boolean }).gastar = () => true;
    const vistos: Dialogo[] = [];
    j.hablar = (d) => { vistos.push(d); };
    solo.def(solo.num('puerto:mercado')).alUsar!(j, LUGAR);
    vistos[0]!.opciones.find((o) => /^Entregar 9/.test(o.texto))!.accion!();
    expect(q.guardar!(j)).toEqual({ caja: 25, libro: { encargos: [], bolsa: BOLSA }, puestos: [] });
  });
});

it('mira a tierra, es liviano y todo lo que nombra tiene precio', () => {
  expect(alAgua(canal(), LUGAR)).toBeGreaterThanOrEqual(0);
  expect(alAgua(canal(), [30, 11, 40])).toBe(-1);
  const g = puesto();
  g.computeBoundingBox();
  expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true);
  expect(g.getAttribute('position').count).toBeLessThan(3500);
  chico();
  for (const id of LISTAS.flat()) if (existe(id)) expect(precio(id), id).toBeDefined();
});
