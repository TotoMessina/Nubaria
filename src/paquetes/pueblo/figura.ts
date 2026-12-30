import * as THREE from 'three';
import type { Reaccion } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { Persona } from '../habitantes/persona';
import { MOVIMIENTOS, type IdPorte } from '../habitantes/portes';
import { aspecto, type Datos } from './gente';
import { frazada, sombrilla } from './modelos';
import type { Poblador } from './poblador';
import { deBebe } from './bebe';
import { esNino, talla } from './vida';

/** Alto del colchón. */
export const COLCHON = 0.5;
/** Cuánto baja al sentarse. */
const BAJA = 0.72;
/** Lo que hace falta saber de alguien para dibujarlo. */
export type Visible = Pick<Poblador, 'datos' | 'cuerpo' | 'animo' | 'rapidez'> & { /** A qué altura, si está sentado en un asiento y no en el piso. */ asiento?: number | undefined; /** Con las manos libres, sin el farol. */ libre?: boolean };
/** Metros a los que quien trabaja deja lo suyo para atender, y a los que vuelve; segundos quieto antes de ponerse a hacer algo en una ronda, y antes de plantarse como cada uno. */
const ATIENDE = 3.1, VUELVE = 3.8, SE_PONE = 0.9, SE_PLANTA = 0.35;
/** Cómo se ve alguien. */
export type Visto = ConstructorParameters<typeof Persona>[0];
const bebe = (d: Datos) => (d.edad ?? 0) < 0;
const vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class FiguraPoblador {
  readonly objeto = new THREE.Group();
  private persona: Persona;
  private sombrilla = new THREE.Mesh(sombrilla(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.4));
  private frazada = new THREE.Mesh(frazada(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.6));
  private acostado = false;
  private sentado = false;
  private visto: Visto;
  private bebe: boolean;
  private nino: boolean;
  /** Lo que hace cuando trabaja; sin esto, golpea con la mano libre. */
  gesto: IdPorte | null = null;
  /** Está de turno: también lo hace cuando se queda parado en una ronda. */
  deTurno = false;
  private atiende = false;
  private parado = 0;

  /** `visto` es cómo se ve, si no sale de su semilla. */
  constructor(p: Visible, visto: Visto = aspecto(p.datos)) {
    this.visto = visto;
    this.bebe = bebe(p.datos);
    this.nino = esNino(p.datos);
    this.persona = this.armar();
    this.sombrilla.position.set(0.2, 1, 0.12);
    this.frazada.visible = false;
    this.objeto.add(this.persona.objeto, this.sombrilla, this.frazada);
    this.objeto.position.set(...p.cuerpo.pos);
  }
  /** Un bebé va de enterito, sea del pueblo que sea. */
  private armar(): Persona { return new Persona(this.bebe ? { ...this.visto, nino: true, pinta: deBebe } : this.visto); }
  /** Le da algo para la mano libre. */
  empunar(o: THREE.Object3D): void { this.persona.empunar(o); }
  /** Se cambia de ropa. */
  vestir(visto: Visto): void {
    this.visto = visto;
    const antes = this.persona.objeto;
    antes.removeFromParent();
    soltar(antes);
    this.persona = this.armar();
    this.acostado = this.sentado = false;
    this.objeto.add(this.persona.objeto);
  }
  /** `ojos` es a quién mira si está cerca. */
  actualizar(p: Visible, ojos: readonly [number, number, number], noche: boolean, dt: number, fiesta = false): void {
    if (this.bebe !== bebe(p.datos)) { this.bebe = !this.bebe; this.vestir(this.visto); }
    // Al crecer le cambia la cara.
    if (this.nino && !esNino(p.datos)) { this.nino = false; this.vestir({ ...this.visto, nino: false }); }
    const o = this.objeto, [x, y, z] = p.cuerpo.pos, duerme = p.animo === 'duerme', cuerpo = this.persona.objeto, k = talla(p.datos);
    this.persona.crecer(k, this.bebe ? 1.35 : 1);
    this.parado = p.animo === 'quieto' && p.rapidez < 0.1 ? this.parado + dt : 0;
    const { porte } = this.persona, suyo = !fiesta && (p.animo === 'trabaja' || (this.deTurno && this.parado > SE_PONE)) ? this.gesto : null;
    // Quien preside lo hace a su manera, y no la deja para atender.
    const planta = !fiesta && !this.persona.llena && porte && (suyo === 'preside' || (!suyo && this.parado > SE_PLANTA)) ? porte : null, ocupado = planta ? null : suyo;
    this.persona.llevarFarol(!p.libre && !ocupado && !(planta && !MOVIMIENTOS[planta].farol) && !esNino(p.datos));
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
    const dx = ojos[0] - x, dz = ojos[2] - z, lejos = Math.hypot(dx, dz), v = p.rapidez, mira = lejos < (ocupado ? (this.atiende ? VUELVE : ATIENDE) : 5) && v < 0.2 && p.asiento === undefined;
    this.atiende = mira;
    o.rotation.y += vuelta((mira ? Math.atan2(dx, dz) : p.cuerpo.rumbo) - o.rotation.y) * (1 - Math.exp(-dt * (mira ? 2.5 : 7)));
    this.persona.animar(dt, lejos < 7 ? vuelta(Math.atan2(dx, dz) - o.rotation.y) : 0, lejos < 7 ? Math.atan2(y + 1.55 * k - ojos[1], lejos) : 0, noche);
    this.persona.caminar(dt, v);
    if (p.animo === 'sentado' || this.sentado) { this.sentado = p.animo === 'sentado'; this.persona.sentar(this.sentado, p.asiento !== undefined); cuerpo.position.y = this.sentado ? (p.asiento ?? 0) - BAJA * k : 0; }
    this.persona.hacer(planta ?? (mira ? null : ocupado), dt, lejos < 6);
    if (p.animo === 'trabaja' && !mira && !ocupado && !planta) this.persona.trabajar();
    if (fiesta && p.animo === 'quieto') this.persona.bailar();
    this.persona.sentir(dt);
  }
  reaccionar(r: Reaccion): void { this.persona.reaccionar(r); }
  liberar(): void { soltar(this.objeto); }
}
function soltar(o: THREE.Object3D): void { o.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); for (const m of [x.material].flat()) (m as THREE.Material).dispose(); } }); }
