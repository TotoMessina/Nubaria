import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar, generarLejos } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { fincasDe, paredLibre } from '../src/paquetes/propiedades/catalogo';
import { gana, nueva } from '../src/paquetes/propiedades/cuentas';
import { criaderos } from '../src/paquetes/supervivencia/criadero';
import { armarBuscado, armarReparto, armarViaje, cobroDe, DESDE, FUERZAS, fuerzaDe, nivelDe, NOMBRES, PREMIO, PROPINA, pistaDe, propinaDe, SUSTO, tableroDe, type Buscado, type Reparto, type Viaje } from '../src/paquetes/trabajos/reglas';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[];
m.indexar();
const s = r.sistemas.find((q) => q.id === 'trabajos')!;

/** Un juego con lo justo. Devuelve dónde quedó el tablero de la ciudad. */
const armar = (c: Ciudad, hechos: Partial<Record<'reparto' | 'caza' | 'viaje', number>> = {}) => {
  const t = pueblos.find((p) => claveDe(p) === c.clave)!, inter = new Set<Interactuable>(), nacidos: { vida: number; seVa: boolean; r: { vida: number; nombre?: string }; cuerpo: { pos: Vec3 } }[] = [];
  let oro = 0, d: Dialogo | null = null, dicho = '';
  t.origen ??= t.centro; t.centro = c.centro;
  pueblosVecinos.lista = () => [{ t, corazones: 0 } as never];
  const j = {
    registro: r, mundo: m, islas: con.islas, datos: { ciudades: [c] }, hora: 0.1, jugador: { pos: [...c.centro], vel: [0, 0, 0], ojos: [0, 0, 0], yaw: 0, montura: null as unknown }, interactuables: inter,
    inventario: { sumar: (_: number, k: number) => { oro += k; } }, hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho = x; }, guardar() {},
    eventos: { emitir() {} }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  } as unknown as Juego;
  const lienzo = { width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }, nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, querySelector: () => ({ textContent: '', style: {} }) };
  (globalThis as { document?: unknown }).document = { createElement: (q: string) => (q === 'canvas' ? lienzo : nada), getElementById: () => null };
  criaderos.set(j, { nacer: (_, pos, extra) => { const x = { vida: extra?.rasgos?.vida ?? 6, seVa: false, r: { vida: 1, ...extra?.rasgos }, cuerpo: { pos } }; nacidos.push(x); return x as never; }, tirar() {}, flecha() {} });
  s.cargar!(j, { hechos }); s.iniciar!(j); s.actualizar!(j, 0.1);
  const tablero = r.lugares.flatMap((l) => l.lista(j)).find((l) => l.id === `trabajos:tablero:${c.clave}`);
  const ir = (p: Readonly<Vec3>, dt = 0) => { j.jugador.pos = [p[0] + 0.5, p[1], p[2] + 0.5]; s.actualizar!(j, dt); };
  return {
    j, tablero, nacidos, ir, oro: () => oro, dicho: () => dicho, g: () => s.guardar!(j) as { reparto: Reparto | null; buscado: Buscado | null; viaje: Viaje | null; hechos: { reparto: number; caza: number; viaje: number } },
    abrir: () => { ir(tablero!.pos); [...inter].find((i) => i.nombre === 'Tablero de trabajos')!.alUsar(j); },
    elegir: (texto: string) => { const o = d!.opciones.find((q) => q.texto.startsWith(texto)); o?.accion?.(); return !!o; },
  };
};

describe('la carrera', () => {
  it('hay un nombre y un premio por nivel, y siempre crecen', () => {
    expect([0, 2, 3, 7, 8, 16, 28, 500].map(nivelDe)).toEqual([1, 1, 2, 2, 3, 4, 5, 5]);
    for (const { niveles } of Object.values(NOMBRES)) expect(niveles.length).toBe(DESDE.length);
    expect(PREMIO.length).toBe(DESDE.length);
    expect(FUERZAS.length).toBe(DESDE.length);
  });
  it('subir de nivel pide más y paga más', () => {
    const cuesta = FUERZAS.map((l) => Math.max(...l.map((f) => f.vida)));
    for (let i = 1; i < cuesta.length; i++) expect(cuesta[i]!).toBeGreaterThan(cuesta[i - 1]!);
  });
});

describe('repartos', () => {
  it('en todas las ciudades hay un tablero libre, que no tapa un cartel de venta', () => {
    for (const c of ciudades) {
      const { tablero } = armar(c);
      expect(tablero, c.cultura).toBeDefined();
      expect(m.get(...(tablero!.pos as Vec3))).toBe(0);
      expect(fincasDe(m, c, (id) => r.existe(id), () => false).map((f) => f.cartel.join())).not.toContain(tablero!.pos.join());
    }
  });
  it('en todas las ciudades se arman repartos en todos los niveles, con tiempo de sobra a pie', () => {
    const azar = crearAzar(5);
    for (const c of ciudades) {
      const p = armar(c).tablero!.pos;
      for (let n = 1; n <= 5; n++) {
        const q = armarReparto(m, c, [p[0], p[1] - 1, p[2]], n, azar);
        expect(q, `${c.cultura} ${n}`).not.toBeNull();
        expect(q!.total).toBeGreaterThanOrEqual(2);
        for (const [x, y, z] of q!.paradas) { expect(m.solido(x, y, z)).toBe(false); expect(m.solido(x, y - 1, z)).toBe(true); }
        expect(q!.tiempo).toBeGreaterThan(20);
        expect(q!.tiempo).toBeLessThan(420);
      }
    }
  });
  it('un reparto paga menos que un día de un negocio bueno, y la propina tiene tope', () => {
    const q = { clase: 'reparto', id: 1, ciudad: '', paradas: [] as Vec3[], total: 4, tiempo: 100, falta: 90, paga: 20 } satisfies Reparto;
    expect(cobroDe(q)).toEqual({ paga: 20, propina: 20 * PROPINA });
    expect(cobroDe({ ...q, falta: 25 }).propina).toBe(5);
    expect(cobroDe({ ...q, paradas: [[0, 0, 0]], falta: 0 })).toEqual({ paga: 15, propina: 0 });
    const t = fincasDe(m, ciudades[0]!, (id) => r.existe(id), () => false).find((f) => f.tipo.clase === 'negocio')!.tipo, p = armar(ciudades[0]!).tablero!.pos;
    expect(armarReparto(m, ciudades[0]!, [p[0], p[1] - 1, p[2]], 1, crearAzar(3))!.paga).toBeLessThan(gana(t, nueva(), true));
  });
  it('se toma, se entrega puerta por puerta y se cobra una sola vez', () => {
    const a = armar(ciudades[0]!, { reparto: 2, caza: 0 });
    a.abrir(); expect(a.elegir('Reparto')).toBe(true); expect(a.g().reparto).toBeNull();
    a.elegir('Empezar');
    const q = a.g().reparto!, { paga } = q;
    for (const p of [...q.paradas]) a.ir(p, 0.1);
    expect(a.g().reparto).toBeNull();
    // El tercero sube de nivel y trae su premio.
    expect(a.oro()).toBe(paga + Math.round(paga * PROPINA) + PREMIO[1]);
    expect(a.g().hechos.reparto).toBe(3);
    expect(a.dicho()).toContain('Mensajero');
    a.elegir('Empezar');
  });
  it('si se acaba el tiempo se cobra lo entregado y no cuenta para la carrera', () => {
    const a = armar(ciudades[0]!);
    a.abrir(); a.elegir('Reparto'); a.elegir('Empezar');
    const q = a.g().reparto!;
    a.ir(q.paradas[0]!, 0.1);
    a.ir([0, 0, 0], 1000);
    expect(a.g().reparto).toBeNull();
    expect(a.oro()).toBe(Math.floor(q.paga / q.total));
    expect(a.g().hechos.reparto).toBe(0);
  });
});

describe('pasajeros', () => {
  const q = { paga: 20, humor: 1, tiempo: 40, va: 30 } as Viaje;
  it('la propina baja con los golpes y con la demora, y la paga nunca', () => {
    expect(propinaDe(q)).toBe(10);
    expect(propinaDe({ ...q, humor: 1 - SUSTO })).toBe(8);
    expect(propinaDe({ ...q, va: 60 })).toBe(5);
    expect(propinaDe({ ...q, va: 500 })).toBe(0);
  });
  it('al principio son viajes por la ciudad; con experiencia, también a otros pueblos', () => {
    const azar = crearAzar(4), otros = [{ nombre: 'Allá', pos: [0, 30, 0] as Vec3 }, { nombre: 'Lejos', pos: [300, 30, 300] as Vec3 }];
    let lejos = 0;
    for (const c of ciudades) {
      const p = armar(c).tablero!.pos, de: Vec3 = [p[0], p[1] - 1, p[2]];
      expect(Array.from({ length: 4 }, () => armarViaje(m, c, de, otros, 1, 1, azar)).filter((v) => v && !v.lejos).length, c.cultura).toBeGreaterThan(1);
      for (let k = 0; k < 6; k++) if (armarViaje(m, c, de, otros, 3, 1, azar)?.lejos) lejos++;
    }
    expect(lejos).toBeGreaterThan(8);
  });
  it('en todas las ciudades hay dónde aterrizar, a cielo abierto', () => {
    for (const c of ciudades) {
      const [x, y, z] = pistaDe(m, c);
      expect([x, y, z], c.cultura).not.toEqual(c.centro);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) expect(m.cima(x + a, z + b)).toBeLessThan(y);
    }
  });
  it('sube si se frena al lado con dónde llevarlo, un golpe lo asusta, y al llegar paga', () => {
    const a = armar(ciudades[0]!), u = a.j.jugador;
    a.abrir(); expect(a.elegir('Pasajero')).toBe(true); a.elegir('Lo llevo');
    const v = a.g().viaje!;
    a.ir(v.sube, 0.1); expect(v.abordo).toBe(false);
    u.montura = { pasajero: [0.6, 0.7], rumbo: 0 } as never;
    a.ir(v.sube, 0.1); expect(v.abordo).toBe(true);
    u.vel = [9, 0, 0]; for (let k = 0; k < 30; k++) a.ir([0, 30, 0], 0.1);
    const { humor } = v;
    u.vel = [0, 0, 0]; a.ir([0, 30, 0], 0.1);
    expect(v.humor).toBeLessThan(humor);
    a.ir(v.baja, 0.1);
    expect(a.g().viaje).toBeNull();
    expect(a.oro()).toBeGreaterThanOrEqual(v.paga);
    expect(a.g().hechos.viaje).toBe(1);
  });
  it('si uno se baja a mitad de camino, el pasajero espera ahí', () => {
    const a = armar(ciudades[0]!), u = a.j.jugador;
    a.abrir(); a.elegir('Pasajero'); a.elegir('Lo llevo');
    const v = a.g().viaje!, t = a.tablero!.pos;
    u.montura = { pasajero: [0.6, 0.7] } as never; a.ir(v.sube, 0.1);
    u.montura = null; a.ir([t[0], t[1] - 1, t[2]], 0.1);
    expect(v.abordo).toBe(false);
    expect(Math.hypot(v.sube[0] - t[0], v.sube[2] - t[2])).toBeLessThan(2);
    expect(a.oro()).toBe(0);
  });
});

describe('recompensas', () => {
  it('en cada nivel hay a quién buscar, lejos de los pueblos y parado en suelo firme', () => {
    const azar = crearAzar(9), centros = ciudades.map((c) => c.centro);
    let hay = 0;
    for (const c of ciudades) for (let n = 1; n <= 5; n++) {
      const b = armarBuscado(m, r, con.islas, c, centros, n, [], azar);
      if (!b) continue;
      hay++;
      expect(b.nivel).toBeGreaterThanOrEqual(Math.max(1, n - 1));
      expect(fuerzaDe({ ...b, id: 1 }).monstruo).toBe(b.monstruo);
      const [x, y, z] = b.pos.map(Math.floor) as Vec3;
      expect(m.solido(x, y - 1, z)).toBe(true); expect(m.get(x, y, z)).toBe(0);
      for (const p of centros) expect(Math.hypot(p[0] - x, p[2] - z)).toBeGreaterThan(40);
    }
    expect(hay).toBeGreaterThan(ciudades.length * 4);
  });
  it('aparece al acercarse, vuelve si se lo perdió, y se cobra en el tablero', () => {
    const a = armar(ciudades[0]!);
    a.abrir(); expect(a.elegir('Se busca')).toBe(true); a.elegir('Salir');
    const b = a.g().buscado!;
    expect(a.nacidos.length).toBe(0);
    a.ir(b.pos);
    expect(a.nacidos.length).toBe(1);
    expect(a.nacidos[0]!.r.nombre).toBe(b.nombre);
    a.nacidos[0]!.seVa = true; a.ir(b.pos); a.ir(b.pos);
    expect(a.nacidos.length).toBe(2);
    a.nacidos[1]!.vida = 0; a.ir(b.pos);
    expect(a.g().buscado!.vencido).toBe(true);
    expect(a.oro()).toBe(0);
    a.abrir(); expect(a.elegir('Cobrar')).toBe(true); a.elegir('Cobrar');
    expect(a.oro()).toBe(b.paga);
    expect(a.g()).toMatchObject({ buscado: null, hechos: { caza: 1 } });
  });
});

it('en la ciudad de los cerezos, que está en otro archipiélago, también se compra y se trabaja', () => {
  const lejos = generarLejos(r, 2, 1), M = lejos.mundo, c = (lejos.datos.ciudades as Ciudad[]).find((x) => x.cultura === 'cerezos')!;
  M.indexar();
  const t = tableroDe(M, c)!, [x, y, z] = t.pos, de: Vec3 = [x, y - 1, z], azar = crearAzar(2), clases = fincasDe(M, c, (id) => r.existe(id), () => false).map((f) => f.tipo.clase);
  expect(clases).toContain('casa');
  expect(clases).toContain('negocio');
  expect(c.edificios.some((e) => e !== t.edificio && paredLibre(M, e))).toBe(true);
  expect(armarReparto(M, c, de, 1, azar)).not.toBeNull();
  expect(Array.from({ length: 5 }, () => armarViaje(M, c, de, [], 1, 1, azar)).some(Boolean)).toBe(true);
  expect(pistaDe(M, c)).not.toEqual(c.centro);
});

it('la carrera viaja con uno y lo que está en curso queda', () => {
  const viaja = s.viaja as (a: unknown, b: unknown) => { hechos: unknown; reparto: unknown; dia: number };
  expect(viaja({ dia: 9, hechos: { reparto: 5, caza: 2 }, reparto: { id: 1 } }, undefined)).toMatchObject({ dia: 0, hechos: { reparto: 5, caza: 2 }, reparto: null });
  expect(viaja({ dia: 9, hechos: { reparto: 5, caza: 2 }, reparto: null }, { dia: 3, hechos: { reparto: 0, caza: 0 }, reparto: { id: 7 } })).toMatchObject({ dia: 3, hechos: { reparto: 5, caza: 2 }, reparto: { id: 7 } });
});
