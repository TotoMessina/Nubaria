import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { VENDEN } from '../src/paquetes/bandos';
import { armarFavor, enLugar, GUIONES, OFRECE } from '../src/paquetes/bandos/favores';
import { botinDe, TOPE } from '../src/paquetes/bandos/persigue';
import { amanecer, anotar, BANDOS, bandosDe, HECHOS, leer, mover, nivelDe, nuevo, PACES, pacesDe, POR_DIA, precioCon, QUIENES, RECUERDAN, recuerdos, type Bando, type Guardado } from '../src/paquetes/bandos/reglas';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { precioDe } from '../src/paquetes/fama/reglas';
import { lugaresPara } from '../src/paquetes/plaza/reglas';
import { puestosDe } from '../src/paquetes/propiedades/escena';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { tableroDe } from '../src/paquetes/trabajos/reglas';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes);

describe('las reglas', () => {
  it('los niveles van de −2 a 3, con nombre y con lo que traen', () => {
    expect([-100, -50, -49, -15, -14, 0, 19, 20, 50, 80, 100].map(nivelDe)).toEqual([-2, -2, -1, -1, 0, 0, 0, 1, 2, 3, 3]);
    for (const b of BANDOS) { expect(QUIENES[b].niveles).toHaveLength(6); expect(QUIENES[b].trae).toHaveLength(6); }
    const p = ([-2, -1, 0, 1, 2, 3] as const).map((n) => precioCon(100, n));
    expect(p).toEqual([...p].sort((a, b) => b - a)); expect(p[2]).toBe(100);
    expect(precioCon(0, 3)).toBe(0); expect(precioCon(1, 3)).toBe(1);
  });
  it('lo repetido tiene un tope por día, y lo único cuenta una vez', () => {
    const g = nuevo();
    for (let i = 0; i < 20; i++) anotar(g, 'torneo');
    expect(g.puntos.corona).toBe(POR_DIA);
    amanecer(g); anotar(g, 'torneo');
    expect(g.puntos.corona).toBe(POR_DIA + 3);
    anotar(g, 'proeza', 'x'); anotar(g, 'proeza', 'x');
    expect(g.puntos.magos).toBe(8);
  });
  it('ayudar a uno le molesta a otro', () => {
    for (const b of BANDOS) { const g = nuevo(); anotar(g, `favor-${b}`); expect(g.puntos[b]).toBeGreaterThan(0); expect(BANDOS.some((x) => g.puntos[x] < 0), b).toBe(true); }
  });
  it('se acuerdan de lo que más pesó, bueno y malo, y de cuándo fue', () => {
    const g = nuevo();
    anotar(g, 'limpio'); amanecer(g); amanecer(g); anotar(g, 'favor-corona');
    const l = recuerdos(g, 'bandada');
    expect(l).toHaveLength(2); expect(l[0]).toContain(HECHOS.limpio.dice); expect(l[0]).toContain('hace 2 días'); expect(l[1]).toContain('hoy');
    for (let i = 0; i < 20; i++) mover(g, 'bandada', 1, `cosa ${i}`);
    expect(g.memoria.bandada).toHaveLength(RECUERDAN);
    expect(recuerdos(g, 'bandada')[0]).toContain(HECHOS.limpio.dice);
  });
  it('el enojo se pasa solo y se puede arreglar; el cariño queda', () => {
    const g = nuevo();
    mover(g, 'corona', -60, 'a'); mover(g, 'magos', 40, 'b');
    for (let i = 0; i < 100; i++) amanecer(g);
    expect(g.puntos).toMatchObject({ corona: 0, magos: 40 });
    expect(nivelDe(PACES)).toBe(0);
    expect(pacesDe(-80)).toBeGreaterThan(pacesDe(-20));
  });
  it('lee partidas viejas o rotas', () => {
    for (const d of [undefined, null, {}, 'x', { puntos: { corona: 'no' }, memoria: 3 }]) expect(leer(d).puntos).toEqual({ corona: 0, magos: 0, bandada: 0 });
    expect(leer({ puntos: { corona: 900 } }).puntos.corona).toBe(100);
    const g = nuevo(); anotar(g, 'dragon'); expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });
  it('lo que venden existe, y no conviene revenderlo ni con todos los descuentos', () => {
    for (const b of BANDOS) for (const [id, cantidad, precio] of VENDEN[b]) {
      expect(r.existe(id), id).toBe(true);
      const [lote, vale] = PRECIOS[id] ?? [1, 0];
      expect(precioCon(precio, 3) * 0.8, id).toBeGreaterThan((cantidad / lote) * vale);
    }
  });
  it('un ratero se lleva poco', () => { expect([0, 5, 50, 9999].map(botinDe)).toEqual([0, 0, 5, TOPE]); });
});

const con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[];
m.indexar();
Math.random = crearAzar(11);
const nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), querySelector: () => ({ textContent: '', innerHTML: '', style: {} }) };
(globalThis as { document?: unknown }).document = { createElement: () => nada, getElementById: () => null };

const armar = (c: Ciudad, g: Partial<Guardado> | null = {}, datos: Record<string, unknown> = {}) => {
  const t = pueblos.find((p) => claveDe(p) === c.clave)!;
  pueblosVecinos.lista = () => [{ t: { ...t, centro: c.centro, origen: t.origen ?? t.centro } } as never];
  let d: Dialogo | null = null, oro = 100;
  const dicho: string[] = [], alertas: number[] = [], oyen: Record<string, ((x: never) => void)[]> = {}, s = r.sistemas.find((q) => q.id === 'bandos')!;
  const jugador = { pos: [c.centro[0] + 2.5, c.centro[1], c.centro[2] + 0.5] as Vec3, vel: [0, 0, 0] as Vec3, yaw: 0, enSuelo: true, montura: null, get ojos(): Vec3 { return [this.pos[0], this.pos[1] + 1.55, this.pos[2]]; } };
  const j = {
    registro: r, mundo: m, datos: { ciudades: [c], guardias: { estrellas: 0, alerta: (_: string, n: number) => alertas.push(n), alAtrapar: new Set() }, ...datos } as Record<string, unknown>, hora: 0.1, esNoche: false, creativo: false, soloCubre: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador,
    inventario: { cuentaDe: () => oro, gastar: (_: number, k = 1) => { if (oro < k) return false; oro -= k; return true; }, sumar: (n: number, k: number) => { if (r.def(n).id === 'base:moneda') oro += k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {},
    eventos: { emitir() {}, on: (k: string, f: (x: never) => void) => { (oyen[k] ??= []).push(f); } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const juego = j as unknown as Juego;
  if (g) s.cargar!(juego, g);
  s.iniciar!(juego);
  return {
    j, juego, dicho, alertas, g: () => s.guardar!(juego) as Guardado, d: () => d!, oro: () => oro,
    pasar: (seg: number, dt = 0.05) => { for (let t = 0; t < seg; t += dt) s.actualizar!(juego, dt); },
    elegir: (q: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(q)); if (!o || o.apagada) return false; o.accion?.(); return true; },
    charla: (b: Bando) => { d = { nombre: '', color: '#ffffff', parrafos: [], opciones: bandosDe(juego)!.charla(b, c.clave, [c.centro[0] + 2, c.centro[1], c.centro[2]], () => {}) }; },
  };
};

describe('en una partida', () => {
  it('en cada ciudad hay lugar para Celsa, y favores para los tres a los que se llega', () => {
    expect(ciudades.length).toBeGreaterThan(2);
    for (const c of ciudades) {
      const l = lugaresPara(m, c.centro, c.puertas, 9);
      expect(l.length, c.cultura).toBeGreaterThan(7);
      // Cada uno desde donde se lo encuentra: la plaza, o al lado de la taberna.
      const t = tableroDe(m, c)!, pia = puestosDe(m, { edificio: t.edificio, cartel: t.pos }, Object.values(c.lugares).flat()).afuera.at(-1)!, de = { corona: l.at(-1)!, magos: l.at(-2)!, bandada: pia };
      for (const b of BANDOS) for (const n of [3, 40, 500, 6000]) {
        const f = armarFavor(m, c, b, de[b], 1, crearAzar(n));
        expect(f, `${c.cultura}: ${b}, ${n}`).toBeTruthy();
        expect(enLugar(f!, [f!.puntos[0]![0] + 0.5, f!.puntos[0]![1], f!.puntos[0]![2] + 0.5])).toBe(0);
      }
    }
  }, 300000);
  it('Celsa está en la plaza, cuenta cómo se está y pide un favor por día', () => {
    const x = armar(ciudades[0]!);
    x.pasar(0.1);
    [...x.j.interactuables].find((q) => q.nombre === 'Celsa Candil')!.alUsar(x.juego);
    expect(x.elegir('¿Qué se dice de mí?')).toBe(true); expect(x.d().parrafos).toHaveLength(3); x.elegir('Volver');
    expect(x.elegir('¿Hace falta algo?')).toBe(true); expect(x.elegir('Me ocupo')).toBe(true);
    const f = x.g().favor!;
    expect(f.bando).toBe('magos');
    // Una vuelta se hace a su hora; un recado se busca y se entrega.
    x.j.esNoche = true;
    while (x.g().favor && !x.g().favor!.lleva) { const [a, b, c] = x.g().favor!.puntos[0]!; x.j.jugador.pos = [a + 0.5, b, c + 0.5]; x.pasar(0.1); }
    if (x.g().favor) { x.charla('magos'); expect(x.elegir('Entregar')).toBe(true); }
    expect(x.g().favor).toBeNull(); expect(x.g().puntos.magos).toBe(10); expect(x.g().puntos.corona).toBe(-2); expect(x.oro()).toBe(100 + f.paga);
    x.charla('magos'); x.elegir('¿Cómo estoy'); x.elegir('¿Hace falta algo?');
    expect(x.elegir('Me ocupo')).toBe(false);
  });
  it('lo que se lleva se le puede dar a otro, y quien lo pidió no se olvida', () => {
    const c = ciudades[0]!, x = armar(c, { favor: { bando: 'corona', clase: 'recado', ciudad: c.clave, puntos: [[1, 1, 1]], total: 1, lleva: true, paga: 24 } });
    x.charla('bandada');
    expect(x.elegir('Ofrecerle')).toBe(true); expect(x.elegir('Aceptar')).toBe(true);
    expect(x.oro()).toBe(100 + OFRECE); expect(x.g().favor).toBeNull();
    expect(x.g().puntos.corona).toBe(-25); expect(x.g().puntos.bandada).toBeGreaterThan(0);
    expect(recuerdos(x.g(), 'corona')[0]).toContain(GUIONES.corona.recado.que);
  });
  it('cambian los precios de las tiendas de cada uno, y en creativo no', () => {
    const x = armar(ciudades[0]!, { puntos: { corona: -60, magos: 0, bandada: 90 } });
    expect([precioDe(x.juego, 100), precioDe(x.juego, 100, 'bandada'), precioDe(x.juego, 100, 'magos')]).toEqual([120, 88, 100]);
    x.j.creativo = true;
    expect(precioDe(x.juego, 100)).toBe(100);
  });
  it('a quien la Corona busca lo reconocen una vez por día en cada ciudad', () => {
    const x = armar(ciudades[0]!, { puntos: { corona: -60, magos: 0, bandada: 0 } }), gu = x.j.datos.guardias as { estrellas: number; alerta: unknown };
    gu.alerta = (_: string, n: number) => { x.alertas.push(n); gu.estrellas = n; };
    x.pasar(15, 0.2); expect(x.alertas).toEqual([1]);
    gu.estrellas = 0; x.pasar(200, 0.2); expect(x.alertas).toEqual([1]);
  });
  it('un ratero alcanza a quien se queda quieto, y si lo frenan devuelve todo', () => {
    const c = ciudades[0]!, x = armar(c, { puntos: { corona: 0, magos: 0, bandada: -80 } });
    let quien: Interactuable | undefined;
    for (let i = 0; i < 1200 && x.oro() === 100; i++) {
      x.pasar(0.05);
      const p = [...x.j.interactuables].find((q) => q.nombre === 'Ratero de la Bandada')?.centro();
      if (p) expect(m.cerca(Math.floor(p[0]), Math.round(p[1] - 1) - 1, Math.floor(p[2])), 'camina por la baranda').toBeFalsy();
    }
    expect(x.oro()).toBe(90);
    quien = [...x.j.interactuables].find((q) => q.nombre === 'Ratero de la Bandada');
    quien!.alUsar(x.juego);
    expect(x.oro()).toBe(100);
    x.pasar(10);
    expect([...x.j.interactuables].some((q) => q.nombre === 'Ratero de la Bandada')).toBe(false); expect(x.j.golpeables.size).toBe(0);
  });
  it('un candil ofendido echa un hipo y apaga la mitad del fulgor, y nada más', () => {
    let parte = 0;
    const x = armar(ciudades[0]!, { puntos: { corona: 0, magos: -80, bandada: 0 } }, { magia: { sabe: () => true, apagar: (p: number) => { parte = p; } } });
    for (let i = 0; i < 1200 && !parte; i++) x.pasar(0.05);
    expect(parte).toBe(0.5); x.pasar(1); expect(x.j.jugador.vel[1]).toBeGreaterThan(0); expect(x.oro()).toBe(100);
  });
  it('las paces se pagan, y la guardia perdona una falta por día a quien quiere', () => {
    const x = armar(ciudades[0]!, { puntos: { corona: 60, magos: -30, bandada: 0 } });
    x.charla('magos'); x.elegir('¿Cómo estoy'); expect(x.elegir('Hacer las paces')).toBe(true);
    expect(x.g().puntos.magos).toBe(PACES); expect(x.oro()).toBe(75);
    const b = bandosDe(x.juego)!;
    expect([b.perdona(), b.perdona()]).toEqual([true, false]);
  });
  it('una partida de antes de los bandos arranca con lo que ya hizo', () => {
    const x = armar(ciudades[0]!, null, { reino: { rango: 2 }, golpe: { hechos: 2 }, trabajos: { hechos: { caza: 3 } }, magia: { sabe: (h: string) => h === 'chispa' } });
    x.pasar(0.1);
    expect(x.g().puntos).toEqual({ corona: 30, magos: 10, bandada: 24 });
    expect(recuerdos(x.g(), 'corona')[0]).toContain('hace tiempo');
  });
});
