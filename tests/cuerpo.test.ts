import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Persona, PINTAS } from '../src/paquetes/habitantes/persona';
import { personajes } from '../src/paquetes/habitantes/personajes';
import { cuelga, mano, MEDIO, Molde, talleDe } from '../src/paquetes/habitantes/talle';
import { TRAJES } from '../src/paquetes/poderes/trajes';
import { aspecto } from '../src/paquetes/pueblo/gente';
import { seUne, simplificar } from '../src/render/lejos';

const alguien = (id: number) => aspecto({ id, nombre: `n${id}`, semilla: id * 7919 } as never);
const mallas = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((x) => { if (x instanceof THREE.Mesh) l.push(x); }); return l; };
const pasar = (p: Persona, seg: number, y?: () => void) => { for (let t = 0; t < seg; t += 0.02) { p.animar(0.02, 0, 0, false); y?.(); } };
/** Los puntos de una pieza donde se ven, con la forma que tiene ahora. */
const puntos = (m: THREE.Mesh) => { m.updateWorldMatrix(true, false); return Array.from({ length: m.geometry.getAttribute('position').count }, (_, i) => m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld)); };
const piernas = (p: Persona) => p['piernas'], lugar = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

describe('contextura', () => {
  it('sale de la semilla: siempre igual para la misma persona, y distinta entre la gente', () => {
    const t = Array.from({ length: 30 }, (_, i) => talleDe(alguien(i + 1)));
    expect(talleDe(alguien(4))).toEqual(t[3]);
    expect(new Set(t.map((x) => x.cintura.toFixed(3))).size).toBeGreaterThan(20);
    expect(Math.max(...t.map((x) => x.hombros)) - Math.min(...t.map((x) => x.hombros))).toBeGreaterThan(0.12);
    expect(talleDe({ ...alguien(4), cara: null })).toEqual(MEDIO);
  });
  it('los chicos son más chicos de hombros y con la cabeza más grande que el cuerpo medio', () => {
    const t = talleDe({ ...alguien(4), nino: true });
    expect(t.hombros).toBeLessThan(0.9);
    expect(t.encorva).toBe(0);
  });
  it('el molde deja los pies en el suelo y no rompe la ropa', () => {
    for (let i = 1; i < 12; i++) {
      const m = new Molde(talleDe(alguien(i)));
      expect(m.alto(0)).toBe(0);
      expect(m.alto(0.08)).toBeCloseTo(0.08);
      expect(m.cuello[1]).toBeGreaterThan(1.32);
      expect(m.cuello[1]).toBeLessThan(1.56);
    }
  });
  it.each(personajes.map((p) => [p.id, p] as const))('%s: pisa el suelo, mide lo que tiene que medir y no tiene puntos rotos', (_id, p) => {
    const f = new Persona(p);
    pasar(f, 1);
    for (const m of mallas(f.objeto)) for (const g of [m.geometry.getAttribute('position'), m.geometry.getAttribute('normal'), ...(m.geometry.morphAttributes.position ?? [])]) expect(Array.from(g.array).every(Number.isFinite)).toBe(true);
    const y = piernas(f).flatMap((m) => puntos(m).map((q) => q.y));
    expect(Math.min(...y)).toBeGreaterThan(-0.03);
    expect(Math.min(...y)).toBeLessThan(0.03);
    const alto = new THREE.Box3().setFromObject(f.objeto).max.y;
    expect(alto).toBeGreaterThan(1.6);
    expect(alto).toBeLessThan(1.95);
  });
});

describe('manos y brazos', () => {
  it('la mano cerrada ocupa menos que la abierta, y es liviana', () => {
    const [a, b] = [mano('#c99', 0.2), mano('#c99', 1)].map((g) => { g.computeBoundingBox(); return g; });
    expect(b!.boundingBox!.min.y).toBeGreaterThan(a!.boundingBox!.min.y + 0.02);
    expect(a!.getAttribute('position').count / 3).toBeLessThan(1500);
  });
  it('el farol cuelga derecho, quieto, al andar y al abrazar', () => {
    const f = new Persona(personajes[1]!), derecho = () => { f.objeto.updateMatrixWorld(true); return new THREE.Vector3(0, 1, 0).transformDirection(f['farol'].matrixWorld).y; };
    pasar(f, 2);
    expect(derecho()).toBeGreaterThan(0.97);
    pasar(f, 1, () => f.caminar(0.02, 1.6));
    expect(derecho()).toBeGreaterThan(0.97);
    f.reaccionar('abraza');
    pasar(f, 1, () => f.sentir(0.02));
    expect(derecho()).toBeGreaterThan(0.97);
  });
  it('sin farol, los dos brazos descansan; con algo en la mano, el libre queda estirado', () => {
    const f = new Persona(alguien(3)), g = new Persona(alguien(3)), cosa = new THREE.Object3D();
    f.llevarFarol(false);
    pasar(f, 3);
    expect(f['brazo'].codo.rotation.x).toBeGreaterThan(-1.3);
    g.empunar(cosa);
    pasar(g, 4);
    expect(Math.abs(g['libre'].codo.rotation.x)).toBeLessThan(0.05);
    expect(lugar(cosa).y).toBeLessThan(1);
  });
});

describe('andar', () => {
  it('cualquiera encuentra una pose, y la va cambiando sin romperse', () => {
    for (let i = 1; i < 25; i++) { const f = new Persona(alguien(i)); expect(f['gustos'].every((g) => g >= 0)).toBe(true); f['parado'] = i % 2; f.animar(0.02, 0, 0, false); f['cambia'] = 0; f.animar(0.02, 0, 0, false); expect(f['pose'].flat().every(Number.isFinite)).toBe(true); }
  });
  it('dobla la rodilla de la pierna que avanza y no hunde los pies', () => {
    const f = new Persona(personajes[1]!);
    let dobla = 0, hunde = 1;
    pasar(f, 1.6, () => { f.caminar(0.02, 1.6); dobla = Math.max(dobla, piernas(f)[0]!.morphTargetInfluences![0]!); hunde = Math.min(hunde, ...piernas(f).map((m) => { const g = m.geometry.getAttribute('position'); let y = 1; for (let i = 0; i < g.count; i += 9) y = Math.min(y, m.getVertexPosition(i, new THREE.Vector3()).applyEuler(m.rotation).y + m.position.y); return y; })); });
    expect(dobla).toBeGreaterThan(0.4);
    expect(hunde).toBeGreaterThan(-0.09);
  });
  it('al parar vuelve a pararse derecho', () => {
    const f = new Persona(personajes[1]!);
    pasar(f, 1, () => f.caminar(0.02, 1.6));
    pasar(f, 0.5);
    for (const m of piernas(f)) { expect(Math.abs(m.rotation.x)).toBeLessThan(0.2); expect(m.morphTargetInfluences![0]).toBeLessThan(0.2); }
    expect(f['tronco'].position.y).toBeCloseTo(0, 1);
  });
  it('la pollera se abre con el paso, y sentado las rodillas van dobladas', () => {
    const f = new Persona(personajes[0]!);
    pasar(f, 1, () => f.caminar(0.02, 1.4));
    expect(f['pollera']!.morphTargetInfluences![0]).toBeGreaterThan(0.4);
    f.sentar(true, true);
    expect(f['pollera']!.visible).toBe(false);
    expect(piernas(f)[0]!.morphTargetInfluences![0]).toBe(1);
  });
  it('un delantal cuelga suelto de la cintura para abajo, también con pantalón', () => {
    const paño = () => new THREE.PlaneGeometry(0.2, 0.6, 4, 12).toNonIndexed().translate(0, 0.95, 0.16), listo = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); g.setAttribute('color', g.getAttribute('position').clone()); return g; };
    const base = personajes[1]!, con = (marca: boolean) => new Persona({ ...base, pinta: (p) => { const r = PINTAS[base.pinta]!(p); r.ropa.push(marca ? cuelga(listo(paño())) : listo(paño())); return r; } });
    expect(con(false)['pollera']).toBeNull();
    const f = con(true), g = f['pollera']!.geometry;
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeLessThan(1.05);
    expect(f['tapada']).toBe(false);
    pasar(f, 1, () => f.caminar(0.02, 1.6));
    expect(f['pollera']!.morphTargetInfluences![0]).toBeGreaterThan(0.4);
  });
  it.each(Object.entries(TRAJES))('el traje %s tiene dos piernas, y las rodilleras no cuentan como pollera', (_k, traje) => {
    const r = traje.armar();
    expect(r.piernas).toHaveLength(2);
    for (const g of r.piernas) { g.computeBoundingBox(); expect(g.boundingBox!.min.y).toBeLessThan(0.03); }
  });
  it('de lejos, las piernas entran en la figura de una sola pieza', () => {
    const f = new Persona(personajes[1]!);
    f.objeto.updateMatrixWorld(true);
    for (const m of piernas(f)) expect(seUne(m)).toBe(true);
    expect(simplificar(piernas(f) as never).getAttribute('position').count).toBeGreaterThan(40);
  });
});
