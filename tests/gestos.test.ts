import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Mundo } from '../src/motor/mundo';
import { esLargo, GESTOS, gestoDe, gestoDeOficio, golpe, type Gesto, type IdGesto } from '../src/paquetes/habitantes/gestos';
import { Persona } from '../src/paquetes/habitantes/persona';
import { FiguraPoblador, type Visible } from '../src/paquetes/pueblo/figura';
import { aspecto, OFICIOS, type Datos } from '../src/paquetes/pueblo/gente';
import { Poblador, type Entorno } from '../src/paquetes/pueblo/poblador';

const ids = Object.keys(GESTOS) as IdGesto[], PASO = 0.05;
const datos = (id: number, mas = {}): Datos => ({ id, nombre: `n${id}`, semilla: id * 7919, pos: [0, 0, 0], cama: null, puesto: null, ...mas }) as never;
const alguien = (id: number) => { const p = new Persona(aspecto(datos(id))); p.llevarFarol(false); return p; };
const hacer = (p: Persona, id: IdGesto | null, seg: number, cada?: () => void) => { for (let t = 0; t < seg; t += PASO) { p.animar(PASO, 0, 0, false); p.hacer(id, PASO); cada?.(); } };
const mano = (p: Persona, b: 'brazo' | 'libre') => { p.objeto.updateMatrixWorld(true); return p[b].codo.localToWorld(new THREE.Vector3(0, -0.29, 0)); };
const bajo = (m: THREE.Object3D) => new THREE.Box3().setFromObject(m, true).min.y;

describe('gestos', () => {
  it.each(ids)('%s: las manos llegan a donde van y nada se rompe, en cualquier cuerpo', (id) => {
    for (const quien of [2, 5, 9]) {
      const p = alguien(quien);
      hacer(p, id, 1);
      let peor = 0;
      hacer(p, id, 9, () => {
        const q = (GESTOS[id] as Gesto).cuadro(p['seg']), fijo = !!(GESTOS[id] as Gesto).piso;
        for (const [b, m] of [['brazo', q.der], ['libre', q.izq]] as const) { const v = new THREE.Vector3(...m.en), r = mano(p, b); peor = Math.max(peor, r.distanceTo(fijo ? v : p['tronco'].localToWorld(v))); }
      });
      expect(peor, `${id} ${quien}`).toBeLessThan(0.075);
      p.objeto.traverse((o) => { expect([...o.position, o.quaternion.x, o.quaternion.w].every(Number.isFinite)).toBe(true); if (o instanceof THREE.Mesh) expect(Array.from(o.geometry.getAttribute('position').array as Float32Array).every(Number.isFinite)).toBe(true); });
    }
  });
  it.each(['cava', 'pica', 'barre', 'rastrilla'] as const)('%s: la herramienta llega al piso y no se entierra', (id) => {
    const p = alguien(4), y: number[] = [];
    hacer(p, id, 1);
    hacer(p, id, 4, () => { p.objeto.updateMatrixWorld(true); y.push(bajo(p['gesto']!.util!)); });
    expect(Math.min(...y)).toBeLessThan(0.09);
    expect(Math.min(...y)).toBeGreaterThan(-0.12);
  });
  it('lo que está en el piso no se mueve con el cuerpo', () => {
    const p = alguien(4);
    hacer(p, 'serrucha', 1);
    const m = p['gesto']!.piso!, antes = m.getWorldPosition(new THREE.Vector3());
    hacer(p, 'serrucha', 2);
    p.objeto.updateMatrixWorld(true);
    expect(m.getWorldPosition(new THREE.Vector3()).distanceTo(antes)).toBeLessThan(1e-6);
    expect(Math.abs(bajo(m))).toBeLessThan(0.03);
  });
  it('al terminar guarda lo que usaba, y puede cambiar de gesto', () => {
    const p = alguien(4), n = () => { let k = 0; p.objeto.traverse((o) => { if (o instanceof THREE.Mesh) k++; }); return k; }, antes = n();
    hacer(p, 'martilla', 1);
    expect(n()).toBe(antes + 2);
    hacer(p, 'amasa', 2);
    expect(p['gesto']!.id).toBe('amasa');
    hacer(p, null, 1);
    expect([n(), p['gesto']]).toEqual([antes, null]);
  });
  it('el golpe sube despacio, cae rápido y termina donde empezó', () => {
    expect([golpe(0), golpe(0.6), golpe(0.95)]).toEqual([0, 1, 0]);
    for (let u = 0; u < 1; u += 0.01) expect(golpe(u)).toBeGreaterThanOrEqual(0);
  });
});

describe('a quién le toca', () => {
  it('todos los oficios de un pueblo tienen el suyo', () => { for (const o of OFICIOS) expect(ids).toContain(gestoDeOficio(o.id)); expect(new Set(OFICIOS.map((o) => gestoDeOficio(o.id))).size).toBeGreaterThan(7); });
  it.each(Object.entries(import.meta.glob<Record<string, unknown>>('../src/paquetes/ciudades/*/gente.ts', { eager: true })))('%s: nadie se queda sin nada que hacer', (_ruta, m) => {
    const roles = Object.values(m).flatMap((x) => (Array.isArray(x) ? x : (x as { roles?: unknown[] })?.roles ?? [])).filter((r): r is { id: string; oficio: string } => !!r && typeof r === 'object' && 'oficio' in r);
    expect(roles.length).toBeGreaterThan(10);
    for (const r of roles) expect(gestoDe(r), `${r.id}: ${r.oficio}`).not.toBeNull();
    expect(new Set(roles.map(gestoDe)).size).toBeGreaterThan(6);
  });
});

describe('en su puesto', () => {
  const v = (mas = {}): Visible => ({ datos: datos(4), cuerpo: { pos: [0, 0, 0], rumbo: 0 } as never, animo: 'trabaja', rapidez: 0, ...mas });
  const andar = (f: FiguraPoblador, x: Visible, z: number, fiesta = false) => { for (let i = 0; i < 40; i++) f.actualizar(x, [0, 1.6, z], false, PASO, fiesta); };
  const gesto = (f: FiguraPoblador) => f['persona']['gesto']?.id ?? null, farol = (f: FiguraPoblador) => f['persona']['farol'].visible;
  it('sigue trabajando con alguien a la vista, y se da vuelta cuando se le acerca', () => {
    const x = v(), f = new FiguraPoblador(x);
    f.gesto = 'martilla';
    andar(f, x, -4.2);
    expect([gesto(f), farol(f), Math.abs(f.objeto.rotation.y) < 0.1]).toEqual(['martilla', false, true]);
    andar(f, x, -2);
    expect(gesto(f)).toBeNull();
    expect(Math.abs(f.objeto.rotation.y)).toBeGreaterThan(2.5);
    andar(f, x, -3.5);
    expect(gesto(f)).toBeNull();
    andar(f, x, -4.2);
    expect(gesto(f)).toBe('martilla');
  });
  it('en una ronda, sólo si está de turno y parado; en una fiesta, baila', () => {
    const x = v({ animo: 'quieto' }), f = new FiguraPoblador(x);
    f.gesto = 'barre';
    andar(f, x, 30);
    expect([gesto(f), farol(f)]).toEqual([null, true]);
    f.deTurno = true;
    andar(f, x, 30);
    expect(gesto(f)).toBe('barre');
    andar(f, x, 30, true);
    expect(gesto(f)).toBeNull();
    andar(f, x, 30);
    andar(f, v({ animo: 'camina', rapidez: 1.5 }), 30);
    expect([gesto(f), farol(f)]).toEqual([null, true]);
  });
  it('sin gesto propio, todo sigue como antes', () => { const x = v(), f = new FiguraPoblador(x); andar(f, x, 30); expect([gesto(f), farol(f)]).toEqual([null, true]); });
  it('con algo largo se para de costado, hacia donde hay lugar', () => {
    const paredes = new Set(['1,1,0', '1,2,0']), m = { solido: (x: number, y: number, z: number) => y < 1 || paredes.has(`${x},${y},${z}`), dentro: () => true, get: () => 0, liquido: () => false, cerca: () => false, suelo: () => 1 } as unknown as Mundo;
    const p = new Poblador(datos(1, { pos: [0.5, 1, 0.5], puesto: [0, 1, 1] }), () => 0.5), e: Entorno = { noche: false, jornada: true, plaza: [0, 1, 0], quien: [9, 1, 9], visitas: [] };
    p.cuerpo.andar = () => undefined as never;
    p.animo = 'trabaja';
    p.actualizar(m, e, 0.05);
    expect(p.cuerpo.rumbo).toBeCloseTo(0);
    p.deCostado = true;
    p.actualizar(m, e, 0.05);
    expect(p.cuerpo.rumbo).toBeCloseTo(-Math.PI / 2);
    paredes.clear();
    p.actualizar(m, e, 0.05);
    expect(p.cuerpo.rumbo).toBeCloseTo(Math.PI / 2);
    expect([esLargo('barre'), esLargo('escribe')]).toEqual([true, false]);
  });
});
