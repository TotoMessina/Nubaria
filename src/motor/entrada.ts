import { Ajuste } from './ajustes';
import type { Juego } from './juego';
import { Pantalla } from './pantalla';
import { normal, Teclas, type Accion } from './teclas';

/** Milisegundos entre dos toques de W para salir corriendo. */
const DOBLE_TOQUE = 300;
/** Milisegundos que hay que mantener la tecla de tirar para que se vaya todo el montón. */
const TIRAR_TODO = 500;
/** Radianes que gira la vista por cada punto que se mueve el mouse, con la sensibilidad al 100 %. */
const GIRO_MOUSE = 0.0023;

/** Traduce teclado y mouse a intenciones; el resto del juego nunca mira teclas sueltas. */
export class Entrada {
  /** Sensibilidad del mouse, en porcentaje. */
  readonly sensibilidad = new Ajuste('nubaria-sensibilidad', 100, 10, 300);
  /** Mover el mouse hacia arriba mira hacia abajo. */
  readonly invertir = new Ajuste('nubaria-invertir', 0, 0, 1);
  /** Con un toque se activa y con otro se apaga, en vez de mantener la tecla. */
  private toquePoder = false;
  readonly toqueAgacha = new Ajuste('nubaria-toque-agacharse', 0, 0, 1);
  readonly toqueCorre = new Ajuste('nubaria-toque-correr', 0, 0, 1);
  readonly mapa = new Teclas();
  /** Al salir de la pantalla completa se pausa: corriendo con Ctrl, la próxima W cerraría la pestaña. */
  readonly pantalla = new Pantalla(() => { if (this.juego.estado === 'juego') this.juego.ir('menu'); });
  /** Ya se explicó por qué Ctrl puede cerrar la ventana. */
  private explicado = false;
  /** Lo que quedó activado con un toque. Sigue así al abrir la mochila o pausar. */
  private fijoAgacha = false;
  private fijoCorre = false;
  private teclas = new Set<string>();
  private relojTirar = 0;
  private botones = new Set<number>();
  /** Tocó W dos veces seguidas, o Ctrl mientras avanza: corre hasta soltar W. */
  private carrera = false;
  private ultimaW = -Infinity;
  /** El mouse se capturó desde el último cambio de estado: evita tomar un aviso atrasado como pausa. */
  private capturado = false;

  constructor(private juego: Juego, private lienzo: HTMLCanvasElement) {
    addEventListener('keydown', (e) => this.tecla(e));
    addEventListener('keyup', (e) => {
      const c = normal(e.code), a = this.mapa.accion(c);
      this.teclas.delete(c);
      if (a === 'avanzar') this.carrera = false;
      if (a === 'tirar') clearTimeout(this.relojTirar);
    });
    addEventListener('blur', () => this.soltar());
    addEventListener('mouseup', (e) => this.botones.delete(e.button));
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { 
      if (juego.estado !== 'juego') return;
      const k = (GIRO_MOUSE * this.sensibilidad.valor) / 100;
      juego.jugador.girar(e.movementX * k, (this.invertir.activo ? e.movementY : -e.movementY) * k);
    });
    // Con Shift apretado el navegador manda la rueda como desplazamiento horizontal.
    addEventListener('wheel', (e) => {
      if (juego.estado !== 'juego') return;
      if (e.ctrlKey) e.preventDefault(); // si no, Ctrl + rueda agranda la página
      juego.inventario.elegir(juego.inventario.elegido + Math.sign(e.deltaY || e.deltaX));
    }, { passive: false });
    // Si el navegador no presta las teclas, Ctrl+W no se puede impedir: al menos que pregunte.
    addEventListener('beforeunload', (e) => { if (juego.estado === 'juego' && this.ctrl && !this.pantalla.segura) e.preventDefault(); });
    lienzo.addEventListener('mousedown', (e) => {
      if (juego.estado !== 'juego') return;
      if (!document.pointerLockElement) this.capturar();
      this.agrandar();
      this.botones.add(e.button);
      if (e.button === 2) juego.usar();
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) this.capturado = true;
      else if (this.capturado && !this.pantalla.cambia && juego.estado === 'juego') juego.ir('menu');
    });
    juego.eventos.on('mundo:listo', () => this.desfijar());
    juego.eventos.on('estado', (e) => {
      if (e === 'caido') this.desfijar();
      this.capturado = false;
      this.soltar();
      if (e === 'juego') { this.capturar(); this.agrandar(); }
      else if (document.pointerLockElement) document.exitPointerLock();
    });
  }

  /** Tira uno en el momento; si la tecla sigue apretada, también el resto. */
  tirar(lugar: number): void {
    const j = this.juego, { num } = j.inventario.casillas[lugar]!;
    clearTimeout(this.relojTirar);
    j.tirar(false, lugar);
    this.relojTirar = window.setTimeout(() => { if (num && j.inventario.casillas[lugar]!.num === num) j.tirar(true, lugar); }, TIRAR_TODO);
  }

  private tecla(e: KeyboardEvent): void {
    const j = this.juego, code = normal(e.code), accion = this.mapa.accion(code);
    // Primero que nada y en cualquier pantalla: puede abrirse una charla mientras se corre con Ctrl y W apretadas.
    if (e.ctrlKey && e.code === 'KeyW') e.preventDefault();
    if (j.estado === 'menu' || j.estado === 'caido') return;
    // Escribiendo un nombre, las letras son letras.
    if (e.target instanceof HTMLInputElement && e.code !== 'Escape') return;
    if (j.estado === 'dialogo') { if ((accion === 'mochila' || e.code === 'Escape' || (accion === 'magia' && j.dialogo?.rueda)) && !e.repeat) j.ir('juego'); return; }
    // Tab también abre la mochila, pero adentro sirve para moverse entre los botones.
    const abre = accion === 'mochila' && (e.code !== 'Tab' || j.estado === 'juego');
    if (abre) { e.preventDefault(); if (!e.repeat) j.ir(j.estado === 'taller' ? 'juego' : 'taller'); return; }
    if (accion === 'mapa') { e.preventDefault(); if (!e.repeat) j.ir(j.estado === 'mapa' ? 'juego' : 'mapa'); return; }
    if (accion === 'guia') { e.preventDefault(); if (!e.repeat && (j.guiado || j.estado === 'guia')) j.ir(j.estado === 'guia' ? 'juego' : 'guia'); return; }
    if (accion === 'habilidades') { e.preventDefault(); if (!e.repeat && (j.dotado || j.estado === 'habilidades')) j.ir(j.estado === 'habilidades' ? 'juego' : 'habilidades'); return; }
    if (accion === 'deseos') { e.preventDefault(); if (!e.repeat && (j.sonador || j.estado === 'deseos')) j.ir(j.estado === 'deseos' ? 'juego' : 'deseos'); return; }
    if (accion === 'personaje') { e.preventDefault(); if (!e.repeat && (j.conEspejo || j.estado === 'ropero')) j.ir(j.estado === 'ropero' ? 'juego' : 'ropero'); return; }
    if (e.code === 'Escape') return j.ir(j.estado === 'juego' ? 'menu' : 'juego');
    if (j.estado !== 'juego') return;
    // Corriendo con Ctrl, las teclas del juego no disparan atajos del navegador (guardar, favoritos…).
    if ((e.ctrlKey || e.altKey) && (accion || /^Digit/.test(e.code))) e.preventDefault();
    const n = /^Digit([1-9])$/.exec(e.code);
    if (n) j.inventario.elegir(Number(n[1]) - 1);
    if (accion === 'magia') { e.preventDefault(); if (!e.repeat) j.hechizar?.(); return; }
    if (accion === 'orden') { if (!e.repeat) j.ordenar?.(); return; }
    if (accion === 'camara') { if (!e.repeat) j.render.vista.cambiar(); return; }
    if (accion === 'poder' && !e.repeat) this.toquePoder = true;
    if (accion === 'tirar') { if (!e.repeat) this.tirar(j.inventario.elegido); return; }
    if (/^(Space|Arrow|Alt)/.test(e.code)) e.preventDefault();
    if (accion === 'avanzar' && !e.repeat) {
      this.carrera = this.ctrlCorre || e.timeStamp - this.ultimaW < DOBLE_TOQUE;
      this.ultimaW = e.timeStamp;
    }
    if (accion === 'agacharse' && !e.repeat) this.fijoAgacha = !this.fijoAgacha;
    if (accion === 'correr' && !e.repeat) {
      if (code === 'ControlLeft') this.advertir();
      this.fijoCorre = !this.fijoCorre;
      if (this.toqueCorre.activo && !this.fijoCorre) this.carrera = false;
    }
    this.teclas.add(code);
    if (this.ctrlCorre && this.hace('avanzar')) this.carrera = true;
  }
  /** Entra en pantalla completa si hace falta y si sirve para quedarse con Ctrl+W. */
  private agrandar(): void {
    const { pantalla: p } = this;
    if (!p.sola.activo || !p.puede || p.segura || p.cambia) return;
    // Al cambiar de tamaño el navegador puede soltar el mouse: se lo vuelve a pedir.
    void p.entrar().then(() => { if (this.juego.estado === 'juego' && !document.pointerLockElement) this.capturar(); });
  }
  /** Una vez por sesión, si Ctrl+W todavía puede cerrar la ventana. */
  private advertir(): void {
    if (this.explicado || this.pantalla.segura || this.toqueCorre.activo) return;
    this.explicado = true;
    const { mapa } = this, w = mapa.nombre('avanzar');
    this.juego.avisar(`Ojo: en una ventana, el navegador usa Ctrl+W para cerrar. ${this.pantalla.puede ? 'Con «Pantalla completa», en el menú, eso no pasa.' : 'Este navegador no deja evitarlo.'} También corrés con ${mapa.nombre('correr')} o tocando dos veces ${w}.`, 9000);
  }
  /** Apaga lo que se activó con un toque. */
  desfijar(): void { this.fijoAgacha = this.fijoCorre = false; }
  private soltar(): void { this.toquePoder = false; clearTimeout(this.relojTirar); this.teclas.clear(); this.botones.clear(); this.carrera = false; }
  private capturar(): void {
    // Sin captura se puede jugar igual: el mouse gira mientras esté sobre la ventana.
    try { (this.lienzo.requestPointerLock() as Promise<void> | undefined)?.catch(() => {}); } catch { /* no disponible */ }
  }
  private hace(a: Accion): boolean { for (const c of this.teclas) if (this.mapa.accion(c) === a) return true; return false; }
  private eje(mas: Accion, menos: Accion): number { return Number(this.hace(mas)) - Number(this.hace(menos)); }
  private flechas(mas: string, menos: string): number { return Number(this.teclas.has(mas)) - Number(this.teclas.has(menos)); }

  get lateral() { return this.eje('derecha', 'izquierda'); }
  get avance() { return this.eje('avanzar', 'atras'); }
  get giro() { return this.flechas('ArrowRight', 'ArrowLeft'); }
  get cabeceo() { return this.flechas('ArrowUp', 'ArrowDown'); }
  get salta() { return this.hace('saltar'); }
  get agacha() { return this.toqueAgacha.activo ? this.fijoAgacha : this.hace('agacharse'); }
  private get ctrl() { return this.teclas.has('ControlLeft'); }
  private get ctrlCorre() { return !this.toqueCorre.activo && this.ctrl && this.mapa.accion('ControlLeft') === 'correr'; }
  /** La tecla del poder, mientras se la mantiene. Un toque más corto que un cuadro cuenta en la próxima lectura. */
  get poder() { const toco = this.toquePoder; this.toquePoder = false; return toco || this.hace('poder'); }
  get corre() { return this.carrera || (this.toqueCorre.activo ? this.fijoCorre : this.hace('correr')); }
  get pica() { return this.botones.has(0); }
  get coloca() { return this.botones.has(2); }
}
