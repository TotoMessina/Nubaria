import * as THREE from 'three';
import { choca, rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpe, Golpeable, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';

const VIDA = 3, DANO = 2, LEJOS = 45;
const RONDA = 3.4, EMBISTE = 11, HUYE = 5;
const COLORES = { arriba: '#77748a', lado: '#2b2a35' } as const;

type Animo = 'acecha' | 'avisa' | 'embiste' | 'retrocede' | 'seVa';

/** Una cinta de bruma con una ranura encendida. Avisa antes de embestir. */
export class Jiron implements Golpeable {
  readonly cuerpo = new THREE.Group();
  readonly radio = 0.75;
  private pedazos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  private helado = 0;
  private ranura: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private vel = new THREE.Vector3();
  private rumbo = new THREE.Vector3();
  private animo: Animo = 'acecha';
  private reloj = 1.5;
  private vida = VIDA;
  private seg = Math.random() * 10;
  private presencia = 0;
  private lado = Math.random() < 0.5 ? 1 : -1;

  constructor(pos: Vec3) {
    const m = materialModelo({ color: '#2b2a35', emissive: '#4b4a66', emissiveIntensity: 0.12, transparent: true, opacity: 0.82, roughness: 1 });
    for (let i = 0; i < 6; i++) {
      const t = 1 - i / 7, p = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 * t), m);
      p.scale.set(1, 0.75, 0.45);
      this.pedazos.push(p);
    }
    this.ranura = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.06), new THREE.MeshBasicMaterial({ color: '#ff7d61', fog: false }));
    this.ranura.position.set(0, 0, 0.27);
    this.cuerpo.add(...this.pedazos, this.ranura);
    this.cuerpo.position.set(...pos);
    this.cuerpo.scale.setScalar(0.01);
  }
  centro(): Vec3 { return this.cuerpo.position.toArray() as Vec3; }
  enterrado(j: Juego): boolean { return this.toca(j, this.cuerpo.position); }
  irse(): void { this.cambiar('seVa', 1); }
  liberar(): void {
    this.cuerpo.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }

  alGolpear(j: Juego, d: Vec3, g: Golpe): void {
    if (this.animo === 'seVa' || !this.vida) return;
    this.vida = Math.max(0, this.vida - g.dano);
    this.helado = Math.max(this.helado, g.congela);
    this.vel.set(d[0] * 9 * g.empuje, 2.5 * g.empuje, d[2] * 9 * g.empuje);
    this.cambiar('retrocede', 0.9);
    const p = this.centro();
    j.render.particulas.estallar([p[0] - 0.5, p[1] - 0.5, p[2] - 0.5], COLORES, this.vida ? 8 : 30);
    if (this.vida) return;
    j.eventos.emitir('criatura:vencida', { tipo: 'jiron' });
    sonar({ tono: 700, hasta: 180, dura: 0.5, volumen: 0.1 });
    if (Math.random() < 0.5) {
      j.inventario.sumar(j.registro.num('base:esquirla'));
      j.avisar('El jirón se deshizo y dejó una esquirla.', 2000);
    }
  }

  /** Devuelve false cuando ya no está. */
  actualizar(j: Juego, dt: number): boolean {
    if (this.vida <= 0) return false;
    const p = this.cuerpo.position, [x, y, z] = j.jugador.pos, meta = new THREE.Vector3(x, y + 1.1, z).sub(p), dist = meta.length();
    this.seg += dt;
    this.reloj -= dt;
    if (!j.esNoche || j.nocheEnCalma || dist > LEJOS) this.animo = 'seVa';
    this.presencia = Math.max(0, Math.min(1, this.presencia + (this.animo === 'seVa' ? -dt : dt) * 0.8));
    if (this.animo === 'seVa' && !this.presencia) return false;

    this.pedazos[0]!.material.emissive.set(this.helado > 0 ? '#9fd4f2' : '#5a48b0');
    if (this.helado > 0) { this.helado -= dt; this.cuerpo.scale.setScalar(Math.max(0.01, this.presencia)); return true; }

    const luz = j.mundo.luzFuerte(this.centro());
    if (luz && this.animo !== 'seVa') {
      // La luz lo empuja hacia afuera aunque esté embistiendo.
      this.empujarDesde(luz.pos, dt);
      if (this.animo !== 'acecha') this.cambiar('acecha', 1.5);
    } else this.decidir(j, dt, meta, dist);
    this.mover(j, dt);
    this.animar(dt, x, z);
    return true;
  }

  private decidir(j: Juego, dt: number, meta: THREE.Vector3, dist: number): void {
    const hacia = meta.clone().normalize(), suave = (r: number) => 1 - Math.exp(-dt * r);
    switch (this.animo) {
      case 'acecha': {
        // Se acerca de costado, y ronda si ya está cerca.
        const costado = new THREE.Vector3(-hacia.z, Math.sin(this.seg * 1.7) * 0.4, hacia.x).multiplyScalar(this.lado * 0.7);
        this.vel.lerp(hacia.multiplyScalar(dist > 4.5 ? 1 : -0.3).add(costado).normalize().multiplyScalar(RONDA), suave(2.5));
        if (dist < 6 && this.reloj <= 0 && this.ve(j) && !j.mundo.luzFuerte(j.jugador.pos)) {
          this.cambiar('avisa', 0.65);
          sonar({ tono: 240, hasta: 560, dura: 0.55, volumen: 0.07 });
        }
        break;
      }
      case 'avisa':
        this.vel.multiplyScalar(1 - suave(8));
        if (this.reloj <= 0) { this.rumbo.copy(hacia); this.cambiar('embiste', 0.7); }
        break;
      case 'embiste':
        this.vel.copy(this.rumbo).multiplyScalar(EMBISTE);
        if (dist < 1.15 && this.ve(j)) {
          j.herir(DANO, 'Un jirón te alcanzó.', { empuje: [this.rumbo.x * 7, 4, this.rumbo.z * 7] });
          this.cambiar('retrocede', 1.6);
        } else if (this.reloj <= 0) this.cambiar('retrocede', 1);
        break;
      case 'retrocede':
        this.vel.lerp(hacia.multiplyScalar(-2.5), suave(3));
        if (this.reloj <= 0) this.cambiar('acecha', 1 + Math.random());
        break;
      case 'seVa':
        this.vel.lerp(hacia.set(0, -2, 0), suave(2));
    }
  }
  private cambiar(a: Animo, reloj: number): void {
    if (this.animo === 'seVa') return;
    if (a === 'acecha') this.lado = -this.lado;
    this.animo = a;
    this.reloj = reloj;
  }
  private empujarDesde(luz: Vec3, dt: number): void {
    const fuera = this.cuerpo.position.clone().sub(new THREE.Vector3(...luz)).normalize().multiplyScalar(HUYE);
    this.vel.lerp(fuera, 1 - Math.exp(-dt * 6));
  }
  /** No ataca a través de los bloques. */
  private ve(j: Juego): boolean {
    const o = j.jugador.ojos, d = this.cuerpo.position.clone().sub(new THREE.Vector3(...o)), l = d.length();
    return l < 0.01 || !rayo(j.mundo, o, d.divideScalar(l).toArray() as Vec3, l, true);
  }
  private toca(j: Juego, p: THREE.Vector3): boolean { return choca(j.mundo, p.x, p.y - 0.4, p.z, 0.35, 0.8); }
  private mover(j: Juego, dt: number): void {
    const p = this.cuerpo.position, atascado = this.toca(j, p);
    if (atascado) { p.y += dt * 4; return; }
    let choque = false;
    for (const e of ['x', 'y', 'z'] as const) {
      const q = p.clone();
      q[e] += this.vel[e] * dt;
      if (this.toca(j, q)) { choque ||= e !== 'y'; if (e === 'y') this.vel.y = 0; } else p.copy(q);
    }
    // Contra una pared, trepa.
    if (choque && this.animo === 'acecha') this.vel.y = 3;
  }
  private animar(dt: number, x: number, z: number): void {
    const p = this.cuerpo.position, tenso = this.animo === 'avisa' || this.animo === 'embiste';
    this.cuerpo.rotation.y = Math.atan2(x - p.x, z - p.z);
    this.cuerpo.scale.setScalar(Math.max(0.01, this.presencia * (this.animo === 'avisa' ? 1.12 + Math.sin(this.seg * 40) * 0.05 : 1)));
    this.pedazos.forEach((m, i) => {
      m.position.set(Math.sin(this.seg * 3 - i * 0.7) * 0.09 * i, -i * 0.27, -i * (tenso ? 0.26 : 0.1));
      m.rotation.y += dt * (i % 2 ? 1.4 : -1.1) * (i ? 1 : 0);
    });
    this.ranura.scale.set(tenso ? 2.2 : 1, tenso ? 1.35 : 1, 1);
    this.ranura.material.color.set(tenso ? '#ffd36b' : '#ff7d61');
  }
}
