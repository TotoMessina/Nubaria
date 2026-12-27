import { describe, expect, it } from 'vitest';
import type { Persona } from '../src/motor/tipos';
import { COCCION, ESPERA, Fogon } from '../src/paquetes/cocina/fogon';
import { Actividad, ACTIVIDADES } from '../src/paquetes/necesidades/actividad';
import { Necesidades } from '../src/paquetes/necesidades/reglas';
import { CANCIONES, Musico } from '../src/paquetes/talentos/musica';
import { canciones, cocinero, leccion, leer, nivelDe, nuevo, otroDia, paraNivel, parteDe, pifia, platoHecho, POR_DIA, practicar, propina, PROPINAS, TALENTOS, TOPE, trato } from '../src/paquetes/talentos/reglas';
import { chance, nuevo as sinTrato, relacionDe } from '../src/paquetes/trato/reglas';

describe('aprender haciendo', () => {
  it('cada nivel cuesta más que el anterior, y hay un tope', () => {
    for (let n = 1; n < TOPE; n++) expect(paraNivel(n + 1) - paraNivel(n)).toBeGreaterThan(paraNivel(n) - paraNivel(n - 1));
    expect([nivelDe(0), nivelDe(paraNivel(1)), nivelDe(paraNivel(4) - 1), nivelDe(1e6)]).toEqual([0, 1, 3, TOPE]);
    expect([parteDe(0), parteDe(1e6)]).toEqual([0, 1]);
    const g = nuevo();
    for (let i = 0; i < 500; i++) { practicar(g, 'humor', 60); otroDia(g); }
    expect(g.puntos.humor).toBe(paraNivel(TOPE));
  });
  it('avisa una sola vez al subir, y en un mismo día rinde cada vez menos', () => {
    const g = nuevo();
    expect([practicar(g, 'cocina', 11), practicar(g, 'cocina', 1), practicar(g, 'cocina', 1)]).toEqual([0, 1, 0]);
    practicar(g, 'cocina', POR_DIA - 13);
    expect(g.puntos.cocina).toBe(POR_DIA);
    practicar(g, 'cocina', 20);
    expect(g.puntos.cocina).toBe(POR_DIA + 5);
    otroDia(g);
    practicar(g, 'cocina', 20);
    expect(g.puntos.cocina).toBe(POR_DIA + 25);
    expect(g.puntos.humor).toBe(0);
  });
  it('un plato nuevo enseña más que uno repetido, y de lo que sale mal algo queda', () => {
    const g = nuevo(), a = platoHecho(g, 'cocina:pan', 1), b = platoHecho(g, 'cocina:pan', 1);
    expect(a).toBeGreaterThan(b);
    expect(platoHecho(g, 'cocina:pizza', 3)).toBeGreaterThan(a);
    expect(leccion('chiste', 'mal')![1]).toBeGreaterThan(0);
    expect(leccion('discutir', 'bien')).toBeNull();
  });
  it('cada talento mejora de verdad, y sus textos están completos', () => {
    expect([pifia(0) > pifia(3), pifia(TOPE), canciones(0), canciones(TOPE)]).toEqual([true, 0, 1, CANCIONES.length]);
    expect([propina(PROPINAS - 1), propina(PROPINAS) > 0]).toEqual([0, true]);
    expect(cocinero(0)).toEqual({ rapida: 1, paciencia: 1, doble: 0, dura: 1 });
    for (const t of TALENTOS) { expect(Object.keys(t.hitos).every((n) => Number(n) <= TOPE)).toBe(true); for (let n = 0; n <= TOPE; n++) expect(t.mejora(n)).not.toMatch(/NaN|Infinity|undefined|-\d/); }
  });
  it('una partida vieja o rota se arregla', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ puntos: { humor: 'x', cocina: -4, guitarra: 7 }, platos: 3 })).toEqual({ ...nuevo(), puntos: { ...nuevo().puntos, guitarra: 7 } });
  });
});

describe('lo que cambia en el juego', () => {
  it('quien sabe cocinar tarda menos y no la quema', () => {
    const medir = (n: number) => { const f = new Fogon([0, 0, 0]), k = cocinero(n); f.echar('jardin:trigo'); let t = 0; while (f.estado === 'crudo') { f.avanzar(0.1, k); t += 0.1; } let s = 0; while (f.estado === 'listo' && s < 500) { f.avanzar(0.1, k); s += 0.1; } return [t, s] as const; };
    const [a, x] = medir(0), [b, y] = medir(5), [, z] = medir(9);
    expect(a).toBeCloseTo(COCCION, 0); expect(x).toBeCloseTo(ESPERA, 0);
    expect(b).toBeLessThan(a); expect(y).toBeGreaterThan(x); expect(z).toBeGreaterThanOrEqual(499);
  });
  it('los chistes y el trato salen mejor, y con humor se puede hacer reír a quien está mal', () => {
    const p = { id: 'x', semilla: 5, pena: 'pelea' } as Persona, r = relacionDe(sinTrato(), 'x'), yo = { animo: 0, sucio: 0 };
    expect(chance('chiste', p, r, 1, { ...yo, talento: trato(4, 0) })).toBeGreaterThan(chance('chiste', p, r, 1, yo));
    expect(chance('elogio', p, r, 1, { ...yo, talento: trato(4, 0) })).toBe(chance('elogio', p, r, 1, yo));
    expect(chance('chiste', p, r, 1, { ...yo, hielo: true })).toBeGreaterThan(chance('chiste', p, r, 1, yo) + 0.2);
  });
  it('se puede seguir tocando aunque ya no haga falta', () => {
    const n = new Necesidades(), a = new Actividad(ACTIVIDADES.guitarra, [0, 0, 0], 1), b = new Actividad(ACTIVIDADES.tablero, [0, 0, 0], 1);
    n.niveles.diversion = 100;
    for (const x of [a, b]) (x as unknown as { lleva: number }).lleva = 10;
    expect([a.rendir(n, 0.1, false), b.rendir(n, 0.1, false)]).toEqual([false, true]);
  });
  it('las canciones están enteras, y cada tanto alguien escucha', () => {
    for (const c of CANCIONES) expect([c.canto.length, c.bajo.length]).toEqual([32, 4]);
    const m = new Musico(), oidas = new Set<string>();
    let veces = 0;
    m.empezar(TOPE);
    for (let t = 0; t < 60; t += 1 / 30) { if (m.tocar(TOPE, 1 / 30)) veces++; oidas.add(m.nombre); }
    expect(veces).toBeGreaterThan(5);
    expect(oidas.size).toBeGreaterThan(2);
  });
});
