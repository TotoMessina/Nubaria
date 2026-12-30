import type { Ajuste } from '../motor/ajustes';
import { LADO } from '../motor/crafteo';
import { CASILLAS, LUGARES, type Casilla } from '../motor/inventario';
import type { Avance, Juego } from '../motor/juego';
import { activarSonido, aplicarVolumen, sonar, volumenGeneral } from '../motor/sonido';
import { ACCIONES, type Accion } from '../motor/teclas';
import { CUERPO, type Dialogo, type Pieza, type Trato } from '../motor/tipos';
import { clicEn, mandarA, traerDe, type Boton, type Hueco } from '../motor/ventana';
import { mitad } from '../render/ritmo';
import { Fila } from './avisos';
import { Discretos, todoALaVista } from './discreto';
import { $, CLASES, clase, nodo } from './nodos';
import { Recetas } from './recetas';

/** Corazón de cuadraditos. Se vacía de arriba hacia abajo. */
const CORAZON = 'M15 27C9 22 2 17 2 10.5A6.7 6.7 0 0 1 15 7.5A6.7 6.7 0 0 1 28 10.5C28 17 21 22 15 27Z';
const corazon = (clase: string) => `<svg class="${clase}" viewBox="0 0 30 30"><path class="forma" d="${CORAZON}"/>${clase === 'lleno' ? '<path class="brillo" d="M7 11.5A3 3 0 0 1 9.5 8"/>' : ''}</svg>`;

const LUGARES_CUERPO = { cabeza: 'Cabeza', torso: 'Torso', piernas: 'Piernas', pies: 'Pies', escudo: 'Escudo' } as const;
/** Milisegundos entre dos clics para que cuenten como doble. */
const DOBLE = 300;
/** Desde qué número se cuentan las casillas de una caja o una máquina abierta. */
const AFUERA = 100;

/** De qué se trata cada mundo, en el menú. */
const HISTORIA = {
  archipielago: 'La bruma se tragó el archipiélago. Juntá oro, tendé puentes entre las islas y encendé los cinco faros para despejarla.',
  cosido: 'La bruma se tragó los mundos, y alguien cosió los pedazos que quedaban. Juntá oro, cruzá las puntadas y encendé los cinco faros para despejarla.',
} as const;
/** Lo que se lee mientras se arma un mundo. Cada parte queda hasta la que sigue. */
const MIENTRAS: readonly (readonly [desde: number, texto: string])[] = [[0, 'Eligiendo los retazos…'], [0.1, 'Tendiendo la tierra…'], [0.25, 'Plantando árboles…'], [0.4, 'Levantando ruinas y pueblos…'], [0.6, 'Cavando cuevas…'], [0.8, 'Dando las últimas puntadas…']];
const enPalabras = (etapa: string, parte: number): string => (etapa === 'listo' ? 'Últimos detalles…' : MIENTRAS.findLast(([d]) => parte >= d)![1]);

/** Todo lo que es HTML. Escucha eventos del juego y nunca cambia reglas. */
export class Interfaz {
  private reloj = 0;
  private avisos = new Fila();
  private discretos = new Discretos();
  /** Cuándo hay que volver a dibujar para guardar lo que ya se vio. */
  private guardar = 0;
  private pendiente = true;
  /** La casilla bajo el mouse o con el foco, o -1. `enLista` es lo apuntado del buscador o de una receta. */
  private encima = -1;
  private enLista = 0;
  private recetas: Recetas;
  /** De dónde se levantó algo con el botón todavía apretado: al soltarlo en otra casilla queda ahí. */
  private agarro = -1;
  /** Lo último que se dibujó de la ventana abierta, para tocarla sólo cuando cambia. */
  private vista = '';
  private ultimo = { lugar: -1, hora: 0 };

  constructor(private juego: Juego) {
    const { eventos } = juego;
    eventos.on('inventario', () => { this.pendiente = true; });
    eventos.on('contadores', () => { this.pendiente = true; });
    eventos.on('bloque:poner', () => { this.pendiente = true; });
    eventos.on('mundo:listo', () => { this.pendiente = true; this.discretos.limpiar(); });
    eventos.on('aviso', ({ texto, ms }) => this.avisar(texto, ms));
    eventos.on('estado', () => this.mostrar());
    eventos.on('salud', () => { this.pendiente = true; });
    eventos.on('jugador:caido', ({ causa }) => { $('causa').textContent = causa; });
    eventos.on('jugador:herido', ({ dano }) => {
      $('dano').animate([{ opacity: Math.min(1, 0.45 + dano * 0.12) }, { opacity: 0 }], { duration: 550, easing: 'ease-out' });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('vida').animate([0, -5, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 260);
    });
    $('levantarse').onclick = () => juego.levantarse();
    eventos.on('dialogo', (d) => this.pintarDialogo(d));
    $('jugar').onclick = () => juego.ir('juego');
    this.prepararMundos();
    juego.telon = (titulo, hacer) => this.conAvance(titulo, hacer);
    const modo = () => {
      $('creativo').textContent = juego.creativo ? 'Volver a tu partida' : 'Modo creativo';
      $('historia').hidden = juego.creativo;
      $('modo-aviso').hidden = !juego.creativo;
      $('hud').classList.toggle('creativo', juego.creativo);
      this.pintarMandos();
    };
    $('creativo').onclick = () => void this.conAvance(juego.creativo ? 'Volviendo a tu partida' : 'Armando el modo creativo', async (a) => { if (await juego.cambiarModo(a)) this.listo(true); modo(); if (!$('mis-mundos').hidden) await this.listarMundos(); });
    modo();
    this.prepararCopia();
    const pantalla = $('pantalla'), nombrar = () => { pantalla.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; };
    pantalla.onclick = () => void juego.entrada.pantalla.alternar();
    document.addEventListener('fullscreenchange', nombrar);
    nombrar();
    const { cuerpo } = juego.render, balanceo = $('balanceo');
    const rotulo = () => { balanceo.textContent = `Balanceo de cámara: ${cuerpo.activo ? 'sí' : 'no'}`; };
    balanceo.onclick = () => { cuerpo.activar(!cuerpo.activo); rotulo(); };
    rotulo();
    const { vista } = juego.render, camara = $('camara'), DONDE = ['desde los ojos', 'desde atrás', 'de frente'], mostrar = () => { camara.textContent = `Cámara: ${DONDE[Math.round(vista.modo.valor)]}`; };
    camara.onclick = () => { vista.cambiar(); mostrar(); };
    juego.eventos.on('estado', mostrar);
    mostrar();
    const graficos = $('graficos'), NIVELES = { alta: 'altos', media: 'medios', liviana: 'livianos' }, decir = () => { graficos.textContent = `Gráficos: ${NIVELES[juego.render.calidad]}`; };
    graficos.onclick = () => { juego.render.elegirCalidad(({ alta: 'media', media: 'liviana', liviana: 'alta' } as const)[juego.render.calidad]); decir(); };
    decir();
    this.deslizador('sensibilidad', juego.entrada.sensibilidad, ' %');
    this.deslizador('fov', juego.render.vision, '°');
    this.deslizador('volumen', volumenGeneral, ' %', aplicarVolumen);
    const { entrada } = juego;
    this.interruptor('treinta', mitad, 'Cuadros por segundo', 'los de la pantalla', '30');
    this.interruptor('indicadores', todoALaVista, 'Indicadores', 'los justos', 'todos', () => { this.pendiente = true; });
    this.interruptor('invertir', entrada.invertir, 'Mouse vertical', 'normal', 'invertido');
    this.interruptor('fov-fijo', juego.render.visionFija, 'FOV al correr', 'se abre', 'fijo');
    // Al cambiar de modo se empieza sin nada activado.
    this.interruptor('toque-agacha', entrada.toqueAgacha, 'Agacharse', 'mantener', 'un toque', () => entrada.desfijar());
    this.interruptor('toque-corre', entrada.toqueCorre, 'Correr', 'mantener', 'un toque', () => entrada.desfijar());
    // Al soltar la barra suena una nota, para elegir de oído.
    $('volumen').onchange = () => { activarSonido(); sonar({ tono: 520, hasta: 660, dura: 0.18, onda: 'triangle', volumen: 0.12 }); };
    $('restablecer').onclick = () => { juego.entrada.mapa.restablecer(); this.pintarTeclas(); };
    this.pintarTeclas();
    void juego.entrada.mapa.leerTeclado().then(() => this.pintarTeclas());
    this.prepararPestanas();
    $('configurar').onclick = () => this.configurar(!!$('ajustes').hidden);
    addEventListener('keydown', (e) => this.atajo(e));
    this.recetas = new Recetas(juego);
    this.prepararMochila();
    $('cerrar').onclick = () => juego.ir('juego');
    this.mostrar();
  }

  /** Botones de los paquetes para probar cosas, sólo en modo creativo. */
  private pintarMandos(): void {
    const { juego } = this;
    $('mandos').hidden = !juego.creativo;
    if (!juego.creativo) return;
    $('mandos').replaceChildren(...juego.registro.mandos.map((m) => {
      const g = nodo('div', '', nodo('b', '', m.rotulo), ...m.opciones.map((o, i) => {
        const b = nodo('button', '', o.nombre);
        b.dataset.mando = `${m.id}-${i}`;
        b.setAttribute('aria-pressed', String(o.elegida(juego)));
        b.onclick = () => { o.elegir(juego); this.pintarMandos(); (document.querySelector(`[data-mando="${m.id}-${i}"]`) as HTMLElement | null)?.focus(); };
        return b;
      }));
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', m.rotulo);
      return g;
    }));
  }

  /** Muestra la configuración en lugar de los controles. */
  private configurar(si: boolean): void {
    $('ajustes').hidden = !si;
    $('controles').hidden = si;
    $('configurar').setAttribute('aria-expanded', String(si));
  }
  /** Una hoja de la configuración a la vez. Con las flechas se pasa de una pestaña a otra. */
  private prepararPestanas(): void {
    const todas = [...$('pestanas').children] as HTMLElement[];
    const abrir = (p: HTMLElement) => {
      for (const t of todas) {
        t.setAttribute('aria-selected', String(t === p));
        t.tabIndex = t === p ? 0 : -1;
        $(t.getAttribute('aria-controls')!).hidden = t !== p;
      }
    };
    todas.forEach((t, i) => {
      t.onclick = () => abrir(t);
      t.onkeydown = (e) => {
        const paso = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
        if (!paso) return;
        e.preventDefault();
        const otra = todas[(i + paso + todas.length) % todas.length]!;
        abrir(otra);
        otra.focus();
      };
    });
    abrir(todas[0]!);
  }
  private interruptor(id: string, a: Ajuste, rotulo: string, no: string, si: string, alCambiar = () => {}): void {
    const b = $(id), decir = () => { b.textContent = `${rotulo}: ${a.activo ? si : no}`; };
    b.onclick = () => { a.valor = a.activo ? 0 : 1; alCambiar(); decir(); };
    decir();
  }
  private deslizador(id: string, a: Ajuste, unidad: string, alCambiar = () => {}): void {
    const e = $(id) as HTMLInputElement, decir = () => {
      e.value = String(a.valor);
      $(`${id}-valor`).textContent = `${a.valor}${unidad}`;
      e.setAttribute('aria-valuetext', `${a.valor}${unidad}`);
    };
    e.min = String(a.min); e.max = String(a.max);
    e.oninput = () => { a.valor = Number(e.value); alCambiar(); decir(); };
    e.ondblclick = () => { a.valor = a.inicial; alCambiar(); decir(); };
    decir();
  }

  /** Escribe las teclas elegidas en el menú y en las ayudas. */
  private pintarTeclas(): void {
    const { mapa } = this.juego.entrada;
    for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = mapa.nombre(e.dataset.t as Accion);
    $('mapa').replaceChildren(...(Object.keys(ACCIONES) as Accion[]).flatMap((a) => {
      const b = nodo('button', '', mapa.nombre(a));
      b.dataset.accion = a;
      b.setAttribute('aria-label', `${ACCIONES[a][0]}: ${mapa.nombre(a)}. Cambiar`);
      b.onclick = () => this.escuchar(a, b);
      return [nodo('span', '', ACCIONES[a][0]), b];
    }));
  }
  /** Espera la próxima tecla y se la da a la acción. Escape o un clic cancelan. */
  private escuchar(a: Accion, b: HTMLElement): void {
    const oido = new AbortController(), { signal } = oido, { mapa } = this.juego.entrada;
    const terminar = () => { oido.abort(); this.pintarTeclas(); (document.querySelector(`[data-accion="${a}"]`) as HTMLElement | null)?.focus(); };
    b.textContent = 'Apretá una tecla…';
    b.classList.add('oye');
    $('mapa-aviso').textContent = '';
    addEventListener('keydown', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      // La misma tecla, al soltarse, no tiene que volver a apretar el botón.
      addEventListener('keyup', (s) => s.preventDefault(), { capture: true, once: true });
      const bien = e.code === 'Escape' || mapa.asignar(a, e.code);
      if (!bien) $('mapa-aviso').textContent = 'Esa tecla ya tiene un uso fijo. Probá con otra.';
      terminar();
    }, { capture: true, signal });
    addEventListener('pointerdown', terminar, { capture: true, signal });
    addEventListener('blur', terminar, { signal });
  }

  /** Con la mochila abierta: los números cambian lo apuntado con ese lugar de la barra, la tecla de tirar lo tira, y R y U muestran su receta y sus usos. */
  private atajo(e: KeyboardEvent): void {
    if (this.juego.estado !== 'taller' || e.repeat || e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const digito = /^Digit([1-9])$/.exec(e.code), { inventario: inv } = this.juego, i = this.encima;
    const n = this.enLista || this.cosa(i).num;
    if (n && (e.code === 'KeyR' || e.code === 'KeyU')) return this.recetas.ver(n, e.code === 'KeyU');
    if (digito && this.enLista) return inv.poner(Number(digito[1]) - 1, this.enLista);
    if (i < 0 || i >= CASILLAS || inv.mano.num) return;
    if (digito) inv.cambiar(i, Number(digito[1]) - 1);
    if (this.juego.entrada.mapa.accion(e.code) === 'tirar' && inv.casillas[i]!.num) this.juego.entrada.tirar(i);
  }

  /** El mouse en la mochila, como en Minecraft. Se escucha en el panel, porque las casillas se redibujan. */
  private prepararMochila(): void {
    const { juego } = this, taller = $('taller'), llevado = $('llevado');
    const cual = (e: Event) => Number((e.target as Element).closest<HTMLElement>('[data-c]')?.dataset.c ?? -1);
    const seguir = (e: MouseEvent) => { llevado.style.left = `${e.clientX}px`; llevado.style.top = `${e.clientY}px`; };
    taller.onmousedown = (e) => {
      const inv = juego.inventario, i = cual(e);
      seguir(e);
      if (e.target === taller && inv.mano.num) return juego.lanzar(inv.soltarMano(e.button === 2 ? 1 : Infinity));
      if ((e.target as Element).closest('[data-hecho]') && e.button !== 1) return this.retirar(e.shiftKey);
      if (i < 0 || e.button === 1) return;
      const doble = this.ultimo.lugar === i && e.timeStamp - this.ultimo.hora < DOBLE && !e.button;
      this.ultimo = { lugar: i, hora: doble ? 0 : e.timeStamp };
      this.agarro = -1;
      if (e.shiftKey) return this.mandar(i);
      if (doble && inv.mano.num) return inv.juntar();
      if (!inv.mano.num) this.agarro = i;
      this.tocar(i, e.button === 2);
    };
    taller.onmouseup = (e) => {
      const i = cual(e), { inventario: inv } = juego;
      if (this.agarro >= 0 && inv.mano.num && i !== this.agarro) { const cuerpo = (e.target as Element).closest<HTMLElement>('.cuerpo'); if (i >= 0) this.tocar(i); else if (cuerpo) inv.clicPuesto([...cuerpo.parentElement!.children].indexOf(cuerpo)); else if (e.target === taller) juego.lanzar(inv.soltarMano()); }
      this.agarro = -1;
    };
    taller.onmouseover = (e) => {
      const { inventario: inv } = juego, i = cual(e);
      this.enLista = Number((e.target as Element).closest<HTMLElement>('[data-ver]')?.dataset.ver ?? 0);
      if (i === this.encima && !this.enLista) return;
      // Con el botón derecho apretado se va dejando uno en cada casilla.
      if (e.buttons === 2 && this.agarro < 0 && inv.mano.num && i >= 0 && [0, inv.mano.num].includes(this.cosa(i).num)) this.tocar(i, true);
      this.encima = i;
      this.pintarFicha();
    };
    taller.onmousemove = seguir;
    // Con el teclado: Enter levanta y deja; con Shift, manda.
    taller.addEventListener('click', (e) => { const i = cual(e); if (!e.detail && (e.target as Element).closest('[data-hecho]')) return this.retirar(e.shiftKey); if (i >= 0 && !e.detail) { if (e.shiftKey) this.mandar(i); else this.tocar(i); } });
    taller.addEventListener('focusin', (e) => { const i = cual(e); if (i >= 0) { this.encima = i; this.enLista = 0; this.pintarFicha(); } });
    $('ordenar').onclick = () => {
      const { registro } = juego, valor = (n: number) => CLASES.indexOf(clase(registro.def(n)));
      juego.inventario.ordenar((a, b) => valor(a) - valor(b) || a - b);
    };
  }
  /** Lo que hay en una casilla, de la mochila o de la ventana abierta. */
  private cosa(i: number): Casilla {
    const { inventario: inv, ventana } = this.juego, h = i >= AFUERA ? ventana?.huecos()[i - AFUERA] : undefined, c = h ? { num: h.num || (h.pide ?? 0), k: h.k } : i >= 0 && i < AFUERA ? inv.casilla(i) : undefined;
    return { num: 0, k: 0, gasto: 0, ...c };
  }
  private tocar(i: number, derecho = false): void {
    const { inventario: inv, ventana } = this.juego;
    if (i < AFUERA) inv.clic(i, derecho); else if (ventana) clicEn(inv, ventana, i - AFUERA, derecho);
  }
  /** Lo que hace Shift + clic: con algo abierto, llevarlo ahí o traerlo; si no, ponerse una pieza si ese lugar está libre; si no, pasarla de la barra a la mochila o al revés. */
  private mandar(i: number): void {
    const { inventario: inv, registro, ventana } = this.juego;
    if (i >= AFUERA) { if (ventana) traerDe(inv, ventana, i - AFUERA); return; }
    if (ventana && i < CASILLAS && mandarA(inv, ventana, i)) return;
    const { num } = inv.casilla(i), e = registro.bloques[num]?.equipo;
    if (e && i < CASILLAS && !inv.puesto[CUERPO.indexOf(e.lugar)]) inv.vestir(num); else inv.pasar(i);
  }

  /** Se lleva lo que sale de la tabla. */
  private retirar(todo: boolean): void {
    if (this.juego.inventario.retirar(todo)) sonar({ tono: 520, dura: 0.12, onda: 'triangle' });
  }

  listo(habiaPartida: boolean): void { $('historia').textContent = this.juego.forma !== 'archipielago' ? HISTORIA.cosido : HISTORIA.archipielago; $('jugar').textContent = habiaPartida ? 'Continuar' : 'Jugar'; }

  /** Lo que dice el cartel de arriba, para tocarlo sólo cuando cambia. */
  private mirado = '';
  /** Con la cámara afuera, la mira va donde de verdad se apunta y no en el centro. */
  private apuntar(): void {
    const m = this.juego.render.vista.mira, clave = m ? `translate(${(m[0] * innerWidth / 2).toFixed(1)}px,${(-m[1] * innerHeight / 2).toFixed(1)}px)` : '';
    if (clave === this.mira) return;
    this.mira = clave;
    for (const id of ['mira', 'punto']) { $(id).style.transform = clave; $(id).style.visibility = clave ? '' : 'hidden'; }
  }
  private mira = 'translate(0.0px,0.0px)';
  /** Los cambios se juntan y se dibujan una vez por cuadro. */
  cuadro(): void {
    $('mira').style.setProperty('--p', String(this.juego.picado));
    this.apuntar();
    $('punto').classList.toggle('ataque', !!this.juego.enMira);
    const pista = this.juego.estado === 'juego' && this.juego.aQuien ? `${this.juego.aQuien.rotulo} (clic derecho)` : this.juego.estado === 'juego' ? this.juego.falta : '';
    if ($('pista').textContent !== pista) $('pista').textContent = pista;
    const m = this.juego.estado === 'juego' ? this.juego.mirado : null, clave = m ? `${m.num} ${m.nombre}` : '';
    if (clave !== this.mirado) {
      this.mirado = clave;
      $('mirado').replaceChildren(...(m ? [...(m.num ? [this.icono(m.num)] : []), nodo('span', '', m.nombre)] : []));
    }
    this.seguirVentana();
    if (this.guardar && performance.now() >= this.guardar) this.pendiente = true;
    if (!this.pendiente) return;
    this.pendiente = false;
    this.pintarBarra();
    this.pintarVida();
    this.pintarArmadura();
    this.pintarNivel();
    this.pintarSerenos();
    if (this.juego.estado === 'taller') this.pintarTaller();
  }

  private mostrar(): void {
    const e = this.juego.estado;
    $('menu').classList.toggle('on', e === 'menu');
    if (e !== 'menu') this.configurar(false); else this.pintarMandos();
    $('taller').classList.toggle('on', e === 'taller');
    $('hud').classList.toggle('abierta', e === 'taller' || e === 'mapa' || e === 'guia' || e === 'habilidades' || e === 'deseos' || e === 'ropero' || e === 'repaso');
    $('caido').classList.toggle('on', e === 'caido');
    $('dialogo').classList.toggle('on', e === 'dialogo');
    if (e === 'caido') $('levantarse').focus();
    this.encima = this.agarro = -1;
    this.enLista = 0;
    if (e !== 'taller') { this.juego.inventario?.cerrar(); $('buscar').blur(); }
    this.vista = '';
    const en = e === 'taller' ? this.juego.ventana?.en : undefined;
    this.recetas.deMaquina(en ? this.juego.registro.num(en) : null);
    $('hud').style.display = e === 'menu' ? 'none' : '';
    this.pendiente = true;
  }
  /** Descargar la partida y volver a cargarla desde un archivo. */
  private prepararCopia(): void {
    const { juego } = this, archivo = $('archivo') as HTMLInputElement, confirmar = $('reemplazar'), decir = (t: string) => { $('copia-aviso').textContent = t; };
    let texto = '';
    const olvidar = () => { texto = ''; confirmar.hidden = true; };
    $('descargar').onclick = async () => {
      olvidar();
      let copia: string;
      try { copia = await juego.exportar(); } catch { return decir('No se pudieron leer los otros archipiélagos, así que no se descargó nada.'); }
      const a = document.createElement('a'), f = new Date(), dos = (n: number) => String(n).padStart(2, '0');
      a.href = URL.createObjectURL(new Blob([copia], { type: 'application/json' }));
      a.download = `nubaria-${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}-${dos(f.getHours())}${dos(f.getMinutes())}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      decir(`Descargada como ${a.download}.`);
    };
    $('cargar').onclick = () => archivo.click();
    archivo.onchange = async () => {
      const f = archivo.files?.[0];
      archivo.value = ''; // para poder elegir el mismo otra vez
      olvidar();
      if (!f) return;
      if (f.size > 100e6) return decir('Ese archivo es demasiado grande para ser una partida.');
      try { texto = await f.text(); } catch { return decir('No se pudo leer ese archivo.'); }
      decir(`${f.name} va a reemplazar la partida que tenés ahora.`);
      confirmar.hidden = false;
      confirmar.focus();
    };
    confirmar.onclick = async () => {
      try { await this.conAvance('Abriendo la partida', (a) => juego.importar(texto, a)); this.listo(true); decir('Partida cargada. Apretá Continuar para jugar.'); } catch (e) { decir((e as Error).message); }
      olvidar();
    };
  }
  /** Tapa la pantalla mientras se hace un mundo y muestra cómo va. */
  async conAvance(titulo: string, hacer: (avance: Avance) => Promise<void>): Promise<void> {
    const capa = $('armando'), barra = $('armando-barra'), menu = $('menu');
    $('armando-titulo').textContent = titulo;
    const poner = (parte: number, que: string) => { const k = Math.round(parte * 100); $('armando-que').textContent = que; barra.setAttribute('aria-valuenow', String(k)); (barra.firstElementChild as HTMLElement).style.width = `${k}%`; };
    poner(0, 'Preparando el telar…');
    capa.hidden = false;
    menu.inert = true;
    try { await hacer(({ etapa, parte }) => poner(parte, enPalabras(etapa, parte))); } finally { capa.hidden = true; menu.inert = false; }
  }
  /* ---- Mis mundos ---- */
  private prepararMundos(): void {
    const { juego } = this, panel = $('mis-mundos'), b = $('mundos');
    const abrir = (si: boolean): void => { panel.hidden = !si; b.setAttribute('aria-expanded', String(si)); if (si) void this.listarMundos(); };
    b.onclick = () => abrir(!!panel.hidden);
    $('nuevo').onclick = () => void this.conAvance('Cosiendo los mundos', async (a) => { await juego.nuevo(a); this.listo(true); abrir(false); juego.ir('juego'); }).catch((e: Error) => this.decirMundos(e.message));
  }
  private decirMundos(texto: string): void { $('mundos-aviso').textContent = texto; }
  private async listarMundos(): Promise<void> {
    const { juego } = this, lista = $('lista-mundos');
    this.decirMundos('');
    let otros: Awaited<ReturnType<Juego['otrosMundos']>>;
    try { otros = await juego.otrosMundos(); } catch { lista.replaceChildren(); return this.decirMundos('Este navegador no deja ver los mundos guardados.'); }
    if (!otros.length) return lista.replaceChildren(nodo('li', '', 'Todavía no tenés otros mundos.'));
    lista.replaceChildren(...otros.map(({ partida: p, fecha }) => {
      const nombre = (p.forma ?? 'archipielago') !== 'archipielago' ? 'Mundo Cosido' : 'Archipiélago', cuando = new Date(fecha).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' });
      const ir = nodo('button', '', 'Abrir'), borrar = nodo('button', 'borrar', 'Borrar');
      ir.setAttribute('aria-label', `Abrir ${nombre}, jugado el ${cuando}`);
      borrar.setAttribute('aria-label', `Borrar ${nombre}, jugado el ${cuando}`);
      ir.onclick = () => void this.conAvance('Abriendo tu mundo', async (a) => { await juego.abrir(p.semilla, a); this.listo(true); }).then(() => this.listarMundos()).then(() => this.decirMundos('Listo. Apretá Continuar para jugar.'), (e: Error) => this.decirMundos(e.message));
      let seguro = 0;
      borrar.onclick = async () => {
        if (Date.now() - seguro > 5000) { seguro = Date.now(); borrar.textContent = '¿Borrar para siempre?'; setTimeout(() => { borrar.textContent = 'Borrar'; }, 5000); return; }
        try { await juego.borrarMundo(p.semilla); await this.listarMundos(); } catch { this.decirMundos('No se pudo borrar.'); }
      };
      return nodo('li', '', nodo('span', '', nodo('b', '', nombre), ` jugado el ${cuando}`), ir, borrar);
    }));
  }
  private avisar(texto: string, ms: number): void {
    this.avisos.sumar(texto, ms);
    this.pintarAviso();
    if (this.reloj) return;
    let antes = performance.now();
    this.reloj = window.setInterval(() => {
      const ahora = performance.now();
      this.avisos.pasar(Math.min(1000, ahora - antes), this.juego.estado !== 'juego');
      antes = ahora;
      this.pintarAviso();
      if (this.avisos.vacia) { clearInterval(this.reloj); this.reloj = 0; }
    }, 100);
  }
  private pintarAviso(): void {
    const { actual } = this.avisos, e = $('aviso');
    if (actual && e.textContent !== actual.texto) e.textContent = actual.texto;
    e.classList.toggle('on', !!actual);
  }


  private pintarVida(): void {
    const { vida, max } = this.juego.salud;
    if ($('vida').children.length !== max / 2) $('vida').innerHTML = `<span>${corazon('hueco')}${corazon('lleno')}</span>`.repeat(max / 2);
    [...$('vida').children].forEach((c, i) => {
      const lleno = Math.max(0, Math.min(1, (vida - i * 2) / 2));
      (c.lastElementChild as SVGElement).style.clipPath = `inset(${(1 - lleno) * 100}% 0 0 0)`;
    });
    $('vida').setAttribute('aria-label', `Vida: ${vida / 2} de ${max / 2} corazones`);
    $('hud').classList.toggle('grave', vida <= 3);
  }

  /** La experiencia: una barra hasta el nivel siguiente, con el número al lado. */
  private pintarNivel(): void {
    const { experiencia: e, creativo } = this.juego, n = $('nivel');
    n.hidden = !e.activa || creativo;
    (n.firstElementChild as HTMLElement).style.setProperty('--parte', String(e.parte));
    n.lastElementChild!.textContent = String(e.nivel);
    n.setAttribute('aria-label', `Nivel ${e.nivel}: ${e.puntos} de ${e.pide} puntos para el siguiente`);
  }
  /** Barrita con lo que le queda a algo que se gasta; no se ve mientras está nuevo. */
  private uso(n: number, gasto: number): HTMLElement[] {
    const inv = this.juego.inventario, q = inv.sinFin ? 1 : inv.resto(n, gasto);
    if (!n || q >= 1) return [];
    const e = nodo('em', 'uso');
    e.style.setProperty('--queda', String(q));
    e.style.setProperty('--tono', String(Math.round(q * 115)));
    return [e];
  }
  /** Para leer: cuánto le queda. */
  private restan(n: number, gasto: number): string {
    const inv = this.juego.inventario, t = inv.aguanta(n);
    return t && !inv.sinFin ? `Le quedan ${t - gasto} de ${t} usos.` : '';
  }
  /** Los encantamientos que tiene puestos. */
  private encantos(n: number): string[] { return this.juego.experiencia.mejoradas.get(n)?.encantos ?? []; }

  private pintarArmadura(): void {
    const { defensa } = this.juego.inventario, a = $('armadura');
    a.hidden = !defensa || this.juego.creativo;
    a.lastElementChild!.textContent = String(defensa);
    a.setAttribute('aria-label', `Armadura: ${defensa} puntos`);
  }

  private pintarBarra(): void {
    const { inventario: inv, registro } = this.juego;
    $('barra').replaceChildren(...inv.casillas.slice(0, LUGARES).map((c, i) => {
      const b = registro.bloques[c.num];
      return nodo('div', `item${i === inv.elegido ? ' sel' : ''}${this.encantos(c.num).length ? ' magico' : ''}${b ? '' : ' libre'}`,
        nodo('span', 'n', b?.nombre ?? ''), nodo('span', 'c', this.numero(c)), this.icono(c.num), ...this.uso(c.num, c.gasto));
    }));
    $('notas').replaceChildren(...registro.notas.filter((n) => !this.juego.velado(`nota:${n.id}`)).flatMap((n) => n.renglones(this.juego)).map((n) => nodo('div', n.listo ? 'listo' : '', nodo('b', '', n.titulo), ` ${n.detalle}`)));
    $('metas').replaceChildren(...registro.contadores.filter((c) => c.valor(this.juego) !== '' && !this.juego.velado(`contador:${c.id}`)
      && (!c.discreto || this.aLaVista(`contador:${c.id}`, c.discreto === true ? String(c.valor(this.juego)) : c.discreto(this.juego)))).map((c) => {
      const valor = nodo('b', '', String(c.valor(this.juego)));
      valor.style.color = c.color;
      return nodo('span', '', valor, ` ${c.etiqueta}`);
    }));
  }

  /** ¿Va a la vista, o alcanza con que se asome cuando cambia? */
  private aLaVista(id: string, valor: string): boolean {
    const novedad = this.discretos.ver(id, valor, performance.now());
    return novedad || !!todoALaVista.valor || this.juego.estado !== 'juego' || this.juego.creativo;
  }
  /** Los corazones llenos, la experiencia que no cambia y las teclas que todavía no sirven no piden atención. */
  private pintarSerenos(): void {
    const { salud, experiencia: e, inventario } = this.juego, hud = $('hud').classList, vida = this.aLaVista('vida', `${salud.vida}/${salud.max}/${inventario.defensa}`);
    hud.toggle('serena', !vida && salud.vida >= salud.max);
    hud.toggle('sin-novedad', !this.aLaVista('nivel', `${e.nivel}/${e.puntos}`));
    hud.toggle('misma-mano', !this.aLaVista('mano', `${inventario.elegido}/${inventario.actual}`));
    for (const t of document.querySelectorAll<HTMLElement>('[data-ayuda]')) t.classList.toggle('velada', this.juego.velado(`ayuda:${t.dataset.ayuda}`));
    this.guardar = this.discretos.proximo(performance.now());
  }

  /** La cantidad, si hay más de uno. */
  private numero({ k }: Casilla): string { return k > 1 && !this.juego.inventario.sinFin ? String(k) : ''; }

  private pintarDialogo(d: Dialogo): void {
    const { inventario: inv, registro } = this.juego, antes = $('quien').textContent === d.nombre ? $('tratos').scrollTop : 0;
    $('dialogo').firstElementChild!.classList.toggle('rueda', !!d.rueda);
    $('opciones').style.setProperty('--n', String(d.opciones.length));
    $('quien').textContent = d.nombre;
    $('quien').style.setProperty('--suyo', d.color);
    $('oficio').textContent = d.oficio ?? '';
    $('avance').hidden = !d.avance;
    if (d.avance) {
      ($('avance').firstElementChild as HTMLElement).style.setProperty('--parte', String(d.avance.parte));
      $('avance').lastElementChild!.textContent = d.avance.texto;
    }
    $('dicho').replaceChildren(...d.parrafos.map((t) => nodo('p', '', t)));
    const filas: HTMLElement[] = [], botones: HTMLElement[] = [];
    d.opciones.forEach((o, i) => {
      const b = o.trato ? this.fila(o.trato, o.texto) : nodo('button', '', ...(o.signo ? [nodo('b', '', o.signo)] : []), o.texto, ...(o.apagada ? [nodo('small', '', o.apagada)] : []));
      b.style.setProperty('--i', String(i));
      b.disabled = !!o.apagada;
      b.onclick = () => this.juego.responder(i);
      (o.trato ? filas : botones).push(b);
    });
    for (const t of d.tratos ?? []) {
      const b = this.fila(t);
      b.disabled = true;
      filas.push(b);
    }
    $('tratos').replaceChildren(...filas);
    $('opciones').replaceChildren(...botones);
    $('tratos').hidden = $('encima').hidden = !filas.length;
    $('tratos').scrollTop = antes;
    // Abajo, lo que se lleva encima, para ver con qué se puede pagar.
    const tengo = filas.length ? [...inv.cantidades].filter(([, k]) => k > 0) : [], huecos = Math.max(9, Math.ceil(tengo.length / 9) * 9);
    $('encima').replaceChildren(...(filas.length ? Array.from({ length: huecos }, (_, i) => {
      const t = tengo[i];
      return t ? this.pieza({ id: registro.def(t[0]).id, cantidad: t[1] }) : nodo('span', 'pieza');
    }) : []));
    (d.opciones[0]?.trato ? filas[0] : botones[0])?.focus();
  }
  /** Un intercambio: lo que se pide, la flecha y lo que se recibe. */
  private fila(t: Trato, texto = ''): HTMLButtonElement {
    const nombrar = (ps: Pieza[]) => ps.map((p) => `${p.cantidad} × ${this.nombrePieza(p)}`).join(', ');
    const b = nodo('button', 'trato', nodo('span', 'pide', ...t.pide.map((p) => this.pieza(p))), nodo('span', 'flecha'), nodo('span', 'da', ...t.da.map((p) => this.pieza(p))), nodo('small', '', t.detalle ?? texto));
    b.setAttribute('aria-label', [t.pide.length ? `Das ${nombrar(t.pide)}` : '', t.da.length ? `Recibís ${nombrar(t.da)}` : '', t.detalle ?? texto].filter(Boolean).join('. '));
    return b;
  }
  private nombrePieza(p: Pieza): string { return p.id ? this.juego.registro.def(this.juego.registro.num(p.id)).nombre : p.que ?? ''; }
  private pieza(p: Pieza): HTMLElement {
    const falta = p.hay !== undefined && p.hay < p.cantidad, dibujo = p.id ? this.icono(this.juego.registro.num(p.id)) : nodo('b', '', p.signo ?? '!');
    if (!p.id && p.color) dibujo.style.color = p.color;
    const e = nodo('span', `pieza${falta ? ' falta' : ''}`, dibujo, nodo('span', '', p.hay !== undefined ? `${Math.min(p.hay, p.cantidad)}/${p.cantidad}` : p.cantidad > 1 ? String(p.cantidad) : ''));
    e.title = this.nombrePieza(p);
    return e;
  }

  private icono(n: number): HTMLElement {
    const i = nodo('i');
    if (n) i.style.backgroundImage = `url(${this.juego.render.icono(n)})`;
    return i;
  }

  private pintarTaller(): void {
    // Al redibujar no se pierde el foco: se puede tirar varias veces seguidas con el teclado.
    const foco = (document.activeElement as HTMLElement | null)?.dataset.k;
    this.pintarMochila();
    this.pintarTabla();
    this.pintarEquipo();
    this.pintarLlevado();
    this.recetas.pintar();
    // Devolver el foco no cambia lo que se está apuntando con el mouse.
    const { encima, enLista } = this;
    if (foco) (document.querySelector(`#taller [data-k="${foco}"]:not(:disabled)`) as HTMLElement | null)?.focus();
    Object.assign(this, { encima, enLista });
    this.pintarFicha();
  }

  /** La caja o la máquina abierta: las casillas cuando cambian, y las barras en cada cuadro. */
  private seguirVentana(): void {
    const v = this.juego.ventana, caja = $('ventana');
    if (!v || this.juego.estado !== 'taller' || !v.vive()) return;
    const huecos = v.huecos(), estado = v.estado(), botones = v.botones?.() ?? [], vista = JSON.stringify([v.titulo, estado, huecos, botones]);
    if (vista !== this.vista) { this.vista = vista; this.pintarVentana(huecos, estado, botones, !!v.avance, !!v.fuego); }
    if (v.avance) caja.style.setProperty('--avance', String(v.avance()));
    if (v.fuego) caja.style.setProperty('--fuego', String(v.fuego()));
  }
  private pintarVentana(huecos: Hueco[], estado: string, botones: Boton[], trabaja: boolean, arde: boolean): void {
    const caja = $('ventana'), { registro } = this.juego, NOMBRES = { guarda: 'Caja', entra: 'Entra', fuego: 'Fuego', sale: 'Sale' };
    const foco = caja.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined, abajo = caja.querySelector('.guarda')?.scrollTop ?? 0;
    const grupo = (clase: Hueco['clase']) => nodo('div', clase, ...huecos.flatMap((c, i) => {
      if (c.clase !== clase) return [];
      const e = nodo('button', `casilla${this.encantos(c.num).length ? ' magico' : ''}`, this.icono(c.num || (c.pide ?? 0)), nodo('span', '', c.de ? `${c.k}/${c.de}` : c.k > 1 ? String(c.k) : ''));
      if (c.de) e.classList.add(c.k < c.de ? 'pedida' : 'cumplida');
      if (!c.num && c.pide) e.classList.add('sombra');
      if (c.que) e.title = c.que;
      e.dataset.c = String(AFUERA + i);
      e.dataset.k = `c${AFUERA + i}`;
      e.setAttribute('aria-label', `${c.que ?? NOMBRES[clase]}: ${c.num ? `${registro.def(c.num).nombre}${c.de ? `, ${c.k} de ${c.de}` : c.k > 1 ? `, ${c.k}` : ''}` : c.pide ? `falta ${registro.def(c.pide).nombre.toLowerCase()}` : 'vacío'}`);
      return [e];
    }));
    const hay = (clase: Hueco['clase']) => huecos.some((c) => c.clase === clase);
    caja.replaceChildren(...(trabaja
      ? [nodo('div', 'maquina', ...(hay('entra') ? [nodo('div', 'bocas', grupo('entra'), ...(hay('fuego') ? [...(arde ? [nodo('span', 'llama')] : []), grupo('fuego')] : []))] : []), nodo('span', 'flecha'), grupo('sale'))]
      : [grupo('guarda')]), nodo('p', '', estado));
    if (botones.length) {
      const fila = nodo('div', 'botones', ...botones.map((b, i) => {
        const e = nodo('button', '', b.texto);
        e.disabled = b.puede === false;
        e.dataset.k = `vb${i}`;
        if (b.elegido !== undefined) e.setAttribute('aria-pressed', String(b.elegido));
        // Al apretar, no al soltar: en el medio la ventana puede redibujarse. Con el teclado llega como clic.
        e.onmousedown = (x) => { if (!x.button) b.hacer(); };
        e.onclick = (x) => { if (!x.detail) b.hacer(); };
        return e;
      }));
      // Las solapas van arriba; lo que hace algo, abajo de las casillas.
      if (botones.some((b) => b.elegido !== undefined)) caja.prepend(fila); else caja.lastElementChild!.before(fila);
    }
    const guarda = caja.querySelector('.guarda');
    if (guarda) guarda.scrollTop = abajo;
    if (foco) { const { encima, enLista } = this; (caja.querySelector(`[data-k="${foco}"]`) as HTMLElement | null)?.focus(); Object.assign(this, { encima, enLista }); }
    this.pintarFicha();
  }

  /** La tabla de crafteo y lo que sale de ella. */
  private pintarTabla(): void {
    const { inventario: inv, registro } = this.juego, { ancho } = inv, r = inv.hace, da = r && registro.def(registro.num(r.da));
    $('nombre-taller').textContent = this.juego.ventana?.titulo ?? (ancho === LADO ? 'Mesa de trabajo' : 'Mochila');
    $('arriba').hidden = !!this.juego.ventana;
    $('ventana').hidden = !this.juego.ventana;
    $('tabla').style.setProperty('--ancho', String(ancho));
    $('tabla').replaceChildren(...inv.tabla.flatMap((c, i) => {
      const x = i % LADO, y = Math.floor(i / LADO);
      if (x >= ancho || y >= ancho) return [];
      const e = nodo('button', 'casilla', this.icono(c.num), nodo('span', '', this.numero(c)), ...this.uso(c.num, c.gasto));
      e.dataset.c = String(CASILLAS + i);
      e.dataset.k = `c${CASILLAS + i}`;
      e.setAttribute('aria-label', `Tabla, renglón ${y + 1}, lugar ${x + 1}: ${c.num ? `${registro.def(c.num).nombre}${c.k > 1 ? `, ${c.k}` : ''}` : 'vacío'}`);
      return [e];
    }));
    const h = nodo('button', 'casilla', this.icono(da?.num ?? 0), nodo('span', '', r && r.cantidad > 1 ? String(r.cantidad) : ''));
    h.dataset.hecho = h.dataset.k = 'hecho';
    if (da) h.dataset.ver = String(da.num);
    h.setAttribute('aria-label', da ? `Retirar ${da.nombre}` : 'Acá sale lo que se arma en la tabla');
    h.title = da ? `${da.nombre}. Shift + clic: hacer todo lo que se pueda` : '';
    $('hecho').replaceChildren(h);
  }

  private pintarMochila(): void {
    const { inventario: inv, registro } = this.juego;
    const casilla = (i: number) => {
      const c = inv.casillas[i]!, b = registro.bloques[c.num];
      const e = nodo('button', `casilla${i === inv.elegido ? ' sel' : ''}${this.encantos(c.num).length ? ' magico' : ''}`, ...(i < LUGARES ? [nodo('small', '', String(i + 1))] : []), this.icono(c.num), nodo('span', '', this.numero(c)), ...this.uso(c.num, c.gasto));
      e.dataset.c = String(i);
      e.dataset.k = `c${i}`;
      e.setAttribute('aria-label', `${i < LUGARES ? `Barra, lugar ${i + 1}` : `Mochila, lugar ${i - LUGARES + 1}`}: ${b ? `${b.nombre}${c.k > 1 && !inv.sinFin ? `, ${c.k}` : ''}` : 'vacío'}`);
      return e;
    };
    $('mochila').replaceChildren(...Array.from({ length: CASILLAS - LUGARES }, (_, i) => casilla(i + LUGARES)));
    $('ranuras').replaceChildren(...Array.from({ length: LUGARES }, (_, i) => casilla(i)));
    const espera = inv.espera.reduce((s, c) => s + c.k, 0);
    $('espera').hidden = !espera;
    $('espera').textContent = `${espera} cosas de antes todavía no entran: ${[...new Set(inv.espera.map((c) => registro.def(c.num).nombre))].join(', ').toLowerCase()}. Pasan solas a la mochila cuando hacés lugar.`;
  }

  /** Lo puesto: un clic lo levanta, y con algo en el mouse lo pone. */
  private pintarEquipo(): void {
    const { inventario: inv, registro } = this.juego;
    $('equipo').replaceChildren(...CUERPO.map((lugar, i) => {
      const n = inv.puesto[i]!, gasto = inv.gastoPuesto[i]!, b = registro.bloques[n], e = nodo('button', `casilla cuerpo${b ? '' : ' hueca'}`, ...(b ? [this.icono(n), ...this.uso(n, gasto)] : [nodo('small', '', LUGARES_CUERPO[lugar])]));
      e.dataset.k = `e${i}`;
      e.title = b ? `${b.nombre}. ${this.restan(n, gasto)}` : `${LUGARES_CUERPO[lugar]}: nada puesto`;
      e.setAttribute('aria-label', b ? `${LUGARES_CUERPO[lugar]}: ${e.title}` : e.title);
      e.onclick = (v) => { if (v.shiftKey) inv.desvestir(i); else inv.clicPuesto(i); };
      return e;
    }), nodo('p', '', inv.defensa ? `Atajás el ${Math.min(80, inv.defensa * 4)} % de cada golpe` : 'Sin armadura'));
  }

  /** Lo que va pegado al mouse. */
  private pintarLlevado(): void {
    const { mano } = this.juego.inventario;
    $('llevado').hidden = !mano.num;
    $('llevado').replaceChildren(...(mano.num ? [this.icono(mano.num), nodo('span', '', this.numero(mano)), ...this.uso(mano.num, mano.gasto)] : []));
  }

  /** Qué es lo que se está apuntando. */
  private pintarFicha(): void {
    const { inventario: inv, registro } = this.juego, c = inv.mano.num ? inv.mano : this.encima >= 0 ? this.cosa(this.encima) : { num: this.enLista, k: 1, gasto: 0 }, n = c.num;
    if (!n) return $('ficha').replaceChildren(nodo('p', '', `Apuntá a algo para ver qué es.${inv.sinFin ? ' En la lista, clic para agarrarlo y clic derecho para ver su receta.' : ''}`));
    const b = registro.def(n);
    $('ficha').replaceChildren(this.icono(n), nodo('div', '', nodo('b', '', b.nombre), nodo('p', '', [this.encantos(n).length ? `✦ ${this.encantos(n).join(', ')}.` : '', this.restan(n, c.gasto), b.detalle ? `${b.detalle}.` : '', 'R: cómo se hace. U: para qué sirve.'].filter(Boolean).join(' '))));
  }
}
