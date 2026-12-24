import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Canales } from '../src/motor/canales';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { platoCon } from '../src/paquetes/cocina/platos';
import { chicas, cosas, movil, quietas } from '../src/paquetes/molienda/dibujo';
import { BOCA, corriente, FAENAS, faenasDe, Obra, total, TRABA, type Oficio } from '../src/paquetes/molienda/obra';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 30, TRIGO = 'jardin:trigo', HARINA = 'molienda:harina';
const conMaquinas = registro.sistemas.some((s) => s.id === 'maquinas');
/** Piso en y = 10, y un canal sobre x que nace en una fuente; `y` es su altura. */
const campo = (y = 11, agua = true) => {
  const m = new Mundo(registro);
  for (let x = 2; x < 40; x++) for (let z = 20; z < 60; z++) for (let b = 8; b <= 10; b++) m.poner(x, b, z, n('base:musgo'));
  for (const [x, z] of [[9, 40], [10, 39], [10, 41]] as const) m.poner(x, y, z, n('base:pizarra'));
  if (agua) m.poner(10, y, 40, n('liquidos:agua'));
  for (let x = 11; x < 25; x++) m.poner(x, y, 40, n('liquidos:canal'));
  m.poner(25, y, 40, n('base:pizarra'));
  m.indexar();
  new Canales(m).asentar();
  return m;
};
const obra = (oficio: Oficio) => new Obra([20, 11, 41], oficio, faenasDe(oficio, (id) => registro.existe(id)));
const correr = (o: Obra, seg: number, agua = true) => { let k = 0; for (let t = 0; t < seg; t += DT) if (o.actualizar(DT, agua)) k++; return k; };

describe('la rueda', () => {
  it('la mueve un canal a la misma altura o a ras del suelo, y sabe hacia dónde corre', () => {
    expect(corriente(campo(), [20, 11, 41])).toEqual({ lado: 3, hondo: false, hacia: [1, 0, 0] });
    expect(corriente(campo(10), [20, 11, 41])).toEqual({ lado: 3, hondo: true, hacia: [1, 0, 0] });
  });
  it('no la mueven un canal seco, el agua quieta, uno lejos ni uno tapado', () => {
    expect(corriente(campo(11, false), [20, 11, 41])).toBeNull();
    expect(corriente(campo(), [20, 11, 42])).toBeNull();
    const m = campo(11, false);
    m.cambiar(20, 11, 42, n('liquidos:agua'));
    expect(corriente(m, [20, 11, 41])).toBeNull();
    const tapado = campo(10);
    tapado.cambiar(20, 11, 40, n('base:pizarra'));
    expect(corriente(tapado, [20, 11, 41])).toBeNull();
  });
  it('la mueve agua que cae', () => {
    const m = campo(11, false);
    m.cambiar(20, 11, 42, registro.liquidos.find((l) => l.def.riega)!.cae);
    expect(corriente(m, [20, 11, 41])!.lado).toBe(2);
  });
});

describe('el trabajo', () => {
  it('cada trigo da dos harinas, y sin agua se frena sin perder nada', () => {
    const o = obra('molino');
    expect(o.meter(TRIGO, 3)).toBe(3);
    expect(correr(o, 10, false)).toBe(0);
    expect(correr(o, FAENAS.molino[0]!.tarda * 3 + 1)).toBe(3);
    expect([o.entra, o.sale]).toEqual([{}, { [HARINA]: 6 }]);
    expect(o.anda).toBe(false);
  });
  it('sólo acepta lo que usa, con un tope', () => {
    const o = obra('molino');
    expect([o.meter('base:tabla', 5), o.meter(HARINA, 5), o.meter(TRIGO, 500), o.meter(TRIGO, 1)]).toEqual([0, 0, BOCA, 0]);
  });
  it('se traba llena y sigue cuando se vacía', () => {
    const o = obra('molino');
    o.meter(TRIGO, 40);
    correr(o, 200);
    expect([total(o.sale), o.entra[TRIGO]]).toEqual([TRABA, 40 - TRABA / 2]);
    o.sale = {};
    expect(correr(o, 5)).toBe(1);
  });
  it('se guarda y se retoma en el mismo punto', () => {
    const o = obra('molino');
    o.meter(TRIGO, 2);
    correr(o, 5);
    const g = JSON.parse(JSON.stringify(o.guardado)), otra = new Obra(o.pos, 'molino', o.faenas, g);
    expect(otra.guardado).toEqual(o.guardado);
    expect(obra('molino').guardado).toBeNull();
  });
  it('lo lavado no vuelve a entrar: no se puede multiplicar sin fin', () => {
    for (const oficio of ['lavadora', 'molino'] as const) { const l = faenasDe(oficio, () => true), da = l.flatMap((f) => Object.keys(f.da)); expect(l.some((f) => Object.keys(f.pide).some((id) => da.includes(id)))).toBe(false); }
  });
});

/** Un juego de mentira, con lo justo para los sistemas. */
const jugar = (m: Mundo) => {
  const lista = new Set<{ num: number; cantidad: number; pos: number[]; vel: number[]; espera: number }>();
  const j = {
    mundo: m, registro, visibilidad: 60, distancia: 0, render: { objetos: new THREE.Group() }, jugador: { pos: [0, 0, 0], ojos: [0, 1, 0], viento: [0, 0, 0], agachado: false },
    caidos: { lista, soltar: (num: number, cantidad: number, pos: number[], vel: number[], espera = 0) => lista.add({ num, cantidad, pos, vel, espera }) },
  } as unknown as Juego;
  return { j, lista };
};
const sistema = (id: string) => registro.sistemas.find((s) => s.id === id)!;
it('en el mundo trabaja sola, guarda lo suyo y al romperla lo deja en el piso', () => {
  const m = campo(), { j, lista } = jugar(m), s = sistema('molienda'), pos: Vec3 = [20, 11, 41];
  m.cambiar(...pos, n('molienda:molino'));
  s.cargar!(j, [{ pos, entra: { [TRIGO]: 3, 'no:existe': 4 }, sale: {}, avance: 0 }]);
  s.iniciar!(j);
  for (let t = 0; t < 9; t += DT) s.actualizar!(j, DT);
  const g = s.guardar!(j) as { entra: object; sale: object }[];
  expect([g[0]!.entra, g[0]!.sale]).toEqual([{ [TRIGO]: 1 }, { [HARINA]: 4 }]);
  m.cambiar(...pos, 0);
  s.actualizar!(j, DT);
  expect([...lista].map((c) => [registro.def(c.num).id, c.cantidad])).toEqual([[TRIGO, 1], [HARINA, 4]]);
  expect(s.guardar!(j)).toEqual([]);
});
it.skipIf(!conMaquinas)('tolvas arriba y abajo, y del horno sale el doble de lingotes', () => {
  const m = campo(), { j, lista } = jugar(m), s = [sistema('molienda'), sistema('maquinas')], [x, y, z]: Vec3 = [20, 12, 40];
  // El canal pasa a la altura de la lavadora, que está sobre una tolva y un horno.
  const alto = campo(13);
  for (const [a, b, c, id] of [[x, y + 3, z + 1, 'maquinas:tolva'], [x, y + 1, z + 1, 'molienda:lavadora'], [x, y + 2, z + 1, 'maquinas:tolva'], [x, y, z + 1, 'maquinas:tolva'], [x, y - 1, z + 1, 'maquinas:horno']] as const) alto.cambiar(a, b, c, n(id));
  Object.assign(j, { mundo: alto });
  sistema('maquinas').cargar!(j, { cajas: [[`${x},${y - 1},${z + 1}`, { entra: {}, sale: {}, avance: 0, lena: 240 }]] });
  for (const q of s) q.iniciar!(j);
  lista.add({ num: n('maquinas:hierro'), cantidad: 5, pos: [x + 0.5, y + 4.1, z + 1.5], vel: [0, 0, 0], espera: 9 });
  for (let t = 0; t < 90; t += DT) for (const q of s) q.actualizar!(j, DT);
  const lingotes = [...lista].filter((c) => registro.def(c.num).id === 'maquinas:lingote-hierro').reduce((k, c) => k + c.cantidad, 0);
  expect(lingotes).toBe(10);
  expect(s[0]!.guardar!(j)).toEqual([]);
});

it('la harina tiene platos propios y también reemplaza al trigo', () => {
  expect(platoCon([HARINA])!.id).toBe('cocina:pan-campo');
  expect(platoCon([HARINA, 'fauna:huevo'])!.id).toBe('cocina:fideos');
  expect(platoCon([TRIGO, 'corral:miel'])).toBeNull();
  expect(platoCon([HARINA, HARINA])).toBeNull();
});
it('los modelos son livianos', () => {
  const v = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); expect(Array.from(g.getAttribute('position').array).every(Number.isFinite)).toBe(true); return g.getAttribute('position').count; };
  for (const g of [quietas.lavadora(), quietas.molino(), movil('rueda'), movil('muela'), movil('tambor')]) expect(v(g)).toBeLessThan(4000);
  for (const f of [...Object.values(chicas), ...Object.values(cosas)]) { const g = f(); v(g); expect(g.boundingBox!.getSize(new THREE.Vector3()).length()).toBeLessThan(1); }
});
