import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { DESDE, esquina, TROZO, TROZOS, trozoEn } from '../../motor/mundo';
import { matrices, Tanda } from './dibujo';
import type { Cosa } from './formas';
import { SECTORES } from './sectores';
import { sembrar, type Suelos } from './siembra';

/** Metros hasta los que se ven las chicas, según la calidad, y las grandes. */
const CERCA = { alta: 32, media: 27, liviana: 20 } as const, GRANDES = 84;
/** Metros o radianes que se puede mover la vista antes de volver a elegir, cada cuánto se repasa un trozo y milisegundos por cuadro para sembrar. */
const PASO = 2.5, VUELTA = 0.2, REPASA = 0.4, POR_CUADRO = 1.2;
const GRANDE = new Set<Cosa>(Object.values(SECTORES).flatMap((s) => s.siembra.filter((q) => q.grande).map((q) => q.cosa)));
const MEDIO = TROZO / 2, RADIO = TROZO * 0.72, hacia = new THREE.Vector3();

/** Lo que crece alrededor de quien juega. No son bloques: no se guardan, no estorban y se corren si alguien construye. */
export class Prado {
  readonly objeto = new THREE.Group();
  private trozos = new Map<number, Map<Cosa, Float32Array>>();
  private tandas = new Map<Cosa, Tanda>();
  private desde: [x: number, z: number, rumbo: number] = [Infinity, 0, 0];
  private repaso = 0;
  private turno = 0;
  private cambio = false;
  private get chicas(): number { return CERCA[this.j.render.calidad]; }
  constructor(private j: Juego, private suelos: Suelos, private semilla: number, private lejos: (x: number, z: number) => boolean, private claro?: (x: number, z: number) => boolean) { this.objeto.name = 'silvestre'; j.render.objetos.add(this.objeto); }
  /** Ahí cambió un bloque: hay que volver a mirar. */
  tocar(x: number, z: number): void { for (const a of [-RONDA, 0, RONDA]) for (const b of [-RONDA, 0, RONDA]) this.viejos.add(trozoEn(x + a, z + b)); }
  private viejos = new Set<number>();
  private eran = 0;
  private hacer(k: number): void { this.trozos.set(k, new Map([...sembrar(this.j.mundo, this.suelos, k, this.semilla, this.lejos, this.claro)].map(([c, l]) => [c, matrices(l)]))); this.viejos.delete(k); this.cambio = true; }
  actualizar(dt: number): void {
    const { camara } = this.j.render, { x, z } = camara.position;
    camara.getWorldDirection(hacia);
    const rumbo = Math.atan2(hacia.z, hacia.x), n = Math.ceil(GRANDES / TROZO), cx = Math.floor((x - DESDE) / TROZO), cz = Math.floor((z - DESDE) / TROZO), faltan: [d: number, k: number][] = [], cerca: number[] = [];
    for (let b = cz - n; b <= cz + n; b++) for (let a = cx - n; a <= cx + n; a++) {
      if (a < 0 || b < 0 || a >= TROZOS || b >= TROZOS) continue;
      const k = a + b * TROZOS, d = Math.hypot(DESDE + a * TROZO + MEDIO - x, DESDE + b * TROZO + MEDIO - z);
      if (d > GRANDES + RADIO) continue;
      if (!this.trozos.has(k) || this.viejos.has(k)) faltan.push([d, k]); else if (d < this.chicas + RADIO) cerca.push(k);
    }
    // De a poco y primero lo de al lado; al menos uno por cuadro.
    if (faltan.length) { const t0 = performance.now(); faltan.sort((p, q) => p[0] - q[0]); for (const [, k] of faltan) { this.hacer(k); if (performance.now() - t0 > POR_CUADRO) break; } }
    // Hay cosas que cambian el suelo sin avisar: cada tanto se repasa uno.
    else if ((this.repaso -= dt) <= 0 && cerca.length) { this.repaso = REPASA; this.viejos.add(cerca[this.turno++ % cerca.length]!); }
    if (this.trozos.size > 420) for (const k of this.trozos.keys()) { const [a, b] = esquina(k); if (Math.hypot(a + MEDIO - x, b + MEDIO - z) > GRANDES * 1.8) this.trozos.delete(k); }
    const giro = Math.abs(((rumbo - this.desde[2] + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (!this.cambio && Math.hypot(x - this.desde[0], z - this.desde[1]) < PASO && giro < VUELTA) return;
    this.cambio = false; this.desde = [x, z, rumbo];
    this.elegir(x, z, rumbo, (camara.fov * Math.PI) / 360 * camara.aspect + VUELTA + 0.12);
  }
  /** Sólo los trozos que se ven, y algo alrededor de los pies. */
  private elegir(x: number, z: number, rumbo: number, abre: number): void {
    const { chicas } = this;
    if (chicas !== this.eran) { this.eran = chicas; for (const [c, t] of this.tandas) if (!GRANDE.has(c)) { t.liberar(); this.tandas.delete(c); } }
    for (const t of this.tandas.values()) t.n = 0;
    for (const [k, l] of this.trozos) {
      const [a, b] = esquina(k), dx = a + MEDIO - x, dz = b + MEDIO - z, d = Math.hypot(dx, dz);
      if (d > GRANDES + RADIO) continue;
      const lado = d > RADIO * 2 ? Math.abs(((Math.atan2(dz, dx) - rumbo + Math.PI * 3) % (Math.PI * 2)) - Math.PI) - Math.asin(RADIO / d) : 0;
      if (lado > abre) continue;
      for (const [c, m] of l) {
        const grande = GRANDE.has(c);
        if (!grande && d > chicas + RADIO) continue;
        let t = this.tandas.get(c);
        if (!t) this.tandas.set(c, (t = new Tanda(this.objeto, c, grande ? GRANDES : chicas, grande)));
        t.sumar(m);
      }
    }
    for (const [c, t] of this.tandas) { if (t.n) t.mostrar(); else { t.liberar(); this.tandas.delete(c); } }
  }
  liberar(): void { for (const t of this.tandas.values()) t.liberar(); this.tandas.clear(); this.trozos.clear(); this.j.render.objetos.remove(this.objeto); }
}
/** Hasta dónde un bloque nuevo cambia lo de alrededor. */
const RONDA = 5;
