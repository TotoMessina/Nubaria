import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { ANCHO, DESDE, HASTA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Lugar, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Bitacora, desvio, idMarca, lugarDe, MAX_MARCAS, punto, rumboA } from '../src/paquetes/mapa/bitacora';
import { buscar, esMenor, grupoDe } from '../src/paquetes/mapa/importancia';
import { fichasDe, hallazgos } from '../src/paquetes/mapa/fichas';
import { pintar } from '../src/paquetes/mapa/terreno';

const registro = crearRegistro(paquetes), fichas = fichasDe(registro);
const lugar = (id: string, pos: Vec3, mas: Partial<Lugar> = {}): Lugar => ({ id, nombre: id, pos, signo: 'punto', color: '#ffffff', ...mas });

describe('lo explorado', () => {
  it('se descubre alrededor, también en los bordes, y se guarda chico', () => {
    const b = new Bitacora();
    b.explorar(80, 80);
    expect([b.conoce(80, 80), b.conoce(100, 80), b.conoce(120, 80), b.conoce(9999, 0)]).toEqual([true, true, false, false]);
    b.explorar(DESDE, HASTA);
    expect(b.conoce(DESDE, HASTA - 1)).toBe(true);
    const texto = JSON.stringify(b.guardar());
    expect(texto.length).toBeLessThan(7500);
    expect(new Bitacora(JSON.parse(texto)).explorado).toEqual(b.explorado);
  });
  it('si el mundo se agranda, lo explorado queda en su lugar', () => {
    // Un mundo de 160 que empezaba en 0, con un solo cuadrito visto: el de (40, 8).
    const bits = new Uint8Array(200);
    bits[(10 + 40 * 2) >> 3]! |= 1 << ((10 + 40 * 2) & 7);
    const b = new Bitacora({ desde: 0, lado: 40, explorado: btoa(String.fromCharCode(...bits)) });
    expect([b.conoce(41, 9), b.explorado.reduce((s, v) => s + v, 0)]).toEqual([true, 1]);
  });
  it('datos vacíos o de menos no rompen nada', () => {
    for (const g of [undefined, {}, { explorado: 'AAAA', lado: 88, desde: DESDE }]) expect(new Bitacora(g).explorado.some(Boolean)).toBe(false);
  });
});

describe('lugares y marcas', () => {
  it('lo propio se ve siempre, lo escondido hay que encontrarlo y queda encontrado', () => {
    const b = new Bitacora(), l = [lugar('mio', [0, 0, 0], { propio: true }), lugar('faro', [80, 30, 80]), lugar('cueva', [82, 10, 80], { cerca: 12 })], ver = (c: Bitacora) => c.conocidos(l).map((x) => x.id);
    expect(ver(b)).toEqual(['mio']);
    b.explorar(80, 80);
    b.acercarse(l, [82, 30, 80]);
    expect(ver(b)).toEqual(['mio', 'faro']);
    b.acercarse(l, [82, 15, 80]);
    expect(ver(new Bitacora(b.guardar()))).toEqual(['mio', 'faro', 'cueva']);
  });
  it('las marcas tienen número propio, tope, y al borrarlas la brújula deja de seguirlas', () => {
    const b = new Bitacora(), m = b.marcar(10.4, -5.6)!;
    expect([m.x, m.z, m.nombre]).toEqual([10, -6, 'Marca 1']);
    const n = b.marcar(1, 1)!;
    b.meta = idMarca(m);
    b.borrar(m);
    expect([b.meta, [...b.marcas], b.marcar(2, 2)!.id]).toEqual([null, [n], 3]);
    while (b.marcar(0, 0));
    expect(b.marcas).toHaveLength(MAX_MARCAS);
  });
  it('el dibujo de una marca y lo que se fijó quedan guardados, y una partida de antes abre igual', () => {
    const b = new Bitacora(), m = b.marcar(5, 5)!;
    m.dibujo = 'cueva';
    b.fijados.add('cueva:1');
    const c = new Bitacora(JSON.parse(JSON.stringify(b.guardar())));
    expect([lugarDe(c.marcas[0]!).signo, esMenor(lugarDe(c.marcas[0]!)), [...c.fijados]]).toEqual(['cueva', false, ['cueva:1']]);
    const vieja = new Bitacora({ marcas: [{ id: 1, nombre: 'Vieja', x: 1, z: 2, color: '#ffffff' }] });
    expect([lugarDe(vieja.marcas[0]!).signo, vieja.fijados.size]).toEqual(['marca', 0]);
  });
  it('separa lo importante de lo que hay de a montones', () => {
    const de = (signo: string, mas: Partial<Lugar> = {}) => esMenor(lugar('x', [0, 0, 0], { signo, ...mas }));
    expect(['cueva', 'cofre', 'animal', 'persona', 'negocio', 'casa', 'corral', 'punto'].map((s) => de(s))).toEqual(Array(8).fill(true));
    expect(['faro', 'pueblo', 'maravilla', 'fortaleza', 'mision', 'mar', 'barco', 'teletransporte'].map((s) => de(s))).toEqual(Array(8).fill(false));
    // Tu casa, tu negocio y quien te espera importan; una mina también, aunque lleve el dibujo de una cueva.
    expect([de('casa', { propio: true }), de('negocio', { propio: true }), de('persona', { propio: true }), de('cueva', { importante: true })]).toEqual([false, false, false, false]);
    expect(grupoDe(lugar('x', [0, 0, 0], { signo: 'cofre' }))).toBe('Ruinas');
  });
  it('el buscador no mira acentos ni mayúsculas, y pone primero lo que empieza así', () => {
    const l = [lugar('Tu casa', [0, 0, 0]), lugar('Faro', [0, 0, 0], { detalle: 'Cerca de la montaña' }), lugar('Montaña Azul', [0, 0, 0]), lugar('La gran montaña', [0, 0, 0])], ver = (t: string) => buscar(l, t).map((x) => x.id);
    expect(ver('MONTANA')).toEqual(['Montaña Azul', 'La gran montaña', 'Faro']);
    expect([ver('azul montaña'), ver('nada'), ver('  ').length]).toEqual([['Montaña Azul'], [], 4]);
  });
  it('la brújula apunta bien', () => {
    expect([[0, -9], [9, 0], [0, 9], [-9, 0], [9, -9]].map(([x, z]) => punto(rumboA([0, 0, 0], [x!, 0, z!])))).toEqual(['norte', 'este', 'sur', 'oeste', 'noreste']);
    expect(desvio(rumboA([0, 0, 0], [9, 0, 0]), 0)).toBeCloseTo(Math.PI / 2);
    expect(desvio(-3, 3)).toBeCloseTo(Math.PI * 2 - 6);
    expect(desvio(0.1, 40 * Math.PI)).toBeCloseTo(0.1);
  });
});

it('el dibujo muestra sólo lo explorado, con el color del suelo', () => {
  const { mundo } = generar(registro, 5), b = new Bitacora(), datos = new Uint8ClampedArray(ANCHO * ANCHO * 4);
  mundo.indexar();
  b.explorar(80, 80);
  pintar(mundo, registro, b, datos);
  const en = (x: number, z: number) => [...datos.slice(mundo.columna(x, z) * 4, mundo.columna(x, z) * 4 + 4)];
  expect([en(80, 80)[3], en(140, 80)[3], en(DESDE, DESDE)[3]]).toEqual([255, 0, 0]);
  expect(en(80, 80).slice(0, 3).some((v) => v > 20)).toBe(true);
});

describe('el cuaderno', () => {
  const { mundo, islas } = generar(registro, 5);
  mundo.indexar();
  const jugar = (objetos: THREE.Object3D[] = [], tiene: string[] = [], creativo = false): Juego => ({
    islas, mundo, creativo, inventario: { cuentaDe: (id: string) => Number(tiene.includes(id)) }, render: { objetos: { children: objetos } }, jugador: { pos: [80, 60, 80], ojos: [80.5, 61.5, 80.5], mirada: [0, 0, -1] },
  }) as unknown as Juego;
  const animal = (id: string, x: number, y: number, z: number) => { const f = fichas.find((k) => k.id === id)!.figura!(); f.position.set(x, y, z); return f; };
  const ids = (j: Juego, ya: string[] = []) => hallazgos(j, fichas, new Set(ya)).map((f) => f.id);

  it('cada animal lleva el nombre de su página, y todas tienen texto', () => {
    for (const f of fichas) {
      expect(f.detalle.length > 10 && f.pista.length > 10, f.id).toBe(true);
      expect(!!f.figura !== !!f.objeto, f.id).toBe(true);
    }
    // La mariposa y el murciélago viajan dentro de otro grupo, que es el que lleva el nombre.
    for (const f of fichas) if (f.figura && !['mariposa', 'murcielago'].includes(f.id)) expect(f.figura().name).toBe(f.id);
    expect(fichas.length).toBeGreaterThan(30);
  });
  it('anota al que se ve de frente y cerca, no al de atrás, al lejano ni al tapado', () => {
    expect(ids(jugar([animal('gallina', 80.5, 61, 75)]))).toEqual(['gallina']);
    expect(ids(jugar([animal('gallina', 80.5, 61, 86)]))).toEqual([]);
    expect(ids(jugar([animal('gallina', 80.5, 61, 50)]))).toEqual([]);
    expect(ids(jugar([animal('gallina', 80.5, 61, 75)]), ['gallina'])).toEqual([]);
    for (let x = 78; x < 84; x++) for (let y = 58; y < 64; y++) mundo.poner(x, y, 78, 1);
    expect(ids(jugar([animal('gallina', 80.5, 61, 75)]))).toEqual([]);
    for (let x = 78; x < 84; x++) for (let y = 58; y < 64; y++) mundo.poner(x, y, 78, 0);
  });
  it('anota lo que se lleva, salvo en modo creativo, y la isla que se pisa', () => {
    expect(ids(jugar([], ['cocina:cazuela', 'jardin:nabo']))).toEqual(['planta:nabo', 'plato:cocina:cazuela']);
    expect(ids(jugar([], ['cocina:cazuela'], true))).toEqual([]);
    const j = jugar(), I = islas.find((i) => i.bioma)!;
    j.jugador.pos = [I.x, I.y + 1, I.z];
    expect(ids(j)).toEqual([`isla:${I.bioma!.id}`]);
  });
});
