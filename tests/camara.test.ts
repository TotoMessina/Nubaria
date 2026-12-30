import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { type Montura, Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { Teclas } from '../src/motor/teclas';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CuerpoEntero, golpear } from '../src/paquetes/camara/cuerpo';
import { nuevo, atuendoDe } from '../src/paquetes/ropa/prendas';
import { vestir } from '../src/paquetes/ropa/figura';
import { ATRAS, despejado, Vista } from '../src/render/vista';

let datos: Record<string, string>;
beforeEach(() => { datos = {}; vi.stubGlobal('localStorage', { getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } }); });
afterEach(() => vi.unstubAllGlobals());

const r = crearRegistro(paquetes), OJOS: Vec3 = [8.5, 11.55, 8.5];
function mundo(): Mundo { const m = new Mundo(r); for (let x = 0; x < 17; x++) for (let z = 0; z < 17; z++) m.poner(x, 9, z, 1); return m; }
const lejos = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function asentar(v: Vista, m: Mundo, yaw = 0, pitch = 0, atras = ATRAS) { let x = v.ubicar(m, OJOS, yaw, pitch, 0.016, atras); for (let i = 0; i < 240; i++) x = v.ubicar(m, OJOS, yaw, pitch, 0.016, atras); return x; }

describe('la cámara de afuera', () => {
  it('de entrada se mira desde los ojos, y la elección se recuerda', () => {
    const v = new Vista(), m = mundo();
    expect(v.ubicar(m, OJOS, 0.7, -0.2, 0.016)).toEqual({ pos: OJOS, yaw: 0.7, pitch: -0.2 }); expect(v.afuera).toBe(false);
    v.cambiar(); expect(new Vista().modo.valor).toBe(1);
    v.cambiar(); v.cambiar(); expect(new Vista().modo.valor).toBe(0);
  });
  it('de atrás queda atrás, mirando para el mismo lado; de frente, al revés', () => {
    const v = new Vista(), m = mundo(); v.cambiar();
    const a = asentar(v, m); expect(v.afuera).toBe(true);
    expect(a.pos[2] - OJOS[2]).toBeCloseTo(ATRAS, 1); expect(a.pos[0]).toBeGreaterThan(OJOS[0]); expect(a.yaw).toBe(0);
    v.cambiar(); const b = asentar(v, m, 0, 0.2);
    expect(b.pos[2]).toBeLessThan(OJOS[2] - 2); expect(b.yaw).toBeCloseTo(Math.PI); expect(b.pitch).toBe(-0.2);
  });
  it('nunca queda adentro de una pared, se mire para donde se mire', () => {
    const m = mundo();
    for (let y = 10; y < 14; y++) for (let k = 5; k <= 11; k++) { m.poner(k, y, 10, 1); m.poner(k, y, 6, 1); m.poner(6, y, k, 1); m.poner(11, y, k, 1); }
    const v = new Vista(); v.cambiar();
    for (let i = 0; i < 400; i++) { const { pos } = v.ubicar(m, OJOS, i * 0.13, Math.sin(i * 0.31) * 1.45, 0.016); expect(m.solido(Math.floor(pos[0]), Math.floor(pos[1]), Math.floor(pos[2])), `${i}: ${pos}`).toBe(false); }
  });
  it('sin lugar vuelve a los ojos, y al salir se aleja de a poco', () => {
    const m = mundo(), v = new Vista(); v.cambiar();
    for (let y = 10; y < 14; y++) for (let x = 6; x < 12; x++) m.poner(x, y, 9, 1);
    expect(asentar(v, m).pos).toEqual(OJOS); expect(v.afuera).toBe(false);
    for (let y = 10; y < 14; y++) for (let x = 6; x < 12; x++) m.poner(x, y, 9, 0);
    const uno = lejos(v.ubicar(m, OJOS, 0, 0, 0.016).pos, OJOS); expect(uno).toBeLessThan(ATRAS / 2); expect(lejos(asentar(v, m).pos, OJOS)).toBeGreaterThan(ATRAS - 0.2);
  });
  it('en un túnel de un bloque de ancho y dos de alto igual se ve de atrás', () => {
    const m = mundo(), v = new Vista(); v.cambiar();
    for (let z = 0; z < 17; z++) for (let y = 10; y < 13; y++) for (const x of [7, 8, 9]) if (x !== 8 || y === 12) m.poner(x, y, z, 1);
    expect(lejos(asentar(v, m, 0, -0.12).pos, OJOS)).toBeGreaterThan(2); expect(v.afuera).toBe(true);
  });
  it('arriba de algo grande se aleja más', () => { const v = new Vista(), m = mundo(); v.cambiar(); expect(lejos(asentar(v, m, 0, 0, 6).pos, OJOS)).toBeGreaterThan(5.8); });
  it('mide el lugar libre', () => { const m = mundo(); m.poner(8, 11, 11, 1); expect(despejado(m, OJOS, [0, 0, 1], 5)).toBeCloseTo(11 - 8.5 - 0.22, 1); expect(despejado(m, OJOS, [0, 0, -1], 5)).toBe(5); });
  it('la mira cae sobre lo que ven los ojos', () => {
    const v = new Vista(), m = mundo(); m.poner(8, 11, 4, 1);
    let p: Vec3 = [0, 0, 0]; for (let i = 0; i < 60; i++) p = v.blanco(m, OJOS, [0, 0, -1], 0.016);
    expect(p[2]).toBeCloseTo(5, 1); expect(p[0]).toBeCloseTo(8.5);
  });
  it('la tecla nueva no le saca la suya a nadie', () => {
    expect(new Teclas().de('camara')).toBe('KeyT');
    datos['nubaria-teclas'] = '{"saltar":"KeyT"}';
    const t = new Teclas(); expect(t.de('saltar')).toBe('KeyT'); expect(t.de('camara')).not.toBe('KeyT'); expect(t.accion(t.de('camara'))).toBe('camara');
  });
  it('anda también donde casi todo duerme', () => { for (const d of r.dimensiones) expect(d.despiertos, d.id).toContain('camara'); });
});

describe('el cuerpo entero', () => {
  const quieto = { golpe: 1, uso: 1, gesto: 'come', va: 1, alza: 0, num: 0 };
  function escena(cambia: (u: Jugador) => void = () => {}, manos = {}) {
    const g = nuevo(), u = new Jugador(), c = new CuerpoEntero(); u.pos = [8.5, 10, 8.5]; u.enSuelo = true; cambia(u);
    const j = { jugador: u, mundo: mundo(), registro: r, cubierto: false, inventario: { escudo: 0 }, render: { manos: { ...quieto, ...manos }, cosa: () => new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1), new THREE.MeshBasicMaterial()) } } as unknown as Juego;
    c.vestir(1, () => vestir(atuendoDe(g), g.aspecto));
    for (let i = 0; i < 90; i++) c.actualizar(j, 0.016);
    c.objeto.updateMatrixWorld(true);
    // Vértice por vértice, con las rodillas dobladas: la caja rápida cuenta también lo que no se dobló.
    const caja = new THREE.Box3(), p = new THREE.Vector3();
    c.objeto.traverseVisible((o) => { if (o instanceof THREE.Mesh) for (let i = 0; i < o.geometry.getAttribute('position').count; i++) caja.expandByPoint(o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld)); });
    return { c, u, j, caja };
  }
  const bien = (b: THREE.Box3) => expect([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite)).toBe(true);
  it('parado, apoya los pies en el piso y tiene la cabeza en los ojos', () => {
    const { caja } = escena(); bien(caja);
    expect(caja.min.y).toBeCloseTo(10, 1); expect(caja.max.y).toBeGreaterThan(11.55); expect(caja.max.y).toBeLessThan(12.1);
  });
  it('agachado baja sin hundirse', () => { const { caja } = escena((u) => { u.agachado = true; }); bien(caja); expect(caja.min.y).toBeGreaterThan(9.85); expect(caja.min.y).toBeLessThan(10.12); });
  it('cada manera de moverse arma un cuerpo entero', () => {
    const montado = (m: Partial<Montura>) => (u: Jugador) => { u.montura = m as Montura; };
    for (const f of [(u: Jugador) => { u.vel = [0, 0, -7]; }, (u: Jugador) => { u.vel = [3, 0, 2]; }, (u: Jugador) => { u.enSuelo = false; u.vel = [0, -8, 0]; }, (u: Jugador) => { u.planeando = true; u.enSuelo = false; }, (u: Jugador) => { u.volando = true; u.vel = [0, 0, -9]; },
      montado({ manos: 'crin', corrido: [0.3, 0.1] }), montado({ manos: 'timon', vira: 0.5, rumbo: 1 }), montado({ postura: 'sentado' }), montado({ postura: 'acostado' }), montado({})]) {
      const { caja } = escena(f); bien(caja); expect(caja.getSize(new THREE.Vector3()).length()).toBeLessThan(4);
    }
  });
  it('con algo en la mano sabe dónde está la punta, y sin nada no', () => {
    const p = escena(() => {}, { num: 1 }).c.punta()!; expect(lejos(p, [8.5, 11, 8.5])).toBeLessThan(1.6); expect(escena().c.punta()).toBeNull();
  });
  it('un golpe sube, baja y termina quieto', () => { expect(golpear(1)).toEqual([0, 0]); expect(golpear(0.31)[0]).toBeGreaterThan(0.95); expect(golpear(0.57)[1]).toBeGreaterThan(0.95); });
  it('la figura se rehace sólo si cambió algo', () => {
    const g = nuevo(), c = new CuerpoEntero(), f = vi.fn(() => vestir(atuendoDe(g), g.aspecto));
    c.vestir(1, f); c.vestir(1, f); expect(f).toHaveBeenCalledTimes(1); c.vestir(2, f); expect(f).toHaveBeenCalledTimes(2); expect(c.objeto.children).toHaveLength(1);
  });
});

it('la línea de pesca sale de la punta de la caña que se ve', async () => {
  const { DibujoPesca } = await import('../src/paquetes/pesca/dibujo'), { Linea } = await import('../src/paquetes/pesca/linea');
  const d = new DibujoPesca(), l = new Linea(), camara = new THREE.PerspectiveCamera(), punta: Vec3 = [3, 4, 5]; l.estado = 'flota';
  const primero = () => { let q: number[] = []; d.objeto.traverse((o) => { if (o instanceof THREE.Line) q = [...(o.geometry.getAttribute('position').array as Float32Array).slice(0, 3)]; }); return q; };
  d.actualizar(l, null, camara, false, 0.016, punta); expect(primero()).toEqual(punta);
  d.actualizar(l, null, camara, false, 0.016); expect(Math.hypot(...primero())).toBeLessThan(1);
});
