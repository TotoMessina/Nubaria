import { describe, expect, it } from 'vitest';
import { choca } from '../src/motor/fisica';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { COLORES, DibujoRodado, maqueta } from '../src/paquetes/vehiculos/dibujo';
import { idDe } from '../src/paquetes/vehiculos';
import { CUALES, lugarPara, MODELOS, Rodado, type Cual } from '../src/paquetes/vehiculos/rodado';
import { APURO } from '../src/paquetes/barco/nave';

const registro = crearRegistro(paquetes), NADA: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
/** Una pista llana de x 60 a 80 y z 20 a 100, con el piso en y = 20. */
const pista = () => { const m = new Mundo(registro); for (let x = 60; x < 80; x++) for (let z = 20; z < 100; z++) m.poner(x, 19, z, 1); return m; };
const subir = (cual: Cual, pos: Vec3 = [70, 20, 95], rumbo = 0) => { const v = new Rodado(cual, [...pos], rumbo), j = new Jugador(); v.subir(j); return { v, j }; };
const andar = (m: Mundo, j: Jugador, seg: number, i: Partial<Intencion> = {}, dt = 1 / 60) => { for (let t = 0; t < seg; t += dt) j.mover(m, registro, { ...NADA, ...i }, dt); };

describe('por tierra', () => {
  it('la bicicleta gana a correr y la moto a la bicicleta', () => {
    const llega = (c: Cual) => { const { v, j } = subir(c); andar(pista(), j, 3, { avance: 1, corre: true }); return 95 - v.pos[2]; };
    expect(llega('bicicleta')).toBeGreaterThan(3 * 7.2);
    expect(llega('moto')).toBeGreaterThan(llega('bicicleta') + 5);
  });
  it('sube escalones de un bloque sin saltar, y una pared la frena', () => {
    for (const c of ['bicicleta', 'moto'] as const) {
      const m = pista();
      for (let k = 0; k < 4; k++) for (let x = 60; x < 80; x++) for (let z = 20; z < 80 - k * 2; z++) m.poner(x, 20 + k, z, 1);
      const { v, j } = subir(c);
      andar(m, j, 4, { avance: 1 });
      expect(v.pos[2], c).toBeLessThan(72);
      expect(v.pos[1], c).toBeCloseTo(24, 1);
      for (let x = 60; x < 80; x++) for (let y = 24; y < 28; y++) m.poner(x, y, 40, 1);
      v.choque = 0;
      andar(m, j, 6, { avance: 1, corre: true });
      expect(v.pos[2], c).toBeGreaterThan(41);
      expect(v.choque, c).toBeGreaterThan(4);
      expect(choca(m, ...v.pos, v.modelo.medio, v.modelo.alto)).toBe(false);
    }
  });
  it('no atraviesa nada aunque el juego vaya a saltos', () => {
    const m = pista();
    for (let x = 60; x < 80; x++) for (let y = 20; y < 24; y++) m.poner(x, y, 50, 1);
    const { v, j } = subir('moto');
    andar(m, j, 8, { avance: 1, corre: true }, 0.1);
    expect(v.pos[2]).toBeGreaterThan(51);
  });
  it('agacharse pide bajar; vacía se queda quieta y apoyada', () => {
    const m = pista(), { v, j } = subir('moto');
    andar(m, j, 0.2); expect(v.pideBajar).toBe(false);
    andar(m, j, 0.1, { agacha: true }); expect(v.pideBajar).toBe(true);
    v.va = 10;
    for (let k = 0; k < 300; k++) v.esperar(m, 1 / 60);
    const p = [...v.pos];
    for (let k = 0; k < 60; k++) v.esperar(m, 1 / 60);
    expect(v.pos).toEqual(p);
    expect(v.pos[1]).toBeCloseTo(20, 1);
  });
  it('si se cae de la isla se da por perdida, para devolverla', () => {
    const m = pista(), { v, j } = subir('moto', [70, 20, 25]);
    andar(m, j, 5, { avance: 1 });
    expect(v.perdido).toBe(true);
  });
});

describe('avioneta', () => {
  it('despega en pocos metros, vuela más rápido que el barco y hacia donde se mira', () => {
    const m = pista(), { v, j } = subir('avioneta');
    let desde = 0;
    for (let k = 0; k < 240 && !v.volando; k++) { andar(m, j, 0.016, { avance: 1, salta: true }); desde = 95 - v.pos[2]; }
    expect(v.volando).toBe(true);
    expect(desde).toBeLessThan(8);
    j.pitch = 0.4;
    andar(m, j, 3, { avance: 1, corre: true });
    expect(v.pos[1]).toBeGreaterThan(30);
    expect(v.va).toBeGreaterThan(APURO);
    j.pitch = 0;
    const { yaw } = j;
    j.yaw = yaw + Math.PI / 2;
    andar(m, j, 3, { avance: 1 });
    expect(v.vel[0]).toBeGreaterThan(12);
  });
  it('sin velocidad en el piso no despega, y sin nadie baja sola', () => {
    const m = pista(), { v, j } = subir('avioneta');
    andar(m, j, 2, { salta: true });
    expect(v.volando).toBe(false);
    v.pos[1] = 30;
    for (let k = 0; k < 300; k++) v.esperar(m, 1 / 60);
    expect(v.pos[1]).toBeCloseTo(20, 1);
  });
  it('aterriza y se puede bajar; volando sobre la bruma no se pierde', () => {
    const m = pista(), { v, j } = subir('avioneta', [70, 26, 95]);
    v.volando = true; v.va = 10;
    andar(m, j, 4, { avance: -1, agacha: true });
    expect(v.volando).toBe(false);
    expect(v.enSuelo).toBe(true);
    andar(m, j, 0.1); andar(m, j, 0.1, { agacha: true });
    expect(v.pideBajar).toBe(true);
    const o = subir('avioneta', [20, 10, 200]);
    o.v.volando = true;
    andar(m, o.j, 12, { agacha: true });
    expect(o.v.perdido).toBe(false);
    expect(o.v.pos[1]).toBeGreaterThanOrEqual(-3);
  });
});

it('todas tienen su objeto, su dibujo y un lugar donde apoyarse', () => {
  const m = pista();
  for (const c of CUALES) {
    expect(registro.existe(idDe(c))).toBe(true);
    const p = lugarPara(m, c, [70, 20, 60], 1)!;
    expect(p, c).not.toBeNull();
    expect(choca(m, ...p, MODELOS[c].medio, MODELOS[c].alto)).toBe(false);
    expect(lugarPara(new Mundo(registro), c, [70, 20, 60], 0)).toBeNull();
    const g = maqueta(c)();
    g.computeBoundingSphere();
    expect(g.boundingSphere!.radius).toBeLessThan(0.6);
    for (const { color } of COLORES) { const d = new DibujoRodado(c, color); d.actualizar(new Rodado(c, p, 0), 0.1); expect(Number.isFinite(d.objeto.rotation.z)).toBe(true); d.liberar(); }
  }
  for (let i = 1; i < CUALES.length; i++) expect(MODELOS[CUALES[i]!].precio).toBeGreaterThan(MODELOS[CUALES[i - 1]!].precio);
});
