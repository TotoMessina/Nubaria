import { describe, expect, it } from 'vitest';
import { choca } from '../src/motor/fisica';
import { generar } from '../src/motor/generador';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { DibujoBarco, maqueta } from '../src/paquetes/barco/dibujo';
import { ALTO, APURO, CRUCERO, hueco, MEDIO, Nave, orilla } from '../src/paquetes/barco/nave';

const registro = crearRegistro(paquetes), DT = 1 / 60, NADA: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
const isla = () => { const m = new Mundo(registro); for (let x = 60; x < 80; x++) for (let z = 60; z < 80; z++) for (let y = 18; y <= 20; y++) m.poner(x, y, z, 1); return m; };
const abordar = (pos: Vec3, rumbo = 0) => { const n = new Nave(pos, rumbo), j = new Jugador(); j.yaw = rumbo; n.subir(j); return { n, j }; };
const navegar = (m: Mundo, j: Jugador, seg: number, i: Partial<Intencion>) => { for (let k = 0; k < seg * 60; k++) j.mover(m, registro, { ...NADA, ...i }, DT); };

describe('nave', () => {
  it('avanza hacia donde se mira, dobla con A y D y frena sola', () => {
    const m = isla(), { n, j } = abordar([40, 30, 40]);
    navegar(m, j, 5, { avance: 1 });
    expect(n.pos[2]).toBeLessThan(15);
    expect(Math.hypot(...n.vel)).toBeGreaterThan(CRUCERO * 0.95);
    j.yaw = Math.PI / 2;
    navegar(m, j, 4, { avance: 1 });
    expect(n.vel[0]).toBeGreaterThan(CRUCERO * 0.9);
    const y = j.yaw;
    navegar(m, j, 0.5, { lateral: 1 });
    expect(j.yaw).toBeGreaterThan(y + 0.5);
    navegar(m, j, 8, {});
    expect(Math.hypot(...n.vel)).toBeLessThan(0.1);
    expect(j.pos).toEqual(n.puesto);
  });
  it('sube y baja, no pasa del techo ni de la bruma, ni se pierde afuera', () => {
    const m = isla(), { n, j } = abordar([40, 30, 40]);
    navegar(m, j, 15, { salta: true });
    expect(n.pos[1]).toBeLessThanOrEqual(61);
    expect(n.pos[1]).toBeGreaterThan(55);
    navegar(m, j, 25, { agacha: true });
    expect(n.pos[1]).toBe(-3);
    navegar(m, j, 15, { avance: 1, corre: true });
    expect(n.pos[2]).toBeGreaterThanOrEqual(-14);
  });
  it('choca sin meterse en la isla, y el golpe se avisa', () => {
    const m = isla(), { n, j } = abordar([70, 18.5, 100]);
    let peor = 0;
    for (let k = 0; k < 480; k++) { j.mover(m, registro, { ...NADA, avance: 1, corre: true }, DT); expect(choca(m, ...n.pos, MEDIO, ALTO)).toBe(false); peor = Math.max(peor, n.choque); }
    expect(peor).toBeGreaterThan(APURO * 0.7);
    expect(n.pos[2]).toBeGreaterThan(80);
  });
  it('se posa, y recién con otro toque pide bajar', () => {
    const m = isla(), { n, j } = abordar([70, 24, 70]);
    navegar(m, j, 0.2, {});
    navegar(m, j, 4, { agacha: true });
    expect(n.posado).toBe(true);
    expect(n.pideBajar).toBe(false);
    navegar(m, j, 0.2, {});
    navegar(m, j, 0.1, { agacha: true });
    expect(n.pideBajar).toBe(true);
    const p = orilla(m, n.pos)!;
    expect(p[1]).toBe(21);
    expect(choca(m, ...p, 0.3, 1.72)).toBe(false);
    expect(orilla(m, [30, 30, 30])).toBeNull();
  });
  it('sin nadie no se mueve, y el viento lo empuja sólo navegando', () => {
    const m = isla(), { n, j } = abordar([40, 30, 40]);
    j.viento = [6, 0, 0];
    navegar(m, j, 5, {});
    expect(n.pos[0]).toBeGreaterThan(44);
    n.abordo = false;
    for (let k = 0; k < 300; k++) n.esperar(m, DT);
    const antes = [...n.pos];
    for (let k = 0; k < 600; k++) n.esperar(m, DT);
    n.pos.forEach((v, i) => expect(v).toBeCloseTo(antes[i]!, 1));
  });
  it('entra donde se empieza, en mundos de verdad', () => {
    for (const s of [1, 2, 3]) {
      const { mundo } = generar(registro, s), p = hueco(mundo, [80.5, mundo.cima(80, 80) + 1, 80.5], 0);
      expect(p, `semilla ${s}`).not.toBeNull();
      expect(choca(mundo, ...p!, MEDIO, ALTO)).toBe(false);
    }
  });
});

it('el modelo se arma, y en la mano es chico', () => {
  const g = maqueta();
  g.computeBoundingBox();
  const b = g.boundingBox!;
  expect(Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z)).toBeLessThan(0.45);
  const d = new DibujoBarco(), n = new Nave([1, 2, 3], 1);
  for (let k = 0; k < 60; k++) d.actualizar(n, DT, true);
  d.objeto.updateMatrixWorld(true);
  d.objeto.traverse((o) => expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true));
  d.liberar();
});
