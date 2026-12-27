import { describe, expect, it } from 'vitest';
import { generar, generarLejos } from '../src/motor/generador';
import { ALTO, DESDE, HASTA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { dentro, fase, prender, trabaja } from '../src/paquetes/estructuras/acertijo';
import { botin } from '../src/paquetes/estructuras/botin';
import { COFRES, type Cual, type Estructura, GENERADOR, PUERTA, RADIO } from '../src/paquetes/estructuras/plano';
import { pisada, quitar } from '../src/paquetes/estructuras/trazado';
import { alcanzar } from '../src/paquetes/pueblo/caminos';

const registro = crearRegistro(paquetes), sin = crearRegistro(paquetes);
for (const r of [registro, sin]) r.etapas.splice(0, r.etapas.length, ...r.etapas.filter((e) => e.id !== 'ciudades')); // van después y arreglan el suelo donde se apoyan; las miran sus propias pruebas
sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.id !== 'estructuras' && e.id !== 'granfaro' && e.id !== 'mar')); // el faro y el mar buscan lugar después: sin estructuras caerían en otro lado
const hacer = (r: typeof registro, s: number, l: number) => (l ? generarLejos(r, s, l) : generar(r, s));
const hechos = ([[1, 0], [7, 0], [12345, 0], [9, 3]] as const).map(([s, l]) => { const x = hacer(registro, s, l), viejo = hacer(sin, s, l).mundo; x.mundo.indexar(); return { donde: `semilla ${s}, lejos ${l}`, ...x, viejo, lista: (x.datos.estructuras as Estructura[]) }; });
const TODAS: Cual[] = ['abandonada', 'mazmorra', 'mina', 'templo'];

describe('las estructuras en el mundo', () => {
  it('están las cuatro y son grandes', () => {
    for (const { donde, lista, mundo } of hechos) {
      expect(lista.map((e) => e.id).sort(), donde).toEqual(TODAS);
      for (const e of lista) {
        const hondos = e.cofres.map((c) => e.centro[1] - c.pos[1]);
        expect(Math.max(...hondos), `${donde}, ${e.id}`).toBeGreaterThan(17);
        expect(e.cofres.length, `${donde}, ${e.id}`).toBeGreaterThan(5);
        expect(e.cofres.filter((c) => c.clase === 'tesoro')).toHaveLength(1);
        for (const c of e.cofres) expect(registro.def(mundo.get(...c.pos)).id, `${donde}, ${e.id}`).toBe(COFRES[c.clase]);
        for (const g of e.generadores) expect(registro.def(mundo.get(...g.pos)).id).toBe(GENERADOR);
      }
      expect(lista.find((e) => e.id === 'mazmorra')!.generadores, donde).toHaveLength(3);
    }
  });
  it('sólo ocupan aire: nada de lo que había cambia', () => {
    for (const { donde, mundo, viejo } of hechos) {
      let pisados = 0;
      for (let y = 0; y < ALTO; y++) for (let z = DESDE; z < HASTA; z++) for (let x = DESDE; x < HASTA; x++) { const v = viejo.get(x, y, z); if (v && v !== mundo.get(x, y, z)) pisados++; }
      expect(pisados, donde).toBe(0);
    }
  });
  it('desde la isla vecina se llega caminando a todos los cofres, y se puede volver', () => {
    for (const { donde, mundo: m, lista } of hechos) for (const e of lista) {
      const p = `${donde}, ${e.id}`, cerradas = [...e.puertas.reto, ...e.puertas.boveda];
      // Con las puertas cerradas no se llega al tesoro.
      const llega = (l: Vec3[], q: Vec3) => l.some((a) => Math.abs(a[1] - q[1]) < 2 && Math.hypot(a[0] - q[0], a[2] - q[2]) < 1.5);
      const tesoro = e.cofres.find((c) => c.clase === 'tesoro')!.pos;
      if (cerradas.length) { for (const c of cerradas) expect(registro.def(m.get(...c)).id, p).toBe(PUERTA); expect(llega(alcanzar(m, e.entrada, 60000).lugares, tesoro), p).toBe(false); }
      for (const c of cerradas) m.poner(...c, 0);
      const { lugares } = alcanzar(m, e.entrada, 60000), faltan = e.cofres.filter((c) => !llega(lugares, c.pos)).map((c) => c.pos.map((v, i) => v - e.centro[i]!).join());
      // El cofre detrás de la pared rajada del templo hay que encontrarlo.
      expect(faltan.length, `${p}: ${faltan.join(' / ')}`).toBeLessThanOrEqual(e.id === 'templo' ? 1 : 0);
      for (const g of e.generadores) expect(llega(lugares, g.pos), `${p}, generador`).toBe(true);
      expect(llega(lugares, e.jefe.pos), `${p}, jefe`).toBe(true);
      const suyos = lugares.filter((l) => Math.hypot(l[0] - e.centro[0], l[2] - e.centro[2]) < RADIO && l[1] < e.centro[1] - 3);
      expect(suyos.length, `${p}, tamaño`).toBeGreaterThan(400);
      for (const c of cerradas) m.poner(...c, registro.num(PUERTA));
    }
  });
  it('no regalan demasiados diamantes', () => {
    for (const { donde, lista } of hechos) for (const e of lista) {
      const d = registro.num('supervivencia:mineral-diamante'), n = e.obra.filter(([, b]) => b === d).length;
      expect(n, `${donde}, ${e.id}`).toBeLessThan(15);
    }
  });
});

describe('partidas de antes', () => {
  it('donde había algo hecho no aparece, y queda el aire de siempre', () => {
    const { mundo, viejo, lista } = hechos[1]!, [e, otra] = lista as [Estructura, Estructura], [x, y, z] = e.centro, L = registro.num('base:ladrillo');
    expect(pisada(mundo, e)).toBe(false);
    mundo.cambiar(x, y + 15, z, L);
    expect([pisada(mundo, e), pisada(mundo, otra)]).toEqual([true, false]);
    quitar(mundo, e);
    for (const [i] of e.antes) if (!mundo.cambios.has(i)) expect(mundo.celdas[i]).toBe(viejo.celdas[i]);
    expect(mundo.get(x, y + 15, z)).toBe(L);
    expect(mundo.cambios.size).toBe(1);
  });
});

describe('las reglas', () => {
  it('los pebeteros van en orden', () => { expect([prender(1, 0, 4), prender(3, 1, 4), prender(4, 3, 4)]).toEqual(['bien', 'mal', 'resuelto']); });
  it('un generador para con una lámpara, de lejos o si ya hizo bastantes', () => { expect([trabaja(5, false, 0), trabaja(5, true, 0), trabaja(30, false, 0), trabaja(5, false, 3)]).toEqual([true, false, false, false]); });
  it('la pelea empieza al entrar, no en la puerta', () => {
    const s = { desde: [0, 10, 0] as Vec3, hasta: [9, 14, 9] as Vec3 };
    expect([dentro(s, [5, 10, 5], -0.6), dentro(s, [0.3, 10, 5], -0.6), dentro(s, [-1, 10, 5], 2), dentro(s, [5, 20, 5], 2)]).toEqual([true, false, true, false]);
    for (const { lista } of hechos) for (const e of lista) expect(dentro(e.jefe, [e.jefe.pos[0] + 0.5, e.jefe.pos[1], e.jefe.pos[2] + 0.5], -0.6), e.id).toBe(true);
  });
  it('el jefe pide ayuda dos veces', () => { expect([60, 40, 20, 1].map((v) => fase(v, 60))).toEqual([0, 1, 2, 2]); });
  it('los cofres traen siempre lo mismo y cosas que existen', () => {
    const existe = (id: string) => registro.existe(id);
    for (const c of TODAS) for (const clase of ['comun', 'bueno', 'tesoro'] as const) { const l = botin(existe, 5, c, 2, clase); expect(l).toEqual(botin(existe, 5, c, 2, clase)); expect(l.length, `${c} ${clase}`).toBeGreaterThanOrEqual(3); }
  });
});
