import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Mirada } from '../src/paquetes/casa/index';
import { calificar, contar } from '../src/paquetes/casa/reglas';
import { Boda, Mesa, Paseo } from '../src/paquetes/hogar/encuentros';
import { aceptaNovios, acercarse, amanecerHijo, amanecerPareja, ANIVERSARIO, arreglar, chanceArreglo, crecer, crianzaNueva, cumplen, EMPIEZA, ensenar, etapaDe, leer, MAX_PASEO, mirar, mudarse, nuevo, RACIONES, ROCES, TAREAS, TRAE, traba, VETAS, vetaDe, type Motivo, type Salida, type Tarea, type Veta } from '../src/paquetes/hogar/reglas';
import { reconocer } from '../src/paquetes/pueblo/casas';
import { alguienNuevo, OFICIOS, type Datos } from '../src/paquetes/pueblo/gente';
import { amanecer, lazoDe, lazosNuevos, type Situacion } from '../src/paquetes/pueblo/lazos';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';
import { BEBE, CRECE, talla } from '../src/paquetes/pueblo/vida';
import { CARACTERES, type Caracter } from '../src/paquetes/trato/reglas';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30;
const persona = (id: number, pos: Vec3 = [45.5, 11, 45.5], mas: Partial<Datos> = {}): Datos => ({ ...alguienNuevo([], id, pos, () => 0.3), nombre: `P${id}`, semilla: id * 77, ...mas });
const conPareja = () => { const g = nuevo(); mudarse(g, 'p', 1); return g; };

describe('el noviazgo', () => {
  it('pide cariño y chispa, o una amistad entera', () => {
    expect([aceptaNovios(2, 100), aceptaNovios(3, 10), aceptaNovios(3, 40), aceptaNovios(5, 0)]).toEqual([false, false, true, true]);
  });
  it('quien está de novio con quien juega no busca pareja en el pueblo', () => {
    const prueba = (reservados: Set<number>) => {
      const l = lazosNuevos(), a = persona(1), b = persona(2);
      lazoDe(l, a, b, 1).puntos = 90;
      const s = { pueblo: 1, dia: 2, gente: [a, b], pareja: null, reservados, hambre: false, mismaCasa: () => false } as unknown as Situacion;
      return amanecer(l, s, () => 0.4).some((x) => x.tipo === 'novios');
    };
    expect([prueba(new Set()), prueba(new Set([1]))]).toEqual([true, false]);
  });
});

describe('convivir', () => {
  it('un par de gestos por día alcanzan con cualquier tarea; sin ninguno, se alejan', () => {
    for (const t of Object.keys(TAREAS) as Tarea[]) {
      const cuida = conPareja(), nada = conPareja();
      cuida.tarea = nada.tarea = t;
      for (let d = 2; d < 9; d++) { acercarse(cuida, 'abrazo'); acercarse(cuida, 'cena'); amanecerPareja(cuida, d, () => 0.99); amanecerPareja(nada, d, () => 0.99); }
      expect(cuida.armonia, t).toBeGreaterThanOrEqual(EMPIEZA);
      expect(nada.armonia, t).toBeLessThan(EMPIEZA - 20);
    }
  });
  it('repetir lo mismo el mismo día no suma, y nunca se pasa', () => {
    const g = conPareja();
    expect([acercarse(g, 'beso'), acercarse(g, 'beso')]).toEqual([4, 0]);
    for (let d = 2; d < 40; d++) { acercarse(g, 'cita'); acercarse(g, 'cena'); amanecerPareja(g, d, () => 0.99); }
    expect(g.armonia).toBeLessThanOrEqual(100);
  });
  it('el aniversario se festeja o duele', () => {
    const g = conPareja(), dia = 1 + ANIVERSARIO;
    expect([cumplen(g, 1), cumplen(g, dia - 1), cumplen(g, dia)]).toEqual([false, false, true]);
    acercarse(g, 'cena');
    expect(amanecerPareja(g, dia + 1, () => 0.99).olvido).toBe(false);
    const h = conPareja();
    acercarse(h, 'abrazo');
    expect(amanecerPareja(h, dia + 1, () => 0.99)).toMatchObject({ olvido: true, roce: { motivo: 'aniversario' } });
  });
  it('cuando algo anda mal se puede hablar una vez por día, y siempre hay una buena manera', () => {
    const g = conPareja();
    g.armonia = ROCES - 10;
    expect(amanecerPareja(g, 5, () => 0).roce).not.toBeNull();
    expect(arreglar(g, 'timido', 'escuchar', 5, () => 0.99)).toBe(false);
    expect(arreglar(g, 'timido', 'escuchar', 5, () => 0)).toBe(false);
    expect(arreglar(g, 'timido', 'escuchar', 6, () => 0)).toBe(true);
    expect([g.roce, g.armonia > ROCES]).toEqual([null, true]);
    for (const m of ['olvido', 'cansancio', 'celos', 'discusion', 'aniversario', 'pavada'] as Motivo[]) for (const c of Object.keys(CARACTERES) as Caracter[]) expect(Math.max(...(['escuchar', 'disculpa', 'broma', 'plan'] as Salida[]).map((s) => chanceArreglo(m, c, s))), `${m} ${c}`).toBeGreaterThanOrEqual(0.7);
  });
});

describe('criar', () => {
  it('pasa de bebé a grande, y siempre crece de tamaño', () => {
    const l = [-BEBE, -1, 0, CRECE - 2].map((edad) => etapaDe({ edad }));
    expect([...l, etapaDe({})]).toEqual(['bebe', 'bebe', 'infancia', 'adolescencia', 'grande']);
    let antes = 0;
    for (let edad = -BEBE; edad <= CRECE; edad++) { const k = talla(persona(1, undefined, { edad })); expect(k).toBeGreaterThan(antes); antes = k; }
    expect(antes).toBeLessThan(1);
  });
  it('dos cosas por día, y lo que tenía ganas de hacer vale más', () => {
    const c = crianzaNueva();
    c.pide = 'mana';
    expect(ensenar(c, 'mana')).toBeGreaterThan(ensenar(c, 'coraje'));
    expect([traba(c, 'mana'), traba(c, 'alegria')].every(Boolean)).toBe(true);
    expect(ensenar(c, 'alegria')).toBe(0);
    amanecerHijo(c, 'infancia', 'infancia', false, () => 0.5);
    expect([ensenar(c, 'alegria') > 0, vetaDe(c)]).toEqual([true, 'mana']);
  });
  it('de paseo aprende de lo que ve, con un tope', () => {
    const c = crianzaNueva();
    expect([mirar(c, 'cueva'), mirar(c, 'nada'), mirar(c, 'construir')]).toEqual(['coraje', null, 'mana']);
    for (let i = 0; i < 9; i++) mirar(c, 'faro');
    expect(c.paseo).toBe(MAX_PASEO);
  });
  it('lo que se le enseñó decide su oficio y qué tan bien lo hace', () => {
    const azar = () => 0;
    for (const v of Object.keys(VETAS) as Veta[]) {
      for (const o of VETAS[v].oficios) expect(OFICIOS.some((x) => x.id === o && !x.aPedido), o).toBe(true);
      for (const [id] of TRAE[v]) expect(registro.existe(id), id).toBe(true);
      const c = crianzaNueva();
      for (let d = 0; d < CRECE; d++) { c.pide = v; ensenar(c, v); ensenar(c, v === 'mana' ? 'coraje' : 'mana'); amanecerHijo(c, 'infancia', 'infancia', false, () => 0.99); }
      expect(crecer(c, () => true, azar)).toMatchObject({ oficio: VETAS[v].oficios[0], nivel: 2 });
    }
    expect(crecer(crianzaNueva(), () => true, azar)).toEqual({ veta: null, oficio: null, nivel: 0, carino: 0 });
  });
  it('en la mesa sirve todo lo que se cocina', () => {
    for (const id of ['cocina:pan-campo', 'cocina:guiso-verduras', 'jardin:baya']) expect(RACIONES[id], id).toBeGreaterThanOrEqual(1);
    for (const id of Object.keys(RACIONES)) expect(registro.existe(id), id).toBe(true);
  });
  it('una partida de antes o rota se arregla', () => {
    expect(leer(undefined)).toEqual(nuevo());
    const g = leer({ tarea: 'ya-no', armonia: 900, hoy: ['x', 'beso'], deja: [null], hijos: { a: { puntos: { mana: 4 }, pide: 'x' } } });
    expect([g.tarea, g.armonia, g.hoy, g.deja, g.hijos.a!.puntos, g.hijos.a!.pide]).toEqual(['juntos', 100, ['beso'], [], { alegria: 0, curiosidad: 0, mana: 4, coraje: 0 }, null]);
  });
});

describe('los momentos en familia', () => {
  /** Isla plana con una casa de 6 × 6, mesa y dos sillas. */
  const armar = () => {
    const m = new Mundo(registro), a = 6;
    for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
    m.indexar();
    for (let i = -1; i <= a; i++) for (let k = -1; k <= a; k++) { m.cambiar(30 + i, 14, 30 + k, 1); if (i < 0 || k < 0 || i === a || k === a) for (let y = 11; y < 14; y++) m.cambiar(30 + i, y, 30 + k, 1); }
    m.cambiar(31, 12, 29, 0); m.cambiar(31, 11, 29, n('pueblo:puerta')); m.cambiar(30, 13, 30, n('base:lampara'));
    const cama: Vec3 = [30, 11, 35];
    m.cambiar(...cama, n('pueblo:cama')); m.cambiar(34, 11, 34, n('muebles:mesa')); m.cambiar(34, 11, 33, n('muebles:silla')); m.cambiar(33, 11, 34, n('muebles:silla'));
    const casa = reconocer(m, cama, n('pueblo:cama'), n('pueblo:puerta')), cuentas = contar(m, casa, (k) => registro.def(k).id);
    return { m, mirada: { casa, cuentas, nota: calificar(cuentas), cama } satisfies Mirada };
  };
  const DE = { silla: n('muebles:silla'), sillon: n('necesidades:sillon'), mesa: n('muebles:mesa'), fuego: n('muebles:hogar') };
  const juego = (m: Mundo, yo: Vec3, mas = {}) => ({ mundo: m, hora: 0.2, esNoche: false, jugador: { pos: yo, montura: null }, avisar() {}, ...mas }) as unknown as Juego;
  const correr = (m: Mundo, ps: Poblador[], yo: Vec3, seg: number, paso: () => boolean) => {
    const e: Entorno = { noche: false, plaza: [40, 11, 40], quien: yo, visitas: [] };
    for (let t = 0; t < seg; t += DT) { for (const p of ps) p.actualizar(m, e, DT); if (!paso()) return t; }
    return -1;
  };
  const v = (p: Poblador) => ({ p, charla: {} as never });
  it('a la mesa: cada quien en su silla, y a quien no le toca, de pie', () => {
    const { m, mirada } = armar(), yo: Vec3 = [31.5, 11, 31.5], j = juego(m, yo), ps = [persona(1), persona(2, undefined, { hijo: true, edad: 1 }), persona(3, undefined, { hijo: true, edad: -1 })].map((d) => new Poblador(d));
    let estan = -1, sentados = 0;
    const mesa = new Mesa(ps.map(v), mirada, j, DE, 'cena', () => {}, (l) => { estan = l.length; });
    expect(correr(m, ps, yo, 200, () => { sentados = Math.max(sentados, ps.filter((p) => p.animo === 'sentado').length); return mesa.actualizar(j, DT); })).toBeGreaterThan(30);
    expect([estan, sentados]).toEqual([3, 2]);
    expect(ps.every((p) => p.cita === null)).toBe(true);
  });
  it('si quien juega se va, la mesa se levanta', () => {
    const { m, mirada } = armar(), yo: Vec3 = [31.5, 11, 31.5], j = juego(m, yo), p = new Poblador(persona(1));
    let estan = -1;
    const mesa = new Mesa([v(p)], mirada, j, DE, 'cena', () => {}, (l) => { estan = l.length; });
    yo[0] = 90;
    expect(correr(m, [p], yo, 5, () => mesa.actualizar(j, DT))).toBeLessThan(1);
    expect([estan, p.cita]).toEqual([0, null]);
  });
  it('el casamiento espera a quien juega, se dicen que sí y termina', () => {
    const { m } = armar(), yo: Vec3 = [55.5, 11, 55.5], j = juego(m, yo), ps = Array.from({ length: 5 }, (_, i) => new Poblador(persona(i + 1, [48.5, 11, 40.5 + i]))), hizo: string[] = [];
    m.cambiar(42, 11, 42, n('pueblo:estandarte'));
    const l = ps.map(v), c: Boda = new Boda(l, l[0]!, [42, 11, 42], j, () => {}, { votos: () => { hizo.push('votos'); if (hizo.length === 1) c.dudar(); else c.si(); }, fin: (x) => hizo.push(`fin ${x.length}`), corta: () => hizo.push('corta') });
    let t = 0;
    correr(m, ps, yo, 200, () => { t += DT; if (t > 30) { yo[0] = 43.5; yo[2] = 43.5; } if (t < 30) expect(hizo).toEqual([]); return c.actualizar(j, DT); });
    expect(hizo).toEqual(['votos', 'votos', 'fin 4']);
    expect(ps.every((p) => p.cita === null)).toBe(true);
  });
  it('de paseo te sigue, y de noche vuelve a casa', () => {
    const { m } = armar(), yo: Vec3 = [44.5, 11, 44.5], mundo = { esNoche: false }, j = juego(m, yo), p = new Poblador(persona(1, [43.5, 11, 43.5], { hijo: true, edad: 1 }));
    let como = '', t = 0, lejos = 0;
    const s = new Paseo(v(p), j, () => {}, (x) => { como = x; });
    correr(m, [p], yo, 100, () => { t += DT; yo[0] = 44.5 + Math.sin(t / 6) * 9; yo[2] = 44.5 + Math.cos(t / 6) * 9; if (t > 5) lejos = Math.max(lejos, Math.hypot(yo[0] - p.cuerpo.pos[0], yo[2] - p.cuerpo.pos[2])); if (t > 60) mundo.esNoche = true; Object.assign(j, mundo); return s.actualizar(j, DT); });
    expect(como).toBe('noche');
    expect(lejos).toBeLessThan(9);
    expect(p.cita).toBeNull();
  });
});
