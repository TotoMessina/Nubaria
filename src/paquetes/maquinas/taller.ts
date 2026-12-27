import type { Caido } from '../../motor/caidos';
import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';
import { frente, GUARDAN, idDe, mas, type Clase } from './clases';
import { entran, faenasDe, meter, sumar, TALADRA, total, trabajar, TRABA, trabaDe, vacio, veta, type Cosas, type Estado, type Faena } from './faenas';
import { enchufes, oficios, type Enchufe, type Oficio } from './extension';
import { delAgua, delViento, enlazar, type Red } from './fuerza';
import { Senales } from './senales';

/** Una pieza puesta en el mundo. */
export interface Puesta extends Clase {
  pos: Vec3;
  red: Red | null;
  /** Le llega señal; en una fuente, la está dando. */
  activa: boolean;
  /** Lo que giró hasta ahora, y a qué ritmo anda. */
  fase: number;
  ritmo: number;
  espera: number;
}
export type Guardado = { cajas: [pos: string, estado: Estado][] };

/** Metros por segundo de una cinta y de un elevador a pleno. */
const CINTA = 1.7, ELEVA = 1.5;
/** Alto de la cinta: ahí va apoyado lo que lleva. */
const BANDA = 0.1;
/** Segundos entre un paso de las señales y otro, entre medidas del viento y el agua, y entre cosa y cosa que sale de una tolva o de una máquina. */
const PASO = 0.12, MIDE = 0.8, SUELTA = 0.22;
/** Segundos que dura apretado un botón, y metros a los que se activa el sensor de paso. */
const PULSO = 1, CERCA = 3.2;
/** Cosas juntas en el piso antes de que una máquina deje de tirar más. */
const PILA = 64;

/** Todas las máquinas de un mundo. No sabe nada de dibujo: sólo mira y cambia bloques y objetos del piso. */
export class Taller {
  readonly piezas = new Map<number, Puesta>();
  readonly estados = new Map<string, Estado>();
  private senales = new Senales();
  private redes: Red[] = [];
  private pulsos = new Map<number, number>();
  private sobre = new Map<number, Caido[]>();
  private faenas = new Map<string, Faena[]>();
  private version = -1;
  private espera = 0;
  private mide = 0;
  private enlaza = false;

  constructor(private j: Juego, private clases: ReadonlyMap<number, Clase>, g?: Guardado) {
    for (const [k, e] of g?.cajas ?? []) this.estados.set(k, { entra: this.limpias(e.entra), sale: this.limpias(e.sale), avance: e.avance, lena: e.lena, ...(e.fuego ? { fuego: this.limpias(e.fuego) } : {}), ...(e.mano ? { mano: true } : {}), ...(e.orden ? { orden: e.orden } : {}) });
  }
  guardar(): Guardado { return { cajas: [...this.estados].filter(([, e]) => total(e.entra) || total(e.sale) || e.lena > 0 || total(e.fuego ?? {})).map(([k, e]) => [k, { ...e, entra: { ...e.entra }, sale: { ...e.sale }, ...(e.fuego ? { fuego: { ...e.fuego } } : {}), ...(e.orden ? { orden: [...e.orden] } : {}) }]) }; }
  /** Si se sacó un paquete, lo que nombraba ya no está. */
  private limpias(c: Cosas): Cosas { return Object.fromEntries(Object.entries(c).filter(([id]) => this.j.registro.existe(id))); }

  en = (p: Readonly<Vec3>): Puesta | undefined => (this.j.mundo.dentro(...p as Vec3) ? this.piezas.get(this.j.mundo.indice(...p as Vec3)) : undefined);
  estado(p: Puesta): Estado { return this.estadoEn(p.pos); }
  estadoEn(pos: Readonly<Vec3>): Estado { const k = pos.join(); let e = this.estados.get(k); if (!e) this.estados.set(k, (e = vacio())); return e; }
  faenasDe(p: Puesta): Faena[] { let f = this.faenas.get(p.tipo); if (!f) this.faenas.set(p.tipo, (f = faenasDe(p.tipo, (id) => this.j.registro.existe(id)))); return f; }
  apretar(p: Puesta): void { this.pulsos.set(this.j.mundo.indice(...p.pos), PULSO); }

  /** Busca las piezas de nuevo. Todas tienen forma propia, así que alcanza con mirar esos bloques. */
  private leer(): void {
    const { mundo: m, registro: r } = this.j, antes = new Map(this.piezas);
    this.version = m.versionSueltos;
    this.piezas.clear();
    for (const [i, num] of m.sueltos) {
      const c = this.clases.get(num);
      if (!c) continue;
      const v = antes.get(i), sigue = v?.tipo === c.tipo ? v : undefined;
      this.piezas.set(i, { ...c, pos: m.posicion(i), red: null, activa: sigue?.activa ?? false, fase: sigue?.fase ?? 0, ritmo: sigue?.ritmo ?? 0, espera: sigue?.espera ?? 0 });
    }
    // Lo que había en una caja que ya no está queda en el piso.
    for (const [k, e] of this.estados) {
      const p = k.split(',').map(Number) as Vec3, q = this.en(p);
      if (q && GUARDAN.has(q.tipo)) continue;
      this.estados.delete(k);
      for (const c of [e.entra, e.sale, e.fuego ?? {}]) for (const [id, n] of Object.entries(c)) this.j.caidos.soltar(r.num(id), n, [p[0] + 0.3 + Math.random() * 0.4, p[1] + 0.3, p[2] + 0.3 + Math.random() * 0.4], [0, 2, 0]);
    }
    for (const i of this.pulsos.keys()) if (this.piezas.get(i)?.tipo !== 'boton') this.pulsos.delete(i);
    this.senales.armar(this.piezas.values(), this.en);
    this.enlaza = true;
  }

  actualizar(dt: number): void {
    const { j } = this, m = j.mundo;
    if (m.versionSueltos !== this.version) this.leer();
    if (!this.piezas.size) return;
    this.sobre.clear();
    for (const c of j.caidos.lista) {
      const p: Vec3 = [Math.floor(c.pos[0]), Math.floor(c.pos[1] + 0.05), Math.floor(c.pos[2])];
      if (!m.dentro(...p)) continue;
      const i = m.indice(...p), l = this.sobre.get(i);
      if (l) l.push(c); else this.sobre.set(i, [c]);
    }
    for (const [i, t] of this.pulsos) if (t > dt) this.pulsos.set(i, t - dt); else this.pulsos.delete(i);
    if ((this.espera -= dt) <= 0) { this.espera = PASO; this.avisos(); }
    if (this.enlaza) { this.enlaza = false; this.redes = enlazar(this.piezas.values(), this.en); this.mide = 0; }
    if ((this.mide -= dt) <= 0) { this.mide = MIDE; this.medir(); }
    for (const [i, p] of this.piezas) this.mover(i, p, dt);
  }

  private medir(): void {
    const viento = Math.hypot(...this.j.jugador.viento);
    for (const r of this.redes) {
      r.da = r.motores.reduce((s, p) => s + (p.tipo === 'molino' ? delViento(this.j.mundo, p, frente(p.rumbo), viento) : delAgua(this.j.mundo, p)), 0);
      r.marcha = r.da ? Math.min(1, r.da / Math.max(0.01, r.gasta)) : 0;
    }
  }

  /* ---- Señales ---- */
  private avisos(): void {
    const { j } = this, m = j.mundo;
    const embragues = [...this.piezas.values()].filter((p) => p.tipo === 'embrague'), antes = embragues.map((p) => p.activa);
    const compuertas = [...this.piezas.values()].filter((p) => p.tipo === 'compuerta').map((p) => [p, p.activa] as const);
    this.senales.paso((p) => this.prendida(p));
    if (embragues.some((p, i) => p.activa !== antes[i])) this.enlaza = true;
    // Una compuerta también se mueve a mano: la señal sólo manda cuando cambia.
    for (const [p, habia] of compuertas) if (p.activa !== habia && p.activa !== p.on) for (const [num, c] of this.clases) if (c.tipo === 'compuerta' && c.on === p.activa) { j.ponerBloque(p.pos, j.registro.def(num).id); break; }
    // Las lámparas y las puertas son otro bloque cuando están prendidas: así alumbran o dejan pasar de verdad.
    for (const p of this.piezas.values()) {
      if ((p.tipo !== 'lampara' && p.tipo !== 'puerta') || p.activa === p.on) continue;
      if (p.tipo === 'puerta' && !p.activa && (j.jugador.ocupa(p.pos) || this.sobre.has(m.indice(...p.pos)))) continue;
      j.ponerBloque(p.pos, idDe(p.tipo, p.rumbo, p.activa));
    }
  }
  private prendida(p: Puesta): boolean {
    const { j } = this, i = j.mundo.indice(...p.pos), [x, y, z] = j.jugador.pos;
    switch (p.tipo) {
      case 'palanca': return p.on;
      case 'boton': return this.pulsos.has(i);
      case 'pisador': return this.sobre.has(i) || (Math.floor(x) === p.pos[0] && Math.floor(z) === p.pos[2] && Math.abs(y - p.pos[1]) < 0.4);
      case 'luz': return j.esNoche;
      case 'paso': return Math.hypot(x - p.pos[0] - 0.5, y + 0.8 - p.pos[1] - 0.5, z - p.pos[2] - 0.5) < CERCA;
      case 'llenado': return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some((d) => {
        const q = this.en(mas(p.pos, d as Vec3));
        if (!q || !GUARDAN.has(q.tipo)) return false;
        const e = this.estado(q);
        // Normal avisa cuando está llena; prendido (`on`), cuando hay algo.
        return p.on ? total(e.entra) + total(e.sale) > 0 : q.tipo === 'caja' ? entran('caja', e, '', []) === 0 : total(e.sale) >= trabaDe(q.tipo);
      });
      default: return false;
    }
  }

  /* ---- Movimiento ---- */
  private mover(i: number, p: Puesta, dt: number): void {
    const marcha = p.red?.marcha ?? 0;
    p.ritmo = marcha;
    p.espera -= dt;
    if (p.tipo === 'cinta') this.llevar(i, p, marcha, dt);
    else if (p.tipo === 'elevador') this.subir(i, p, marcha, dt);
    else if (p.tipo === 'tolva') { if (!p.activa && p.espera <= 0) { p.espera = SUELTA; this.bajar(p); } }
    else if (p.tipo === 'taladro') this.taladrar(p, marcha, dt);
    else if (oficios[p.tipo]) this.oficiar(p, oficios[p.tipo]!, marcha, dt);
    else if (p.tipo === 'sierra' || p.tipo === 'prensa' || p.tipo === 'horno') {
      const e = this.estado(p), horno = p.tipo === 'horno', antes = e.avance;
      const hizo = trabajar(e, this.faenasDe(p), p.activa ? 0 : horno ? 1 + marcha : marcha, dt, horno);
      p.ritmo = hizo || e.avance > antes ? (horno ? 1 + marcha : marcha) : 0;
      this.expulsar(p, e);
    }
    p.fase += p.ritmo * dt;
  }

  /** Lo que va sobre una máquina no se pega a la mochila, salvo agachado. */
  private soltarse(c: Caido): void { if (!this.j.jugador.agachado) c.espera = Math.max(c.espera, 0.25); }
  private quitar(c: Caido, k: number): void { if ((c.cantidad -= k) <= 0) this.j.caidos.lista.delete(c); }

  private llevar(i: number, p: Puesta, marcha: number, dt: number): void {
    const lista = this.sobre.get(i);
    if (!lista) return;
    // La cinta sostiene lo que lleva, aunque esté en el aire.
    for (const c of lista) if (c.pos[1] < p.pos[1] + BANDA && c.vel[1] <= 0) { c.pos[1] = p.pos[1] + BANDA; c.vel[1] = 0; if (!marcha) c.vel[0] = c.vel[2] = 0; }
    if (!marcha) return;
    const d = frente(p.rumbo), sigue = mas(p.pos, d);
    for (const c of lista) {
      if (c.cantidad <= 0) continue; // ya se la llevó otra pieza en este cuadro
      this.soltarse(c);
      const avance = (c.pos[0] - p.pos[0] - 0.5) * d[0] + (c.pos[2] - p.pos[2] - 0.5) * d[2];
      if (avance > 0.3 && this.recibe(sigue)) {
        const n = this.entregar(sigue, this.j.registro.def(c.num).id, c.cantidad);
        if (n) { this.quitar(c, n); continue; }
        c.vel[0] = c.vel[2] = 0;
        continue;
      }
      // Hacia adelante, y de a poco hacia el medio. Lo de más compensa el roce del piso.
      const v = CINTA * marcha * (1 + 9 * dt);
      for (const e of [0, 2] as const) c.vel[e] = d[e] ? d[e] * v : (p.pos[e] + 0.5 - c.pos[e]) * 5;
    }
  }
  private subir(i: number, p: Puesta, marcha: number, dt: number): void {
    const lista = this.sobre.get(i);
    if (!lista || !marcha) return;
    const d = frente(p.rumbo), otro = this.en(mas(p.pos, [0, 1, 0]))?.tipo === 'elevador', sale = mas(p.pos, d);
    for (const c of lista) {
      if (c.cantidad <= 0) continue; // ya se la llevó otra pieza en este cuadro
      this.soltarse(c);
      const alto = c.pos[1] - p.pos[1];
      c.vel = [(p.pos[0] + 0.5 - c.pos[0]) * 5, 0.3, (p.pos[2] + 0.5 - c.pos[2]) * 5];
      if (otro || alto < 0.55) { c.pos[1] += ELEVA * marcha * dt; continue; }
      // Arriba de todo sale hacia adelante.
      if (this.recibe(sale)) { this.quitar(c, this.entregar(sale, this.j.registro.def(c.num).id, c.cantidad)); continue; }
      for (const e of [0, 2] as const) if (d[e]) c.vel[e] = d[e] * 2;
    }
  }

  /** De la tolva hacia abajo: lo que tiene encima en el piso, o lo que hay en la caja o la máquina de arriba. */
  private bajar(p: Puesta): void {
    const { j } = this, abajo = mas(p.pos, [0, -1, 0]), arriba = mas(p.pos, [0, 1, 0]);
    if (!j.mundo.dentro(...arriba)) return;
    for (const c of this.sobre.get(j.mundo.indice(...arriba)) ?? []) {
      if (c.cantidad <= 0) continue;
      this.soltarse(c);
      if (this.entregar(abajo, j.registro.def(c.num).id, 1)) return this.quitar(c, 1);
    }
    const q = this.en(arriba), otro = q ? undefined : this.enchufe(arriba);
    if (otro) { for (const id of otro.hay(arriba)) if (this.entregar(abajo, id, 1)) return otro.sacar(arriba, id); return; }
    if (!q || !GUARDAN.has(q.tipo)) return;
    const e = this.estado(q), de = q.tipo === 'caja' ? e.entra : e.sale;
    for (const id of Object.keys(de)) if (this.entregar(abajo, id, 1)) return sumar(de, id, -1);
  }
  private taladrar(p: Puesta, marcha: number, dt: number): void {
    const { j } = this, e = this.estado(p), que = this.debajo(p);
    p.ritmo = que && !p.activa && total(e.sale) < TRABA ? marcha : 0;
    if (que && p.ritmo && (e.avance += (dt * marcha) / TALADRA) >= 1) {
      e.avance = 0;
      const b = j.registro.def(j.registro.num(que)), sale = veta(que, b.pisada === 'dura', j.distancia, Math.random, (id) => j.registro.existe(id));
      sumar(e.sale, sale, 1);
      const [x, y, z] = p.pos;
      if (Math.hypot(x - j.jugador.pos[0], y - j.jugador.pos[1], z - j.jugador.pos[2]) < 20) j.render.particulas.estallar([x, y - 0.4, z], b, 6);
    }
    this.expulsar(p, e);
  }
  /** Qué se puede taladrar justo abajo: el suelo de las islas. No lo gasta. */
  debajo(p: Puesta): string | null {
    const { registro: r, mundo: m } = this.j, b = r.bloques[m.get(p.pos[0], p.pos[1] - 1, p.pos[2])];
    if (!b) return null;
    if (b.id === 'horizonte:oro' || b.id === 'base:esquirla' || b.id.startsWith('supervivencia:mineral-')) return r.existe('base:pizarra') ? 'base:pizarra' : null;
    return r.tierras.some((t) => Object.values(t.suelo).includes(b.id)) ? b.id : null;
  }
  private oficiar(p: Puesta, o: Oficio, marcha: number, dt: number): void {
    const e = this.estado(p);
    p.ritmo = p.activa || total(e.sale) >= TRABA ? 0 : marcha;
    if (p.ritmo && (e.avance += (dt * marcha) / o.tarda) >= 1) {
      e.avance = 0;
      for (const [id, k] of Object.entries(o.hacer(this.j, p) ?? {})) sumar(e.sale, id, k);
    }
    this.expulsar(p, e, o.atras);
  }
  private expulsar(p: Puesta, e: Estado, atras = false): void {
    if (p.espera > 0) return;
    const id = Object.keys(e.sale)[0];
    if (!id) return;
    p.espera = SUELTA;
    const a = mas(p.pos, frente(atras ? (p.rumbo + 2) % 4 : p.rumbo)), sigue = this.en(a)?.tipo;
    // Lo que cargó una persona no salta al piso: sólo pasa a otra pieza.
    if (p.tipo === 'horno' && e.mano && sigue !== 'cinta' && sigue !== 'elevador' && !this.recibe(a)) return;
    if (this.entregar(a, id, 1)) sumar(e.sale, id, -1);
  }

  /* ---- Pasar cosas de una pieza a otra ---- */
  /** ¿Hay ahí algo que guarda o que baja? */
  private recibe(p: Vec3): boolean { const q = this.en(p); return q ? q.tipo === 'tolva' || GUARDAN.has(q.tipo) : !!this.enchufe(p); }
  private enchufe(p: Vec3): Enchufe | undefined { const b = this.j.registro.bloques[this.j.mundo.get(...p)]; return b ? enchufes.get(b.id) : undefined; }
  /** Deja hasta `k` en un lugar y devuelve cuántas quedaron: adentro de una máquina, o en el piso si está libre. */
  entregar(a: Vec3, id: string, k: number, hondo = 0): number {
    const { j } = this, m = j.mundo, q = this.en(a);
    if (!m.dentro(...a) || hondo > 8) return 0;
    if (q?.tipo === 'tolva') return q.activa ? 0 : this.entregar(mas(a, [0, -1, 0]), id, k, hondo + 1);
    if (q && GUARDAN.has(q.tipo)) {
      const e = this.estado(q), n = meter(q.tipo, e, id, k, this.faenasDe(q));
      if (n) delete e.mano; // lo alimenta otra pieza: vuelve a soltar lo que hace
      return n;
    }
    const otro = q ? undefined : this.enchufe(a);
    if (otro) return otro.meter(a, id, k);
    if (m.solido(...a)) return 0;
    const num = j.registro.num(id), i = m.indice(...a), hay = this.sobre.get(i) ?? [], enCinta = q?.tipo === 'cinta' || q?.tipo === 'elevador';
    if (enCinta ? hay.length > 3 : hay.reduce((s, c) => s + c.cantidad, 0) >= PILA) return 0;
    const igual = enCinta ? undefined : hay.find((c) => c.num === num && j.caidos.lista.has(c));
    if (igual) { igual.cantidad += k; return k; }
    j.caidos.soltar(num, k, [a[0] + 0.5, a[1] + (enCinta ? BANDA : 0.5), a[2] + 0.5], [0, 0, 0], 0.4);
    return k;
  }
}
