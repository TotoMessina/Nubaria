import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Reaccion, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { asientos } from '../casa/visitas';
import { guitarra } from '../feria/modelos';
import { Andador } from '../propiedades/escena';
import { alcanzar, caminoA, celdaDe, parable } from '../pueblo/caminos';
import type { Casa } from '../pueblo/casas';
import { FiguraPoblador, type Visible, type Visto } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import type { Invitado } from './gente';
import { bufon, BUFON, juglara, JUGLARA, vestir } from './trajes';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
export interface Silla { pos: Vec3; rumbo: number; alto: number; /** El centro de la mesa que tiene adelante. */ mesa: Vec3 }
const PASO = 2.2, BUSCA = 5000;
/** Alto de la mesa, y lo lejos que entran quienes llegan. */
const MESA = 1.0, ENTRAN = 16;
export const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];
const baranda = (j: Juego) => (x: number, y: number, z: number): boolean => j.mundo.cerca(x, y - 1, z);

/** Las sillas del salón que miran a una mesa. */
export function sillas(j: Pick<Juego, 'mundo'>, salon: ReadonlySet<number>, silla: number, mesa: number): Silla[] {
  const m = j.mundo;
  const l = asientos(j, { celdas: salon } as unknown as Casa, { silla, sillon: -1, mesa, fuego: -1 }).flatMap((s) => {
    const q: Vec3 = [s.pos[0] + Math.round(Math.sin(s.rumbo)), s.pos[1], s.pos[2] + Math.round(Math.cos(s.rumbo))];
    return m.get(...q) === mesa ? [{ ...s, mesa: medio(q) }] : [];
  });
  // Se llena desde el medio de la mesa, de a dos enfrentados.
  const c: Vec3 = [0, 1, 2].map((k) => l.reduce((s, q) => s + q.mesa[k]!, 0) / (l.length || 1)) as Vec3;
  return l.map((s) => ({ s, d: Math.round(plano(s.mesa, c) * 10) })).sort((a, b) => a.d - b.d || a.s.mesa[0] - b.s.mesa[0] || a.s.mesa[2] - b.s.mesa[2]).map((x) => x.s);
}
/** Lugares de pie en el salón, lejos de las sillas y de las puertas, de más cerca a más lejos de la mesa. */
export function pistas(j: Pick<Juego, 'mundo'>, salon: ReadonlySet<number>, l: readonly Silla[], trono: Vec3): Vec3[] {
  const m = j.mundo, c = l.reduce<Vec3>((s, q) => [s[0] + q.mesa[0] / l.length, trono[1], s[2] + q.mesa[2] / l.length], [0, 0, 0]), aire = (p: Vec3) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !m.solido(p[0] + a!, p[1], p[2] + b!)).length;
  return [...salon].map((i) => m.posicion(i)).filter((p) => parable(m, ...p) && !m.get(...p) && aire(p) >= 3 && Math.abs(p[1] - trono[1]) <= 1 && plano(p, trono) > 1.5 && l.every((s) => plano(s.pos, p) > 1.1)).sort((a, b) => plano(medio(a), c) - plano(medio(b), c));
}
/** Por dónde llega la gente: un lugar afuera del salón desde el que se camina hasta adentro. */
export function entrada(j: Pick<Juego, 'mundo'>, salon: ReadonlySet<number>, de: Vec3): Vec3 {
  const m = j.mundo, l = alcanzar(m, de, 4000, undefined, (x, y, z) => m.cerca(x, y - 1, z)).lugares.filter((p) => !salon.has(m.indice(...p)));
  return l.find((p) => plano(p, de) >= ENTRAN) ?? l.at(-1) ?? de;
}

const platos = new Map<number, THREE.BufferGeometry | null>(), loza = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
/** Alguien en el salón: camina, se sienta, baila y se le puede hablar. */
export class Presente {
  readonly a: Andador;
  private v: Quien;
  readonly figura: FiguraPoblador;
  private charla: Interactuable;
  private servido: THREE.Mesh[] = [];
  /** Está en su silla o en su lugar. */
  llego = false;
  baila = false;
  toca = false;
  seFue = false;
  private va: { lugar: Vec3; silla: Silla | null; fuera: boolean } | null = null;
  private fallos = 0;
  constructor(private j: Juego, readonly id: string, readonly nombre: string, visto: Visto, semilla: number, celda: Vec3, rotulo: () => string, usar: (p: Presente) => void) {
    const pos = medio(celda);
    this.a = new Andador(pos);
    this.v = { datos: { ...alguienNuevo([], 52000 + semilla, pos, () => 0), nombre, semilla }, cuerpo: { pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0, libre: true };
    this.figura = new FiguraPoblador(this.v, visto);
    const yo = this;
    this.charla = { radio: 0.7, nombre, get rotulo() { return rotulo(); }, centro: () => [yo.a.pos[0], yo.a.pos[1] + (yo.sentado ? 1.15 : 1.1), yo.a.pos[2]], alUsar: () => usar(yo) };
    j.render.objetos.add(this.figura.objeto);
    j.interactuables.add(this.charla);
  }
  get sentado(): boolean { return this.v.animo === 'sentado'; }
  get pos(): Vec3 { return this.a.pos; }
  reaccionar(r: Reaccion): void { this.figura.reaccionar(r); }
  /** Lo que lleva en las manos, por ejemplo una guitarra. */
  llevar(o: THREE.Object3D): void { this.figura.objeto.add(o); this.figura.gesto = 'guitarrea'; }
  ir(lugar: Vec3, silla: Silla | null = null, fuera = false): void {
    if (this.sentado && this.va?.silla) this.a.pos = medio(this.va.silla.pos);
    this.va = { lugar, silla, fuera }; this.llego = false; this.v.animo = 'quieto'; this.v.asiento = undefined; this.fallos = 0;
    this.buscar();
  }
  private buscar(): void { const m = this.j.mundo, de = celdaDe(m, this.a.pos), r = de && caminoA(m, de, this.va!.lugar, BUSCA, baranda(this.j)); this.a.ruta = r ? r.slice(1) : []; if (!r) this.fallos++; }
  /** Un plato en la mesa, adelante suyo. */
  poner(num: number): void {
    const s = this.va?.silla;
    if (!s) return;
    if (!platos.has(num)) platos.set(num, this.j.registro.def(num).miniatura?.() ?? null);
    const g = platos.get(num), k = this.servido.length, lado = k ? 0.17 : -0.17;
    if (!g) return;
    const o = new THREE.Mesh(g, loza), dx = Math.sin(s.rumbo), dz = Math.cos(s.rumbo);
    g.computeBoundingBox();
    o.scale.setScalar(0.55);
    o.position.set(s.mesa[0] - dx * 0.24 + dz * lado, s.pos[1] + MESA - g.boundingBox!.min.y * 0.55, s.mesa[2] - dz * 0.24 - dx * lado);
    o.rotation.y = s.rumbo;
    this.j.render.objetos.add(o);
    this.servido.push(o);
  }
  actualizar(dt: number): void {
    const { a, v, va, j } = this;
    if (va && !this.llego) {
      a.avanzar(dt, PASO);
      if (!a.ruta.length) {
        // Si algo tapa el camino, a la tercera aparece en su lugar: nadie se queda sin cenar por un mueble.
        if (plano(a.pos, medio(va.lugar)) > 0.3 && this.fallos < 3) this.buscar();
        else { a.pos = medio(va.lugar); this.llego = true; if (va.fuera) this.seFue = true; if (va.silla) { v.animo = 'sentado'; v.asiento = va.silla.alto; a.rumbo = va.silla.rumbo; } }
      }
    }
    if (!this.sentado) v.animo = a.ruta.length ? 'camina' : this.toca ? 'trabaja' : 'quieto';
    v.cuerpo.pos = a.pos; v.cuerpo.rumbo = a.rumbo; v.rapidez = a.ruta.length ? a.rapidez : 0;
    this.figura.actualizar(v, this.toca ? [a.pos[0], -90, a.pos[2]] : j.jugador.ojos, false, dt, this.baila && this.llego);
  }
  /** Llega ya, aunque le falte camino. */
  apurar(): void { if (!this.llego && this.va) { this.a.ruta = []; this.a.pos = medio(this.va.lugar); this.fallos = 9; this.actualizar(0); } }
  levantar(): void { this.j.render.objetos.remove(...this.servido); this.servido = []; }
  liberar(): void {
    this.j.interactuables.delete(this.charla);
    this.j.render.objetos.remove(this.figura.objeto, ...this.servido);
    this.figura.liberar();
  }
}
export const invitar = (j: Juego, i: Invitado, n: number, celda: Vec3, rotulo: () => string, usar: (p: Presente) => void): Presente => new Presente(j, i.id, i.nombre, vestir(i), n * 17 + 5, celda, rotulo, usar);
export function musica(j: Juego, celda: Vec3, usar: (p: Presente) => void): Presente {
  const p = new Presente(j, 'juglar', JUGLARA, juglara(), 301, celda, () => `Hablar con ${JUGLARA}`, usar), g = new THREE.Mesh(guitarra(), materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.4));
  g.position.set(0.02, 1.04, 0.24);
  p.llevar(g);
  p.toca = true;
  return p;
}
export const gracioso = (j: Juego, celda: Vec3, usar: (p: Presente) => void): Presente => new Presente(j, 'bufon', BUFON, bufon(), 407, celda, () => `Hablar con ${BUFON}`, usar);
