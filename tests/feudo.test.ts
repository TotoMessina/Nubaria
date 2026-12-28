import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { acomodar, recorrer } from '../src/paquetes/feudo/lugares';
import { CASOS } from '../src/paquetes/feudo/pleitos';
import { abrirPleito, AGUANTA, type Aldeano, amanecer, conNombres, ESPERAN, fallar, feudoDe, GRANERO, guardar, HARTO, IMPUESTOS, JERGON, JUNTA, leer, meta, nuevo, PESADO, porciones, preguntar, PREGUNTAS, repartir, TRABAJOS } from '../src/paquetes/feudo/reglas';
import { alcanzar, caminoA } from '../src/paquetes/pueblo/caminos';
import { armar, r } from './ayuda-reino';

const n = (id: string) => r.num(id), PIEDRA = n('base:pizarra'), TRONO: Vec3 = [48, 11, 48];
const alguien = (id: number, mas: Partial<Aldeano> = {}): Aldeano => ({ id, nombre: `P${id}`, semilla: id * 37, casa: [id, 1, 1], puesto: [id, 1, 5], animo: 65, malos: 0, comio: true, avance: 0, vuelta: 0, ...mas });
const con = (k: number, mas: Partial<ReturnType<typeof nuevo>> = {}) => ({ ...nuevo(), gente: Array.from({ length: k }, (_, i) => alguien(i + 1)), granero: { 'jardin:baya': 100 }, ...mas });

describe('las reglas del feudo', () => {
  it('se paga según el impuesto, sólo quien trabaja, y la caja tiene tope', () => {
    const g = con(4, { impuesto: 2 }); g.gente[0]!.puesto = null;
    expect(amanecer(g, () => 0.5).cobro).toBe(3 * IMPUESTOS[2].monedas);
    for (let i = 0; i < 20; i++) amanecer(g, () => 0.5);
    expect(g.caja).toBe(3 * IMPUESTOS[2].monedas * JUNTA);
  });
  it('con impuesto pesado se quejan, avisan antes y se van de a uno; con uno justo se quedan', () => {
    const g = con(4, { impuesto: PESADO, granero: { 'jardin:baya': 1000 } }); let dia = 0, aviso = 0;
    while (g.gente.length === 4 && dia < 30) { dia++; const m = amanecer(g, () => 0.5); if (m.dudan.length && !aviso) aviso = dia; }
    expect(g.gente).toHaveLength(3); expect(dia).toBeGreaterThan(3); expect(aviso).toBeLessThan(dia);
    const b = con(4, { impuesto: 2, granero: { 'jardin:baya': 1000 } });
    for (let i = 0; i < 40; i++) amanecer(b, () => 0.5);
    expect(b.gente).toHaveLength(4);
    expect(meta(alguien(1, { comio: false, puesto: null }), 2)).toBeGreaterThanOrEqual(HARTO);
  });
  it('sin techo esperan unos días antes de irse', () => {
    const g = con(1); g.gente[0]!.casa = null;
    for (let i = 1; i < AGUANTA; i++) expect(amanecer(g, () => 0.5).seFue).toBeNull();
    expect(amanecer(g, () => 0.5).seFue).toBeTruthy();
  });
  it('se come del granero, y el granero no se pasa', () => {
    const d = { 'jardin:baya': 2, 'molienda:harina': 1, 'base:pizarra': 5 };
    expect(porciones(d)).toBe(3); expect(repartir(d, 5)).toBe(3); expect(d).toEqual({ 'base:pizarra': 5 });
    expect(guardar(d, 'base:arcilla', 999)).toBe(GRANERO - 5);
  });
  it('cada pleito tiene las pistas para resolverlo y no se repite hasta verlos todos', () => {
    const g = con(3), vistos: string[] = [];
    for (let i = 0; i < CASOS.length; i++) { abrirPleito(g, Math.random); vistos.push(g.pleito!.caso); expect(new Set(g.pleito!.quienes).size).toBe(2); }
    expect(new Set(vistos).size).toBe(CASOS.length);
    abrirPleito(g, Math.random); expect(g.pleito).toBeTruthy();
    for (const c of CASOS) { expect(c.testigo[0]).not.toBe(c.testigo[1]); for (const t of [...c.dice, ...c.responde, ...c.testigo]) expect(conNombres(t, g.gente)).not.toMatch(/[{}]/); }
    const p = g.pleito!; expect([0, 0, 1, 2].map((q) => preguntar(p, q)).filter(Boolean)).toHaveLength(PREGUNTAS);
  });
  it('un fallo justo anima a todos; uno injusto se paga', () => {
    const suma = (f: 'bien' | 'mal') => { const g = con(4); abrirPleito(g, () => 0.3); const z = g.pleito!.razon; expect(fallar(g, f === 'bien' ? z : ((1 - z) as 0 | 1))).toBe(f === 'bien'); expect(g.pleito).toBeNull(); return g.gente.reduce((s, a) => s + a.animo, 0); };
    expect(suma('bien')).toBeGreaterThan(65 * 4); expect(suma('mal')).toBeLessThan(65 * 4);
  });
  it('un pleito que nadie escucha se vence, y el que tenía a quien se fue también se cierra', () => {
    const g = con(2, { impuesto: 0 }); abrirPleito(g, () => 0.3);
    for (let i = 1; i < ESPERAN; i++) expect(amanecer(g, () => 0.5).vencio).toBe(false);
    expect(amanecer(g, () => 0.5).vencio).toBe(true);
    abrirPleito(g, () => 0.3); expect(leer({ ...g, gente: [g.gente[0]] }).pleito).toBeNull();
  });
  it('lee partidas viejas o rotas', () => { for (const d of [undefined, null, 3, {}, { impuesto: 99 }]) expect(leer(d)).toEqual(nuevo()); });
});

/** Un llano con una casa de cuatro jergones, un campo de trigo maduro, una muela y una cantera. */
const tierra = () => {
  const m = new Mundo(r);
  for (let x = 0; x < 96; x++) for (let z = 0; z < 96; z++) m.poner(x, 10, z, PIEDRA);
  for (let x = 60; x <= 67; x++) for (let z = 44; z <= 50; z++) { if (x === 60 || x === 67 || z === 44 || z === 50) for (let y = 11; y <= 13; y++) m.cambiar(x, y, z, PIEDRA); m.cambiar(x, 14, z, PIEDRA); }
  m.cambiar(63, 12, 50, 0); m.cambiar(63, 11, 50, n('pueblo:puerta')); m.cambiar(61, 13, 45, n('base:lampara'));
  for (const x of [61, 63, 65, 66]) m.cambiar(x, 11, 45, n(JERGON));
  m.cambiar(48, 11, 66, n(TRABAJOS.campo.bloque));
  for (let x = 45; x <= 51; x++) for (let z = 63; z <= 65; z++) m.cambiar(x, 11, z, n('jardin:trigo-3'));
  m.cambiar(40, 11, 48, n(TRABAJOS.molino.bloque)); m.cambiar(36, 11, 56, n(TRABAJOS.cantera.bloque));
  m.indexar();
  return m;
};
const numeros = { jergon: n(JERGON), puerta: n('pueblo:puerta'), piedra: PIEDRA, puestos: new Map((['campo', 'molino', 'cantera'] as const).map((k) => [n(TRABAJOS[k].bloque), k] as const)), esPlanta: (x: number) => x === n('jardin:trigo-3') };

describe('las tierras', () => {
  it('encuentra camino lejos, igual de corto que buscando por todos lados, y sabe cuándo no hay', () => {
    const m = tierra();
    for (let z = 0; z < 80; z++) for (const y of [11, 12]) m.cambiar(30, y, z, PIEDRA);
    const a: Vec3 = [5, 11, 5], b: Vec3 = [62, 11, 47], ruta = caminoA(m, a, b, 9000)!, todo = alcanzar(m, a, 20000, (p) => p.join() === b.join());
    expect(ruta[0]).toEqual(a); expect(ruta.at(-1)).toEqual(b); expect(ruta).toHaveLength(todo.ruta(todo.hallado!).length);
    for (let i = 1; i < ruta.length; i++) expect(Math.abs(ruta[i]![0] - ruta[i - 1]![0]) + Math.abs(ruta[i]![2] - ruta[i - 1]![2])).toBe(1);
    for (let z = 80; z < 96; z++) for (const y of [11, 12]) m.cambiar(30, y, z, PIEDRA);
    expect(caminoA(m, a, b, 20000)).toBeNull();
  });
  it('reconoce la casa, los jergones y los lugares de trabajo', () => {
    const m = tierra(), v = recorrer(m, TRONO, numeros), gente = [1, 2, 3, 4].map((i) => alguien(i, { casa: null, puesto: null }));
    expect(v.camas).toHaveLength(4); expect(v.falta).toBeNull(); expect(v.puestos.map((p) => p.falta)).toEqual(['', '', '']);
    acomodar(gente, v);
    expect(new Set(gente.map((a) => a.casa!.join())).size).toBe(4);
    expect(new Set(gente.map((a) => a.puesto!.join())).size).toBe(3);
    m.cambiar(61, 13, 45, 0);
    expect(recorrer(m, TRONO, numeros)).toMatchObject({ camas: [], falta: 'luz' });
    expect(recorrer(m, [200, 11, 200], numeros).jergones).toHaveLength(0);
  });
  it('en una partida llega gente, trabaja, duerme en su casa y trae un pleito al trono', () => {
    const m = tierra(), { j } = armar(m), oyen: string[] = [];
    let d: Dialogo | null = null, plata = 50;
    const salon = new Set<number>(); for (let x = 45; x < 52; x++) for (let z = 45; z < 52; z++) salon.add(m.indice(x, 11, z));
    const mochila: Record<string, number> = {};
    const juego = Object.assign(j, {
      hora: 0.05, creativo: false, islas: [], hablar: (x: Dialogo) => { d = x; }, guardar() {}, esBloque: () => true, ponerBloque: (p: Vec3, id: string) => m.cambiar(...p, n(id)),
      inventario: { sinFin: false, casillas: [], cuentaDe: () => plata, gastar: (_: number, k: number) => { plata -= k; return true; }, sumar: (x: number, k: number) => { const id = r.def(x).id; mochila[id] = (mochila[id] ?? 0) + k; } },
      eventos: { emitir() {}, on: (k: string) => oyen.push(k) },
    }) as unknown as Juego & { hora: number; esNoche: boolean };
    j.datos = { reino: { rango: 2, trono: TRONO, nivel: 2, salon } } as never;
    j.jugador.pos = [48.5, 11, 54.5];
    const s = r.sistemas.find((q) => q.id === 'feudo')!, pasar = (seg: number) => { for (let t = 0; t < seg; t += 0.1) s.actualizar!(juego, 0.1); };
    s.iniciar!(juego); pasar(60);
    const g = () => s.guardar!(juego) as ReturnType<typeof nuevo>, volver = () => {};
    expect(g().gente).toHaveLength(0); expect(feudoDe(juego)!.opciones(volver)).toHaveLength(0);
    (j.datos as unknown as { reino: { rango: number } }).reino.rango = 3;
    pasar(200);
    expect(g().gente).toHaveLength(4); expect(new Set(g().gente.map((a) => a.nombre)).size).toBe(4);
    const hay = () => g().gente.map((a) => [...j.interactuables].find((i) => i.nombre === a.nombre)!);
    expect(hay().every(Boolean)).toBe(true);
    // Cosechó de verdad, y con ese trigo hubo harina.
    expect(m.get(45, 11, 63) === n('jardin:trigo-3') && m.get(51, 11, 65) === n('jardin:trigo-3')).toBe(false);
    expect(Object.keys(g().granero)).toEqual(expect.arrayContaining(['base:pizarra', 'molienda:harina']));
    // De noche, cada uno en su jergón.
    juego.esNoche = true; juego.hora = 0.6; pasar(60);
    g().gente.forEach((a, i) => { const c = hay()[i]!.centro(); expect(Math.hypot(c[0] - a.casa![0] - 0.5, c[2] - a.casa![2] - 0.5), a.nombre).toBeLessThan(0.1); });
    // Dos mañanas después hay un pleito, y las partes esperan adentro del salón.
    juego.esNoche = false;
    for (let i = 0; i < 2; i++) { juego.hora = 0.9; pasar(0.2); juego.hora = 0.05; pasar(0.2); }
    expect(g().pleito).toBeTruthy(); expect(feudoDe(juego)!.caja).toBeGreaterThan(0);
    pasar(60);
    for (const q of g().pleito!.quienes) { const c = hay()[g().gente.findIndex((a) => a.id === q)]!.centro(); expect(Math.hypot(c[0] - 48.5, c[2] - 48.5)).toBeLessThan(4.5); }
    const elegir = (t: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); expect(o, t).toBeTruthy(); expect(o!.apagada, t).toBeFalsy(); o!.accion!(); };
    feudoDe(juego)!.opciones(volver)[0]!.accion!();
    elegir('Escuchar'); elegir('Llamar a un testigo'); elegir('Preguntarle más'); expect(d!.opciones.some((o) => o.texto.startsWith('Pregunt'))).toBe(false);
    elegir('Darle la razón'); expect(g().pleito).toBeNull();
    elegir('Que pase'); elegir('Cambiar el impuesto'); elegir('Pesado'); expect(g().impuesto).toBe(PESADO);
    elegir('Granero'); elegir('Llevar los materiales'); expect(mochila['base:pizarra']).toBeGreaterThan(0); expect(mochila['molienda:harina']).toBeUndefined();
    // Al volver a cargar, sigue la misma gente.
    const copia = JSON.parse(JSON.stringify(g())); s.cargar!(juego, copia); s.iniciar!(juego); pasar(1);
    expect(g().gente.map((a) => a.nombre)).toEqual(copia.gente.map((a: Aldeano) => a.nombre));
  });
});
