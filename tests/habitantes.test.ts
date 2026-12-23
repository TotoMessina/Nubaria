import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { generar } from '../src/motor/generador';
import { choca } from '../src/motor/fisica';
import { Inventario } from '../src/motor/inventario';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Misiones } from '../src/paquetes/habitantes/misiones';
import { personajes } from '../src/paquetes/habitantes/personajes';

const registro = crearRegistro(paquetes), base = generar(registro, 5);
const armar = () => ({ e: { registro, inventario: new Inventario(registro, new Eventos()), mundo: base.mundo, datos: base.datos }, m: new Misiones(registro) });

it('con todo instalado no se pierde ninguna misión, y los ids no se repiten', () => {
  const todas = personajes.flatMap((p) => p.misiones.map((m) => m.id));
  expect(new Misiones(registro).gente.flatMap((p) => p.misiones.map((m) => m.id))).toEqual(todas);
  expect(new Set(todas).size).toBe(todas.length);
});

it('sin un bioma no está su gente ni las misiones que dependen de él', () => {
  const m = new Misiones(crearRegistro(paquetes.filter((p) => p.id !== 'bioma-hongos')));
  expect(m.gente.map((p) => p.id)).toEqual(['tila', 'ormo', 'lirio']);
  expect(m.gente.find((p) => p.id === 'lirio')!.misiones.map((x) => x.id)).toEqual(['lirio-notas']);
});

it('cada personaje tiene lugar para pararse, con piso y luz, en todos los mundos', () => {
  for (const s of [1, 2, 3, 4, 5, 6]) {
    const { mundo, datos } = generar(registro, s), l = datos.habitantes as Record<string, Vec3>;
    mundo.indexar();
    expect(Object.keys(l).sort(), `semilla ${s}`).toEqual(['lirio', 'ormo', 'pipa', 'tila']);
    for (const [x, y, z] of Object.values(l)) {
      expect(choca(mundo, x, y, z, 0.3, 1.6)).toBe(false);
      expect(mundo.solido(Math.floor(x), y - 1, Math.floor(z))).toBe(true);
      expect(mundo.luzFuerte([x, y, z])).not.toBeNull();
    }
    expect(Math.abs(l.tila![2] - 80)).toBeLessThan(10);
  }
});

describe('misiones', () => {
  it('traer: hay que aceptarla, cobra lo justo, paga y pasa a la siguiente', () => {
    const { e, m } = armar(), tila = m.gente[0]!;
    e.inventario.sumar(registro.num('base:tronco'), 8);
    expect(m.entregar(e, tila)).toBeNull();
    m.aceptar(tila);
    expect(m.entregar(e, tila)!.id).toBe('tila-lena');
    expect([e.inventario.cuentaDe('base:tronco'), e.inventario.cuentaDe('base:lampara')]).toEqual([2, 3]);
    expect(m.actual(tila)!.id).toBe('tila-bayas');
    expect(m.entregar(e, tila)).toBeNull();
  });
  it('vencer: sólo cuenta lo que pasa después de aceptarla', () => {
    const { e } = armar(), m = new Misiones(registro, { tila: { hechas: ['tila-lena', 'tila-bayas'], aceptada: null, vencidos: 0 } }), tila = m.gente[0]!;
    m.vencer(); m.vencer();
    m.aceptar(tila);
    m.vencer();
    expect(m.lista(e, tila)).toBe(false);
    m.vencer();
    expect(m.lista(e, tila)).toBe(true);
  });
  it('faros: valen los que ya estaban encendidos', () => {
    const { mundo, datos } = generar(registro, 8), { e, m } = armar(), ormo = m.gente[1]!, en = { ...e, mundo, datos };
    m.aceptar(ormo);
    expect(m.lista(en, ormo)).toBe(false);
    mundo.poner(...(datos.faros as Vec3[])[2]!, registro.num('faros:encendido'));
    expect(m.lista(en, ormo)).toBe(true);
  });
  it('el avance sobrevive a guardar y cargar', () => {
    const { e, m } = armar(), tila = m.gente[0]!;
    m.aceptar(tila);
    const otra = new Misiones(registro, JSON.parse(JSON.stringify(m.datos())));
    expect(otra.aceptada(otra.gente[0]!)).toBe(true);
    e.inventario.sumar(registro.num('base:tronco'), 6);
    otra.entregar(e, otra.gente[0]!);
    expect(otra.hecha('tila-lena')).toBe(true);
  });
});
