import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { ANCHO } from '../../motor/mundo';
import type { DefBioma, Vec3 } from '../../motor/tipos';

const GOTAS = 900, RAFAGAS = 45, LADO = 26, ALTO = 20;
const CAIDA_LLUVIA = 19;

/** Repite una coordenada alrededor de un centro, para que la lluvia siga a quien juega. */
const envolver = (a: number, centro: number, largo: number) => centro + ((((a - centro) % largo) + largo * 1.5) % largo) - largo / 2;
const bajoTecho = (j: Juego, x: number, y: number, z: number) => {
  const a = Math.floor(x), c = Math.floor(z);
  return a >= 0 && c >= 0 && a < ANCHO && c < ANCHO && y < j.mundo.techo[a + ANCHO * c]! + 1;
};

/** Lo que cae (rayitas o copos, según el bioma) y las ráfagas que muestran hacia dónde sopla. */
export class Precipitacion {
  readonly objeto = new THREE.Group();
  private gotas = Array.from({ length: GOTAS }, () => [Math.random() * LADO, Math.random() * ALTO, Math.random() * LADO] as Vec3);
  private soplos = Array.from({ length: RAFAGAS }, () => [Math.random() * LADO, Math.random() * ALTO, Math.random() * LADO] as Vec3);
  private lluvia = lineas(GOTAS, '#cfe6f5');
  private rafagas = lineas(RAFAGAS, '#ffffff');
  private copos = new THREE.Points(geometria(GOTAS), new THREE.PointsMaterial({ transparent: true, depthWrite: false }));

  constructor() {
    this.copos.frustumCulled = false;
    this.objeto.add(this.lluvia, this.rafagas, this.copos);
  }

  actualizar(j: Juego, dt: number, seg: number, cantidad: number, viento: Vec3, que: DefBioma['precipitacion']): void {
    const o = j.jugador.ojos, n = Math.round(GOTAS * cantidad), caida = que?.caida ?? CAIDA_LLUVIA;
    // Los copos se mueven con el aire y se bambolean; las gotas caen casi derechas.
    const arrastre = que ? 0.8 : 0.6, largo = 0.035;
    const objeto = que ? this.copos : this.lluvia, p = objeto.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.copos.visible = !!que; this.lluvia.visible = !que;
    let v = 0;
    for (let i = 0; i < n; i++) {
      const g = this.gotas[i]!, vaiven = que ? Math.sin(seg * 1.3 + i) * 0.5 : 0;
      g[0] = envolver(g[0] + (viento[0] * arrastre + vaiven) * dt, o[0], LADO);
      g[1] = envolver(g[1] - caida * (0.85 + (i % 7) * 0.05) * dt, o[1], ALTO);
      g[2] = envolver(g[2] + viento[2] * arrastre * dt, o[2], LADO);
      if (bajoTecho(j, ...g)) continue;
      p.setXYZ(v++, ...g);
      if (!que) p.setXYZ(v++, g[0] - viento[0] * arrastre * largo, g[1] + caida * largo, g[2] - viento[2] * arrastre * largo);
    }
    objeto.geometry.setDrawRange(0, v);
    p.needsUpdate = true;
    if (que) { this.copos.material.color.set(que.color); this.copos.material.size = que.tamano; }
    this.lluvia.material.opacity = 0.22;
    this.copos.material.opacity = 0.9;
    this.soplar(j, dt, viento, o);
  }

  private soplar(j: Juego, dt: number, viento: Vec3, o: Vec3): void {
    const fuerza = Math.hypot(viento[0], viento[2]), p = this.rafagas.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.rafagas.material.opacity = Math.max(0, Math.min(0.4, (fuerza - 2) * 0.12));
    this.rafagas.visible = this.rafagas.material.opacity > 0;
    if (!this.rafagas.visible) return;
    let v = 0;
    this.soplos.forEach((s, i) => {
      for (const e of [0, 2] as const) s[e] = envolver(s[e] + viento[e] * 2.2 * dt, o[e], LADO);
      s[1] = envolver(s[1], o[1], ALTO);
      if (bajoTecho(j, ...s)) return;
      const l = 0.18 + (i % 5) * 0.05;
      p.setXYZ(v++, ...s);
      p.setXYZ(v++, s[0] - viento[0] * l, s[1], s[2] - viento[2] * l);
    });
    this.rafagas.geometry.setDrawRange(0, v);
    p.needsUpdate = true;
  }
}

function geometria(vertices: number): THREE.BufferGeometry {
  const a = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.BufferGeometry().setAttribute('position', a);
  g.setDrawRange(0, 0);
  return g;
}
function lineas(cantidad: number, color: string) {
  const l = new THREE.LineSegments(geometria(cantidad * 2), new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }));
  l.frustumCulled = false;
  return l;
}
