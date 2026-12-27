import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { generar, generarDimension } from '../src/motor/generador';
import type { Archipielago, Partida } from '../src/motor/guardado';
import { Corriente } from '../src/motor/liquidos';
import { ALTO, CENTRO, Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { alLlegar, capaDe, distancia, enCapa, semillaDe } from '../src/motor/viaje';
import { paquetes } from '../src/paquetes';
import { afuera, brocal, cruza, encender, hallar, interior, levantar, medio, mirar, sitio, techo, type Partes, type Pozo } from '../src/paquetes/brasas/pozo';
import { FIN, INICIO, LAVA, LUMINOSA } from '../src/paquetes/brasas/terreno';

const r = crearRegistro(paquetes), n = (id: string) => r.num(id), dim = r.dimensiones.find((d) => d.id === 'brasas')!;
const p: Partes = { brocal: n('brasas:refractaria'), pozo: n('brasas:pozo') };
const hechos = [1, 7, 12345].map((s) => ({ s, m: generarDimension(r, s, dim).mundo }));

describe('las cavernas', () => {
  it('salen siempre iguales y están cerradas de todos lados', () => {
    expect(generarDimension(r, 7, dim).mundo.celdas).toEqual(hechos[1]!.m.celdas);
    const lecho = n('brasas:lecho');
    for (const { m } of hechos) for (let a = INICIO; a < FIN; a++) {
      for (let y = 0; y < ALTO; y++) for (const q of [[INICIO, a], [FIN - 1, a], [a, INICIO], [a, FIN - 1]]) expect(m.get(q[0]!, y, q[1]!)).toBe(lecho);
      for (let b = INICIO; b < FIN; b++) if (m.get(a, 0, b) !== lecho || m.get(a, ALTO - 1, b) !== lecho) throw Error('agujero');
    }
  });
  it('tienen lava al ras, piedra luminosa colgando y mucho lugar para caminar', () => {
    for (const { s, m } of hechos) {
      const lava = n('liquidos:lava'), luz = n(LUMINOSA);
      let orilla = 0, luces = 0, piso = 0;
      for (let z = INICIO; z < FIN; z++) for (let x = INICIO; x < FIN; x++) {
        if (m.get(x, LAVA, z) === lava) orilla++;
        for (let y = LAVA + 1; y < ALTO - 1; y++) { const b = m.get(x, y, z); if (b === luz) luces++; if (!b && !m.get(x, y + 1, z) && m.solido(x, y - 1, z)) piso++; }
        if (m.liquido(x, LAVA + 1, z)?.clase === 'fuente') expect(m.solido(x, LAVA + 2, z)).toBe(true);
      }
      const area = (FIN - INICIO) ** 2;
      expect(orilla / area, `lava, semilla ${s}`).toBeGreaterThan(0.1);
      expect(orilla / area, `lava, semilla ${s}`).toBeLessThan(0.5);
      expect(piso / area, `piso, semilla ${s}`).toBeGreaterThan(0.25);
      expect(luces, `luces, semilla ${s}`).toBeGreaterThan(200);
    }
  });
  it('caminando desde donde se llega se recorre buena parte, sin tocar la lava', () => {
    for (const { s, m } of hechos) {
      const base = sitio(m, [CENTRO, 24, CENTRO], 26, 16, 44)!;
      expect(base, `semilla ${s}`).toBeTruthy();
      const libre = (x: number, y: number, z: number) => !m.solido(x, y, z) && !m.liquido(x, y, z), vistos = new Set([base.join()]), cola: Vec3[] = [base];
      let lejos = 0;
      for (const [x, y, z] of cola) {
        lejos = Math.max(lejos, Math.hypot(x - base[0], z - base[2]));
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const h of [1, 0, -1, -2, -3]) {
          const q: Vec3 = [x + a, y + h, z + c];
          if (!libre(...q) || !libre(q[0], q[1] + 1, q[2]) || !m.solido(q[0], q[1] - 1, q[2]) || (h > 0 && !libre(x, y + 2, z)) || (h < 0 && !libre(q[0], y + 1, q[2]))) continue;
          if (!vistos.has(q.join())) { vistos.add(q.join()); cola.push(q); }
          break;
        }
      }
      expect(cola.length, `semilla ${s}`).toBeGreaterThan(1200);
      expect(lejos, `semilla ${s}`).toBeGreaterThan(40);
    }
  });
});

describe('el pozo', () => {
  const a: Pozo = { base: [10, 10, 10] };
  const armar = () => { const m = new Mundo(r); for (const q of brocal(a)) m.poner(...q, p.brocal); return m; };
  it('se reconoce desde cualquier celda de adentro, y se apaga si le sacan una piedra', () => {
    const m = armar();
    expect(brocal(a)).toHaveLength(12);
    for (const q of interior(a)) expect(hallar(m, p, q)).toEqual(a);
    encender(a, p, (...c) => m.poner(...c));
    for (const q of interior(a)) expect(hallar(m, p, q)).toEqual(a);
    m.poner(...brocal(a)[4]!, 0);
    expect(hallar(m, p, a.base)).toBeNull();
    expect(mirar(m, p, a.base)!.piedras).toBe(1);
  });
  it('avisa si falta la lava o si hay algo adentro', () => {
    const m = armar();
    expect(mirar(m, p, [11, 10, 11])).toMatchObject({ piedras: 0, lava: false, tapado: false });
    m.poner(11, 10, 11, n('liquidos:lava'));
    expect(mirar(m, p, a.base)).toMatchObject({ base: a.base, lava: true, tapado: false });
    m.poner(12, 10, 12, n('base:tabla'));
    expect(mirar(m, p, a.base)!.tapado).toBe(true);
  });
  it('en Las Brasas entra sin pisar nada y la columna alcanza para subir', () => {
    for (const { s, m } of hechos) for (const c of [[40, 24, 120], [80, 24, 80], [120, 24, 40]] as Vec3[]) {
      const base = sitio(m, c, 26, 16, 44);
      expect(base, `semilla ${s}, ${c}`).toBeTruthy();
      let rotos = 0;
      const b = levantar(m, p, base!, (x, y, z, num) => { if (m.get(x, y, z)) rotos++; m.poner(x, y, z, num); });
      expect(rotos).toBe(0);
      expect(hallar(m, p, base!)).toEqual(b);
      expect(cruza(b, techo(m, b)) - base![1]).toBeGreaterThan(4);
      const [x, y, z] = afuera(m, b).pos.map(Math.floor) as Vec3;
      expect(m.solido(x, y - 1, z) && !m.solido(x, y, z) && !m.solido(x, y + 1, z)).toBe(true);
    }
  });
  it('en casa siempre hay dónde salir', () => {
    const { mundo, islas } = generar(r, 7);
    for (const I of islas.slice(0, 6)) expect(sitio(mundo, [I.x, 40, I.z], 30, 2, ALTO - 8), I.tipo).toBeTruthy();
  });
  it('con el techo bajo igual se cruza', () => {
    const m = armar();
    for (const [x, , z] of interior(a)) m.poner(x, 13, z, n('base:pizarra'));
    expect(techo(m, a)).toBe(13);
    expect(cruza(a, 13)).toBeLessThanOrEqual(13 - 1.8);
    expect(medio(a)).toEqual([11.5, 10.01, 11.5]);
  });
});

it('el agua sobre lava quieta hace obsidiana, y sobre la que corre, piedra', () => {
  const m = new Mundo(r), c = new Corriente(m, r.liquidos, n, (x, y, z, b) => m.poner(x, y, z, b));
  for (let x = 4; x < 16; x++) for (let z = 4; z < 16; z++) m.poner(x, 4, z, n('base:pizarra'));
  m.poner(6, 5, 6, n('liquidos:lava')); m.poner(7, 5, 6, n('liquidos:lava-2')); m.poner(6, 6, 6, n('liquidos:agua'));
  c.avisar(6, 5, 6); c.avisar(6, 6, 6); c.asentar();
  expect(m.get(6, 5, 6)).toBe(n('volcan:obsidiana'));
  const piedras = [...Array(12).keys()].flatMap((x) => [...Array(12).keys()].map((z) => m.get(x + 4, 5, z + 4))).filter((b) => b === n('volcan:obsidiana')).length;
  expect(piedras).toBe(0 + 1);
});

describe('ir y volver', () => {
  it('cada archipiélago tiene las suyas, con su semilla', () => {
    for (const l of [[0, 0], [3, -2], [-1, 5]] as [number, number][]) {
      const abajo = enCapa(l, 1);
      expect([capaDe(l), capaDe(abajo), enCapa(abajo, 0)]).toEqual([0, 1, l]);
      expect(distancia(abajo)).toBe(Math.max(1, distancia(l)));
      expect(semillaDe(9, abajo)).not.toBe(semillaDe(9, l));
    }
  });
  it('lo que duerme vuelve igual, y la mochila y lo aprendido viajan', () => {
    const duermen = r.duermenEn(dim), duerme = (id: string) => duermen.has(r.duenoDe(id));
    for (const id of ['clima', 'barco', 'companeros', 'pueblo', 'faros', 'cuevas']) expect(duerme(id), id).toBe(true);
    for (const id of ['brasas', 'experiencia', 'supervivencia', 'baules', 'liquidos', 'mapa']) expect(duerme(id), id).toBe(false);
    const vacio = { paleta: ['', 'a'], cambios: [], caidos: [] };
    const casa = { ...vacio, version: 1, semilla: 9, inventario: { 'base:tabla': 3 }, barra: [], hora: 0.3, vida: 7, jugador: { pos: [1, 2, 3], yaw: 0, pitch: 0, nacer: [80, 30, 80] },
      sistemas: { barco: { pos: [5, 6, 7], rumbo: 1, abordo: false }, cuevas: { hay: true }, supervivencia: { vistos: ['golem'] } } } as unknown as Partida;
    const guardada = { ...vacio, sistemas: casa.sistemas, nacer: casa.jugador.nacer } as Archipielago;
    const abajo = alLlegar(r, casa, [0, 1_000_000], undefined, [80, 20, 80], duerme);
    expect(abajo.sistemas).toEqual({ barco: casa.sistemas.barco, supervivencia: casa.sistemas.supervivencia });
    const vuelta = alLlegar(r, { ...abajo, vida: 4 }, [0, 0], guardada, [50, 30, 50], duerme);
    expect(vuelta.sistemas).toEqual(casa.sistemas);
    expect([vuelta.vida, vuelta.jugador.nacer, vuelta.inventario]).toEqual([4, [80, 30, 80], casa.inventario]);
  });
  it('a los que duermen no les llegan avisos', () => {
    const dormidos = new Set<string>(), e = new Eventos(dormidos), oidos: string[] = [];
    for (const q of ['clima', 'brasas']) { e.quien = q; e.on('inventario', () => { oidos.push(q); }); }
    e.quien = '';
    dormidos.add('clima'); e.emitir('inventario', undefined);
    dormidos.clear(); e.emitir('inventario', undefined);
    expect(oidos).toEqual(['brasas', 'clima', 'brasas']);
  });
  it('lo que se nombra existe', () => {
    for (const id of dim.inutiles) expect(r.existe(id), id).toBe(true);
    for (const id of dim.despiertos) expect(paquetes.some((q) => q.id === id), id).toBe(true);
  });
});
