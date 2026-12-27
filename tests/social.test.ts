import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Mirada } from '../src/paquetes/casa/index';
import { calificar, contar as contarCosas } from '../src/paquetes/casa/reglas';
import { reconocer } from '../src/paquetes/pueblo/casas';
import { alguienNuevo, type Datos } from '../src/paquetes/pueblo/gente';
import { buscar, lazoDe, lazosNuevos, pelear } from '../src/paquetes/pueblo/lazos';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';
import { Comida, Fiesta, Salida } from '../src/paquetes/social/encuentros';
import { aVos, entreVecinos } from '../src/paquetes/social/frases';
import { aceptaComer, aceptaSalir, anotar, calmar, celar, celosEntreVecinos, contar, EFECTO, enfriar, EXAGERA, finalDe, leDaCelos, leer, nuevo, repartir, sabe, sumaCita, type Invitado, type Tema } from '../src/paquetes/social/reglas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30;
const persona = (id: number, pos: Vec3 = [45.5, 11, 45.5]): Datos => ({ ...alguienNuevo([], id, pos, () => 0.3), nombre: `P${id}`, semilla: id * 77 });
const gente = (k: number) => Array.from({ length: k }, (_, i) => ({ id: `v${i}`, num: i }));

describe('los chismes', () => {
  it('lo que nadie vio no se sabe; lo que se vio corre de boca en boca', () => {
    const g = nuevo(), l = lazosNuevos();
    expect(anotar(g, 'regalar', 1, ['v0', 'v9'], 'v9', 'Ana')).toEqual(['v0']);
    expect(anotar(g, 'regalar', 1, ['v0'], 'v9', 'Ana')).toEqual([]);
    expect(g.chismes).toHaveLength(1);
    const nuevos = repartir(g, gente(4), l, 2, () => 0);
    expect(nuevos.map((x) => x.quien).sort()).toEqual(['v1', 'v2', 'v3']);
    expect(g.chismes[0]!.saben.v1).toEqual({ de: 'v0', saltos: 1 });
    expect(sabe(g, 'v2')).toHaveLength(1);
  });
  it('quienes se pelearon no se cuentan nada, y la persona de la que se habla no se entera', () => {
    const g = nuevo(), l = lazosNuevos(), a = persona(0), b = persona(1);
    pelear(lazoDe(l, a, b, 1), 1, 'x');
    anotar(g, 'beso', 1, ['v0'], 'v2', 'Ana');
    expect(repartir(g, gente(3), l, 2, () => 0)).toEqual([]);
    expect(contar(g.chismes[0]!, 'v0', 'v2')).toBe(false);
  });
  it('se olvidan, y de lo que pasó lejos alguien se entera igual', () => {
    const g = nuevo(), l = lazosNuevos();
    anotar(g, 'cueva', 1, []);
    expect(repartir(g, gente(3), l, 2, () => 0)).toHaveLength(1);
    repartir(g, gente(3), l, 9, () => 0);
    expect(g.chismes).toEqual([]);
  });
  it('con cada boca se exagera más, y siempre hay algo para decir', () => {
    for (const tema of Object.keys(EFECTO) as Tema[]) {
      const c = { tema, sobre: 'x', nombre: 'Ana', dia: 1, saben: {} };
      expect(aVos(c, 1, 'Bruno', () => 0)).not.toBe(aVos(c, EXAGERA, 'Bruno', () => 0));
      for (const s of [0, 1, EXAGERA]) for (const a of [0, 0.99]) for (const t of [aVos(c, s, s ? 'Bruno' : null, () => a), entreVecinos(c, s, () => a)]) { expect(t.length).toBeGreaterThan(10); expect(t).not.toMatch(/undefined|\{\}/); }
    }
  });
  it('una partida vieja o rota se arregla', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ chismes: [{ tema: 'ya-no', saben: {} }, null] }).chismes).toEqual([]);
  });
});

describe('los celos', () => {
  it('sólo a quien le importa, sólo por romance, y una vez', () => {
    const g = nuevo(), pareja = { id: 'p', pareja: true, chispa: 0 }, beso = { tema: 'beso' as const, sobre: 'x' };
    expect(leDaCelos(g, pareja, beso)).toBe(true);
    expect(leDaCelos(g, pareja, { tema: 'beso', sobre: 'p' })).toBe(false);
    expect(leDaCelos(g, pareja, { tema: 'regalar', sobre: 'x' })).toBe(false);
    expect(leDaCelos(g, { id: 'q', pareja: false, chispa: 10 }, beso)).toBe(false);
    celar(g, 'p', 'Ana', 1);
    expect(leDaCelos(g, pareja, beso)).toBe(false);
    expect([calmar(g, 'p'), calmar(g, 'p')]).toEqual([true, false]);
    celar(g, 'p', 'Ana', 1);
    enfriar(g, 3); expect(g.celos.p).toBeDefined();
    enfriar(g, 4); expect(g.celos.p).toBeUndefined();
  });
  it('entre vecinos: la pareja se pelea con quien está demasiado cerca', () => {
    const l = lazosNuevos(), [a, b, c] = [persona(1), persona(2), persona(3)] as const;
    lazoDe(l, a, b, 1).estado = 'novios';
    lazoDe(l, a, c, 1).puntos = 80;
    lazoDe(l, b, c, 1);
    expect(celosEntreVecinos(l, [a, b, c], 2, () => 0.9)).toBeNull();
    expect(celosEntreVecinos(l, [a, b, c], 2, () => 0)).toEqual({ celoso: 2, de: 1, por: 3 });
    expect(buscar(l, 2, 3)!.estado).toBe('pelea');
    expect(celosEntreVecinos(l, [a, b, c], 3, () => 0)).toBeNull();
  });
});

describe('las invitaciones', () => {
  const q = (x: Partial<Invitado> = {}): Invitado => ({ corazones: 3, celoso: false, enojado: false, pareja: false, chispa: 60, disponible: true, ...x });
  it('dicen que no con un motivo', () => {
    expect([aceptaComer(q(), 9), aceptaComer(q({ corazones: 0 }), 9), aceptaComer(q(), 1), aceptaComer(q({ enojado: true }), 9), aceptaComer(q({ celoso: true }), 9)]).toEqual([null, 'corazones', 'hace-poco', 'enojo', 'celos']);
    expect([aceptaSalir(q(), 9), aceptaSalir(q({ chispa: 5 }), 9), aceptaSalir(q({ chispa: 5, pareja: true }), 9), aceptaSalir(q(), 0)]).toEqual([null, 'chispa', null, 'hace-poco']);
  });
  it('una cita se arma con cosas distintas', () => {
    expect(sumaCita('chiste', 'bien', 3)).toBeLessThan(sumaCita('chiste', 'bien', 0));
    expect(sumaCita('discutir', 'mal', 0)).toBeLessThan(0);
    expect([finalDe(10), finalDe(40), finalDe(90)]).toEqual(['floja', 'linda', 'inolvidable']);
  });
});

describe('los encuentros', () => {
  /** Isla plana con una casa de 6 × 6, mesa y silla. */
  const armar = () => {
    const m = new Mundo(registro), a = 6;
    for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
    m.indexar();
    for (let i = -1; i <= a; i++) for (let k = -1; k <= a; k++) { m.cambiar(30 + i, 14, 30 + k, 1); if (i < 0 || k < 0 || i === a || k === a) for (let y = 11; y < 14; y++) m.cambiar(30 + i, y, 30 + k, 1); }
    m.cambiar(31, 12, 29, 0); m.cambiar(31, 11, 29, n('pueblo:puerta')); m.cambiar(30, 13, 30, n('base:lampara'));
    const cama: Vec3 = [30, 11, 35];
    m.cambiar(...cama, n('pueblo:cama')); m.cambiar(34, 11, 34, n('muebles:mesa')); m.cambiar(34, 11, 33, n('muebles:silla')); m.cambiar(30, 11, 32, n('muebles:silla'));
    const casa = reconocer(m, cama, n('pueblo:cama'), n('pueblo:puerta')), cuentas = contarCosas(m, casa, (k) => registro.def(k).id);
    return { m, mirada: { casa, cuentas, nota: calificar(cuentas), cama } satisfies Mirada };
  };
  const DE = { silla: n('muebles:silla'), sillon: n('necesidades:sillon'), mesa: n('muebles:mesa'), fuego: n('muebles:hogar') };
  const juego = (m: Mundo, yo: Vec3) => { const avisos: string[] = []; return { avisos, j: { mundo: m, hora: 0.2, jugador: { pos: yo, montura: null }, avisar: (t: string) => avisos.push(t) } as unknown as Juego }; };
  const correr = (m: Mundo, ps: Poblador[], yo: Vec3, seg: number, paso: () => boolean, e: Partial<Entorno> = {}) => {
    const ent: Entorno = { noche: false, plaza: [40, 11, 40], quien: yo, visitas: [], ...e };
    for (let t = 0; t < seg; t += DT) { for (const p of ps) p.actualizar(m, ent, DT); if (!paso()) return t; }
    return -1;
  };
  it('a comer: se sienta a la mesa, espera que le sirvan y se va contento', () => {
    const { m, mirada } = armar(), yo: Vec3 = [32.5, 11, 31.5], { j } = juego(m, yo), p = new Poblador(persona(1)), hizo: string[] = [];
    const c = new Comida({ p, charla: {} as never }, mirada, j, DE, (_, t) => hizo.push(t), () => hizo.push('llega'), (comio) => hizo.push(`fin ${comio}`));
    let donde = '';
    expect(correr(m, [p], yo, 200, () => { if (c.estado === 'espera') { donde = p.cuerpo.pos.join(); c.servir(); } return c.actualizar(j, DT); }, { noche: true })).toBeGreaterThan(20);
    expect(donde).toBe('34.5,11,33.5');
    expect([hizo[0], hizo.at(-1), p.cita]).toEqual(['llega', 'fin true', null]);
  });
  it('si no se le sirve nada, se va', () => {
    const { m, mirada } = armar(), yo: Vec3 = [32.5, 11, 31.5], { j } = juego(m, yo), p = new Poblador(persona(1)), fin: boolean[] = [];
    const c = new Comida({ p, charla: {} as never }, mirada, j, DE, () => {}, () => {}, (x) => fin.push(x));
    expect(correr(m, [p], yo, 300, () => c.actualizar(j, DT))).toBeGreaterThan(80);
    expect([fin, p.cita]).toEqual([[false], null]);
  });
  it('a la fiesta entran todos, cada quien en su lugar, y termina', () => {
    const { m, mirada } = armar(), yo: Vec3 = [32.5, 11, 32.5], { j } = juego(m, yo), ps = Array.from({ length: 6 }, (_, i) => new Poblador(persona(i + 1, [42.5 + i, 11, 42.5]))), hizo: string[] = [];
    let vinieron = 0, lugares = 0;
    const f = new Fiesta(ps.map((p) => ({ p, charla: {} as never })), mirada, j, () => {}, { empieza: () => hizo.push('empieza'), medio: () => { hizo.push('medio'); lugares = new Set(ps.map((p) => p.cuerpo.pos.map(Math.floor).join())).size; }, termina: (l) => { hizo.push('termina'); vinieron = l.length; } });
    expect(correr(m, ps, yo, 200, () => f.actualizar(j, DT))).toBeGreaterThan(70);
    expect(hizo).toEqual(['empieza', 'medio', 'termina']);
    expect(vinieron).toBe(6);
    expect(lugares).toBe(6);
    expect(ps.every((p) => p.cita === null)).toBe(true);
  });
  it('en una cita sigue a quien juega, también de noche', () => {
    const { m } = armar(), yo: Vec3 = [44.5, 11, 44.5], { j } = juego(m, yo), p = new Poblador(persona(1, [43.5, 11, 43.5]));
    let final: boolean | null = null, t = 0, lejos = 0;
    const s = new Salida({ p, charla: {} as never }, j, () => {}, (x) => { final = x; });
    correr(m, [p], yo, 200, () => { t += DT; if (t < 60) { yo[0] = 44.5 + Math.sin(t / 6) * 9; yo[2] = 44.5 + Math.cos(t / 6) * 9; } if (t > 5) lejos = Math.max(lejos, Math.hypot(yo[0] - p.cuerpo.pos[0], yo[2] - p.cuerpo.pos[2])); return s.actualizar(j, DT); }, { noche: true });
    expect(final).toBe(true);
    expect(lejos).toBeLessThan(9);
    expect(s.puntos).toBeGreaterThan(20);
    expect(p.cita).toBeNull();
  });
  it('si se la deja sola, la cita se corta', () => {
    const { m } = armar(), yo: Vec3 = [44.5, 11, 44.5], { j } = juego(m, yo), p = new Poblador(persona(1, [43.5, 11, 43.5]));
    let final: boolean | null = null;
    const s = new Salida({ p, charla: {} as never }, j, () => {}, (x) => { final = x; });
    yo.splice(0, 3, 120, 40, 120);
    expect(correr(m, [p], yo, 60, () => s.actualizar(j, DT))).toBeLessThan(12);
    expect(final).toBe(false);
  });
});
