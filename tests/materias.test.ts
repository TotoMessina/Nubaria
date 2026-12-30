import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Persona } from '../src/paquetes/habitantes/persona';
import { personajes } from '../src/paquetes/habitantes/personajes';
import { seUne } from '../src/render/lejos';
import { esfera, espejo, piel } from '../src/render/animales';
import { como, completar, igualQue, materiaDe, otroComo } from '../src/render/materias';
import { pieza, unir } from '../src/render/piezas';

const de = (g: THREE.BufferGeometry) => [...new Set(Array.from({ length: g.getAttribute('position').count }, (_, i) => Array.from(g.getAttribute('materia').array.slice(i * 4, i * 4 + 4)).join()))];

it('un color dice de qué es, y lo pasa a los que salen de él', () => {
  const oro = como('metal', '#d1a901');
  expect(materiaDe(oro)).toBe('metal');
  expect(como('metal', '#d1a901')).toBe(oro);
  // El mismo tono para otra cosa sale apenas distinto, y no cambia el primero.
  const cuero = como('cuero', '#d1a901');
  expect(cuero).not.toBe(oro);
  expect([materiaDe(cuero), materiaDe(oro)]).toEqual(['cuero', 'metal']);
  expect(materiaDe(igualQue(oro, '#886601'))).toBe('metal');
  expect(igualQue('#123456', '#0a1a2b')).toBe('#0a1a2b');
  expect(materiaDe('#0a1a2b')).toBeUndefined();
  expect(otroComo('cuero', '#445566')).not.toBe('#445566');
  expect(materiaDe('#445566')).toBeUndefined();
});

it('las piezas de distinto material se juntan y cada punto recuerda el suyo', () => {
  const oro = como('metal', '#d1a901'), g = unir(piel(esfera(0.1, 8), '#335577'), pieza(new THREE.BoxGeometry(0.1, 0.1, 0.1), oro, [0, 0, 0]));
  expect(de(g)).toHaveLength(2);
  completar(g, 'lana');
  expect(de(g)).toHaveLength(2);
  expect(de(g)).not.toContain('0,0,0,0');
  expect(de(espejo(g)).sort()).toEqual(de(g).sort());
});

it('cada persona se dibuja en pocas piezas y no queda ningún punto sin material', () => {
  for (const p of personajes) {
    let n = 0;
    new Persona(p).objeto.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      n++;
      // De lejos se dibuja toda la persona de una vez.
      if (o.material instanceof THREE.MeshStandardMaterial) expect(seUne(o), p.id).toBe(true);
      if (o.material.customProgramCacheKey?.() === 'persona') expect(de(o.geometry), p.id).not.toContain('0,0,0,0');
    });
    expect(n, p.id).toBeLessThanOrEqual(18);
  }
});
