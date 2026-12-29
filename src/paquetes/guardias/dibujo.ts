import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { en, piel } from '../../render/animales';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';
import './guardias.css';

/** Un montoncito de hojas secas, de varios colores. */
const hojas = (): THREE.BufferGeometry => unir(...Array.from({ length: 46 }, (_, i) => {
  const a = i * 2.4, r = 0.4 * Math.sqrt(i / 46), h = 0.02 + (0.42 - r) * 0.42 * ((i * 7) % 5) / 5;
  return piel(en(new THREE.CircleGeometry(0.075, 5), [Math.cos(a) * r, h + 0.02, Math.sin(a) * r], [1, 1.5, 1], [-Math.PI / 2 + Math.sin(i * 3) * 0.6, Math.cos(i * 5) * 0.6, a]), ['#c4702c', '#d99a3a', '#a4502a', '#8a6a34', '#c9b04a'][i % 5]!);
}));
let hecho: THREE.BufferGeometry | null = null;
const material = materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.6);
export function monton([x, y, z]: Vec3): THREE.Mesh { const m = new THREE.Mesh((hecho ??= hojas()), material); m.position.set(x + 0.5, y, z + 0.5); m.rotation.y = x * 1.7 + z; m.castShadow = true; return m; }

/** Las estrellas, arriba a la derecha. */
export class Estrellas {
  private readonly raiz = document.createElement('div');
  private antes = '';
  constructor() { this.raiz.id = 'estrellas'; this.raiz.innerHTML = '<b></b><span></span>'; this.raiz.hidden = true; document.getElementById('lado')?.append(this.raiz); }
  /** `falta` son los segundos para que se vaya una, o null si lo ven o recién salen. */
  pintar(n: number, max: number, falta: number | null): void {
    const k = n ? `${n},${falta === null ? '' : Math.ceil(falta)}` : '';
    if (k === this.antes) return;
    this.antes = k;
    this.raiz.hidden = !n;
    if (!n) return;
    this.raiz.classList.toggle('oculto', falta !== null);
    this.raiz.querySelector('b')!.innerHTML = `${'★'.repeat(n)}<i>${'★'.repeat(max - n)}</i>`;
    this.raiz.querySelector('span')!.textContent = falta === null ? 'Te están buscando' : `No te ven: ${Math.ceil(falta)}`;
  }
}
