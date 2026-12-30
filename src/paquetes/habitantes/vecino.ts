import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Persona as Trato, Vec3 } from '../../motor/tipos';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { Persona } from './persona';
import type { Personaje } from './personajes';

/** Lo que corre cuando la apura algo, en metros por segundo, y los lugares que mira para llegar. */
const HILO = 26, CORRE = 4.2, MIRA = 6000;

/** Lo que comparten con otros paquetes, en `juego.datos.vecinos`. */
export interface VecinosVivos {
  /** Quiénes hay en este mundo. */
  lista(): readonly { id: string; nombre: string }[];
  /** Los lleva a otro lado, donde contestan otra cosa. Con null, vuelven a su casa. */
  invitar(id: string, a: { lugar: Vec3; habla(j: Juego): void } | null): void;
  bailar(id: string): void;
}
export const vecinosDe = (j: Juego): VecinosVivos | undefined => j.datos.vecinos as VecinosVivos | undefined;

/** Alguien que vive en una isla. Lleva una lámpara: brilla más cuando tiene algo para decir. */
export class Vecino implements Interactuable {
  readonly cuerpo = new THREE.Group();
  readonly radio = 0.8;
  readonly rotulo: string;
  get nombre(): string { return this.p.nombre; }
  readonly persona: Trato;
  /** Tiene una misión nueva o una para entregar. */
  llama = false;
  /** Está en una fiesta, y le toca bailar. */
  baila = false;
  private figura: Persona;
  private hilo: THREE.Mesh;
  private seg = Math.random() * 9;
  private cerca = false;
  private charla = false;
  private readonly casa: Vec3 = [0, 0, 0];
  private ruta: Vec3[] = [];
  private donde = '';

  constructor(readonly p: Personaje, pos: Vec3, private alHablar: (j: Juego) => void) {
    this.rotulo = `Hablar con ${p.nombre}`;
    this.figura = new Persona(p);
    this.persona = { id: `habitante:${p.id}`, semilla: [...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 999983, 7), reaccionar: (r) => this.figura.reaccionar(r) };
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
    this.casa.splice(0, 3, p.x, p.y, p.z);
  }
  /** Va corriendo a un lugar, o vuelve al suyo con null. Con `ya`, o si no hay por dónde, aparece allá. */
  ir(j: Juego, hasta: Vec3 | null, ya = false): void {
    const a = hasta ?? this.casa, clave = hasta?.join() ?? '';
    if (clave === this.donde) return;
    this.donde = clave;
    const p = this.cuerpo.position, de = celdaDe(j.mundo, [p.x, p.y, p.z]), fin = celdaDe(j.mundo, a), l = !ya && de && fin ? caminoA(j.mundo, de, fin, MIRA) : null;
    this.ruta = l ? [...l.slice(1).map(([x, y, z]): Vec3 => [x + 0.5, y, z + 0.5]), a] : [];
    if (!l) p.set(...a);
  }
  private correr(dt: number): void {
    const p = this.cuerpo.position;
    let queda = CORRE * dt;
    while (queda > 0 && this.ruta.length) {
      const [x, y, z] = this.ruta[0]!, d = Math.hypot(x - p.x, z - p.z), k = d > queda ? queda / d : 1;
      if (d > 0.01) this.rumbo = Math.atan2(x - p.x, z - p.z);
      p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.y += (y - p.y) * Math.max(k, Math.min(1, dt * 12));
      queda -= d;
      if (k === 1) { p.y = y; this.ruta.shift(); }
    }
  }
  private rumbo = 0;
  /** Habla en voz alta: mueve la boca mientras dure la charla. */
  decir(texto: string): void { this.charla = true; this.figura.decir(texto); }
  centro(): Vec3 { const { x, y, z } = this.cuerpo.position; return [x, y + 0.95, z]; }
  alUsar(j: Juego): void { this.alHablar(j); }

  actualizar(j: Juego, dt: number): void {
    this.seg += dt;
    const corre = this.ruta.length > 0;
    if (corre) this.correr(dt);
    const [x, y, z] = j.jugador.ojos, p = this.cuerpo.position, lejos = Math.hypot(x - p.x, z - p.z), cerca = lejos < 9;
    const meta = corre ? this.rumbo : cerca ? Math.atan2(x - p.x, z - p.z) : Math.sin(this.seg * 0.3) * 0.7, giro = this.figura.objeto.rotation;
    // Cuando alguien se acerca, levanta las cejas y sonríe. Terminada la charla, se calla y despide con un gesto.
    if (cerca && !this.cerca && !corre) this.figura.poner('saluda', 1.8);
    this.cerca = cerca;
    if (this.charla && j.estado !== 'dialogo') { this.charla = false; this.figura.callar(); this.figura.poner('asiente', 1.8); }
    const falta = Math.atan2(Math.sin(meta - giro.y), Math.cos(meta - giro.y));
    // Primero gira la cabeza; el cuerpo la sigue más despacio.
    giro.y += falta * (1 - Math.exp(-dt * (corre ? 9 : 2.2)));
    this.figura.animar(dt, falta, cerca ? Math.atan2(p.y + 1.55 - y, lejos) : 0, this.llama);
    this.figura.caminar(dt, corre ? CORRE : 0, corre ? 1 : 0);
    this.figura.plantarse(!corre, dt);
    if (this.baila && !corre) this.figura.bailar();
    this.figura.sentir(dt);
    this.hilo.visible = this.llama;
  }
}
