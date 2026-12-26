import * as THREE from 'three';
import { materialModelo } from '../../render/materiales';
import { Persona } from '../habitantes/persona';
import { aspecto } from './gente';
import { frazada, sombrilla } from './modelos';
import type { Poblador } from './poblador';
import { talla } from './vida';

/** Alto del colchón. */
const COLCHON = 0.5;
/** Cuánto baja al sentarse. */
const BAJA = 0.72;
/** Lo que hace falta saber de alguien para dibujarlo. */
export type Visible = Pick<Poblador, 'datos' | 'cuerpo' | 'animo' | 'rapidez'>;
/** Cómo se ve alguien. */
export type Visto = ConstructorParameters<typeof Persona>[0];
const vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class FiguraPoblador {
  readonly objeto = new THREE.Group();
  private persona: Persona;
  private sombrilla = new THREE.Mesh(sombrilla(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.4));
  private frazada = new THREE.Mesh(frazada(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.6));
  private acostado = false;
  private sentado = false;

  /** `visto` es cómo se ve, si no sale de su semilla. */
  constructor(p: Visible, visto: Visto = aspecto(p.datos)) {
    this.persona = new Persona(visto);
    this.sombrilla.position.set(0.2, 1, 0.12);
    this.frazada.visible = false;
    this.objeto.add(this.persona.objeto, this.sombrilla, this.frazada);
    this.objeto.position.set(...p.cuerpo.pos);
  }
  /** Se cambia de ropa. */
  vestir(visto: Visto): void {
    const antes = this.persona.objeto;
    antes.removeFromParent();
    soltar(antes);
    this.persona = new Persona(visto);
    this.acostado = this.sentado = false;
    this.objeto.add(this.persona.objeto);
  }
  /** `ojos` es a quién mira si está cerca. */
  actualizar(p: Visible, ojos: readonly [number, number, number], noche: boolean, dt: number, fiesta = false): void {
    const o = this.objeto, [x, y, z] = p.cuerpo.pos, duerme = p.animo === 'duerme', cuerpo = this.persona.objeto, k = talla(p.datos);
    this.persona.crecer(k);
    this.sombrilla.visible = p.animo === 'llega';
    o.position.set(x, Math.abs(y - o.position.y) > 1.5 || p.animo === 'llega' ? y : o.position.y + (y - o.position.y) * Math.min(1, dt * 12), z);
    if (duerme !== this.acostado) {
      this.acostado = duerme;
      o.rotation.y = p.cuerpo.rumbo;
      // Boca arriba, con la cabeza en la almohada y los pies hacia +z.
      cuerpo.rotation.x = duerme ? -Math.PI / 2 : 0;
      cuerpo.position.set(0, duerme ? COLCHON + 0.1 : 0, duerme ? 1.35 - 1.7 * (1 - k) : 0);
      this.persona.dormir(duerme);
      this.frazada.visible = duerme;
    }
    if (duerme) { o.position.y = y; o.rotation.y = p.cuerpo.rumbo; return; }
    const dx = ojos[0] - x, dz = ojos[2] - z, lejos = Math.hypot(dx, dz), v = p.rapidez, mira = lejos < 5 && v < 0.2;
    o.rotation.y += vuelta((mira ? Math.atan2(dx, dz) : p.cuerpo.rumbo) - o.rotation.y) * (1 - Math.exp(-dt * (mira ? 2.5 : 7)));
    this.persona.animar(dt, lejos < 7 ? vuelta(Math.atan2(dx, dz) - o.rotation.y) : 0, lejos < 7 ? Math.atan2(y + 1.55 * k - ojos[1], lejos) : 0, noche);
    this.persona.caminar(dt, v);
    if (p.animo === 'sentado' || this.sentado) { this.sentado = p.animo === 'sentado'; this.persona.sentar(this.sentado); cuerpo.position.y = this.sentado ? -BAJA * k : 0; }
    if (p.animo === 'trabaja' && !mira) this.persona.trabajar();
    if (fiesta && p.animo === 'quieto') this.persona.bailar();
  }
  liberar(): void { soltar(this.objeto); }
}
function soltar(o: THREE.Object3D): void { o.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); for (const m of [x.material].flat()) (m as THREE.Material).dispose(); } }); }
