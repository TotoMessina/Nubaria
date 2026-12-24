import * as THREE from 'three';
import { expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { esquina, TROZOS } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { BYTES, esferaDe, mallar } from '../src/render/mallador';

it('el recorte de cada trozo abarca todo su terreno y es más justo que el alto del mundo', () => {
  const { mundo } = generar(crearRegistro(paquetes), 7), p = new THREE.Vector3();
  let radios = 0, trozos = 0;
  for (let k = 0; k < TROZOS * TROZOS; k++) {
    const d = mallar(mundo, k), donde = esquina(k);
    if (!d.length) continue;
    const e = esferaDe(d, donde);
    let lejos = 0;
    for (let i = 0; i < d.length; i += BYTES) lejos = Math.max(lejos, p.set(d[i]! + donde[0], d[i + 1]!, d[i + 2]! + donde[1]).distanceTo(e.center));
    // Queda lugar para el pasto y las ramas, que sobresalen.
    expect(lejos).toBeLessThanOrEqual(e.radius - 1.9);
    radios += e.radius; trozos++;
  }
  expect(radios / trozos).toBeLessThan(25);
});
