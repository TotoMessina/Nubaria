import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CULTURAS } from '../src/paquetes/ciudades';
import { INVITADOS } from '../src/paquetes/corte/gente';
import { vestir } from '../src/paquetes/corte/trajes';
import { Persona } from '../src/paquetes/habitantes/persona';
import { personajes, type Personaje } from '../src/paquetes/habitantes/personajes';
import { MOVIMIENTOS, porteDe, PORTES, type IdPorte } from '../src/paquetes/habitantes/portes';
import { HISTORIAS } from '../src/paquetes/leyendas/historias';
import { FiguraPoblador, type Visible } from '../src/paquetes/pueblo/figura';
import { aspecto, type Datos } from '../src/paquetes/pueblo/gente';
import { genteDe } from '../src/paquetes/senores/ropa';

const ids = Object.keys(PORTES) as IdPorte[], PASO = 0.05;
const datos = (id: number): Datos => ({ id, nombre: `n${id}`, semilla: id * 7919, pos: [0, 0, 0], cama: null, puesto: null }) as never;
const mano = (p: Persona, b: 'brazo' | 'libre') => { p.objeto.updateMatrixWorld(true); return p[b].codo.localToWorld(new THREE.Vector3(0, -0.29, 0)); };

describe('portes', () => {
  it.each(ids)('%s: las manos llegan a donde van, en cualquier cuerpo', (id) => {
    for (const quien of [2, 5, 9]) {
      const p = new Persona({ ...aspecto(datos(quien)), porte: id }), { cuadro, piso, farol } = MOVIMIENTOS[id];
      let peor = 0;
      for (let t = 0; t < 10; t += PASO) {
        p.animar(PASO, 0, 0, false);
        expect(p.plantarse(true, PASO)).toBe(!!farol);
        if (t < 1) continue;
        const q = cuadro(p['seg']);
        for (const [b, m] of [['brazo', q.der], ['libre', q.izq]] as const) { const v = new THREE.Vector3(...m.en); peor = Math.max(peor, mano(p, b).distanceTo(piso ? v : p['tronco'].localToWorld(v))); }
      }
      expect(peor, `${id} ${quien}`).toBeLessThan(0.075);
      p.objeto.traverse((o) => expect([...o.position, o.quaternion.x, o.quaternion.w].every(Number.isFinite)).toBe(true));
    }
  });
  it('no hay dos que se paren igual', () => {
    const pose = (id: IdPorte) => [0.5, 2, 3.5, 5].flatMap((s) => { const { der, izq, torso = [0, 0, 0] } = MOVIMIENTOS[id].cuadro(s); return [...der.en, ...izq.en, ...torso]; }), todas = ids.map(pose);
    todas.forEach((a, i) => todas.forEach((b, k) => { if (k > i) expect(Math.max(...a.map((n, j) => Math.abs(n - b[j]!))), `${ids[i]} y ${ids[k]}`).toBeGreaterThan(0.1); }));
  });
});

describe('quién lleva cada uno', () => {
  it('quienes cuentan historias, cada cual el suyo y con su farol', () => {
    const l = [...personajes, ...HISTORIAS.map((h) => h.quien)].map(porteDe);
    expect(l).not.toContain(null);
    expect(new Set(l).size).toBe(l.length);
    for (const id of l) expect(MOVIMIENTOS[id!].farol, id!).toBe(true);
  });
  it('quien manda en cada ciudad y en cada dominio', () => {
    for (const [d, c] of Object.entries(CULTURAS)) { const rol = c!.roles.find((r) => r.id === 'custodia'); if (rol) expect(porteDe(c!.aspecto(rol, 7)), d).not.toBeNull(); }
    for (const d of ['costura', 'selva', 'noche', 'escarcha', 'palmares', 'tinta', 'umbria', 'prisma', 'cerezo', 'brasa'] as const) { const g = genteDe(d)!; expect(porteDe(g.aspecto(g.roles[0]!, 0)), d).not.toBeNull(); expect(porteDe(g.aspecto(g.roles[1]!, 0))).toBeNull(); }
  });
  it('en la corte, sólo quienes mueven la historia', () => {
    const l = INVITADOS.map((i) => porteDe(vestir(i))).filter(Boolean);
    expect(l).toEqual(expect.arrayContaining(['baron', 'pia', 'gris']));
  });
  it('un vecino cualquiera no tiene ninguno', () => { for (let i = 0; i < 40; i++) expect(porteDe(aspecto(datos(i)))).toBeNull(); });
});

describe('en el juego', () => {
  const v = (mas = {}): Visible => ({ datos: datos(4), cuerpo: { pos: [0, 0, 0], rumbo: 0 } as never, animo: 'quieto', rapidez: 0, ...mas });
  const nueva = (x: Visible, porte: IdPorte) => new FiguraPoblador(x, { ...(aspecto(datos(4)) as Personaje), porte });
  const andar = (f: FiguraPoblador, x: Visible, z: number, fiesta = false) => { for (let i = 0; i < 40; i++) f.actualizar(x, [0, 1.6, z], false, PASO, fiesta); };
  const gesto = (f: FiguraPoblador) => f['persona']['gesto']?.id ?? null, farol = (f: FiguraPoblador) => f['persona']['farol'].visible;
  it('se planta también con alguien enfrente, y lo deja para caminar o bailar', () => {
    const x = v(), f = nueva(x, 'capitan');
    andar(f, x, 30);
    expect([gesto(f), farol(f)]).toEqual(['capitan', false]);
    andar(f, x, 2);
    expect(gesto(f)).toBe('capitan');
    andar(f, v({ animo: 'camina', rapidez: 1.5 }), 30);
    expect([gesto(f), farol(f)]).toEqual([null, true]);
    andar(f, x, 30, true);
    expect(gesto(f)).toBeNull();
  });
  it('preside a su manera, pero su oficio sigue siendo su oficio', () => {
    const x = v({ animo: 'trabaja' }), f = nueva(x, 'reina');
    f.gesto = 'preside';
    andar(f, x, 30);
    expect(gesto(f)).toBe('reina');
    f.gesto = 'martilla';
    andar(f, x, 30);
    expect(gesto(f)).toBe('martilla');
  });
  it('sentado o durmiendo, no', () => { for (const animo of ['sentado', 'duerme'] as const) { const x = v({ animo }), f = nueva(x, 'reina'); andar(f, x, 30); expect(gesto(f), animo).toBeNull(); } });
});
