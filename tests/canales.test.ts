import { describe, expect, it } from 'vitest';
import { Canales, ladosDe, LARGO } from '../src/motor/canales';
import type { Juego } from '../src/motor/juego';
import { Corriente, regado } from '../src/motor/liquidos';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { enterrar } from '../src/paquetes/liquidos/canales';
import { mallarLiquido } from '../src/render/liquidos';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id);
const AGUA = n('liquidos:agua'), CANAL = n('liquidos:canal'), CERRADA = n('liquidos:compuerta'), ABIERTA = n('liquidos:compuerta-abierta'), MUSGO = n('base:musgo');
/** Piso en y = 10 y canales en y = 11, con el agua de una fuente encerrada en (10, 11, 40). */
const campo = () => {
  const m = new Mundo(registro);
  for (let x = 2; x < 150; x++) for (let z = 20; z < 60; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, MUSGO);
  for (const [x, z] of [[9, 40], [10, 39], [10, 41]] as const) m.poner(x, 11, z, n('base:pizarra'));
  m.poner(10, 11, 40, AGUA);
  m.indexar();
  return m;
};
const andar = (m: Mundo) => {
  const k = new Canales(m), c = new Corriente(m, registro.liquidos, n, (x, y, z, b) => m.cambiar(x, y, z, b));
  c.despertar();
  return (seg = 20) => { for (let t = 0; t < seg; t += 0.05) { k.actualizar(0.05); c.actualizar(0.05); } return c; };
};
const fila = (m: Mundo, a: number, b: number, z = 40) => { for (let x = a; x <= b; x++) m.cambiar(x, 11, z, CANAL); };
const hay = (m: Mundo, x: number, z = 40, y = 11) => m.cauces.has(m.indice(x, y, z));
const afuera = (m: Mundo) => [...m.liquidos.keys()].filter((i) => m.liquido(...m.posicion(i))!.clase !== 'fuente').length;

describe('canales', () => {
  it('lleva el agua mucho más lejos que el piso, de a poco, sin perder nada por los costados', () => {
    const m = campo();
    fila(m, 11, 60);
    m.cambiar(61, 11, 40, MUSGO);
    const pasar = andar(m);
    pasar(1);
    expect(hay(m, 12)).toBe(true);
    expect(hay(m, 50)).toBe(false);
    pasar();
    expect(m.cauces.size).toBe(50);
    expect(m.cauces.get(m.indice(30, 11, 40))!.corre).toEqual([1, 0, 0]);
    expect(afuera(m)).toBe(0);
  });
  it('tiene un largo máximo', () => {
    const m = campo();
    fila(m, 11, 140);
    andar(m)();
    expect(m.cauces.size).toBe(LARGO + 1);
  });
  it('dobla y se reparte', () => {
    const m = campo();
    fila(m, 11, 20);
    for (let z = 30; z < 50; z++) if (z !== 40) m.cambiar(20, 11, z, CANAL);
    for (const z of [29, 50]) m.cambiar(20, 11, z, MUSGO);
    andar(m)();
    expect(m.cauces.size).toBe(29);
    expect(ladosDe(m, 20, 11, 40)).toEqual({ lados: 0b1110, vierte: 0 });
    expect(afuera(m)).toBe(0);
  });
  it('la punta suelta la vuelca, y cortado el paso se seca todo', () => {
    const m = campo();
    fila(m, 11, 20);
    const pasar = andar(m);
    pasar();
    expect(m.liquido(21, 11, 40)?.clase).toBe('corre');
    expect(afuera(m)).toBeGreaterThan(20);
    m.cambiar(12, 11, 40, 0);
    pasar();
    expect(hay(m, 13)).toBe(false);
    expect(m.liquido(21, 11, 40)).toBeUndefined();
    m.cambiar(10, 11, 40, 0);
    expect(pasar().quieta).toBe(true);
    expect(m.cauces.size + m.liquidos.size).toBe(0);
  });
  it('lo volcado no vuelve a llenar el canal del que salió', () => {
    const m = campo();
    fila(m, 11, 14);
    for (let z = 41; z < 44; z++) m.cambiar(14, 11, z, CANAL);
    const pasar = andar(m);
    pasar();
    expect(afuera(m)).toBeGreaterThan(0);
    m.cambiar(10, 11, 40, 0);
    pasar(40);
    expect(m.cauces.size + m.liquidos.size).toBe(0);
  });
  it('por el aire cae desde la punta, y lo de abajo lo recoge otro canal', () => {
    const m = campo();
    for (let x = 11; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 5; y <= 10; y++) m.poner(x, y, z, y === 5 ? MUSGO : 0);
    m.indexar();
    fila(m, 11, 15);
    for (let x = 16; x < 25; x++) m.cambiar(x, 6, 40, CANAL);
    m.cambiar(25, 6, 40, MUSGO);
    andar(m)();
    expect(m.liquido(16, 8, 40)?.clase).toBe('cae');
    expect(hay(m, 24, 40, 6)).toBe(true);
    expect([...m.liquidos.keys()].filter((i) => m.posicion(i)[1] === 6)).toEqual([]);
  });
  it('la lava no entra', () => {
    const m = campo();
    m.cambiar(10, 11, 40, n('liquidos:lava'));
    fila(m, 11, 15);
    andar(m)();
    expect(m.cauces.size).toBe(0);
  });
});

describe('compuerta', () => {
  it('cerrada corta, abierta deja pasar', () => {
    const m = campo();
    fila(m, 11, 30);
    m.cambiar(20, 11, 40, CERRADA);
    m.cambiar(31, 11, 40, MUSGO);
    const pasar = andar(m);
    pasar();
    expect([hay(m, 19), hay(m, 20), hay(m, 21)]).toEqual([true, false, false]);
    expect(afuera(m)).toBe(0);
    m.cambiar(20, 11, 40, ABIERTA);
    pasar();
    expect(hay(m, 30)).toBe(true);
    m.cambiar(20, 11, 40, CERRADA);
    pasar();
    expect([hay(m, 19), hay(m, 21)]).toEqual([true, false]);
  });
  it('pegada a una laguna también la frena, y de costado no se une', () => {
    const m = campo();
    m.cambiar(11, 11, 40, CERRADA);
    fila(m, 12, 16);
    m.cambiar(11, 11, 41, CANAL);
    const pasar = andar(m);
    pasar();
    expect(m.cauces.size).toBe(0);
    m.cambiar(11, 11, 40, ABIERTA);
    pasar();
    expect(hay(m, 16)).toBe(true);
    expect(hay(m, 11, 41)).toBe(false);
  });
});

describe('riego y guardado', () => {
  it('riega a cuatro bloques sólo mientras tenga agua', () => {
    const m = campo();
    fila(m, 11, 40);
    m.cambiar(41, 11, 40, MUSGO);
    expect(regado(m, [35, 11, 44])).toBe(false);
    andar(m)();
    expect(regado(m, [35, 11, 44])).toBe(true);
    expect(regado(m, [35, 11, 45])).toBe(false);
  });
  it('al abrir una partida ya está lleno, y dibujarlo cuesta una cara por canal', () => {
    const m = campo();
    fila(m, 11, 40);
    m.indexar();
    new Canales(m).asentar();
    expect(m.cauces.size).toBe(30);
    expect(mallarLiquido(m, [], [...m.cauces.keys()]).indices).toHaveLength(30 * 6);
  });
  it('sigue a ras del suelo al que ya está enterrado, y devuelve la tierra', () => {
    const m = campo(), suelto: string[] = [];
    const j = { mundo: m, registro, jugador: { agachado: true }, creativo: false, soltar: (id: string) => suelto.push(id), render: { particulas: { estallar() {} } }, ponerBloque: (p: [number, number, number], id: string | null) => m.cambiar(...p, id ? n(id) : 0) } as unknown as Juego;
    const poner = (x: number) => { m.cambiar(x, 11, 30, CANAL); enterrar(j, [x, 11, 30], 'liquidos:canal'); };
    poner(30);
    j.jugador.agachado = false;
    poner(31); poner(40);
    expect([30, 31, 40].map((x) => m.get(x, 10, 30) === CANAL)).toEqual([true, true, false]);
    expect(m.get(40, 11, 30)).toBe(CANAL);
    expect(suelto).toHaveLength(2);
  });
  it('las piezas son livianas', () => {
    for (const id of ['liquidos:canal', 'liquidos:canal-piedra', 'liquidos:compuerta', 'liquidos:compuerta-abierta']) {
      const g = registro.def(n(id)).modelo!(), v = g.getAttribute('position').count;
      expect(v, id).toBeLessThan(id.includes('compuerta') ? 2000 : 1000);
      g.computeBoundingBox();
      expect(g.boundingBox!.min.y, id).toBeGreaterThanOrEqual(0);
    }
  });
});
