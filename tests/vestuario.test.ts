import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { esPelo } from '../src/paquetes/habitantes/cabellera';
import { Persona } from '../src/paquetes/habitantes/persona';
import type { Personaje } from '../src/paquetes/habitantes/personajes';
import { esSuave, rasgosDe } from '../src/paquetes/habitantes/rasgos';
import { accesorio, arriba, conjuntoDe, delRopero, peinar, sombrero, vestirVecino, type Accesorio, type Peinado, type Sombrero } from '../src/paquetes/habitantes/vestuario';
import { aspecto } from '../src/paquetes/pueblo/gente';

const vecino = (i: number, mas = {}): Personaje => aspecto({ id: i, nombre: `v${i}`, semilla: i * 7919 + 31, ...mas } as never);
const sano = (g: THREE.BufferGeometry, que: string) => { for (const k of ['position', 'normal', 'color']) expect(g.getAttribute(k)?.array.every(Number.isFinite), `${que}: ${k}`).toBe(true); };
const caras = (l: THREE.BufferGeometry[]) => l.reduce((n, g) => n + (g.index?.count ?? g.getAttribute('position').count) / 3, 0);

const PEINADOS: Peinado[] = ['corto', 'flequillo', 'melenita', 'largo', 'ondas', 'rodete', 'rodetes', 'cola', 'coletas', 'trenzas', 'espiga', 'corona', 'costado', 'rulos', 'jopo', 'rapado', 'calva', 'cresta'];
const SOMBREROS: Sombrero[] = ['gorra', 'gorro', 'boina', 'sombrero', 'galera', 'paja', 'campana', 'panuelo', 'vincha', 'flores', 'visera'];
const ENCIMA: Accesorio[] = ['bufanda', 'panuelo', 'chal', 'bolso', 'collar', 'delantal', 'herramientas'];
const ARRIBA = ['camisa', 'cuadros', 'rayas', 'remera', 'buzo', 'guardas', 'chaleco', 'saco', 'campera', 'cardigan', 'poncho', 'tiradores', 'mameluco', 'tapado', 'tunica', 'blusa', 'vestido'];

describe('ropero', () => {
  it.each(PEINADOS)('peinado %s: sin puntos rotos, liviano, y no tapa los ojos', (corte) => {
    const l = peinar('#5b3722', corte, false, '#d6a07c'), rayo = new THREE.Raycaster(), mallas = l.map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    l.forEach((g) => sano(g, corte));
    expect(l.some(esPelo) || corte === 'rapado').toBe(true);
    expect(caras(l)).toBeLessThan(5000);
    for (const x of [-0.034, 0.034]) { rayo.set(new THREE.Vector3(x, 0.118, 0.5), new THREE.Vector3(0, 0, -1)); rayo.far = 0.45; expect(rayo.intersectObjects(mallas)).toHaveLength(0); }
  });
  it.each(SOMBREROS)('sombrero %s: sin puntos rotos y por encima de los ojos', (id) => {
    const l = sombrero(id, '#8a4a45');
    expect(l.length).toBeGreaterThan(0);
    for (const g of l) { sano(g, id); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.07 && Math.abs(p.getX(i)) < 0.055) expect(p.getY(i), id).toBeGreaterThan(0.13); }
  });
  it.each(ENCIMA)('accesorio %s: sin puntos rotos', (id) => { for (const pollera of [false, true]) { const l = accesorio(id, '#8a4a45', 0.016, pollera); expect(l.length).toBeGreaterThan(0); l.forEach((g) => sano(g, id)); } });
  it.each(ARRIBA)('prenda %s: sin puntos rotos', (id) => { const s = arriba(id, '#5b6f8c', '#4b4a48'); [...s.ropa, ...(s.piernas ?? [])].forEach((g) => sano(g, id)); });
});

describe('vecinos', () => {
  const gente = Array.from({ length: 60 }, (_, i) => vecino(i + 1));
  it('la misma persona se viste siempre igual', () => { for (const p of gente) expect(conjuntoDe(vecino(+p.id.slice(7)))).toEqual(conjuntoDe(p)); });
  it('en un pueblo entero casi no hay dos iguales, y nadie sobra en el ropero', () => {
    const c = gente.map(conjuntoDe), ve = (x: (typeof c)[number]) => [x.arriba, x.abajo, x.gorro, x.peinado, x.tonos.arriba].join();
    expect(new Set(c.map(ve)).size).toBeGreaterThan(57);
    const muchos = Array.from({ length: 900 }, (_, i) => conjuntoDe(vecino(i + 1, i % 6 ? {} : { edad: 1 })));
    expect(new Set(muchos.map((x) => x.peinado)).size).toBe(PEINADOS.length);
    expect(new Set(muchos.map((x) => x.arriba)).size).toBe(ARRIBA.length);
    expect(new Set(muchos.map((x) => x.gorro)).size).toBe(SOMBREROS.length);
    expect(new Set(muchos.map((x) => x.encima)).size).toBe(ENCIMA.length + 1);
  });
  it('la barba va sólo con caras que la llevan, y nunca en los chicos', () => {
    for (const p of gente) { const c = conjuntoDe(p); if (c.barba) expect(esSuave(p)).toBe(false); expect(esSuave(p)).toBe(rasgosDe(p).pestanas >= 0.9); }
    for (let i = 0; i < 60; i++) { const c = conjuntoDe(vecino(i, { edad: 1 })); expect([c.barba, c.encima]).toEqual([null, null]); }
  });
  it('todos tienen dos piernas al final, y se arman sin puntos rotos y en pocas piezas', () => {
    for (const p of gente.slice(0, 40)) {
      const r = vestirVecino(p);
      expect(r.piernas.length).toBeLessThanOrEqual(3);
      for (const g of r.piernas.slice(-2)) { g.computeBoundingBox(); expect(g.boundingBox!.min.y, p.id).toBeLessThan(0.03); }
      let n = 0;
      new Persona(p).objeto.traverse((o) => { if (o instanceof THREE.Mesh) { n++; sano2(o.geometry, p.id); } });
      expect(n, p.id).toBeLessThanOrEqual(20);
    }
  });
  const sano2 = (g: THREE.BufferGeometry, que: string) => expect(g.getAttribute('position').array.every(Number.isFinite), que).toBe(true);
});

describe('ciudades', () => {
  it('el traje sale del oficio y, si hay otros, le toca siempre el mismo', () => {
    const t = { vecino: 'a', vecina: 'b', herrero: 'h' }, otros = { vecino: ['c', 'd'] };
    expect(delRopero(t, otros, { id: 'herrero' }, 5)).toBe('h');
    expect(delRopero(t, otros, { id: 'nadie', ella: true }, 5)).toBe('b');
    expect(delRopero(t, otros, { id: 'nadie' }, 5)).toBe('a');
    expect(new Set(Array.from({ length: 40 }, (_, n) => delRopero(t, otros, { id: 'vecino' }, n)))).toEqual(new Set(['a', 'c', 'd']));
    expect(delRopero(t, otros, { id: 'vecino' }, 9)).toBe(delRopero(t, otros, { id: 'vecino' }, 9));
  });
  it.each(Object.entries(import.meta.glob<Record<string, unknown>>('../src/paquetes/ciudades/*/index.ts', { eager: true })))('%s: los vecinos tienen varios trajes, todos sanos', (_ruta, m) => {
    const c = Object.values(m).find((x): x is { roles: { id: string }[]; aspecto(r: unknown, n: number): ConstructorParameters<typeof Persona>[0] } => !!x && typeof x === 'object' && 'roles' in x && 'aspecto' in x);
    if (!c) return;
    for (const id of ['vecina', 'vecino', 'nina', 'nino']) {
      const rol = c.roles.find((r) => r.id === id);
      if (!rol) continue;
      const vistos = new Map<string, number>();
      for (let n = 0; n < 40; n++) { const p = c.aspecto(rol, n * 137 + 11); if (!vistos.has(p.ropa)) vistos.set(p.ropa, n * 137 + 11); }
      expect(vistos.size, id).toBeGreaterThan(1);
      for (const n of vistos.values()) new Persona(c.aspecto(rol, n)).objeto.traverse((o) => { if (o instanceof THREE.Mesh) expect(o.geometry.getAttribute('position').array.every(Number.isFinite), `${id} ${n}`).toBe(true); });
    }
  });
});
