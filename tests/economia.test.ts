import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { bolsaDe, comer, COMIDA, ENTRA, LABORES, nuevoDia, porciones, posible, PRECIOS, SALE, total, trabajar, venta, type Cosas } from '../src/paquetes/pueblo/economia';
import { alDia, alguienNuevo, OFICIOS, type Datos } from '../src/paquetes/pueblo/gente';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';
import { repartirPuestos } from '../src/paquetes/pueblo/registro';
import { tratos, type Caja } from '../src/paquetes/pueblo/tratos';

const registro = crearRegistro(paquetes), JORNADA = (SALE - ENTRA) * 480;
const persona = (id: number, oficio: string): Datos => ({ ...alguienNuevo([], id, [40.5, 11, 40.5], () => 0.3), oficio });
/** Una jornada entera de trabajo sin caminar. */
const jornada = (d: Datos, dep: Cosas, cupo = 1000) => { for (let s = 0; s < JORNADA; s += 0.5) trabajar(d, dep, cupo, 0.5); };
const valor = (c: Cosas) => Object.entries(c).reduce((s, [id, k]) => s + (k * PRECIOS[id]![1]) / PRECIOS[id]![0], 0);

it('todo lo que se hace, se usa, se come y se vende existe y tiene precio', () => {
  expect(Object.keys(LABORES).sort()).toEqual(OFICIOS.map((o) => o.id).sort());
  for (const o of OFICIOS) expect(posible(registro, o.id), o.id).toBe(true);
  for (const id of [...Object.keys(PRECIOS), ...Object.keys(COMIDA), ...Object.values(LABORES).flatMap((l) => [...l.hace, l.usa ?? {}].flatMap((c) => Object.keys(c)))]) {
    expect(registro.existe(id), id).toBe(true);
    expect(PRECIOS[id], id).toBeDefined();
  }
});

describe('trabajo', () => {
  it('cada oficio deja algo por día, y los que usan material valen más de lo que gastan', () => {
    // Quien lleva los botes no hace nada nuevo: mueve lo que ya hay.
    for (const o of OFICIOS.filter((x) => x.id !== 'bote')) {
      const l = LABORES[o.id]!, dep: Cosas = Object.fromEntries(Object.keys(l.usa ?? {}).map((id) => [id, 50])), antes = valor(dep);
      jornada(persona(1, o.id), dep);
      expect(valor(dep) - antes, o.id).toBeGreaterThan(1);
      expect(valor(dep) - antes, o.id).toBeLessThan(12);
    }
  });
  it('sin material no arranca, con el almacén lleno para, y sigue cuando se arregla', () => {
    const d = persona(1, 'obra'), dep: Cosas = {};
    expect(trabajar(d, dep, 80, 999).parada).toBe('material');
    dep['base:arcilla'] = 3;
    expect(trabajar(d, dep, 80, 999).hizo).toEqual({ 'base:ladrillo': 4 });
    expect(dep).toEqual({ 'base:ladrillo': 4 });
    expect(trabajar(persona(2, 'telar'), dep, 4, 999).parada).toBe('lleno');
  });
  it('un almacén nunca se pasa de su lugar', () => {
    const dep: Cosas = {}, gente = OFICIOS.map((o, i) => persona(i, o.id));
    for (let k = 0; k < 20; k++) for (const d of gente) jornada(d, dep, 80);
    expect(total(dep)).toBeLessThanOrEqual(80);
  });
  it('quien cultiva da de comer a varios, y la comida sencilla se gasta primero', () => {
    const dep: Cosas = {};
    jornada(persona(1, 'huerta'), dep);
    expect(porciones(dep)).toBeGreaterThanOrEqual(3);
    const mesa: Cosas = { 'pesca:guiso': 1, 'jardin:baya': 2 };
    expect(comer(mesa, 2)).toBe(true);
    expect(mesa).toEqual({ 'pesca:guiso': 1 });
    expect(comer(mesa, 4)).toBe(false);
    expect(mesa).toEqual({});
  });
  it('va a su puesto, se para al lado, trabaja y a la tarde lo deja', () => {
    const m = new Mundo(registro), puesto: Vec3 = [30, 11, 30], n = registro.num('pueblo:puesto');
    for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
    m.indexar();
    m.cambiar(...puesto, n);
    const d = { ...persona(1, 'telar'), puesto }, p = new Poblador(d), e: Entorno = { noche: false, jornada: true, plaza: [40, 11, 40], quien: [58, 11, 58], visitas: [], estorba: (x, y, z) => m.get(x, y, z) === n };
    for (let k = 0; k < 40 * 60; k++) { p.actualizar(m, e, 1 / 60); }
    expect(p.animo).toBe('trabaja');
    expect(Math.hypot(p.cuerpo.pos[0] - 30.5, p.cuerpo.pos[2] - 30.5)).toBeGreaterThan(0.7);
    p.actualizar(m, { ...e, jornada: false }, 1 / 60);
    expect(p.animo).not.toBe('trabaja');
    // Encerrado no llega, y lo dice en vez de quedarse trabado.
    for (let x = 29; x < 32; x++) for (let z = 29; z < 32; z++) if (x !== 30 || z !== 30) for (const y of [11, 12, 13]) m.cambiar(x, y, z, 1);
    for (let k = 0; k < 60 * 60; k++) p.actualizar(m, e, 1 / 60);
    expect(p.sinPaso).toBe(true);
  });
  it('un puesto por persona, y cada quien conserva el suyo', () => {
    const a = persona(1, 'telar'), b = persona(2, 'obra'), c = persona(3, 'pesca');
    b.puesto = [5, 5, 5];
    repartirPuestos([[4, 5, 5], [5, 5, 5]], [a, b, c]);
    expect([a.puesto, b.puesto, c.puesto]).toEqual([[4, 5, 5], [5, 5, 5], null]);
    repartirPuestos([[4, 5, 5]], [a, b, c]);
    expect(b.puesto).toBeNull();
  });
  it('los vecinos de una partida anterior a los oficios quedan al día', () => {
    const { nivel, puesto, avance, vuelta, ...viejo } = persona(1, 'telar');
    expect(alDia(viejo)).toEqual({ ...viejo, nivel, puesto, avance, vuelta });
  });
});

describe('mercado', () => {
  it('los pedidos se pueden pagar, valen más que vender suelto y crecen con el pueblo', () => {
    let chico = 0, grande = 0;
    for (let k = 0; k < 300; k++) for (const n of [2, 10]) {
      const m = nuevoDia(registro, Array.from({ length: n }, (_, i) => OFICIOS[i % 8]!.id), Math.random);
      expect([m.pedidos.length, m.ofertas.length, new Set(m.ofertas.map((o) => o.id)).size]).toEqual([3, 4, 4]);
      for (const p of m.pedidos) { expect(p.soles).toBeGreaterThan(valor(p.pide)); expect(total(p.pide)).toBeLessThan(80); if (n === 2) chico += p.soles; else grande += p.soles; }
    }
    expect(grande).toBeGreaterThan(chico * 1.3);
  });
  it('un pedido sin cumplir dura tres días y uno cumplido se reemplaza al otro', () => {
    const uno = nuevoDia(registro, ['telar'], Math.random).pedidos;
    uno[0]!.hecho = true;
    const dos = nuevoDia(registro, ['telar'], Math.random, uno).pedidos, tres = nuevoDia(registro, ['telar'], Math.random, dos).pedidos, cuatro = nuevoDia(registro, ['telar'], Math.random, tres).pedidos;
    expect(dos.map((p) => p.dias)).toEqual([2, 2, 3]);
    expect(tres.map((p) => p.dias)).toEqual([1, 1, 2]);
    expect(cuatro.map((p) => p.dias)).toEqual([1, 3, 3]);
  });
  it('comprar para revender no da ganancia', () => {
    for (let k = 0; k < 200; k++) for (const o of nuevoDia(registro, [], Math.random).ofertas) {
      expect(registro.existe(o.id)).toBe(true);
      if (PRECIOS[o.id]) expect(valor({ [o.id]: o.cantidad }), o.id).toBeLessThan(o.soles);
    }
  });
  it('se vende por lotes enteros y hasta donde le alcanza al mercader', () => {
    expect(venta({ 'base:tabla': 11 }, 'base:tabla', 99)).toEqual({ cantidad: 9, soles: 3 });
    expect(venta({ 'pesca:guiso': 9 }, 'pesca:guiso', 12)).toEqual({ cantidad: 2, soles: 10 });
    expect(bolsaDe(6)).toBeGreaterThan(bolsaDe(1));
  });
});

describe('tratos', () => {
  const armar = () => {
    const inventario = new Inventario(registro, new Eventos());
    let d: Dialogo | null = null;
    const j = { registro, inventario, eventos: { emitir() {} }, guardar() {}, hablar(x: Dialogo) { d = x; } } as unknown as Juego;
    const g: Caja & { soles: number } = { deposito: {}, soles: 0, gente: [persona(1, 'telar')], mercado: { bolsa: 5, pedidos: [{ pide: { 'base:tabla': 6 }, soles: 4, quien: 'Alguien', hecho: false, dias: 3 }], ofertas: [{ id: 'cofres:engranaje', cantidad: 1, soles: 8, vendida: false }] } };
    const t = tratos(j, g, g, 20), elegir = (texto: RegExp) => { const o = d!.opciones.find((x) => texto.test(x.texto)); if (!o) throw Error(`${texto} no está en: ${d!.opciones.map((x) => x.texto).join(' | ')}`); o.accion?.(); };
    return { inventario, g, t, elegir, dicho: () => d! };
  };
  it('dejar y llevar no crean ni pierden nada, y respetan el lugar', () => {
    const { inventario: i, g, t, elegir } = armar(), tabla = registro.num('base:tabla');
    i.sumar(tabla, 30);
    t.almacen(); elegir(/Dejar/); elegir(/^Tabla/);
    expect([g.deposito['base:tabla'], i.cuenta(tabla)]).toEqual([20, 10]);
    t.almacen(); elegir(/Llevar/); elegir(/^Tabla/);
    expect([g.deposito, i.cuenta(tabla)]).toEqual([{}, 30]);
  });
  it('entregar, vender y comprar mueven los soles justos, y un pedido se cobra una vez', () => {
    const { inventario: i, g, t, elegir, dicho } = armar();
    t.mercado();
    expect(() => elegir(/Entregar/)).toThrow();
    g.deposito = { 'base:tabla': 12, 'base:nubita': 9 };
    t.mercado(); elegir(/Entregar/);
    expect([g.soles, g.deposito['base:tabla']]).toEqual([4, 6]);
    expect(() => elegir(/Entregar/)).toThrow();
    elegir(/Vender/); elegir(/Lana/);
    expect([g.soles, g.mercado!.bolsa, g.deposito['base:nubita']]).toEqual([9, 0, 4]);
    expect(dicho().opciones.length).toBe(1);
    t.mercado(); elegir(/Comprar/); elegir(/Engranaje/);
    expect([g.soles, i.cuentaDe('cofres:engranaje'), dicho().opciones.length]).toEqual([1, 1, 1]);
  });
  it('mejorar cobra y sube hasta el tope; cambiar de oficio empieza de cero', () => {
    const { g, t } = armar(), d = g.gente[0]!, op = (r: RegExp) => t.mejoras(d).find((o) => r.test(o.texto));
    expect(op(/Mejorar/)).toBeUndefined();
    g.soles = 85;
    op(/Mejorar/)!.accion!(); op(/Mejorar/)!.accion!();
    expect([d.nivel, g.soles, op(/Mejorar/)]).toEqual([2, 5, undefined]);
  });
});
