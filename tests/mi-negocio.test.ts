import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Sistema, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { contar, meter, poner, quitar } from '../src/paquetes/negocio/deposito';
import { resena } from '../src/paquetes/negocio/frases';
import { esMueble, frente, mirar, MOSTRADOR } from '../src/paquetes/negocio/lugar';
import { amanecer, CARTA, elegir, estrellas, falta, type Local, lugares, NIVELES, nuevo, opinar, type Paso, propina, puntuar, type Rubro, RUBROS, seVende, sueldo, vale, viene, type Vista } from '../src/paquetes/negocio/reglas';
import { Salon } from '../src/paquetes/negocio/salon';
import type { Empleado } from '../src/paquetes/propiedades/empleados';
import { alguienNuevo } from '../src/paquetes/pueblo/gente';
import { Poblador } from '../src/paquetes/pueblo/poblador';
import { CARACTERES, type Caracter } from '../src/paquetes/trato/reglas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), PUERTA = n('pueblo:puerta'), RUBRO = Object.keys(RUBROS) as Rubro[];
const NUM = { mostrador: n(MOSTRADOR), puerta: PUERTA, id: (k: number) => registro.def(k).id, mueble: (k: number) => esMueble(registro, k), asientos: { silla: n('muebles:silla'), sillon: n('necesidades:sillon'), mesa: n('muebles:mesa'), fuego: n('muebles:hogar') } };
const CAJA: Vec3 = [33, 11, 33];
/** Isla plana con un local de 7 × 7, la puerta hacia -z, una lámpara y el mostrador. */
const armar = () => {
  const m = new Mundo(registro);
  for (let x = 14; x < 60; x++) for (let z = 14; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
  m.indexar();
  for (let i = -1; i <= 7; i++) for (let k = -1; k <= 7; k++) {
    m.cambiar(30 + i, 14, 30 + k, 1);
    if (i < 0 || k < 0 || i === 7 || k === 7) for (let y = 11; y < 14; y++) m.cambiar(30 + i, y, 30 + k, 1);
  }
  m.cambiar(31, 12, 29, 0); m.cambiar(31, 11, 29, PUERTA); m.cambiar(30, 13, 30, n('base:lampara')); m.cambiar(...CAJA, NUM.mostrador);
  return m;
};
const vista = (v: Partial<Vista> = {}): Vista => ({ cuentas: { piso: 65, luces: 5, ventanas: 5, muebles: [], adornos: ['a', 'b', 'c'], repetidos: 0 }, equipo: [], asientos: 4, ...v });
const paso = (p: Partial<Paso> = {}): Paso => ({ nota: puntuar('comedor', vista()), precio: 1, atencion: 'vos', dePie: false, surtido: 2, nada: false, caracter: 'tranquilo', ...p });
const persona = (puesto: 'ventas' | 'compras', rasgo: Empleado['rasgo'] = 'puntual'): Empleado => ({ nombre: 'Ema', ella: true, semilla: 5, puesto, rasgo, dias: 0 });

describe('las reglas de un local propio', () => {
  it('cada rubro pide cosas que existen, y su equipo se puede completar', () => {
    for (const k of RUBRO) {
      for (const [patron, clase, , ejemplo] of RUBROS[k].equipo) { expect(registro.existe(ejemplo), ejemplo).toBe(true); expect(patron.test(ejemplo), clase).toBe(true); }
      const v = vista({ cuentas: { piso: 70, luces: 9, ventanas: 9, muebles: [], adornos: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], repetidos: 9 }, equipo: RUBROS[k].equipo.map((e) => e[1]) }), t = puntuar(k, v);
      expect([t.total, t.nivel, falta(k, v, t)]).toEqual([100, NIVELES.length - 1, '']);
    }
  });
  it('en cada rubro se vende algo, y nunca diamante ni lo que no tiene precio', () => {
    for (const k of RUBRO) {
      expect(registro.bloques.filter((b) => b && seVende(k, b.id)).length, k).toBeGreaterThan(10);
      for (const id of ['base:esquirla', 'pesca:luna', 'base:moneda', 'base:musgo']) expect(seVende(k, id), id).toBe(false);
    }
    expect([seVende('comedor', 'cocina:pan'), seVende('comedor', 'jardin:nabo'), seVende('almacen', 'jardin:nabo'), seVende('almacen', 'cocina:pan'), seVende('taller', 'maquinas:chapa')]).toEqual([true, false, true, false, true]);
  });
  it('un comedor sin sillas lo primero que necesita son sillas', () => { const v = vista({ asientos: 0 }); expect(falta('comedor', v, puntuar('comedor', v))).toContain('sillas'); });
  it('se lleva lo que hay, le alcanza, y en un lugar mejor paga más', () => {
    for (let i = 0; i < 300; i++) {
      const hay = { 'cocina:pan': 1, 'cocina:pizza': 5, 'jardin:nabo': 9 }, p = elegir('comedor', hay, 0, 1)!;
      expect(p.id).not.toBe('jardin:nabo');
      expect(p.cantidad).toBeLessThanOrEqual(hay[p.id as 'cocina:pan']);
      expect(p.paga).toBeGreaterThan(0);
    }
    const con = (nivel: number, precio: number) => elegir('comedor', { 'cocina:pan': 9 }, nivel, precio, () => 0.99)!.paga;
    expect(con(4, 1)).toBeGreaterThan(con(0, 1));
    expect(con(2, 2)).toBeGreaterThan(con(2, 0));
    expect(elegir('comedor', {}, 4, 1)).toBeNull();
  });
  it('atender, cobrar justo, tener sillas y un local lindo dejan mejor opinión', () => {
    const e = (p: Partial<Paso>) => estrellas(paso(p));
    for (const caracter of Object.keys(CARACTERES) as Caracter[]) {
      expect(e({ caracter })).toBeGreaterThan(e({ caracter, atencion: 'nadie' }));
      expect(e({ caracter, precio: 0 })).toBeGreaterThanOrEqual(e({ caracter, precio: 2 }));
      expect(e({ caracter })).toBeGreaterThanOrEqual(e({ caracter, dePie: true }));
      expect(e({ caracter, nada: true })).toBeLessThanOrEqual(2);
      for (const precio of CARTA.keys()) for (const atencion of ['vos', 'empleado', 'nadie'] as const) { const x = e({ caracter, precio, atencion }); expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(5); }
    }
    expect([propina(6, 5, 'vos') > 0, propina(6, 5, 'empleado'), propina(6, 2, 'vos')]).toEqual([true, 0, 0]);
  });
  it('siempre dicen algo, y la fama se mueve de a poco', () => {
    for (const k of RUBRO) for (const nada of [true, false]) for (const dePie of [true, false]) for (const atencion of ['vos', 'nadie'] as const) for (const x of [1, 3, 5]) for (const z of [0, 0.5, 0.999]) expect(resena(k, paso({ nada, dePie, atencion }), x, () => z).length).toBeGreaterThan(10);
    const l = nuevo(CAJA);
    for (let i = 0; i < 40; i++) { const antes = l.fama; opinar(l, { dia: 1, nombre: 'x', estrellas: 5, texto: '' }); expect(l.fama - antes).toBeLessThan(0.4); }
    expect(l.fama).toBeGreaterThan(4.8);
    expect(l.opiniones.length).toBeLessThan(10);
    expect(viene(2, 5)).toBeGreaterThan(viene(2, 1));
  });
  it('cada mañana se pagan los sueldos y se repone lo vendido, sin gastar más de lo que hay', () => {
    for (const caja of [0, 5, 40, 200]) {
      const l: Local = { ...nuevo(CAJA), caja, salio: { 'cocina:pan': 6, 'cocina:pizza': 2 }, hoy: 4, entro: 30, gente: [persona('ventas'), persona('compras')] }, m = amanecer(l, 2, (id, k) => meter(l.cosas, id, k, () => 64));
      expect(l.caja).toBe(caja - m.sueldos - m.compras);
      expect(l.caja).toBeGreaterThanOrEqual(0);
      expect(contar(l.cosas)).toEqual(m.trajo);
      expect([l.hoy, l.entro, l.salio]).toEqual([0, 0, {}]);
      if (caja === 200) expect(m.trajo).toEqual({ 'cocina:pan': 6, 'cocina:pizza': 2 });
    }
  });
  it('quien no cobra tres mañanas seguidas se va, y de a una persona', () => {
    const l: Local = { ...nuevo(CAJA), gente: [persona('ventas'), persona('compras')] }, van = [1, 2, 3, 4].map(() => amanecer(l, 2, () => 0).seFue?.puesto);
    expect(van).toEqual([undefined, undefined, 'compras', undefined]);
    expect([lugares(0), lugares(1), lugares(4)]).toEqual([0, 1, 2]);
    expect(sueldo(3, persona('ventas', 'dormilon'))).toBeLessThan(sueldo(3, persona('ventas')));
  });
  it('el depósito no inventa ni pierde nada', () => {
    const l: Local['cosas'] = [null, null];
    expect([meter(l, 'a:a', 70, () => 64), poner(l, 1, 'b:b', 3, () => 64), quitar(l, 'a:a', 66), quitar(l, 'a:a', 9)]).toEqual([70, 0, 66, 4]);
    expect(l).toEqual([null, null]);
  });
});

describe('mirar un local', () => {
  it('encuentra la caja, quien atiende va enfrente, y la gente baja afuera', () => {
    const m = armar(), s = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    expect(s.falta).toBeNull();
    expect(s.mostradores).toEqual([CAJA]);
    expect(s.caja).not.toEqual(s.detras);
    expect(s.afuera.length).toBeGreaterThan(20);
    for (const p of s.afuera) expect(s.casa.celdas.has(m.indice(...p))).toBe(false);
    const f = frente(m, s)!;
    expect([f.pos[2], f.mira]).toEqual([28, [0, -1]]);
  });
  it('nadie se para arriba de la barra ni espera del lado de quien atiende', () => {
    const m = armar(); for (const x of [31, 32, 34, 35]) m.cambiar(x, 11, 33, n('negocio:barra'));
    const s = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    for (const p of [...s.rincones, ...s.afuera, s.caja!, s.detras!]) expect(p[1], p.join()).toBe(11);
    expect(s.caja![2]).toBe(32); expect(s.detras![2]).toBe(34);
    expect(s.rincones.length).toBeGreaterThan(5);
    for (const p of s.rincones) expect(p[2]).toBeLessThan(34);
  });
  it('dice qué falta: cerrar, puerta o por dónde entrar', () => {
    const roto = armar(); roto.cambiar(34, 14, 34, 0);
    expect(mirar({ mundo: roto }, CAJA, 'taller', NUM).falta).toBe('cerrar');
    const ciego = armar(); ciego.cambiar(31, 11, 29, 1); ciego.cambiar(31, 12, 29, 1);
    expect(mirar({ mundo: ciego }, CAJA, 'taller', NUM).falta).toBe('puerta');
    const tapado = armar(); for (let y = 11; y < 14; y++) for (let x = 30; x < 33; x++) tapado.cambiar(x, y, 28, 1);
    expect(mirar({ mundo: tapado }, CAJA, 'taller', NUM).falta).toBe('paso');
  });
  it('lo que se agrega sube la nota', () => {
    const m = armar(), nota = () => mirar({ mundo: m }, CAJA, 'comedor', NUM).nota.total, notas = [nota()];
    for (const [x, y, z, id] of [[34, 11, 33, 'negocio:barra'], [36, 11, 36, 'muebles:mesa'], [35, 11, 36, 'muebles:silla'], [30, 11, 36, 'baules:cofre'], [37, 12, 32, 'muebles:ventana'], [32, 11, 31, 'muebles:alfombra']] as const) { m.cambiar(x, y, z, n(id)); notas.push(nota()); }
    for (let i = 1; i < notas.length; i++) expect(notas[i]!, `paso ${i}`).toBeGreaterThan(notas[i - 1]!);
  });
});

/** Lo mínimo del juego para que ande un salón. */
const escenario = (m: Mundo, creativo = false) => {
  const avisos: string[] = [], logros: string[] = [], inventario = new Inventario(registro, new Eventos()), oyentes = new Map<string, ((d: never) => void)[]>();
  const j = {
    mundo: m, registro, creativo, hora: 0.1, inventario, interactuables: new Set<Interactuable>(), datos: {} as Record<string, unknown>, dialogo: null as Dialogo | null, ventana: null as unknown, get esNoche() { return j.hora > 0.52; },
    jugador: { pos: [35.5, 11, 31.5] as Vec3, ojos: [35.5, 12.55, 31.5] as Vec3, agachado: false },
    render: { objetos: new THREE.Group(), particulas: { estallar() { /* sin dibujo */ } } }, avisar: (t: string) => avisos.push(t), guardar() { /* no */ },
    hablar(d: Dialogo) { j.dialogo = d; }, abrirVentana(v: unknown) { j.ventana = v; },
    eventos: { emitir: (t: string, d: never) => { if (t === 'logro') logros.push((d as { que: string }).que); oyentes.get(t)?.forEach((f) => f(d)); }, on: (t: string, f: (d: never) => void) => { oyentes.set(t, [...(oyentes.get(t) ?? []), f]); return () => undefined; } },
  };
  return { j, juego: j as unknown as Juego, avisos, logros };
};
const DT = 1 / 20;
const lleno = (rubro: Rubro = 'comedor', id = 'cocina:pan'): Local => { const l: Local = { ...nuevo(CAJA), rubro, nombre: 'Prueba' }; l.cosas[0] = [id, 40]; return l; };
const salonDe = (l: Local) => new Salon(l, { nombre: (id) => id, hablarCon() { /* no */ }, cambio() { /* no */ }, dia: () => 5 });

describe('la gente en el local', () => {
  it('entra por la puerta, pide, come sentada, opina, paga y se va; atender da propina', () => {
    const m = armar(); m.cambiar(35, 11, 35, n('muebles:silla'));
    const { j, juego, logros } = escenario(m), l = lleno(), s = salonDe(l), visto = mirar({ mundo: m }, CAJA, 'comedor', NUM), sala = { ...visto, nota: { ...visto.nota, total: 90, nivel: 4 } };
    let sentado = false, atendidos = 0, juntos = 0, atravesó = false;
    const paso = (hasta: number) => { for (let t = 0; t < hasta; t += DT) {
      j.hora += DT / 480;
      s.actualizar(juego, sala, true, DT);
      juntos = Math.max(juntos, s.clientes.length);
      for (const c of s.clientes) { const [x, y, z] = c.cuerpo.pos; if (y > 11.4 && y < 12.6 && Math.hypot(x - 33.5, z - 33.5) < 0.6) atravesó = true; if (y < 11.6 && m.solido(Math.floor(x), Math.floor(y + 0.2), Math.floor(z))) atravesó = true; if (c.fase === 'come' && Math.hypot(x - 35.5, z - 35.5) < 0.1) sentado = true; }
      if (s.espera && s.atender(juego, sala)) atendidos++;
    } };
    paso(190);
    expect(atendidos).toBeGreaterThan(1);
    expect(l.hoy).toBeGreaterThan(1);
    expect([sentado, atravesó]).toEqual([true, false]);
    expect(l.caja).toBeGreaterThan(0);
    expect(l.caja).toBe(l.entro);
    expect(contar(l.cosas)['cocina:pan']! + l.salio['cocina:pan']!).toBe(40);
    expect(l.opiniones[0]!.texto.length).toBeGreaterThan(5);
    expect(logros).toContain('atender');
    expect(j.inventario.cuentaDe('base:moneda')).toBeGreaterThan(0);
    // Al cerrar terminan los que están y no entra nadie más.
    j.hora = 0.47;
    paso(110);
    expect([s.clientes.length, j.interactuables.size]).toEqual([0, 0]);
    s.liberar(juego);
    expect(j.render.objetos.children).toHaveLength(0);
  });
  it('si nadie atiende se sirven solos, pagan igual y opinan peor', () => {
    const m = armar(), sala = mirar({ mundo: m }, CAJA, 'almacen', NUM), correr = (atiende: boolean) => {
      const { j, juego } = escenario(m), l = lleno('almacen', 'jardin:nabo'), s = salonDe(l);
      for (let t = 0; t < 180; t += DT) { j.hora += DT / 480; s.actualizar(juego, sala, true, DT); if (atiende && s.espera) s.atender(juego, sala); }
      return l;
    };
    const solo = correr(false), bien = correr(true);
    expect(solo.caja).toBeGreaterThan(0);
    expect(solo.fama).toBeLessThan(bien.fama);
  });
  it('sin mercadería, cerrado o de noche no entra nadie', () => {
    const m = armar(), sala = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    for (const [l, hora] of [[{ ...lleno(), cosas: nuevo(CAJA).cosas }, 0.1], [{ ...lleno(), abierto: false }, 0.1], [lleno(), 0.6]] as const) {
      const { j, juego } = escenario(m), s = salonDe(l);
      j.hora = hora;
      for (let t = 0; t < 40; t += DT) { s.actualizar(juego, sala, true, DT); expect(s.clientes).toHaveLength(0); }
    }
  });
  it('de lejos sólo vende si hay alguien que atienda', () => {
    const m = armar(), sala = mirar({ mundo: m }, CAJA, 'comedor', NUM), l = lleno(), { j, juego } = escenario(m), s = salonDe(l), correr = () => { j.hora = 0.05; for (let t = 0; t < 190; t += DT) { j.hora += DT / 480; s.actualizar(juego, sala, false, DT); } };
    correr();
    expect(l.hoy).toBe(0);
    l.gente.push(persona('ventas'));
    correr();
    expect(l.hoy).toBeGreaterThan(0);
    expect([l.caja, j.render.objetos.children.length]).toEqual([l.entro, 0]);
  });
  it('en modo creativo entran y opinan, pero no se cuenta nada', () => {
    const m = armar(), { j, juego, avisos } = escenario(m, true), l = lleno(), s = salonDe(l), sala = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    for (let t = 0; t < 120; t += DT) { j.hora += DT / 480; s.actualizar(juego, sala, true, DT); if (s.espera) s.atender(juego, sala); }
    expect(avisos.some((a) => a.includes('★'))).toBe(true);
    expect([l.caja, l.hoy, contar(l.cosas)['cocina:pan'], j.inventario.cuentaDe('base:moneda')]).toEqual([0, 0, 40, 0]);
  });
  it('si se rompe la pared mientras compran, se van sin trabarse', () => {
    const m = armar(), { j, juego } = escenario(m), l = lleno(), s = salonDe(l), sala = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    for (let t = 0; t < 60 && !s.espera; t += DT) s.actualizar(juego, sala, true, DT);
    expect(s.espera).toBeDefined();
    m.cambiar(34, 14, 34, 0);
    const roto = mirar({ mundo: m }, CAJA, 'comedor', NUM);
    for (let t = 0; t < 40; t += DT) s.actualizar(juego, roto, true, DT);
    expect([s.clientes.length, j.interactuables.size]).toEqual([0, 0]);
  });
  it('un vecino del pueblo también viene, y después sigue con lo suyo', () => {
    const m = armar(), { j, juego } = escenario(m), l = lleno('almacen', 'jardin:nabo'), sala = mirar({ mundo: m }, CAJA, 'almacen', NUM);
    const p = new Poblador({ ...alguienNuevo([], 1, [40.5, 11, 24.5], () => 0.3), cama: [50, 11, 50] }, () => 0.5), charla = { centro: () => p.centro } as Interactuable;
    j.datos.pueblo = { gente: () => [{ p, charla }] };
    // Con azar 0.2 siempre toca alguien del pueblo.
    const s = new Salon(l, { nombre: (id) => id, hablarCon() { /* no */ }, cambio() { /* no */ }, dia: () => 5 }, () => 0.2);
    for (let t = 0; t < 120 && !l.hoy; t += DT) { p.actualizar(m, { noche: false, plaza: [40, 11, 40], quien: [35, 11, 31], visitas: [] }, DT); s.actualizar(juego, sala, true, DT); if (s.espera?.cuerpo.vecino === p) s.atender(juego, sala); }
    expect(l.opiniones[0]?.nombre).toBe(p.datos.nombre);
    expect(Object.keys(l.vino)).toHaveLength(1);
    for (let t = 0; t < 1; t += DT) s.actualizar(juego, sala, true, DT);
    expect(p.cita).toBeNull();
  });
});

describe('el mostrador', () => {
  const sistema = () => registro.sistemas.find((s) => s.id === 'negocio') as Sistema, usar = (juego: Juego, p: Vec3) => registro.def(NUM.mostrador).alUsar!(juego, p), elige = (j: { dialogo: Dialogo | null }, t: string) => { const o = j.dialogo!.opciones.find((x) => x.texto.startsWith(t)); expect(o, `${t} en ${j.dialogo!.opciones.map((x) => x.texto).join(', ')}`).toBeDefined(); o!.accion?.(); };
  it('se abre, se elige el rubro, se guarda, y al mudar el mostrador vuelve todo', () => {
    const m = armar(), { j, juego } = escenario(m), s = sistema();
    s.iniciar!(juego);
    usar(juego, CAJA);
    elige(j, 'Almacén');
    expect(j.dialogo!.nombre).toBe(RUBROS.almacen.nombres[0]);
    elige(j, 'Depósito');
    const v = j.ventana as { recibir(num: number, k: number): number };
    expect([v.recibir(n('jardin:nabo'), 12), v.recibir(n('cocina:pan'), 5)]).toEqual([12, 0]);
    const g = JSON.parse(JSON.stringify(s.guardar!(juego))) as { locales: Local[] };
    expect(contar(g.locales[0]!.cosas)).toEqual({ 'jardin:nabo': 12 });
    // Se saca, no se pierde nada, y se sigue en otro lado.
    m.cambiar(...CAJA, 0);
    s.actualizar!(juego, DT);
    expect((s.guardar!(juego) as { locales: Local[]; guardados: Local[] }).guardados).toHaveLength(1);
    const otro: Vec3 = [35, 11, 34];
    m.cambiar(...otro, NUM.mostrador);
    usar(juego, otro);
    const [l] = (s.guardar!(juego) as { locales: Local[] }).locales;
    expect([l!.pos, contar(l!.cosas)]).toEqual([otro, { 'jardin:nabo': 12 }]);
    // Al abrir la partida sigue ahí; en un mundo nuevo, no.
    s.cargar!(juego, g); s.iniciar!(juego);
    expect((s.guardar!(juego) as { locales: Local[] }).locales).toHaveLength(1);
    s.iniciar!(juego);
    expect((s.guardar!(juego) as { locales: Local[] }).locales).toHaveLength(0);
  });
  it('cambiar de rubro devuelve lo que ya no se vende', () => {
    const m = armar(), { j, juego } = escenario(m), s = sistema();
    s.iniciar!(juego);
    usar(juego, CAJA); elige(j, 'Almacén'); elige(j, 'Depósito');
    (j.ventana as { recibir(num: number, k: number): number }).recibir(n('jardin:nabo'), 7);
    usar(juego, CAJA); elige(j, 'Cambiar de rubro'); elige(j, 'Comedor');
    expect(j.inventario.cuentaDe('jardin:nabo')).toBe(7);
    s.iniciar!(juego);
  });
  it('dos mostradores en la misma pieza son del mismo negocio', () => {
    const m = armar(), { j, juego } = escenario(m), s = sistema(), otro: Vec3 = [35, 11, 34];
    s.iniciar!(juego);
    usar(juego, CAJA); elige(j, 'Taller');
    m.cambiar(...otro, NUM.mostrador);
    usar(juego, otro);
    expect((s.guardar!(juego) as { locales: Local[] }).locales).toHaveLength(1);
    s.iniciar!(juego);
  });
  it('lo que vale una cosa nunca es más de lo que paga el mercado', () => { expect([vale('cocina:pan'), vale('base:tabla')]).toEqual([3, 1 / 3]); });
});
