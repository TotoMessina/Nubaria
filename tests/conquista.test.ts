import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import type { Juego } from '../src/motor/juego';
import { ANCHO, DESDE, medir } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { amanecer, apoyar, batalla, conquistaDe, expuesta, type Guardado, HARTO, leer, libres, LLENA, nuevo, parDe, pelear, reforzar, tieneDe } from '../src/paquetes/conquista/reglas';
import { armar, CAPITAL, NOMBRES, zona } from '../src/paquetes/conquista/tablero';
import { COLOR } from '../src/paquetes/conquista/textos';
import { PASO, tramar } from '../src/paquetes/conquista/trama';
import { type Cual, dominiosDe } from '../src/paquetes/cosido/dominios';
import { Tela } from '../src/paquetes/cosido/tela';
import { pintarReinos, reinos } from '../src/paquetes/mapa/reinos';
import { charlas, rivalDe, type SenoresVivos } from '../src/paquetes/senores/reglas';

const tablero = (f: 'tapiz' | 'cosido') => armar(dominiosDe(f), (d) => (f === 'tapiz' ? d.en : d.antes!), f === 'tapiz' ? 4 : 3), T = tablero('tapiz'), libre = { azar: Math.random, tregua: () => false };
/** Todo lo que tiene que valer siempre. */
const sano = (g: Guardado, t: typeof T): void => {
  for (const z of t.zonas) { const q = g.zonas[z.id]!; expect(q.gente).toBeGreaterThanOrEqual(1); expect(q.gente).toBeLessThanOrEqual(LLENA); expect(g.vasallos[q.de]).toBeUndefined(); }
  for (const d of t.reinos) { const v = g.vasallos[d]; expect(g.zonas[zona(d, CAPITAL)]!.de).toBe(v ? v.de : d); }
};

describe('el tablero', () => {
  it('tiene cinco lugares por reino, los caminos van y vuelven, y se llega de cualquiera a cualquiera', () => {
    for (const t of [T, tablero('cosido')]) {
      expect(t.zonas).toHaveLength(t.reinos.length * 5);
      expect(new Set(t.zonas.map((z) => z.nombre)).size).toBe(t.zonas.length);
      for (const z of t.zonas) { expect(new Set(z.vecinas).size).toBe(z.vecinas.length); for (const v of z.vecinas) { expect(v).not.toBe(z.id); expect(t.de.get(v)!.vecinas).toContain(z.id); } if (z.capital) expect(z.vecinas.every((v) => t.de.get(v)!.de === z.de)).toBe(true); }
      const visto = new Set([t.zonas[0]!.id]); for (const id of visto) for (const v of t.de.get(id)!.vecinas) visto.add(v);
      expect(visto.size).toBe(t.zonas.length);
      // Cada uno tiene con quién, y siempre puede llegar a su rival.
      for (const d of t.reinos) { const toca = new Set(t.zonas.filter((z) => z.de === d).flatMap((z) => z.vecinas.map((v) => t.de.get(v)!.de))); expect(toca.size - 1).toBeGreaterThanOrEqual(3); expect(toca).toContain(rivalDe(d)); }
    }
    expect(T.reinos).toHaveLength(12); expect(Object.keys(NOMBRES)).not.toContain('costura'); expect(new Set(Object.values(COLOR)).size).toBe(12);
  });
  it('cada comarca ocupa un pedazo del mapa, con la ficha adentro, en los dos tamaños de mundo', () => {
    for (const f of ['tapiz', 'cosido'] as const) {
      medir(f);
      const tela = new Tela(7, f), t = tablero(f), q = tramar(tela, t, () => null);
      expect(q.lado * PASO).toBe(ANCHO);
      const n = t.zonas.map(() => 0); for (const k of q.trama) if (k) n[k - 1]!++;
      for (const [i, k] of n.entries()) { expect(k, t.zonas[i]!.nombre).toBeGreaterThan(120); const [x, z] = q.fichas[i]!; expect(q.trama[Math.floor((x - DESDE) / PASO) + Math.floor((z - DESDE) / PASO) * q.lado]).toBe(i + 1); expect(tela.en(x, z).dominio.id).toBe(t.zonas[i]!.de); }
    }
    medir('archipielago');
  });
});

describe('la guerra', () => {
  it('con más gente casi siempre se gana, y parejos es mejor defender', () => {
    const azar = crearAzar(5), gana = (a: number, d: number, c = false) => { let n = 0; for (let i = 0; i < 600; i++) { const q = pelear(a, d, c, azar); expect(q.ataca).toBeGreaterThanOrEqual(1); if (!q.defiende) n++; } return n / 600; };
    expect(gana(10, 3)).toBeGreaterThan(0.85); expect(gana(5, 5)).toBeLessThan(0.45); expect(gana(10, 8, true)).toBeLessThan(gana(10, 8));
  });
  it('en cien días siempre queda sano, algún reino cae, ninguno se queda con todo y los vasallos se levantan', () => {
    for (const f of ['tapiz', 'cosido'] as const) {
      const t = tablero(f); let caen = 0, alzan = 0; const primero: number[] = [];
      for (let n = 0; n < 12; n++) {
        const g = nuevo(t), azar = crearAzar(n * 91 + 4); let p = 0;
        for (let d = 1; d <= 100; d++) { const l = amanecer(g, t, { ...libre, azar }); sano(g, t); if (l.some((x) => x.que === 'domina')) { caen++; p ||= d; } if (l.some((x) => x.que === 'alza')) alzan++; expect(libres(g, t).length).toBeGreaterThan(1); }
        primero.push(p || 100);
      }
      expect(caen).toBeGreaterThan(24); expect(alzan).toBeGreaterThan(12);
      const m = primero.sort((a, b) => a - b)[6]!; expect(m).toBeGreaterThan(5); expect(m).toBeLessThan(25);
    }
  });
  it('quien juega sienta a dos a la mesa y no se tocan más', () => {
    const g = nuevo(T), azar = crearAzar(3);
    for (let d = 0; d < 80; d++) for (const x of amanecer(g, T, { azar, tregua: (a, b) => rivalDe(a) === b })) if (x.que === 'toma' || x.que === 'domina') expect(rivalDe(x.quien)).not.toBe(x.a);
  });
  it('la capital cae última; el vencido responde, y al levantarse recupera lo suyo', () => {
    const g = nuevo(T), cap = T.de.get(zona('tinta', CAPITAL))!;
    expect(expuesta(g, cap)).toBe(false);
    for (let i = 0; i < 4; i++) expect(batalla(g, T, 'selva', 'tinta')).toHaveLength(1);
    expect(expuesta(g, cap)).toBe(true); expect(batalla(g, T, 'selva', 'tinta')).toEqual([]); expect(g.zonas[cap.id]!.de).toBe('tinta');
    g.vasallos.tinta = { de: 'selva', animo: 0 }; g.zonas[cap.id]!.de = 'selva'; sano(g, T);
    expect(batalla(g, T, 'tinta', 'selva')).toEqual([]);
    let veces = 0; while (!apoyar(g, 'tinta')) veces++;
    expect(veces).toBe(HARTO / 25 - 1); expect(tieneDe(g, 'tinta')).toHaveLength(5); expect(g.pactos[parDe('selva', 'tinta')]).toBeGreaterThan(0); sano(g, T);
  });
  it('los refuerzos no pasan del tope', () => {
    const g = nuevo(T); for (let i = 0; i < 60; i++) reforzar(g, T, 'canon', 4);
    expect(reforzar(g, T, 'canon', 4)).toBeNull(); sano(g, T);
  });
  it('lee partidas viejas o rotas', () => {
    for (const d of [undefined, null, 3, {}, { zonas: 4, vasallos: [], pactos: 'x', parte: {} }]) { const g = leer(d, T); expect(g).toMatchObject(d ? { empezada: false, dia: 0 } : nuevo(T)); sano(g, T); }
    sano(leer({ zonas: { 'corona:0': { de: 'nadie', gente: NaN }, 'corona:4': { de: 'brasa', gente: 900 } }, vasallos: { corona: { de: 'brasa', animo: 1e9 }, brasa: { de: 'corona' }, tinta: { de: 'tinta' } } }, T), T);
    const g = nuevo(T), azar = crearAzar(8); for (let i = 0; i < 40; i++) amanecer(g, T, { ...libre, azar });
    expect(leer(JSON.parse(JSON.stringify(g)), T)).toEqual(g);
  });
});

const r = crearRegistro(paquetes);
const partida = (mas: Partial<{ eleccion: string; puntos: number; conoce: boolean }> = {}) => {
  medir('tapiz');
  let d: Dialogo | null = null, plata = 100;
  const dicho: string[] = [], movio: [Cual, number][] = [], s = r.sistemas.find((q) => q.id === 'conquista')!, tela = new Tela(7, 'tapiz'), e = { conoce: true, puntos: 30, ...mas };
  const senores = { nivel: () => (e.puntos >= 20 ? 1 : e.puntos < -14 ? -1 : 0), puntos: () => e.puntos, tregua: () => false, conoce: () => e.conoce, mover: (q: Cual, n: number) => { movio.push([q, n]); }, sitio: () => null } as unknown as SenoresVivos;
  const j = { registro: r, datos: { cosido: { tela }, senoresVivos: senores, costurera: { eleccion: mas.eleccion ?? null } } as Record<string, unknown>, dimension: null as unknown, hora: 0.1, inventario: { cuentaDe: () => plata, gastar: (_: number, n: number) => (plata >= n ? ((plata -= n), true) : false) }, hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {} };
  const juego = j as unknown as Juego;
  s.iniciar!(juego); s.actualizar!(juego, 2);
  return {
    j, juego, s, e, dicho, movio, plata: () => plata, g: () => s.guardar!(juego) as Guardado, d: () => d,
    amanece() { j.hora = 0.9; s.actualizar!(juego, 0.05); j.hora = 0.05; s.actualizar!(juego, 0.05); },
    abrir: (q: Cual) => { const o = [...charlas].flatMap((f) => f(juego, q, 'Alguien', () => {})).find((x) => x.texto === 'La guerra de los reinos'); o?.accion?.(); return !!o; },
    elegir: (t: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; d = null; o.accion?.(); return true; },
  };
};

describe('en una partida', () => {
  it('no arranca hasta conocer a un señor, después se mueve sola y avisa una vez por mañana', () => {
    const p = partida({ conoce: false }); p.amanece(); expect(p.g()).toMatchObject({ empezada: false, dia: 0 });
    p.e.conoce = true; p.s.actualizar!(p.juego, 2); expect(p.g().empezada).toBe(true);
    for (let i = 0; i < 12; i++) { const n = p.dicho.length; p.amanece(); expect(p.dicho.length - n).toBeLessThanOrEqual(1); }
    expect(p.g().dia).toBe(12); expect(p.dicho.length).toBeGreaterThan(4);
    p.abrir('corona'); expect(p.elegir('No quiero avisos')).toBe(true); const n = p.dicho.length; for (let i = 0; i < 8; i++) p.amanece(); expect(p.dicho).toHaveLength(n); expect(p.g().dia).toBe(20);
  });
  it('gobernar o descoser la deja quieta', () => {
    for (const eleccion of ['gobernar', 'descoser']) { const p = partida({ eleccion }); for (let i = 0; i < 4; i++) p.amanece(); expect(p.g().dia).toBe(0); expect(p.dicho).toEqual([]); expect(conquistaDe(p.juego)!.batalla('selva', 'tinta')).toBe(''); p.abrir('selva'); expect(p.d()!.opciones).toHaveLength(1); }
  });
  it('se mandan refuerzos una vez por día y se cobran una sola vez', () => {
    const p = partida(), antes = tieneDe(p.g(), 'canon').reduce((n, id) => n + p.g().zonas[id]!.gente, 0);
    p.abrir('canon'); expect(p.elegir('Mandar refuerzos')).toBe(true); expect(p.plata()).toBe(70); expect(p.movio).toEqual([['canon', 5]]);
    expect(tieneDe(p.g(), 'canon').reduce((n, id) => n + p.g().zonas[id]!.gente, 0)).toBe(antes + 4);
    p.abrir('canon'); expect(p.elegir('Mandar refuerzos')).toBe(false); expect(p.elegir('Pedirles una paz')).toBe(false);
    p.amanece(); p.abrir('canon'); expect(p.elegir('Pedirles una paz')).toBe(true); expect(p.plata()).toBe(70); expect(Object.values(p.g().pactos)).toContain(10);
    expect(partida({ puntos: 0 }).abrir('canon')).toBe(true);
  });
  it('a un vasallo se lo ayuda a levantarse, y su señor se ofende', () => {
    const p = partida(), g = p.g(); g.vasallos.tinta = { de: 'selva', animo: 80 }; for (let k = 0; k < 5; k++) g.zonas[zona('tinta', k)] = { de: 'selva', gente: 2 };
    expect(conquistaDe(p.juego)!.senor('tinta')).toBe('selva');
    p.abrir('tinta'); expect(p.elegir('Ayudarlos')).toBe(true); expect(p.movio).toEqual([['tinta', 6], ['selva', -6]]); expect(conquistaDe(p.juego)!.senor('tinta')).toBeNull(); expect(p.g().parte.at(-1)).toContain('se levantó');
  });
  it('se guarda, vuelve igual, y viajar a otra dimensión no la borra', () => {
    const p = partida(); for (let i = 0; i < 10; i++) p.amanece();
    const g = JSON.parse(JSON.stringify(p.g())) as Guardado, volver = () => { p.s.cargar!(p.juego, JSON.parse(JSON.stringify(p.s.guardar!(p.juego)))); p.s.iniciar!(p.juego); };
    p.j.dimension = {}; volver(); expect(conquistaDe(p.juego)).toBeUndefined(); expect(p.g()).toEqual(g);
    p.j.dimension = null; volver(); expect(p.g()).toEqual(g);
    // Una partida nueva no hereda nada.
    p.s.iniciar!(p.juego); expect(p.g()).toMatchObject({ dia: 0, empezada: false });
  });
  it('el mapa la muestra: colores de quien manda, rayas de los vasallos y todo con texto', () => {
    const p = partida(), g = p.g(); g.vasallos.tinta = { de: 'selva', animo: 80 }; for (let k = 0; k < 5; k++) g.zonas[zona('tinta', k)] = { de: 'selva', gente: 2 };
    const v = reinos.leer!(p.juego)!, i = v.comarcas.findIndex((c) => c.nombre === 'Borrador');
    expect(v.comarcas[i]).toMatchObject({ color: COLOR.selva, raya: COLOR.tinta, capital: true }); expect(v.filas).toHaveLength(12); expect(v.filas.at(-1)).toMatchObject({ nombre: 'Tinta', cuenta: 'vasallo' });
    const datos = new Uint8ClampedArray(v.lado * v.lado * 4); pintarReinos(v, datos);
    v.trama.forEach((q, k) => { if (!q !== !datos[k * 4 + 3]) throw new Error(`cuadrado ${k}`); });
    for (const c of v.comarcas) expect(c.detalle).not.toMatch(/undefined|NaN/);
    p.j.dimension = {}; expect(reinos.leer!(p.juego)).toBeNull();
  });
});
