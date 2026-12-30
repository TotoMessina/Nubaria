import * as THREE from 'three';
import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { CENTRO } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Golpe, Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { anillo, Lagrima, liberar, llorar } from './ataques';
import { Combate, NUDOS, type Suceso } from './combate';
import { Cuerpo } from './cuerpo';

const RONDA = 23, ALTURA = 6, GOLPE_RADIO = 4.6, DANO_CAIDA = 3, EMPUJE = 12, LEJOS = 60, BAJA = 0.6, CALMA = 11;
/** Bajo grave mientras dura el encuentro, en Hz. */
const PULSO = [110, 110, 131, 110, 98, 110, 147, 131];

/** Una visita del Hondo a la isla de un faro. */
export class Encuentro {
  readonly combate: Combate;
  readonly cuerpo = new Cuerpo(true);
  private marca = anillo(GOLPE_RADIO, '#ffd36b');
  private lagrimas: Lagrima[] = [];
  private rumbo: number;
  private seVa = 0;
  private compas = 0;
  private nota = 0;
  private nudo: Golpeable;
  /** Se le canta apuntándole a él o al faro. */
  private cantables: Interactuable[];

  constructor(private j: Juego, private faro: Vec3, rotos: number, private alRomper: (rotos: number) => void, alCantar: () => void) {
    this.combate = new Combate(rotos);
    const [x, y, z] = faro;
    // Viene desde afuera del archipiélago.
    this.rumbo = Math.atan2(z - CENTRO, x - CENTRO);
    this.cuerpo.objeto.position.set(x + Math.cos(this.rumbo) * RONDA, -14, z + Math.sin(this.rumbo) * RONDA);
    this.marca.position.set(x + 0.5, y - 0.94, z + 0.5);
    this.marca.visible = false;
    j.render.objetos.add(this.cuerpo.objeto, this.marca);
    this.nudo = { nombre: 'El Hondo', radio: 1.15, centro: () => this.cuerpo.dondeNudo(this.combate.rotos), alGolpear: (_, d, g) => this.golpeado(d, g) };
    const cantable = (radio: number, centro: () => Vec3): Interactuable => ({ nombre: 'El Hondo', radio, centro, rotulo: 'Cantarle al Hondo', alUsar: alCantar });
    this.cantables = [cantable(6.5, () => this.cuerpo.objeto.position.toArray() as Vec3), cantable(0.95, () => [x + 0.5, y + 0.5, z + 0.5])];
    sonar({ tono: 45, hasta: 85, dura: 3, onda: 'sawtooth', volumen: 0.07 });
  }

  get consejo(): string {
    switch (this.combate.fase) {
      case 'sube': return 'algo enorme sube de la bruma';
      case 'lagrimas': return 'salí de los círculos';
      case 'suspiro': return 'toma aire: ponete detrás de un bloque';
      case 'avisa': return 'se va a posar: alejate del faro';
      case 'posado': return 'pegale al nudo encendido';
      case 'calma': return 'acercate y cantale';
    }
  }
  irse(): void { if (!this.seVa) { this.seVa = 4; this.soltar(); } }
  private soltar(): void { this.j.golpeables.delete(this.nudo); for (const c of this.cantables) this.j.interactuables.delete(c); this.marca.visible = false; }

  /** Devuelve false cuando se fue del todo. */
  actualizar(dt: number): boolean {
    const { j, combate: c } = this, [fx, fy, fz] = this.faro, [x, , z] = j.jugador.pos;
    this.lagrimas = this.lagrimas.filter((l) => l.actualizar(j, dt) || (j.render.objetos.remove(l.objeto), false));
    if (Math.hypot(x - fx, z - fz) > LEJOS) this.irse();
    const o = this.cuerpo.objeto, k = (r: number) => 1 - Math.exp(-dt * r);
    if (this.seVa) {
      this.seVa -= dt;
      o.position.y -= dt * 9;
      this.cuerpo.animar(dt, c.rotos, false, false);
      if (this.seVa > 0) return true;
      this.quitar();
      return false;
    }
    for (const s of c.avanzar(dt)) this.suceder(s);
    // Empieza a bajar antes del impacto, para llegar justo cuando golpea.
    const posado = c.fase === 'posado' || (c.fase === 'avisa' && c.reloj < BAJA);
    if (c.fase === 'calma') {
      // Se aparta un poco, para que se lo vea entero mirando a quien juega: de costado, que es donde tiene los ojos.
      o.position.lerp(new THREE.Vector3(fx + 0.5 + Math.cos(this.rumbo) * CALMA, fy + 2, fz + 0.5 + Math.sin(this.rumbo) * CALMA), k(1.5));
      this.girar(Math.atan2(x - o.position.x, z - o.position.z) + 0.95, k(2));
    } else if (posado) {
      const { pos, giro } = this.cuerpo.posar(this.punto(), this.rumbo, c.rotos);
      o.position.lerp(pos, k(8));
      this.girar(giro, k(8));
    } else {
      this.rumbo += dt * 0.16;
      const inhala = c.fase === 'suspiro' ? -3 : 0;
      o.position.lerp(new THREE.Vector3(fx + Math.cos(this.rumbo) * (RONDA + inhala), fy + ALTURA, fz + Math.sin(this.rumbo) * (RONDA + inhala)), k(c.fase === 'sube' ? 1 : 2.2));
      this.girar(Math.atan2(x - o.position.x, z - o.position.z), k(2));
    }
    if (c.fase === 'avisa') this.marca.material.opacity = 0.45 + Math.abs(Math.sin(c.reloj * 7)) * 0.5;
    this.cuerpo.animar(dt, c.rotos, c.fase === 'posado', c.fase === 'calma');
    this.latir(dt);
    return true;
  }
  quitar(): void {
    this.soltar();
    for (const o of [this.cuerpo.objeto, this.marca, ...this.lagrimas.map((l) => l.objeto)]) { this.j.render.objetos.remove(o); liberar(o); }
  }

  /** Al lado del faro, donde siempre hay lugar para pararse. */
  private punto(): Vec3 { const [x, y, z] = this.faro; return [x + 0.5 + Math.cos(this.rumbo) * 2.3, y + 0.45, z + 0.5 + Math.sin(this.rumbo) * 2.3]; }
  private girar(meta: number, k: number): void { const r = this.cuerpo.objeto.rotation; r.y += Math.atan2(Math.sin(meta - r.y), Math.cos(meta - r.y)) * k; }

  private suceder(s: Suceso): void {
    const { j } = this, [fx, fy, fz] = this.faro, p = j.jugador.pos, o = this.cuerpo.objeto.position;
    switch (s) {
      case 'llora': {
        const nuevas = llorar(j, 4 + this.combate.rotos);
        this.lagrimas.push(...nuevas);
        if (nuevas.length) j.render.objetos.add(...nuevas.map((l) => l.objeto));
        sonar({ tono: 620, hasta: 330, dura: 1.1, volumen: 0.06 });
        break;
      }
      case 'inhala': sonar({ tono: 90, hasta: 360, dura: 1.6, onda: 'sawtooth', volumen: 0.035 }); break;
      case 'sopla': {
        const d = new THREE.Vector3(p[0] - o.x, 0, p[2] - o.z).normalize();
        sonar({ tono: 300, hasta: 60, dura: 1, onda: 'sawtooth', volumen: 0.06 });
        // Un bloque a la altura del pecho, del lado del que sopla, alcanza para cubrirse.
        if (rayo(j.mundo, [p[0], p[1] + 0.9, p[2]], [-d.x, 0, -d.z], 2.5, true)) j.avisar('El bloque te cubrió del suspiro.', 1800);
        else { j.jugador.empujar([d.x * EMPUJE, 5, d.z * EMPUJE]); j.render.cuerpo.sacudir(d.x); }
        break;
      }
      case 'avisa': this.marca.visible = true; sonar({ tono: 130, hasta: 260, dura: 1.7, volumen: 0.1 }); break;
      case 'cae': {
        this.marca.visible = false;
        j.golpeables.add(this.nudo);
        sonar({ tono: 95, hasta: 38, dura: 0.8, onda: 'triangle', volumen: 0.16 });
        j.render.cuerpo.golpear(9);
        const dx = p[0] - fx - 0.5, dz = p[2] - fz - 0.5, l = Math.hypot(dx, dz);
        if (l < GOLPE_RADIO && Math.abs(p[1] - fy + 1) < 4) j.herir(DANO_CAIDA, 'La ballena se te posó encima.', { empuje: [(dx / (l || 1)) * 8, 6, (dz / (l || 1)) * 8] });
        break;
      }
      case 'levanta': j.golpeables.delete(this.nudo); break;
      case 'calma': this.calmar();
    }
  }
  private golpeado(d: Vec3, g: Golpe): void {
    const { j } = this, n = this.nudo.centro(), r = this.combate.golpear(g.dano);
    if (!r) return;
    j.render.particulas.estallar([n[0] - 0.5 - d[0], n[1] - 0.5, n[2] - 0.5 - d[2]], { arriba: '#d8b67c', lado: '#8f7347' }, r === 'dano' ? 8 : 45);
    if (r === 'dano') return;
    j.golpeables.delete(this.nudo);
    this.alRomper(this.combate.rotos);
    [330, 440, 660].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.09, demora: i * 0.09 }));
    if (r === 'calma') this.calmar(); else j.avisar(`Cortaste un nudo. ${NUDOS - this.combate.rotos === 1 ? 'Queda uno' : `Quedan ${NUDOS - this.combate.rotos}`}.`, 2500);
  }
  private calmar(): void {
    for (const c of this.cantables) this.j.interactuables.add(c);
    this.j.avisar('La ballena quedó libre y te mira. No estaba enojada: estaba atrapada. Acercate y cantale.', 7000);
  }
  private latir(dt: number): void {
    if (this.combate.fase === 'calma' || (this.compas -= dt) > 0) return;
    this.compas = 0.46 - this.combate.rotos * 0.03;
    sonar({ tono: PULSO[this.nota++ % PULSO.length]!, dura: 0.3, onda: 'triangle', volumen: 0.06 });
  }
}
