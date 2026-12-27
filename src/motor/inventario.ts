import { TABLA } from './crafteo';
import type { Eventos } from './eventos';
import type { Registro } from './registro';
import { CUERPO, type DefReceta } from './tipos';

/** Casillas de la barra rápida, las primeras; las demás son la mochila: 3 filas de 9. */
export const LUGARES = 9, CASILLAS = LUGARES + 27;
/** Lo más que entra en una casilla. Las herramientas y lo que se pone van de a uno. */
export const MONTON = 64;
/** Lo que hay de cada cosa en modo creativo. */
const DE_SOBRA = 999;
/** Parte del golpe que ataja cada punto de defensa, y lo más que se puede atajar. */
const POR_PUNTO = 0.04, TOPE = 0.8;

/** `num` 0 es vacía, y entonces `k` también es 0: nunca queda una casilla con cero de algo. `gasto` son los usos que ya tiene encima. */
export interface Casilla { num: number; k: number; gasto: number }
const vacia = (): Casilla => ({ num: 0, k: 0, gasto: 0 });

export class Inventario {
  readonly casillas: Casilla[] = Array.from({ length: CASILLAS }, vacia);
  /** Lo que se está moviendo con el mouse en la mochila. */
  mano: Casilla = vacia();
  /** La tabla de crafteo. Con `ancho` 2 se usan sólo las 4 de la esquina, y con 3, en la mesa, todas. */
  readonly tabla: Casilla[] = Array.from({ length: TABLA }, vacia);
  ancho: 2 | 3 = 2;
  /** Lo que no entró al abrir una partida de cuando no había límite. Va entrando solo a medida que hay lugar. */
  espera: Casilla[] = [];
  /** Desgaste de lo que se guardó en cajas y botes, que sólo saben cuántas cosas tienen. Lo recupera lo primero igual que vuelva. */
  readonly aparte = new Map<number, number[]>();
  elegido = 0;
  /** Lo que se lleva puesto, en el orden de `CUERPO`; 0 es nada. No está en las casillas. */
  readonly puesto: number[] = Array(CUERPO.length).fill(0);
  readonly gastoPuesto: number[] = Array(CUERPO.length).fill(0);
  /** En modo creativo nada se gasta. */
  sinFin = false;
  /** Todo lo que se puede elegir en modo creativo. */
  private catalogo = new Set<number>();

  constructor(private registro: Registro, private eventos: Eventos) {}

  /* ---- Para leer ---- */
  /** Números de bloque en la barra rápida; 0 es un lugar vacío. */
  get barra(): number[] { return this.casillas.slice(0, LUGARES).map((c) => c.num); }
  get actual(): number { return this.casillas[this.elegido]!.num; }
  /** Cuánto hay en total de cada cosa. */
  get cantidades(): ReadonlyMap<number, number> {
    if (this.sinFin) return new Map([...this.catalogo].map((n) => [n, DE_SOBRA]));
    const m = new Map<number, number>();
    for (const c of this.casillas) if (c.num) m.set(c.num, (m.get(c.num) ?? 0) + c.k);
    return m;
  }
  cuenta(n: number): number {
    if (!n) return 0;
    if (this.sinFin && this.catalogo.has(n)) return DE_SOBRA;
    let t = 0;
    for (const c of this.casillas) if (c.num === n) t += c.k;
    return t;
  }
  cuentaDe(id: string): number { return this.cuenta(this.registro.num(id)); }
  /** Cuántos entran en una casilla. */
  tope(n: number): number { const b = this.registro.bloques[n]; return b?.herramienta || b?.equipo ? 1 : b?.monton ?? MONTON; }
  /** Cuántos más entran en total. */
  lugar(n: number): number {
    const t = this.tope(n);
    return this.sinFin ? Infinity : this.casillas.reduce((s, c) => s + (!c.num ? t : c.num === n ? Math.max(0, t - c.k) : 0), 0);
  }

  /* ---- Sumar y gastar ---- */
  /** Modo creativo: hay de todo lo que se puede llevar. */
  llenar(): void {
    this.sinFin = true;
    this.espera = [];
    this.catalogo = new Set(this.registro.catalogo);
    this.cambio();
  }

  /** Primero completa los montones que ya hay; después usa la primera casilla libre, empezando por la barra. Devuelve lo que no entró. */
  private meter(n: number, k: number, gasto = 0): number {
    const t = this.tope(n);
    for (const c of this.casillas) if (k > 0 && c.num === n && c.k < t) { const va = Math.min(k, t - c.k); c.k += va; k -= va; }
    for (const c of this.casillas) if (k > 0 && !c.num) { const va = Math.min(k, t); Object.assign(c, { num: n, k: va, gasto }); k -= va; gasto = 0; }
    return k;
  }
  /** Lo que no entra queda en el piso: el juego escucha 'inventario:lleno'. */
  sumar(n: number, k = 1, gasto = 0): void {
    const antes = this.aparte.get(n);
    if (antes && !gasto && !this.sinFin) {
      for (; k > 0 && antes.length; k--) this.entrar(n, 1, antes.pop());
      if (!antes.length) this.aparte.delete(n);
    }
    this.entrar(n, k, gasto);
  }
  private entrar(n: number, k: number, gasto = 0): void {
    if (!n || k <= 0) return;
    // En creativo ya hay de todo: alcanza con tenerlo a mano una vez.
    if (this.sinFin) { if (!this.casillas.some((c) => c.num === n)) this.meter(n, 1); return this.cambio(); }
    const sobra = this.meter(n, k, gasto);
    this.cambio();
    if (sobra) this.eventos.emitir('inventario:lleno', { num: n, cantidad: sobra, gasto: sobra === k ? gasto : 0 });
  }
  /** Devuelve false, sin gastar nada, si no alcanza. Usa primero lo que está en la mano y después lo de más atrás en la mochila. */
  gastar(n: number, k = 1, aparte = false): boolean {
    if (this.sinFin && this.cuenta(n)) return true;
    if (!n || this.cuenta(n) < k) return false;
    for (const c of [this.casillas[this.elegido]!, ...[...this.casillas].reverse()]) {
      if (k <= 0) break;
      if (c.num !== n) continue;
      const va = this.quitar(c, k);
      k -= va.k;
      if (aparte) this.apartar(n, va.gasto);
    }
    this.cambio();
    return true;
  }
  /** Como `gastar`, para lo que se guarda en algún lado y puede volver: no pierde su desgaste. */
  guardar(n: number, k = 1): boolean { return this.gastar(n, k, true); }
  /** Anota el desgaste de algo que se guardó en otro lado, y lo recupera al volver. */
  apartar(n: number, gasto: number): void { if (gasto && !this.sinFin) this.aparte.set(n, [...(this.aparte.get(n) ?? []), gasto]); }
  recuperar(n: number): number {
    const l = this.aparte.get(n), gasto = l?.pop() ?? 0;
    if (l && !l.length) this.aparte.delete(n);
    return gasto;
  }
  /** Saca de una casilla hasta `k`, con el desgaste que tenga. */
  sacar(lugar: number, k = Infinity): Casilla {
    const c = this.casillas[lugar]!, va = this.sinFin && c.num ? { ...c, k: 1 } : this.quitar(c, k);
    this.cambio();
    return va;
  }
  private quitar(c: Casilla, k: number): Casilla {
    const va = { ...c, k: Math.min(c.k, k) };
    c.k -= va.k;
    if (!c.k) Object.assign(c, vacia());
    return va;
  }
  /** Cambia lo que hay en la mano por otra cosa, sin mover nada de lugar. */
  reemplazar(n: number): void { Object.assign(this.casillas[this.elegido]!, { num: n, k: 1, gasto: 0 }); this.cambio(); }

  /** Después de abrir una partida: entra lo que estaba esperando, hasta donde haya lugar. */
  acomodar(): void { this.cambio(); }
  /** Cada cambio pasa por acá: entra lo que estaba esperando, si hay lugar. */
  private cambio(): void {
    if (this.espera.length && !this.mano.num) {
      for (const c of this.espera) if (this.lugar(c.num)) c.k = this.meter(c.num, c.k, c.gasto);
      this.espera = this.espera.filter((c) => c.k > 0);
    }
    this.eventos.emitir('inventario', undefined);
  }

  /* ---- Desgaste ---- */
  /** Golpes que aguanta algo nuevo; 0 si no se gasta. */
  aguanta(n: number): number { const b = this.registro.bloques[n]; return b?.herramienta?.usos ?? b?.equipo?.usos ?? 0; }
  /** Cuánto le queda, de 0 a 1, a algo con ese gasto encima. */
  resto(n: number, gasto: number): number { const t = this.aguanta(n); return t ? 1 - gasto / t : 1; }
  /** Cuánto le queda al que se está usando: el puesto, el de la mano o el primero que haya. */
  queda(n: number): number { const i = n ? this.puesto.indexOf(n) : -1; return this.resto(n, i >= 0 ? this.gastoPuesto[i]! : this.enUso(n)?.gasto ?? 0); }
  private enUso(n: number): Casilla | undefined { const c = this.casillas[this.elegido]!; return c.num === n ? c : this.casillas.find((o) => o.num === n); }
  /** Gasta usos de una herramienta o de algo puesto. Devuelve true si se rompió. */
  desgastar(n: number, k = 1): boolean {
    const total = this.aguanta(n), i = n ? this.puesto.indexOf(n) : -1, c = i < 0 && n ? this.enUso(n) : undefined;
    if (this.sinFin || !total || k <= 0 || (i < 0 && !c)) return false;
    const van = (c ? c.gasto : this.gastoPuesto[i]!) + k, rota = van >= total;
    if (c) { if (rota) this.quitar(c, 1); else c.gasto = van; }
    else { this.gastoPuesto[i] = rota ? 0 : van; if (rota) this.puesto[i] = 0; }
    this.cambio();
    return rota;
  }

  /* ---- Lo puesto ---- */
  private lugarDe(n: number): number { const e = this.registro.bloques[n]?.equipo; return e ? CUERPO.indexOf(e.lugar) : -1; }
  /** Cambia lo puesto en ese lugar por lo que hay en una casilla, o al revés. */
  private canjear(i: number, c: Casilla): void {
    const antes = this.puesto[i]!, gasto = this.gastoPuesto[i]!;
    this.puesto[i] = c.num;
    this.gastoPuesto[i] = c.gasto;
    Object.assign(c, antes ? { num: antes, k: 1, gasto } : vacia());
    this.cambio();
  }
  /** Se pone una pieza de la mochila; la que estaba queda en su casilla. */
  vestir(n: number): boolean {
    const i = this.lugarDe(n), c = this.enUso(n);
    if (i < 0 || !c) return false;
    this.canjear(i, c);
    return true;
  }
  /** Devuelve false, y no hace nada, si no hay dónde guardarlo. */
  desvestir(i: number): boolean {
    const libre = this.casillas.findIndex((c, k) => k >= LUGARES && !c.num), c = this.casillas[libre] ?? this.casillas.find((o) => !o.num);
    if (!this.puesto[i] || !c) return false;
    this.canjear(i, c);
    return true;
  }
  /** Un clic en un lugar del cuerpo: pone lo que se lleva con el mouse, o levanta lo que hay. */
  clicPuesto(i: number): void { if (this.mano.num ? this.lugarDe(this.mano.num) === i : this.puesto[i]) this.canjear(i, this.mano); }
  get escudo(): number { return this.puesto[CUERPO.indexOf('escudo')]!; }
  get defensa(): number { return this.puesto.reduce((s, n) => s + (n ? this.registro.def(n).equipo?.defensa ?? 0 : 0), 0); }
  /** Lo que llega a lastimar de un golpe con la armadura puesta. `azar`, de 0 a 1, decide los medios puntos. */
  amortiguar(dano: number, azar = Math.random()): number { return Math.floor(dano * (1 - Math.min(TOPE, this.defensa * POR_PUNTO)) + azar * 0.999); }

  /* ---- Ordenar ---- */
  elegir(i: number): void { this.elegido = ((i % LUGARES) + LUGARES) % LUGARES; this.eventos.emitir('inventario', undefined); }
  /** Las casillas de la mochila, y a continuación las de la tabla. */
  casilla(i: number): Casilla { return this.casillas[i] ?? this.tabla[i - CASILLAS]!; }
  /** Un clic en una casilla. Izquierdo: levanta, deja, junta o cambia todo. Derecho: levanta la mitad o deja uno. */
  clic(i: number, derecho = false): void {
    const c = this.casilla(i), m = this.mano;
    if (!m.num) {
      if (!c.num) return;
      this.mano = this.quitar(c, derecho ? Math.ceil(c.k / 2) : c.k);
    } else if (!c.num || (c.num === m.num && c.k < this.tope(m.num))) {
      const va = this.quitar(m, derecho ? 1 : this.tope(m.num) - c.k);
      Object.assign(c, { num: va.num, k: c.k + va.k, gasto: c.num ? c.gasto : va.gasto });
    } else if (c.num !== m.num || this.tope(m.num) === 1) {
      this.mano = { ...c };
      Object.assign(c, m);
    }
    this.cambio();
  }
  /** Completa el montón que se lleva con el mouse con los iguales que haya sueltos. */
  juntar(): void {
    const m = this.mano;
    if (!m.num || this.sinFin) return;
    for (const c of [...this.casillas].sort((a, b) => a.k - b.k)) if (c.num === m.num && m.k < this.tope(m.num)) m.k += this.quitar(c, this.tope(m.num) - m.k).k;
    this.cambio();
  }
  /** Lo manda de la barra a la mochila o al revés. De la tabla vuelve a la mochila. */
  pasar(i: number): void {
    if (i >= CASILLAS) { this.recoger(this.casilla(i)); return this.cambio(); }
    const c = this.casillas[i]!, otras = i < LUGARES ? this.casillas.slice(LUGARES) : this.casillas.slice(0, LUGARES), t = this.tope(c.num);
    if (!c.num) return;
    for (const o of otras) if (c.k && o.num === c.num && o.k < t) o.k += this.quitar(c, t - o.k).k;
    const libre = otras.find((o) => !o.num);
    if (c.num && libre) Object.assign(libre, this.quitar(c, c.k));
    this.cambio();
  }
  /** Lo saca de la barra; sigue en la mochila, si hay lugar. */
  despejar(lugar: number): void {
    const libre = this.casillas.findIndex((c, i) => i >= LUGARES && !c.num);
    if (libre >= 0) this.cambiar(lugar, libre);
  }
  /** Intercambia dos casillas. */
  cambiar(a: number, b: number): void { [this.casillas[a], this.casillas[b]] = [this.casillas[b]!, this.casillas[a]!]; this.cambio(); }
  /** Junta los montones de la mochila y los acomoda. La barra queda como está. */
  ordenar(antes: (a: number, b: number) => number): void {
    const suyas = this.casillas.slice(LUGARES).filter((c) => c.num), juntas: Casilla[] = [];
    for (const c of suyas) {
      const t = this.tope(c.num);
      for (const j of juntas) if (c.k && j.num === c.num && j.k < t) j.k += this.quitar(c, t - j.k).k;
      if (c.k) juntas.push({ ...c });
    }
    juntas.sort((a, b) => antes(a.num, b.num) || b.k - a.k || a.gasto - b.gasto);
    for (let i = LUGARES; i < CASILLAS; i++) this.casillas[i] = juntas[i - LUGARES] ?? vacia();
    this.cambio();
  }
  /** Creativo: toma un montón de la lista de todo. */
  tomar(n: number): void { this.mano = { num: n, k: this.tope(n), gasto: 0 }; this.cambio(); }
  /** Deja de llevar algo con el mouse: vuelve a la mochila y, si no entra, al piso. */
  guardarMano(): void {
    const { num, k, gasto } = this.mano;
    if (!num) return;
    this.mano = vacia();
    this.sumar(num, k, gasto);
  }
  /** Lo que entra vuelve a la mochila y el resto queda donde está. */
  private recoger(c: Casilla): void {
    if (!c.num) return;
    if (this.sinFin) return void Object.assign(c, vacia());
    const sobra = this.meter(c.num, c.k, c.gasto);
    if (sobra) c.k = sobra; else Object.assign(c, vacia());
  }
  /** Al cerrar la mochila no queda nada en el mouse ni en la tabla. */
  cerrar(): void {
    this.guardarMano();
    for (const c of this.tabla) if (c.num) { const { num, k, gasto } = c; Object.assign(c, vacia()); if (!this.sinFin) this.entrar(num, k, gasto); }
    this.ancho = 2;
  }
  /** Saca del mouse uno o todos, para tirarlos. */
  soltarMano(k = Infinity): Casilla { const va = this.quitar(this.mano, k); this.cambio(); return va; }

  /** Trae algo a un lugar de la barra; lo que había ahí va adonde estaba eso. */
  poner(lugar: number, n: number): void {
    const i = this.casillas.findIndex((c) => c.num === n);
    if (i >= 0) return this.cambiar(lugar, i);
    if (this.sinFin) { Object.assign(this.casillas[lugar]!, { num: n, k: 1, gasto: 0 }); this.cambio(); }
  }

  /* ---- Fabricar ---- */
  /** De las herramientas que no se gastan alcanza con una; de las demás se pueden hacer de repuesto. */
  yaTiene(r: DefReceta): boolean { const h = this.registro.def(this.registro.num(r.da)).herramienta; return !this.sinFin && !!h && !h.usos && this.cuentaDe(r.da) > 0; }
  /** Lo que hay contando lo que ya está en la tabla. */
  cuentaCon(id: string): number { const n = this.registro.num(id); return this.tabla.reduce((s, c) => s + (c.num === n ? c.k : 0), this.cuenta(n)); }
  alcanza(r: DefReceta): boolean { return !this.yaTiene(r) && Object.entries(r.pide).every(([id, k]) => this.cuentaCon(id) >= k); }
  /** ¿Entra en la tabla que está abierta? */
  cabe(r: DefReceta): boolean { return this.ancho === 3 || this.registro.recetario.cabeEnDos(r); }
  /** Lo que sale con lo que hay en la tabla. */
  get hace(): DefReceta | undefined { return this.registro.recetario.buscar(this.tabla.map((c) => (c.num ? this.registro.def(c.num).id : null))); }
  /** Pone los materiales de una receta en su lugar. Repetido, suma para una vez más; con `todo`, para todas las que se pueda. */
  acomodarReceta(r: DefReceta, todo = false): boolean {
    if (!this.cabe(r) || !this.alcanza(r)) return false;
    const plano = this.registro.recetario.plano(r), puestas = this.hace === r ? Math.min(...this.tabla.filter((c) => c.num).map((c) => c.k)) : 0;
    for (const c of this.tabla) this.recoger(c);
    // Con la mochila llena puede no haber dónde guardar lo que estaba.
    if (this.tabla.some((c) => c.num)) { this.cambio(); return false; }
    const pide = Object.entries(r.pide), veces = Math.min(todo ? Infinity : puestas + 1, ...pide.map(([id, k]) => Math.min(this.tope(this.registro.num(id)), Math.floor(this.cuentaDe(id) / k))));
    plano.forEach((id, i) => {
      if (!id) return;
      const num = this.registro.num(id), c = this.tabla[i]!;
      if (this.sinFin) return void Object.assign(c, { num, k: veces, gasto: 0 });
      for (let faltan = veces; faltan > 0;) {
        const va = this.quitar([...this.casillas].reverse().find((o) => o.num === num)!, faltan);
        Object.assign(c, { num, k: c.k + va.k, gasto: va.gasto });
        faltan -= va.k;
      }
    });
    this.cambio();
    return true;
  }
  /** Retira lo hecho con el mouse; con `todo`, hace todo lo que se pueda y lo manda a la mochila. */
  retirar(todo = false): boolean {
    const r = this.hace;
    if (!r) return false;
    const n = this.registro.num(r.da);
    let hizo = false;
    do {
      const m = this.mano;
      if (todo ? this.lugar(n) < r.cantidad : m.num && (m.num !== n || m.k + r.cantidad > this.tope(n))) break;
      for (const c of this.tabla) if (c.num) this.quitar(c, 1);
      if (!todo) this.mano = { num: n, k: m.k + r.cantidad, gasto: 0 };
      else if (!this.sinFin) this.meter(n, r.cantidad);
      else if (!this.casillas.some((c) => c.num === n)) this.meter(n, 1);
      hizo = true;
    } while (todo && this.hace === r);
    if (hizo) this.cambio();
    return hizo;
  }
  /** Lo hace directamente, sin pasar por la tabla. */
  fabricar(r: DefReceta): boolean {
    if (!this.alcanza(r)) return false;
    for (const [id, k] of Object.entries(r.pide)) this.gastar(this.registro.num(id), k);
    const n = this.registro.num(r.da), i = this.lugarDe(n);
    // Lo primero que se hace para un lugar vacío queda puesto.
    if (i >= 0 && !this.puesto[i] && !this.sinFin) { this.puesto[i] = n; this.gastoPuesto[i] = 0; this.cambio(); } else this.entrar(n, r.cantidad);
    return true;
  }
}
