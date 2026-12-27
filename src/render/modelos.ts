import * as THREE from 'three';
import { Mundo, trozoEn } from '../motor/mundo';
import type { Registro } from '../motor/registro';
import { BYTES, geometriaDe, mallar } from './mallador';
import { pieza, unir } from './piezas';

/** La forma de cada objeto cuando no está puesto en el mundo: en la mano o tirado en el piso. */
export class Modelos {
  private hechos = new Map<number, THREE.BufferGeometry>();
  constructor(private registro: Registro) {}

  /** true si es un cubo de 0 a 1 que se dibuja con el material del terreno. */
  esCubo(num: number): boolean { const b = this.registro.def(num); return !(b.herramienta || b.miniatura || b.enMano || b.modelo); }

  de(num: number): THREE.BufferGeometry {
    let g = this.hechos.get(num);
    if (g) return g;
    const b = this.registro.def(num);
    if (b.herramienta) g = b.herramienta.modelo();
    else if (b.miniatura) g = b.miniatura();
    else if (b.enMano) g = unir(pieza(new THREE.IcosahedronGeometry(0.13, 1), b.arriba, [0, 0.05, 0]), pieza(new THREE.OctahedronGeometry(0.05), b.lado, [0, 0.19, 0]));
    else if (b.modelo) g = achicada(b.modelo());
    else g = geometriaDe(unBloque(this.registro, num));
    this.hechos.set(num, g);
    return g;
  }
}

/** Lo que no trae miniatura se lleva tal cual es, en chico y centrado. */
function achicada(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const c = g.clone(), caja = new THREE.Box3().setFromBufferAttribute(c.getAttribute('position') as THREE.BufferAttribute);
  const t = caja.getSize(new THREE.Vector3()), centro = caja.getCenter(new THREE.Vector3()), k = 0.3 / Math.max(t.x, t.y, t.z, 0.01);
  return c.translate(-centro.x, -centro.y, -centro.z).scale(k, k, k);
}

/** Las seis caras de un bloque solo. */
function unBloque(r: Registro, num: number): Uint8Array<ArrayBuffer> {
  const m = new Mundo(r), datos = (m.poner(2, 2, 2, num), mallar(m, trozoEn(0, 0)));
  for (let i = 0; i < datos.length; i += BYTES) { for (const e of [0, 1, 2]) datos[i + e]! -= 2; datos[i + 4]! |= 3; datos[i + 6] = 4; }
  return datos;
}
