import { describe, expect, it } from 'vitest';
import { Calma } from '../src/motor/calma';
import { nuevo, terminado, velado } from '../src/paquetes/comienzo/reglas';
import { Discretos, QUEDA } from '../src/ui/discreto';

describe('de a una cosa por vez', () => {
  it('dos consejos seguidos no: el segundo queda para la próxima', () => {
    const c = new Calma();
    expect(c.consejo(6000)).toBe(true); expect(c.consejo(6000)).toBe(false);
    c.pasar(20); expect(c.consejo(6000)).toBe(false);
    c.pasar(12); expect(c.consejo(6000)).toBe(true);
  });
  it('un consejo no pisa lo que se está contando, y una respuesta corta no lo frena', () => {
    const c = new Calma(); c.dicho(7000); c.pasar(7); expect(c.hay).toBe(false); c.pasar(7); expect(c.hay).toBe(true);
    c.dicho(2000); expect(c.hay).toBe(true);
  });
  it('en medio de una escena no se enseña nada', () => {
    const c = new Calma(); c.ocupada = true; expect(c.consejo(6000)).toBe(false); c.ocupada = false; expect(c.consejo(6000)).toBe(true); c.limpiar(); expect(c.hay).toBe(true);
  });
});

it('un total se asoma cuando cambia y después se va', () => {
  const d = new Discretos();
  expect(d.ver('cofres', '0/9', 100)).toBe(false); expect(d.proximo(100)).toBe(0);
  expect(d.ver('cofres', '1/9', 200)).toBe(true); expect(d.proximo(200)).toBe(200 + QUEDA);
  expect(d.ver('cofres', '1/9', 100 + QUEDA)).toBe(true); expect(d.ver('cofres', '1/9', 200 + QUEDA)).toBe(false);
});

it('al empezar no se ven la brújula, el clima ni teclas que no sirven, y llegan de a poco', () => {
  const g = nuevo(), ve = (que: string) => !velado(g, que, () => 'Despejado 24°');
  const todo = ['brujula', 'ayuda:mapa', 'ayuda:mochila', 'ayuda:tirar', 'contador:clima'];
  expect(todo.filter(ve)).toEqual([]);
  g.hechos.push('rotura', 'trabar', 'coser'); expect(todo.filter(ve)).toEqual(['brujula', 'ayuda:mapa', 'ayuda:mochila']);
  g.hechos.push('casa'); expect(todo.filter(ve)).toEqual(todo);
  expect(todo.some((q) => velado(terminado(), q, () => ''))).toBe(false);
});
