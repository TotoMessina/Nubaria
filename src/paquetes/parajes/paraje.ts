import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Luz } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Interactuable, Vec3 } from '../../motor/tipos';
import { Escena } from '../relatos/historia';
import { DE_TODOS } from './dibujo';
import { Anfitrion, GENTE, type Nombre } from './gente';
import type { Que } from './reglas';

/** Lo que un lugar sabe de la partida, y lo que le puede pedir. */
export interface Sitio {
  j: Juego; r: Registro; q: Que;
  /** La celda del medio, donde se para la gente. */
  pos: Vec3;
  /** Cambia cada día. */
  semilla: number;
  /** Si ya se resolvió alguna vez, y si ya se resolvió hoy. */
  hecho: boolean; hoy: boolean;
  /** A qué altura se pisa ahí, si es suelo del lugar y no hay nada encima. */
  piso(x: number, z: number): number | null;
  /** Se resolvió: paga lo que toca y dice cuánto. */
  gana(): string;
  /** Lo de una vez por día. True si hoy todavía no. */
  diaria(): boolean;
  /** Si ya leyó la carta de hoy, y anotar que la leyó. */
  carta: boolean; leida(): void;
  /** Lo que cuentan en la radio de otro lugar. */
  noticia(): string;
  /** A dónde lleva el carruaje. */
  destinos(): { texto: string; a: () => Vec3 | null }[];
}
export type Cartel = { titulo: string; grande: string; parte: number; apura: boolean };
type Opciones = Dialogo['opciones'];

export const acorde = (tonos: readonly number[], cada = 0.11, volumen = 0.07, dura = 0.45): void => tonos.forEach((tono, i) => sonar({ tono, dura, onda: 'triangle', volumen, demora: i * cada }));
export const BIEN = [392, 523, 659, 784] as const;

/** Un lugar para encontrar: su dibujo, su gente y lo que se hace ahí. Todo lo de adentro se mide desde el medio. */
export abstract class Paraje {
  protected readonly escena: Escena;
  protected readonly raiz = new THREE.Group();
  /** Lo que no se atraviesa. */
  protected solidos: (readonly [x: number, z: number, r: number])[] = [];
  protected resuelto: boolean;
  protected t = 0;
  /** Lo que se ve arriba, mientras se está haciendo algo. */
  cartel: Cartel | null = null;
  private luces = new Set<Luz>();
  private gente: Anfitrion[] = [];
  constructor(protected s: Sitio) {
    this.escena = new Escena(s.j);
    this.resuelto = s.hoy;
    this.raiz.name = `paraje-${s.q}`;
    this.raiz.position.set(s.pos[0] + 0.5, s.pos[1], s.pos[2] + 0.5);
    this.escena.poner(this.raiz);
  }
  protected mundo(x: number, h: number, z: number): Vec3 { const p = this.raiz.position; return [p.x + x, p.y + h, p.z + z]; }
  /** Dónde está quien juega, medido desde el medio. */
  protected get tu(): Vec3 { const p = this.raiz.position, [x, y, z] = this.s.j.jugador.pos; return [x - p.x, y - p.y, z - p.z]; }
  protected a(x: number, z: number): number { const [a, , b] = this.tu; return Math.hypot(a - x, b - z); }
  protected pon<T extends THREE.Object3D>(o: T, x = 0, h = 0, z = 0, giro = 0): T { o.position.set(x, h, z); o.rotation.y = giro; this.raiz.add(o); return o; }
  protected luz(x: number, h: number, z: number, color: Vec3, radio: number): Luz { const l: Luz = { pos: this.mundo(x, h, z), color, radio }; this.luces.add(l); this.s.j.render.luces.add(l); return l; }
  protected apagar(l: Luz): void { this.luces.delete(l); this.s.j.render.luces.delete(l); }
  protected boton([x, h, z]: Readonly<Vec3>, radio: number, nombre: string, rotulo: () => string, usar: () => void, puede: () => boolean = () => true): Interactuable {
    const centro = this.mundo(x, h, z);
    return this.escena.charla({ nombre, get rotulo() { return rotulo(); }, get radio() { return puede() ? radio : 0; }, centro: () => centro, alUsar: usar });
  }
  /** Alguien del lugar. `charla`: lo que pasa al hablarle. */
  protected alguien(quien: Nombre, x: number, z: number, mira: Readonly<[number, number]>, charla: () => void, alto = 0): Anfitrion {
    const { nombre } = GENTE[quien], a = new Anfitrion(this.s.j, quien, this.mundo(x, alto, z), Math.atan2(mira[0] - x, mira[1] - z));
    this.gente.push(a);
    this.boton([x, alto + 1, z], 0.75, nombre, () => `Hablar con ${nombre}`, charla);
    return a;
  }
  protected decir(quien: Nombre, parrafos: string[], opciones: Opciones = [{ texto: 'Hasta luego' }]): void { const { nombre, oficio, color } = GENTE[quien]; this.s.j.hablar({ nombre: `${nombre}, ${oficio}`, color, parrafos, opciones, vive: (dt) => this.vivir(dt) }); }
  protected chispas(x: number, h: number, z: number, arriba: Color, lado: Color, n: number): void { const p = this.mundo(x, h, z); this.s.j.render.particulas.estallar([p[0] - 0.5, p[1] - 0.5, p[2] - 0.5], { arriba, lado }, n); }
  /** Salió: suena, festeja quien esté y paga. */
  protected premio(texto: string): void {
    if (this.resuelto) return;
    this.resuelto = true;
    this.cartel = null;
    acorde([...BIEN, 988]);
    for (const g of this.gente) g.festejar();
    this.s.j.avisar(`${texto} ${this.s.gana()}`, 6500);
  }
  protected animo(cual: string, puntos: number): void { this.s.j.eventos.emitir('necesidad', { cual, puntos, fuente: `paraje-${this.s.q}` }); }
  protected sumar(id: string, k: number): boolean { const { r, j } = this.s; if (!r.existe(id)) return false; j.inventario.sumar(r.num(id), k); return true; }

  /** Lo que se mueve siempre, también mientras se charla. */
  protected vivir(dt: number): void { this.t += dt; for (const g of this.gente) g.actualizar(dt); }
  /** Lo que se juega. */
  protected abstract pasar(dt: number): void;
  actualizar(dt: number): void {
    this.vivir(dt);
    this.pasar(dt);
    const u = this.s.j.jugador, [x, h, z] = this.tu;
    if (u.montura || h > 2.4 || h < -1.5) return;
    for (const [a, b, r] of this.solidos) {
      const d = Math.hypot(x - a, z - b);
      if (d >= r || d < 0.001) continue;
      const k = r / d, p = this.mundo(a + (x - a) * k, h, b + (z - b) * k);
      if (u.cabe(this.s.j.mundo, p)) u.pos = p;
    }
  }
  /** Si se está haciendo algo: no conviene rearmarlo. */
  get ocupado(): boolean { return this.a(0, 0) < 10 || !!this.cartel; }
  liberar(): void {
    for (const l of [...this.luces]) this.apagar(l);
    for (const g of this.gente) g.liberar();
    this.raiz.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const m = o.material as THREE.MeshBasicMaterial; if (DE_TODOS.has(m)) return; m.map?.dispose(); m.dispose(); });
    this.escena.limpiar();
  }
}
