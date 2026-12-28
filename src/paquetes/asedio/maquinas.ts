import type * as THREE from 'three';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { Andador } from '../propiedades/escena';
import type { Batalla } from './batalla';
import { escala, globos, malla, marca, Objeto } from './dibujo';
import { vidaDe } from './reglas';
import { baranda, type Brecha, type Subida } from './terreno';

const medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5], plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BAJA = 3.6, ALTO = 15;

/** Una escalera apoyada en la muralla. Se tira abajo a golpes, o empujándola desde arriba. */
export class Escala {
  viva = true;
  private vida = 4;
  private cae = 0;
  private readonly obj: Objeto;
  private readonly blanco: Golpeable;
  private readonly charla: Interactuable;
  readonly alto: number;
  constructor(private b: Batalla, readonly s: Subida) {
    const { j } = b, { base, cima } = s;
    this.alto = cima[1] - base[1];
    this.obj = new Objeto(j, escala(this.alto));
    this.obj.poner([base[0] + 0.5, base[1], base[2] + 0.5], Math.atan2(base[0] - cima[0], base[2] - cima[2]));
    this.obj.grupo.rotation.order = 'YXZ';
    this.inclinar(0);
    const c = medio(base), arriba: Vec3 = [c[0] + (cima[0] - base[0]) * 0.4, cima[1] + 0.2, c[2] + (cima[2] - base[2]) * 0.4];
    // Se le puede pegar en toda su altura: el blanco está donde mira quien juega.
    this.blanco = { radio: 0.6, nombre: 'Escalera de asedio', cosa: true, centro: () => [c[0], Math.max(base[1] + 0.6, Math.min(cima[1], j.jugador.ojos[1])), c[2]], alGolpear: (_, __, g) => { this.vida -= g.dano; sonar({ tono: 200, hasta: 120, dura: 0.1, onda: 'square', volumen: 0.05 }); if (this.vida <= 0) this.caer(); } };
    this.charla = { radio: 0.8, nombre: 'Escalera de asedio', rotulo: 'Empujar la escalera', centro: () => arriba, alUsar: () => this.caer() };
    j.golpeables.add(this.blanco); j.interactuables.add(this.charla);
    sonar({ tono: 170, hasta: 90, dura: 0.25, onda: 'triangle', volumen: 0.12 });
  }
  private inclinar(k: number): void { this.obj.grupo.rotation.x = -Math.atan2(0.5, this.alto) + k * 1.7; }
  caer(): void { if (!this.viva) return; this.viva = false; this.soltar(); this.b.cayoEscala(this); sonar({ tono: 300, hasta: 70, dura: 0.6, onda: 'sawtooth', volumen: 0.06 }); }
  private soltar(): void { this.b.j.golpeables.delete(this.blanco); this.b.j.interactuables.delete(this.charla); }
  /** Devuelve false cuando ya terminó de caer. */
  actualizar(dt: number): boolean { if (this.viva) return true; this.cae += dt * 1.4; this.inclinar(this.cae ** 2); return this.cae < 1; }
  liberar(): void { this.viva = false; this.soltar(); this.obj.liberar(); }
}

/** Lo común a las dos máquinas: bajan con globos, aguantan golpes y se desarman. */
abstract class Maquina {
  viva = true;
  protected vida: number;
  protected baja = ALTO;
  protected readonly obj: Objeto;
  private readonly globo = globos();
  private readonly blanco: Golpeable;
  protected readonly a: Andador;
  constructor(protected b: Batalla, tipo: 'ariete' | 'catapulta', readonly nombre: string, pos: Vec3, ...partes: THREE.Object3D[]) {
    this.vida = Math.ceil(vidaDe(tipo, b.nivel) * (b.ayudas.sabotaje ? 0.5 : 1));
    this.a = new Andador(medio(pos));
    this.obj = new Objeto(b.j, ...partes, this.globo);
    this.blanco = { radio: 1.2, nombre, hostil: true, cosa: true, centro: () => [this.a.pos[0], this.a.pos[1] + this.baja + 1, this.a.pos[2]], alGolpear: (_, __, g) => this.recibir(g.dano) };
    b.j.golpeables.add(this.blanco);
  }
  recibir(dano: number): void {
    if (!this.viva) return;
    const { j } = this.b;
    this.vida -= dano;
    j.render.particulas.estallar([this.a.pos[0] - 0.5, this.a.pos[1] + 0.6, this.a.pos[2] - 0.5], { arriba: '#8a6440', lado: '#5f4329' }, 8);
    sonar({ tono: 160, hasta: 90, dura: 0.12, onda: 'square', volumen: 0.06 });
    if (this.vida <= 0) this.romper();
  }
  get pos(): Readonly<Vec3> { return this.a.pos; }
  private romper(): void { if (!this.viva) return; this.viva = false; const [x, y, z] = this.a.pos; for (const h of [0, 1]) this.b.j.render.particulas.estallar([x - 0.5, y + h, z - 0.5], { arriba: '#8a6440', lado: '#6b4a86' }, 30); sonar({ tono: 220, hasta: 50, dura: 0.6, onda: 'sawtooth', volumen: 0.09 }); this.b.dice(`${this.nombre === 'Ariete' ? 'El ariete' : 'La catapulta'} quedó en pedazos.`); }
  actualizar(dt: number): boolean {
    if (!this.viva) return false;
    if (this.baja > 0) { this.baja = Math.max(0, this.baja - BAJA * dt); if (!this.baja) this.globo.visible = false; } else this.obra(dt);
    this.obj.poner([this.a.pos[0], this.a.pos[1] + this.baja, this.a.pos[2]], this.a.rumbo);
    return true;
  }
  protected abstract obra(dt: number): void;
  liberar(): void { this.viva = false; this.b.j.golpeables.delete(this.blanco); this.obj.liberar(); }
}

/** Va despacio hasta la muralla, o hasta el puente levantado, y abre un agujero. */
export class Ariete extends Maquina {
  private brecha: Brecha | null = null;
  private espera = 0;
  private golpe = 0;
  private readonly tronco: THREE.Mesh;
  /** Ya no tiene qué romper. */
  listo = false;
  constructor(b: Batalla, pos: Vec3) { const t = malla('tronco'); super(b, 'ariete', 'Ariete', pos, malla('ariete'), t); this.tronco = t; t.position.y = 0.95; }
  protected obra(dt: number): void {
    const { b, a } = this;
    if (this.listo) return;
    if (!this.brecha) {
      const de = celdaDe(b.j.mundo, a.pos);
      for (const q of b.brechas()) { const r = de && caminoA(b.j.mundo, de, q.base, 5000, baranda(b.j.mundo)); if (r) { this.brecha = q; a.ruta = r.slice(1); break; } }
      if (!this.brecha) this.listo = true;
      return;
    }
    if (a.ruta.length) { a.avanzar(dt, 1.4); return; }
    const m = medio(this.brecha.mira);
    a.rumbo = Math.atan2(m[0] - a.pos[0], m[2] - a.pos[2]);
    this.golpe = Math.max(0, this.golpe - dt * 2.5);
    this.tronco.position.z = this.espera < 0.5 ? -0.6 * (1 - this.espera / 0.5) : this.golpe * 0.7;
    if ((this.espera -= dt) > 0) return;
    this.espera = 2.6; this.golpe = 1;
    sonar({ tono: 90, hasta: 45, dura: 0.35, onda: 'sine', volumen: 0.3 });
    // De a dos bloques por golpe, de afuera hacia adentro.
    const capa = this.brecha.bloques[0];
    if (capa) b.romper(capa.splice(0, 2));
    if (!capa?.length) this.brecha.bloques.shift();
    if (!this.brecha.bloques.length) { this.listo = true; b.dice('¡El ariete abrió un agujero en la muralla!'); }
  }
}

/** Queda lejos y tira piedras a la muralla. Donde va a caer cada una se ve antes una marca. */
export class Catapulta extends Maquina {
  private espera = 5;
  private readonly brazo: THREE.Mesh;
  private tiro: { t: number; de: Vec3; a: Vec3; piedra: Objeto; aro: Objeto } | null = null;
  constructor(b: Batalla, pos: Vec3) { const z = malla('brazo'); super(b, 'catapulta', 'Catapulta', pos, malla('catapulta'), z); this.brazo = z; z.position.y = 0.95; this.a.rumbo = Math.atan2(b.trono[0] - pos[0], b.trono[2] - pos[2]); }
  protected obra(dt: number): void {
    const { b } = this, { j } = b;
    this.espera -= dt;
    this.brazo.rotation.x = this.espera > 7 ? 1.2 * Math.min(1, (8.5 - this.espera) * 6) : 1.2 * Math.max(0, (this.espera - 3) / 4);
    if (this.espera <= 0) {
      this.espera = 8.5;
      const a = b.dondeTirar();
      if (a) {
        const de: Vec3 = [this.a.pos[0], this.a.pos[1] + 2.4, this.a.pos[2]], piedra = new Objeto(j, malla('bala')), aro = new Objeto(j, marca());
        // La marca va en el piso, que es de donde hay que correrse.
        aro.poner([a[0] + 0.5, a[1] + 1.06, a[2] + 0.5]);
        this.a.rumbo = Math.atan2(a[0] - de[0], a[2] - de[2]);
        this.tiro = { t: 0, de, a, piedra, aro };
        sonar({ tono: 130, hasta: 380, dura: 0.3, onda: 'sawtooth', volumen: 0.07 });
      }
    }
    const t = this.tiro;
    if (!t) return;
    t.t += dt / 2.4;
    const k = Math.min(1, t.t), fin = medio(t.a);
    t.piedra.poner([t.de[0] + (fin[0] - t.de[0]) * k, t.de[1] + (fin[1] + 0.8 - t.de[1]) * k + Math.sin(k * Math.PI) * 11, t.de[2] + (fin[2] - t.de[2]) * k]);
    t.piedra.grupo.rotation.x += dt * 5;
    if (k < 0.8 || !b.burbuja) { if (k < 1) return; b.impacto(t.a); }
    else { b.reventar([t.piedra.grupo.position.x, t.piedra.grupo.position.y, t.piedra.grupo.position.z]); }
    this.sacarTiro();
  }
  private sacarTiro(): void { this.tiro?.piedra.liberar(); this.tiro?.aro.liberar(); this.tiro = null; }
  override liberar(): void { this.sacarTiro(); super.liberar(); }
}
export { medio, plano };
