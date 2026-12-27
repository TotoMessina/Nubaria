import { describe, expect, it } from 'vitest';
import { generar, generarDimension } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { Corriente, inmerso } from '../src/motor/liquidos';
import { Jugador } from '../src/motor/jugador';
import { ALTO, CENTRO, type Mundo, Mundo as Grilla } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { afuera, brocal, encender, hallar, interior, mirar, type Partes } from '../src/paquetes/brasas/pozo';
import { Anguila, enFosa } from '../src/paquetes/mar/anguila';
import { AGUA, ALMEJA, ARRECIFE, BAJADA, BURBUJAS, COFRE, FIN, INICIO, LLEGADA, type Mar, MAREA, REMOLINO, SALIDA } from '../src/paquetes/mar/plano';
import { ALETAS, CASCO, CINTURON, presionA, reforzado, TANQUE, vestido } from '../src/paquetes/mar/traje';
import { despedir, dondeEstaba, limpiar } from '../src/paquetes/mar/trazado';
import { algunLugar, respira } from '../src/paquetes/mar/vida';

const registro = crearRegistro(paquetes), num = (id: string) => registro.num(id), dim = registro.dimensiones.find((d) => d.id === 'mar')!;
const hechos = [1, 7, 12345].map((s) => { const x = generarDimension(registro, s, dim); x.mundo.indexar(); return { s, m: x.mundo, mar: x.datos.mar as Mar }; });
const SEIS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const, mas = (p: Readonly<Vec3>, d: readonly number[]) => p.map((v, i) => v + d[i]!) as Vec3;
/** Hasta dónde se llega nadando, con un cuerpo de uno por dos. */
const nadar = (m: Mundo, desde: Vec3): Set<string> => {
  const cabe = ([x, y, z]: Vec3) => m.dentro(x, y, z) && !m.solido(x, y, z) && !m.solido(x, y + 1, z), vistos = new Set([desde.join()]), cola = [desde];
  for (let q = cola.pop(); q; q = cola.pop()) for (const d of SEIS) { const n = mas(q, d), k = n.join(); if (!vistos.has(k) && cabe(n)) { vistos.add(k); cola.push(n); } }
  return vistos;
};

describe('el Mar Hondo', () => {
  it('sale siempre igual, lleno de agua y cerrado por los costados', () => {
    expect(generarDimension(registro, 7, dim).mundo.celdas).toEqual(hechos[1]!.m.celdas);
    const lecho = num('mar:lecho');
    for (const { s, m } of hechos) {
      let agua = 0;
      for (let a = INICIO; a < FIN; a++) for (let y = 0; y < ALTO; y++) for (const [x, z] of [[INICIO, a], [FIN - 1, a], [a, INICIO], [a, FIN - 1]]) if (m.get(x!, y, z!) !== lecho) throw Error(`agujero en ${[x, y, z]}: ${registro.bloques[m.get(x!, y, z!)]?.id}`);
      for (let z = INICIO; z < FIN; z += 3) for (let x = INICIO; x < FIN; x += 3) for (let y = 0; y < ALTO; y += 3) if (m.liquido(x, y, z)) agua++;
      expect(agua / (64 * 64 * 22), `semilla ${s}`).toBeGreaterThan(0.35);
    }
  });
  it('el agua está quieta, no entra donde hay aire, y casi nada queda anotado', () => {
    for (const { s, m } of hechos) {
      let cambia = 0;
      const c = new Corriente(m, registro.liquidos, num, () => { cambia++; });
      c.despertar();
      c.asentar(3000);
      expect(cambia, `semilla ${s}`).toBe(0);
      // Todo el aire del mundo, lo anote quien lo anote.
      for (let y = 0; y < ALTO; y++) for (let z = INICIO; z < FIN; z++) for (let x = INICIO; x < FIN; x++) if (!m.get(x, y, z)) for (const [a, b, d] of SEIS) if (b !== -1 && m.liquido(x + a, y + b, z + d)) throw Error(`se inunda en ${[x, y, z]}, semilla ${s}`);
      expect(m.liquidos.size, `semilla ${s}`).toBeLessThan(40000);
    }
  });
  it('tiene arrecife, bosque de algas, fosa, cofres y dónde respirar', () => {
    for (const { s, m, mar } of hechos) {
      const p = `semilla ${s}`, cuenta: Record<string, number> = {};
      for (const c of mar.cofres) { cuenta[c.cual] = (cuenta[c.cual] ?? 0) + 1; expect(m.get(...c.pos), p).toBe(num(COFRE)); }
      expect(cuenta.capitan, p).toBe(1); expect(cuenta.templo, p).toBe(1); expect(cuenta.bodega, p).toBe(2); expect(cuenta.chico, p).toBeGreaterThan(3);
      expect(mar.aires.length, p).toBeGreaterThan(6);
      for (const [x, y, z] of mar.aires) expect(m.get(Math.floor(x), y + 1, Math.floor(z)) === 0 || m.get(Math.floor(x), y, Math.floor(z)) === num(REMOLINO), p).toBe(true);
      for (const b of mar.bocas) expect(m.get(...b), p).toBe(num(BURBUJAS));
      expect(mar.bocas.filter((b) => b[1] < BAJADA).length, `${p}, burbujas en la fosa`).toBeGreaterThan(2);
      const cerca = mar.almejas.filter((q) => q[1] > ARRECIFE && m.get(...q) === num(ALMEJA) && Math.hypot(q[0] - CENTRO, q[2] - CENTRO) < 60).length;
      expect(cerca, `${p}, almejas sin equipo`).toBeGreaterThan(5);
      let arriba = 0, medio = 0, abajo = 0;
      for (let z = INICIO + 12; z < FIN - 12; z++) for (let x = INICIO + 12; x < FIN - 12; x++) { const y = m.techo[m.columna(x, z)]!; if (y >= ARRECIFE) arriba++; else if (y >= BAJADA) medio++; else abajo++; }
      const t = arriba + medio + abajo;
      expect([arriba / t > 0.25, medio / t > 0.15, abajo / t > 0.03], `${p}: ${[arriba, medio, abajo]}`).toEqual([true, true, true]);
    }
  });
  it('desde donde se llega se nada hasta todos los cofres y los lugares con aire', () => {
    for (const { s, m, mar } of hechos) {
      const pies = LLEGADA.map(Math.floor) as Vec3;
      expect([m.get(...pies), m.get(...mas(pies, [0, 1, 0])), m.solido(...mas(pies, [0, -1, 0]))], `semilla ${s}`).toEqual([0, 0, true]);
      const vistos = nadar(m, pies);
      for (const c of mar.cofres) expect(SEIS.some((d) => vistos.has(mas(c.pos, d).join())), `semilla ${s}, ${c.cual} en ${c.pos}`).toBe(true);
      for (const [x, y, z] of mar.aires) expect([0, 1, 2, 3].some((h) => vistos.has([Math.floor(x), y + h, Math.floor(z)].join())), `semilla ${s}, aire en ${[x, y, z]}`).toBe(true);
    }
  });
  it('desde la cúpula hay burbujas cerca, y de ahí a las demás, sin quedarse sin aire', () => {
    for (const { s, mar } of hechos) {
      // Se nada a unos 3 metros por segundo, con 16 segundos de aire.
      const altas = mar.bocas.filter((b) => b[1] > ARRECIFE), vistas = new Set<Vec3>(), cola: Vec3[] = [LLEGADA];
      for (let q = cola.pop(); q; q = cola.pop()) for (const b of altas) if (!vistas.has(b) && Math.hypot(b[0] - q[0], b[1] - q[1], b[2] - q[2]) < 26) { vistas.add(b); cola.push(b); }
      expect(vistas.size, `semilla ${s}`).toBeGreaterThan(15);
    }
  });
  it('en una campana se respira, y afuera se está hondo', () => {
    const { m, mar } = hechos[0]!, [x, y, z] = mar.aires.find((a) => a[1] < 43 && a[0] !== mar.ciudad[0] + 0.5)!;
    expect(inmerso(m, [x, y + 0.2, z])).toBeNull();
    expect(inmerso(m, [x, y - 0.6, z])!.hondo).toBeLessThan(0.6);
    const [a, b, c] = mar.bocas[0]!;
    expect(inmerso(m, [a + 0.5, b + 2, c + 0.5])!.hondo).toBeGreaterThan(8);
  });
  it('nadando se sube por el piso de la cúpula y del templo, y en una campana se respira', () => {
    const quiere = { lateral: 0, avance: 0, salta: true, corre: false }, nada = (m: Mundo, j: Jugador, seg: number, i: Partial<typeof quiere>) => { for (let t = 0; t < seg * 60; t++) j.mover(m, registro, { ...quiere, ...i }, 1 / 60); };
    for (const { s, m, mar } of hechos) {
      // Desde la boca hacia el medio de la cúpula; en el templo, hacia un costado.
      for (const [x, y, z, yaw, piso] of [[CENTRO + 6.5, 41, CENTRO + 0.5, -Math.PI / 2, 45], [mar.ciudad[0] + 0.5, mar.ciudad[1] + 5, mar.ciudad[2] + 0.5, Math.PI / 2, mar.ciudad[1] + 9]] as const) {
        const j = new Jugador();
        j.pos = [x, y, z]; j.yaw = yaw;
        nada(m, j, 5, {}); nada(m, j, 1.5, { avance: 1 }); nada(m, j, 1, { salta: false });
        expect([j.sumergido, j.enSuelo, Math.round(j.pos[1])], `semilla ${s}, desde ${[x, y, z]}`).toEqual([false, true, piso]);
      }
      const [a, b, c] = mar.aires.at(-1)!, j = new Jugador();
      j.pos = [a, b - 2, c];
      nada(m, j, 4, {});
      expect(j.sumergido, `semilla ${s}, campana`).toBe(false);
    }
  });
  it('si se rompe la pared de una campana se moja, pero el mundo no se vacía ni se desborda', () => {
    const x = generarDimension(registro, 5, dim), m = x.mundo;
    m.indexar();
    const c = new Corriente(m, registro.liquidos, num, (...q) => m.cambiar(...q)), a = (x.datos.mar as Mar).aires[2]!, p: Vec3 = [Math.floor(a[0]) + 3, a[1] + 1, Math.floor(a[2])];
    let q = p;
    while (!m.solido(...q)) q = mas(q, [1, 0, 0]);
    m.cambiar(...q, 0);
    for (let k = 0; k < 400; k++) c.actualizar(1);
    expect(m.liquido(...q)).toBeDefined();
    expect(m.cambios.size).toBeLessThan(200);
    expect(c.quieta).toBe(true);
  });
  it('los animales aparecen en agua, cada uno en su franja', () => {
    const { m } = hechos[0]!;
    let van = 0;
    for (let k = 0; k < 60; k++) { const p = algunLugar(m, LLEGADA, [ARRECIFE, 52]); if (!p) continue; van++; expect(m.liquido(...(p.map(Math.floor) as Vec3))).toBeDefined(); }
    expect(van).toBeGreaterThan(40);
  });
});

describe('el remolino', () => {
  const p: Partes = { brocal: num(MAREA), pozo: num(REMOLINO), sirve: (l) => l.id === AGUA };
  it('se arma con 12 piedras y agua; la lava no sirve', () => {
    const m = new Grilla(registro), a = { base: [80, 20, 80] as Vec3 };
    for (let z = 76; z < 88; z++) for (let x = 76; x < 88; x++) m.poner(x, 19, z, num('base:pizarra'));
    for (const q of brocal(a)) m.poner(...q, p.brocal);
    expect(mirar(m, p, [81, 20, 81])).toMatchObject({ piedras: 0, tapado: false, lava: false });
    m.poner(81, 20, 81, num('liquidos:lava'));
    expect(mirar(m, p, [81, 20, 81])!.tapado).toBe(true);
    m.poner(81, 20, 81, num(AGUA));
    expect(mirar(m, p, [80, 20, 82])).toMatchObject({ base: a.base, piedras: 0, tapado: false, lava: true });
    encender(a, p, (...q) => m.poner(...q));
    expect(hallar(m, p, [82, 20, 80])).toEqual(a);
  });
  it('el de la cúpula está siempre, y al lado hay dónde pararse', () => {
    for (const { s, m } of hechos) {
      expect(hallar(m, p, SALIDA.base), `semilla ${s}`).toEqual(SALIDA);
      for (const c of interior(SALIDA)) expect(m.get(...c)).toBe(p.pozo);
      const { pos } = afuera(m, SALIDA);
      expect([m.solido(...(mas(pos, [0, -1, 0]).map(Math.floor) as Vec3)), m.solido(...(pos.map(Math.floor) as Vec3))]).toEqual([true, false]);
    }
  });
  it('se puede hacer con lo que hay arriba', () => {
    for (const id of [MAREA, 'mar:caracola']) expect(Object.keys(registro.recetas.find((x) => x.da === id)!.pide).some((q) => q.startsWith('mar:')), id).toBe(false);
  });
});

describe('las partidas de cuando era una isla', () => {
  const { mundo: m } = generar(registro, 7), sitios = dondeEstaba(registro, 7), [x, , z] = sitios[0]!.centro;
  it('ya no hay nada del mar en el archipiélago', () => {
    const suyos = new Set(registro.bloques.flatMap((b, i) => (b?.id.startsWith('mar:') ? [i] : [])));
    expect(m.celdas.some((b) => suyos.has(b))).toBe(false);
  });
  it('se sabe dónde estaba, y ahí ahora hay aire', () => {
    expect(sitios.length).toBeGreaterThan(1);
    for (let a = -15; a <= 15; a += 5) for (let c = -15; c <= 15; c += 5) for (let y = 0; y < ALTO; y += 4) expect(m.get(x + a, y, z + c)).toBe(0);
  });
  it('se va el agua suelta y queda lo construido', () => {
    m.indexar();
    const L = num('base:ladrillo');
    m.cambiar(x, 25, z, num(AGUA)); m.cambiar(x + 1, 25, z, num('mar:cofre-abierto')); m.cambiar(x + 2, 25, z, num('mar:coral-cuerno')); m.cambiar(x + 3, 25, z, L);
    m.cambiar(x + 200, 25, z, L);
    limpiar(m, registro, sitios[0]!);
    expect([0, 1, 2, 3].map((k) => m.get(x + k, 25, z))).toEqual([0, 0, 0, L]);
  });
  it('quien estaba nadando ahí vuelve a tierra firme', () => {
    const casa: Vec3 = [CENTRO + 0.5, 0, CENTRO + 0.5], u = { pos: [x + 10.5, 25, z + 0.5] as Vec3, nacer: casa, montura: null, liberar() {} };
    casa[1] = m.cima(CENTRO, CENTRO) + 1;
    despedir({ mundo: m, registro, jugador: u, semilla: 7 } as unknown as Juego, 0);
    expect(u.pos).toEqual(casa);
  });
});

describe('el traje', () => {
  it('cada pieza suma lo suyo, y la reforzada más', () => {
    expect(vestido([])).toEqual({ aire: 0, aletas: 1, lastre: false, casco: 0, luz: null });
    expect(vestido([CASCO]).aire + 16).toBe(90);
    const comun = vestido([CASCO, TANQUE, CINTURON, ALETAS]), buena = vestido([CASCO, TANQUE, CINTURON, ALETAS].map(reforzado));
    expect(buena.aire).toBeGreaterThan(comun.aire);
    expect(buena.aletas).toBeGreaterThan(comun.aletas);
    expect(buena.luz!.radio).toBeGreaterThan(comun.luz!.radio);
    expect([comun.casco, buena.casco, buena.lastre]).toEqual([1, 2, true]);
  });
  it('la presión se nota más abajo, y menos con mejor casco', () => {
    expect([0, 1, 2].map((c) => presionA(20, c as 0))).toEqual([1, 1, 1]);
    expect([0, 1, 2].map((c) => presionA(36, c as 0))).toEqual([1.5, 1, 1]);
    expect([0, 1, 2].map((c) => presionA(52, c as 0))).toEqual([3, 2, 1]);
  });
  it('las burbujas sirven sólo adentro de la columna', () => {
    expect([[5.5, 14, 5.5], [5.5, 9, 5.5], [8, 14, 5.5], [5.5, 18, 5.5]].map((p) => respira([[5, 10, 5]], p as Vec3))).toEqual([true, false, false, false]);
  });
  it('se puede hacer entero con lo que hay arriba de la fosa', () => {
    const pide = [CASCO, TANQUE, CINTURON, ALETAS].flatMap((id) => [id, reforzado(id)]).map((id) => registro.recetas.find((x) => x.da === id)!.pide);
    expect(pide.reduce((n, p) => n + (p['mar:placa'] ?? 0), 0)).toBeLessThanOrEqual(4);
    expect(pide.reduce((n, p) => n + (p['mar:perla'] ?? 0), 0)).toBeLessThanOrEqual(12);
  });
});

describe('la anguila', () => {
  const { m, mar: { fosa } } = hechos[0]!;
  it('no sale de la fosa, y ataca sólo a quien entra', () => {
    const l = new Anguila(m, fosa), [cx, cy, cz] = fosa.centro, presa: Vec3 = [cx + fosa.radio * 0.4, cy + 7, cz];
    let avisa = 0, muerde = 0;
    for (let t = 0; t < 60 * 20; t++) { expect(l.actualizar(1 / 60, null)).toBeNull(); expect(enFosa(fosa, [l.cabeza[0], Math.min(l.cabeza[1], cy + 12), l.cabeza[2]])).toBe(true); }
    for (let t = 0; t < 60 * 40; t++) { const q = l.actualizar(1 / 60, presa); if (q === 'avisa') avisa++; if (q === 'muerde') { muerde++; expect(avisa).toBeGreaterThan(0); } expect(l.cabeza.every(Number.isFinite)).toBe(true); expect(l.cabeza[1]).toBeLessThan(cy + 14); }
    expect(avisa).toBeGreaterThan(4);
    expect(muerde).toBeGreaterThan(0);
  });
  it('se vence', () => { const l = new Anguila(m, fosa); expect(l.golpear(10)).toBe(false); expect(l.golpear(99)).toBe(true); });
});
it('todo el paquete existe con recetas que se pueden hacer', () => {
  for (const id of ['mar:red', 'mar:pecera', 'mar:lampara', 'mar:piedra-rosa', CASCO, reforzado(ALETAS)]) { const x = registro.recetas.find((q) => q.da === id); expect(x, id).toBeDefined(); expect(Object.values(x!.pide).reduce((a, b) => a + b, 0), id).toBeLessThanOrEqual(9); }
  expect(registro.niveles[num('mar:coral-cuerno')]?.def.id).toBe(AGUA);
  expect(registro.niveles[num('mar:coral-cuerno-seco')]).toBeUndefined();
});
