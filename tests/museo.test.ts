import { expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { coleccionesDe, COPAS, Museo, TODO } from '../src/paquetes/museo/colecciones';

const r = crearRegistro(paquetes), todas = coleccionesDe(r);
it('todas las colecciones tienen piezas que existen, y su copa', () => {
  expect(todas).toHaveLength(COPAS.length);
  for (const c of todas) { expect(c.piezas.length, c.id).toBeGreaterThan(3); expect(r.existe(`museo:copa-${c.id}`)).toBe(true); }
  expect(todas.find((c) => c.id === 'peces')!.piezas).toHaveLength(5);
  expect(todas.find((c) => c.id === 'pociones')!.piezas).toHaveLength(11);
});
it('cada premio se da una sola vez, aunque se saque y se vuelva a poner', () => {
  const m = new Museo(todas), peces = todas.find((c) => c.id === 'peces')!;
  const t = peces.piezas.map((id) => m.poner(id));
  expect(t.map((x) => x!.gana)).toEqual([[], [], [], [], ['peces']]);
  expect(m.poner(peces.piezas[0]!)).toBeNull();
  m.puestas.delete(peces.piezas[0]!);
  expect(m.poner(peces.piezas[0]!)).toEqual({ nueva: false, gana: [] });
  expect(m.poner('base:tabla')).toBeNull();
});
it('al completar todo da la gran copa, y sobrevive a guardar', () => {
  const m = new Museo(todas), gana = todas.flatMap((c) => c.piezas).flatMap((id) => m.poner(id)?.gana ?? []);
  expect(gana.at(-1)).toBe(TODO);
  expect(gana).toHaveLength(todas.length + 1);
  const otro = new Museo(todas, JSON.parse(JSON.stringify(m.guardar())));
  expect([otro.completas, otro.puestas.size]).toEqual([todas.length, m.puestas.size]);
  expect(new Museo(todas, { puestas: ['no:existe'], vistas: [], premios: [] }).puestas.size).toBe(0);
});
