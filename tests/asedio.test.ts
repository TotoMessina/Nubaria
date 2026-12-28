import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { conRumbo, ejeDe, mover, plegar, PUENTE, TABLON } from '../src/paquetes/asedio/puente';
import { amanecer, asedioDe, AVISA, ayudasDe, CADA, leer, MAXIMO, nuevo, oleadas, perdida, premio, rescate, terminar, vidaDe } from '../src/paquetes/asedio/reglas';
import { HOJA, Terreno } from '../src/paquetes/asedio/terreno';
import { mirar } from '../src/paquetes/reino/castillo';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { armar, r } from './ayuda-reino';

const n = (id: string) => r.num(id), PIEDRA = n('base:pizarra'), TRONO: Vec3 = [48, 11, 48];
const numeros = { trono: n('reino:trono'), puerta: n('pueblo:puerta'), pendones: new Set([n('reino:pendon')]) };
/** Un salón con trono y una muralla cerrada, con una entrada de dos al sur si `abierta`. */
const castillo = (abierta = false): Mundo => {
  const m = new Mundo(r);
  for (let x = 0; x < 96; x++) for (let z = 0; z < 96; z++) m.poner(x, 10, z, PIEDRA);
  m.indexar();
  for (let x = 44; x <= 52; x++) for (let z = 44; z <= 52; z++) { if (x === 44 || x === 52 || z === 44 || z === 52) for (let y = 11; y <= 13; y++) m.cambiar(x, y, z, PIEDRA); m.cambiar(x, 14, z, PIEDRA); }
  m.cambiar(48, 12, 52, 0); m.cambiar(48, 11, 52, numeros.puerta); m.cambiar(...TRONO, numeros.trono); m.cambiar(46, 11, 46, n('base:lampara'));
  for (let k = 34; k <= 62; k++) for (const [x, z] of [[k, 34], [k, 62], [34, k], [62, k]] as const) if (!abierta || z !== 62 || (k !== 48 && k !== 47)) for (let y = 11; y <= 14; y++) m.cambiar(x, y, z, PIEDRA);
  return m;
};
const ver = (m: Mundo) => mirar(m, r, TRONO, numeros);

describe('las reglas del asedio', () => {
  it('avisa con días, llega, y si no hubo nadie se van sin llevarse nada', () => {
    const g = nuevo(), dice = [];
    for (let i = 0; i < CADA + AVISA + 1; i++) dice.push(amanecer(g, true));
    expect(dice.filter(Boolean)).toEqual(['anuncia', 'faltan', 'faltan', 'hoy', 'cansados']);
    expect(g).toMatchObject({ faltan: null, calma: 0, ganados: 0 });
  });
  it('sin castillo, o si no se quieren, no viene nadie', () => {
    const g = nuevo(), p = { ...nuevo(), paz: true };
    for (let i = 0; i < 30; i++) { expect(amanecer(g, false)).toBeNull(); expect(amanecer(p, true)).toBeNull(); }
  });
  it('cada vez son más, con tope', () => {
    const son = (k: number) => oleadas(k).reduce((s, w) => s + Object.values(w).reduce((a, b) => a + b, 0), 0);
    for (let k = 1; k <= 5; k++) expect(son(k)).toBeGreaterThanOrEqual(son(k - 1));
    expect(son(5)).toBeGreaterThan(son(0)); expect(son(99)).toBe(son(5)); expect(vidaDe('infante', 99)).toBe(vidaDe('infante', 5));
    for (let k = 0; k < 20; k++) expect(premio(k)).toBeGreaterThan(rescate(k));
  });
  it('se llevan sólo una parte de lo juntado', () => {
    expect([perdida(0, 4), perdida(40, 0), perdida(40, 1), perdida(40, 4)]).toEqual([0, 0, 8, 32]);
    expect(perdida(9999, 9)).toBe(MAXIMO);
  });
  it('los bandos ayudan sólo si se llevan bien', () => {
    expect(ayudasDe(-2, -1, 0)).toEqual({ refuerzos: 0, burbuja: 0, espia: false, sabotaje: false });
    expect(ayudasDe(2, 1, 2)).toEqual({ refuerzos: 2, burbuja: 2, espia: true, sabotaje: true });
  });
  it('lee partidas viejas, y si se cerró en el medio vuelven otro día con lo roto anotado', () => {
    for (const d of [undefined, null, 3, {}]) expect(leer(d)).toEqual(nuevo());
    const g = leer({ ...nuevo(), enCurso: true, faltan: 0, roturas: [[1, 2, 3, 'base:pizarra']] });
    expect(g).toMatchObject({ enCurso: false, faltan: 1, hoy: true }); expect(g.roturas).toHaveLength(1);
    terminar(g); expect(g.roturas).toHaveLength(1);
  });
});

describe('el puente levadizo', () => {
  const foso = () => { const m = castillo(true); for (const x of [47, 48]) { m.cambiar(x, 10, 62, n(PUENTE)); for (let z = 63; z < 66; z++) m.cambiar(x, 10, z, 0); } return m; };
  it('baja hasta la otra orilla, sube cerrando la entrada, y se mueven juntos', () => {
    const m = foso(), nadie = () => false;
    expect(mover(m, r, [47, 10, 62], nadie)).toBe('');
    for (const x of [47, 48]) for (let y = 11; y <= 13; y++) expect(m.get(x, y, 62)).toBe(n(HOJA));
    expect(ejeDe(m, r, [48, 13, 62])).toEqual([48, 10, 62]);
    expect(mover(m, r, [48, 10, 62], nadie)).toBe('');
    for (const x of [47, 48]) { expect(m.get(x, 11, 62)).toBe(0); for (let z = 63; z < 66; z++) expect(m.get(x, 10, z)).toBe(n(TABLON)); expect(m.get(x, 10, 66)).toBe(PIEDRA); }
    expect(ejeDe(m, r, [47, 10, 65])).toEqual([47, 10, 62]);
    expect(mover(m, r, [48, 10, 62], (p) => p.join() === '48,11,64')).not.toBe('');
    expect(m.get(48, 10, 64)).toBe(n(TABLON));
  });
  it('sin el eje no queda nada colgando, y ningún pedazo se puede juntar', () => {
    const m = foso(); mover(m, r, [48, 10, 62], () => false); mover(m, r, [48, 10, 62], () => false);
    plegar(m, n(TABLON), n(HOJA), 0, [48, 10, 62]);
    for (let z = 63; z < 66; z++) expect(m.get(48, 10, z)).toBe(0);
    for (const id of [TABLON, HOJA]) expect(r.def(n(id)).suelta).toEqual({});
    for (let k = 0; k < 4; k++) expect(r.existe(conRumbo(PUENTE, k))).toBe(true);
  });
});

describe('el castillo visto de afuera', () => {
  it('hay dónde bajar, por dónde trepar y qué romper; el salón y lo que no es piedra, no', () => {
    const m = castillo(), v = ver(m), t = new Terreno(m, r, TRONO, v.muro, v.casa.celdas, () => 0.3);
    // Una casa de afuera es alta, pero no es la muralla.
    for (let x = 68; x < 72; x++) for (let z = 50; z < 54; z++) for (let y = 11; y < 15; y++) m.cambiar(x, y, z, PIEDRA);
    const w = ver(m), u = new Terreno(m, r, TRONO, w.muro, w.casa.celdas, () => 0.3);
    expect(w.muro.some((c) => c.x > 66)).toBe(true); expect(u.muro.length).toBe(v.muro.filter((c) => Math.hypot(c.x - 48, c.z - 48) > 13).length);
    expect(v.muro.length).toBeGreaterThan(80); expect(t.zona.length).toBeGreaterThan(20);
    for (const p of t.zona) expect(Math.max(Math.abs(p[0] - 48), Math.abs(p[2] - 48))).toBeGreaterThan(14);
    const dentro = new Set(alcanzar(m, [48, 11, 56], 9000).lugares.map((p) => m.indice(...p))), s = t.frente().map((c) => t.subida(c, (p) => dentro.has(m.indice(...p)))).find(Boolean);
    expect(s).toBeTruthy(); expect(t.afuera(s!.base[0], s!.base[2], -4)).toBe(true);
    expect(t.frente().some((c) => t.brecha(c))).toBe(true);
    expect(t.rompible(34, 12, 40)).toBe(true); expect(t.rompible(44, 12, 48)).toBe(false); expect(t.rompible(...TRONO)).toBe(false); expect(t.rompible(10, 10, 10)).toBe(false);
    m.cambiar(34, 12, 40, n('base:lampara')); expect(t.rompible(34, 12, 40)).toBe(false);
  });
});

describe('un asedio entero', () => {
  const partida = (m: Mundo, caja = 100) => {
    const { j } = armar(m), v = ver(m), oyen = new Map<string, ((d: unknown) => void)[]>(), mochila: Record<string, number> = {}, dicho: string[] = [];
    const reino = { rango: 3, trono: TRONO as Vec3 | null, nivel: 2, salon: v.casa.celdas, muro: v.muro, caja, quitar(k: number) { this.caja -= k; } };
    let d: Dialogo | null = null;
    const juego = Object.assign(j, {
      hora: 0.1, estado: 'juego', salud: { vida: 20 }, creativo: false, hablar: (x: Dialogo) => { d = x; }, guardar() {}, avisar: (t: string) => dicho.push(t), esBloque: (p: Vec3, id: string) => m.get(...p) === n(id), ponerBloque: (p: Vec3, id: string | null) => m.cambiar(...p, id ? n(id) : 0), herir: () => true,
      inventario: { cuentaDe: () => 500, gastar: () => true, sumar: (x: number, k: number) => { const id = r.def(x).id; mochila[id] = (mochila[id] ?? 0) + k; } },
      eventos: { emitir() {}, on: (k: string, f: (d: unknown) => void) => { oyen.set(k, [...(oyen.get(k) ?? []), f]); } },
    }) as unknown as Juego & { hora: number };
    j.datos = { reino } as never;
    Object.assign(j.jugador, { ocupa: () => false }); j.jugador.pos = [48.5, 11, 56.5];
    const s = r.sistemas.find((q) => q.id === 'asedio')!;
    s.cargar!(juego, { ...nuevo(), faltan: 0 }); s.iniciar!(juego);
    const pasar = (seg: number, cada = () => {}) => { for (let t = 0; t < seg; t += 0.05) { s.actualizar!(juego, 0.05); cada(); } };
    return { j, juego, reino, mochila, dicho, s, pasar, g: () => s.guardar!(juego) as ReturnType<typeof nuevo>, d: () => d };
  };
  const foto = (m: Mundo) => [...m.cambios].filter(([, b]) => b).map(([i, b]) => `${i}:${b}`).sort().join();

  it('sin nadie que defienda entran, se llevan los sacos, y el castillo queda como estaba', () => {
    const m = castillo(), antes = foto(m), p = partida(m), vivo = () => asedioDe(p.juego)!;
    p.pasar(0.2); expect(vivo().pelea).toBe(true); expect(vivo().opciones(() => {})).toHaveLength(0);
    let rotos = 0; p.pasar(260, () => { rotos = Math.max(rotos, p.g().roturas.length); });
    expect(vivo().pelea).toBe(false); expect(rotos).toBeGreaterThan(0);
    expect(p.dicho.join(' ')).toContain('escalera');
    expect(p.reino.caja).toBeLessThan(100); expect(p.reino.caja).toBeGreaterThanOrEqual(100 - MAXIMO);
    p.pasar(60); expect(p.g()).toMatchObject({ roturas: [], enCurso: false, faltan: null });
    expect(foto(m)).toBe(antes); expect(p.j.golpeables.size).toBe(0); expect(p.j.interactuables.size).toBe(0);
  }, 120_000);
  it('si se rinden todos se gana, con premio y estandarte la primera vez', () => {
    const m = castillo(true), antes = foto(m), p = partida(m);
    p.pasar(200, () => { for (const q of [...p.j.golpeables]) if (q.hostil) q.alGolpear(p.juego, [1, 0, 0], { dano: 9, empuje: 1, congela: 0 }); });
    expect(p.g().ganados).toBe(1); expect(p.reino.caja).toBe(100);
    expect(p.mochila).toMatchObject({ 'base:moneda': premio(1), 'asedio:estandarte': 1 });
    p.pasar(30); expect(foto(m)).toBe(antes);
  }, 120_000);
  it('una balista se defiende sola, y el trono deja preparar, pagar o no recibir más', () => {
    const m = castillo(true);
    for (const x of [40, 56]) for (const [z, k] of [[34, 2], [62, 0]] as const) m.cambiar(x, 15, z, n(conRumbo('asedio:balista', k)));
    for (const z of [40, 56]) for (const [x, k] of [[34, 3], [62, 1]] as const) m.cambiar(x, 15, z, n(conRumbo('asedio:balista', k)));
    const p = partida(m);
    p.juego.hora = 0.4; p.pasar(1); expect(asedioDe(p.juego)!.pelea).toBe(false);
    const abrir = () => { asedioDe(p.juego)!.opciones(() => {})[0]!.accion!(); return p.d()!; }, elegir = (t: string) => abrir().opciones.find((o) => o.texto.startsWith(t))!.accion!();
    expect(abrir().parrafos.join(' ')).toContain('4 balistas');
    elegir('Pagarles'); expect(p.g()).toMatchObject({ faltan: null, ganados: 0, hoy: true });
    elegir('No quiero'); expect(p.g().paz).toBe(true);
    p.s.cargar!(p.juego, { ...nuevo(), faltan: 0 }); p.juego.hora = 0.1; p.s.iniciar!(p.juego);
    let menos = 0, hubo = new Set<unknown>(); p.pasar(110, () => { const son = [...p.j.golpeables].filter((q) => q.hostil); for (const q of hubo) if (!son.includes(q as never)) menos++; hubo = new Set(son); });
    expect(menos).toBeGreaterThan(0);
  }, 120_000);
  it('si el trono desaparece, la hueste se vuelve', () => {
    const m = castillo(), p = partida(m); p.pasar(20); p.reino.trono = null; p.pasar(12);
    expect(asedioDe(p.juego)!.pelea).toBe(false); expect(p.reino.caja).toBe(100); expect(p.j.golpeables.size).toBe(0);
  });
});
