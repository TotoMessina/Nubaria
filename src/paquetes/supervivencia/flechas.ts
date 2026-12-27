import * as THREE from 'three';
import { rayo, rayoEsfera } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { flecha } from './modelos';

const GRAVEDAD = 12, DURA = 6, MAXIMO = 24;
/** Chance de que una flecha clavada se pueda volver a usar. */
const SANA = 0.8;

export interface Vuelo { pos: Vec3; vel: Vec3; dano: number; /** De quien juega, o de un esqueleto. */ mia: boolean; reloj: number; /** Qué decir si vence a quien juega. */ causa?: string }

/** Mueve una flecha. Devuelve contra qué dio: un bloque, algo vivo, quien juega, o nada. */
export function volar(f: Vuelo, m: Mundo, dt: number, vivos: Iterable<Golpeable>, pies: Vec3): { punto: Vec3; dir: Vec3; bloque?: boolean; quien?: Golpeable; yo?: boolean } | null {
  f.vel[1] -= GRAVEDAD * dt;
  const rapidez = Math.hypot(...f.vel), dir = f.vel.map((v) => v / rapidez) as Vec3, o = f.pos;
  const pared = rayo(m, o, dir, rapidez * dt, true);
  let lejos = pared ? Math.hypot(...pared.punto.map((v, i) => v - o[i]!)) : rapidez * dt, quien: Golpeable | undefined, yo = false;
  if (f.mia) for (const g of vivos) { const t = rayoEsfera(o, dir, g.centro(), g.radio + 0.12); if (t !== null && t <= lejos) { lejos = t; quien = g; } }
  else for (const alto of [0.45, 1.25]) { const t = rayoEsfera(o, dir, [pies[0], pies[1] + alto, pies[2]], 0.45); if (t !== null && t <= lejos) { lejos = t; yo = true; } }
  const punto = o.map((v, i) => v + dir[i]! * lejos) as Vec3;
  f.pos = punto;
  return quien ? { punto, dir, quien } : yo ? { punto, dir, yo } : pared ? { punto, dir, bloque: true } : null;
}

/** Las que están en el aire, con su dibujo. */
export class Flechas {
  readonly lista: Vuelo[] = [];
  private mallas: THREE.InstancedMesh;
  private apunta = new THREE.Object3D();
  constructor(j: Juego, private num: number) {
    this.mallas = new THREE.InstancedMesh(flecha(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }), MAXIMO);
    this.mallas.count = 0;
    this.mallas.frustumCulled = false;
    j.render.objetos.add(this.mallas);
  }
  disparar(pos: Vec3, vel: Vec3, dano: number, mia: boolean, causa?: string): void {
    if (this.lista.length >= MAXIMO) this.lista.shift();
    this.lista.push({ pos: [...pos], vel: [...vel], dano, mia, reloj: DURA, ...(causa ? { causa } : {}) });
  }
  actualizar(j: Juego, dt: number): void {
    for (let i = this.lista.length - 1; i >= 0; i--) {
      const f = this.lista[i]!, da = volar(f, j.mundo, dt, j.golpeables, j.jugador.pos);
      if (!da && (f.reloj -= dt) > 0 && f.pos[1] > -10) continue;
      this.lista.splice(i, 1);
      if (!da) continue;
      const { punto, dir } = da;
      if (da.quien) da.quien.alGolpear(j, dir, { dano: f.dano, empuje: 0.7, congela: 0 });
      else if (da.yo) j.herir(f.dano, f.causa ?? 'Te alcanzó la flecha de un esqueleto.', { empuje: [dir[0] * 4, 1.5, dir[2] * 4] });
      else if (f.mia && !j.creativo && Math.random() < SANA) j.caidos.soltar(this.num, 1, [punto[0] - dir[0] * 0.3, punto[1] - dir[1] * 0.3, punto[2] - dir[2] * 0.3]);
      sonar({ tono: da.bloque ? 260 : 520, hasta: 140, dura: 0.09, onda: 'triangle', volumen: 0.07 });
    }
    this.mallas.visible = this.lista.length > 0;
    this.mallas.count = this.lista.length;
    this.lista.forEach((f, i) => {
      this.apunta.position.set(...f.pos);
      this.apunta.lookAt(f.pos[0] + f.vel[0], f.pos[1] + f.vel[1], f.pos[2] + f.vel[2]);
      this.apunta.updateMatrix();
      this.mallas.setMatrixAt(i, this.apunta.matrix);
    });
    if (this.lista.length) this.mallas.instanceMatrix.needsUpdate = true;
  }
}
