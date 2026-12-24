import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import type { Isla, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { nuevoDia, PRECIOS, PROPIOS, total, trabajar, type Cosas } from '../src/paquetes/pueblo/economia';
import { alguienNuevo, PUEBLOS, type Datos } from '../src/paquetes/pueblo/gente';
import { biomaDe, leerReino, MAX_PUEBLOS, plantar, productos, puebloDe, RANGOS, rangoDe, reinoNuevo, renta, SEPARACION, unidos, vecinosDe, type DatosPueblo, type DatosReino } from '../src/paquetes/pueblo/reino';
import { avanzar, BODEGA, cargar, crucero, descargar, duracion, falta, lugar, rutaNueva, type Puerto, type Ruta } from '../src/paquetes/pueblo/rutas';
import { MAX_COLONIA, MAX_GENTE } from '../src/paquetes/pueblo/registro';

const registro = crearRegistro(paquetes);
const persona = (id: number, oficio = 'telar'): Datos => ({ ...alguienNuevo([], id, [0, 0, 0], () => 0.3), oficio, puesto: [1, 1, 1] });
const pueblo = (id: number, x: number, vecinos = 0): DatosPueblo => ({ id, nombre: PUEBLOS[id]!, estandarte: [x, 30, 80], gente: Array.from({ length: vecinos }, (_, i) => persona(id * 100 + i)), nivel: 0, deposito: {}, mercado: null, hambre: false });
const reino = (...pueblos: DatosPueblo[]): DatosReino => ({ ...reinoNuevo(), pueblos, proximoPueblo: pueblos.length + 1 });

describe('fundar', () => {
  it('la capital va donde quieras; el segundo pide una aldea y distancia', () => {
    expect(plantar(reino(), [80, 30, 80], 7).tipo).toBe('funda');
    expect(plantar(reino(pueblo(1, 80, 2)), [130, 30, 80], 7).tipo).toBe('no');
    expect(plantar(reino(pueblo(1, 80, 3)), [80 + SEPARACION - 1, 30, 80], 7).tipo).toBe('no');
    const v = plantar(reino(pueblo(1, 80, 3)), [130, 30, 80], 7);
    expect(v.tipo === 'funda' && v.pueblo.nombre !== PUEBLOS[1]).toBe(true);
  });
  it('si uno quedó sin estandarte, el próximo es el suyo y conserva todo', () => {
    const a = pueblo(1, 80, 1);
    a.estandarte = null;
    const v = plantar(reino(a), [20, 30, 20], 1);
    expect(v.tipo === 'muda' && v.pueblo === a).toBe(true);
  });
  it('hay un máximo, y los nombres no se repiten hasta ahí', () => {
    const g = reino();
    for (let i = 0; i < MAX_PUEBLOS; i++) {
      const v = plantar(g, [i * 40, 30, 0], 5);
      if (v.tipo !== 'funda') throw Error(JSON.stringify(v));
      v.pueblo.estandarte = [i * 40, 30, 0];
      if (!i) v.pueblo.gente = [persona(1), persona(2), persona(3)];
      g.pueblos.push(v.pueblo); g.proximoPueblo++;
    }
    expect(new Set(g.pueblos.map((p) => p.nombre)).size).toBe(MAX_PUEBLOS);
    expect(plantar(g, [100, 30, 140], 5).tipo).toBe('no');
  });
  it('cada lugar es del estandarte más cercano, y lejos de todos no es de nadie', () => {
    const g = [pueblo(1, 60), pueblo(2, 100)];
    expect([70, 79, 81, 95].map((x) => puebloDe(g, [x, 30, 80])!.id)).toEqual([1, 1, 2, 2]);
    expect(puebloDe(g, [10, 30, 10])).toBeNull();
  });
});

describe('reino', () => {
  it('cuentan los pueblos unidos a la capital, también a través de otro', () => {
    const g = reino(pueblo(1, 20, 5), pueblo(2, 60, 4), pueblo(3, 100, 3), pueblo(4, 140, 2));
    expect(unidos(g).map((p) => p.id)).toEqual([1]);
    g.rutas = [rutaNueva(1, 2), rutaNueva(3, 2)];
    expect(unidos(g).map((p) => p.id)).toEqual([1, 2, 3]);
    expect([vecinosDe(unidos(g)), renta(g)]).toEqual([12, 7]);
    g.pueblos[1]!.hambre = true;
    expect(renta(g)).toBe(3);
  });
  it('los rangos suben y el más alto se puede alcanzar', () => {
    expect([[1, 9], [2, 3], [2, 4], [3, 10], [5, 29], [5, 30]].map(([p, v]) => rangoDe(p!, v!))).toEqual([0, 0, 1, 2, 3, 4]);
    const ultimo = RANGOS.at(-1)!;
    expect(ultimo.pueblos).toBeLessThanOrEqual(MAX_PUEBLOS);
    expect(ultimo.vecinos).toBeLessThanOrEqual(MAX_GENTE + (ultimo.pueblos - 1) * MAX_COLONIA);
  });
  it('un pueblo guardado antes de los reinos pasa a ser la capital sin perder nada', () => {
    const viejo = { estandarte: [80, 30, 80], nombre: 'Loma Serena', gente: [persona(1)], miCama: [82, 30, 80], nivel: 1, proximo: 2, deposito: { 'base:tabla': 5, 'nada:nada': 3 }, soles: 12, mercado: null, hambre: false };
    const g = leerReino(registro, JSON.parse(JSON.stringify(viejo)));
    expect([g.soles, g.miCama, g.proximo, g.proximoPueblo, g.pueblos.length]).toEqual([12, [82, 30, 80], 2, 2, 1]);
    expect(g.pueblos[0]).toMatchObject({ id: 1, nombre: 'Loma Serena', nivel: 1, estandarte: [80, 30, 80], deposito: { 'base:tabla': 5 } });
    expect(leerReino(registro, JSON.parse(JSON.stringify(g)))).toEqual(g);
    expect(leerReino(registro, { estandarte: null, nombre: '', gente: [] }).pueblos).toEqual([]);
  });
  it('cada tierra da algo propio, que existe y se vende', () => {
    for (const [bioma, p] of Object.entries(PROPIOS)) {
      for (const id of Object.keys(p.da)) { expect(registro.existe(id), id).toBe(true); expect(PRECIOS[id], id).toBeDefined(); }
      const d: Cosas = {}, t = { oficio: p.oficio, avance: 0, vuelta: 0 };
      for (let k = 0; k < 8; k++) trabajar(t, d, 99, 999, bioma);
      expect(d[Object.keys(p.da)[0]!], bioma).toBeGreaterThanOrEqual(4);
    }
    const p = pueblo(1, 80);
    p.gente = [persona(1, 'cantera')];
    expect(productos(p, 'prisma')).toContain('prisma:cristal');
    expect(productos(p, 'hongos')).not.toContain('hongos:espora');
    const islas = [{ x: 80, y: 30, z: 80, r: 18, bioma: { id: 'bosque' } }, { x: 120, y: 30, z: 80, r: 12, bioma: { id: 'prisma' } }] as unknown as Isla[];
    expect([biomaDe(islas, [90, 30, 80]), biomaDe(islas, [112, 30, 80])]).toEqual(['bosque', 'prisma']);
  });
  it('a veces piden algo que sólo hace otro pueblo, y lo pagan mejor', () => {
    let veces = 0;
    for (let k = 0; k < 200; k++) for (const p of nuevoDia(registro, ['telar'], Math.random, [], ['prisma:cristal']).pedidos) if (p.pide['prisma:cristal']) { veces++; expect(p.soles / p.pide['prisma:cristal']!).toBeGreaterThanOrEqual(4.6); }
    expect(veces / 600).toBeGreaterThan(0.25);
  });
});

describe('rutas', () => {
  const puerto = (deposito: Cosas, cupo = 80, vecinos = 0): Puerto => ({ deposito, cupo, vecinos }), todo = (x: Ruta, ...p: Puerto[]) => total(x.bodega) + p.reduce((s, q) => s + total(q.deposito), 0);
  it('lleva lo elegido y vuelve con lo del otro, sin crear ni perder nada', () => {
    const x = rutaNueva(1, 2), a = puerto({ 'base:tabla': 40, 'base:nubita': 5 }), b = puerto({ 'escarcha:hielo': 10 }), antes = todo(x, a, b), en = (id: number) => (id === 1 ? a : b);
    x.manda = { 1: ['base:tabla'], 2: ['escarcha:hielo'] };
    let llegadas = 0;
    for (let t = 0; t < 200 && llegadas < 2; t += 0.1) { if (avanzar(x, 0.1, 50, en).llega !== undefined) llegadas++; expect(todo(x, a, b)).toBe(antes); }
    expect(b.deposito['base:tabla']).toBe(BODEGA);
    expect([a.deposito['escarcha:hielo'], a.deposito['base:nubita']]).toEqual([10, 5]);
  });
  it('deja dos días de comida para los vecinos', () => {
    const x = rutaNueva(1, 2), a = puerto({ 'jardin:baya': 10 }, 80, 3);
    x.manda[1] = ['jardin:baya'];
    cargar(x, a);
    expect([x.bodega['jardin:baya'], a.deposito['jardin:baya']]).toEqual([4, 6]);
  });
  it('lo que no entra se queda a bordo', () => {
    const x = rutaNueva(1, 2), b = puerto({ 'base:tabla': 78 });
    x.bodega = { 'base:nubita': 5 };
    expect(descargar(x, b)).toBe(2);
    expect(x.bodega).toEqual({ 'base:nubita': 3 });
  });
  it('sin uno de los muelles espera, también en vuelo, y después sigue', () => {
    const x = rutaNueva(1, 2), a = puerto({}), b = puerto({});
    let hay = true;
    const en = (id: number) => (id === 1 ? a : hay ? b : null);
    for (let k = 0; k < 150; k++) avanzar(x, 0.1, 50, en);
    expect(x.vuela).toBe(true);
    hay = false;
    const t = x.t;
    for (let k = 0; k < 600; k++) avanzar(x, 0.1, 50, en);
    expect([x.vuela, x.t]).toEqual([true, t]);
    hay = true;
    for (let k = 0; k < 160; k++) avanzar(x, 0.1, 50, en);
    expect(x.desde).toBe(2);
  });
  it('avisa bien cuánto falta para que llegue', () => {
    const x = rutaNueva(1, 2), p = puerto({}), dice = falta(x, 2, 50);
    let t = 0;
    while (avanzar(x, 0.1, 50, () => p).llega === undefined) t += 0.1;
    expect(Math.abs(t - dice)).toBeLessThan(0.5);
    expect(falta(x, 2, 50)).toBe(0);
  });
  it('sube derecho, pasa por encima de todo y baja sobre el otro muelle', () => {
    const a: Vec3 = [20, 30, 20], b: Vec3 = [80, 26, 50], alto = crucero(a, b, (x) => (x === 50 ? 47 : 20));
    expect(alto).toBeGreaterThan(50);
    expect(lugar(a, b, alto, 0)).toEqual([20.5, 32.3, 20.5]);
    const fin = lugar(a, b, alto, 1);
    expect([fin[0], fin[1], fin[2]].map((v) => +v.toFixed(3))).toEqual([80.5, 28.3, 50.5]);
    let [px, py, pz] = lugar(a, b, alto, 0);
    const d = duracion(Math.hypot(60, 30));
    for (let t = 0; t <= d; t += 0.05) {
      const [x, y, z] = lugar(a, b, alto, t / d);
      if (Math.abs(x - 50.5) < 3) expect(y).toBeGreaterThan(48);
      expect(Math.hypot(x - px, y - py, z - pz) / 0.05).toBeLessThan(18);
      [px, py, pz] = [x, y, z];
    }
  });
});
