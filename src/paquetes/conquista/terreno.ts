import type { Juego } from '../../motor/juego';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { type Reino, DOMINIOS } from '../cosido/dominios';
import { Pendon } from '../fronteras/dibujo';
import { Guardia } from '../guardias/guardia';
import { alcanzar } from '../pueblo/caminos';
import { conDe, visteDe } from '../senores/reglas';
import { genteDe } from '../senores/ropa';
import { clavar, type Puesto, vale } from './puestos';
import { DibujoObra } from './obras';
import type { Obra } from './propio';
import { COLOR } from './textos';

/** Metros a los que aparece y desaparece cada cosa, y hasta dónde se mueve la tela. */
const PENDON = { ve: 78, va: 92 } as const, RONDA = { ve: 42, va: 58 } as const, FLAMEA = 45;
/** Metros por segundo de la ronda, segundos entre uno y el que lo sigue, y los que descansan al volver. */
const PASO = 1.5, ATRAS = 1.1, DESCANSA = 5;
/** Lo que manda en una comarca, para dibujarlo. */
export interface Mando { dueno: Reino; /** El reino de casa, si es la capital de un vasallo: su pendón queda a media asta. */ vasallo: Reino | null; caliente: boolean; /** Lo que levantó ahí quien juega. */ obra?: Obra }
interface Clavado { p: Puesto; pos: Vec3; clave: string; pendones: Pendon[]; obra: DibujoObra | null; charla: Interactuable }
interface Ronda { p: Puesto; clave: string; gente: { g: Guardia; espera: number; charla: Interactuable }[]; caminos: Vec3[][]; va: number; quieta: number }

/** Los pendones y la patrulla de quien manda, sólo cerca de quien juega. */
export class Terreno {
  private readonly lugar = new Map<Puesto, Vec3 | null>();
  private clavados: Clavado[] = [];
  private ronda: Ronda | null = null;
  private mira = 0;
  private campo: Readonly<Vec3> | null = null;
  private estorba([x, , z]: Readonly<Vec3>): boolean { return !!this.campo && Math.hypot(x - this.campo[0], z - this.campo[2]) < 34; }
  constructor(private j: Juego, private puestos: readonly Puesto[], private mando: (zona: string) => Mando, private cuenta: (zona: string) => string, private dice: (zona: string) => string, private gobierna: (zona: string) => void = () => {}) {}
  private lejos(x: number, z: number): number { const { pos } = this.j.jugador; return Math.hypot(x + 0.5 - pos[0], z + 0.5 - pos[2]); }
  private clave(m: Mando): string { return `${m.dueno}:${COLOR[m.dueno]}:${m.vasallo ?? ''}:${m.obra ?? ''}`; }
  /** `callada`: ahora no es momento para una patrulla. `campo`: donde hay una batalla armada, para no confundir pendones. */
  actualizar(dt: number, callada: boolean, campo: Readonly<Vec3> | null = null): void {
    this.campo = campo;
    if ((this.mira -= dt) <= 0) { this.mira = 0.5; this.revisar(callada); }
    for (const c of this.clavados) if (this.lejos(c.pos[0], c.pos[2]) < FLAMEA) c.pendones.forEach((p, i) => p.actualizar(i ? -0.62 : 1, dt));
    if (this.ronda) this.caminar(this.ronda, dt);
  }
  private revisar(callada: boolean): void {
    const m = this.j.mundo;
    this.clavados = this.clavados.filter((c) => {
      if (this.lejos(c.pos[0], c.pos[2]) < PENDON.va && !this.estorba(c.pos) && c.clave === this.clave(this.mando(c.p.zona)) && vale(m, c.pos)) return true;
      if (!vale(m, c.pos)) this.lugar.delete(c.p);
      this.sacar(c); return false;
    });
    let busca = 1;
    for (const p of this.puestos) {
      if (this.lejos(p.x, p.z) > PENDON.ve || this.clavados.some((c) => c.p === p)) continue;
      let pos = this.lugar.get(p);
      // Buscar lugar cuesta un poco: de a uno por vez.
      if (pos === undefined) { if (!busca) continue; busca--; this.lugar.set(p, (pos = clavar(m, p))); }
      if (pos && !this.estorba(pos)) this.poner(p, pos);
    }
    const r = this.ronda;
    if (r && (callada || this.lejos(r.p.x, r.p.z) > RONDA.va || r.clave !== this.clave(this.mando(r.p.zona)))) this.despedir();
    if (this.ronda || callada) return;
    const [c] = this.clavados.filter((q) => this.lejos(q.pos[0], q.pos[2]) < RONDA.ve).sort((a, b) => this.lejos(a.pos[0], a.pos[2]) - this.lejos(b.pos[0], b.pos[2]));
    if (c) this.salir(c);
  }
  private poner(p: Puesto, pos: Vec3): void {
    const mando = this.mando(p.zona), l = [new Pendon(this.j, pos, [COLOR[mando.dueno]!, COLOR[mando.dueno]!], false)];
    // El de antes sigue ahí, más chico y a media asta.
    if (mando.vasallo) { const q = new Pendon(this.j, [pos[0] + 1, pos[1], pos[2]], [COLOR[mando.vasallo]!, COLOR[mando.vasallo]!], false); q.objeto.scale.setScalar(0.72); q.objeto.position.x += 0.1; l.push(q); }
    l.forEach((q, i) => q.actualizar(i ? -0.62 : 1, 9));
    const charla: Interactuable = { radio: 0.55, nombre: `Pendón ${conDe(mando.dueno)}`, rotulo: mando.dueno === 'propio' ? 'Gobernar' : 'Mirar', centro: () => [pos[0] + 0.5, pos[1] + 1.3, pos[2] + 0.5], alUsar: (j) => { if (this.mando(p.zona).dueno === 'propio' && !j.creativo) this.gobierna(p.zona); else j.avisar(this.cuenta(p.zona), 6000); } };
    this.j.interactuables.add(charla);
    this.clavados.push({ p, pos, clave: this.clave(mando), pendones: l, obra: this.obra(mando, pos), charla });
  }
  /** Va a unos pasos del pendón, donde haya lugar. */
  private obra({ obra, dueno }: Mando, [x, y, z]: Vec3): DibujoObra | null {
    if (!obra) return null;
    for (const r of [4, 5, 3]) for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, q: Vec3 = [Math.round(x + Math.cos(a) * r), 0, Math.round(z + Math.sin(a) * r)];
      q[1] = this.j.mundo.cima(q[0], q[2]) + 1;
      if (Math.abs(q[1] - y) <= 1 && vale(this.j.mundo, q)) return new DibujoObra(this.j, obra, q, Math.atan2(x - q[0], z - q[2]), COLOR[dueno]!);
    }
    return null;
  }
  private sacar(c: Clavado): void { c.obra?.liberar(); for (const p of c.pendones) p.liberar(); this.j.interactuables.delete(c.charla); }
  private salir(c: Clavado): void {
    const mando = this.mando(c.p.zona), a = alcanzar(this.j.mundo, c.pos, 420), borde = a.lugares.filter((p) => { const d = Math.hypot(p[0] - c.pos[0], p[2] - c.pos[2]); return d > 7 && d < 14 && !this.j.mundo.liquido(...p); });
    if (borde.length < 12) return;
    // Tres salidas para lados distintos, siempre ida y vuelta al pendón.
    const caminos = [0, 1, 2].map((k) => a.ruta(borde[Math.floor(((k + 0.5) / 3) * borde.length)]!)).filter((q) => q.length > 3), dueno = mando.dueno, n = this.puestos.indexOf(c.p);
    if (!caminos.length) return;
    const gente = Array.from({ length: mando.caliente ? 3 : 2 }, (_, i) => {
      const g = new Guardia(this.j, { cultura: DOMINIOS.find((d) => d.id === visteDe(dueno))!.ciudad ?? '' }, 1700 + n * 7 + i * 31, [c.pos[0] + 0.5 + (i - 0.5) * 0.9, c.pos[1], c.pos[2] + 1.4], undefined, genteDe(visteDe(dueno)) ?? undefined);
      const charla: Interactuable = { radio: 0.7, nombre: `Patrulla ${conDe(dueno)}`, rotulo: 'Hablar', centro: () => [g.pos[0], g.pos[1] + 1, g.pos[2]], alUsar: (j) => { g.mirar(j.jugador.pos); j.avisar(`Patrulla ${conDe(dueno)}: «${this.dice(c.p.zona)}»`, 5000); } };
      this.j.interactuables.add(charla);
      return { g, espera: i * ATRAS, charla };
    });
    this.ronda = { p: c.p, clave: this.clave(mando), gente, caminos, va: 0, quieta: 1.5 };
  }
  private caminar(r: Ronda, dt: number): void {
    if (r.quieta > 0 && (r.quieta -= dt) <= 0) {
      const ida = r.caminos[r.va++ % r.caminos.length]!;
      r.gente.forEach((q, i) => { q.g.a.ruta = [...ida.slice(1), ...ida.slice(1, -1).reverse()]; q.espera = i * ATRAS; });
    }
    for (const q of r.gente) { if (r.quieta <= 0 && q.espera > 0) q.espera -= dt; q.g.actualizar(dt, q.espera > 0 ? 0 : PASO, true); }
    if (r.quieta <= 0 && r.gente.every((q) => q.espera <= 0 && !q.g.a.ruta.length)) r.quieta = DESCANSA;
  }
  private despedir(): void { for (const q of this.ronda?.gente ?? []) { q.g.liberar(); this.j.interactuables.delete(q.charla); } this.ronda = null; }
  /** Cuántos hay a la vista, para las pruebas. */
  get cuantos(): { pendones: number; gente: number } { return { pendones: this.clavados.reduce((n, c) => n + c.pendones.length, 0), gente: this.ronda?.gente.length ?? 0 }; }
  liberar(): void { this.despedir(); for (const c of this.clavados) this.sacar(c); this.clavados = []; }
}
