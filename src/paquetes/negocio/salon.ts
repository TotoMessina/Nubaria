import { hashTexto } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Reaccion, Vec3 } from '../../motor/tipos';
import type { Empleado } from '../propiedades/empleados';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import type { Puente } from '../pueblo/puente';
import { idDe, querer } from '../pueblo/vida';
import { caracterDe } from '../trato/reglas';
import { Signo } from '../trato/signo';
import { DelPueblo, type Cliente, type Cuerpo, Viajero } from './cliente';
import { contar, quitar } from './deposito';
import { estrellitas, pide, resena } from './frases';
import type { Sala } from './lugar';
import { type Atencion, conTarea, elegir, estrellas, LEJOS, type Local, opinar, type Paso, type Pedido, propina, RUBROS, viene } from './reglas';

/** Horas en que se atiende, segundos entre una persona y la que sigue, y cuántas hay a la vez. */
export const ABRE = 0.02, CIERRA = 0.46;
const DIA = 480, SEGUIDO = 9, PRONTO = 4, A_LA_VEZ = 5;
/** Segundos que miran antes de ir a la caja, que tarda en atender quien trabaja, que esperan a que los atiendas, y que comen. */
const MIRA = 3, TARDA = 3.5, ESPERA = 24, COME = 13, PACIENCIA = 60;
/** De cada tantas personas, las que son del pueblo, y los días hasta que alguien vuelve. */
const DEL_PUEBLO = 0.45, VUELVE = 2;
/** Metros a los que se oye y se lee lo que pasa adentro. */
const OYE = 16, ALCANZA = 9;
const lejos = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]) + Math.abs(a[1] - b[1]);
type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
interface Actor { figura: FiguraPoblador; visible: Quien; charla: Interactuable }

/** Lo que el salón le avisa a quien lleva las cuentas. */
export interface Avisos { nombre(id: string): string; hablarCon(e: Empleado): void; cambio(): void; dia(): number }

/** Un local abierto: quién entra, a quién se atiende y qué opinan. */
export class Salon {
  readonly clientes: Cliente[] = [];
  private gente = new Map<Empleado, Actor>();
  private signos: Signo[] = [];
  private proximo = 5;
  private serie = Math.floor(Math.random() * 9e5);
  constructor(readonly l: Local, private avisos: Avisos, private azar: () => number = Math.random) {}

  /** Bien distintas entre sí: de acá salen la cara, la ropa y el carácter. */
  private otraSemilla(): number { return hashTexto(`cliente:${this.serie++}`) % 999983; }
  /** Quién espera que lo atiendan. */
  get espera(): Cliente | undefined { return this.clientes.find((c) => c.fase === 'pide'); }
  get cuerpos(): Vec3[] { return this.clientes.map((c) => [...c.cuerpo.pos] as Vec3); }
  cuantos(sala: Sala, aca: boolean): number { return Math.round(viene(sala.nota.nivel, this.l.fama) * (aca ? 1 : LEJOS)); }
  /** Segundos hasta que entre alguien más, para repartirlos en lo que queda del día. */
  private ritmo(j: Juego, faltan: number): number { return Math.max(SEGUIDO, ((CIERRA - j.hora) * DIA) / Math.max(1, faltan)) * (0.7 + this.azar() * 0.5); }

  /** `cerca`: se ve todo. Si no, sólo se llevan las cuentas, si hay quien atienda. */
  actualizar(j: Juego, sala: Sala | null, cerca: boolean, dt: number): void {
    const { l } = this, abierto = !!sala && !sala.falta && l.abierto && !!l.rubro && j.hora > ABRE && j.hora < CIERRA;
    if (!cerca) this.vaciar(j);
    this.personal(j, cerca && sala && !sala.falta ? sala : null, dt);
    // Recién surtido o recién abierto, alguien aparece enseguida.
    if (!abierto || !l.cosas.some(Boolean)) this.proximo = Math.min(this.proximo, PRONTO);
    else if ((this.proximo -= dt) <= 0) {
      const faltan = this.cuantos(sala, cerca) - l.hoy - this.clientes.filter((c) => c.opinar).length;
      this.proximo = this.ritmo(j, faltan);
      if (faltan > 0) { if (cerca) this.entrar(j, sala); else if (conTarea(l, 'ventas') && !j.creativo) this.aLoLejos(sala); }
    }
    for (const c of [...this.clientes]) if (!this.seguir(j, c, sala, dt)) this.sacar(j, c);
    this.signos = this.signos.filter((s) => { const vive = s.actualizar(dt); if (!vive) { j.render.objetos.remove(s.objeto); s.liberar(); } return vive; });
  }

  /* ---- Entrar ---- */
  private entrar(j: Juego, sala: Sala): void {
    if (this.clientes.length >= A_LA_VEZ || !sala.afuera.length) return;
    const cuerpo = this.vecino(j, sala) ?? this.viajero(j, sala);
    const c: Cliente = { cuerpo, fase: 'entra', reloj: 0, pedido: null };
    this.clientes.push(c);
    c.opinar = () => undefined;
    this.alRincon(c, sala);
  }
  private viajero(j: Juego, sala: Sala): Cuerpo {
    const u = j.jugador.pos, l = sala.afuera.filter((p) => lejos(p, u) > 5), de = l.length ? l : sala.afuera;
    return new Viajero(j, this.otraSemilla(), de[Math.floor(this.azar() * de.length)]!, this.clientes.map((c) => c.cuerpo.nombre));
  }
  private vecino(j: Juego, sala: Sala): Cuerpo | undefined {
    const p = j.datos.pueblo as Puente | undefined, dia = this.avisos.dia();
    if (!p || this.azar() > DEL_PUEBLO) return undefined;
    const l = p.gente(this.l.pos).filter(({ p: q }) => !q.datos.viaja && !q.cita && q.animo !== 'duerme' && q.animo !== 'llega' && (this.l.vino[idDe(q.datos)] ?? -9) + VUELVE <= dia && lejos(q.cuerpo.pos, sala.caja!) < 60);
    const v = l[Math.floor(this.azar() * l.length)];
    return v && new DelPueblo(v.p, v.charla);
  }
  private alRincon(c: Cliente, sala: Sala): void {
    const usados = this.clientes.map((o) => o.lugar?.join()), l = sala.rincones.filter((p) => !usados.includes(p.join())), p = l[Math.floor(this.azar() * l.length)] ?? sala.caja!;
    c.lugar = p;
    c.cuerpo.ir(p);
  }

  /* ---- Un cliente, de principio a fin ---- */
  private seguir(j: Juego, c: Cliente, sala: Sala | null, dt: number): boolean {
    const { cuerpo: q } = c, { l } = this;
    q.actualizar(j, dt);
    c.reloj += dt;
    if (c.fase === 'sale') return !q.irse(j, c.lugar!, dt);
    // Si se rompió el local, se mudó algo o no encuentra por dónde, se va sin enojarse.
    if (!sala || sala.falta || !l.rubro || q.estado === 'falla' || (q.estado === 'va' && c.reloj > PACIENCIA)) { this.salir(c, sala); return true; }
    if (q.estado === 'va') return true;
    if (c.fase === 'entra') { c.fase = 'mira'; c.reloj = 0; }
    if (c.fase === 'mira') {
      const libre = !this.clientes.some((o) => o !== c && (o.fase === 'caja' || o.fase === 'pide'));
      if (c.reloj > MIRA && libre) { c.fase = 'caja'; c.reloj = 0; c.lugar = sala.caja!; q.ir(sala.caja!); }
      return true;
    }
    if (c.fase === 'caja') { this.pedir(j, c, sala); return true; }
    if (c.fase === 'pide') {
      const quien = conTarea(l, 'ventas');
      if (quien && c.reloj > TARDA) { this.gente.get(quien)?.figura.reaccionar('asiente'); this.vender(j, c, sala, 'empleado'); } else if (c.reloj > ESPERA) this.vender(j, c, sala, 'nadie');
      return true;
    }
    if (c.fase === 'mesa') { c.fase = 'come'; c.reloj = 0; this.signo(j, c, '🍽'); return true; }
    if (c.fase === 'come' && c.reloj > COME) { c.opinar?.(); this.salir(c, sala); }
    return true;
  }
  private pedir(j: Juego, c: Cliente, sala: Sala): void {
    const { l } = this, rubro = l.rubro!;
    c.reloj = 0;
    c.cuerpo.mirar(l.pos);
    c.pedido = elegir(rubro, contar(l.cosas), sala.nota.nivel, l.precio, this.azar);
    if (!c.pedido) { this.opina(j, c, sala, 'empleado', false); this.salir(c, sala); return; }
    c.fase = 'pide';
    this.signo(j, c, '🙋');
    if (!(c.cuerpo instanceof DelPueblo)) { c.charla = { radio: 0.55, nombre: c.cuerpo.nombre, rotulo: `Atender a ${c.cuerpo.nombre}`, centro: c.cuerpo.centro, alUsar: (juego) => this.atender(juego, sala) }; j.interactuables.add(c.charla); }
    if (this.oye(j)) {
      [1319, 1568].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'sine', volumen: 0.06, demora: i * 0.09 }));
      if (!conTarea(l, 'ventas')) j.avisar(`${c.cuerpo.nombre}: «${pide(rubro, this.que(c.pedido), this.azar)}»`, 4500);
    }
    this.avisos.cambio();
  }
  que(p: Pedido): string { return `${p.cantidad} × ${this.avisos.nombre(p.id)}`; }
  /** Quien juega atiende al que está en la caja. Devuelve false si no había nadie. */
  atender(j: Juego, sala: Sala | null): boolean {
    const c = this.espera;
    if (!c || !sala || lejos(j.jugador.pos, this.l.pos) > ALCANZA) return false;
    this.vender(j, c, sala, 'vos');
    return true;
  }
  private vender(j: Juego, c: Cliente, sala: Sala, a: Atencion): void {
    const { l } = this, p = c.pedido!, rubro = RUBROS[l.rubro!];
    this.callar(j, c);
    // Lo pueden haber sacado del depósito mientras esperaba.
    if ((contar(l.cosas)[p.id] ?? 0) < p.cantidad) { c.pedido = null; this.opina(j, c, sala, a, false); this.salir(c, sala); return; }
    this.cobrar(p, j.creativo);
    if (this.oye(j)) [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 }));
    if (a === 'vos') {
      c.cuerpo.reaccionar('asiente');
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: 5, fuente: `atender:${c.cuerpo.nombre}` });
      if (!j.creativo) { j.eventos.emitir('logro', { que: 'atender' }); j.eventos.emitir('experiencia', { puntos: 2 }); }
    }
    this.avisos.cambio();
    const silla = rubro.sienta ? sala.asientos.find((s) => !this.clientes.some((o) => o.silla === s || o.silla?.pos.join() === s.pos.join()) && lejos(s.pos, j.jugador.pos) > 0.9) : undefined;
    if (silla) {
      c.fase = 'mesa'; c.reloj = 0; c.silla = silla; c.lugar = silla.pos;
      c.opinar = () => this.opina(j, c, sala, a, false);
      c.cuerpo.ir(silla.pos, silla);
      return;
    }
    this.opina(j, c, sala, a, rubro.sienta);
    this.salir(c, sala);
  }
  private cobrar(p: Pedido, gratis: boolean): void {
    if (gratis) return;
    const { l } = this;
    quitar(l.cosas, p.id, p.cantidad);
    l.caja += p.paga; l.entro += p.paga; l.total += p.paga;
    l.salio[p.id] = (l.salio[p.id] ?? 0) + p.cantidad;
  }
  private paso(sala: Sala, semilla: number, atencion: Atencion, dePie: boolean, nada: boolean): Paso {
    return { nota: sala.nota, precio: this.l.precio, atencion, dePie, surtido: Object.keys(contar(this.l.cosas)).length, nada, caracter: caracterDe(semilla) };
  }
  private opina(j: Juego, c: Cliente, sala: Sala, a: Atencion, dePie: boolean): void {
    const { l } = this, q = c.cuerpo, p = this.paso(sala, q.semilla, a, dePie, !c.pedido), e = estrellas(p), texto = resena(l.rubro!, p, e, this.azar);
    delete c.opinar;
    q.reaccionar((e >= 5 ? 'baila' : e === 4 ? 'rie' : e === 3 ? 'asiente' : 'niega') as Reaccion);
    this.signo(j, c, e >= 4 ? '♥' : e === 3 ? '🙂' : '😕');
    if (this.oye(j)) j.avisar(`${q.nombre} ${estrellitas(e)} «${texto}»`, 5000);
    if (j.creativo) return;
    l.hoy++;
    opinar(l, { dia: this.avisos.dia(), nombre: q.nombre, estrellas: e, texto });
    if (q instanceof DelPueblo) { l.vino[q.id] = this.avisos.dia(); if (e >= 4) querer(q.vecino.datos, 1); }
    const deja = c.pedido ? propina(c.pedido.paga, e, a) : 0;
    if (deja) { j.inventario.sumar(j.registro.num('base:moneda'), deja); j.avisar(`${q.nombre} te dejó ${deja} de propina.`, 2500); }
    this.avisos.cambio();
  }
  private salir(c: Cliente, sala: Sala | null): void {
    const l = sala?.afuera ?? [];
    c.fase = 'sale'; c.reloj = 0;
    delete c.silla; delete c.opinar;
    c.lugar = l[Math.floor(this.azar() * l.length)] ?? (c.cuerpo.pos.map(Math.floor) as Vec3);
  }
  /** Quien juega está lejos: atiende el personal y sólo cambian las cuentas. */
  private aLoLejos(sala: Sala): void {
    const { l } = this, semilla = this.otraSemilla(), p = elegir(l.rubro!, contar(l.cosas), sala.nota.nivel, l.precio, this.azar);
    const paso = this.paso(sala, semilla, 'empleado', RUBROS[l.rubro!].sienta && !sala.asientos.length, !p), e = estrellas(paso);
    if (p) this.cobrar(p, false);
    l.hoy++;
    opinar(l, { dia: this.avisos.dia(), nombre: alguienNuevo([], 0, [0, 0, 0], this.azar).nombre, estrellas: e, texto: resena(l.rubro!, paso, e, this.azar) });
  }

  /* ---- Lo que se ve ---- */
  private oye(j: Juego): boolean { return lejos(j.jugador.pos, this.l.pos) < OYE; }
  private signo(j: Juego, c: Cliente, s: string): void { if (typeof document === 'undefined') return; const x = new Signo(s, c.cuerpo.centro); this.signos.push(x); j.render.objetos.add(x.objeto); }
  private callar(j: Juego, c: Cliente): void { if (c.charla) { j.interactuables.delete(c.charla); delete c.charla; } }
  private sacar(j: Juego, c: Cliente): void { this.callar(j, c); c.cuerpo.liberar(j); this.clientes.splice(this.clientes.indexOf(c), 1); }
  private vaciar(j: Juego): void { for (const c of [...this.clientes]) this.sacar(j, c); }
  /** Quienes trabajan: atrás del mostrador, de día. */
  private personal(j: Juego, sala: Sala | null, dt: number): void {
    const estan = sala && !j.esNoche ? this.l.gente : [];
    for (const [e, a] of this.gente) if (!estan.includes(e)) { j.render.objetos.remove(a.figura.objeto); a.figura.liberar(); j.interactuables.delete(a.charla); this.gente.delete(e); }
    for (const e of estan) {
      const ventas = e.puesto === 'ventas', p = (ventas ? sala!.detras : null) ?? sala!.rincones.at(ventas ? -1 : 0);
      if (!p) continue;
      let a = this.gente.get(e);
      if (!a) {
        const pos: Vec3 = [p[0] + 0.5, p[1], p[2] + 0.5], visible: Quien = { datos: { ...alguienNuevo([], e.semilla % 997, pos, () => 0), nombre: e.nombre, semilla: e.semilla }, cuerpo: { pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0 };
        a = { visible, figura: new FiguraPoblador(visible), charla: { radio: 0.5, nombre: e.nombre, rotulo: `Hablar con ${e.nombre}`, centro: () => { const [x, y, z] = visible.cuerpo.pos; return [x, y + 1.1, z]; }, alUsar: () => this.avisos.hablarCon(e) } };
        j.render.objetos.add(a.figura.objeto);
        j.interactuables.add(a.charla);
        a.figura.gesto = ventas ? 'ofrece' : 'revuelve';
        this.gente.set(e, a);
      }
      const { cuerpo } = a.visible;
      cuerpo.pos = [p[0] + 0.5, p[1], p[2] + 0.5];
      cuerpo.rumbo = Math.atan2(this.l.pos[0] - p[0], this.l.pos[2] - p[2]);
      a.visible.animo = ventas ? (this.espera ? 'trabaja' : 'quieto') : 'trabaja';
      a.figura.actualizar(a.visible, j.jugador.ojos, false, dt);
    }
  }
  gesto(e: Empleado, r: Reaccion): void { this.gente.get(e)?.figura.reaccionar(r); }
  liberar(j: Juego): void {
    this.vaciar(j);
    this.personal(j, null, 0);
    for (const s of this.signos) { j.render.objetos.remove(s.objeto); s.liberar(); }
    this.signos = [];
  }
}
