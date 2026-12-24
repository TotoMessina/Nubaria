import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Corriente, regado } from '../src/motor/liquidos';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { BOMBA, Bombas, BOMBEO, CANO, CANOS, conAgua, HONDO, MOLINO, POZO, TOPE, toma, type Guardado } from '../src/paquetes/liquidos/bombas';
import { bomba, cano, chicas, movil, pozo, torre } from '../src/paquetes/liquidos/bombas-dibujo';
import { enterrar } from '../src/paquetes/liquidos/canales';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), MUSGO = n('base:musgo'), CANAL = n('liquidos:canal'), DT = 0.05;
/** Suelo de y = 5 a y = 10, sin una gota de agua. */
const campo = (cambiar?: (m: Mundo) => void) => {
  const m = new Mundo(registro);
  for (let x = 2; x < 60; x++) for (let z = 20; z < 60; z++) for (let y = 5; y <= 10; y++) m.poner(x, y, z, MUSGO);
  cambiar?.(m);
  m.indexar();
  return m;
};
const andar = (m: Mundo, guardado?: Guardado) => {
  const b = new Bombas(m, registro, guardado), k = new Canales(m), c = new Corriente(m, registro.liquidos, n, (x, y, z, q) => m.cambiar(x, y, z, q));
  k.asentar();
  c.despertar();
  return { b, pasar: (seg = 5) => { for (let t = 0; t < seg; t += DT) { b.actualizar(DT); k.actualizar(DT); c.actualizar(DT); } } };
};
const poner = (m: Mundo, id: string, ...p: Vec3) => m.cambiar(...p, n(id));
const fila = (m: Mundo, y: number, a: number, b: number) => { for (let x = a; x <= b; x++) m.cambiar(x, y, 40, CANAL); };
const afuera = (m: Mundo) => [...m.liquidos.keys()].length;

describe('pozo', () => {
  it('da agua sólo con suelo hondo debajo, y no con madera', () => {
    const m = campo();
    poner(m, POZO, 10, 11, 40);
    expect(conAgua(m, registro, [10, 11, 40])).toBe(true);
    m.cambiar(10, 11 - HONDO, 40, 0);
    expect(conAgua(m, registro, [10, 11, 40])).toBe(false);
    m.cambiar(10, 11 - HONDO, 40, n('base:tabla'));
    expect(conAgua(m, registro, [10, 11, 40])).toBe(false);
  });
  it('se vuelve a dibujar cuando se seca', () => {
    const m = campo(), { pasar } = andar(m), def = registro.def(n(POZO));
    poner(m, POZO, 10, 11, 40);
    pasar(1);
    const antes = m.versionSueltos;
    expect(def.variante!(m, [10, 11, 40])).toBe(3);
    m.cambiar(10, 9, 40, 0);
    pasar(1);
    expect(m.versionSueltos).toBeGreaterThan(antes);
    expect(def.variante!(m, [10, 11, 40])).toBe(2);
  });
});

describe('de dónde chupa una bomba', () => {
  const en = (preparar: (m: Mundo) => void) => { const m = campo(); poner(m, BOMBA, 20, 16, 40); preparar(m); return !!toma(m, registro, [20, 16, 40]); };
  const canos = (m: Mundo, hasta: number) => { for (let y = 15; y >= hasta; y--) poner(m, CANO, 20, y, 40); };
  it('de un pozo por caños, y no si falta uno o está seco', () => {
    expect(en((m) => { canos(m, 12); poner(m, POZO, 20, 11, 40); })).toBe(true);
    expect(en((m) => { canos(m, 12); poner(m, POZO, 20, 11, 40); m.cambiar(20, 13, 40, 0); })).toBe(false);
    expect(en((m) => { canos(m, 12); poner(m, POZO, 20, 11, 40); m.cambiar(20, 9, 40, 0); })).toBe(false);
    expect(en((m) => canos(m, 11))).toBe(false);
  });
  it('de una laguna debajo, al lado o en la orilla; no de lava, ni de agua que corre, ni de un canal', () => {
    for (const p of [[20, 10, 40], [21, 11, 40], [21, 10, 40]] as Vec3[]) expect(en((m) => { canos(m, 11); poner(m, 'liquidos:agua', ...p); })).toBe(true);
    expect(en((m) => { canos(m, 11); poner(m, 'liquidos:lava', 20, 10, 40); })).toBe(false);
    expect(en((m) => { canos(m, 11); m.cambiar(20, 10, 40, registro.liquidos.find((l) => l.def.riega)!.corre[2]!); })).toBe(false);
    expect(en((m) => { canos(m, 11); poner(m, 'liquidos:canal', 20, 10, 40); m.cauces.set(m.indice(20, 10, 40), { def: registro.liquidos.find((l) => l.def.riega)!.def, lados: 3, vierte: 0, corre: [1, 0, 0] }); })).toBe(false);
  });
  it('tiene un máximo de caños', () => {
    const m = campo(), y = 12 + CANOS;
    poner(m, POZO, 20, 11, 40);
    for (let k = 12; k < y + 1; k++) poner(m, CANO, 20, k, 40);
    poner(m, BOMBA, 20, y, 40);
    expect(toma(m, registro, [20, y, 40])).not.toBeNull();
    poner(m, CANO, 20, y, 40);
    poner(m, BOMBA, 20, y + 1, 40);
    expect(toma(m, registro, [20, y + 1, 40])).toBeNull();
  });
});

describe('molino de campo', () => {
  /** Pozo, molino encima y un canal en lo alto que termina en el aire. */
  const armar = (m: Mundo) => { poner(m, POZO, 10, 11, 40); poner(m, MOLINO, 10, 12, 40); fila(m, 12, 11, 20); m.cambiar(21, 12, 40, MUSGO); };
  it('llena solo un canal en alto, riega, y no moja nada más', () => {
    const m = campo(), { pasar } = andar(m);
    armar(m);
    pasar();
    expect(m.cauces.size).toBe(10);
    expect(m.cauces.get(m.indice(15, 12, 40))!.corre).toEqual([1, 0, 0]);
    expect(regado(m, [15, 12, 43])).toBe(true);
    expect(afuera(m)).toBe(0);
  });
  it('la punta suelta del canal vuelca, y al sacar el molino se seca todo', () => {
    const m = campo(), { pasar } = andar(m);
    armar(m);
    m.cambiar(21, 12, 40, 0);
    pasar(10);
    expect(m.liquido(21, 12, 40)).toBeTruthy();
    m.cambiar(10, 12, 40, 0);
    pasar(20);
    expect([m.surtidores.size, m.cauces.size, afuera(m)]).toEqual([0, 0, 0]);
  });
  it('se frena si le tapan las aspas o se seca el pozo, y vuelve a andar', () => {
    const m = campo(), { pasar } = andar(m);
    armar(m);
    for (const p of [[10, 14, 40], [11, 15, 40], [10, 8, 40]] as Vec3[]) {
      const habia = m.get(...p);
      pasar(3);
      expect(m.cauces.size).toBe(10);
      m.cambiar(...p, habia ? 0 : MUSGO);
      pasar(3);
      expect(m.cauces.size).toBe(0);
      m.cambiar(...p, habia);
    }
  });
  it('al abrir la partida los canales ya están llenos', () => {
    const m = campo((q) => { q.poner(10, 11, 40, n(POZO)); q.poner(10, 12, 40, n(MOLINO)); for (let x = 11; x <= 20; x++) q.poner(x, 12, 40, CANAL); q.poner(21, 12, 40, MUSGO); });
    andar(m);
    expect(m.cauces.size).toBe(10);
  });
});

describe('bomba de mano', () => {
  const armar = () => { const m = campo(); poner(m, POZO, 10, 11, 40); poner(m, BOMBA, 10, 12, 40); fila(m, 12, 11, 15); m.cambiar(16, 12, 40, MUSGO); return m; };
  it('da agua por un rato y se corta', () => {
    const m = armar(), { b, pasar } = andar(m);
    pasar(2);
    expect(m.cauces.size).toBe(0);
    expect(b.bombear(b.en([10, 12, 40])!)).toBe(BOMBEO);
    pasar(BOMBEO - 5);
    expect(m.cauces.size).toBe(5);
    pasar(8);
    expect(m.cauces.size).toBe(0);
  });
  it('se junta hasta un tope, y se guarda lo que queda', () => {
    const m = armar(), { b, pasar } = andar(m), p = b.en([10, 12, 40])!;
    for (let k = 0; k < 20; k++) b.bombear(p);
    expect(p.resta).toBe(TOPE);
    pasar(10);
    const g = JSON.parse(JSON.stringify(b.guardar())) as Guardado;
    expect(g).toEqual([{ pos: [10, 12, 40], resta: TOPE - 10 }]);
    m.surtidores.clear();
    const otra = andar(m, g);
    expect(otra.b.en([10, 12, 40])!.resta).toBe(TOPE - 10);
    expect(m.cauces.size).toBe(5);
  });
});

it('llenar un balde en el pozo gasta uno solo', () => {
  const m = campo(), VACIO = n('liquidos:balde'), LLENO = n('liquidos:balde-agua');
  poner(m, POZO, 10, 11, 40);
  for (const k of [1, 3]) {
    const inventario = new Inventario(registro, new Eventos()), j = { mundo: m, registro, inventario, jugador: { agachado: false }, avisar() {} } as unknown as Juego;
    inventario.sumar(VACIO, k);
    if (inventario.actual !== VACIO) inventario.poner(inventario.elegido, VACIO);
    expect(registro.def(n(POZO)).alUsar!(j, [10, 11, 40])).toBe(true);
    expect([inventario.cuenta(VACIO), inventario.cuenta(LLENO)]).toEqual([k - 1, 1]);
  }
});

it('un canal pegado a una bomba no se entierra, aunque toque una laguna', () => {
  const m = campo(), puestos: [Vec3, string | null][] = [], j = { mundo: m, registro, creativo: true, jugador: { agachado: false }, render: { particulas: { estallar() {} } }, ponerBloque: (p: Vec3, id: string | null) => { puestos.push([p, id]); } } as unknown as Juego;
  poner(m, 'liquidos:agua', 12, 10, 40);
  poner(m, 'liquidos:canal', 11, 11, 40);
  enterrar(j, [11, 11, 40], 'liquidos:canal');
  expect(puestos).toHaveLength(2);
  puestos.length = 0;
  poner(m, BOMBA, 10, 11, 40);
  enterrar(j, [11, 11, 40], 'liquidos:canal');
  expect(puestos).toHaveLength(0);
});

it('los modelos son livianos y se arman', () => {
  const v = (g: THREE.BufferGeometry) => g.getAttribute('position').count;
  for (const g of [pozo(true, true), pozo(false, false), cano(), bomba(), torre(), movil('aspas'), movil('cabeza'), movil('palanca'), movil('chorro')]) expect(v(g)).toBeLessThan(4000);
  for (const f of Object.values(chicas)) { const g = f(); g.computeBoundingBox(); expect(g.boundingBox!.getSize(new THREE.Vector3()).length()).toBeLessThan(1); }
});
