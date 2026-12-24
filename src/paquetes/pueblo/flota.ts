import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Jugador, Montura } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { DibujoBarco } from '../barco/dibujo';
import { alcanzar, celdaDe } from './caminos';
import { COMIDA, PRECIOS, total } from './economia';
import { carga } from './modelos';
import { puenteDe, type Escala } from './puente';
import { ABRIR, apurar, avanzar, BODEGA, crucero, destino, duracion, entre, falta, lugar, rutaNueva, type Ruta } from './rutas';
import { soles } from './tratos';

type Opcion = Dialogo['opciones'][number];
/** Dónde se para el pasajero, desde el centro del barco. */
const CUBIERTA = 0.36, ATRAS = 0.75;
/** Metros al muelle hasta los que se considera que alguien está esperando. */
const CERCA = 9;

/** Un barco de una ruta, con su dibujo. */
class Carguero {
  readonly pos: Vec3 = [0, -50, 0];
  readonly vel: Vec3 = [0, 0, 0];
  rumbo = 0;
  readonly vira = 0;
  readonly posado = false;
  abordo = false;
  alto = 0;
  readonly dibujo = new DibujoBarco();
  private cajones = new THREE.Mesh(carga(), materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.6));
  constructor(readonly ruta: Ruta) { this.dibujo.objeto.add(this.cajones); }
  get proa(): [x: number, z: number] { return [Math.sin(this.rumbo), -Math.cos(this.rumbo)]; }
  get cubierta(): Vec3 { const [x, z] = this.proa; return [this.pos[0] - x * ATRAS, this.pos[1] + CUBIERTA, this.pos[2] - z * ATRAS]; }
  mover(a: Vec3, b: Vec3, dt: number, noche: boolean, seVe: boolean): void {
    const { ruta: x, pos } = this, metros = Math.hypot(b[0] - a[0], b[2] - a[2]), u = x.vuela ? Math.min(1, x.t / duracion(metros)) : 0, nuevo = lugar(a, b, this.alto, u);
    for (const i of [0, 1, 2] as const) { this.vel[i] = dt ? Math.max(-9, Math.min(9, (nuevo[i] - pos[i]) / dt)) : 0; pos[i] = nuevo[i]; }
    // Apunta hacia donde va; amarrado, ya mira para el otro muelle.
    const meta = Math.atan2(b[0] - a[0], -(b[2] - a[2])), gira = Math.atan2(Math.sin(meta - this.rumbo), Math.cos(meta - this.rumbo));
    this.rumbo += gira * (1 - Math.exp(-dt * 1.2));
    this.cajones.visible = total(x.bodega) > 0;
    if ((this.dibujo.objeto.visible = seVe)) this.dibujo.actualizar(this, dt, noche);
  }
}
/** Quien viaja va parado en cubierta y puede mirar para donde quiera. */
class Pasaje implements Montura {
  constructor(readonly barco: Carguero, readonly hasta: number) {}
  llevar(j: Jugador): void { j.pos = [...this.barco.cubierta]; j.vel = [0, 0, 0]; j.enSuelo = true; }
}

/** Los barcos de carga, los viajes y lo que se dice en los muelles. Hay una flota para los pueblos propios y otra para los vecinos. */
export class Flota {
  private barcos = new Map<Ruta, Carguero>();
  private pasaje: Pasaje | null = null;
  /** Alguien pidió viajar y el barco viene en camino. */
  private pedido: { ruta: Ruta; en: number } | null = null;

  constructor(private g: { rutas: Ruta[]; soles: number; viaje: number | null }, private pueblos: () => readonly Escala[]) {}
  private de(id: number): Escala | undefined { return this.pueblos().find((p) => p.g.id === id); }

  /** Al cargar una partida guardada en pleno viaje, se llega. */
  retomar(j: Juego): void {
    const p = this.g.viaje === null ? undefined : this.de(this.g.viaje);
    this.g.viaje = null;
    if (p) this.desembarcar(j, p);
  }
  private desembarcar(j: Juego, p: Escala): void {
    p.revisar(j);
    const m = p.muelle ?? p.g.estandarte;
    if (!m) return j.jugador.reaparecer(j.mundo);
    const c = celdaDe(j.mundo, [m[0] + 0.5, m[1], m[2] + 0.5]), sitio = c && (alcanzar(j.mundo, c, 60).lugares.find((q) => Math.hypot(q[0] - m[0], q[2] - m[2]) >= 1) ?? c);
    const [x, y, z] = sitio ?? m;
    j.jugador.pos = [x + 0.5, y, z + 0.5];
    j.jugador.vel = [0, 0, 0];
    j.jugador.liberar(j.mundo);
  }
  private subir(j: Juego, x: Ruta): void {
    const b = this.barcos.get(x);
    if (!b || j.jugador.montura) return;
    this.pedido = null;
    this.pasaje = new Pasaje(b, destino(x));
    this.g.viaje = this.pasaje.hasta;
    b.abordo = true;
    j.jugador.montura = this.pasaje;
    j.jugador.yaw = b.rumbo;
    j.jugador.pitch = -0.1;
    apurar(x);
    j.avisar(`Rumbo a ${this.de(this.pasaje.hasta)!.g.nombre}. Disfrutá el viaje.`, 4000);
    [262, 330, 392].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
  }
  private soltar(): void { if (this.pasaje) this.pasaje.barco.abordo = false; this.pasaje = null; this.g.viaje = null; }

  actualizar(j: Juego, dt: number): void {
    const { g } = this, [px, , pz] = j.jugador.pos;
    // Algo lo bajó antes de llegar, por ejemplo una caída.
    if (this.pasaje && j.jugador.montura !== this.pasaje) this.soltar();
    for (const [x, b] of this.barcos) if (!g.rutas.includes(x)) { j.render.objetos.remove(b.dibujo.objeto); b.dibujo.liberar(); this.barcos.delete(x); }
    for (const x of g.rutas) {
      const a = this.de(x.desde), c = this.de(destino(x));
      let b = this.barcos.get(x);
      if (!a?.muelle || !c?.muelle) { if (b) b.dibujo.objeto.visible = false; if (this.pasaje?.barco === b && b && c) { j.jugador.montura = null; this.desembarcar(j, c); this.soltar(); } continue; }
      const metros = Math.hypot(a.muelle[0] - c.muelle[0], a.muelle[2] - c.muelle[2]), techo = (tx: number, tz: number) => (j.mundo.dentro(tx, 0, tz) ? j.mundo.techo[j.mundo.columna(tx, tz)]! : 0);
      if (!b) { this.barcos.set(x, (b = new Carguero(x))); b.alto = crucero(a.muelle, c.muelle, techo); j.render.objetos.add(b.dibujo.objeto); }
      const paso = avanzar(x, dt, metros, (id) => this.de(id)?.puerto ?? null);
      if (paso.sale) b.alto = crucero(a.muelle, c.muelle, techo);
      if (paso.llega !== undefined) {
        if (paso.llega) j.eventos.emitir('contadores', undefined);
        if (this.pasaje?.barco === b) {
          j.jugador.montura = null;
          this.soltar();
          this.desembarcar(j, c);
          j.avisar(`Llegaste a ${c.g.nombre}.`, 3000);
          j.guardar();
        } else if (this.pedido?.ruta === x && this.pedido.en === c.g.id) {
          if (Math.hypot(c.muelle[0] - px, c.muelle[2] - pz) < CERCA) this.subir(j, x); else { this.pedido = null; j.avisar('El barco llegó y no te encontró en el muelle.', 3000); }
        }
      }
      const de = this.de(x.desde)!.muelle!, a2 = this.de(destino(x))!.muelle!;
      b.mover(de, a2, dt, j.esNoche, Math.hypot(b.pos[0] - px, b.pos[2] - pz) < 140);
      if (this.pasaje?.barco === b) j.jugador.pos = [...b.cubierta];
    }
  }

  /* ---- Lo que se dice en el muelle ---- */
  abrir(j: Juego, p: Escala): void {
    const { g } = this, decir = (parrafos: string[], opciones: Opcion[]) => j.hablar({ nombre: `Muelle de ${p.g.nombre}`, color: '#9fd8e8', parrafos, opciones });
    p.revisar(j);
    if (!p.muelle) return decir(['El barco no puede bajar acá: el muelle tiene que estar a cielo abierto.'], [{ texto: 'Listo' }]);
    const otros = this.pueblos().filter((x) => x !== p && x.g.estandarte), nombre = (id: string) => j.registro.def(j.registro.num(id)).nombre;
    const rutas = otros.flatMap((o) => { const x = entre(g.rutas, p.g.id, o.g.id); return x ? [{ o, x }] : []; }), nuevas = otros.filter((o) => o.muelle && !entre(g.rutas, p.g.id, o.g.id)), sin = otros.filter((o) => !o.muelle);
    decir([
      ...(!otros.length ? ['Desde acá salen barcos a tus otros pueblos. Cuando fundes uno en otra isla, hacele su muelle y abrí la ruta.'] : []),
      ...rutas.map(({ o, x }) => { const l = x.manda[p.g.id]!; return `A ${o.g.nombre}: ${o.muelle ? (l.length ? `lleva ${l.map((id) => nombre(id).toLowerCase()).join(', ')}` : 'por ahora no lleva carga') : 'se quedó sin muelle, y el barco espera'}.`; }),
      ...(sin.filter((o) => !entre(g.rutas, p.g.id, o.g.id)).map((o) => `${o.g.nombre} todavía no tiene muelle.`)),
      ...(nuevas.length ? [`Abrir una ruta cuesta ${soles(ABRIR)}. Tenés ${soles(g.soles)}.`] : []),
    ], [
      { texto: 'Listo' },
      ...rutas.filter(({ o }) => o.muelle).flatMap(({ o, x }) => [{ texto: `Viajar a ${o.g.nombre}`, accion: () => this.viajar(j, p, x) }, { texto: `Carga para ${o.g.nombre}`, accion: () => this.cargar(j, p, o, x) }]),
      ...(g.soles >= ABRIR ? nuevas.map((o) => ({ texto: `Abrir ruta a ${o.g.nombre}`, accion: () => {
        g.soles -= ABRIR;
        const x = rutaNueva(p.g.id, o.g.id);
        g.rutas.push(x);
        [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.07, demora: i * 0.1 }));
        j.eventos.emitir('contadores', undefined);
        j.guardar();
        this.cargar(j, p, o, x);
      } })) : []),
      ...puenteDe(j).muelle.flatMap((f) => f(j, p)),
    ]);
  }
  viajar(j: Juego, p: Escala, x: Ruta): void {
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
    if (!x.vuela && x.desde === p.g.id) return this.subir(j, x);
    const [ax, , az] = this.de(x.a)!.muelle!, [bx, , bz] = this.de(x.b)!.muelle!;
    this.pedido = { ruta: x, en: p.g.id };
    j.avisar(`El barco llega en ${Math.ceil(falta(x, p.g.id, Math.hypot(ax - bx, az - bz)))} segundos. Quedate cerca del muelle y subís solo.`, 6000);
  }
  /** Se elige qué se manda desde este pueblo; del otro lado se elige lo suyo. */
  cargar(j: Juego, p: Escala, o: Escala, x: Ruta, volver = () => this.abrir(j, p)): void {
    const lista = x.manda[p.g.id]!, nombre = (id: string) => j.registro.def(j.registro.num(id)).nombre;
    const ids = [...new Set([...lista, ...p.productos, ...Object.keys(p.g.deposito)])].filter((id) => PRECIOS[id] && j.registro.existe(id) && (o.recibe?.(id) ?? true)).sort((a, b) => nombre(a).localeCompare(nombre(b)));
    j.hablar({
      nombre: `Carga para ${o.g.nombre}`, color: '#9fd8e8',
      parrafos: [`Tocá lo que quieras mandar. Entran ${BODEGA} cosas por viaje.${ids.some((id) => COMIDA[id]) ? ` En ${p.g.nombre} siempre quedan dos días de comida.` : ''}`, ids.length ? '' : `En ${p.g.nombre} todavía no hay nada para mandar.`].filter(Boolean),
      opciones: [
        { texto: 'Volver', accion: volver },
        ...ids.map((id) => ({ texto: `${lista.includes(id) ? '✓ ' : ''}${nombre(id)}`, accion: () => { x.manda[p.g.id] = lista.includes(id) ? lista.filter((k) => k !== id) : [...lista, id]; this.cargar(j, p, o, x, volver); } })),
      ],
    });
  }
  /** Un pueblo que ya no existe no puede tener rutas. */
  olvidar(p: { id: number }): void { this.g.rutas = this.g.rutas.filter((x) => x.a !== p.id && x.b !== p.id); }
}
