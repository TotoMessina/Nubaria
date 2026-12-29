import * as THREE from 'three';
import { melena } from '../habitantes/cabellera';
import { corteEn, en, esfera, par, paño, piel } from '../../render/animales';
import type { Personaje } from '../habitantes/personajes';
import { boton, CABEZA, frente, oscurecer, pantalon, pelo, prenda, type Ropa } from '../habitantes/persona';

const TONOS = ['#e8c46a', '#9cc4b2', '#d99a8b', '#a9b8dc'];
/** Enterito de toalla con botones, medias y un gorro con orejas. */
export const deBebe = (p: Personaje): Ropa => {
  const color = TONOS[p.voz % TONOS.length]!, claro = '#f4ead6', borde = oscurecer(color, 0.78);
  return {
    manga: color, puno: borde,
    cabeza: [
      // Unos pelos en la frente, debajo del gorro.
      melena(p.pelo, frente(0.19, 0.16, 0.1), 0.006),
      piel(pelo((a) => (a < 0.9 ? 0.196 : 0.196 - Math.min(1, (a - 0.9) / 0.6) * 0.15), 0.017, 30), color, 0.12),
      piel(paño(4, 48, (u, v) => { const a = v * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), y = (d < 0.9 ? 0.186 : 0.186 - Math.min(1, (d - 0.9) / 0.6) * 0.15) + u * 0.02, [, z, an, fo] = corteEn(CABEZA, y), g = 0.019 + Math.sin(u * Math.PI) * 0.008; return [Math.sin(a) * (an + g), y, z + Math.cos(a) * (fo + g)]; }), claro, 0.1),
      ...par(piel(en(esfera(0.034, 14), [0.07, 0.262, -0.004], [1, 1, 0.55]), color, 0.12)),
      ...par(piel(en(esfera(0.021, 12), [0.072, 0.264, 0.012], [1, 1, 0.4]), claro, 0.08)),
    ],
    ropa: [
      prenda(color, 0.024),
      // La panza, clara, con los botones encima.
      piel(en(new THREE.SphereGeometry(0.1, 20, 14), [0, 1.08, 0.098], [0.95, 1.35, 0.42]), claro, 0.08),
      ...[1.0, 1.08, 1.16].map((y) => boton(y, 0.142)),
    ],
    piernas: pantalon(color, claro, 0.14),
  };
};
