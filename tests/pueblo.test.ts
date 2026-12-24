import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { reconocer, rumboCama, rumboPuerta } from '../src/paquetes/pueblo/casas';
import { alguienNuevo, aspecto, OFICIOS, regaloDe, type Datos } from '../src/paquetes/pueblo/gente';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';
import { CATEGORIAS, censar, MAX_GENTE, nivelDe, repartir } from '../src/paquetes/pueblo/registro';

const registro = crearRegistro(paquetes), CAMA = registro.num('pueblo:cama'), PUERTA = registro.num('pueblo:puerta'), LAMPARA = registro.num('base:lampara'), DT = 1 / 60;
const PLAZA: Vec3 = [40, 11, 40];

/** Isla plana con el suelo en y = 10. */
const isla = () => {
  const m = new Mundo(registro);
  for (let x = 20; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, 1);
  m.indexar();
  return m;
};
/** Casa de `a` × `f` por dentro y 3 de alto, con puerta hacia -z, lámpara y cama. */
const casa = (m: Mundo, x: number, z: number, a = 4, f = 4, camas = 1) => {
  for (let i = -1; i <= a; i++) for (let k = -1; k <= f; k++) {
    m.cambiar(x + i, 14, z + k, 1);
    if (i < 0 || k < 0 || i === a || k === f) for (let y = 11; y < 14; y++) m.cambiar(x + i, y, z + k, 1);
  }
  m.cambiar(x + 1, 12, z - 1, 0);
  m.cambiar(x + 1, 11, z - 1, PUERTA);
  m.cambiar(x, 13, z, LAMPARA);
  const lista: Vec3[] = Array.from({ length: camas }, (_, i) => [x + i, 11, z + f - 1]);
  for (const c of lista) m.cambiar(...c, CAMA);
  return lista;
};
const ver = (m: Mundo, c: Vec3) => reconocer(m, c, CAMA, PUERTA);
const datos = (id: number, pos: Vec3, cama: Vec3 | null = null): Datos => ({ ...alguienNuevo([], id, pos, () => 0.3), cama });

describe('casas', () => {
  it('reconoce una casa completa y cuenta su piso, camas y puertas', () => {
    const m = isla(), [c] = casa(m, 30, 30), r = ver(m, c!);
    expect(r.falta).toBeNull();
    expect([r.piso, r.camas.length, r.puertas.length]).toEqual([16, 1, 1]);
  });
  it('dice qué le falta', () => {
    const sin = (f: (m: Mundo) => void) => { const m = isla(), [c] = casa(m, 30, 30); f(m); return ver(m, c!); };
    const pared = sin((m) => m.cambiar(34, 12, 31, 0));
    expect(pared.falta).toBe('cerrar');
    expect(pared.fuga).not.toBeNull();
    expect(sin((m) => m.cambiar(32, 14, 32, 0)).falta).toBe('cerrar');
    expect(sin((m) => m.cambiar(30, 13, 30, 0)).falta).toBe('luz');
    expect(sin((m) => { m.cambiar(31, 11, 29, 1); m.cambiar(31, 12, 29, 1); }).falta).toBe('puerta');
    const chica = isla(), [c] = casa(chica, 30, 30, 2, 2);
    expect(ver(chica, c!).falta).toBe('piso');
  });
  it('vale la lámpara metida en la pared, y la pared puede ser de cualquier bloque macizo', () => {
    const m = isla(), [c] = casa(m, 30, 30);
    m.cambiar(30, 13, 30, 0);
    m.cambiar(29, 12, 31, LAMPARA);
    expect(ver(m, c!).falta).toBeNull();
  });
  it('muchas camas piden más piso, y dos camas juntas son una sola casa', () => {
    const m = isla(), [c] = casa(m, 30, 30, 4, 3, 4);
    expect(ver(m, c!).falta).toBe('piso');
    const g = isla();
    casa(g, 30, 30, 4, 4, 3);
    const todas = censar(g, PLAZA, CAMA, PUERTA);
    expect([todas.length, todas[0]!.camas.length]).toEqual([1, 3]);
  });
  it('lejos del estandarte no cuenta', () => {
    const m = isla();
    casa(m, 30, 30);
    expect(censar(m, [120, 11, 120], CAMA, PUERTA)).toEqual([]);
  });
  it('la cama y la puerta se acomodan a las paredes', () => {
    const m = isla(), [c] = casa(m, 30, 30);
    // La cabecera va contra una pared y los pies hacia un lugar libre.
    const a = rumboCama(m, c!), dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a));
    expect(m.solido(c![0] + dx, 11, c![2] + dz)).toBe(false);
    expect(m.solido(c![0] - dx, 11, c![2] - dz)).toBe(true);
    expect(rumboPuerta(m, [31, 11, 29])).toBe(0);
  });
});

describe('reparto', () => {
  it('mi cama no se da, cada quien conserva la suya y el que la pierde pasa a otra libre', () => {
    const m = isla(), [mia] = casa(m, 24, 30), [b] = casa(m, 31, 30), [c] = casa(m, 38, 30);
    const g = [datos(1, PLAZA, c!), datos(2, PLAZA)];
    expect(repartir(censar(m, PLAZA, CAMA, PUERTA), g, mia!)).toEqual([]);
    expect(g.map((d) => d.cama)).toEqual([c, b]);
    m.cambiar(...c!, 0);
    repartir(censar(m, PLAZA, CAMA, PUERTA), g, mia!);
    expect(g.map((d) => d.cama)).toEqual([null, b]);
  });
  it('las categorías suben con la gente y se llega a todas', () => {
    expect([0, 1, 3, 6, 10].map(nivelDe)).toEqual([0, 1, 2, 3, 4]);
    expect(CATEGORIAS.at(-1)!.desde).toBeLessThanOrEqual(MAX_GENTE);
  });
});

describe('gente', () => {
  it('no se repiten nombres, y todos traen algo que existe', () => {
    const g: Datos[] = [];
    for (let i = 1; i <= MAX_GENTE; i++) g.push(alguienNuevo(g, i, PLAZA, Math.random));
    expect(new Set(g.map((d) => d.nombre)).size).toBe(MAX_GENTE);
    expect(new Set(g.map((d) => d.oficio)).size).toBe(OFICIOS.filter((o) => !o.aPedido).length);
    for (const d of g) { expect(regaloDe(registro, d), d.oficio).toBeDefined(); expect(aspecto(d)).toEqual(aspecto(JSON.parse(JSON.stringify(d)) as Datos)); }
    for (const o of OFICIOS) for (const [id] of o.trae) expect(registro.existe(id), id).toBe(true);
  });
});

describe('rutina', () => {
  const entorno = (noche: boolean, quien: Vec3 = [58, 11, 58]): Entorno => ({ noche, plaza: PLAZA, quien, visitas: [] });
  const pasar = (p: Poblador, m: Mundo, e: Entorno, seg: number, cada?: () => void) => { for (let k = 0; k < seg * 60; k++) { p.actualizar(m, e, DT); cada?.(); } };

  it('de noche entra por la puerta y se acuesta en su cama; de día se levanta y sale', () => {
    const m = isla(), [c] = casa(m, 30, 30), p = new Poblador(datos(1, [45.5, 11, 45.5], c!));
    let pasoPorLaPuerta = false;
    pasar(p, m, entorno(true), 40, () => { const [x, , z] = p.cuerpo.pos; if (Math.floor(x) === 31 && Math.floor(z) === 29) pasoPorLaPuerta = true; });
    expect(p.animo).toBe('duerme');
    expect(pasoPorLaPuerta).toBe(true);
    expect(p.cuerpo.pos).toEqual([c![0] + 0.5, 11, c![2] + 0.5]);
    let afuera = false;
    pasar(p, m, entorno(false), 90, () => { if (p.cuerpo.pos[2] < 29) afuera = true; });
    expect(p.animo).not.toBe('duerme');
    expect(afuera).toBe(true);
  });
  it('si no hay camino aparece en la cama, pero nunca a la vista', () => {
    const m = isla(), [c] = casa(m, 30, 30);
    m.cambiar(31, 11, 29, 1); m.cambiar(31, 12, 29, 1);
    const p = new Poblador(datos(1, [45.5, 11, 45.5], c!));
    pasar(p, m, entorno(true, [44, 11, 44]), 40);
    expect(p.animo).not.toBe('duerme');
    pasar(p, m, entorno(true), 40);
    expect(p.animo).toBe('duerme');
  });
  it('paseando no se cae de la isla ni queda dentro de un bloque', () => {
    const m = isla();
    casa(m, 30, 30);
    for (let i = 0; i < 6; i++) {
      const p = new Poblador(datos(i, [22.5, 11, 22.5]));
      let recorrido = 0;
      pasar(p, m, { ...entorno(false), plaza: [22, 11, 22] }, 60, () => { expect(p.cuerpo.pos[1]).toBeGreaterThan(10.9); recorrido += p.rapidez * DT; });
      expect(recorrido).toBeGreaterThan(5);
    }
  });
  it('no se quedan parados uno encima del otro', () => {
    const m = isla(), todos = Array.from({ length: 6 }, (_, i) => new Poblador(datos(i, [40.5, 11, 40.5]))), gente = todos.map((p) => p.cuerpo.pos), e: Entorno = { ...entorno(false), gente, visitas: gente };
    let encima = 0, veces = 0;
    for (let k = 0; k < 90 * 60; k++) {
      for (const p of todos) p.actualizar(m, e, DT);
      if (k < 20 * 60) continue;
      todos.forEach((a, i) => todos.slice(i + 1).forEach((b) => { veces++; if (a.animo === 'quieto' && b.animo === 'quieto' && Math.hypot(a.cuerpo.pos[0] - b.cuerpo.pos[0], a.cuerpo.pos[2] - b.cuerpo.pos[2]) < 0.4) encima++; }));
    }
    expect(encima / veces).toBeLessThan(0.02);
  });
  it('baja del cielo hasta el piso, y si cae al vacío vuelve a la plaza', () => {
    const m = isla(), p = new Poblador(datos(1, PLAZA));
    p.llegar([42.5, 25, 42.5]);
    pasar(p, m, entorno(false), 9);
    expect(p.animo).not.toBe('llega');
    expect(p.cuerpo.pos[1]).toBe(11);
    p.cuerpo.pos.splice(0, 3, 5, 11, 5);
    pasar(p, m, entorno(false), 8);
    expect(p.cuerpo.pos[1]).toBe(11);
  });
  it('los caminos no saltan paredes de dos bloques', () => {
    const m = isla();
    for (let x = 20; x < 60; x++) for (let y = 11; y < 13; y++) m.cambiar(x, y, 40, 1);
    expect(alcanzar(m, [30, 11, 30], 6000, ([, , z]) => z > 40).hallado).toBeNull();
    m.cambiar(30, 12, 40, 0);
    expect(alcanzar(m, [30, 11, 30], 6000, ([, , z]) => z > 40).hallado).not.toBeNull();
  });
});
