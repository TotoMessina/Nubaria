import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { generar } from '../src/motor/generador';
import { choca } from '../src/motor/fisica';
import { Inventario } from '../src/motor/inventario';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { ACARICIADO, BURLADO } from '../src/paquetes/criaturas';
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
  expect(m.gente.find((p) => p.id === 'lirio')!.misiones.map((x) => x.id)).toEqual(['lirio-notas', 'lirio-albor']);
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
  it('hazaña: cuenta sólo la que se pidió, y desde que se aceptó', () => {
    const { e } = armar(), m = new Misiones(registro, { lirio: { hechas: ['lirio-notas', 'lirio-cancion'] } }), lirio = m.gente.find((p) => p.id === 'lirio')!;
    m.lograr(ACARICIADO);
    m.aceptar(lirio);
    m.lograr(BURLADO); m.vencer();
    expect(m.lista(e, lirio)).toBe(false);
    m.lograr(ACARICIADO);
    expect(m.entregar(e, lirio)!.id).toBe('lirio-albor');
    expect(e.inventario.cuentaDe('prisma:nucleo')).toBe(3);
  });
  it('quien ya había terminado todo recibe el encargo nuevo', () => {
    const viejas: Record<string, string[]> = { tila: ['tila-lena', 'tila-bayas', 'tila-noche'], ormo: ['ormo-faro', 'ormo-hielo', 'ormo-tres'], pipa: ['pipa-resorte', 'pipa-manto'], lirio: ['lirio-notas', 'lirio-cancion'] };
    const m = new Misiones(registro, Object.fromEntries(Object.entries(viejas).map(([id, hechas]) => [id, { hechas, aceptada: null, vencidos: 2 }])));
    expect(m.gente.map((p) => m.actual(p)?.id)).toEqual(['tila-guiso', 'ormo-topon', 'pipa-farolito', 'lirio-albor']);
  });
  it('sin la pesca ni las criaturas, esos encargos no aparecen', () => {
    const ids = new Misiones(crearRegistro(paquetes.filter((p) => !['pesca', 'cocina', 'criaturas', 'cuevas', 'pueblo', 'companeros', 'vecindad', 'leyendas', 'brasas', 'estilos'].includes(p.id)))).gente.flatMap((p) => p.misiones.map((x) => x.id));
    expect(ids).toHaveLength(personajes.flatMap((p) => p.misiones).length - 5);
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
