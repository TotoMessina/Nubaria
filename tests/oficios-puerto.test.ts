import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Bote, flota } from '../src/paquetes/botes/bote';
import { LABORES, porciones, posible, trabajar, type Cosas, type Faena } from '../src/paquetes/pueblo/economia';
import { alguienNuevo, OFICIOS, type Datos } from '../src/paquetes/pueblo/gente';
import type { Taller } from '../src/paquetes/pueblo/puente';
import { apartado, cargar, cocinar, pendiente, RESERVA, sitio, sobra } from '../src/paquetes/puerto/oficios';
import { BOLSA, LISTAS, Puesto, type Encargo, type Libro } from '../src/paquetes/puerto/trato';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30;
const HARINA = 'molienda:harina', PAPA = 'jardin:papa', NOQUIS = 'cocina:noquis', T = 'base:tabla';
const libro = (...l: [id: string, pide: number][]): Libro => ({ bolsa: BOLSA, encargos: l.map(([id, pide]): Encargo => ({ id, pide, van: 0, enBote: 0, soles: 20, quien: 'Alguien', dias: 3 })) });
const persona = (id: number, oficio: string, puesto: Vec3 | null = null): Datos => ({ ...alguienNuevo([], id, [0, 0, 0], () => 0.3), oficio, puesto });
/** Un canal de (20, 10, 24) a (40, 10, 24), con su laguna. */
const canal = () => {
  const m = new Mundo(registro);
  for (let x = 10; x < 50; x++) for (let z = 10; z < 45; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, n('base:musgo'));
  for (let x = 14; x < 20; x++) for (let z = 21; z < 27; z++) m.poner(x, 10, z, n('liquidos:agua'));
  for (let x = 20; x <= 40; x++) m.poner(x, 10, 24, n('liquidos:canal'));
  m.indexar();
  new Canales(m).asentar();
  return m;
};
const total = (c: Cosas) => Object.values(c).reduce((a, b) => a + b, 0), faena = (f: unknown) => f as Faena;

describe('quien muele y quien cocina', () => {
  it('el molino hace dos harinas de cada trigo', () => {
    const d = persona(1, 'molino'), dep: Cosas = { 'jardin:trigo': 5 };
    for (let k = 0; k < 3; k++) trabajar(d, dep, 80, 999);
    expect(dep).toEqual({ 'jardin:trigo': 1, [HARINA]: 8 });
  });
  it('nadie llega siendo botero, y sin puerto el oficio no existe', () => {
    for (let i = 0; i < 200; i++) expect(alguienNuevo([], i, [0, 0, 0], Math.random).oficio).not.toBe('bote');
    expect(OFICIOS.some((o) => o.id === 'bote' && posible(registro, o.id))).toBe(true);
    expect(posible(crearRegistro(paquetes.filter((p) => p.id === 'base')), 'bote')).toBe(false);
  });
  it('cocina lo encargado con lo que hay, ni uno de más, y después vuelve a lo suyo', () => {
    const d = persona(1, 'cocina'), dep: Cosas = { [HARINA]: 9, [PAPA]: 9 }, l = libro([NOQUIS, 3]);
    let k = 0;
    for (let f; (f = cocinar(l, dep, 1, [])); k++) trabajar(d, dep, 80, 999, '', f);
    expect([k, dep]).toEqual([3, { [HARINA]: 6, [PAPA]: 6, [NOQUIS]: 3 }]);
  });
  it('no cocina la comida guardada, ni lo que ya va en un bote, ni sin ingredientes', () => {
    const dep: Cosas = { [HARINA]: 9, [PAPA]: 4 }, l = libro([NOQUIS, 2]);
    expect(cocinar(l, dep, 2, [])).toBeUndefined();
    expect(cocinar(l, dep, 1, [])).toBeDefined();
    expect(cocinar(l, dep, 1, [new Bote([0, 0, 0], 0, { [NOQUIS]: 2 })])).toBeUndefined();
    expect(cocinar(l, { [HARINA]: 9 }, 0, [])).toBeUndefined();
    expect(cocinar(libro(['cocina:pan', 1]), { [HARINA]: 1 }, 0, [])?.usa).toEqual({ [HARINA]: 1 });
  });
  it('los platos que se encargan se pueden cocinar con cosas del almacén', () => {
    const dep: Cosas = Object.fromEntries(['fauna:huevo', 'pesca:brumina', 'jardin:nabo', 'jardin:baya', 'corral:miel', 'jardin:trigo', PAPA, HARINA].map((id) => [id, 30]));
    for (const id of LISTAS[1]!) expect(cocinar(libro([id, 1]), dep, 1, []), id).toBeDefined();
  });
  it('la reserva alcanza para los días que dice', () => {
    for (const hay of [0, 3, 9, 40]) { const d: Cosas = { [PAPA]: hay, 'pesca:guiso': 1 }, k = sobra(d, PAPA, 3); d[PAPA] = hay - k; if (k) expect(porciones(d)).toBeGreaterThanOrEqual(3 * RESERVA); }
    expect(sobra({ [T]: 7 }, T, 50)).toBe(7);
  });
});

describe('quien lleva los botes', () => {
  const PUESTO: Vec3 = [22, 11, 26];
  it('reconoce si está al lado del mercado, del agua o de nada', () => {
    const m = canal();
    expect([sitio(m, PUESTO, []), sitio(m, PUESTO, [[25, 11, 27]]), sitio(m, [30, 11, 40], [[30, 11, 20]])]).toEqual(['agua', 'mercado', null]);
  });
  it('dice por qué espera', () => {
    const l = libro([HARINA, 9]), d: Cosas = { [HARINA]: 9 }, no = () => 0;
    expect([cargar(l, d, 1, PUESTO, null, [], no), cargar(libro(), d, 1, PUESTO, 'agua', [], no), cargar(l, {}, 1, PUESTO, 'agua', [], no), cargar(l, d, 1, PUESTO, 'agua', [], no)]).toEqual([expect.stringMatching(/lejos del agua/), expect.stringMatching(/ya no queda/), expect.stringMatching(/En el almacén no hay/), expect.stringMatching(/ningún bote/)]);
  });
  it('del almacén al bote, por el canal y al mercado, sin perder nada', () => {
    const m = canal(), b = new Bote([22.5, 10.76, 24.5], 0), dep: Cosas = { [HARINA]: 30, [T]: 5 }, l = libro([HARINA, 20], [T, 4]), p = new Puesto([40, 11, 25]), d = persona(1, 'bote', PUESTO), listos: Encargo[] = [];
    for (let k = 0; k < 90 / DT; k++) {
      const f = cargar(l, dep, 2, PUESTO, 'agua', [b], () => 0);
      if (typeof f !== 'string') trabajar(d, dep, 80, DT, '', f);
      b.esperar(m, DT); p.actualizar(DT, l, [b], listos);
      expect(total(dep) + total(b.carga) + l.encargos.concat(listos).reduce((s, e) => s + e.van, 0)).toBe(35);
    }
    expect([dep, b.carga, listos.map((e) => [e.id, e.enBote])]).toEqual([{ [HARINA]: 10, [T]: 1 }, {}, [[HARINA, 20], [T, 4]]]);
  });
  it('le deja a la cocina lo que va a usar, y sólo si puede cocinar', () => {
    const l = libro([HARINA, 20], [NOQUIS, 2]), b = new Bote([22.5, 10.76, 24.5], 0), usa = (d: Cosas) => { const f = cargar(l, d, 1, PUESTO, 'agua', [b], () => 0, apartado(l, d, 1, [b])); return typeof f === 'string' ? f : f.usa; };
    expect(usa({ [HARINA]: 6, [PAPA]: 9 })).toEqual({ [HARINA]: 4 });
    expect(usa({ [HARINA]: 2, [PAPA]: 9 })).toMatch(/no hay nada/);
    expect(usa({ [HARINA]: 6 })).toEqual({ [HARINA]: 6 });
    expect(usa({ [HARINA]: 2, [PAPA]: 9, [NOQUIS]: 2 })).toEqual({ [HARINA]: 2 });
  });
  it('si alguien se sube al bote justo antes, lo que cargaba vuelve al almacén', () => {
    const b = new Bote([22.5, 10.76, 24.5], 0), dep: Cosas = { [T]: 4 }, f = faena(cargar(libro([T, 4]), dep, 1, PUESTO, 'agua', [b], () => 0));
    b.abordo = true;
    trabajar(persona(1, 'bote', PUESTO), dep, 80, 999, '', f);
    expect([dep, b.carga]).toEqual([{ [T]: 4 }, {}]);
  });
  it('en el juego cambia su puesto por uno que dé al puerto, y ahí entrega y cobra', () => {
    const m = canal(), s = registro.sistemas.find((x) => x.id === 'puerto')!, arca = () => registro.sistemas.find((x) => x.id === 'pueblo')!.guardar!({} as Juego) as { soles: number };
    type F = (j: Juego, t: Taller, d: Datos) => Faena | string | undefined;
    const pueblo = { faena: [] as F[] }, j = { mundo: m, registro, hora: 0.2, visibilidad: 60, datos: { pueblo }, render: { objetos: new THREE.Group() }, jugador: { pos: [40, 11, 33] }, caidos: { lista: new Set(), soltar() {} }, eventos: { emitir() {} }, guardar() {}, avisar() {} } as unknown as Juego;
    m.cambiar(40, 11, 25, n('puerto:mercado'));
    flota.clear();
    s.cargar!(j, { libro: libro([T, 8]), puestos: [] });
    s.iniciar!(j);
    expect(pueblo.faena.length).toBe(1);
    const lejos: Vec3 = [30, 11, 40], alLado: Vec3 = [38, 11, 27], a = persona(1, 'bote', lejos), c = persona(2, 'telar', alLado), dep: Cosas = { [T]: 9 }, t = { g: { gente: [a, c], deposito: dep }, puestos: [lejos, PUESTO, alLado] } as unknown as Taller, antes = arca().soles;
    expect(pueblo.faena[0]!(j, t, a)).toMatch(/puesto mejor/);
    expect([a.puesto, c.puesto]).toEqual([alLado, lejos]);
    trabajar(a, dep, 80, 999, '', faena(pueblo.faena[0]!(j, t, a)));
    expect([dep, arca().soles - antes, pendiente((s.guardar!(j) as { libro: Libro }).libro, T, [])]).toEqual([{ [T]: 1 }, 20, 0]);
    expect(pueblo.faena[0]!(j, t, c)).toBeUndefined();
  });
});

it('la huerta sigue dando la comida de siempre', () => { expect(LABORES.huerta!.hace.flatMap((c) => Object.keys(c))).toEqual(['jardin:baya', 'jardin:nabo', 'jardin:baya']); });
