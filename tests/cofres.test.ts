import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { botin, ENGRANAJE, LATIDO } from '../src/paquetes/cofres/botin';
import { ANTIGUO, ANTIGUOS, CERRADO, retirar, type Ruina } from '../src/paquetes/cofres/ruinas';

// Las cuevas, los pueblos vecinos y el agua se hacen después de las ruinas y tienen sus propias pruebas.
const conCofres = paquetes.filter((p) => !['granja', 'cuevas', 'vecindad', 'leyendas', 'liquidos', 'brasas', 'mar', 'horizonte', 'confines', 'supervivencia', 'estructuras', 'dragon'].includes(p.id)), registro = crearRegistro(conCofres), SEMILLAS = [1, 2, 3, 99, 12345];
const sinCofres = crearRegistro(conCofres.filter((p) => !['cofres', 'gancho', 'barco'].includes(p.id)));
const armar = (s: number) => { const g = generar(registro, s); return { ...g, ruinas: g.datos.ruinas as Ruina[] }; };

describe('ruinas', () => {
  it('hay varias en cada mundo, con su cofre puesto y dos antiguos', () => {
    for (const s of SEMILLAS) {
      const { mundo, ruinas } = armar(s);
      expect(ruinas.length, `semilla ${s}`).toBeGreaterThanOrEqual(8);
      expect(ruinas.filter((c) => c.antiguo)).toHaveLength(ANTIGUOS);
      for (const c of ruinas) {
        expect(mundo.get(...c.cofre)).toBe(registro.num(c.antiguo ? ANTIGUO : CERRADO));
        expect(mundo.solido(c.cofre[0], c.cofre[1] - 1, c.cofre[2])).toBe(true);
      }
    }
  });
  it('se puede llegar caminando desde afuera hasta cada cofre', () => {
    for (const [s, { mundo: m, ruinas }] of SEMILLAS.map((n) => [n, armar(n)] as const)) for (const { cofre: [x, y, z] } of ruinas) {
      const libre = (p: Vec3) => m.solido(p[0], p[1] - 1, p[2]) && !m.solido(...p) && !m.solido(p[0], p[1] + 1, p[2]);
      const cola: Vec3[] = [[x, y, z]], vistos = new Set([cola[0]!.join()]);
      let sale = false;
      for (let p = cola.shift(); p && !sale; p = cola.shift()) {
        sale = Math.max(Math.abs(p[0] - x), Math.abs(p[2] - z)) > 3;
        // Hacia afuera se sube de a un bloque: si se puede salir, no hay forma de quedar encerrado.
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const dy of [1, 0, -1, -2, -3]) {
          const q: Vec3 = [p[0] + dx, p[1] + dy, p[2] + dz];
          if (vistos.has(q.join()) || !libre(q) || (dy > 0 && m.solido(p[0], p[1] + 2, p[2])) || (dy < 0 && [0, 1].some((k) => m.solido(q[0], p![1] + k, q[2])))) continue;
          vistos.add(q.join()); cola.push(q);
        }
      }
      expect(sale, `semilla ${s}, cofre ${[x, y, z]}`).toBe(true);
    }
  });
  it('no tocan faros ni personajes, y sacar el paquete deja el mundo como antes', () => {
    for (const s of SEMILLAS) {
      const { mundo, datos, ruinas } = armar(s), sin = generar(sinCofres, s);
      expect(datos.faros).toEqual(sin.datos.faros);
      expect(datos.habitantes).toEqual(sin.datos.habitantes);
      const antes = new Map(ruinas.flatMap((c) => c.antes)), id = (r: typeof registro, n: number) => r.bloques[n]?.id;
      let malas = 0;
      mundo.celdas.forEach((b, i) => { if (id(registro, antes.get(i) ?? b) !== id(sinCofres, sin.mundo.celdas[i]!)) malas++; });
      expect(malas).toBe(0);
    }
  });
});

it('en una partida vieja, la ruina que cae sobre algo construido se retira entera y no toca lo construido', () => {
  const { mundo, ruinas } = armar(1), [a, b] = ruinas as [Ruina, Ruina], mio: Vec3 = [a.cofre[0], a.cofre[1] + 1, a.cofre[2]], tabla = registro.num('base:tabla');
  mundo.indexar();
  mundo.cambiar(...mio, tabla);
  expect(retirar(mundo, ruinas)).toEqual([a.cofre.join()]);
  expect(mundo.get(...mio)).toBe(tabla);
  for (const [i, num] of a.antes) if (i !== mundo.indice(...mio)) expect(mundo.celdas[i]).toBe(num);
  expect(mundo.get(...b.cofre)).toBe(registro.num(b.antiguo ? ANTIGUO : CERRADO));
});

it('el botín se repite, existe y siempre alcanza para varios respiraderos', () => {
  for (const s of SEMILLAS) {
    const { ruinas } = armar(s), todo = ruinas.map((c, i) => botin(registro, s, i, c.antiguo));
    expect(todo).toEqual(ruinas.map((c, i) => botin(registro, s, i, c.antiguo)));
    for (const cosas of todo) { expect(cosas.length).toBeGreaterThan(1); for (const [id, k] of cosas) { expect(registro.existe(id)).toBe(true); expect(k).toBeGreaterThan(0); } }
    const suma = (id: string) => todo.flat().filter((x) => x[0] === id).reduce((n, x) => n + x[1], 0);
    expect(suma(LATIDO)).toBe(ANTIGUOS);
    expect(suma(ENGRANAJE)).toBeGreaterThan(5);
  }
  const solo = crearRegistro(paquetes.filter((p) => !['granja', 'jardin', 'pesca', 'cocina', 'corral', 'habitantes', 'pueblo', 'companeros', 'vecindad', 'leyendas', 'estilos', 'liquidos', 'brasas', 'mar', 'bioma-prisma', 'bioma-hongos'].includes(p.id)));
  for (let i = 0; i < 20; i++) for (const [id] of botin(solo, 5, i, false)) expect(solo.existe(id)).toBe(true);
});
