import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { arriba } from '../src/paquetes/habitantes/vestuario';
import { paño, piel, torso, type Corte } from '../src/render/animales';
import { estampa } from '../src/render/estampa';
import { como } from '../src/render/materias';

const plano = () => paño(6, 6, (u, v) => [v, u, 0]);
const area = (g: THREE.BufferGeometry, cual: (r: number, gr: number, b: number) => boolean) => {
  const p = g.getAttribute('position'), c = g.getAttribute('color'), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < p.count; i += 3) if (cual(c.getX(i), c.getY(i), c.getZ(i))) s += b.fromBufferAttribute(p, i + 1).sub(a.fromBufferAttribute(p, i)).cross(d.fromBufferAttribute(p, i + 2).sub(a)).length() / 2;
  return s;
};
const mezclados = (g: THREE.BufferGeometry) => { const c = g.getAttribute('color'); let n = 0; for (let i = 0; i < c.count; i += 3) for (const k of [1, 2]) if (Math.abs(c.getX(i) - c.getX(i + k)) > 1e-4) { n++; break; } return n; };

describe('los estampados', () => {
  const circulo = (x: number, y: number) => (Math.hypot(x - 0.5, y - 0.5) < 0.3 ? '#ffffff' : '#000000');
  it('cada triángulo es de un solo color y no se pierde tela', () => {
    const antes = piel(plano(), circulo, 0), g = estampa(plano(), circulo, 0);
    expect(mezclados(antes)).toBeGreaterThan(10);
    expect(mezclados(g)).toBe(0);
    expect(area(g, () => true)).toBeCloseTo(1, 4);
  });
  it('el dibujo queda del tamaño justo, también en las esquinas', () => {
    expect(area(estampa(plano(), circulo, 0), (r) => r > 0.5)).toBeCloseTo(Math.PI * 0.09, 2);
    const cuadro = estampa(plano(), (x, y) => (x > 0.21 && x < 0.63 && y > 0.37 && y < 0.88 ? '#ffffff' : '#000000'), 0);
    expect(Math.abs(area(cuadro, (r) => r > 0.5) - 0.42 * 0.51)).toBeLessThan(0.003);
  });
  it('los degradés y los colores lisos siguen como estaban', () => {
    const tono = (_x: number, y: number) => `#${new THREE.Color(y, y, y).getHexString()}`;
    expect(estampa(paño(20, 2, (u, v) => [v, u, 0]), tono, 0).getAttribute('position').count).toBe(20 * 2 * 6);
    expect(estampa(plano(), '#ff0000', 0).getAttribute('position').count).toBe(6 * 6 * 6);
  });
  it('cada color conserva su material', () => {
    const g = estampa(plano(), (x) => (x < 0.4 ? como('metal', '#c0c1c2') : '#224466'), 0), m = g.getAttribute('materia'), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; expect(m.getX(i) + m.getY(i) + m.getZ(i) + m.getW(i) > 0).toBe(x < 0.4); }
  });
  it('las normales siguen siendo de largo uno', () => {
    const cortes: Corte[] = [[0, 0, 0.1, 0.1], [0.5, 0, 0.16, 0.12], [1, 0, 0.1, 0.08]], n = estampa(torso(cortes, 20, 10), (x) => (x > 0.03 ? '#ffffff' : '#000000')).getAttribute('normal'), v = new THREE.Vector3();
    for (let i = 0; i < n.count; i++) expect(v.fromBufferAttribute(n, i).length()).toBeCloseTo(1, 3);
  });
  it('con otros colores repite el corte, y si le faltan bordes corta de nuevo', () => {
    const franjas = (a: string, b: string, c: string) => (_x: number, y: number) => (y < 0.33 ? a : y < 0.71 ? b : c), clave = 'prueba:franjas';
    const pobre = estampa(plano(), franjas('#ffffff', '#ffffff', '#000000'), 0, clave), rica = estampa(plano(), franjas('#ffffff', '#ff0000', '#000000'), 0, clave), otra = estampa(plano(), franjas('#00ff00', '#0000ff', '#ff0000'), 0, clave);
    expect(area(pobre, (r) => r > 0.5)).toBeCloseTo(0.71, 2);
    expect(area(rica, (r, g) => r > 0.5 && g < 0.5)).toBeCloseTo(0.38, 2);
    expect(area(otra, (_r, _g, b) => b > 0.5)).toBeCloseTo(0.38, 2);
    expect(otra.getAttribute('position').count).toBe(rica.getAttribute('position').count);
    // Cada una es suya: mover una no mueve la otra.
    otra.translate(5, 0, 0);
    expect(rica.getAttribute('position').getX(0)).toBeLessThan(2);
  });
  it('ninguna prenda pesa de más', () => {
    for (const id of ['remera', 'rayas', 'buzo', 'chaleco', 'campera', 'saco', 'tapado', 'cuadros', 'guardas', 'cardigan', 'poncho', 'blusa', 'tiradores', 'mameluco', 'tunica', 'vestido', 'camisa']) {
      const a = arriba(id, '#b5563f'), n = [...a.ropa, ...(a.piernas ?? [])].reduce((s, g) => s + (g.index?.count ?? g.getAttribute('position').count) / 3, 0);
      expect(n, id).toBeLessThan(19000);
    }
  });
});
