import { beforeEach, expect, it } from 'vitest';
import { Caidos } from '../src/motor/caidos';
import { Dotes } from '../src/motor/dotes';
import { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Golpeable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';

const r = crearRegistro(paquetes), n = (id: string) => r.num(id);
let j: { mundo: Mundo; caidos: Caidos; golpeables: Set<Golpeable> }, nombre: () => string | undefined;
const bicho = (z: number, radio = 0.5): Golpeable => ({ nombre: 'Gallina', radio, centro: (): Vec3 => [50.5, 20.5, z], alGolpear() {} });

/** Sólo lo que hace falta para mirar: parado en (50, 20, 50), hacia -z. */
beforeEach(() => {
  j = Object.assign(Object.create(Juego.prototype) as object, {
    registro: r, mundo: new Mundo(r), caidos: new Caidos(), golpeables: new Set<Golpeable>(), interactuables: new Set(),
    jugador: { ojos: [50.5, 20.5, 50.5], mirada: [0, 0, -1], dotes: new Dotes() },
  }) as unknown as typeof j;
  nombre = () => (j as unknown as Juego).mirado?.nombre;
});

it('dice el bloque que se alcanza, y nada si está lejos', () => {
  expect(nombre()).toBeUndefined();
  j.mundo.poner(50, 20, 40, n('base:tabla'));
  expect(nombre()).toBeUndefined();
  j.mundo.poner(50, 20, 47, n('base:tronco'));
  expect(nombre()).toBe(r.def(n('base:tronco')).nombre);
});
it('reconoce criaturas de lejos, salvo que un bloque las tape o no estén', () => {
  j.golpeables.add(bicho(40));
  expect(nombre()).toBe('Gallina');
  j.mundo.poner(50, 20, 47, n('base:tabla'));
  expect(nombre()).toBe(r.def(n('base:tabla')).nombre);
  j.golpeables.add(bicho(49));
  expect(nombre()).toBe('Gallina');
  j.golpeables.clear(); j.golpeables.add(bicho(49, 0));
  expect(nombre()).toBe(r.def(n('base:tabla')).nombre);
});
it('cuenta lo que está tirado en el piso, y nombra el agua si no hay otra cosa', () => {
  j.caidos.soltar(n('base:tabla'), 3, [50.5, 20.5, 48]);
  expect(nombre()).toBe(`${r.def(n('base:tabla')).nombre} × 3`);
  j.caidos.vaciar();
  const agua = r.bloques.find((b) => b?.liquido)!;
  j.mundo.poner(50, 20, 48, agua.num);
  expect(nombre()).toBe(agua.nombre);
  j.mundo.poner(50, 20, 47, n('base:tronco'));
  expect(nombre()).toBe(r.def(n('base:tronco')).nombre);
});
it('todos los bloques tienen un nombre para mostrar', () => {
  for (const b of r.bloques) if (b) expect(b.nombre.trim(), b.id).not.toBe('');
});
