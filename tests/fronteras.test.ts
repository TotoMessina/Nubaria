import { beforeAll, describe, expect, it } from 'vitest';
import { Dotes } from '../src/motor/dotes';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { type Cual, dominiosDe } from '../src/paquetes/cosido/dominios';
import type { Cosido } from '../src/paquetes/cosido/tejido';
import { buscar, type Campo, medir } from '../src/paquetes/fronteras/campo';
import { amanecer, anunciar, anunciarGuerra, ARIETE, AVISA, CADA, defiende, descanso, DURA, finalDe, fronterasDe, type Guardado, leer, META, nuevo, ORDENES, proxima, quienes, RESERVAS, reservas, rueda, siguienteOrden, terminar, type Toma, tomar, vidaDe } from '../src/paquetes/fronteras/reglas';
import { HACE, oficioDe, TROPA } from '../src/paquetes/fronteras/tropas';
import { NOMBRES } from '../src/paquetes/conquista/tablero';
import { Teclas } from '../src/motor/teclas';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { charlas, PROPIO, RIVALIDADES, type SenoresVivos } from '../src/paquetes/senores/reglas';

const r = crearRegistro(paquetes), IDS = RIVALIDADES.map((p) => p.id), SITIO = { centro: [1, 2, 3] as Vec3, hacia: [1, 0] as [number, number] };
let m: Mundo, datos: Record<string, unknown>;
const campos = new Map<Cual, Campo | null>();
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
beforeAll(() => {
  // La tarjeta de arriba se dibuja en la página: acá alcanza con que no moleste.
  const nada = (): unknown => ({ style: {}, classList: { toggle() {} }, querySelector: nada, append() {} });
  (globalThis as { document?: unknown }).document ??= { createElement: nada, getElementById: () => null };
  ({ mundo: m, datos } = generar(r, 7, 'cosido'));
  const ciudades = datos.ciudades as Ciudad[];
  for (const { id: d } of dominiosDe('cosido')) if (d !== 'costura') campos.set(d, buscar(m, datos.cosido as Cosido, datos.puntadas as never, d, (x, z) => ciudades.some((c) => Math.hypot(c.centro[0] - x, c.centro[2] - z) < 58), Math.random));
}, 270_000);

describe('las reglas de la frontera', () => {
  it('un pendón lo toma quien tiene más gente, primero hay que soltarlo, y solo vuelve a como estaba', () => {
    const p: Toma = { k: 0, de: null }; let t = 0;
    while (p.de === null && t < 30) { tomar(p, [2, 1], 0.1); t += 0.1; }
    expect(p.de).toBe(0); expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(8);
    expect(tomar(p, [2, 2], 1)).toBe(false); expect(p.k).toBe(-1);
    for (let i = 0; i < 30; i++) tomar(p, [0, 1], 0.1);
    expect(p.de).toBe(0); expect(p.k).toBeGreaterThan(-1);
    for (let i = 0; i < 100; i++) tomar(p, [0, 0], 0.1);
    expect(p.k).toBeCloseTo(-1);
    for (let i = 0; i < 40; i++) tomar(p, [0, 3], 0.1);
    expect(p.de).toBeNull();
    for (let i = 0; i < 40; i++) tomar(p, [0, 9], 0.1);
    expect(p.de).toBe(1);
  });
  it('termina por puntos o por tiempo, y puede ser empate', () => {
    expect([finalDe([20, 30], 50), finalDe([META, 30], 50), finalDe([10, 30], DURA), finalDe([10, 10], DURA)]).toEqual([null, 0, 1, 'empate']);
    expect(vidaDe(true, 999)).toBe(vidaDe(true, 8)); expect(vidaDe(false, 999)).toBeLessThan(vidaDe(true, 0));
    expect(descanso(0, 0)).toBe(9); expect(descanso(0, 90)).toBe(4); expect(descanso(90, 0)).toBe(14);
  });
  it('avisa con días, y si nadie fue se arreglan solos', () => {
    const g = nuevo(), dice: unknown[] = [];
    for (let i = 0; i < CADA + AVISA + 1; i++) { const q = amanecer(g, IDS); dice.push(q); if (q === 'toca') anunciar(g, proxima(g, IDS)!, SITIO); }
    expect(dice.filter(Boolean)).toEqual(['toca', 'faltan', 'hoy', 'sola']);
  });
  it('va rotando entre las rivalidades, y con tregua o sin ganas no hay', () => {
    const g = nuevo(), van: string[] = [];
    for (let i = 0; i < IDS.length; i++) { const id = proxima(g, IDS)!; van.push(id); anunciar(g, id, SITIO); terminar(g, null); }
    expect(van).toEqual(IDS); expect(proxima(g, [])).toBeNull(); expect(proxima(g, [IDS[3]!])).toBe(IDS[3]);
    anunciar(g, IDS[0]!, SITIO); expect(amanecer(g, [IDS[1]!])).toBe('tregua'); expect(g.sitio).toBeNull();
    g.paz = true; for (let i = 0; i < 20; i++) expect(amanecer(g, IDS)).toBeNull();
  });
  it('quien perdió va a buscar el desquite a la orilla del otro', () => {
    const g = nuevo(), { id, a, b } = RIVALIDADES[0]!;
    expect(quienes(g, id)).toEqual([a, b]);
    anunciar(g, id, SITIO); expect(defiende(g)).toBe(b); terminar(g, a);
    expect(quienes(g, id)).toEqual([b, a]);
  });
  it('lee partidas viejas o rotas', () => {
    for (const d of [undefined, null, 3, {}, { faltan: 1, cual: 'x' }, { faltan: 1, cual: IDS[0], ataca: 'selva', sitio: SITIO }, { faltan: 0, cual: '', ganan: { 'corona-voltaje': 'tinta' }, premios: ['nadie'] }]) expect({ ...leer(d), cual: '' }).toEqual(nuevo());
    const g = nuevo(); anunciar(g, IDS[2]!, SITIO); g.ganan[IDS[1]!] = 'canon';
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });
});

describe('las reglas de la guerra', () => {
  it('cada reino trae su gente especial, y son dos por lado', () => {
    expect(Object.keys(TROPA).sort()).toEqual(Object.keys(NOMBRES).sort()); expect(new Set(Object.values(TROPA).map((x) => x.nombre)).size).toBe(12);
    for (const d of Object.keys(TROPA) as Cual[]) { expect([0, 1, 2, 3, 4, 5, 6].map((n) => oficioDe(d, n)).filter((o) => o !== 'comun')).toHaveLength(2); expect(HACE[TROPA[d]!.oficio]).toBeTruthy(); }
  });
  it('quien trae más gente aguanta más, el ariete pide mayoría y las órdenes dan la vuelta', () => {
    expect(reservas(0.5)).toBe(RESERVAS); expect(reservas(0.8)).toBeGreaterThan(RESERVAS); expect(reservas(0) + reservas(1)).toBe(RESERVAS * 2);
    expect(rueda([1, 0])).toBeGreaterThan(0); expect(rueda([1, 3])).toBe(0); expect(rueda([0, 1])).toBeLessThan(0); expect(rueda([9, 0])).toBe(ARIETE.tope);
    let o = ORDENES[0]!.id; for (const _ of ORDENES) o = siguienteOrden(o); expect(o).toBe('avanzar'); expect(new Teclas().de('orden')).toBe('KeyX');
  });
  it('una batalla por una comarca no toca la ronda de las fronteras, y se guarda entera', () => {
    const g = nuevo(); g.cual = IDS[2]!; anunciarGuerra(g, 'canon', { tipo: 'puesto', zona: 'brasa:1', defiende: 'brasa' }, SITIO, 1);
    expect(defiende(g)).toBe('brasa'); expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    for (const guerra of [{ tipo: 'nada', zona: 'x', defiende: 'brasa' }, { tipo: 'campo', zona: 3, defiende: 'brasa' }, { tipo: 'campo', zona: 'x', defiende: 'canon' }, { tipo: 'campo', zona: 'x', defiende: 'costura' }]) expect(leer({ ...g, guerra })).toMatchObject({ faltan: null, guerra: null, sitio: null });
    expect(amanecer(g, [], { hay: false, sigue: true })).toBe('hoy'); terminar(g, 'canon'); expect(g).toMatchObject({ cual: IDS[2], ganan: {}, guerra: null, seguida: true, hoy: true });
    anunciarGuerra(g, 'canon', { tipo: 'puesto', zona: 'brasa:1', defiende: 'brasa' }, SITIO, 1); expect(amanecer(g, IDS)).toBe('tregua'); expect(g.guerra).toBeNull();
  });
});

describe('el campo', () => {
  it('todos los rivales tienen dónde pelear en su orilla, y todo se alcanza a pie', () => {
    const c = datos.cosido as Cosido;
    for (const [d, q] of campos) {
      expect(q, d).toBeTruthy();
      const { pendones: p, campamentos: k, sitio } = q!;
      expect(c.dominioEn(sitio.centro[0], sitio.centro[2])?.id).toBe(d);
      const l = new Set(alcanzar(m, sitio.centro, 12000).lugares.map(String));
      for (const x of [...p, ...k, ...q!.puestos.flat(), ...q!.tiendas.flat()]) expect(l.has(String(x)), d).toBe(true);
      expect(Math.min(plano(p[0]!, p[1]!), plano(p[1]!, p[2]!)), d).toBeGreaterThan(5); expect(plano(k[0], k[1]), d).toBeGreaterThan(20);
      // Al volver otro día se arma igual.
      expect(medir(m, sitio)).toEqual(q);
    }
  });
});

const partida = (g: Partial<Guardado>, puntos: Partial<Record<Cual, number>> = {}) => {
  let d: Dialogo | null = null;
  const bolsa: Record<string, number> = {}, dicho: string[] = [], movio: [Cual, number, boolean][] = [], s = r.sistemas.find((q) => q.id === 'fronteras')!, tregua = new Set<Cual>();
  const jugador = { pos: [0, 0, 0] as Vec3, vel: [0, 0, 0] as Vec3, yaw: 0, enSuelo: true, montura: null as unknown, empujar() {}, dotes: new Dotes(), get ojos(): Vec3 { return [this.pos[0], this.pos[1] + 1.55, this.pos[2]]; } };
  const senores: SenoresVivos = { nivel: (q) => ((puntos[q as Cual] ?? 0) <= -50 ? -2 : 0), precio: (n) => n, puntos: (q) => puntos[q as Cual] ?? 0, tregua: (q) => tregua.has(q as Cual), conoce: () => true, mover: (q, n, corre = true) => { movio.push([q as Cual, n, corre]); }, sitio: () => null, nombre: (q) => q, pasos: () => [0, 5], pactar() {} };
  const j = {
    registro: r, mundo: m, datos: { ...datos, senoresVivos: senores } as Record<string, unknown>, dimension: null, hora: 0.1, calma: { dicho() {} }, entrada: { mapa: { nombre: () => 'X' } }, esNoche: false, creativo: false, estado: 'juego', cubierto: false, interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, salud: { vida: 10 },
    herir(n: number) { this.salud.vida -= n; return true; },
    inventario: { sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, eventos: { emitir() {}, on() {} }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const juego = j as unknown as Juego;
  s.cargar!(juego, { ...nuevo(), ...g }); s.iniciar!(juego);
  return {
    j, juego, bolsa, dicho, movio, tregua, g: () => s.guardar!(juego) as Guardado, d: () => d, pasar: (seg: number, dt = 0.05) => { for (let t = 0; t < seg; t += dt) s.actualizar!(juego, dt); },
    amanece() { j.hora = 0.9; s.actualizar!(juego, 0.05); j.hora = 0.05; s.actualizar!(juego, 0.05); },
    elegir: (t: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; d = null; o.accion?.(); return true; },
  };
};
/** El día de la batalla entre la selva y Tinta, con quien juega parado en el medio. */
const dia = (puntos: Partial<Record<Cual, number>> = {}) => {
  const q = campos.get('tinta')!, p = partida({ cual: 'selva-tinta', ataca: 'selva', faltan: 0, sitio: q.sitio }, puntos), [x, y, z] = q.pendones[1]!;
  p.j.jugador.pos = [x + 1.5, y, z + 0.5]; p.pasar(0.6);
  return { ...p, q, hablar: (n: string) => [...p.j.interactuables].find((i) => i.nombre?.includes(n))!.alUsar(p.juego) };
};

describe('en una partida', () => {
  it('se pelea con quien se elige, termina, paga una vez y no queda nadie en el campo', () => {
    const p = dia(); p.hablar('Selva');
    expect(p.elegir('Pelear con')).toBe(true);
    expect(p.j.golpeables.size).toBe(7);
    let t = 0;
    // Quien juega le pega a quien tenga cerca y va al pendón que no es suyo.
    while (!p.d() && t < DURA + 5) { p.pasar(0.5); t += 0.5; const u = p.j.jugador.pos, c = [...p.j.golpeables].filter((g) => plano(g.centro(), u) < 3)[0]; c?.alGolpear(p.juego, [1, 0, 0], { dano: 3 } as never); if (t % 12 === 0) { const w = p.q.pendones[(t / 12) % 3]!; p.j.jugador.pos = [w[0] + 1.5, w[1], w[2] + 0.5]; } }
    const gano = p.g().ganan['selva-tinta'] === 'selva';
    console.log('batalla', t.toFixed(0), 's', p.d()?.parrafos.join(' | '), 'vida', p.j.salud.vida);
    expect(t).toBeGreaterThan(50); expect(p.d()).toBeTruthy();
    expect(p.bolsa['base:moneda']).toBe(gano ? 45 : 15); expect(p.movio).toEqual([gano ? ['selva', 14, true] : ['selva', 5, false]]);
    if (gano) expect(p.bolsa['selva:estandarte']).toBe(1);
    expect(p.j.golpeables.size).toBe(0); expect(p.j.salud.vida).toBeGreaterThanOrEqual(2);
    expect(p.g()).toMatchObject({ faltan: null, sitio: null, hoy: true });
    p.hablar('Selva'); expect(p.elegir('Pelear con')).toBe(false);
    // Lejos, se desarma todo.
    p.j.jugador.pos = [0, 0, 0]; p.pasar(0.2); expect(p.j.interactuables.size).toBe(0);
  }, 240_000);
  it('sin ayuda los dos lados están parejos: quien mira de lejos no decide', () => {
    const p = dia(); p.hablar('Tinta'); p.elegir('Pelear con');
    const [x, y, z] = p.q.sitio.centro; p.j.jugador.pos = [x, y + 30, z];
    let t = 0; while (!p.d() && t < DURA + 5) { p.pasar(0.5); t += 0.5; }
    console.log('sola', t, p.d()?.parrafos[0]); expect(p.d()).toBeTruthy();
  }, 240_000);
  it('irse lejos no cuesta nada', () => {
    const p = dia(); p.hablar('Tinta'); p.elegir('Pelear con'); p.pasar(3);
    p.j.jugador.pos = [0, 0, 0]; p.pasar(12);
    expect(p.j.golpeables.size).toBe(0); expect(p.movio).toEqual([]); expect(p.g().hoy).toBe(true); expect(p.dicho.at(-1)).toContain('siguieron sin vos');
  });
  it('la lista negra no pelea, de tarde no se pelea y con los dos de tu lado comen juntos', () => {
    const a = dia({ tinta: -60 }); a.hablar('Tinta'); expect(a.elegir('Pelear con')).toBe(false); a.hablar('Selva'); expect(a.elegir('Proponer')).toBe(false);
    a.j.hora = 0.6; a.hablar('Selva'); expect(a.elegir('Pelear con')).toBe(false);
    const b = dia({ tinta: 25, selva: 25 }); b.hablar('Tinta'); expect(b.elegir('Proponer')).toBe(true); expect(b.elegir('Que coman')).toBe(true);
    expect(b.movio).toEqual([['tinta', 4, false], ['selva', 4, false]]); expect(b.g()).toMatchObject({ faltan: null, hoy: true, ganan: {} });
  });
  it('se anuncia sola, el campo queda lejos de lo construido, y con tregua se suspende', () => {
    const p = partida({}); for (let i = 0; i < CADA; i++) p.amanece();
    const g = p.g(); expect(g.faltan).toBe(AVISA); expect(g.sitio).toBeTruthy(); expect(p.dicho.at(-1)).toContain('Hay batalla en 2 días');
    expect(r.lugares.find((l) => l.id === 'fronteras')!.lista(p.juego)).toHaveLength(1);
    p.tregua.add('corona'); p.tregua.add('voltaje'); p.amanece();
    expect(p.dicho.at(-1)).toContain('suspendió'); expect(p.g().sitio).toBeNull();
  });
  it('lo que pasa en la frontera mueve el tablero, y un vasallo no pelea por su cuenta', () => {
    const p = partida({ cual: 'selva-tinta', ataca: 'selva', faltan: 0, sitio: campos.get('tinta')!.sitio }), hubo: Cual[][] = []; let senor: Cual | null = null;
    p.j.datos.conquista = { senor: (d: Cual) => (d === 'tinta' ? senor : null), fuerza: () => 0.5, frente: () => null, objetivos: () => [], apartar() {}, batalla: (a: Cual, b: Cual) => { hubo.push([a, b]); return 'Cambió una comarca.'; } };
    p.amanece(); expect(hubo).toHaveLength(1); expect([...hubo[0]!].sort()).toEqual(['selva', 'tinta']); expect(hubo[0]![0]).toBe(p.g().ganan['selva-tinta']); expect(p.dicho.at(-1)).toContain('Cambió una comarca.');
    const q = partida({ cual: 'selva-tinta', ataca: 'selva', faltan: 1, sitio: campos.get('tinta')!.sitio }); q.j.datos.conquista = p.j.datos.conquista; senor = 'noche';
    q.amanece(); expect(q.g().sitio).toBeNull(); expect(q.dicho.at(-1)).toContain('suspendió');
    const [o] = [...charlas].flatMap((f) => f(q.juego, 'selva', 'Alguien', () => {})).filter((x) => x.texto.startsWith('La frontera')); o!.accion!();
    expect(q.d()!.parrafos[0]).toContain('un vasallo no pelea'); expect(q.elegir('Desafiarlos')).toBe(false);
  });
  it('un señor deja desafiar a su rival para mañana', () => {
    const p = partida({}), abrir = () => { const [o] = [...charlas].flatMap((f) => f(p.juego, 'canon', 'Alguien', () => {})); o!.accion!(); };
    abrir(); expect(p.elegir('Desafiarlos')).toBe(true); expect(p.g()).toMatchObject({ faltan: 1, cual: 'escarcha-canon', ataca: 'escarcha' });
    abrir(); expect(p.elegir('Desafiarlos')).toBe(false);
    p.amanece(); expect(p.g().faltan).toBe(0);
    abrir(); expect(p.elegir('No quiero')).toBe(true); expect(p.g()).toMatchObject({ paz: true, faltan: null });
  });
  it('ya empezada, si se hace de día otra vez no queda nadie peleando', () => {
    const p = dia(); p.hablar('Selva'); p.elegir('Pelear con'); p.pasar(1); p.amanece();
    expect(p.j.golpeables.size).toBe(0); expect(p.dicho.at(-1)).toContain('sin vos');
  });
});

describe('las batallas de la guerra', () => {
  /** La casa de Tinta, con el tablero de mentira: Selva puede ir por una comarca o por la capital. */
  const guerra = (k: number) => {
    const c = datos.cosido as Cosido, d = c.tela.dominios.find((x) => x.id === 'tinta')!, [mx, mz] = c.tela.medio(d), zona = `tinta:${k}`, fin: unknown[] = [], aparte: (string | null)[] = [];
    const o = { zona, nombre: NOMBRES.tinta![k]!, capital: k === 4, casa: 'tinta', dueno: 'tinta', donde: [mx, mz] }, p = partida({});
    p.j.datos.conquista = { senor: () => null, fuerza: () => 0.5, batalla: () => '', objetivos: (q: Cual) => (q === 'selva' ? [o] : []), frente: () => ({ ...o, ataca: 'selva' }), sigue: () => true, apartar: (z: string | null) => { aparte.push(z); }, resolver: (...a: unknown[]) => { fin.push(a); return 'Cambió el tablero.'; }, en: (x: number, z: number) => (c.dominioEn(x, z)?.id === 'tinta' ? { id: zona } : null) };
    const abrir = () => { const [q] = [...charlas].flatMap((f) => f(p.juego, 'selva', 'Alguien', () => {})).filter((x) => x.texto.startsWith('Salir')); q!.accion!(); };
    /** Se anuncia con el señor, llega la mañana y quien juega va hasta el campo. */
    const ir = (con: string) => {
      abrir(); expect(p.elegir('Ir por')).toBe(true); p.amanece(); expect(p.g().faltan).toBe(0);
      const s = p.g().sitio!.centro; p.j.jugador.pos = [s[0] + 0.5, s[1], s[2] + 0.5]; p.pasar(0.6);
      [...p.j.interactuables].find((i) => i.nombre?.startsWith('El pendón') && i.nombre.includes(con))!.alUsar(p.juego); expect(p.elegir('Pelear con')).toBe(true);
    };
    /** Quien juega le pega a lo que tenga más cerca, y si no hay nadie va al medio. */
    const jugar = (limite: number) => { let t = 0; for (; !p.d() && t < limite; t += 1.2) { p.pasar(1.2); const u = p.j.jugador, [b] = [...p.j.golpeables].sort((x, y) => plano(x.centro(), u.pos) - plano(y.centro(), u.pos)); if (!b) continue; const e = b.centro(); u.pos = [e[0] + 1, m.cima(Math.floor(e[0] + 1), Math.floor(e[2])) + 1, e[2]]; b.alGolpear(p.juego, [1, 0, 0], { dano: 5, empuje: 1, congela: 0 } as never); } return t; };
    return { ...p, zona, fin, aparte, abrir, ir, jugar };
  };
  const nadie = (p: ReturnType<typeof guerra>) => { expect(p.j.golpeables.size).toBe(0); p.j.jugador.pos = [0, 0, 0]; p.pasar(0.2); expect(p.j.interactuables.size).toBe(0); };
  it('en campo abierto se pelea hasta quedarse sin aliento, y mueve el tablero una vez', () => {
    const p = guerra(0); p.ir('Selva'); expect(p.g().guerra).toMatchObject({ tipo: 'campo', zona: 'tinta:0', defiende: 'tinta' }); expect([...p.j.golpeables].some((x) => x.nombre === 'Borroneados')).toBe(true);
    const t = p.jugar(230); expect(p.d()).toBeTruthy(); expect(t).toBeGreaterThan(20); expect(p.fin).toHaveLength(1); expect(p.fin[0]).toEqual(['selva', 'tinta:0', expect.any(Boolean)]); expect(p.d()!.parrafos.join()).toMatch(/aliento.*Cambió el tablero/s);
    const gano = (p.fin[0] as unknown[])[2]; expect(p.bolsa['base:moneda']).toBe(gano ? 50 : 15); expect(p.aparte.at(-1)).toBeNull(); expect(p.g()).toMatchObject({ guerra: null, hoy: true, ganan: {} }); nadie(p);
  }, 120_000);
  it('por un puesto hay parapetos: quien defiende los vuelve a apilar', () => {
    const p = guerra(1); p.ir('Tinta'); expect(p.g().guerra!.tipo).toBe('puesto'); expect([...p.j.golpeables].some((x) => x.nombre === 'Parapeto')).toBe(false);
    const s = p.g().sitio!.centro; p.j.jugador.pos = [s[0] + 0.5, s[1] + 30, s[2] + 0.5]; let caido: Interactuable | undefined;
    for (let t = 0; t < 120 && !caido && !p.d(); t++) { p.pasar(1); caido = [...p.j.interactuables].find((x) => x.nombre === 'Parapeto caído'); }
    expect(caido).toBeTruthy(); caido!.alUsar(p.juego); expect(p.dicho.at(-1)).toContain('siguen rodando'); p.pasar(10.2); if (!p.d()) { caido!.alUsar(p.juego); expect(p.j.interactuables.has(caido!)).toBe(false); }
    const q = guerra(1); q.ir('Selva'); expect([...q.j.golpeables].filter((x) => x.nombre === 'Parapeto').length).toBeGreaterThan(1); q.jugar(170); expect(q.fin).toHaveLength(1); nadie(q);
  }, 120_000);
  it('a la capital se entra con el ariete por la puerta, y nadie la cruza cerrada', () => {
    const p = guerra(4); p.ir('Selva'); expect(p.g().guerra!.tipo).toBe('capital'); const c = datos.cosido as Cosido, s = p.g().sitio!.centro; expect(c.dominioEn(s[0], s[2])!.id).toBe('tinta');
    p.jugar(240); expect(p.fin).toHaveLength(1); expect(p.dicho.some((t) => t.includes('Llegó el ariete'))).toBe(true); const gano = (p.fin[0] as unknown[])[2]; if (gano) { expect(p.dicho.some((t) => t.includes('Se abrió'))).toBe(true); expect(p.bolsa['base:moneda']).toBe(90); expect(p.movio).toEqual([['selva', 20, false], ['tinta', -6, false]]); } nadie(p);
    const q = guerra(4); q.ir('Tinta'); expect([...q.j.golpeables].some((x) => x.nombre === 'Ariete')).toBe(true);
  }, 120_000);
  it('con una orden la gente sigue o aguanta, y afuera de la batalla no hay a quién ordenar', () => {
    const p = guerra(0), j = p.juego; expect(j.ordenar).toBeNull(); p.ir('Selva'); const s = p.g().sitio!, u = p.j.jugador, lejos = campoDe(p);
    j.ordenar!(); expect(p.dicho.at(-1)).toContain('Conmigo'); u.pos = [lejos[0] + 0.5, lejos[1], lejos[2] + 0.5]; j.ordenar!(); expect(p.dicho.at(-1)).toContain('Acá nos quedamos'); p.pasar(2); j.ordenar!(); expect(p.dicho.at(-1)).toContain('Adelante');
    expect(s).toBeTruthy(); u.pos = [0, 0, 0]; p.pasar(12); expect(j.ordenar).toBeNull(); expect(p.fin).toHaveLength(1);
  }, 60_000);
  it('con reino propio se sale a conquistar, se defiende lo de uno y si alguien ya viene eso va primero', () => {
    const p = guerra(0), q = p.j.datos.conquista as Record<string, unknown>, objetivos = q.objetivos as (d: Cual) => unknown[], salir = () => fronterasDe(p.juego)!.salir('propio', 'Villa Dedal', () => {});
    q.objetivos = (d: string) => (d === 'propio' ? objetivos('selva') : []); q.amenaza = () => null; salir(); expect(p.elegir('Ir por')).toBe(true); expect(p.g()).toMatchObject({ ataca: 'propio', faltan: 1, guerra: { defiende: 'tinta' } });
    p.amanece(); const s = p.g().sitio!.centro; p.j.jugador.pos = [s[0] + 0.5, s[1], s[2] + 0.5]; p.pasar(0.6); const pendon = (n: string) => [...p.j.interactuables].find((i) => i.nombre?.startsWith('El pendón') && i.nombre.includes(n))!;
    pendon('Tinta').alUsar(p.juego); expect(p.elegir('Pelear con')).toBe(false); pendon(PROPIO.nombre).alUsar(p.juego); expect(p.elegir('Pelear con')).toBe(true);
    p.jugar(230); expect(p.fin).toEqual([['propio', 'tinta:0', expect.any(Boolean)]]); expect(p.d()!.parrafos.join()).not.toMatch(/undefined/); nadie(p);
    // Mientras tanto Selva juntó gente: antes de volver a salir hay que defender.
    p.amanece(); expect(p.g()).toMatchObject({ faltan: null, hoy: false });
    p.g().calma = CADA; q.amenaza = () => ({ ...objetivos('selva')[0] as object, dueno: 'propio', ataca: 'selva' }); salir(); expect(p.elegir('Ir por')).toBe(true); expect(p.d()!.oficio).toBe('Llegó un mensajero'); expect(p.g()).toMatchObject({ ataca: 'selva', faltan: 1, guerra: { defiende: 'propio' } });
  }, 120_000);
  const campoDe = (p: ReturnType<typeof guerra>) => p.g().sitio!.centro;
  it('se anuncian solas por turno con las de frontera, y si nadie va igual mueven el tablero', () => {
    const p = guerra(1); for (let i = 0; i < CADA; i++) p.amanece(); expect(p.g()).toMatchObject({ faltan: AVISA, ataca: 'selva', guerra: { zona: 'tinta:1' } }); expect(p.dicho.at(-1)).toContain('va por Los Tachones'); expect(p.aparte.at(-1)).toBe('tinta:1');
    expect(r.lugares.find((l) => l.id === 'fronteras')!.lista(p.juego)[0]!.nombre).toContain('Los Tachones'); p.abrir(); expect(p.elegir('Ir por')).toBe(false);
    for (let i = 0; i <= AVISA; i++) p.amanece(); expect(p.fin).toHaveLength(1); expect(p.dicho.at(-1)).toContain('sin vos por Los Tachones');
    for (let i = 0; i < CADA; i++) p.amanece(); expect(p.g()).toMatchObject({ faltan: AVISA, guerra: null });
  });
});
