import { beforeAll, describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar, generarLejos } from '../src/motor/generador';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { catalejo, flor, medallon, rosa } from '../src/paquetes/misiones/modelos';
import { A_LA_VEZ, aceptar, claveDe, CLASES, dejar, deHoy, DURA, nuevo, proponer, queSigue, RANGOS, rangoDe, terminar, type Clase, type Entorno, type Mision } from '../src/paquetes/misiones/reglas';
import { TEXTOS } from '../src/paquetes/misiones/textos';
import type { Poblado } from '../src/paquetes/vecindad/trazado';

const registro = crearRegistro(paquetes);
let mundos: (Entorno & { s: string })[] = [];
beforeAll(() => {
  mundos = ([[1, 0], [7, 0], [3, 2]] as const).map(([s, l]) => {
    const g = l ? generarLejos(registro, s, l) : generar(registro, s);
    g.mundo.indexar();
    return { s: `${s}/${l}`, mundo: g.mundo, islas: g.islas, datos: g.datos, registro, pueblos: g.datos.vecindad as Poblado[], conocido: () => false };
  });
});
const lejos = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);

describe('las propuestas', () => {
  it('hay de todas las clases, y cada una se puede cumplir', () => {
    for (const e of mundos) {
      const azar = crearAzar(5), vistas = new Map<Clase, number>();
      for (const de of e.pueblos) for (let k = 0; k < 12; k++) {
        const g = nuevo(), m = proponer(e, g, de, azar)!, donde = `${e.s}, ${m.clase} en ${m.pos}`;
        expect(m, `${e.s}, ${de.nombre}`).toBeTruthy();
        vistas.set(m.clase, (vistas.get(m.clase) ?? 0) + 1);
        const [x, y, z] = m.pos.map(Math.floor) as Vec3;
        expect(e.mundo.dentro(x, y, z), donde).toBe(true);
        if (m.clase === 'paquete') { expect(m.a).not.toBe(m.de); expect(e.pueblos.some((p) => claveDe(p) === m.a)).toBe(true); continue; }
        expect(lejos(m.marca, de.centro), donde).toBeGreaterThan(50);
        // Se puede estar parado ahí.
        expect(e.mundo.solido(x, y, z) || e.mundo.solido(x, y + 1, z), donde).toBe(false);
        if (m.clase !== 'explorar') expect(e.mundo.solido(x, y - 1, z), donde).toBe(true);
        if (m.clase === 'perdido') { expect(m.quien!.nombre.length).toBeGreaterThan(1); expect(lejos(m.pos, m.marca)).toBeLessThan(26); }
        if (m.clase !== 'explorar') expect(e.mundo.get(x, y, z), donde).toBe(0);
        if (m.clase === 'cumbre') expect(registro.def(e.mundo.get(x, y - 1, z)).id, donde).toMatch(/pizarra|nieve|musgo|turba|arena|arenisca|ceniza|basalto|pasto|arcilla/);
        if (m.clase === 'cueva') expect(alcanzar(e.mundo, m.marca, 40000).lugares.some((l) => l.join() === [x, y, z].join()), donde).toBe(true);
      }
      const hay = CLASES.filter((c) => (c !== 'explorar' || (e.datos.estructuras as unknown[] | undefined)?.length) && (c !== 'refugio' || (e.datos.refugios as unknown[] | undefined)?.length));
      expect([...vistas.keys()].sort(), e.s).toEqual([...hay].sort());
    }
  });
  it('pagan más cuanto más lejos y más difícil, sin regalar', () => {
    const e = mundos[0]!, azar = crearAzar(9), todas: Mision[] = [];
    for (const de of e.pueblos) for (let k = 0; k < 20; k++) todas.push(proponer(e, nuevo(), de, azar)!);
    for (const m of todas) {
      expect(Number.isInteger(m.soles)).toBe(true);
      expect(m.soles).toBeGreaterThan(8);
      expect(m.soles).toBeLessThan(65);
      for (const id of Object.keys(m.cosas)) expect(registro.existe(id), id).toBe(true);
    }
  });
  it('un pueblo mantiene la suya unos días y no repite lugar', () => {
    const e = mundos[0]!, azar = crearAzar(2), g = nuevo(), de = e.pueblos[0]!, uno = deHoy(e, g, de, azar)!;
    expect(deHoy(e, g, de, azar)).toBe(uno);
    g.dia += DURA;
    const otra = deHoy(e, g, de, azar)!;
    expect(otra).not.toBe(uno);
    const vistos = new Set<string>();
    for (let k = 0; k < 10; k++) {
      const m = deHoy(e, g, de, azar);
      if (!m) { g.dia++; continue; }
      if (m.clase !== 'paquete') { expect(vistos.has(m.marca.join()), m.marca.join()).toBe(false); vistos.add(m.marca.join()); }
      aceptar(g, m); terminar(g, m, 'x', 'y');
      expect(deHoy(e, g, de, azar)).toBeNull();
      g.dia++;
    }
    expect(vistos.size).toBeGreaterThan(3);
  });
});

describe('el curso', () => {
  it('se llevan pocas a la vez, y una dejada no cuenta', () => {
    const e = mundos[0]!, g = nuevo(), azar = crearAzar(4), l = e.pueblos.slice(0, A_LA_VEZ + 1).map((p) => deHoy(e, g, p, azar)!);
    l.slice(0, A_LA_VEZ).forEach((m) => expect(aceptar(g, m)).toBe(true));
    expect(aceptar(g, l[0]!)).toBe(false);
    expect(aceptar(g, l[A_LA_VEZ]!)).toBe(false);
    expect(dejar(g, l[0]!)).toBe(true);
    expect(dejar(g, l[0]!)).toBe(false);
    expect(g.hechas).toBe(0);
    expect(aceptar(g, l[A_LA_VEZ]!)).toBe(true);
    expect(terminar(g, l[1]!, 'Una', 'Las Setas')?.nombre).toBe(RANGOS[0]!.nombre);
    expect(terminar(g, l[1]!, 'Una', 'Las Setas')).toBeNull();
    expect(g).toMatchObject({ hechas: 1, historia: [{ titulo: 'Una', pueblo: 'Las Setas' }] });
  });
  it('se guarda y vuelve igual', () => {
    const e = mundos[1]!, g = nuevo(), azar = crearAzar(8);
    for (const p of e.pueblos.slice(0, 2)) aceptar(g, deHoy(e, g, p, azar)!);
    deHoy(e, g, e.pueblos[2]!, azar);
    expect(JSON.parse(JSON.stringify(g))).toEqual(g);
  });
  it('los rangos van subiendo y sus premios existen', () => {
    expect(rangoDe(0)).toBeUndefined();
    expect(rangoDe(4)?.desde).toBe(3);
    expect(queSigue(3)?.desde).toBe(8);
    expect(queSigue(99)).toBeUndefined();
    expect(RANGOS.map((r) => r.desde)).toEqual([...RANGOS.map((r) => r.desde)].sort((a, b) => a - b));
    for (const { da } of RANGOS) if (da) expect(registro.existe(da)).toBe(true);
  });
  it('al viajar queda lo de cada archipiélago, y lo ganado va con uno', () => {
    const s = registro.sistemas.find((x) => x.id === 'misiones')!, viaja = s.viaja as (a: unknown, b: unknown, p: Vec3) => ReturnType<typeof nuevo>;
    const traido = { ...nuevo(), hechas: 7, historia: [{ titulo: 'a', pueblo: 'b' }], curso: [{} as Mision] };
    expect(viaja(traido, undefined, [0, 0, 0])).toMatchObject({ hechas: 7, curso: [], historia: traido.historia });
    expect(viaja(traido, { ...nuevo(), hechas: 2, dia: 9 }, [0, 0, 0])).toMatchObject({ hechas: 7, dia: 9 });
  });
});

it('los textos y los modelos están completos', () => {
  for (const c of CLASES) for (const f of Object.values(TEXTOS[c])) expect((f as (n: string) => string)('Lara').length).toBeGreaterThan(8);
  for (const g of [flor(), medallon(), catalejo(), rosa()]) { const n = g.getAttribute('position'); expect(n.count).toBeGreaterThan(50); expect(n.count).toBeLessThan(6000); expect([...n.array].every(Number.isFinite)).toBe(true); }
});
