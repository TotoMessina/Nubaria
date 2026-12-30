import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { ALA } from '../src/paquetes/ala';

const quieto = { lateral: 0, avance: 0, salta: false, corre: false, agacha: false };
/** Un juego de mentira con lo que mira el paquete. */
function juego(como: { nueva?: boolean; creativo?: boolean; distancia?: number; guardado?: unknown } = {}) {
  const r = crearRegistro(paquetes), s = r.sistemas.find((x) => x.id === 'ala')!, avisos: string[] = [], hechos = new Set<string>(), objetos = new Set<unknown>();
  const j = {
    jugador: new Jugador(), partidaNueva: !!como.nueva, creativo: !!como.creativo, distancia: como.distancia ?? 0, avisar: (t: string) => avisos.push(t), guardar() {}, render: { objetos, vista: { afuera: false } },
    datos: { encargos: { hecho: (id: string) => hechos.has(id) } }, entrada: { salta: false, mapa: { nombre: () => 'Espacio' } },
  } as unknown as Juego;
  if ('guardado' in como) s.cargar?.(j, como.guardado);
  s.iniciar?.(j);
  return { r, s, j, avisos, hechos, usar: () => r.def(r.num(ALA)).enMano!(j, null) };
}

describe('el ala', () => {
  it('una partida nueva empieza sin planear; ponérsela alcanza una vez y se guarda', () => {
    const x = juego({ nueva: true });
    expect(x.j.jugador.alas).toBe(false); expect(x.s.guardar!(x.j)).toBe(false);
    expect(x.usar()).toBe(true); expect(x.j.jugador.alas).toBe(true); expect(x.s.guardar!(x.j)).toBe(true);
    expect(x.usar()).toBe(false);
    expect(juego({ guardado: true }).j.jugador.alas).toBe(true);
    // Volver a abrir la partida sin haberla conseguido no la regala.
    expect(juego({ guardado: false }).j.jugador.alas).toBe(false);
  });
  it('las partidas de antes ya planean, también al pisar por primera vez otro archipiélago, y el modo creativo siempre', () => {
    expect(juego().j.jugador.alas).toBe(true);
    expect(juego({ nueva: true, distancia: 2 }).j.jugador.alas).toBe(true);
    const c = juego({ nueva: true, creativo: true });
    expect(c.j.jugador.alas).toBe(true); expect(c.usar()).toBe(false);
  });
  it('cruzar a otro archipiélago sin ala no la regala', () => { expect(juego({ nueva: true, distancia: 2, guardado: false }).j.jugador.alas).toBe(false); });
  it('el manto de Pipa también sirve', () => {
    const x = juego({ nueva: true });
    x.s.actualizar!(x.j, 0.1); expect(x.j.jugador.alas).toBe(false);
    x.hechos.add('pipa-manto'); x.s.actualizar!(x.j, 0.1);
    expect(x.j.jugador.alas).toBe(true); expect(x.s.guardar!(x.j)).toBe(true);
  });
  it('avisa qué falta sólo si se intenta planear cayendo de alto, y no insiste', () => {
    const x = juego({ nueva: true }), u = x.j.jugador, e = x.j.entrada as { salta: boolean };
    u.vel = [0, -8, 0]; e.salta = true; x.s.actualizar!(x.j, 0.1); expect(x.avisos).toHaveLength(0);
    u.vel = [0, -14, 0]; e.salta = false; x.s.actualizar!(x.j, 0.1); expect(x.avisos).toHaveLength(0);
    e.salta = true; for (let k = 0; k < 20; k++) x.s.actualizar!(x.j, 0.1);
    const { pide } = x.r.recetas.find((q) => q.da === ALA)!;
    expect(x.avisos).toHaveLength(1); expect(x.avisos[0]).toContain(`${pide['base:nubita']} lanas y ${pide['base:tronco']} troncos`);
  });
  it('sin ala se cae, y las columnas de aire no levantan', () => {
    const { r } = juego(), m = new Mundo(r), caer = (alas: boolean, ascenso: number) => {
      const u = new Jugador(); u.alas = alas; u.ascenso = ascenso; u.pos = [60, 50, 60] as Vec3;
      for (let k = 0; k < 60; k++) u.mover(m, r, { ...quieto, salta: true }, 1 / 60);
      return u;
    };
    expect(caer(true, 0).vel[1]).toBeCloseTo(-2.1); expect(caer(true, 6).pos[1]).toBeGreaterThan(50);
    for (const f of [0, 6]) { const u = caer(false, f); expect(u.planeando).toBe(false); expect(u.vel[1]).toBeLessThan(-15); }
  });
  it('en Las Brasas también funciona', () => { for (const d of juego().r.dimensiones) expect(d.despiertos).toContain('ala'); });
});
