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
import { amanecer, anunciar, AVISA, CADA, defiende, descanso, DURA, finalDe, type Guardado, leer, META, nuevo, proxima, quienes, terminar, type Toma, tomar, vidaDe } from '../src/paquetes/fronteras/reglas';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { charlas, RIVALIDADES, type SenoresVivos } from '../src/paquetes/senores/reglas';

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

describe('el campo', () => {
  it('todos los rivales tienen dónde pelear en su orilla, y todo se alcanza a pie', () => {
    const c = datos.cosido as Cosido;
    for (const [d, q] of campos) {
      expect(q, d).toBeTruthy();
      const { pendones: p, campamentos: k, sitio } = q!;
      expect(c.dominioEn(sitio.centro[0], sitio.centro[2])?.id).toBe(d);
      const l = new Set(alcanzar(m, sitio.centro, 4000).lugares.map(String));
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
  const senores: SenoresVivos = { nivel: (q) => ((puntos[q] ?? 0) <= -50 ? -2 : 0), precio: (n) => n, puntos: (q) => puntos[q] ?? 0, tregua: (q) => tregua.has(q), conoce: () => true, mover: (q, n, corre = true) => { movio.push([q, n, corre]); }, sitio: () => null, nombre: (q) => q, pasos: () => [0, 5], pactar() {} };
  const j = {
    registro: r, mundo: m, datos: { ...datos, senoresVivos: senores } as Record<string, unknown>, dimension: null, hora: 0.1, esNoche: false, creativo: false, estado: 'juego', cubierto: false, interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, salud: { vida: 10 },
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
    p.j.datos.conquista = { senor: (d: Cual) => (d === 'tinta' ? senor : null), fuerza: () => 0.5, batalla: (a: Cual, b: Cual) => { hubo.push([a, b]); return 'Cambió una comarca.'; } };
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
