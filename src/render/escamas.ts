import * as THREE from 'three';
import { corteEn, paño, piel, puntoDe, type Corte, type Tono } from './animales';
import { completar } from './materias';
import { Manto, type Hoja } from './manto';

type G = THREE.BufferGeometry;
/** Un punto de la piel: `u` de 0 a 1 a lo largo, `a` alrededor (un cuarto de vuelta es el lomo). `fuera`, cuánto se despega. */
export type Superficie = (u: number, a: number, fuera?: number) => THREE.Vector3;
/** Todas las escamas de una fila comparten el lugar a lo largo: se calcula una sola vez. */
const recordar = <T>(hacer: (u: number) => T) => { const ya = new Map<number, T>(); return (u: number): T => { let x = ya.get(u); if (x === undefined) ya.set(u, (x = hacer(u))); return x; }; };
/** La del cuerpo hecho con `lomo`. */
export const deCuerpo = (cortes: Corte[]): Superficie => {
  const corte = recordar((u) => { const z = cortes[0]![0] + (cortes.at(-1)![0] - cortes[0]![0]) * u, [, y, an, al] = corteEn(cortes, z); return [z, y, an, al] as const; });
  return (u, a, fuera = 0) => { const [z, y, an, al] = corte(u); return new THREE.Vector3(Math.cos(a) * (an + fuera), y + Math.sin(a) * (al + fuera), z); };
};
/** La de un tubo hecho con `miembro`: el cuello, una pata, un tramo de cola. */
export const deTubo = (puntos: [number, number, number, number][]): Superficie => {
  const donde = puntoDe(puntos), sitio = recordar((u) => { const { c, t, r } = donde(u), lado = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(); return { c, r, lado, alto: new THREE.Vector3().crossVectors(t, lado) }; });
  return (u, a, fuera = 0) => {
    const { c, r, lado, alto } = sitio(u);
    return c.clone().addScaledVector(lado, Math.cos(a) * (r + fuera)).addScaledVector(alto, Math.sin(a) * (r + fuera));
  };
};
export type Escama = Pick<Hoja, 'largo' | 'ancho' | 'tono'> & Partial<Hoja>;
/** Cubre de escamas, encimadas como tejas. `sentido`: −1 si las puntas van hacia el principio (del cuello hacia la cola). `cual` devuelve null donde no va ninguna. */
export function escamar(m: Manto, s: Superficie, filas: number, porFila: number, cual: (p: THREE.Vector3, n: THREE.Vector3, u: number, i: number) => Escama | null, sentido: 1 | -1 = -1, desde = 0.03, hasta = 0.97): Manto {
  // Van de la punta a la raíz: cada fila tapa el nacimiento de la que sigue.
  for (let f = 0; f < filas; f++) for (let k = 0; k < porFila; k++) {
    const u = desde + (hasta - desde) * (f / Math.max(1, filas - 1)), a = ((k + (f % 2) / 2) / porFila) * Math.PI * 2 + Math.PI / 2, p = s(u, a), e = 0.01;
    const largo = s(Math.min(1, u + e), a).sub(s(Math.max(0, u - e), a)).normalize(), n = s(u, a, 0.05).sub(p);
    n.addScaledVector(largo, -n.dot(largo)).normalize();
    const h = cual(p, n, u, f * porFila + k);
    if (h) m.hoja({ tramos: 3, contraste: 0.75, alza: h.largo * 0.16, grueso: h.ancho * 0.12, ...h, de: p.addScaledVector(n, -0.004), mira: n, hacia: largo.multiplyScalar(sentido) });
  }
  return m;
}
/** Placas anchas de la panza, cada una montada sobre la que sigue. `abre`: hasta dónde suben por los costados, en radianes desde abajo. */
export function placas(s: Superficie, cuantas: number, abre: number, tono: Tono, desde = 0.02, hasta = 0.98, alto = 0.03, columnas = 10): G[] {
  return Array.from({ length: cuantas }, (_, i) => {
    const paso = (hasta - desde) / cuantas, u0 = desde + paso * i;
    return completar(piel(paño(3, columnas, (u, v) => {
      const lado = v * 2 - 1, borde = Math.sqrt(Math.max(0, 1 - lado ** 6)), p = s(Math.min(1, Math.max(0, u0 + paso * (1 - u) * 1.18 - paso * 0.1)), -Math.PI / 2 + lado * abre, (0.006 + alto * Math.sin(Math.PI * (0.12 + u * 0.72))) * borde - (1 - borde) * 0.02);
      return [p.x, p.y, p.z];
    }), tono, 0.04), 'cuero');
  });
}
