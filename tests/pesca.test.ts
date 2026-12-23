import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { crearAzar } from '../src/motor/azar';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { LATIDO } from '../src/paquetes/cofres/botin';
import { BRUMINA, CAPTURAS, elegir, FAROLITO, MANTA, SEQUIA } from '../src/paquetes/pesca/captura';
import { DibujoPesca } from '../src/paquetes/pesca/dibujo';
import { BRUMA, Linea, type Suceso } from '../src/paquetes/pesca/linea';

const registro = crearRegistro(paquetes), DT = 1 / 60;
/** Una isla que termina en x = 40, con el suelo en y = 28; se pesca desde el borde, hacia +x. */
const isla = () => { const m = new Mundo(registro); for (let x = 20; x < 40; x++) for (let z = 20; z < 40; z++) for (let y = 24; y < 28; y++) m.poner(x, y, z, 1); return m; };
const BORDE: Vec3 = [39.5, 29.6, 30.5], AFUERA: Vec3 = [1, 0, 0];

/** Pesca una vez; `recoge` decide si mantiene el clic. */
function pescar(semilla: number, fuerza: number, recoge: (l: Linea) => boolean, dt = DT) {
  const m = isla(), l = new Linea(crearAzar(semilla)), s: Suceso[] = [];
  let lucha = 0;
  expect(l.lanzar(m, BORDE, AFUERA)).toBe(true);
  for (let t = 0; t < 90 && l.estado !== 'libre'; t += dt) {
    if (l.estado === 'pica') l.tiron(() => fuerza);
    if (l.estado === 'lucha') lucha += dt;
    const x = l.actualizar(m, BORDE, l.estado === 'lucha' && recoge(l), 1, dt);
    if (x) s.push(x);
  }
  return { s, lucha };
}
const habil = (l: Linea) => !l.tira && l.tension < 0.8;

describe('línea', () => {
  it('cae en la bruma, avisa el pique y si nadie tira vuelve a esperar', () => {
    const m = isla(), l = new Linea(crearAzar(2)), s: Suceso[] = [];
    l.lanzar(m, BORDE, AFUERA);
    for (let k = 0; k < 60 * 25; k++) { const x = l.actualizar(m, BORDE, false, 1, DT); if (x) s.push(x); }
    expect(l.punta[1]).toBe(BRUMA);
    expect(s[0]).toBe('cae');
    expect(s.filter((x) => x === 'pica').length).toBeGreaterThanOrEqual(2);
    expect(s).toContain('escapa');
  });
  it('tirar antes de tiempo la trae vacía', () => {
    const m = isla(), l = new Linea(crearAzar(2));
    l.lanzar(m, BORDE, AFUERA);
    while (l.estado === 'vuela') l.actualizar(m, BORDE, false, 1, DT);
    expect(l.tiron(() => 1)).toBe(false);
    for (let k = 0; k < 120; k++) l.actualizar(m, BORDE, false, 1, DT);
    expect(l.estado).toBe('libre');
  });
  it('no sale contra una pared, ni sirve desde el medio de la isla', () => {
    const m = isla(), l = new Linea(crearAzar(2));
    expect(l.lanzar(m, BORDE, [0, -1, 0])).toBe(false);
    const medio: Vec3 = [25.5, 29.6, 30.5], s: Suceso[] = [];
    l.lanzar(m, medio, AFUERA);
    for (let k = 0; k < 300; k++) { const x = l.actualizar(m, medio, false, 1, DT); if (x) s.push(x); }
    expect(s).toEqual(['erra']);
  });
  it('si quien pesca se va lejos, vuelve sola', () => {
    const m = isla(), l = new Linea(crearAzar(2));
    l.lanzar(m, BORDE, AFUERA);
    while (l.estado === 'vuela') l.actualizar(m, BORDE, false, 1, DT);
    expect(l.actualizar(m, [0, 29, 0], false, 1, DT)).toBe('lejos');
  });
  for (const dt of [1 / 144, DT, 1 / 20]) it(`aflojando cuando tira se saca todo, y en un tiempo razonable (a ${Math.round(1 / dt)} cuadros)`, () => {
    for (const { fuerza, id } of CAPTURAS) for (let n = 1; n <= 12; n++) {
      const { s, lucha } = pescar(n, fuerza, habil, dt);
      expect(s.at(-1), id).toBe('saca');
      expect(lucha, id).toBeLessThan(22);
    }
  });
  it('un pez que pelea corta la línea si no se afloja nunca, y se escapa si no se recoge', () => {
    for (let n = 1; n <= 12; n++) {
      expect(pescar(n, 0.25, () => true).s.at(-1)).toBe('corta');
      expect(pescar(n, 1, () => true).s.at(-1)).toBe('corta');
      expect(pescar(n, 0.25, () => false).s.at(-1)).toBe('escapa');
    }
    expect(pescar(1, 0, () => true).s.at(-1)).toBe('saca'); // lo que no está vivo no pelea
  });
});

describe('capturas', () => {
  const muchas = (noche: boolean, sacadas = new Set<string>()) => {
    const azar = crearAzar(7), n: Record<string, number> = {};
    for (let k = 0; k < 4000; k++) { const c = elegir(registro, noche, 0, sacadas, azar); n[c.clase] = (n[c.clase] ?? 0) + 1; n[c.id] = (n[c.id] ?? 0) + 1; }
    return n;
  };
  it('hay de todo, y el farolito sólo sale de noche', () => {
    const dia = muchas(false), noche = muchas(true);
    for (const c of CAPTURAS) { expect(registro.existe(c.id), c.id).toBe(true); expect(noche[c.id], c.id).toBeGreaterThan(0); }
    expect(dia[FAROLITO]).toBeUndefined();
    expect(dia.pez! / 4000).toBeCloseTo(0.6, 1);
    expect(dia[MANTA]!).toBeLessThan(dia[BRUMINA]! / 2);
  });
  it('el latido sale una sola vez, y tras una mala racha hay tesoro seguro', () => {
    expect(muchas(false, new Set([LATIDO]))[LATIDO]).toBeUndefined();
    const azar = crearAzar(3);
    for (let k = 0; k < 100; k++) expect(elegir(registro, false, SEQUIA, new Set(), azar).clase).toBe('tesoro');
  });
});

it('el dibujo sigue a la línea en todos sus estados sin valores rotos', () => {
  const m = isla(), l = new Linea(crearAzar(4)), d = new DibujoPesca(), c = new THREE.PerspectiveCamera(70, 1.6), vistos = new Set<string>();
  c.position.set(...BORDE);
  l.lanzar(m, BORDE, AFUERA);
  for (let k = 0; k < 60 * 60 && l.estado !== 'libre'; k++) {
    if (l.estado === 'pica' && k % 5 === 0) l.tiron(() => 1);
    l.actualizar(m, BORDE, l.estado === 'lucha' && habil(l), 1, DT);
    d.actualizar(l, CAPTURAS[k % CAPTURAS.length]!, c, k % 2 > 0, DT);
    vistos.add(l.estado);
    d.objeto.updateMatrixWorld(true);
    d.objeto.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error(l.estado); });
  }
  expect([...vistos]).toEqual(['vuela', 'flota', 'pica', 'lucha', 'libre']);
  expect(d.objeto.visible).toBe(false);
});

it('todo lo que se usa desde la mano entra en el cinturón', () => {
  for (const b of registro.bloques) if (b?.enMano) expect(b.colocable, b.id).toBe(true);
});
