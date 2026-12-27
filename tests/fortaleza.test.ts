import { describe, expect, it } from 'vitest';
import { generarDimension } from '../src/motor/generador';
import { CENTRO } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { sitio } from '../src/paquetes/brasas/pozo';
import { FIN, INICIO, LAVA } from '../src/paquetes/brasas/terreno';
import { dentro } from '../src/paquetes/estructuras/acertijo';
import { botin } from '../src/paquetes/estructuras/botin';
import { COFRES, type Estructura, GENERADOR, PUERTA, VALVULA } from '../src/paquetes/estructuras/plano';
import { pisada, quitar } from '../src/paquetes/estructuras/trazado';
import { alcanzar } from '../src/paquetes/pueblo/caminos';

const r = crearRegistro(paquetes), n = (id: string) => r.num(id), dim = r.dimensiones.find((d) => d.id === 'brasas')!;
const hechos = [1, 7, 99, 12345].map((s) => { const g = generarDimension(r, s, dim), e = (g.datos.estructuras as Estructura[] | undefined)?.[0]; g.mundo.indexar(); return { s, m: g.mundo, e: e! }; });
const llega = (l: Vec3[], q: Vec3) => l.some((a) => Math.abs(a[1] - q[1]) < 2 && Math.hypot(a[0] - q[0], a[2] - q[2]) < 1.5);

describe('la fortaleza de Las Brasas', () => {
  it('hay una en cada una, lejos de donde se llega y adentro del mundo', () => {
    for (const { s, m, e } of hechos) {
      expect(e, `semilla ${s}`).toBeTruthy();
      expect(e.id).toBe('fortaleza');
      expect(Math.hypot(e.centro[0] - CENTRO, e.centro[2] - CENTRO)).toBeGreaterThan(40);
      for (const [i] of e.antes) { const [x, , z] = m.posicion(i); if (x <= INICIO || z <= INICIO || x >= FIN - 1 || z >= FIN - 1) throw Error(`semilla ${s}: toca el borde`); }
      expect(e.valvulas).toHaveLength(3);
      for (const v of e.valvulas) expect(m.get(...v)).toBe(n(VALVULA));
      for (const c of e.cofres) expect(m.get(...c.pos), `semilla ${s}`).toBe(n(COFRES[c.clase]));
      expect(e.cofres.filter((c) => c.clase === 'tesoro')).toHaveLength(1);
      expect(e.cofres.length).toBeGreaterThan(7);
    }
  });
  it('se llega caminando desde el medio a las válvulas, y al jefe sólo con la puerta abierta', () => {
    for (const { s, m, e } of hechos) {
      const desde = sitio(m, [CENTRO, 24, CENTRO], 26, 16, 44)!, afuera = alcanzar(m, desde, 90000).lugares, p = `semilla ${s}`, tesoro = e.cofres.find((c) => c.clase === 'tesoro')!.pos;
      expect(llega(afuera, e.entrada), `${p}, entrada`).toBe(true);
      e.valvulas.forEach((v, i) => expect(llega(afuera, v), `${p}, válvula ${i}`).toBe(true));
      const adentro = e.cofres.filter((c) => dentro({ desde: [e.jefe.desde[0] - 8, 0, e.jefe.desde[2] - 8], hasta: [e.jefe.hasta[0] + 8, 60, e.jefe.hasta[2] + 8] }, c.pos, 0) && !llega(afuera, c.pos));
      expect(adentro.length, `${p}, bóveda`).toBe(3);
      expect(llega(afuera, e.jefe.pos), `${p}, jefe`).toBe(false);
      for (const c of e.puertas.reto) { expect(m.get(...c)).toBe(n(PUERTA)); m.poner(...c, 0); }
      const fragua = alcanzar(m, desde, 90000).lugares;
      expect([llega(fragua, e.jefe.pos), llega(fragua, tesoro)], p).toEqual([true, false]);
      for (const c of e.puertas.boveda) m.poner(...c, 0);
      const todo = alcanzar(m, desde, 90000).lugares;
      for (const c of e.cofres) expect(llega(todo, c.pos), `${p}, cofre ${c.clase}`).toBe(true);
      for (const c of [...e.puertas.reto, ...e.puertas.boveda]) m.poner(...c, n(PUERTA));
      expect(dentro(e.jefe, [e.jefe.pos[0] + 0.5, e.jefe.pos[1], e.jefe.pos[2] + 0.5], -0.6)).toBe(true);
    }
  });
  it('los generadores no tienen una luz fuerte al lado, y la lava de adentro no se derrama', () => {
    for (const { s, m, e } of hechos) {
      expect(e.generadores).toHaveLength(3);
      for (const { pos } of e.generadores) { expect(m.get(...pos)).toBe(n(GENERADOR)); expect(m.luzFuerte([pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5]), `semilla ${s}`).toBeNull(); }
      let suelta = 0;
      const [cx, , cz] = e.centro;
      for (let z = cz - 19; z <= cz + 19; z++) for (let x = cx - 19; x <= cx + 19; x++) for (let y = LAVA + 1; y < 45; y++) {
        if (!m.liquido(x, y, z)) continue;
        if (!m.solido(x, y - 1, z)) suelta++;
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!m.solido(x + a, y, z + c) && !m.liquido(x + a, y, z + c)) suelta++;
      }
      expect(suelta, `semilla ${s}`).toBe(0);
    }
  });
  it('si alguien construyó ahí, no aparece y queda la caverna de antes', () => {
    const { m, e } = hechos[0]!, [x, y, z] = e.centro;
    expect(pisada(m, e)).toBe(false);
    m.cambiar(x, y + 30, z, n('base:tabla'));
    expect(pisada(m, e)).toBe(true);
    quitar(m, e);
    for (const [i, b] of e.antes) if (!m.cambios.has(i)) expect(m.celdas[i]).toBe(b);
  });
  it('un pozo no cae adentro', () => {
    const { m, e } = hechos[1]!, [x, y, z] = e.centro, lejos = (p: Vec3) => Math.max(Math.abs(p[0] + 1 - x), Math.abs(p[2] + 1 - z));
    expect(lejos(sitio(m, [x, y, z], 60, 16, 44, (a, c) => Math.max(Math.abs(a + 1 - x), Math.abs(c + 1 - z)) < 25)!)).toBeGreaterThanOrEqual(25);
  });
  it('el tesoro trae el martillo', () => { expect(botin((id) => r.existe(id), 5, 'fortaleza', 0, 'tesoro').map(([id]) => id)).toContain('estructuras:martillo-fragua'); });
});

it('los días cuentan para los jefes de todos lados', () => {
  const { viaja } = r.sistemas.find((s) => s.id === 'estructuras')!, ir = viaja as (a: unknown, b: unknown, p: Vec3) => { dia: number; nueva?: boolean; vueltas: Record<string, { faltan: number }> };
  expect(ir({ dia: 7 }, undefined, [0, 0, 0])).toEqual({ dia: 7, nueva: true });
  const q = ir({ dia: 7 }, { dia: 4, vencidos: ['fortaleza'], vueltas: { fortaleza: { veces: 1, faltan: 5 } } }, [0, 0, 0]);
  expect([q.dia, q.vueltas.fortaleza!.faltan]).toEqual([7, 2]);
  // Lo guardado antes de que se contaran los días queda como estaba.
  expect(ir({}, { vencidos: [], vueltas: { mina: { veces: 1, faltan: 3 } } }, [0, 0, 0]).vueltas.mina!.faltan).toBe(3);
});
