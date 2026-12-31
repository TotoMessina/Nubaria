import { Calma } from './calma';
import { Render } from '../render/render';
import { Ajuste } from './ajustes';
import { Caidos } from './caidos';
import { Entrada } from './entrada';
import { Eventos } from './eventos';
import { Experiencia } from './experiencia';
import { sale, type Dotes } from './dotes';
import { rayo, rayoEsfera, type Impacto } from './fisica';
import * as copias from './copia';
import { proximo } from './taller';
import * as deposito from './deposito';
import { generar, generarDimension, generarLejos, hacer, type Paso } from './generador';
import { aArchivo, alIrse, deArchivo, desempacar, empacar, escribir, leer, VERSION, type Lugar, type Partida } from './guardado';
import { Inventario, type Casilla } from './inventario';
import { CAIDA_PLANEO, Jugador } from './jugador';
import { dondeNacer } from './arranque';
import { esCosido, type Forma, type Mundo } from './mundo';
import { ritmo } from './picado';
import type { Registro } from './registro';
import { danoPorCaida, Salud, VIDA_INICIAL } from './salud';
import { alLlegar, capaDe, desembarco, distancia, semillaDe } from './viaje';
import { activarSonido, callarFondos, pisar, sonar } from './sonido';
import type { DefDimension, Dialogo, Estado, Golpe, Golpeable, Herramienta, Interactuable, Isla, Persona, Vec3 } from './tipos';
import type { Ventana } from './ventana';

/** Metros a los que se llega a pegar, segundos entre golpes y daño de caer a la bruma. */
const ALCANCE_GOLPE = 3.8, ENTRE_GOLPES = 0.4, DANO_BRUMA = 3;
/** Metros por segundo desde los que se cuenta que quien monta va al galope. */
const AL_GALOPE = 7;
const ALCANCE_CHARLA = 4.5;
/** Hasta dónde el cartel de arriba dice qué criatura es. A los bloques, hasta donde se llega con la mano. */
const ALCANCE_VISTA = 14;
/** Segundos entre bloque y bloque al romper en modo creativo. */
const ENTRE_ROTURAS = 0.22;
/** Cuánto más lento va romper a mano algo que pide un pico, y de qué es el pico de cada nivel. */
/** Lo más que se pierde de monedas al caer. */
const PIERDE = 50;
const A_MANO = 0.45, PICOS = ['', 'madera', 'piedra', 'hierro', 'diamante u obsidiana'];
/** Qué tan de frente tiene que venir un golpe para que lo pare el escudo: 1 es justo adelante. */
const DE_FRENTE = 0.25;
/** Lo que lastima una caída a quien viene de soltarse de un hilo. */
const CAE_RODANDO = 0.3;
const ALCANCE = 5.5, DURACION_DIA = 480, FONDO = -14;

/** Se entera de cómo va el mundo que se está haciendo. */
export type Avance = (p: Paso) => void;

/** Une las piezas y maneja la partida. Es lo que reciben los paquetes. */
export class Juego {
  readonly eventos: Eventos;
  readonly render: Render;
  readonly entrada: Entrada;
  readonly jugador = new Jugador();
  readonly salud = new Salud();
  readonly experiencia = new Experiencia();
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
  /** La del archipiélago en el que se está. */
  semilla = 0;
  /** La de la partida: de ella salen todas las demás. */
  private origen = 0;
  /** En cuál se está: [0, 0] es casa. */
  archipielago: Lugar = [0, 0];
  /** Si no se está en un archipiélago sino en el mundo que tiene debajo. */
  dimension: DefDimension | null = null;
  /** Lo guardado de los sistemas que duermen en esta dimensión, para devolverlo igual. */
  private guardado: Record<string, unknown> = {};
  /** Lo que tiene guardado un sistema que acá está dormido. */
  deDormido(id: string): unknown { return this.guardado[id]; }
  private viajando = false;
  /** Tapa la pantalla y muestra el avance mientras se arma un mundo. Lo pone la interfaz. */
  telon: ((titulo: string, hacer: (avance: Avance) => Promise<void>) => Promise<void>) | null = null;
  /** Se está haciendo otro mundo: las medidas ya son las del nuevo, así que el que se ve no se dibuja ni se guarda. */
  armando = false;
  /** Se jugó o se guardó alguna vez: un mundo que recién se preparó no hace falta apartarlo. */
  private tocada = false;
  /** Cómo es el mundo de esta partida. */
  forma: Forma = 'archipielago';
  /** true si el mundo recién se creó, false si se cargó de una partida. */
  partidaNueva = true;
  /** De 0 a 1: 0 amanece, 0.25 mediodía, 0.5 anochece. */
  hora = 0.12;
  /** Distancia a la que la bruma tapa todo. Cambia de a poco hacia este valor. */
  visibilidad = 60;
  /** Cuánto llueve, de 0 a 1. Lo cambia el paquete de clima. */
  lluvia = 0;
  /** Si es true, de noche no salen criaturas nuevas y las que hay se van. */
  get nocheEnCalma(): boolean { return this.enCalma || this.tregua; }
  set nocheEnCalma(v: boolean) { this.enCalma = v; }
  private enCalma = false;
  /** Quien recién empieza tiene las primeras noches tranquilas. */
  tregua = false;
  /** Lo que en pantalla espera a hacer falta: `nota:deseos`, `contador:cuevas`, `necesidades`… */
  velo: ((que: string) => boolean) | null = null;
  velado(que: string): boolean { return !!this.velo?.(que); }
  /** De a una cosa por vez: quién puede hablar ahora. */
  readonly calma = new Calma();
  estado: Estado = 'menu';
  blanco: Impacto | null = null;
  /** Avance de lo que se está picando, de 0 a 1. */
  picado = 0;
  /** En medio de un combate amistoso el clic derecho sólo cubre: no habla con quien pase ni usa nada. */
  soloCubre = false;
  /** Con el escudo en alto: clic derecho, con un arma o las manos vacías. */
  cubierto = false;
  private celdaPicada = -1;
  private esperaRomper = 0;
  /** Queda guardado: al volver a abrir el juego se sigue en el mismo modo. */
  private readonly modo = new Ajuste('nubaria-modo-creativo', 0, 0, 1);
  private esperaColocar = 0;
  /** Hay un paquete que muestra las habilidades. */
  dotado = false;
  /** Hay un paquete con la guía de lo que se puede hacer. */
  guiado = false;
  /** Hay un paquete que muestra los deseos. */
  sonador = false;
  /** Hay un paquete que muestra a quien juega. */
  conEspejo = false;
  /** Lo que pasa con la tecla de los hechizos, si hay un paquete que los tenga. */
  hechizar: (() => void) | null = null;
  /** Pasa a la orden que sigue. Sólo hay a quién ordenar en medio de una batalla. */
  ordenar: (() => void) | null = null;
  /** Algo que recibe un golpe antes que quien juega, después de la armadura. Devuelve el daño que pasa. */
  amparo: ((dano: number) => number) | null = null;
  /** Lo que para el poder de quien juega. `empuje` dice de dónde vino. */
  guardia: ((dano: number, empuje?: Vec3) => number) | null = null;
  /** Segundos que faltan para poder resistir otro golpe final. */
  sinAire = 0;
  /** Con quienes se puede hablar. Se vacía al cambiar de mundo. */
  readonly interactuables = new Set<Interactuable>();
  /** A quién se está apuntando. */
  aQuien: Interactuable | null = null;
  /** Qué pasa al acercarse a una persona, antes de charlar. Si devuelve false, se charla directamente. */
  tratar: ((quien: Interactuable & { persona: Persona }) => boolean) | null = null;
  dialogo: Dialogo | null = null;
  /** Lo que está abierto arriba de la mochila. */
  ventana: Ventana | null = null;
  private esperaGolpe = 0;
  private callarLlena = 0;
  private esperaLuz = 0;
  private enLuz = false;

  /** Lo que quien juega aprendió a hacer mejor. */
  get dotes(): Dotes { return this.jugador.dotes; }

  constructor(readonly registro: Registro, lienzo: HTMLCanvasElement) {
    this.eventos = new Eventos(registro.dormidos);
    this.render = new Render(lienzo, registro);
    this.entrada = new Entrada(this, lienzo);
    this.jugador.alPisar = (bloque, caida) => {
      pisar(bloque?.pisada ?? 'blanda', caida ? 0.8 + caida / 12 : 0.6);
      if (caida) this.render.cuerpo.golpear(caida);
      const dano = Math.round(danoPorCaida(caida, bloque?.amortigua) * (this.jugador.suelto ? CAE_RODANDO : 1) * this.dotes.caida * this.jugador.efectos.caida * this.jugador.poder.caida);
      if (dano) this.herir(dano, 'Caíste de muy alto.', { siempre: true });
      if (caida > 11 && bloque) {
        const [x, y, z] = this.jugador.pos;
        this.render.particulas.estallar([x - 0.5, y, z - 0.5], bloque, Math.min(24, Math.round(caida)));
      }
    };
    this.eventos.on('inventario:lleno', ({ num, cantidad, gasto }) => {
      const [x, y, z] = this.jugador.ojos;
      this.caidos.soltar(num, cantidad, [x, y - 0.6, z], [(Math.random() - 0.5) * 2, 2, (Math.random() - 0.5) * 2], 1, false, gasto);
      this.avisarLlena();
    });
    addEventListener('beforeunload', () => this.guardar());
    setInterval(() => { if (this.estado === 'juego') this.guardar(); }, 10_000);
  }

  /* ---- Partida ---- */
  /** Sigue con la partida guardada o, si no hay, prepara un mundo nuevo. `avance` se entera de cómo va. */
  async continuar(avance?: Avance): Promise<boolean> { const p = leer(this.creativo); await this.preparar(p, avance); this.tocada = !!p; return !!p; }
  /** Como `cargar`, pero haciendo el mundo de a una etapa, así la pantalla llega a mostrar el avance. */
  private async preparar(p: Partida | null, avance?: Avance, f: Forma = 'tapiz', estreno = false): Promise<void> {
    const lugar: Lugar = p?.archipielago ?? [0, 0], origen = p?.semilla ?? (f === 'tapiz' ? proximo() : null) ?? Math.floor(Math.random() * 1e9);
    if (capaDe(lugar)) return this.cargar(p, estreno);
    this.armando = true;
    try { await this.armar(p, origen, lugar, p ? p.forma ?? 'archipielago' : f, estreno, avance); } finally { this.armando = false; }
  }
  private async armar(p: Partida | null, origen: number, lugar: Lugar, f: Forma, estreno: boolean, avance?: Avance): Promise<void> {
    const semilla = semillaDe(origen, lugar), lejos = distancia(lugar), copia = await copias.traer(this.registro, semilla, f, lejos);
    if (copia) { avance?.({ etapa: 'listo', parte: 1 }); return this.cargar(p, estreno, { origen, forma: f, ...copia }); }
    // Con la página tapada no hay nada que mostrar, y el navegador haría esperar un segundo por vez.
    const respirar = () => (document.hidden ? null : new Promise((r) => setTimeout(r, 0))), pasos = hacer(this.registro, semilla, f, lejos);
    for (;;) {
      const q = pasos.next();
      if (q.done) { avance?.({ etapa: 'listo', parte: 1 }); await respirar(); void copias.dejar(this.registro, semilla, f, lejos, q.value); return this.cargar(p, estreno, { origen, forma: f, ...q.value }); }
      avance?.(q.value);
      await respirar();
    }
  }
  /** Volar, tener de todo, romper al instante y no recibir daño. */
  get creativo(): boolean { return this.modo.activo; }
  /**
   * Pasa del modo normal al creativo o al revés. Cada uno tiene su propia partida: la primera vez,
   * el creativo empieza con una copia de la normal. Devuelve false, sin cambiar nada, si no se pudo guardar.
   */
  async cambiarModo(avance?: Avance): Promise<boolean> {
    if (this.viajando) return false;
    this.viajando = true;
    try { return await this.pasarDeModo(avance); } finally { this.viajando = false; }
  }
  private async pasarDeModo(avance?: Avance): Promise<boolean> {
    const actual = this.partida(), va = !this.creativo;
    if (!escribir(actual, this.creativo)) { this.avisar('No se pudo guardar la partida en este navegador.'); return false; }
    const otra = leer(va) ?? (va ? JSON.parse(JSON.stringify(actual)) as Partida : null);
    // La copia del creativo se lleva también los demás archipiélagos.
    if (va && otra && !leer(va)) void deposito.todos(false, actual.semilla).then((l) => deposito.reemplazar(true, actual.semilla, l)).catch(() => this.avisar('No se pudieron copiar los otros archipiélagos.'));
    this.modo.valor = Number(va);
    try { await this.preparar(otra, avance); } catch (e) {
      console.error(e);
      this.modo.valor = Number(!va);
      this.cargar(actual);
      this.avisar('No se pudo abrir la otra partida. Seguís en esta.', 5000);
      return false;
    }
    this.tocada = !!otra;
    this.guardar();
    return true;
  }
  /** Los mundos que no se están jugando, en este modo. */
  async otrosMundos(): Promise<deposito.Apartado[]> { return (await deposito.apartados(this.creativo)).filter((a) => a.partida.semilla !== this.origen); }
  /** Empieza de cero. El mundo que se estaba jugando queda apartado, para volver cuando se quiera. */
  nuevo(avance?: Avance): Promise<void> { return this.cambiarDeMundo(null, avance); }
  /** Vuelve a un mundo apartado, y aparta el de ahora. */
  async abrir(semilla: number, avance?: Avance): Promise<void> {
    const a = await deposito.apartado(this.creativo, semilla);
    if (!a) throw Error('Ese mundo ya no está.');
    await this.cambiarDeMundo(a.partida, avance);
    await deposito.retomar(this.creativo, semilla).catch(() => undefined);
  }
  async borrarMundo(semilla: number): Promise<void> { if (semilla !== this.origen) await deposito.borrar(this.creativo, semilla); }
  /** Si algo falla, avisa con un error y se sigue en el de antes. */
  private async cambiarDeMundo(p: Partida | null, avance?: Avance): Promise<void> {
    if (this.viajando) throw Error('Esperá a que termine de armarse.');
    this.viajando = true;
    const antes = this.partida();
    try {
      // Primero queda a salvo lo de antes: recién después se pisa.
      if (this.tocada) await deposito.apartar(this.creativo, { partida: antes, fecha: Date.now() }).catch(() => { throw Error('No se pudo apartar tu mundo en este navegador, así que no se cambió nada.'); });
      try {
        await this.preparar(p, avance);
        if (!escribir(this.partida(), this.creativo)) throw Error('sin lugar');
      } catch (e) {
        console.error(e);
        this.cargar(antes);
        throw Error('No se pudo abrir ese mundo. Seguís en el que estabas.');
      }
      this.tocada = true;
    } finally { this.viajando = false; }
  }
  /** Archipiélagos de distancia hasta casa. */
  get distancia(): number { return distancia(this.archipielago); }
  /** Donde cae la semilla de otro archipiélago, por ejemplo para saber su nombre. */
  semillaEn(l: Lugar): number { return semillaDe(this.origen, l); }

  /**
   * Va a otro archipiélago y guarda el que se deja. `pos` es dónde se llega; sin eso, donde se reaparece allá.
   * Devuelve false, sin cambiar nada, si no se pudo.
   */
  async viajar(a: Lugar, pos?: Vec3): Promise<boolean> {
    if (this.viajando || a.join() === this.archipielago.join()) return false;
    this.viajando = true;
    const actual = this.partida(), modo = this.creativo;
    try {
      await deposito.dejar(modo, this.origen, this.archipielago.join(), alIrse(actual));
      const alla = await deposito.buscar(modo, this.origen, a.join());
      // Lo construido en casa no se puede volver a hacer: si falta, mejor no entrar y pisarlo.
      if (!alla && !distancia(a)) throw Error('No se encontró lo guardado de casa.');
      // Un respiro para que se llegue a ver el aviso: armar las islas lleva un momento.
      await new Promise((r) => setTimeout(r, 60));
      const de = this.dimension ?? this.dimensionDe(a), duermen = de && this.registro.duermenEn(de);
      const alli = alLlegar(this.registro, actual, a, alla, pos ?? alla?.nacer ?? [0, 0, 0], (id) => !!duermen?.has(this.registro.duenoDe(id))), llegar = (avance?: Avance) => this.preparar(alli, avance, undefined, !alla);
      // Una dimensión se arma enseguida; un mundo entero, no.
      if (this.telon && !capaDe(a)) await this.telon(distancia(a) ? 'Cruzando la bruma' : 'Volviendo a casa', llegar); else await llegar();
      if (!pos && !alla) { this.jugador.pos = [...this.jugador.nacer]; this.jugador.liberar(this.mundo); }
      return true;
    } catch (e) {
      console.error(e);
      if (this.archipielago.join() !== (actual.archipielago ?? [0, 0]).join()) this.cargar(actual);
      this.avisar('No se pudo guardar este archipiélago en el navegador, así que no se puede viajar.', 6000);
      return false;
    } finally {
      this.viajando = false;
      this.guardar();
    }
  }

  private dimensionDe(l: Lugar): DefDimension | null { const c = capaDe(l); return (c && this.registro.dimensiones.find((d) => d.capa === c)) || null; }

  /** `estreno`: es la primera vez que se pisa ese archipiélago, aunque la partida siga. `hecho`: el mundo, si ya se generó. */
  cargar(p: Partida | null, estreno = false, hecho?: { origen: number; forma: Forma } & ReturnType<typeof generar>): void {
    this.partidaNueva = !p || estreno;
    this.origen = hecho?.origen ?? p?.semilla ?? Math.floor(Math.random() * 1e9);
    this.forma = hecho?.forma ?? (p ? p.forma ?? 'archipielago' : 'tapiz');
    this.archipielago = p?.archipielago ?? [0, 0];
    this.semilla = semillaDe(this.origen, this.archipielago);
    this.dimension = this.dimensionDe(this.archipielago);
    if (capaDe(this.archipielago) && !this.dimension) throw Error('Esa partida quedó en un mundo que ya no está.');
    const { dormidos } = this.registro;
    dormidos.clear();
    if (this.dimension) for (const q of this.registro.duermenEn(this.dimension)) dormidos.add(q);
    callarFondos();
    const { mundo, islas, datos } = hecho ?? (this.dimension ? generarDimension(this.registro, this.semilla, this.dimension, this.forma) : this.distancia ? generarLejos(this.registro, this.semilla, this.distancia) : generar(this.registro, this.semilla, this.forma));
    Object.assign(this, { mundo, islas, datos });
    this.inventario = new Inventario(this.registro, this.eventos);
    const j = this.jugador;
    if (this.creativo) this.inventario.llenar();
    if (p) desempacar(this.registro, this.mundo, this.inventario, p);
    else for (const [id, k] of Object.entries(this.registro.inicio)) this.inventario.sumar(this.registro.num(id), k);
    this.mundo.indexar();
    j.nacer = p && estreno && !this.dimension ? desembarco(this.mundo, this.registro, this.islas, p.jugador.pos) : p?.jugador.nacer ?? dondeNacer(this.mundo, this.registro);
    j.pos = p?.jugador.pos ?? [...j.nacer];
    j.montura = null;
    j.ascenso = 0;
    j.puedeVolar = this.creativo;
    j.volando = false;
    j.liberar(this.mundo);
    j.vel = [0, 0, 0];
    j.yaw = p?.jugador.yaw ?? 0;
    j.pitch = p?.jugador.pitch ?? -0.12;
    this.hora = p?.hora ?? 0.12;
    this.salud.max = p?.vidaMax ?? VIDA_INICIAL;
    this.salud.reiniciar(p?.vida);
    this.sinAire = 0;
    j.caidaPlaneo = CAIDA_PLANEO;
    j.alas = true;
    this.interactuables.clear();
    this.aQuien = this.dialogo = null;
    if (p?.vida === 0) j.reaparecer(this.mundo);
    this.golpeables.clear();
    this.caidos.vaciar();
    for (const [id, k, pos, gasto] of p?.caidos ?? []) if (this.registro.existe(id)) this.caidos.soltar(this.registro.num(id), k, pos, undefined, undefined, undefined, gasto);
    this.enMira = null;
    this.visibilidad = this.dimension?.visibilidad ?? 60;
    this.lluvia = 0;
    this.nocheEnCalma = this.tregua = false;
    this.velo = null;
    this.calma.limpiar();
    this.blanco = null;
    this.render.nuevoMundo();
    this.guardado = {};
    for (const s of this.registro.sistemas) {
      const de = (this.eventos.quien = this.registro.duenoDe(s.id));
      if (dormidos.has(de)) { if (p && s.id in p.sistemas) this.guardado[s.id] = p.sistemas[s.id]; continue; }
      if (p && s.id in p.sistemas) s.cargar?.(this, p.sistemas[s.id]);
      s.iniciar?.(this);
    }
    this.eventos.quien = '';
    this.eventos.emitir('mundo:listo', undefined);
    this.eventos.emitir('inventario', undefined);
  }
  /** Todo lo que hace falta para seguir después. */
  private partida(): Partida {
    const j = this.jugador, sistemas: Record<string, unknown> = {};
    for (const s of this.registro.sistemas) if (s.guardar && !this.duerme(s.id)) sistemas[s.id] = s.guardar(this);
    Object.assign(sistemas, this.guardado);
    return {
      version: VERSION, semilla: this.origen, ...(esCosido(this.forma) ? { forma: this.forma } : {}), ...(this.distancia ? { archipielago: this.archipielago } : {}), ...empacar(this.registro, this.mundo, this.inventario),
      jugador: { pos: j.pos, yaw: j.yaw, pitch: j.pitch, nacer: j.nacer }, hora: this.hora, vida: this.salud.vida, vidaMax: this.salud.max, sistemas,
      caidos: [...this.caidos.lista].map((c) => (c.gasto ? [this.registro.def(c.num).id, c.cantidad, c.pos, c.gasto] : [this.registro.def(c.num).id, c.cantidad, c.pos])),
    };
  }
  /** ¿Ese sistema, o el paquete de ese bloque, no anda en la dimensión en la que se está? */
  duerme(que: string | number): boolean { return this.registro.dormidos.has(this.registro.duenoDe(que)); }
  guardar(): void { if (!this.armando && !escribir(this.partida(), this.creativo)) this.avisar('No se pudo guardar la partida en este navegador.'); }
  /** El texto de un archivo con la partida actual y todos los archipiélagos visitados. */
  async exportar(): Promise<string> {
    const p = this.partida(), otros = await deposito.todos(this.creativo, this.origen);
    delete otros[this.archipielago.join()];
    return aArchivo(Object.keys(otros).length ? { ...p, otros } : p);
  }
  /** Reemplaza la partida por la de un archivo. Si algo falla, avisa con un error y deja la que estaba. */
  async importar(texto: string, avance?: Avance): Promise<void> {
    if (this.viajando) throw Error('Esperá a que termine de armarse.');
    this.viajando = true;
    try { await this.reemplazar(texto, avance); } finally { this.viajando = false; }
  }
  private async reemplazar(texto: string, avance?: Avance): Promise<void> {
    const { otros, ...nueva } = deArchivo(texto), actual = JSON.stringify(this.partida()), anterior = this.origen;
    if (nueva.semilla !== anterior && await deposito.apartado(this.creativo, nueva.semilla).catch(() => undefined)) throw Error('Ese mundo ya está entre los tuyos. Abrilo desde «Mis mundos», o borralo antes de cargar el archivo.');
    try {
      await this.preparar(nueva, avance);
      // Sin otros archipiélagos no hace falta el depósito: limpiarlo es sólo por orden.
      await deposito.reemplazar(this.creativo, this.origen, otros).catch((e: unknown) => { if (otros) throw e; });
    } catch (e) {
      console.error(e);
      this.cargar(JSON.parse(actual) as Partida);
      throw Error('Esa partida no se pudo abrir. Seguís con la que tenías.');
    }
    this.guardar();
    this.tocada = true;
    // Lo que tenía guardado la partida reemplazada ya no sirve.
    if (this.origen !== anterior) await deposito.borrar(this.creativo, anterior).catch(() => undefined);
  }
  ir(estado: Estado): void {
    if (estado !== 'taller') this.ventana = null;
    this.estado = estado;
    this.picado = 0;
    if (estado === 'juego') { this.tocada = true; activarSonido(); } else this.guardar();
    this.eventos.emitir('estado', estado);
  }
  avisar(texto: string, ms = 3200): void { this.calma.dicho(ms); this.eventos.emitir('aviso', { texto, ms }); }
  /** Algo para enseñar o contar de paso. Si no es momento no lo dice y devuelve false: que se intente la próxima vez. */
  aconsejar(texto: string, ms = 6000): boolean {
    if (!this.calma.consejo(ms)) return false;
    this.eventos.emitir('aviso', { texto, ms });
    return true;
  }

  /** De noche salen cosas. */
  get esNoche(): boolean { return Math.sin(this.hora * Math.PI * 2) < -0.08; }

  /* ---- Vida ---- */
  /**
   * Saca vida, en medios corazones. Devuelve false si no hizo efecto.
   * `empuje` mueve al personaje; `siempre` ignora el instante de protección que deja cada golpe.
   */
  herir(dano: number, causa: string, { empuje, siempre = false }: { empuje?: Vec3; siempre?: boolean } = {}): boolean {
    const j = this.jugador;
    if (this.estado !== 'juego' || this.creativo) return false;
    if (!siempre) {
      dano = Math.ceil(dano * j.aguante * j.efectos.aguante * j.poder.aguante);
      if (dano <= 0 || this.salud.aSalvo) return false;
      if (sale(this.dotes.esquiva)) {
        this.salud.proteger();
        sonar({ tono: 700, hasta: 1100, dura: 0.12, onda: 'triangle', volumen: 0.06 });
        this.avisar('¡Lo esquivaste!', 900);
        return false;
      }
      const { inventario: inv } = this, entero = dano;
      if (this.frena(empuje)) { dano = 0; this.desgastar(inv.escudo, entero); }
      else if (inv.defensa) { dano = inv.amortiguar(dano); inv.puesto.forEach((n) => { if (n && n !== inv.escudo) this.desgastar(n); }); }
      if (dano && this.amparo) dano = this.amparo(dano);
      if (dano && this.guardia) dano = this.guardia(dano, empuje);
      if (!dano) {
        // No lastimó, pero se siente.
        this.salud.proteger();
        if (empuje) j.empujar([empuje[0] * 0.35, 0, empuje[2] * 0.35]);
        sonar({ tono: 420, hasta: 260, dura: 0.14, onda: 'square', volumen: 0.05 });
        return false;
      }
    }
    if (!this.salud.herir(dano, siempre)) return false;
    if (!this.salud.vida && this.dotes.segundoAire && this.sinAire <= 0) {
      this.salud.resistir();
      this.sinAire = this.dotes.segundoAire;
      [262, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.1, demora: i * 0.07 }));
      this.avisar('¡Segundo aire! Aguantaste con un corazón: alejate y recuperate.', 4500);
    }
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
  /** ¿El escudo está en alto y el golpe viene de adelante? El que pega empuja en la dirección en que venía. */
  private frena(empuje?: Vec3): boolean {
    const largo = empuje ? Math.hypot(empuje[0], empuje[2]) : 0, { yaw } = this.jugador;
    return this.cubierto && largo > 0 && (empuje![2] * Math.cos(yaw) - empuje![0] * Math.sin(yaw)) / largo > DE_FRENTE;
  }
  /** Gasta una herramienta o algo puesto, y avisa si se rompe. */
  desgastar(num: number, k = 1): void {
    if (sale(this.dotes.cuida)) return;
    if (!this.inventario.desgastar(num, k)) return;
    const { nombre } = this.registro.def(num), mas = this.inventario.cuenta(num);
    [520, 330].forEach((tono, i) => sonar({ tono, hasta: tono * 0.4, dura: 0.16, onda: 'square', volumen: 0.07, demora: i * 0.07 }));
    this.avisar(`Se rompió: ${nombre.toLowerCase()}.${mas ? ' Te queda otra de repuesto.' : ''}`, 3000);
  }
  /** Suma un corazón para siempre y llena la vida. */
  sumarCorazon(): void { this.salud.max += 2; this.salud.vida = this.salud.max; this.eventos.emitir('salud', undefined); }
  curar(puntos: number): void { if (this.salud.curar(puntos)) this.eventos.emitir('salud', undefined); }

  private caer(causa: string): void {
    const moneda = 'base:moneda';
    if (this.registro.existe(moneda)) this.inventario.gastar(this.registro.num(moneda), Math.min(PIERDE, Math.floor(this.inventario.cuentaDe(moneda) / 2)));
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

  /** Muestra una caja o una máquina arriba de la mochila. */
  abrirVentana(v: Ventana): void { this.ventana = v; this.ir('taller'); }

  /* ---- Diálogos ---- */
  hablar(d: Dialogo): void {
    this.dialogo = d;
    if (this.estado !== 'dialogo') this.ir('dialogo');
    this.eventos.emitir('dialogo', d);
  }
  responder(i: number): void {
    const d = this.dialogo;
    if (!d || this.estado !== 'dialogo' || d.opciones[i]?.apagada) return;
    d.opciones[i]?.accion?.();
    // La acción pudo abrir otra cosa: una charla, una ventana.
    if (this.dialogo === d && this.estado === 'dialogo') this.ir('juego');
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

  /** La herramienta que está en la mano, si hay una, con sus mejoras. */
  get herramienta(): Herramienta | undefined {
    const n = this.inventario.actual;
    return this.inventario.cuenta(n) ? this.experiencia.mejoradas.get(n)?.herramienta ?? this.registro.bloques[n]?.herramienta : undefined;
  }

  romper({ pos, num }: Pick<Impacto, 'pos' | 'num'>, callado = false, perdido = false): void {
    const bloque = this.registro.def(num);
    this.mundo.cambiar(...pos, bloque.enAgua ? this.registro.num(bloque.enAgua) : 0);
    if (!this.creativo && !perdido) for (const [id, k] of Object.entries(bloque.suelta ?? { [bloque.id]: 1 })) this.soltar(id, k, pos);
    this.render.particulas.estallar(pos, bloque);
    if (!callado) sonar(bloque.luz ? { tono: 880, hasta: 1320, dura: 0.3 } : { tono: 190, hasta: 80, dura: 0.12, onda: 'triangle', volumen: 0.12 });
    this.eventos.emitir('bloque:romper', { pos, bloque, ...(perdido ? { perdido } : {}) });
  }
  /** Deja objetos en el centro de una celda, con un saltito. Hay que ir a recogerlos. */
  soltar(id: string, cantidad: number, [x, y, z]: Vec3): void {
    const al = () => (Math.random() - 0.5) * 1.6;
    this.caidos.soltar(this.registro.num(id), cantidad, [x + 0.5, y + 0.3, z + 0.5], [al(), 2.4, al()]);
  }
  /** Tira hacia adelante lo que está en la mano o en otra casilla: uno, o todo el montón. */
  tirar(todo = false, lugar = this.inventario.elegido): void {
    if (!this.inventario.casillas[lugar]!.num) return this.avisar('No tenés nada en la mano para tirar.', 1500);
    this.lanzar(this.inventario.sacar(lugar, todo ? Infinity : 1));
  }
  lanzar({ num, k, gasto }: Casilla): void {
    const j = this.jugador, [x, y, z] = j.ojos, d = j.mirada;
    this.caidos.soltar(num, k, [x, y - 0.3, z], [d[0] * 6 + j.vel[0] * 0.5, d[1] * 6 + 1.5, d[2] * 6 + j.vel[2] * 0.5], 1.2, true, gasto);
    sonar({ tono: 300, hasta: 170, dura: 0.1, onda: 'triangle', volumen: 0.08 });
  }
  /** Como mucho una vez cada tanto: pasar al lado de algo que no entra no tiene que llenar la pantalla. */
  private avisarLlena(): void {
    if (performance.now() < this.callarLlena) return;
    this.callarLlena = performance.now() + 12_000;
    this.avisar('Tenés la mochila llena. Tirá algo o guardalo en una caja.', 3000);
  }
  usar(): void {
    this.esperaColocar = 0.28;
    this.buscarCharla();
    if (this.aQuien) {
      // Antes de usarlo: después puede no quedar nada en la mano.
      const quien = this.aQuien, { gesto, persona } = quien;
      if (persona && this.tratar?.(quien as typeof quien & { persona: Persona })) return;
      if (gesto) this.render.gesto(gesto);
      this.eventos.emitir('interactuable:usar', { quien });
      return quien.alUsar(this);
    }
    const r = this.apuntar();
    const aca = r && this.registro.def(r.num);
    if (aca?.alUsar && this.duerme(aca.num)) { this.esperaColocar = 0.8; return this.avisar(`Acá no sirve: ${aca.nombre.toLowerCase()}.`, 1800); }
    if (r && aca!.alUsar?.(this, r.pos)) { this.esperaColocar = 0.8; return; }
    const num = this.inventario.actual, vida = this.salud.vida, enMano = this.registro.bloques[num]?.enMano;
    if (enMano) {
      this.esperaColocar = 0.8;
      if (this.dimension?.inutiles.includes(this.registro.def(num).id)) return this.avisar(`Acá no sirve: ${this.registro.def(num).nombre.toLowerCase()}.`, 1800);
      if (enMano(this, r)) {
        // Si en la mano quedó otra cosa, como un balde lleno, ya se cambió sola.
        if (this.inventario.actual === num) this.inventario.gastar(num);
        if (this.salud.vida > vida) this.render.gesto('come');
        this.eventos.emitir('objeto:usar', { bloque: this.registro.def(num) });
      }
      return;
    }
    // La ropa se pone mirando a cualquier lado: no hace falta apuntar a un bloque.
    if (this.registro.bloques[num]?.equipo) { this.esperaColocar = 0.8; if (this.inventario.vestir(num)) sonar({ tono: 420, hasta: 560, dura: 0.12, onda: 'triangle', volumen: 0.1 }); return; }
    if (!r || this.cubierto || this.registro.bloques[num]?.herramienta) return;
    if (!num) return;
    const bloque = this.registro.def(num);
    if (!bloque.colocable) return;
    const pos = r.pos.map((v, i) => v + r.normal[i]!) as Vec3;
    if (!this.mundo.dentro(...pos)) return this.avisar(esCosido(this.forma) ? 'Ahí se termina la tela.' : 'Ahí termina el archipiélago.', 1500);
    if ((this.mundo.get(...pos) && !this.mundo.soloLiquido(...pos)) || this.jugador.ocupa(pos)) return;
    if (!this.inventario.gastar(num)) return;
    const puesto = bloque.alColocar?.(this, r) ?? num;
    this.mundo.cambiar(...pos, puesto);
    sonar({ tono: 260, hasta: 330, dura: 0.08, onda: 'triangle', volumen: 0.1 });
    this.eventos.emitir('bloque:poner', { pos, bloque: this.registro.def(puesto) });
  }
  private apuntar(): Impacto | null { return rayo(this.mundo, this.jugador.ojos, this.jugador.mirada, ALCANCE + this.dotes.alcance); }

  /* ---- Ciclo ---- */
  cuadro(dt: number): void {
    if (this.armando) return;
    if (this.estado === 'juego') this.actualizar(dt);
    else if (this.ventana) { if (this.ventana.vive()) this.ventana.actualizar(dt); else this.ir('juego'); }
    else if (this.estado === 'dialogo') this.dialogo?.vive?.(dt);
    this.render.dibujar(this, dt);
  }
  actualizar(dt: number): void {
    const { jugador: j, entrada: e } = this;
    this.calma.pasar(dt);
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
    const lleva = this.inventario.cuenta(this.inventario.actual) ? this.registro.bloques[this.inventario.actual] : undefined;
    this.cubierto = e.coloca && !!this.inventario.escudo && (!lleva || (!!lleva.herramienta && !lleva.enMano));
    const libres = !j.montura?.ocupa;
    if (libres) this.golpear(dt);
    this.buscarCharla();
    if (libres) this.picar(dt);
    if (libres && !this.soloCubre && e.coloca && (this.esperaColocar -= dt) <= 0) this.usar();
    this.caidos.actualizar(this.mundo, j.pos, dt, (c) => {
      this.inventario.sumar(c.num, c.cantidad, c.gasto);
      sonar({ tono: 620, hasta: 930, dura: 0.09, onda: 'triangle', volumen: 0.07 });
    }, (c) => { const k = this.inventario.lugar(c.num); if (!k) this.avisarLlena(); return k; });
    for (const s of this.registro.sistemas) if (!this.duerme(s.id)) s.actualizar?.(this, dt);
    if ((this.esperaLuz -= dt) <= 0) { this.esperaLuz = 0.3; this.enLuz = !!this.mundo.luzFuerte(j.pos); }
    this.sinAire -= dt;
    if (this.salud.actualizar(dt, this.enLuz, this.dotes.cura * this.jugador.efectos.cura)) this.eventos.emitir('salud', undefined);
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
    if (!this.enMira || !this.entrada.pica || this.cubierto || this.esperaGolpe > 0) return;
    this.esperaGolpe = h?.cadencia ?? ENTRE_GOLPES;
    sonar({ tono: 520, hasta: 160, dura: 0.1, onda: 'triangle', volumen: 0.13 });
    const golpe: Golpe = { dano: 1, empuje: 1, congela: 0, ...h?.golpe }, centro = this.enMira.centro();
    if (h?.galope && this.jugador.montura && Math.hypot(this.jugador.vel[0], this.jugador.vel[2]) > AL_GALOPE) golpe.dano += h.galope;
    const fuerza = this.jugador.efectos.golpe * this.jugador.poder.golpe;
    if (fuerza !== 1) golpe.dano = Math.ceil(golpe.dano * fuerza);
    if (sale(this.dotes.certero)) {
      golpe.dano *= 2;
      this.render.particulas.estallar([centro[0] - 0.5, centro[1] - 0.5, centro[2] - 0.5], { arriba: '#ffe08a', lado: '#ff9d5c' }, 14);
      sonar({ tono: 900, hasta: 300, dura: 0.14, onda: 'square', volumen: 0.05 });
    }
    for (const g of [...this.golpeables])
      if (g === this.enMira || Math.hypot(...g.centro().map((v, i) => v - centro[i]!)) < (h?.barrido ?? 0)) g.alGolpear(this, d, golpe);
    if (h) this.desgastar(this.inventario.actual);
  }
  /** Lo que se está mirando: un bloque, algo tirado, una criatura o alguien. `num` es el bloque, para dibujarlo. */
  get mirado(): { nombre: string; num: number } | null {
    const o = this.jugador.ojos, d = this.jugador.mirada, lejos = (p: Vec3) => Math.hypot(...p.map((v, i) => v - o[i]!));
    const tapa = rayo(this.mundo, o, d, ALCANCE_VISTA, true);
    let cerca = tapa ? lejos(tapa.punto) : ALCANCE_VISTA, es: { nombre: string; num: number } | null = null;
    const probar = (centro: Vec3, radio: number, nombre: string | undefined, num = 0): void => {
      const t = nombre && radio > 0 ? rayoEsfera(o, d, centro, radio) : null;
      if (t !== null && t < cerca) { cerca = t; es = { nombre: nombre!, num }; }
    };
    for (const g of this.golpeables) if (g.radio > 0) probar(g.centro(), g.radio, g.nombre);
    for (const p of this.interactuables) if (p.radio > 0) probar(p.centro(), p.radio, p.nombre);
    for (const c of this.caidos.lista) if (lejos(c.pos) < ALCANCE) probar(c.pos, 0.3, `${this.registro.def(c.num).nombre}${c.cantidad > 1 ? ` × ${c.cantidad}` : ''}`, c.num);
    if (es) return es;
    const b = this.apuntar() ?? rayo(this.mundo, o, d, ALCANCE + this.dotes.alcance, false, true);
    return b && { nombre: this.registro.def(b.num).nombre, num: b.num };
  }
  /** Lo que hay que saber de lo que se apunta si no se tiene el pico que pide; '' si no hay nada que decir. */
  get falta(): string {
    const b = this.blanco && this.registro.bloques[this.blanco.num];
    if (!b || !this.leFalta(b.pide)) return '';
    if (b.pide! > 1) return `${b.nombre}: hace falta un pico de ${PICOS[b.pide!]}${b.pide! < 4 ? ' o mejor' : ''}`;
    return this.entrada.pica ? 'Sin un pico se rompe, pero no te deja nada' : '';
  }
  private leFalta(pide = 0): boolean { return !this.creativo && pide > (this.herramienta?.nivel ?? 0); }

  private picar(dt: number): void {
    this.esperaRomper -= dt;
    this.blanco = this.enMira ? null : this.apuntar();
    const celda = this.blanco ? this.mundo.indice(...this.blanco.pos) : -1;
    if (celda !== this.celdaPicada || !this.entrada.pica) { this.picado = 0; this.celdaPicada = celda; }
    if (!this.blanco || !this.entrada.pica) return;
    const b = this.registro.def(this.blanco.num);
    if (b.dureza === Infinity) return;
    const falta = this.leFalta(b.pide);
    if (falta && b.pide! > 1) {
      // Rebota: ni avanza ni gasta la herramienta.
      this.picado = 0;
      if (this.esperaRomper <= 0) { this.esperaRomper = 0.4; sonar({ tono: 1500, hasta: 1100, dura: 0.05, onda: 'square', volumen: 0.03 }); }
      return;
    }
    if (this.creativo) {
      if (this.esperaRomper > 0) return;
      this.esperaRomper = ENTRE_ROTURAS;
      this.picado = 1;
    } else this.picado += dt * ritmo(b, falta ? A_MANO : this.herramienta?.pica?.[b.pisada] ?? 1, this.dotes.pica * this.jugador.efectos.pica * this.jugador.temple * this.jugador.animo * this.jugador.forma.pica);
    if (Math.random() < dt * 14) this.render.particulas.estallar(this.blanco.pos, b, 1);
    if (this.picado >= 1) { 
      this.romper(this.blanco, false, falta);
      if (!falta) this.herramienta?.alRomper?.(this, this.blanco.pos, b);
      // Cortar una planta no gasta.
      if (this.herramienta && this.registro.solidos[b.num]) this.desgastar(this.inventario.actual);
      this.picado = 0;
      this.celdaPicada = -1;
    }
  }
}
