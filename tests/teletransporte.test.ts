import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import type { Juego } from '../src/motor/juego';
import { paquetes } from '../src/paquetes';
import { TELE } from '../src/paquetes/teletransporte';
import { CARGA, Espera, estorbo, numerar } from '../src/paquetes/teletransporte/red';

const r = crearRegistro(paquetes), n = r.num(TELE), piedra = r.num('base:pizarra'), sis = r.sistemas.find((s) => s.id === 'teletransporte')!;
const A: Vec3 = [20, 20, 20], B: Vec3 = [90, 25, 40], C: Vec3 = [50, 30, 90];

it('cada uno conserva su número aunque se saquen otros', () => {
  const uno = numerar({}, [A, B, C]);
  expect(Object.values(uno)).toEqual([1, 2, 3]);
  expect(numerar(uno, [C, B])).toEqual({ [B.join()]: 2, [C.join()]: 3 });
  expect(numerar(numerar(uno, [C, B]), [A, B, C])[A.join()]).toBe(1);
});
it('hay que quedarse encima, sale una vez, y al llegar hay que bajarse', () => {
  const e = new Espera(), pasar = (p: Vec3 | null, seg: number) => { let v = 0; for (let t = 0; t < seg; t += 0.05) v += Number(e.pasar(p, 0.05)); return v; };
  expect([pasar(A, CARGA / 2), pasar(null, 0.1), pasar(A, CARGA * 0.8)]).toEqual([0, 0, 0]);
  expect(pasar(A, 5)).toBe(1);
  e.llegar(B);
  expect([pasar(B, 5), pasar(null, 0.1), pasar(B, 5)]).toEqual([0, 0, 1]);
});

describe('en el juego', () => {
  const armar = (puestos: Vec3[]) => {
    const m = new Mundo(r), avisos: string[] = [], dichos: Dialogo[] = [];
    for (const p of puestos) { m.poner(p[0], p[1] - 1, p[2], piedra); m.poner(...p, n); }
    m.indexar();
    const j = { mundo: m, registro: r, datos: {}, jugador: { pos: [0, 40, 0], vel: [0, 0, 0], enSuelo: true, montura: null }, avisar: (t: string) => avisos.push(t), hablar: (d: Dialogo) => dichos.push(d), guardar() {}, esBloque: (p: Vec3, id: string) => m.get(...p) === r.num(id), render: { particulas: { estallar() {} } } } as unknown as Juego;
    // Sin los lugares de otros paquetes, que necesitan un mundo entero.
    sis.cargar!(j, null); sis.iniciar!(j);
    const pararse = (p: Vec3, seg = 2) => { j.jugador.pos = [0, 40, 0]; sis.actualizar!(j, 0.05); j.jugador.pos = [p[0] + 0.5, p[1], p[2] + 0.5]; for (let t = 0; t < seg; t += 0.05) sis.actualizar!(j, 0.05); return j.jugador.pos.map(Math.floor); };
    return { j, m, avisos, dichos, pararse };
  };
  it('con dos, va y vuelve', () => {
    const { pararse } = armar([A, B]);
    expect(pararse(A, 0.5)).toEqual(A);
    expect(pararse(A)).toEqual(B);
    expect(pararse(B)).toEqual(A);
  });
  it('al llegar no vuelve solo, aunque caiga un poco', () => {
    const { j, pararse } = armar([A, B]);
    pararse(A, CARGA + 0.05);
    expect(j.jugador.pos.map(Math.floor)).toEqual(B);
    j.jugador.enSuelo = false; sis.actualizar!(j, 0.05); j.jugador.enSuelo = true;
    for (let t = 0; t < 6; t += 0.05) sis.actualizar!(j, 0.05);
    expect(j.jugador.pos.map(Math.floor)).toEqual(B);
  });
  it('solo, tapado o sin piso, avisa y no mueve', () => {
    const uno = armar([A]);
    expect(uno.pararse(A)).toEqual(A); expect(uno.avisos[0]).toMatch(/Falta el otro/);
    const { m, avisos, pararse } = armar([A, B]);
    m.poner(B[0], B[1] + 1, B[2], piedra);
    expect(estorbo(m, B)).toBe('tapado'); expect(pararse(A)).toEqual(A); expect(avisos.at(-1)).toMatch(/tapado/);
    m.poner(B[0], B[1] + 1, B[2], 0); m.poner(B[0], B[1] - 1, B[2], 0);
    expect(pararse(A)).toEqual(A); expect(avisos.at(-1)).toMatch(/piso/);
  });
  it('con más de dos, se elige', () => {
    const lugares = r.lugares.splice(0);
    const { j, dichos, pararse } = armar([A, B, C]);
    expect(pararse(A)).toEqual(A);
    expect(dichos).toHaveLength(1);
    expect(dichos[0]!.opciones).toHaveLength(3);
    dichos[0]!.opciones[2]!.accion!();
    expect([B, C]).toContainEqual(j.jugador.pos.map(Math.floor));
    r.lugares.push(...lugares);
  });
});
