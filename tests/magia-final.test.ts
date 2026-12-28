import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpe, Golpeable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { LLAVES } from '../src/paquetes/ciudades/vispera/historia';
import type { Maravilla } from '../src/paquetes/confines/maravillas';
import { Circulo, leer, PIDE } from '../src/paquetes/magia/circulo';
import { DE_JEFE, idDe, LEGENDARIAS, poderDe, VARITAS } from '../src/paquetes/magia/legendarias';
import { DANO, faseDe, FUERZAS, Mago, sitiosDe, VIDA, type Vista } from '../src/paquetes/magia/mago';
import { chispa, DE_FAROS, ESCUELAS, fuego, hechizo, Magia, SEXTA, tope } from '../src/paquetes/magia/reglas';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, centro = (con.datos.maravillas as Maravilla[]).find((x) => x.id === 'piedras')!.centro;
const sabio = (): Magia => { const x = new Magia(); x.aprender(5); for (const c of Object.keys(ESCUELAS)) x.estudiar(c, 5); return x; };

describe('las varitas legendarias', () => {
  it('cada una existe, tiene su página y hace una sola cosa distinta', () => {
    const comun = poderDe(undefined);
    for (const v of VARITAS) {
      const d = r.def(r.num(idDe(v.id))), p = poderDe(v.id);
      expect(d.nombre).toBe(v.nombre);
      // En creativo se puede agarrar, y usarla nunca la pone como si fuera un bloque.
      expect([r.catalogo.includes(d.num), typeof d.enMano]).toEqual([true, 'function']);
      expect(d.herramienta!.modelo().getAttribute('position').count).toBeGreaterThan(50);
      expect((Object.keys(p) as (keyof typeof p)[]).filter((k) => p[k] !== comun[k]), v.id).toHaveLength(1);
      expect(r.fichas.some((f) => f.objeto === idDe(v.id)), v.id).toBe(true);
    }
    expect(VARITAS.map((v) => v.id)).toEqual([...LEGENDARIAS]);
    for (const v of Object.values(DE_JEFE)) expect(LEGENDARIAS).toContain(v);
  });
  it('la de lucero se hace con estrellas caídas, y ninguna otra se fabrica', () => {
    const son = r.recetas.filter((x) => LEGENDARIAS.some((v) => x.da === idDe(v)));
    expect(son.map((x) => [x.da, x.pide])).toEqual([[idDe('lucero'), { 'magia:varita': 1, 'noches:lucero': 2 }]]);
  });
  it('con la del Círculo, III todavía mejora', () => {
    expect([chispa(3).dano, chispa(4).dano, fuego(3).dano, fuego(4).dano]).toEqual([2, 3, 5, 6]);
    const x = sabio(), antes = x.fulgor;
    x.gastar('helada', 0.75);
    expect(antes - x.fulgor).toBeCloseTo(hechizo('helada').cuesta * 0.75);
  });
});

describe('lo que sabe quien juega', () => {
  it('la Sexta Llama da un hechizo y más fulgor, una vez, y se guarda', () => {
    expect(new Magia().encender()).toBe(false);
    const x = sabio();
    expect(x.sabe('llama')).toBe(false);
    expect([x.encender(), x.encender(), x.max, x.sabe('llama')]).toEqual([true, false, tope(5) + SEXTA, true]);
    x.varitas.add('sol'); x.elegido = 'llama';
    const y = new Magia(JSON.parse(JSON.stringify(x.guardar())));
    expect(y.guardar()).toEqual(x.guardar());
    expect([y.elegido, [...y.varitas]]).toEqual(['llama', ['sol']]);
  });
  it('una partida de antes entra igual, y lo roto no rompe nada', () => {
    const y = new Magia({ faros: 5, fulgor: 100, elegido: 'luz', usos: { luz: 30 } });
    expect([y.sexta, y.max, y.varitas.size]).toEqual([false, tope(5), 0]);
    expect(new Magia({ faros: 0, sexta: true }).sexta).toBe(false);
    expect(new Magia({ faros: 1, elegido: 'llama', varitas: ['nada', 3] as never }).guardar()).toMatchObject({ elegido: 'chispa', varitas: [] });
    for (const g of [null, undefined, 5, { vencido: 'si' }]) expect(leer(g)).toEqual({ vencido: false, arde: false, sabe: false });
  });
});

const golpe = (x: Partial<Golpe>): Golpe => ({ dano: 0, empuje: 0, congela: 0, magia: true, ...x });
const pelear = (n = 1) => {
  const pasa: string[] = [], pos: Vec3 = [...sitiosDe(m, centro)[0]!], vista: Vista = {
    chispa: () => pasa.push('chispa'), borra: () => {}, carga: () => pasa.push('carga'), salta: () => pasa.push('salta'), toca: () => pasa.push('toca'), rebota: () => pasa.push('rebota'), cae: (f) => pasa.push(`cae${f}`), brasas: (k) => pasa.push(`brasas${k}`), hiere: () => pasa.push('hiere'),
  };
  const x = new Mago(m, centro, pos, vista, crearAzar(n)), dar = (g: Golpe) => x.blanco.alGolpear(null as never, [1, 0, 0], g);
  return { x, pasa, pos, dar, pasar: (s: number, mover?: (t: number) => void) => { for (let t = 0; t < s; t += 1 / 30) { mover?.(t); x.actualizar(1 / 30, pos); } } };
};
describe('el Mago del Círculo', () => {
  it('tiene de sobra dónde pararse, siempre en el piso y con lugar', () => {
    const l = sitiosDe(m, centro);
    expect(l.length).toBeGreaterThan(40);
    for (const [x, y, z] of l) { const a = Math.floor(x), c = Math.floor(z); expect(m.solido(a, y - 1, c) && !m.solido(a, y, c) && !m.solido(a, y + 1, c)).toBe(true); }
  });
  it('el acero no lo toca y la magia sí', () => {
    const { x, pasa, dar } = pelear();
    dar({ dano: 99, empuje: 1, congela: 0 });
    expect([x.vida, pasa]).toEqual([VIDA, ['rebota']]);
    dar(golpe({ dano: 2 }));
    expect(x.vida).toBe(VIDA - 2);
  });
  it('avisa antes de cada ataque, y pelea mejor en cada parte', () => {
    for (const [i, vida] of [VIDA, VIDA / 2, VIDA / 4].entries()) {
      const { x, pasa, pasar } = pelear(i + 2);
      x.vida = vida;
      expect(faseDe(vida)).toBe(i);
      pasar(40);
      const c = pasa.filter((q) => q === 'chispa').length, a = pasa.filter((q) => q === 'carga').length;
      expect(c).toBeGreaterThan(0);
      expect(c).toBeLessThanOrEqual(a * FUERZAS[i]!.chispas);
      expect(pasa.indexOf('carga')).toBeLessThan(pasa.indexOf('chispa'));
      expect(pasa.some((q) => q.startsWith('brasas'))).toBe(i > 0);
    }
  });
  it('quieto te da; corriendo al costado, mucho menos', () => {
    let quieto = 0, corre = 0;
    for (let n = 1; n <= 6; n++) {
      const a = pelear(n), b = pelear(n), c = [centro[0] + 0.5, centro[2] + 0.5] as const, [x0, , z0] = b.pos, R = Math.hypot(x0 - c[0], z0 - c[1]), g0 = Math.atan2(z0 - c[1], x0 - c[0]);
      a.pasar(40);
      b.pasar(40, (t) => { const g = g0 + (t * 4.3) / R; b.pos[0] = c[0] + Math.cos(g) * R; b.pos[2] = c[1] + Math.sin(g) * R; });
      quieto += a.pasa.filter((q) => q === 'hiere').length; corre += b.pasa.filter((q) => q === 'hiere').length;
    }
    expect(quieto).toBeGreaterThan(10);
    expect(corre).toBeLessThan(quieto / 2);
    expect(DANO).toBeLessThan(6);
  });
  it('cada hechizo le hace algo', () => {
    const cargando = () => { const p = pelear(4); while (!p.x.carga) p.pasar(1 / 30); return p; };
    for (const g of [golpe({ empuje: 2 }), golpe({ congela: 3 })]) { const p = cargando(); p.dar(g); expect([p.x.carga, p.x.puede]).toEqual([0, false]); }
    const s = cargando(); s.x.blanco.dormir!(12); expect([s.x.carga, s.x.blanco.dormido]).toEqual([0, true]); s.pasar(4); expect(s.x.blanco.dormido).toBe(false);
    const q = pelear(5); q.x.blanco.atrapar!(7); q.pasar(4); q.dar(golpe({ dano: 4 })); q.pasar(0.5); expect(q.pasa).not.toContain('salta');
  });
  it('se le gana, pierde dos piedras en el camino y después no hace más nada', () => {
    const { x, pasa, dar, pasar } = pelear(3);
    for (let i = 0; i < 100 && x.vida; i++) { dar(golpe({ dano: 1 })); pasar(0.3); }
    expect(x.vida).toBe(0);
    expect(pasa.filter((q) => q.startsWith('cae'))).toEqual(['cae1', 'cae2']);
    const n = pasa.filter((q) => q !== 'hiere').length;
    x.cortar(); pasar(10);
    expect(pasa.filter((q) => q !== 'hiere')).toHaveLength(n);
  });
});

/** Un juego con lo justo para hacer Luz en el Círculo. */
const armar = (magia: Magia) => {
  const dicho: string[] = [], emitido: string[] = [], mochila = new Map<number, number>(), golpeables = new Set<Golpeable>();
  let d: Dialogo | null = null;
  const j = {
    registro: r, mundo: m, datos: con.datos, dimension: null, esNoche: true, estado: 'juego', salud: { vida: 20, max: 20 }, golpeables, jugador: { pos: [centro[0] + 3.5, centro[1], centro[2] + 0.5] as Vec3, ojos: [0, 0, 0] as Vec3, montura: null as unknown },
    inventario: { cuenta: (n: number) => mochila.get(n) ?? 0, sumar: (n: number, k: number) => { mochila.set(n, (mochila.get(n) ?? 0) + k); } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, herir: () => true,
    eventos: { emitir: (k: string, v?: { unica?: string }) => { emitido.push(v?.unica ? `${k}:${v.unica}` : k); } }, render: { objetos: { add() {}, remove() {} }, luces: new Set(), particulas: { estallar() {} } },
  };
  const juego = j as unknown as Juego, c = new Circulo(() => magia, () => {});
  c.iniciar(juego);
  const elegir = (q: string) => { const o = d?.opciones.find((x) => x.texto.startsWith(q)); d = null; o?.accion?.(); return !!o; };
  const ganar = () => { c.llamar(juego); if (!elegir('¡')) return false; for (let i = 0; i < 400 && c.peleando; i++) { for (const g of golpeables) g.alGolpear(juego, [1, 0, 0], golpe({ dano: 1 })); c.actualizar(juego, 0.25); } return !c.peleando; };
  return { c, j, juego, dicho, emitido, mochila, golpeables, elegir, ganar, tiene: (id: string) => mochila.get(r.num(id)) ?? 0 };
};
describe('el Círculo de Piedras', () => {
  it('contesta sólo de noche, en el medio y a quien ya aprendió bastante', () => {
    const verde = new Magia(); verde.aprender(5); verde.estudiar('escarcha', 5);
    const a = armar(verde);
    expect([verde.deCiudades < PIDE, a.c.llamar(a.juego), a.dicho.length, a.c.lugares(a.juego)]).toEqual([true, false, 1, []]);
    const b = armar(sabio());
    b.j.esNoche = false; expect(b.c.llamar(b.juego)).toBe(false);
    b.j.esNoche = true; b.j.jugador.pos[0] += 9; expect(b.c.llamar(b.juego)).toBe(false);
    b.j.jugador.pos[0] -= 9; expect(b.c.llamar(b.juego)).toBe(true);
    expect(b.c.lugares(b.juego)).toHaveLength(1);
    expect(b.c.renglones(b.juego)).toHaveLength(1);
  });
  it('al ganar da su varita una vez, sin monedas, y con las llaves de Serena se prende la Sexta Llama', () => {
    const magia = sabio(), a = armar(magia);
    expect(a.ganar()).toBe(true);
    expect([a.c.g.vencido, a.tiene(idDe('circulo')), a.golpeables.size, a.c.g.arde]).toEqual([true, 1, 0, false]);
    expect(a.ganar()).toBe(true);
    expect([a.tiene(idDe('circulo')), a.tiene('base:moneda'), a.emitido.filter((x) => x === 'fama:mago-circulo').length]).toEqual([1, 0, 1]);
    a.mochila.set(r.num(LLAVES), 1);
    expect(a.c.lugares(a.juego)).toHaveLength(1);
    expect(a.c.llamar(a.juego)).toBe(true);
    expect([magia.sexta, a.c.g.arde, a.tiene(LLAVES), a.c.renglones(a.juego)]).toEqual([true, true, 1, []]);
    expect(a.elegir('Usar Sexta Llama')).toBe(true);
    expect([magia.elegido, a.c.llama(a.juego) < 5]).toEqual(['llama', true]);
    // Ya prendida, el Círculo sirve para volver a pelear.
    expect(a.ganar()).toBe(true);
  });
  it('si se va o se cae, la pelea termina y se puede volver a intentar', () => {
    const a = armar(sabio());
    a.c.llamar(a.juego); a.elegir('¡');
    expect([a.c.peleando, a.golpeables.size]).toEqual([true, 1]);
    a.j.jugador.pos[0] += 40; a.c.actualizar(a.juego, 0.1);
    expect([a.c.peleando, a.golpeables.size, a.c.g.vencido]).toEqual([false, 0, false]);
    a.j.jugador.pos[0] -= 40;
    expect(a.c.llamar(a.juego)).toBe(true);
  });
  it('si un golpe del mago te vence, no queda nada de la pelea en pantalla', () => {
    const barra = { hidden: true, firstElementChild: {}, querySelector: () => ({ style: {} }) }, g = globalThis as { document?: unknown }, antes = g.document;
    g.document = { getElementById: () => barra };
    try {
      const a = armar(sabio());
      let vence = false;
      (a.j as { herir: unknown }).herir = () => { if (vence) a.c.cortar(a.juego); return true; };
      a.c.llamar(a.juego); a.elegir('¡');
      a.c.actualizar(a.juego, 1 / 30);
      expect(barra.hidden).toBe(false);
      vence = true;
      for (let i = 0; i < 1800 && a.c.peleando; i++) a.c.actualizar(a.juego, 1 / 30);
      expect([a.c.peleando, barra.hidden, a.golpeables.size, a.j.render.luces.size]).toEqual([false, true, 0, 0]);
    } finally { g.document = antes; }
  });
  it('la llama queda en su archipiélago y haberle ganado va con quien juega', () => {
    const s = r.sistemas.find((x) => x.id === 'magia-circulo')!, viaja = s.viaja as (a: unknown, b: unknown, p: Vec3) => unknown;
    expect(viaja({ vencido: true, arde: true, sabe: true }, undefined, [0, 0, 0])).toEqual({ vencido: true, arde: false, sabe: true });
    expect(viaja({ vencido: true, arde: false, sabe: true }, { arde: true }, [0, 0, 0])).toMatchObject({ arde: true });
  });
  it('hay un hechizo por faro para que conteste', () => { expect(DE_FAROS).toHaveLength(5); });
});
