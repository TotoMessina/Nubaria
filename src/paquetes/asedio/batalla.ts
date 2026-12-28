import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { cercaDe } from '../feudo/escena';
import { libre } from '../guardias/reglas';
import { alcanzar, caminoA } from '../pueblo/caminos';
import { malla, Objeto } from './dibujo';
import { Ariete, Catapulta, Escala, plano } from './maquinas';
import { type Ayudas, DURA, JUNTOS, OLEADA, oleadas, type Rotura, SACOS, type Tropa } from './reglas';
import { baranda, type Brecha, HOJA, type Subida, type Terreno } from './terreno';
import { Defensor, Soldado } from './tropa';

export type Final = 'gano' | 'perdio' | 'nada';
/** Lugares que se miran para saber desde dónde se llega al trono. */
const ALCANZA = 9000;
/** Metros a los que tira una balista, y segundos entre tiros. */
const ALCANCE = 24, RECARGA = 6;
export interface Opciones { nivel: number; ayudas: Ayudas; /** De tu gente. */ vecinos: number; cultura: string; roturas: Rotura[]; /** Las que hay puestas, y hacia dónde tiran. */ balistas(): { pos: Vec3; rumbo: number }[]; avisar(t: string): void }

/** Un asedio en marcha. */
export class Batalla {
  readonly tropa: Soldado[] = [];
  readonly escalas: Escala[] = [];
  private maquinas: (Ariete | Catapulta)[] = [];
  private defensores: Defensor[] = [];
  private cola: { que: Tropa; cuando: number }[] = [];
  t = 0;
  final: Final | null = null;
  /** Sacos en el cofre, y los que ya se llevaron. */
  quedan = SACOS;
  perdidos = 0;
  rendidos = 0;
  readonly total: number;
  readonly nivel: number;
  readonly ayudas: Ayudas;
  burbuja: number;
  /** Con esta vida o menos no le sacan más a quien juega. */
  readonly minimo = 2;
  private campo: ReturnType<typeof alcanzar> | null = null;
  private dentro = new Set<number>();
  private sucio = 0;
  private lejos = 0;
  private n = 0;
  private nace = 0;
  private dichos = new Map<string, number>();
  private balistas: { pos: Vec3; rumbo: number; espera: number }[] = [];
  private virotes: { t: number; dura: number; de: Vec3; s: Soldado | Ariete | Catapulta; obj: Objeto }[] = [];
  constructor(readonly j: Juego, private terreno: Terreno, private o: Opciones) {
    this.nivel = o.nivel; this.ayudas = o.ayudas; this.burbuja = o.ayudas.burbuja;
    oleadas(o.nivel).forEach((w, i) => { for (const [que, k] of Object.entries(w) as [Tropa, number][]) for (let x = 0; x < k; x++) this.cola.push({ que, cuando: i * OLEADA }); });
    // Primero las escaleras y las máquinas: tardan más en llegar.
    const antes = (q: Tropa) => (q === 'escalador' ? 0 : q === 'infante' ? 2 : 1);
    this.cola.sort((a, b) => a.cuando - b.cuando || antes(a.que) - antes(b.que));
    this.total = this.cola.length;
    this.balistas = o.balistas().map((b, i) => ({ ...b, espera: 1 + i * 0.7 }));
    this.medir();
    const l = this.campo?.lugares ?? [];
    for (let i = 0; i < o.ayudas.refuerzos + o.vecinos; i++) { const p = l[Math.min(l.length - 1, 14 + i * 9)]; if (p) this.defensores.push(new Defensor(this, p, i, o.cultura)); }
  }
  get trono(): Vec3 { return this.terreno.trono; }
  get oleada(): number { return Math.min(3, 1 + Math.floor(this.t / OLEADA)); }
  /** Cuántos faltan rendirse o romperse. */
  get faltan(): number { return this.cola.length + this.tropa.filter((s) => s.pelea).length + this.maquinas.length; }
  dice(t: string): void { if ((this.dichos.get(t) ?? -99) > this.t - 20) return; this.dichos.set(t, this.t); this.o.avisar(t); }

  /* ---- Por dónde se entra ---- */
  private medir(): void {
    this.sucio = -1;
    const m = this.j.mundo, p = cercaDe(m, this.trono, 3);
    this.campo = p && alcanzar(m, p, ALCANZA, undefined, baranda(m));
    this.dentro = new Set(this.campo?.lugares.map((q) => m.indice(...q)));
  }
  /** Cambió algún bloque: hay que volver a mirar los caminos. */
  cambio(): void { if (this.sucio < 0) this.sucio = 0.6; }
  /** Se puso o se sacó una balista en plena pelea. */
  rearmar(): void { this.balistas = this.o.balistas().map((b) => this.balistas.find((x) => x.pos.join() === b.pos.join()) ?? { ...b, espera: 1 }); }
  private llega = (p: Vec3): boolean => this.dentro.has(this.j.mundo.indice(...p));
  /** El camino hasta el trono, o null si desde ahí no se llega a pie. Cada uno termina en un lugar distinto, según `n`. */
  alTrono(de: Vec3, n: number): Vec3[] | null {
    if (!this.campo || !this.llega(de)) return null;
    const l = this.campo.ruta(de).reverse(), llega = (p: Vec3) => plano(p, this.trono) < 2.3 && Math.abs(p[1] - this.trono[1]) < 2, i = l.findIndex(llega), sitios = this.campo.lugares.slice(0, 80).filter(llega);
    if (i < 0) return l.slice(1);
    const fin = sitios[n % sitios.length] ?? l[i]!, r = caminoA(this.j.mundo, l[i]!, fin, 120, baranda(this.j.mundo));
    return [...l.slice(1, i + 1), ...(r?.slice(1) ?? [])];
  }
  /** Para irse con un saco: un lugar a cielo abierto, a un rato de camino. */
  salida(de: Vec3): Vec3[] | null {
    const m = this.j.mundo, l = this.campo?.lugares ?? [];
    if (!this.llega(de)) return null;
    const aire = l.filter((p) => m.techo[m.columna(p[0], p[2])]! < p[1]), lejos = aire.filter((p) => plano(p, this.trono) > 14), va = lejos.length ? lejos.slice(0, 160) : aire.slice(-20);
    if (!va.length) return null;
    return this.campo!.ruta(va[Math.floor(Math.random() * va.length)]!).slice(1);
  }
  dondeSubir(): Subida | null {
    const l = this.terreno.frente(), desde = Math.floor(Math.random() * Math.min(12, l.length));
    for (let i = 0; i < Math.min(60, l.length); i++) {
      const c = l[(desde + i * 3) % l.length]!;
      if (this.escalas.some((e) => Math.hypot(e.s.cima[0] - c.x, e.s.cima[2] - c.z) < 4)) continue;
      const s = this.terreno.subida(c, this.llega);
      if (s) return s;
    }
    return null;
  }
  escalaPara(de: Vec3): Escala | null { return this.escalas.filter((e) => e.viva).sort((a, b) => plano(a.s.base, de) - plano(b.s.base, de))[0] ?? null; }
  apoyar(s: Subida): void { if (this.escalas.some((e) => e.viva && e.s.base.join() === s.base.join())) return; this.escalas.push(new Escala(this, s)); this.dice('¡Apoyaron una escalera! Subí a la muralla y empujala, o rompela a golpes.'); }
  cayoEscala(e: Escala): void { for (const s of this.tropa) s.caer(e); }
  /** Dónde puede pegar un ariete: primero el puente levantado, si se llega a él. */
  brechas(): Brecha[] {
    const m = this.j.mundo, l = this.terreno.frente(), hoja = (c: { x: number; cima: number; z: number }) => Number(m.cerca(c.x, c.cima, c.z)), salen: Brecha[] = [];
    for (const c of [...l].sort((a, b) => hoja(b) - hoja(a)).slice(0, 40)) { const q = this.terreno.brecha(c); if (q) salen.push(q); if (salen.length >= 12) break; }
    // Donde el muro es más fino, primero.
    return salen.sort((a, b) => a.bloques.length - b.bloques.length).slice(0, 4);
  }
  dondeTirar(): Vec3 | null {
    const l = this.terreno.frente().filter((c) => this.terreno.rompible(c.x, c.cima, c.z)), c = l[Math.floor(Math.random() * Math.min(40, l.length))];
    return c ? [c.x, c.cima, c.z] : null;
  }
  espera(): Vec3 | null { const z = this.terreno.zona; return z[Math.floor(Math.random() * z.length)] ?? null; }

  /* ---- Lo que pasa ---- */
  romper(l: readonly Vec3[]): void {
    const { j } = this;
    for (const p of l) {
      if (!this.terreno.rompible(...p)) continue;
      const b = j.registro.bloques[j.mundo.get(...p)]!;
      // El puente se vuelve a armar moviéndolo: no hace falta guardarlo.
      if (b.id !== HOJA) this.o.roturas.push([...p, b.id]);
      j.render.particulas.estallar(p, b, 12);
      j.ponerBloque(p, null);
    }
    this.cambio();
  }
  impacto(p: Vec3): void {
    const u = this.j.jugador, l: Vec3[] = [p];
    for (const [a, b, c] of [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, -1, 0], [0, -1, 1]] as const) if (l.length < 4 + Math.min(3, this.nivel)) l.push([p[0] + a, p[1] + b, p[2] + c]);
    this.romper(l);
    sonar({ tono: 80, hasta: 35, dura: 0.6, onda: 'sine', volumen: 0.35 }); sonar({ tono: 300, hasta: 60, dura: 0.3, onda: 'sawtooth', volumen: 0.08 });
    if (Math.hypot(u.pos[0] - p[0] - 0.5, u.pos[1] - p[1] - 1, u.pos[2] - p[2] - 0.5) < 2.6) this.pegar([p[0] + 0.5, p[1], p[2] + 0.5], 1.5);
  }
  /** Los Candiles la frenan en el aire. */
  reventar([x, y, z]: Vec3): void { this.burbuja--; this.j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: '#b9a2f0', lado: '#ffffff' }, 40); sonar({ tono: 600, hasta: 1500, dura: 0.35, onda: 'triangle', volumen: 0.1 }); this.dice('Una burbuja de los Candiles frenó la piedra.'); }
  /** Un golpe a quien juega. Con poca vida, sólo empuja: un asedio no deja a nadie en el piso. */
  pegar(desde: Readonly<Vec3>, fuerza = 1): void {
    const { j } = this, u = j.jugador, d = plano(u.pos, desde) || 1, empuje: Vec3 = [((u.pos[0] - desde[0]) / d) * 5 * fuerza, 2.5, ((u.pos[2] - desde[2]) / d) * 5 * fuerza];
    if (j.salud.vida > this.minimo) { j.herir(1, 'La hueste te pasó por encima.', { empuje }); return; }
    if (!j.cubierto) u.empujar(empuje);
    this.dice('Estás sin aire. No te van a sacar más vida, pero tomate un respiro.');
  }
  /** Alguien se lleva un saco del cofre. Devuelve si quedaba. */
  tomar(): boolean { if (this.quedan <= 0) return false; this.quedan--; this.dice('¡Se llevan un saco! Todavía lo podés alcanzar.'); return true; }
  recuperado(): void { this.quedan++; this.dichos.delete('¡Se llevan un saco! Todavía lo podés alcanzar.'); this.o.avisar('Recuperaste el saco.'); }
  robado(): void { this.perdidos++; this.o.avisar(this.perdidos >= SACOS ? 'Se llevaron el último saco.' : `Se fueron con un saco. Quedan ${SACOS - this.perdidos}.`); }
  rindio(): void { this.rendidos++; sonar({ tono: 440, hasta: 660, dura: 0.15, onda: 'triangle', volumen: 0.07 }); }

  private nacer(que: Tropa): void {
    const z = this.terreno.zona, libre = z.filter((p) => this.tropa.every((s) => plano(s.pos, [p[0] + 0.5, 0, p[2] + 0.5]) > 1.2)), l = libre.length ? libre : z;
    // Las máquinas, en el fondo.
    const p = que === 'catapulta' ? [...l].sort((a, b) => plano(b, this.trono) - plano(a, this.trono))[0]! : l[Math.floor(Math.random() * l.length)]!;
    if (que === 'ariete') { this.maquinas.push(new Ariete(this, p)); this.dice('Baja un ariete. Va derecho a la muralla: rompelo antes de que llegue.'); }
    else if (que === 'catapulta') { this.maquinas.push(new Catapulta(this, p)); this.dice('Armaron una catapulta. Va a tirar hasta que alguien la rompa.'); }
    else this.tropa.push(new Soldado(this, que, this.n++, p));
  }
  /** Todos se van. */
  retirada(f: Final): void { if (this.final) return; this.final = f; this.cola = []; for (const s of this.tropa) s.retirar(); for (const x of this.maquinas) x.liberar(); this.maquinas = []; for (const e of this.escalas) e.caer(); }
  /** Devuelve false cuando ya no queda nadie. */
  actualizar(dt: number): boolean {
    this.t += dt;
    if (this.sucio > 0 && (this.sucio -= dt) <= 0) this.medir();
    if (!this.final) {
      // De a uno cada tanto: dibujar a alguien por primera vez cuesta.
      const q = this.cola[0];
      if (q && (this.nace -= dt) <= 0 && (q.cuando <= this.t || this.faltan === this.cola.length) && this.tropa.length < JUNTOS) { this.cola.shift(); this.nace = 0.35; if (q.cuando > this.t) this.adelantar(q.cuando); this.nacer(q.que); }
      this.lejos = plano(this.j.jugador.pos, this.trono) > 95 ? this.lejos + dt : 0;
      const pelean = this.tropa.some((s) => s.pelea);
      if (this.perdidos >= SACOS || this.lejos > 12) this.retirada('perdio');
      // Sin nadie que las maneje, las máquinas quedan ahí.
      else if (!this.cola.length && !pelean && !this.maquinas.some((x) => x instanceof Ariete && !x.listo)) this.retirada('gano');
      else if (this.t > DURA) this.retirada('gano');
    }
    for (const l of [this.tropa, this.maquinas, this.escalas] as { actualizar(dt: number): boolean; liberar(): void }[][]) for (let i = l.length - 1; i >= 0; i--) if (!l[i]!.actualizar(dt)) { l[i]!.liberar(); l.splice(i, 1); }
    for (const d of this.defensores) d.actualizar(dt);
    this.disparar(dt);
    return !this.final || this.tropa.length > 0 || this.escalas.length > 0;
  }
  /** Las balistas tiran solas, para el lado al que miran y a lo que tienen a la vista. */
  private disparar(dt: number): void {
    const { j } = this;
    for (const b of this.balistas) {
      if ((b.espera -= dt) > 0) continue;
      b.espera = 0.8;
      if (this.final) continue;
      const de: Vec3 = [b.pos[0] + 0.5, b.pos[1], b.pos[2] + 0.5];
      let va: Soldado | Ariete | Catapulta | null = null, lejos = ALCANCE;
      for (const s of [...this.maquinas, ...this.tropa]) {
        if (s instanceof Soldado ? !s.pelea || s.estado === 'baja' || s.estado === 'sube' : !s.viva) continue;
        const d = plano(s.pos, de), a = Math.atan2(s.pos[0] - de[0], s.pos[2] - de[2]) - b.rumbo;
        if (d < lejos && d > 1.5 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.25 && libre(j.mundo, de, s.pos)) { va = s; lejos = d; }
      }
      if (!va) continue;
      b.espera = RECARGA;
      this.virotes.push({ t: 0, dura: Math.max(0.12, lejos / 34), de: [de[0], de[1] + 1.05, de[2]], s: va, obj: new Objeto(j, malla('virote')) });
      sonar({ tono: 180, hasta: 480, dura: 0.13, onda: 'sawtooth', volumen: 0.05 });
    }
    for (let i = this.virotes.length - 1; i >= 0; i--) {
      const v = this.virotes[i]!, k = Math.min(1, (v.t += dt / v.dura)), a: Vec3 = [v.s.pos[0], v.s.pos[1] + 1, v.s.pos[2]], d = plano(a, v.de) || 1;
      v.obj.poner([v.de[0] + (a[0] - v.de[0]) * k, v.de[1] + (a[1] - v.de[1]) * k, v.de[2] + (a[2] - v.de[2]) * k]);
      v.obj.grupo.lookAt(...a);
      if (k < 1) continue;
      v.s.recibir(2, [(a[0] - v.de[0]) / d, 0, (a[2] - v.de[2]) / d]);
      v.obj.liberar(); this.virotes.splice(i, 1);
    }
  }
  /** Ya no queda nadie de esta oleada: la que sigue no se hace esperar. */
  private adelantar(cuando: number): void { this.t = cuando; }
  liberar(): void { for (const x of [...this.tropa, ...this.maquinas, ...this.escalas, ...this.defensores]) x.liberar(); for (const v of this.virotes) v.obj.liberar(); }
}
