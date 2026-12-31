import { beforeAll, describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import type { Juego } from '../src/motor/juego';
import { generar } from '../src/motor/generador';
import { ANCHO, DESDE, medir, type Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { seguros } from '../src/paquetes/caravanas/reglas';
import { amanecer, apoyar, batalla, conquistaDe, enfriar, expuesta, genteDe, type Guardado, HARTO, leer, libres, LLENA, nuevo, parDe, objetivos, pelear, reforzar, registrar, resolver, type Suceso, tieneDe } from '../src/paquetes/conquista/reglas';
import { clavar, puestos, vale } from '../src/paquetes/conquista/puestos';
import { rumor, TEXTOS } from '../src/paquetes/conquista/rumores';
import { armar, CAPITAL, NOMBRES, zona } from '../src/paquetes/conquista/tablero';
import { COLOR } from '../src/paquetes/conquista/textos';
import { Terreno } from '../src/paquetes/conquista/terreno';
import { comarcaEn, PASO, tramar } from '../src/paquetes/conquista/trama';
import { type Cual, dominiosDe } from '../src/paquetes/cosido/dominios';
import type { Cosido } from '../src/paquetes/cosido/tejido';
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

describe('las batallas anunciadas', () => {
  const calma = { tregua: () => false };
  it('se va por lo que se toca, y por una capital sólo cuando quedó sola', () => {
    const g = nuevo(T), l = objetivos(g, T, 'canon', calma); expect(l.length).toBeGreaterThan(0); expect(l.every((z) => !z.capital && z.de !== 'canon')).toBe(true); expect(new Set(l.map((z) => z.id)).size).toBe(l.length);
    const a = l[0]!.de; for (let k = 0; k < 4; k++) g.zonas[zona(a, k)]!.de = 'canon'; expect(objetivos(g, T, 'canon', calma)[0]!.id).toBe(zona(a, CAPITAL)); expect(objetivos(g, T, 'canon', { tregua: () => true })).toEqual([]);
    expect(resolver(g, T, 'canon', zona(a, CAPITAL), true)).toMatchObject([{ que: 'domina', quien: 'canon', a }]); expect(g.vasallos[a]).toMatchObject({ de: 'canon' }); expect(objetivos(g, T, a, calma)).toEqual([]);
  });
  it('quien no puede entrar pierde gente, y nadie se adelanta a una anunciada', () => {
    const g = nuevo(T), z = objetivos(g, T, 'canon', calma)[0]!, era = g.zonas[z.id]!.de, antes = genteDe(g, 'canon'); expect(resolver(g, T, 'canon', z.id, false)).toEqual([{ que: 'aguanta', quien: 'canon', a: era, zona: z.id }]); expect(genteDe(g, 'canon')).toBeLessThan(antes); expect(g.zonas[z.id]!.de).toBe(era);
    const azar = crearAzar(9), h = nuevo(T); for (let i = 0; i < 12; i++) for (const s of amanecer(h, T, { azar, ...calma, aparte: 'brasa:0' })) if ('zona' in s) expect(s.zona).not.toBe('brasa:0');
  });
});

describe('lo que se comenta', () => {
  it('cada cosa tiene algo para decir según de qué lado se vive, sin huecos y con mayúscula', () => {
    const l: Suceso[] = [{ que: 'toma', quien: 'canon', a: 'brasa', zona: 'brasa:0' }, { que: 'aguanta', quien: 'canon', a: 'brasa', zona: 'brasa:1' }, { que: 'domina', quien: 'palmares', a: 'corona', sueltos: [] }, { que: 'alza', quien: 'corona', a: 'palmares' }, { que: 'liga', quien: 'tinta', con: 'selva', a: 'canon' }, { que: 'rompe', quien: 'canon', a: 'brasa' }, { que: 'respiro', quien: 'canon', a: 'brasa' }];
    const azar = crearAzar(4);
    for (const x of l) for (const casa of ['canon', 'brasa', 'umbria', 'palmares', 'corona', 'tinta', 'selva'] as Cual[]) for (let i = 0; i < 12; i++) {
      const g = nuevo(T); registrar(g, [x]);
      const t = rumor(g, T, casa, zona(casa, 0), azar)!; expect(t).not.toMatch(/[{}]|undefined| {2}|\ba el |\bde el /); expect(t.replace(/^[¿¡«]/, '')[0]).toMatch(/\p{Lu}/u);
    }
    expect(new Set(TEXTOS).size).toBe(TEXTOS.length); expect(rumor(nuevo(T), T, 'canon', 'canon:0', azar)).toBeNull();
    const g = nuevo(T); g.vasallos.tinta = { de: 'selva', animo: 90 }; expect(rumor(g, T, 'tinta', 'tinta:4', azar)).toBeTruthy(); expect(rumor(g, T, 'selva', 'selva:4', azar)).toContain('Tinta');
  });
  it('el revuelo y lo que se cuenta duran dos días', () => {
    const g = nuevo(T); g.dia = 5; registrar(g, [{ que: 'toma', quien: 'canon', a: 'brasa', zona: 'brasa:0' }]); expect(g.calor['brasa:0']).toBe(2);
    g.dia++; enfriar(g); expect(g.frescos).toHaveLength(1); expect(g.calor['brasa:0']).toBe(1); g.dia++; enfriar(g); expect(g.frescos).toEqual([]); expect(g.calor).toEqual({});
    expect(leer({ ...nuevo(T), frescos: [null, 3, { que: 'toma', quien: 'canon', a: 'brasa', zona: 'nada', dia: 1 }, { que: 'domina', quien: 'canon', a: 'brasa', dia: 1 }], calor: { x: 4, 'brasa:0': 99 }, sabe: { 'brasa:0': 'nadie' } }, T)).toMatchObject({ frescos: [], calor: { 'brasa:0': 2 }, sabe: {} });
  });
  it('las caravanas dan la vuelta si pueden, y van igual a donde las llaman', () => {
    expect(seguros(['a', 'b', 'c'], 'a', null, (p) => p === 'b')).toEqual(['a', 'c']); expect(seguros(['a', 'b', 'c'], 'a', 'b', (p) => p === 'b')).toEqual(['a', 'b', 'c']); expect(seguros(['a', 'b'], 'a', null, () => true)).toEqual(['a', 'b']);
  });
});

const r = crearRegistro(paquetes);

describe('en el terreno', () => {
  let m: Mundo, datos: Record<string, unknown>;
  beforeAll(() => { ({ mundo: m, datos } = generar(r, 7, 'tapiz')); }, 270_000);
  it('cada comarca tiene su pendón en un lugar que se alcanza a pie, y donde se construye se corre', () => {
    const c = datos.cosido as Cosido, tr = tramar(c.tela, T, () => null), pueblos = (datos.vecindad as { centro: Vec3 }[]).map((p) => p.centro), l = puestos(T, tr, datos.puntadas as never, pueblos, (id) => (id.endsWith(':4') ? [...c.tela.medio(c.tela.dominios.find((d) => d.id === id.split(':')[0])!), 0].map((v, i, q) => (i === 1 ? 30 : i === 2 ? q[1]! : v)) as unknown as Vec3 : null));
    const hay = l.map((p) => [p, clavar(m, p)] as const), con = new Set(hay.filter(([, q]) => q).map(([p]) => p.zona));
    console.log('pendones', l.length, 'con lugar', hay.filter(([, q]) => q).length, 'comarcas', con.size);
    expect(T.zonas.filter((z) => !con.has(z.id)).map((z) => z.nombre)).toEqual([]);
    for (const [p, q] of hay) if (q) { expect(vale(m, q)).toBe(true); expect(Math.hypot(q[0] - p.x, q[2] - p.z)).toBeLessThan(23); }
    const [p, q] = hay.find((x) => x[1])!; m.cambios.set(m.indice(q![0], q![1] - 1, q![2]), 1); expect(vale(m, q!)).toBe(false); expect(clavar(m, p)).not.toEqual(q); m.cambios.delete(m.indice(q![0], q![1] - 1, q![2]));
  }, 120_000);
  it('aparecen al acercarse con su patrulla, cambian con quien manda y al irse no queda nada', () => {
    const c = datos.cosido as Cosido, tr = tramar(c.tela, T, () => null), l = puestos(T, tr, datos.puntadas as never, [], () => null), p = l.find((q) => clavar(m, q) && q.zona.startsWith('corona'))!, pos = clavar(m, p)!, puestas = new Set<unknown>(); let dueno: Cual = 'corona', vasallo: Cual | null = null; const dicho: string[] = [];
    const j = { registro: r, mundo: m, datos: {}, esNoche: false, interactuables: new Set<Interactuable>(), jugador: { pos: [pos[0], pos[1], pos[2]] as Vec3, get ojos() { return this.pos; } }, avisar: (t: string) => dicho.push(t), render: { objetos: { add: (o: unknown) => puestas.add(o), remove: (o: unknown) => puestas.delete(o) } } };
    const t = new Terreno(j as unknown as Juego, l, () => ({ dueno, vasallo, caliente: false }), (z) => z, () => 'Hola'), pasar = (s: number, callada = false) => { for (let k = 0; k < s; k += 0.05) t.actualizar(0.05, callada); };
    pasar(12); const era = t.cuantos; expect(era.pendones).toBeGreaterThan(0); expect(era.gente).toBe(2);
    pasar(60); const patrulla = [...j.interactuables].filter((q) => q.nombre?.startsWith('Patrulla')); expect(patrulla).toHaveLength(2); expect(patrulla[0]!.nombre).toContain('la Corona'); patrulla[0]!.alUsar(j as unknown as Juego); expect(dicho.at(-1)).toContain('Hola');
    // Siguen sobre el suelo y cerca del pendón.
    for (const q of patrulla) expect(Math.hypot(q.centro()[0] - pos[0], q.centro()[2] - pos[2])).toBeLessThan(17);
    dueno = 'brasa'; vasallo = 'corona'; pasar(12); expect([...j.interactuables].some((q) => q.nombre?.includes('la Corona'))).toBe(false); expect(t.cuantos.pendones).toBe(era.pendones * 2);
    // Con una batalla armada al lado se guardan, para no confundir.
    for (let k = 0; k < 20; k++) t.actualizar(0.05, false, pos); expect(t.cuantos.pendones).toBeLessThan(era.pendones * 2); pasar(3);
    pasar(1, true); expect(t.cuantos.gente).toBe(0);
    j.jugador.pos = [pos[0], 200, pos[2] + 900]; pasar(1); expect(t.cuantos).toEqual({ pendones: 0, gente: 0 }); expect(puestas.size).toBe(0); expect(j.interactuables.size).toBe(0);
  }, 60_000);
});
const partida = (mas: Partial<{ eleccion: string; puntos: number; conoce: boolean }> = {}) => {
  medir('tapiz');
  let d: Dialogo | null = null, plata = 100;
  const dicho: string[] = [], movio: [Cual, number][] = [], s = r.sistemas.find((q) => q.id === 'conquista')!, tela = new Tela(7, 'tapiz'), e = { conoce: true, puntos: 30, ...mas };
  const senores = { nivel: () => (e.puntos >= 20 ? 1 : e.puntos < -14 ? -1 : 0), puntos: () => e.puntos, tregua: () => false, conoce: () => e.conoce, mover: (q: Cual, n: number) => { movio.push([q, n]); }, sitio: () => null } as unknown as SenoresVivos;
  const j = { registro: r, datos: { puntadas: [], cosido: { tela }, senoresVivos: senores, costurera: { eleccion: mas.eleccion ?? null } } as Record<string, unknown>, dimension: null as unknown, hora: 0.1, interactuables: new Set(), creativo: false, jugador: { pos: [80, 30, 80] as Vec3 }, mundo: null as unknown, render: { objetos: { add() {}, remove() {} } }, inventario: { cuentaDe: () => plata, gastar: (_: number, n: number) => (plata >= n ? ((plata -= n), true) : false) }, hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {} };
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
  it('dice qué comarca es, dónde se pelea y por dónde es peligroso ir', () => {
    const p = partida(), q = conquistaDe(p.juego)!, tela = new Tela(7, 'tapiz'), tr = tramar(tela, T, () => null), i = T.zonas.findIndex((z) => z.id === 'umbria:1'), [x, z] = tr.fichas[i]!;
    expect(comarcaEn(tr, x, z)).toBe(i + 1); expect(comarcaEn(tr, 1e6, 0)).toBe(0); expect(q.en(tela.casa.x, tela.casa.z)).toBeNull();
    expect(q.en(x, z)).toEqual({ id: 'umbria:1', nombre: 'La Humedad', casa: 'umbria', dueno: 'umbria', caliente: false }); expect(q.peligro([x - 60, 0, z], [x + 60, 0, z])).toBeNull(); expect(q.rumor(x, z)).toBeNull();
    registrar(p.g(), [{ que: 'toma', quien: 'selva', a: 'umbria', zona: 'umbria:1' }]); p.g().zonas['umbria:1']!.de = 'selva';
    expect(q.en(x, z)).toMatchObject({ dueno: 'selva', caliente: true }); expect(q.peligro([x - 60, 0, z], [x + 60, 0, z])).toBe('La Humedad'); expect(q.rumor(x, z)).toBeTruthy();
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
