import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alguienNuevo, type Datos } from '../src/paquetes/pueblo/gente';
import { AMIGOS, amanecer, amigar, arrimar, buscar, casar, enamorado, ESPERA, evocar, lazoDe, lazosNuevos, leerLazos, limpiar, logrado, MAX_PEDIDOS, motivos, pelear, PLAZO, recordar, renovar, sigue, type Situacion, type Suceso } from '../src/paquetes/pueblo/lazos';
import { leerReino } from '../src/paquetes/pueblo/reino';

const registro = crearRegistro(paquetes);
/** Azar que se repite, para que la prueba dé siempre lo mismo. */
const azarDe = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const persona = (id: number, mas: Partial<Datos> = {}): Datos => ({ ...alguienNuevo([], id, [0, 0, 0], () => ((id * 37) % 100) / 100), nombre: `P${id}`, cama: [id, 10, 0], puesto: [id, 10, 5], ...mas });
const pueblo = (gente: Datos[], mas: Partial<Situacion> = {}): Situacion => ({
  pueblo: 1, dia: 1, gente, pareja: null, hambre: false, porciones: 50, deposito: {}, hayAlmacen: true, material: () => null, oscura: () => false, mismaCasa: () => false, gusto: () => 'base:tierra', ...mas,
});

describe('lazos entre vecinos', () => {
  it('con los días aparecen amistades, peleas, paces, noviazgos y casamientos', () => {
    const g = lazosNuevos(), gente = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => persona(i)), azar = azarDe(5), vistos: Suceso[] = [];
    for (let dia = 1; dia <= 60; dia++) vistos.push(...amanecer(g, pueblo(gente, { dia }), azar));
    expect(new Set(vistos.map((x) => x.tipo))).toEqual(new Set(['amistad', 'pelea', 'paces', 'novios', 'boda']));
    // Nadie termina con dos parejas.
    for (const d of gente) expect(g.lazos.filter((l) => (l.a === d.id || l.b === d.id) && (l.estado === 'novios' || l.estado === 'casados')).length).toBeLessThan(2);
    expect(g.lazos.length).toBe(28);
  });
  it('con hambre se pelean más', () => {
    const cuenta = (hambre: boolean) => { let n = 0; for (let k = 1; k <= 12; k++) { const g = lazosNuevos(), azar = azarDe(k); for (let dia = 1; dia <= 20; dia++) n += amanecer(g, pueblo([1, 2, 3, 4, 5].map((i) => persona(i)), { dia, hambre }), azar).filter((x) => x.tipo === 'pelea').length; } return n; };
    expect(cuenta(true)).toBeGreaterThan(cuenta(false) * 1.3);
  });
  it('no busca pareja quien vive con vos, quien te quiere mucho ni quien es chico', () => {
    const g = lazosNuevos(), gente = [persona(1), persona(2, { amistad: 90 }), persona(3, { edad: 1, hijo: true }), persona(4)], azar = azarDe(2);
    for (let dia = 1; dia <= 80; dia++) amanecer(g, pueblo(gente, { dia, pareja: 1 }), azar);
    expect([1, 2, 3, 4].filter((id) => enamorado(g, id))).toEqual([]);
  });
  it('quienes se casan pasan a la misma casa, y quien estaba se lleva la otra cama', () => {
    const c = (n: number): Vec3 => [n, 10, 0], a = persona(1, { cama: c(1) }), b = persona(2, { cama: c(5) }), otro = persona(3, { cama: c(2) }), g = lazosNuevos();
    casar(lazoDe(g, a, b, 1), 1);
    arrimar([[c(1), c(2)], [c(5)]], [a, b, otro], g);
    expect([a.cama, b.cama, otro.cama]).toEqual([c(1), c(2), c(5)]);
  });
  it('se olvida a quien se fue', () => {
    const g = lazosNuevos(), [a, b] = [persona(1), persona(2)];
    lazoDe(g, a, b, 1);
    recordar(g, { quien: 2, pueblo: 1, tipo: 'ayuda', que: 'x', dia: 1 });
    limpiar(g, new Set([1]), new Set([1]), 2);
    expect([g.lazos.length, g.recuerdos.length]).toEqual([0, 0]);
  });
});

describe('recuerdos', () => {
  it('se cuentan una vez, no se repiten enseguida y dicen cuándo fue', () => {
    const g = lazosNuevos(), d = persona(1);
    recordar(g, { quien: 1, pueblo: 1, tipo: 'regalo', que: 'pan', dia: 4 });
    expect(evocar(g, persona(2), 1, 5)).toBeUndefined();
    expect(evocar(g, d, 1, 5)).toMatch(/ayer.*pan/);
    expect(evocar(g, d, 1, 5)).toBeUndefined();
    expect(evocar(g, d, 1, 7)).toBeUndefined();
    expect(evocar(g, d, 1, 9)).toMatch(/hace 5 días/);
  });
  it('lo mismo otra vez no se acumula', () => { const g = lazosNuevos(); for (let dia = 1; dia < 9; dia++) recordar(g, { quien: null, pueblo: 1, tipo: 'fiesta', que: '', dia }); expect(g.recuerdos).toHaveLength(1); });
});

describe('pedidos', () => {
  it('nacen de lo que pasa y no de una lista', () => {
    const [a, b] = [persona(1), persona(2)], g = lazosNuevos();
    expect(motivos(g, pueblo([a, b]), 'x')).toEqual([]);
    pelear(lazoDe(g, a, b, 1), 1, 'nada');
    expect(motivos(g, pueblo([a, b]), 'x').map((m) => m.tipo)).toEqual(['paces']);
    amigar(buscar(g, 1, 2)!, 1, 60);
    expect(motivos(g, pueblo([a, b]), 'x').map((m) => m.tipo)).toEqual(['detalle']);
    buscar(g, 1, 2)!.estado = 'novios';
    expect(motivos(g, pueblo([a, b]), 'x')[0]).toMatchObject({ tipo: 'anillo', pide: { x: 1 } });
    casar(buscar(g, 1, 2)!, 1);
    expect(motivos(g, pueblo([a, b]), 'x').map((m) => m.tipo)).toEqual(['juntos']);
    expect(motivos(lazosNuevos(), pueblo([persona(3, { cama: null, puesto: null })], { hambre: true, oscura: () => true }), 'x').map((m) => m.tipo)).toEqual(['cama', 'comida', 'puesto']);
  });
  it('se van solos si ya no hacen falta, y una promesa vencida se nota', () => {
    const g = lazosNuevos(), d = persona(1, { cama: null }), s = pueblo([d]);
    renovar(g, s, 'x', 2, () => 0);
    expect(g.pedidos.map((p) => p.tipo)).toEqual(['cama']);
    expect(sigue(g, g.pedidos[0]!, s)).toBe(true);
    g.pedidos[0]!.prometido = true;
    expect(renovar(g, { ...s, dia: 1 + ESPERA }, 'x', 0, () => 0)).toEqual([]);
    expect(renovar(g, { ...s, dia: 1 + PLAZO }, 'x', 0, () => 0)).toHaveLength(1);
    renovar(g, s, 'x', 2, () => 0);
    d.cama = [1, 1, 1];
    expect([sigue(g, g.pedidos[0]!, s), logrado(g.pedidos[0]!, s)]).toEqual([false, true]);
  });
  it('nunca hay demasiados a la vez', () => {
    const g = lazosNuevos(), s = pueblo([1, 2, 3, 4, 5, 6].map((i) => persona(i, { cama: null })));
    for (let i = 0; i < 5; i++) renovar(g, s, 'x', 2, () => 0);
    expect(g.pedidos).toHaveLength(MAX_PEDIDOS);
  });
});

it('lo guardado vuelve igual, y una partida de antes empieza sin lazos', () => {
  const g = lazosNuevos(), [a, b] = [persona(1), persona(2)];
  casar(lazoDe(g, a, b, 1), 1);
  recordar(g, { quien: 1, pueblo: 1, tipo: 'boda', que: 'P2', dia: 1 });
  expect(leerLazos(JSON.parse(JSON.stringify(g)), () => true)).toEqual(g);
  expect(buscar(g, 2, 1)!.puntos).toBeGreaterThan(AMIGOS - 40);
  expect(leerReino(registro, { nombre: 'Loma', gente: [] }).lazos).toEqual(lazosNuevos());
});
