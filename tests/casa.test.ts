import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alEntrar, alMirar } from '../src/paquetes/casa/frases';
import { ADORNOS, calificar, consejo, contar, firmar, FIRMAS, invitar, MUEBLES, NIVELES, nuevo, RINDE, VISITAS, type Cuentas } from '../src/paquetes/casa/reglas';
import { asientos, Visita } from '../src/paquetes/casa/visitas';
import { Necesidades } from '../src/paquetes/necesidades/reglas';
import { reconocer } from '../src/paquetes/pueblo/casas';
import { alguienNuevo } from '../src/paquetes/pueblo/gente';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';
import { CARACTERES, type Caracter } from '../src/paquetes/trato/reglas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), CAMA = n('pueblo:cama'), PUERTA = n('pueblo:puerta'), DT = 1 / 60;
const ids = (k: number) => registro.def(k).id;
const DE = { silla: n('muebles:silla'), sillon: n('necesidades:sillon'), mesa: n('muebles:mesa'), fuego: n('muebles:hogar') };
/** Isla plana con una casa de `a` × `f`, su puerta hacia -z, una lámpara y la cama al fondo. */
const armar = (a = 5, f = 5) => {
  const m = new Mundo(registro);
  for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
  m.indexar();
  for (let i = -1; i <= a; i++) for (let k = -1; k <= f; k++) {
    m.cambiar(30 + i, 14, 30 + k, 1);
    if (i < 0 || k < 0 || i === a || k === f) for (let y = 11; y < 14; y++) m.cambiar(30 + i, y, 30 + k, 1);
  }
  m.cambiar(31, 12, 29, 0); m.cambiar(31, 11, 29, PUERTA); m.cambiar(30, 13, 30, n('base:lampara'));
  const cama: Vec3 = [30, 11, 30 + f - 1];
  m.cambiar(...cama, CAMA);
  return { m, cama, casa: () => reconocer(m, cama, CAMA, PUERTA), nota: () => calificar(contar(m, reconocer(m, cama, CAMA, PUERTA), ids)) };
};
const cuentas = (c: Partial<Cuentas> = {}): Cuentas => ({ piso: 9, luces: 1, ventanas: 0, muebles: [], adornos: [], repetidos: 0, ...c });

describe('la nota de la casa', () => {
  it('una pieza pelada es un refugio, y cada cosa que se agrega suma', () => {
    const { m, nota } = armar(), notas = [nota()];
    expect(notas[0]!.nivel).toBeLessThanOrEqual(1);
    const poner = (p: Vec3, id: string) => { m.cambiar(...p, n(id)); notas.push(nota()); };
    poner([33, 11, 33], 'muebles:mesa'); poner([33, 11, 34], 'muebles:silla'); poner([35, 12, 32], 'muebles:ventana'); poner([32, 11, 31], 'muebles:alfombra'); poner([34, 12, 31], 'muebles:cuadro');
    for (let i = 1; i < notas.length; i++) expect(notas[i]!.total, `paso ${i}`).toBeGreaterThan(notas[i - 1]!.total);
  });
  it('mira lo que está en la pared y no lo de afuera', () => {
    const { m, nota } = armar(), antes = nota().total;
    m.cambiar(40, 11, 40, n('muebles:cuadro'));
    m.cambiar(37, 12, 32, n('muebles:ventana'));
    expect(nota().total).toBe(antes);
    m.cambiar(35, 12, 32, n('muebles:estante'));
    expect(nota().partes.muebles).toBeGreaterThan(0);
  });
  it('llenarla de lo mismo no sirve; la variedad sí', () => {
    const iguales = calificar(cuentas({ adornos: ['cuadro'], repetidos: 60 })), distintos = calificar(cuentas({ adornos: ['cuadro', 'alfombra', 'planta', 'farol'] }));
    expect(distintos.partes.adornos).toBeGreaterThan(iguales.partes.adornos);
  });
  it('se puede llegar a 100 y nunca se pasa', () => {
    const c = cuentas({ piso: 70, luces: 9, ventanas: 9, muebles: MUEBLES.map((x) => x[1]), adornos: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], repetidos: 40 }), t = calificar(c);
    expect([t.total, t.nivel, consejo(c, t)]).toEqual([100, NIVELES.length - 1, '']);
    expect([RINDE.length, VISITAS.length]).toEqual([NIVELES.length, NIVELES.length]);
  });
  it('el consejo habla de lo que falta, y sólo de cosas que existen', () => {
    for (const [patron, , , ejemplo] of [...MUEBLES, ...ADORNOS]) if (ejemplo) { expect(registro.existe(ejemplo), ejemplo).toBe(true); expect(patron.test(ejemplo)).toBe(true); }
    const c = cuentas({ piso: 65, luces: 5, ventanas: 5, muebles: ['mesa'], adornos: ['a', 'b', 'c'] });
    expect(consejo(c, calificar(c))).toBe('una silla');
    expect(consejo(c, calificar(c), (id) => id !== 'muebles:silla')).toBe('un hogar a leña');
  });
  it('dormir muy bien hace que la energía dure más, por un rato', () => {
    const a = new Necesidades({ energia: 100 }), b = new Necesidades({ energia: 100 });
    b.descanso = 100;
    for (let k = 0; k < 100; k++) { a.pasar(1); b.pasar(1); }
    const [x, y] = [a.niveles.energia, b.niveles.energia];
    expect(y).toBeGreaterThan(x);
    for (let k = 0; k < 100; k++) { a.pasar(1); b.pasar(1); }
    expect(y - b.niveles.energia).toBeCloseTo(x - a.niveles.energia);
  });
});

describe('cuánto cuesta cada nivel', () => {
  it('con lo básico alcanza para una casa linda; la de ensueño pide lugar y cosas de todos lados', () => {
    const linda = cuentas({ piso: 25, luces: 2, ventanas: 2, muebles: ['mesa', 'silla', 'fuego', 'cofre'], adornos: ['alfombra', 'cuadro', 'planta'] });
    expect(calificar(linda).nivel).toBe(2);
    const llena = cuentas({ piso: 36, luces: 3, ventanas: 3, muebles: ['mesa', 'silla', 'sillon', 'fuego', 'libros'], adornos: ['alfombra', 'cuadro', 'planta', 'farol', 'casa:libro'] });
    expect(calificar(llena).nivel).toBeLessThan(4);
  });
});

describe('las visitas', () => {
  const persona = (pos: Vec3) => new Poblador({ ...alguienNuevo([], 1, pos, () => 0.3), cama: [50, 11, 50] }, () => 0.5);
  /** Corre una visita entera y anota lo que pasa. */
  const correr = (m: Mundo, p: Poblador, v: Visita, yo: Vec3, e: Partial<Entorno> = {}, seg = 200, cada?: (t: number) => void) => {
    const j = { mundo: m, jugador: { pos: yo } } as unknown as Juego, ent: Entorno = { noche: false, plaza: [40, 11, 40], quien: yo, visitas: [], ...e };
    for (let t = 0; t < seg; t += DT) { p.actualizar(m, ent, DT); cada?.(t); const r = v.actualizar(j, DT); if (r !== 'sigue') return r; }
    return 'sigue';
  };
  const empezar = (m: Mundo, casa: ReturnType<typeof reconocer>, cama: Vec3, yo: Vec3) => {
    const p = persona([45.5, 11, 45.5]), hizo: string[] = [], j = { mundo: m, jugador: { pos: yo } } as unknown as Juego;
    const v = new Visita({ p, charla: {} as never }, casa, cama, j, DE, { llega: () => hizo.push('llega'), opina: () => hizo.push('opina'), comenta: () => hizo.push('comenta'), chau: () => hizo.push('chau') });
    return { p, v, hizo };
  };
  it('entra, se sienta en la silla, opina, comenta y se va', () => {
    const { m, cama, casa } = armar(), yo: Vec3 = [30.5, 11, 32.5];
    m.cambiar(33, 11, 33, DE.mesa); m.cambiar(33, 11, 32, DE.silla);
    expect(asientos({ mundo: m }, casa(), DE)).toHaveLength(1);
    const { p, v, hizo } = empezar(m, casa(), cama, yo);
    let sentado: Vec3 | null = null;
    expect(correr(m, p, v, yo, {}, 200, () => { if (p.animo === 'sentado') sentado = [...p.cuerpo.pos]; })).toBe('termina');
    expect(sentado).toEqual([33.5, 11, 32.5]);
    expect(hizo).toEqual(['llega', 'opina', 'comenta', 'chau']);
    // Después sigue con su vida.
    const e: Entorno = { noche: false, plaza: [40, 11, 40], quien: yo, visitas: [[45, 11, 45]] };
    let camino = false;
    for (let t = 0; t < 60; t += DT) { p.actualizar(m, e, DT); camino ||= p.animo === 'camina'; }
    expect(camino).toBe(true);
  });
  it('sin sillas se queda de pie adentro, sin tapar la puerta', () => {
    const { m, cama, casa } = armar(), yo: Vec3 = [33.5, 11, 33.5], c = casa(), { p, v, hizo } = empezar(m, c, cama, yo);
    let donde: Vec3 | null = null;
    expect(correr(m, p, v, yo, {}, 200, () => { if (v.llego) donde ??= p.cuerpo.pos.map(Math.floor) as Vec3; })).toBe('termina');
    expect(c.celdas.has(m.indice(...donde!))).toBe(true);
    expect(donde).not.toEqual([31, 11, 30]);
    expect(hizo).toContain('opina');
  });
  it('le deja el asiento a quien vive ahí', () => {
    const { m, cama, casa } = armar(), yo: Vec3 = [30.5, 11, 32.5];
    m.cambiar(33, 11, 32, DE.silla);
    const { p, v } = empezar(m, casa(), cama, yo);
    let seSento = false, seParo = false;
    correr(m, p, v, yo, {}, 200, () => { if (p.animo === 'sentado') { seSento = true; yo.splice(0, 3, 33.5, 10.58, 32.5); } else if (seSento) seParo = true; });
    expect([seSento, seParo]).toEqual([true, true]);
  });
  it('si no hay cómo entrar, avisa y no se queda para siempre', () => {
    const { m, cama, casa } = armar(), yo: Vec3 = [30.5, 11, 32.5], c = casa(), { p, v, hizo } = empezar(m, c, cama, yo);
    m.cambiar(31, 12, 29, 1); m.cambiar(31, 11, 29, 1);
    expect(correr(m, p, v, yo)).toBe('falla');
    expect(hizo).toEqual([]);
    expect(p.cita).toBeNull();
  });
  it('de noche se corta y se va a dormir', () => {
    const { m, cama, casa } = armar(), yo: Vec3 = [30.5, 11, 32.5], { p, v } = empezar(m, casa(), cama, yo);
    expect(correr(m, p, v, yo, { noche: true })).toBe('termina');
    expect(p.cita).toBeNull();
  });
  it('se turnan: nadie viene dos veces el mismo día, y vuelve quien hace más que no viene', () => {
    const g = nuevo(), l = [{ id: 'a', amistad: 100 }, { id: 'b', amistad: 0 }];
    g.vino = { a: 9, b: 2 };
    expect(invitar(g, 10, l, () => 0)!.id).toBe('b');
    g.vino.b = 10;
    expect(invitar(g, 10, l, () => 0)!.id).toBe('a');
    g.vino.a = 10;
    expect(invitar(g, 10, l)).toBeUndefined();
    for (let i = 0; i < 30; i++) firmar(g, { dia: i, nombre: 'x', texto: 'y' });
    expect([g.firmas.length, g.firmas[0]!.dia]).toEqual([FIRMAS, 29]);
  });
  it('siempre hay algo para decir', () => {
    for (const total of [0, 1, 2, 3, 4]) for (const c of Object.keys(CARACTERES) as Caracter[]) for (const a of [0, 0.5, 0.99]) {
      const q = cuentas({ muebles: total ? ['mesa', 'trabajo'] : [] }), nota = { ...calificar(q), nivel: total };
      for (const t of [alEntrar(nota, c, () => a), alMirar(q, nota, () => true, () => a)]) { expect(t.length).toBeGreaterThan(4); expect(t).not.toContain('undefined'); }
    }
  });
});
