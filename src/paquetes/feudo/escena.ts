import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Interactuable, Reaccion, Vec3 } from '../../motor/tipos';
import type { IdGesto } from '../habitantes/gestos';
import { Andador } from '../propiedades/escena';
import { alcanzar, caminoA, celdaDe, parable } from '../pueblo/caminos';
import { rumboCama } from '../pueblo/casas';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import type { Aldeano } from './reglas';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
export type Hace = 'duerme' | 'trabaja' | 'espera' | 'pasea';
/** Qué tiene que estar haciendo alguien: dónde, y a cuántos metros de ahí vale quedarse. */
export interface Destino { hace: Hace; /** Qué hace al trabajar. */ gesto?: IdGesto; donde: Vec3; radio: number; /** Sólo valen estas celdas. */ vale?: ((p: Vec3) => boolean) | undefined; /** Si hay alguna de estas, mejor. */ mejor?: (p: Vec3) => boolean }
interface Actor { a: Andador; v: Quien; figura: FiguraPoblador; charla: Interactuable; clave: string; espera: number; fallos: number; mira: Vec3 | null }

/** Bloques por segundo, lugares que se miran para encontrar camino, y los que se miran alrededor del destino. */
const PASO = 1.9, BUSCA = 4000, ALREDEDOR = 420;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];
/** Por arriba de una cerca no se camina. */
const baranda = (m: Mundo) => (x: number, y: number, z: number): boolean => m.cerca(x, y - 1, z);

/** Un lugar para pararse cerca de otro. */
export function cercaDe(m: Mundo, [x, y, z]: Readonly<Vec3>, radio = 3, vale: (p: Vec3) => boolean = () => true): Vec3 | null {
  for (let r = 1; r <= radio; r++) for (const h of [0, 1, -1]) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && m.dentro(x + a, y + h, z + b) && parable(m, x + a, y + h, z + b) && !m.cerca(x + a, y + h - 1, z + b) && vale([x + a, y + h, z + b])) return [x + a, y + h, z + b];
  return null;
}

/** La gente del feudo, mientras se la ve. */
export class Aldea {
  private gente = new Map<Aldeano, Actor>();
  constructor(private hablar: (j: Juego, a: Aldeano) => void) {}
  get cuerpos(): Vec3[] { return [...this.gente.values()].map((x) => [...x.a.pos] as Vec3); }
  donde(a: Aldeano): Vec3 | undefined { return this.gente.get(a)?.a.pos; }
  reaccionar(a: Aldeano, r: Reaccion): void { this.gente.get(a)?.figura.reaccionar(r); }

  private crear(j: Juego, d: Aldeano, pos: Vec3): Actor {
    const a = new Andador(pos), datos = { ...alguienNuevo([], d.id, pos, () => 0.5), nombre: d.nombre, semilla: d.semilla };
    const v: Quien = { datos, cuerpo: { pos: a.pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0, libre: true }, figura = new FiguraPoblador(v);
    const charla: Interactuable = { get radio() { return v.animo === 'duerme' ? 0 : 0.7; }, nombre: d.nombre, rotulo: `Hablar con ${d.nombre}`, centro: () => [a.pos[0], a.pos[1] + (v.animo === 'duerme' ? 0.5 : 1), a.pos[2]], alUsar: (q) => { if (v.animo !== 'duerme') this.hablar(q, d); } };
    j.render.objetos.add(figura.objeto);
    j.interactuables.add(charla);
    const x: Actor = { a, v, figura, charla, clave: '', espera: 0, fallos: 0, mira: null };
    this.gente.set(d, x);
    return x;
  }
  private sacar(j: Juego, d: Aldeano, x: Actor): void { j.render.objetos.remove(x.figura.objeto); x.figura.liberar(); j.interactuables.delete(x.charla); this.gente.delete(d); }

  /** `destino` dice qué le toca a cada uno ahora; con null, no se lo ve. */
  actualizar(j: Juego, gente: readonly Aldeano[], destino: (a: Aldeano) => Destino | null, dt: number): void {
    const m = j.mundo;
    for (const [d, x] of [...this.gente]) if (!gente.includes(d)) this.sacar(j, d, x);
    let buscan = 0, llegan = 0;
    for (const d of gente) {
      const t = destino(d);
      let x = this.gente.get(d);
      if (!t) { if (x) this.sacar(j, d, x); continue; }
      // Dibujar a alguien por primera vez también cuesta: de a uno.
      if (!x) { if (llegan++) continue; const p = cercaDe(m, t.donde, 5, (q) => !this.ocupado(null, q)); if (!p) continue; x = this.crear(j, d, medio(p)); }
      const { a, v } = x, clave = `${t.hace}:${t.donde.join()}`;
      if (x.clave !== clave) {
        if (v.animo === 'duerme') { const p = cercaDe(m, a.pos.map(Math.floor) as Vec3); if (p) a.pos = medio(p); }
        x.clave = clave; x.espera = 0; x.fallos = 0; x.mira = null; a.ruta = [];
        v.animo = 'quieto';
      }
      x.espera -= dt;
      const llego = !a.ruta.length && plano(a.pos, medio(t.donde)) <= t.radio + 0.8 && Math.abs(a.pos[1] - t.donde[1]) < 3;
      if (!a.ruta.length && v.animo !== 'duerme') {
        if (llego && t.hace === 'duerme') { v.animo = 'duerme'; a.pos = medio(t.donde); a.rumbo = rumboCama(m, t.donde); }
        else if (x.espera <= 0 && !buscan) {
          // De a uno por cuadro: buscar camino es lo más caro.
          buscan++;
          x.espera = t.hace === 'espera' && x.mira ? 1e9 : 5 + ((d.semilla * 7 + d.vuelta) % 50) / 10;
          if (!(t.hace === 'espera' && x.mira)) this.buscar(m, x, t, d);
        }
      }
      const andaba = a.ruta.length > 0;
      a.avanzar(dt, PASO);
      if (v.animo !== 'duerme') v.animo = a.ruta.length ? 'camina' : llego && t.hace === 'trabaja' ? 'trabaja' : 'quieto';
      if (andaba && !a.ruta.length) x.mira = t.donde;
      if (x.mira && v.animo !== 'camina' && v.animo !== 'duerme' && plano(a.pos, medio(x.mira)) > 0.2) a.rumbo = Math.atan2(x.mira[0] + 0.5 - a.pos[0], x.mira[2] + 0.5 - a.pos[2]);
      v.cuerpo.pos = a.pos; v.cuerpo.rumbo = a.rumbo; v.rapidez = v.animo === 'camina' ? a.rapidez : 0;
      x.figura.gesto = t.gesto ?? null;
      x.figura.actualizar(v, j.jugador.ojos, j.esNoche, dt);
    }
  }
  private buscar(m: Mundo, x: Actor, t: Destino, d: Aldeano): void {
    const { a } = x, de = celdaDe(m, a.pos), alla = cercaDe(m, t.donde), r = de && alla && alcanzar(m, alla, ALREDEDOR, undefined, baranda(m));
    const va = r ? r.lugares.filter((p) => plano(p, t.donde) <= t.radio && Math.abs(p[1] - t.donde[1]) <= 2 && p.join() !== t.donde.join() && (!t.vale || t.vale(p)) && !this.ocupado(x, p)) : [];
    const buenas = t.mejor ? va.filter(t.mejor) : va, l = buenas.length ? buenas : va;
    const ruta = de && l.length ? caminoA(m, de, l[(d.semilla + Math.floor(Math.random() * 1e4)) % l.length]!, BUSCA, baranda(m)) : null;
    if (ruta) { a.ruta = ruta.slice(1); x.fallos = 0; return; }
    // Sin camino, a la tercera aparece allá: nadie queda afuera de su casa por un escalón.
    if (++x.fallos < 3) { x.espera = 1.5; return; }
    x.fallos = 0;
    const p = l[0] ?? alla;
    if (p) a.pos = medio(p);
  }
  private ocupado(yo: Actor | null, p: Vec3): boolean { for (const x of this.gente.values()) if (x !== yo) { const q = x.a.ruta.length ? medio(x.a.ruta.at(-1)!) : x.a.pos; if (plano(q, medio(p)) < 0.9 && Math.abs(q[1] - p[1]) < 2) return true; } return false; }
  liberar(j: Juego): void { for (const [d, x] of [...this.gente]) this.sacar(j, d, x); }
  /** El mundo de antes ya no está: lo dibujado se fue con él. */
  olvidar(): void { this.gente.clear(); }
}
