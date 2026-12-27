import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { adentro, CASAS, fincasDe, SE_PAGA, TIPOS } from '../src/paquetes/propiedades/catalogo';
import { amanecer, ampliar, DIAS_MAX, gana, nueva, surtir, tope, venta } from '../src/paquetes/propiedades/cuentas';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, reparar, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[];
m.indexar();
const existe = (id: string) => r.existe(id), de = (c: Ciudad, mia = (_: string) => false) => fincasDe(m, c, existe, mia);

describe('lo que se vende', () => {
  it('cada cultura vende casas y negocios, y lo que consumen existe', () => {
    for (const k of Object.keys(TIPOS)) {
      expect(CULTURAS[k]).toBeDefined();
      const l = Object.values(TIPOS[k]!);
      expect(l.some((t) => t.clase === 'casa'), k).toBe(true);
      for (const t of l) if (t.surte) expect(r.existe(t.surte[0]), t.surte[0]).toBe(true);
    }
  });
  it('en todas las ciudades hay algo para comprar, con el cartel libre y pegado al frente', () => {
    expect(ciudades.length).toBeGreaterThan(3);
    for (const c of ciudades.filter((x) => TIPOS[x.cultura])) {
      const l = de(c), casas = l.filter((f) => f.tipo.clase === 'casa');
      expect(casas.length, c.cultura).toBeGreaterThan(0);
      expect(casas.length).toBeLessThanOrEqual(CASAS);
      expect(l.length).toBeGreaterThan(casas.length);
      expect(new Set(l.map((f) => f.clave)).size).toBe(l.length);
      for (const { cartel: [x, y, z], mira: [a, b] } of l) { expect(m.get(x, y, z)).toBe(0); expect(m.solido(x - a, y, z - b)).toBe(true); }
    }
  });
  it('las camas de una casa quedan adentro, y la vereda afuera', () => {
    for (const c of ciudades) for (const f of de(c).filter((q) => q.tipo.clase === 'casa')) {
      expect(c.camas.some((p) => adentro(f.edificio, p)), f.clave).toBe(true);
      const [x, y, z] = f.edificio.pos, [a, b] = f.mira;
      expect(adentro(f.edificio, [x + a, y + 1, z + b])).toBe(false);
      for (const o of c.edificios) if (o !== f.edificio) expect(adentro(f.edificio, [o.pos[0], o.pos[1] + 1, o.pos[2]])).toBe(false);
    }
  });
});

describe('las cuentas', () => {
  const t = TIPOS.escarcha!.taberna!, casa = TIPOS.escarcha!['casa-chica']!;
  it('surtido rinde el doble, la caja tiene tope y ampliar da más', () => {
    const x = nueva();
    expect(gana(t, x, true)).toBeGreaterThan(gana(t, x, false) * 1.9);
    x.dias = 2;
    expect([amanecer(t, x), amanecer(t, x), amanecer(t, x)]).toEqual([gana(t, x, true), gana(t, x, true), gana(t, x, false)]);
    for (let i = 0; i < 30; i++) amanecer(t, x);
    expect(x.caja).toBe(tope(t, x));
    expect(amanecer(t, x)).toBe(0);
    expect(gana(t, { ...x, nivel: 3 }, true)).toBe(Math.round((t.precio / SE_PAGA.negocio) * 2));
    expect(ampliar(t, { ...x, nivel: 3 })).toBeNull();
    expect(ampliar(casa, nueva())).toBeNull();
  });
  it('surtir siempre conviene, y comprar para revender nunca', () => {
    for (const l of Object.values(TIPOS)) for (const q of Object.values(l)) {
      expect(venta(q, nueva())).toBeLessThan(q.precio);
      expect(venta(q, { ...nueva(), nivel: 2 })).toBeLessThan(q.precio + ampliar(q, nueva())! || Infinity);
      if (!q.surte) continue;
      const [lote, vale] = PRECIOS[q.surte[0]] ?? [1, 1];
      expect(gana(q, nueva(), true) - gana(q, nueva(), false), q.nombre).toBeGreaterThan((q.surte[1] / lote) * vale);
    }
    expect(surtir(t, nueva(), 1000)).toBe(DIAS_MAX);
    expect(surtir(t, nueva(), t.surte![1] - 1)).toBe(0);
  });
  it('una casa sólo da si está alquilada', () => {
    expect(gana(casa, nueva())).toBe(0);
    expect(gana(casa, { ...nueva(), alquilada: true })).toBeGreaterThan(0);
  });
});

it('lo que se rompe en una casa propia no se arregla solo', () => {
  const c = ciudades[0]!, f = de(c).find((q) => q.tipo.clase === 'casa')!, t = pueblos.find((p) => claveDe(p) === c.clave)!;
  const obra = { ...t, obra: c.obra }, i = c.obra.find(([k, b]) => b && m.celdas[k] === b && adentro(f.edificio, m.posicion(k)))![0], b = m.celdas[i]!, p = m.posicion(i);
  m.cambiar(...p, 0);
  reparar(m, obra, (q: Vec3) => adentro(f.edificio, q));
  expect(m.celdas[i]).toBe(0);
  reparar(m, obra);
  expect(m.celdas[i]).toBe(b);
});

describe('comprar, cobrar y vender', () => {
  /** Un juego con lo justo: el cartel no se dibuja, sólo se usa. */
  const armar = (corazones: number, oro: number) => {
    const c = ciudades.find((x) => x.cultura === 'escarcha')!, t = pueblos.find((p) => claveDe(p) === c.clave)!, s = r.sistemas.find((q) => q.id === 'propiedades')!, tiene: Record<string, number> = { 'base:moneda': oro }, inter = new Set<Interactuable>();
    t.origen ??= t.centro; t.centro = c.centro;
    pueblosVecinos.lista = () => [{ t, corazones } as never];
    let d: Dialogo | null = null;
    const f = de(c).find((q) => q.tipo.clase === 'negocio')!, casa = de(c).find((q) => q.tipo.clase === 'casa')!;
    const j = {
      registro: r, mundo: m, datos: { ciudades: [c], pueblo: { propias: [] } }, hora: 0.1, jugador: { pos: [...f.cartel] }, interactuables: inter,
      inventario: { cuentaDe: (id: string) => tiene[id] ?? 0, gastar: (n: number, k: number) => { const { id } = r.def(n); if ((tiene[id] ?? 0) < k) return false; tiene[id]! -= k; return true; }, sumar: (n: number, k: number) => { const { id } = r.def(n); tiene[id] = (tiene[id] ?? 0) + k; } },
      hablar: (x: Dialogo) => { d = x; }, avisar() {}, guardar() {}, eventos: { emitir() {} }, render: { objetos: { add() {} }, particulas: { estallar() {} } },
    } as unknown as Juego;
    const lienzo = { width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
    (globalThis as { document?: unknown }).document ??= { createElement: () => lienzo };
    s.cargar!(j, {}); s.iniciar!(j); s.actualizar!(j, 0.1);
    const abrir = (q = f) => { const [x, y, z] = q.cartel; j.jugador.pos = [x, y, z]; s.actualizar!(j, 0); [...inter].find((i) => Math.hypot(i.centro()[0] - x - 0.5, i.centro()[1] - y - 0.5, i.centro()[2] - z - 0.5) < 0.7)!.alUsar(j); };
    const elegir = (texto: string) => { const o = d!.opciones.find((q) => q.texto.startsWith(texto)); o?.accion?.(); return !!o; };
    return { j, s, f, casa, tiene, abrir, elegir, dia: () => { j.hora = 0.9; s.actualizar!(j, 0); j.hora = 0.05; s.actualizar!(j, 0); }, mias: () => s.guardar!(j) as Record<string, { caja: number; alquilada?: boolean }> };
  };
  it('sin amistad o sin monedas no se vende', () => {
    for (const [c, oro] of [[0, 5000], [5, 10]] as const) { const a = armar(c, oro); a.abrir(); expect(a.elegir('Comprar')).toBe(false); expect(a.mias()).toEqual({}); }
  });
  it('un negocio se compra una vez, junta monedas y se retira', () => {
    const a = armar(3, 2000), t = a.f.tipo;
    a.abrir(); expect(a.elegir('Comprar')).toBe(true); a.elegir('Comprar');
    expect(a.tiene['base:moneda']).toBe(2000 - t.precio);
    a.dia();
    const n = a.mias()[a.f.clave]!.caja;
    expect(n).toBe(gana(t, nueva(), false));
    a.abrir(); a.elegir('Retirar');
    expect(a.tiene['base:moneda']).toBe(2000 - t.precio + n);
    expect(a.mias()[a.f.clave]!.caja).toBe(0);
  });
  it('en la casa propia se duerme y se cambia; no se vende con cosas adentro', () => {
    const a = armar(3, 2000), cama = ciudades.find((x) => x.cultura === 'escarcha')!.camas.find((p) => adentro(a.casa.edificio, p))!;
    expect(pueblosVecinos.mio!(cama)).toBe(false);
    a.abrir(a.casa); a.elegir('Comprar');
    expect(pueblosVecinos.mio!(cama)).toBe(true);
    const libre: Vec3 = [cama[0], cama[1] + 1, cama[2]];
    m.cambiar(...libre, r.num('base:tabla'));
    a.abrir(a.casa); a.elegir('Vender'); expect(a.elegir('Sí')).toBe(false);
    m.cambiar(...libre, 0);
    a.abrir(a.casa); a.elegir('Ponerla'); expect(pueblosVecinos.mio!(cama)).toBe(false);
    a.dia(); expect(a.mias()[a.casa.clave]!.caja).toBeGreaterThan(0);
    a.abrir(a.casa); a.elegir('Vender'); expect(a.elegir('Sí')).toBe(true);
    expect(a.mias()).toEqual({});
  });
});
