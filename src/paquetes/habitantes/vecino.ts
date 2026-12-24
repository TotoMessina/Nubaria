import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { Persona } from './persona';
import type { Personaje } from './personajes';

const HILO = 26;

/** Alguien que vive en una isla. Lleva una lámpara: brilla más cuando tiene algo para decir. */
export class Vecino implements Interactuable {
  readonly cuerpo = new THREE.Group();
  readonly radio = 0.8;
  readonly rotulo: string;
  get nombre(): string { return this.p.nombre; }
  /** Tiene una misión nueva o una para entregar. */
  llama = false;
  private figura: Persona;
  private hilo: THREE.Mesh;
  private seg = Math.random() * 9;

  constructor(readonly p: Personaje, pos: Vec3, private alHablar: (j: Juego) => void) {
    this.rotulo = `Hablar con ${p.nombre}`;
    this.figura = new Persona(p);
    this.hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, HILO, 6, 1, true),
      new THREE.MeshBasicMaterial({ color: p.llama, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
    this.hilo.position.y = 6.5 + HILO / 2;
    this.cuerpo.add(this.figura.objeto, this.hilo);
    this.cuerpo.position.set(...pos);
  }
  /** Si en una partida vieja hay algo construido ahí, se para encima. */
  acomodar(j: Juego): void {
    const p = this.cuerpo.position;
    while (choca(j.mundo, p.x, p.y, p.z, 0.3, 1.5) && p.y < 63) p.y++;
  }
  centro(): Vec3 { const { x, y, z } = this.cuerpo.position; return [x, y + 0.95, z]; }
  alUsar(j: Juego): void { this.alHablar(j); }

  actualizar(j: Juego, dt: number): void {
    this.seg += dt;
    const [x, y, z] = j.jugador.ojos, p = this.cuerpo.position, lejos = Math.hypot(x - p.x, z - p.z), cerca = lejos < 9;
    const meta = cerca ? Math.atan2(x - p.x, z - p.z) : Math.sin(this.seg * 0.3) * 0.7, giro = this.figura.objeto.rotation;
    const falta = Math.atan2(Math.sin(meta - giro.y), Math.cos(meta - giro.y));
    // Primero gira la cabeza; el cuerpo la sigue más despacio.
    giro.y += falta * (1 - Math.exp(-dt * 2.2));
    this.figura.animar(dt, falta, cerca ? Math.atan2(p.y + 1.55 - y, lejos) : 0, this.llama);
    this.hilo.visible = this.llama;
  }
}
