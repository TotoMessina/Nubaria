import { Render } from '../render/render';
import { Ajuste } from './ajustes';
import { Caidos } from './caidos';
import { Entrada } from './entrada';
import { Eventos } from './eventos';
import { rayo, rayoEsfera, type Impacto } from './fisica';
import { generar } from './generador';
import { aArchivo, deArchivo, desempacar, empacar, escribir, leer, VERSION, type Partida } from './guardado';
import { Inventario } from './inventario';
import { CAIDA_PLANEO, Jugador } from './jugador';
import { CENTRO, type Mundo } from './mundo';
import type { Registro } from './registro';
import { danoPorCaida, Salud, VIDA_INICIAL } from './salud';
import { activarSonido, pisar, sonar } from './sonido';
import type { Dialogo, Estado, Golpe, Golpeable, Herramienta, Interactuable, Isla, Vec3 } from './tipos';

/** Metros a los que se llega a pegar, segundos entre golpes y daño de caer a la bruma. */
const ALCANCE_GOLPE = 3.8, ENTRE_GOLPES = 0.4, DANO_BRUMA = 3;
const ALCANCE_CHARLA = 4.5;
/** Segundos entre bloque y bloque al romper en modo creativo. */
const ENTRE_ROTURAS = 0.22;
const ALCANCE = 5.5, DURACION_DIA = 480, FONDO = -14;

/** Une las piezas y maneja la partida. Es lo que reciben los paquetes. */
export class Juego {
  readonly eventos = new Eventos();
  readonly render: Render;
  readonly entrada: Entrada;
  readonly jugador = new Jugador();
  readonly salud = new Salud();
  /** Objetos tirados en el piso, que se recogen al acercarse. */
  readonly caidos = new Caidos();
  /** Criaturas a las que se les puede pegar. Se vacía al cambiar de mundo. */
  readonly golpeables = new Set<Golpeable>();
  /** La que está en la mira y al alcance. */
  enMira: Golpeable | null = null;
  inventario!: Inventario;
  mundo!: Mundo;
  islas: Isla[] = [];
  datos: Record<string, unknown> = {};
  semilla = 0;
  /** true si el mundo recién se creó, false si se cargó de una partida. */
  partidaNueva = true;
  /** De 0 a 1: 0 amanece, 0.25 mediodía, 0.5 anochece. */
  hora = 0.12;
  /** Distancia a la que la bruma tapa todo. Cambia de a poco hacia este valor. */
  visibilidad = 60;
  /** Cuánto llueve, de 0 a 1. Lo cambia el paquete de clima. */
  lluvia = 0;
  /** Si es true, de noche no salen criaturas nuevas y las que hay se van. */
  nocheEnCalma = false;
  estado: Estado = 'menu';
  blanco: Impacto | null = null;
  /** Avance de lo que se está picando, de 0 a 1. */
  picado = 0;
  private celdaPicada = -1;
  private esperaRomper = 0;
  /** Queda guardado: al volver a abrir el juego se sigue en el mismo modo. */
  private readonly modo = new Ajuste('nubaria-modo-creativo', 0, 0, 1);
  private esperaColocar = 0;
  /** Con quienes se puede hablar. Se vacía al cambiar de mundo. */
  readonly interactuables = new Set<Interactuable>();
  /** A quién se está apuntando. */
  aQuien: Interactuable | null = null;
  dialogo: Dialogo | null = null;
  private esperaGolpe = 0;
  private esperaLuz = 0;
  private enLuz = false;

  constructor(readonly registro: Registro, lienzo: HTMLCanvasElement) {
    this.render = new Render(lienzo, registro);
    this.entrada = new Entrada(this, lienzo);
    this.jugador.alPisar = (bloque, caida) => {
      pisar(bloque?.pisada ?? 'blanda', caida ? 0.8 + caida / 12 : 0.6);
      if (caida) this.render.cuerpo.golpear(caida);
      const dano = danoPorCaida(caida, bloque?.amortigua);
      if (dano) this.herir(dano, 'Caíste de muy alto.', { siempre: true });
      if (caida > 11 && bloque) {
        const [x, y, z] = this.jugador.pos;
        this.render.particulas.estallar([x - 0.5, y, z - 0.5], bloque, Math.min(24, Math.round(caida)));
      }
    };
    addEventListener('beforeunload', () => this.guardar());
    setInterval(() => { if (this.estado === 'juego') this.guardar(); }, 10_000);
  }

  /* ---- Partida ---- */
  continuar(): boolean { const p = leer(this.creativo); this.cargar(p); return !!p; }
  /** Volar, tener de todo, romper al instante y no recibir daño. */
  get creativo(): boolean { return this.modo.activo; }
  /**
   * Pasa del modo normal al creativo o al revés. Cada uno tiene su propia partida: la primera vez,
   * el creativo empieza con una copia de la normal. Devuelve false, sin cambiar nada, si no se pudo guardar.
   */
  cambiarModo(): boolean {
    const actual = this.partida(), va = !this.creativo;
    if (!escribir(actual, this.creativo)) { this.avisar('No se pudo guardar la partida en este navegador.'); return false; }
    const otra = leer(va) ?? (va ? JSON.parse(JSON.stringify(actual)) as Partida : null);
    this.modo.valor = Number(va);
    this.cargar(otra);
    this.guardar();
    return true;
  }
  nuevo(): void { this.cargar(null); }

  cargar(p: Partida | null): void {
    this.partidaNueva = !p;
    this.semilla = p?.semilla ?? Math.floor(Math.random() * 1e9);
    Object.assign(this, generar(this.registro, this.semilla));
    this.inventario = new Inventario(this.registro, this.eventos);
    const j = this.jugador, c = CENTRO;
    if (p) desempacar(this.registro, this.mundo, this.inventario, p);
    else for (const [id, k] of Object.entries(this.registro.inicio)) this.inventario.sumar(this.registro.num(id), k);
    if (this.creativo) this.inventario.llenar();
    this.mundo.indexar();
    j.nacer = p?.jugador.nacer ?? [c + 0.5, this.mundo.cima(c, c) + 1, c + 0.5];
    j.pos = p?.jugador.pos ?? [...j.nacer];
    j.montura = null;
    j.puedeVolar = this.creativo;
    j.volando = false;
    j.liberar(this.mundo);
    j.vel = [0, 0, 0];
    j.yaw = p?.jugador.yaw ?? 0;
    j.pitch = p?.jugador.pitch ?? -0.12;
    this.hora = p?.hora ?? 0.12;
    this.salud.max = p?.vidaMax ?? VIDA_INICIAL;
    this.salud.reiniciar(p?.vida);
    j.caidaPlaneo = CAIDA_PLANEO;
    this.interactuables.clear();
    this.aQuien = this.dialogo = null;
    if (p?.vida === 0) j.reaparecer(this.mundo);
    this.golpeables.clear();
    this.caidos.vaciar();
    for (const [id, k, pos] of p?.caidos ?? []) if (this.registro.existe(id)) this.caidos.soltar(this.registro.num(id), k, pos);
    this.enMira = null;
    this.visibilidad = 60;
    this.lluvia = 0;
    this.nocheEnCalma = false;
    this.blanco = null;
    this.render.nuevoMundo();
    for (const s of this.registro.sistemas) {
      if (p && s.id in p.sistemas) s.cargar?.(this, p.sistemas[s.id]);
      s.iniciar?.(this);
    }
    this.eventos.emitir('mundo:listo', undefined);
    this.eventos.emitir('inventario', undefined);
  }
  /** Todo lo que hace falta para seguir después. */
  private partida(): Partida {
    const j = this.jugador, sistemas: Record<string, unknown> = {};
    for (const s of this.registro.sistemas) if (s.guardar) sistemas[s.id] = s.guardar(this);
    return {
      version: VERSION, semilla: this.semilla, ...empacar(this.registro, this.mundo, this.inventario),
      jugador: { pos: j.pos, yaw: j.yaw, pitch: j.pitch, nacer: j.nacer }, hora: this.hora, vida: this.salud.vida, vidaMax: this.salud.max, sistemas,
      caidos: [...this.caidos.lista].map((c) => [this.registro.def(c.num).id, c.cantidad, c.pos]),
    };
  }
  guardar(): void { if (!escribir(this.partida(), this.creativo)) this.avisar('No se pudo guardar la partida en este navegador.'); }
  /** El texto de un archivo con la partida actual. */
  exportar(): string { return aArchivo(this.partida()); }
  /** Reemplaza la partida por la de un archivo. Si algo falla, avisa con un error y deja la que estaba. */
  importar(texto: string): void {
    const nueva = deArchivo(texto), actual = JSON.stringify(this.partida());
    try { this.cargar(nueva); } catch (e) {
      console.error(e);
      this.cargar(JSON.parse(actual) as Partida);
      throw Error('Esa partida no se pudo abrir. Seguís con la que tenías.');
    }
    this.guardar();
  }
  ir(estado: Estado): void {
    this.estado = estado;
    this.picado = 0;
    if (estado === 'juego') activarSonido(); else this.guardar();
    this.eventos.emitir('estado', estado);
  }
  avisar(texto: string, ms = 3200): void { this.eventos.emitir('aviso', { texto, ms }); }

  /** De noche salen cosas. */
  get esNoche(): boolean { return Math.sin(this.hora * Math.PI * 2) < -0.08; }

  /* ---- Vida ---- */
  /**
   * Saca vida, en medios corazones. Devuelve false si no hizo efecto.
   * `empuje` mueve al personaje; `siempre` ignora el instante de protección que deja cada golpe.
   */
  herir(dano: number, causa: string, { empuje, siempre = false }: { empuje?: Vec3; siempre?: boolean } = {}): boolean {
    if (!siempre) dano = Math.ceil(dano * this.jugador.aguante);
    if (this.estado !== 'juego' || this.creativo || !this.salud.herir(dano, siempre)) return false;
    const j = this.jugador;
    if (empuje) {
      j.empujar(empuje);
      this.render.cuerpo.sacudir(empuje[0] * Math.cos(j.yaw) + empuje[2] * Math.sin(j.yaw));
    }
    sonar({ tono: 210, hasta: 75, dura: 0.22, onda: 'sawtooth', volumen: 0.09 });
    this.eventos.emitir('salud', undefined);
    this.eventos.emitir('jugador:herido', { dano, causa });
    if (!this.salud.vida) this.caer(causa);
    return true;
  }
  /** Suma un corazón para siempre y llena la vida. */
  sumarCorazon(): void { this.salud.max += 2; this.salud.vida = this.salud.max; this.eventos.emitir('salud', undefined); }
  curar(puntos: number): void { if (this.salud.curar(puntos)) this.eventos.emitir('salud', undefined); }

  private caer(causa: string): void {
    const esquirla = 'base:esquirla';
    if (this.registro.existe(esquirla)) this.inventario.gastar(this.registro.num(esquirla), Math.floor(this.inventario.cuentaDe(esquirla) / 2));
    sonar({ tono: 330, hasta: 55, dura: 1.2, onda: 'triangle', volumen: 0.12 });
    this.eventos.emitir('jugador:caido', { causa });
    this.ir('caido');
  }
  /** Después de caer: vuelve al último faro con la vida completa. */
  levantarse(): void {
    if (this.estado !== 'caido') return;
    this.salud.reiniciar();
    this.jugador.reaparecer(this.mundo);
    this.eventos.emitir('salud', undefined);
    this.eventos.emitir('jugador:reaparece', undefined);
    this.ir('juego');
  }

  /* ---- Diálogos ---- */
  hablar(d: Dialogo): void {
    this.dialogo = d;
    if (this.estado !== 'dialogo') this.ir('dialogo');
    this.eventos.emitir('dialogo', d);
  }
  responder(i: number): void {
    const d = this.dialogo;
    if (!d || this.estado !== 'dialogo') return;
    d.opciones[i]?.accion?.();
    if (this.dialogo === d) this.ir('juego');
  }
  private buscarCharla(): void {
    const o = this.jugador.ojos, d = this.jugador.mirada;
    let cerca = rayo(this.mundo, o, d, ALCANCE_CHARLA, true) ? this.distanciaAlBloque(o, d) : ALCANCE_CHARLA;
    this.aQuien = null;
    for (const p of this.interactuables) {
      const t = rayoEsfera(o, d, p.centro(), p.radio);
      if (t !== null && t < cerca) { cerca = t; this.aQuien = p; }
    }
  }
  private distanciaAlBloque(o: Vec3, d: Vec3): number {
    const { punto } = rayo(this.mundo, o, d, ALCANCE_CHARLA, true)!;
    return Math.hypot(...punto.map((v, i) => v - o[i]!));
  }

  /* ---- Acciones ---- */
  /** Cambia un bloque por su nombre; null lo vacía. */
  ponerBloque(pos: Vec3, id: string | null): void { this.mundo.cambiar(...pos, id ? this.registro.num(id) : 0); }
  esBloque(pos: Vec3, id: string): boolean { return this.mundo.get(...pos) === this.registro.num(id); }

  /** La herramienta que está en la mano, si hay una. */
  get herramienta(): Herramienta | undefined {
    const n = this.inventario.actual;
    return this.inventario.cuenta(n) ? this.registro.bloques[n]?.herramienta : undefined;
  }

  romper({ pos, num }: Pick<Impacto, 'pos' | 'num'>, callado = false): void {
    const bloque = this.registro.def(num);
    this.mundo.cambiar(...pos, 0);
    if (!this.creativo) for (const [id, k] of Object.entries(bloque.suelta ?? { [bloque.id]: 1 })) this.soltar(id, k, pos);
    this.render.particulas.estallar(pos, bloque);
    if (!callado) sonar(bloque.luz ? { tono: 880, hasta: 1320, dura: 0.3 } : { tono: 190, hasta: 80, dura: 0.12, onda: 'triangle', volumen: 0.12 });
    this.eventos.emitir('bloque:romper', { pos, bloque });
  }
  /** Deja objetos en el centro de una celda, con un saltito. Hay que ir a recogerlos. */
  soltar(id: string, cantidad: number, [x, y, z]: Vec3): void {
    const al = () => (Math.random() - 0.5) * 1.6;
    this.caidos.soltar(this.registro.num(id), cantidad, [x + 0.5, y + 0.3, z + 0.5], [al(), 2.4, al()]);
  }
  /** Tira hacia adelante lo que está en la mano, o lo que se elija en la mochila: uno, o todos. */
  tirar(todo = false, num = this.inventario.actual): void {
    const { inventario: inv, jugador: j } = this, k = todo && !inv.sinFin ? inv.cuenta(num) : 1;
    if (!num || !k || !inv.gastar(num, k)) return this.avisar('No tenés nada en la mano para tirar.', 1500);
    const [x, y, z] = j.ojos, d = j.mirada;
    this.caidos.soltar(num, k, [x, y - 0.3, z], [d[0] * 6 + j.vel[0] * 0.5, d[1] * 6 + 1.5, d[2] * 6 + j.vel[2] * 0.5], 1.2, true);
    sonar({ tono: 300, hasta: 170, dura: 0.1, onda: 'triangle', volumen: 0.08 });
  }
  usar(): void {
    this.esperaColocar = 0.28;
    this.buscarCharla();
    if (this.aQuien) {
      // Antes de usarlo: después puede no quedar nada en la mano.
      const { gesto } = this.aQuien;
      if (gesto) this.render.gesto(gesto);
      return this.aQuien.alUsar(this);
    }
    const r = this.apuntar();
    if (r && this.registro.def(r.num).alUsar?.(this, r.pos)) { this.esperaColocar = 0.8; return; }
    const num = this.inventario.actual, vida = this.salud.vida, enMano = this.registro.bloques[num]?.enMano;
    if (enMano) {
      this.esperaColocar = 0.8;
      if (!this.inventario.cuenta(num)) this.avisar(`No te queda ${this.registro.def(num).nombre.toLowerCase()}.`, 1500);
      else if (enMano(this, r)) {
        this.inventario.gastar(num);
        if (this.salud.vida > vida) this.render.gesto('come');
      }
      return;
    }
    if (!r || this.registro.bloques[num]?.herramienta) return;
    if (!num) return this.avisar('Este lugar está vacío. Elegí un bloque con la rueda o los números.', 1800);
    const bloque = this.registro.def(num), pos = r.pos.map((v, i) => v + r.normal[i]!) as Vec3;
    if (!this.mundo.dentro(...pos)) return this.avisar('Ahí termina el archipiélago.', 1500);
    if ((this.mundo.get(...pos) && !this.mundo.liquido(...pos)) || this.jugador.ocupa(pos)) return;
    if (!this.inventario.gastar(num)) return this.avisar(`No te queda ${bloque.nombre.toLowerCase()}.`, 1500);
    const puesto = bloque.alColocar?.(this, r) ?? num;
    this.mundo.cambiar(...pos, puesto);
    sonar({ tono: 260, hasta: 330, dura: 0.08, onda: 'triangle', volumen: 0.1 });
    this.eventos.emitir('bloque:poner', { pos, bloque: this.registro.def(puesto) });
  }
  private apuntar(): Impacto | null { return rayo(this.mundo, this.jugador.ojos, this.jugador.mirada, ALCANCE); }

  /* ---- Ciclo ---- */
  cuadro(dt: number): void {
    if (this.estado === 'juego') this.actualizar(dt);
    this.render.dibujar(this, dt);
  }
  actualizar(dt: number): void {
    const { jugador: j, entrada: e } = this;
    this.hora = (this.hora + dt / DURACION_DIA) % 1;
    j.girar(e.giro * dt * 2, e.cabeceo * dt * 1.6);
    j.mover(this.mundo, this.registro, e, dt);
    if (this.estado !== 'juego') return; // la caída fue demasiado
    if (j.pos[1] < FONDO) {
      this.herir(DANO_BRUMA, 'La bruma te tragó.', { siempre: true });
      if (!this.salud.vida) return;
      j.reaparecer(this.mundo);
      this.avisar('La bruma te devolvió a tierra firme.');
      sonar({ tono: 500, hasta: 120, dura: 0.5 });
      this.eventos.emitir('jugador:reaparece', undefined);
    }
    this.golpear(dt);
    this.buscarCharla();
    this.picar(dt);
    if (e.coloca && (this.esperaColocar -= dt) <= 0) this.usar();
    this.caidos.actualizar(this.mundo, j.pos, dt, (c) => {
      this.inventario.sumar(c.num, c.cantidad);
      sonar({ tono: 620, hasta: 930, dura: 0.09, onda: 'triangle', volumen: 0.07 });
    });
    for (const s of this.registro.sistemas) s.actualizar?.(this, dt);
    if ((this.esperaLuz -= dt) <= 0) { this.esperaLuz = 0.3; this.enLuz = !!this.mundo.luzFuerte(j.pos); }
    if (this.salud.actualizar(dt, this.enLuz)) this.eventos.emitir('salud', undefined);
  }
  private golpear(dt: number): void {
    this.esperaGolpe -= dt;
    this.enMira = null;
    const o = this.jugador.ojos, d = this.jugador.mirada, h = this.herramienta;
    let cerca = h?.alcance ?? ALCANCE_GOLPE;
    const tapa = rayo(this.mundo, o, d, cerca, true);
    for (const g of this.golpeables) {
      const t = rayoEsfera(o, d, g.centro(), g.radio);
      if (t !== null && t < cerca) { cerca = t; this.enMira = g; }
    }
    // Un bloque en el medio tapa a la criatura.
    if (this.enMira && tapa && Math.hypot(...tapa.pos.map((v, i) => v + 0.5 - o[i]!)) + 0.5 < cerca) this.enMira = null;
    if (!this.enMira || !this.entrada.pica || this.esperaGolpe > 0) return;
    this.esperaGolpe = ENTRE_GOLPES;
    sonar({ tono: 520, hasta: 160, dura: 0.1, onda: 'triangle', volumen: 0.13 });
    const golpe: Golpe = { dano: 1, empuje: 1, congela: 0, ...h?.golpe }, centro = this.enMira.centro();
    for (const g of [...this.golpeables])
      if (g === this.enMira || Math.hypot(...g.centro().map((v, i) => v - centro[i]!)) < (h?.barrido ?? 0)) g.alGolpear(this, d, golpe);
  }
  private picar(dt: number): void {
    this.esperaRomper -= dt;
    this.blanco = this.enMira ? null : this.apuntar();
    const celda = this.blanco ? this.mundo.indice(...this.blanco.pos) : -1;
    if (celda !== this.celdaPicada || !this.entrada.pica) { this.picado = 0; this.celdaPicada = celda; }
    if (!this.blanco || !this.entrada.pica) return;
    const b = this.registro.def(this.blanco.num);
    if (b.dureza === Infinity) return;
    if (this.creativo) {
      if (this.esperaRomper > 0) return;
      this.esperaRomper = ENTRE_ROTURAS;
      this.picado = 1;
    } else this.picado += (dt / b.dureza) * (this.herramienta?.pica?.[b.pisada] ?? 1);
    if (Math.random() < dt * 14) this.render.particulas.estallar(this.blanco.pos, b, 1);
    if (this.picado >= 1) { this.romper(this.blanco); this.herramienta?.alRomper?.(this, this.blanco.pos, b); this.picado = 0; this.celdaPicada = -1; }
  }
}
