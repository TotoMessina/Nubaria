import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Modelos } from '../src/render/modelos';
import { pieza } from '../src/render/piezas';

const vertices = (g: THREE.BufferGeometry) => g.getAttribute('position').count;
const medida = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute).getSize(new THREE.Vector3());

describe('los cantos suavizados', () => {
  it('no cambian el tamaño y todas las caras miran para afuera', () => {
    const g = pieza(new THREE.BoxGeometry(0.6, 0.4, 0.2), '#aa8855', [0, 0, 0]), p = g.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    expect(vertices(g)).toBeGreaterThan(36);
    medida(g).toArray().forEach((v, i) => expect(v).toBeCloseTo([0.6, 0.4, 0.2][i]!, 5));
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      expect(n.length()).toBeGreaterThan(0);
      expect(n.dot(a.clone().add(b).add(c))).toBeGreaterThan(0);
    }
  });
  it('lo fino, lo dividido y lo que ya viene deformado queda igual', () => {
    const torcida = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    torcida.getAttribute('position').setX(0, 0.1);
    for (const [g, n] of [[new THREE.BoxGeometry(0.5, 0.5, 0.02), 36], [new THREE.BoxGeometry(0.5, 0.5, 0.5, 2, 1, 1), 60], [torcida, 36]] as const) expect(vertices(pieza(g, '#aa8855', [0, 0, 0]))).toBe(n);
    // Cuenta el tamaño final, no el de la caja sin estirar.
    expect(vertices(pieza(new THREE.BoxGeometry(1, 1, 1), '#aa8855', [0, 0, 0], [0.5, 0.02, 0.5]))).toBe(36);
  });
});

it('nada se lleva como un cubo liso: lo que no trae miniatura va en chico', () => {
  const registro = crearRegistro(paquetes), modelos = new Modelos(registro);
  let cuantos = 0;
  for (const b of registro.bloques) if (b?.modelo && !b.miniatura && !b.enMano && !b.herramienta) {
    const m = medida(modelos.de(b.num));
    expect(Math.max(m.x, m.y, m.z), b.id).toBeCloseTo(0.3, 3);
    cuantos++;
  }
  expect(cuantos).toBeGreaterThan(5);
});
