import type { Ajuste } from '../motor/ajustes';
import type { Juego } from '../motor/juego';
import { activarSonido, aplicarVolumen, sonar, volumenGeneral } from '../motor/sonido';
import { ACCIONES, type Accion } from '../motor/teclas';
import type { Bloque, Dialogo } from '../motor/tipos';

/** Corazón de Nubaria: asimétrico, como una brasa, y se vacía de arriba hacia abajo. */
const CORAZON = 'M15 28C6 22 2 16.5 2 10.5 2 5.6 5.4 2.5 9.2 2.5c3 0 5 1.7 6.2 4.3C16.8 3.6 19 1.5 22.2 1.5c3.6 0 5.8 3 5.8 7.4C28 16.5 22 22.5 15 28Z';
const corazon = (clase: string) => `<svg class="${clase}" viewBox="0 0 30 30"><path d="${CORAZON}"/></svg>`;

const $ = (id: string) => document.getElementById(id)!;
const CLASES = ['Herramientas', 'Bloques', 'Comida y semillas', 'Materiales'] as const;
const clase = (b: Bloque): (typeof CLASES)[number] => (b.herramienta ? 'Herramientas' : b.enMano ? 'Comida y semillas' : b.colocable ? 'Bloques' : 'Materiales');
/** Lo que se arrastra: un número de bloque y, si salió de la barra, de qué lugar. */
type Arrastre = { num: number; lugar: number | null };

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}

/** Todo lo que es HTML. Escucha eventos del juego y nunca cambia reglas. */
export class Interfaz {
  private reloj = 0;
  private confirmar = 0;
  private pendiente = true;
  /** Lo elegido en la mochila, lo que está bajo el mouse y lo que se está arrastrando. */
  private ficha = 0;
  private encima = 0;
  private arrastre: Arrastre | null = null;

  constructor(private juego: Juego) {
    const { eventos } = juego;
    eventos.on('inventario', () => { this.pendiente = true; });
    eventos.on('contadores', () => { this.pendiente = true; });
    eventos.on('bloque:poner', () => { this.pendiente = true; });
    eventos.on('mundo:listo', () => { this.pendiente = true; });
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
    $('nuevo').onclick = () => this.nuevo();
    this.prepararCopia();
    const pantalla = $('pantalla'), nombrar = () => { pantalla.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; };
    pantalla.onclick = () => void juego.entrada.pantallaCompleta();
    document.addEventListener('fullscreenchange', nombrar);
    nombrar();
    const { cuerpo } = juego.render, balanceo = $('balanceo');
    const rotulo = () => { balanceo.textContent = `Balanceo de cámara: ${cuerpo.activo ? 'sí' : 'no'}`; };
    balanceo.onclick = () => { cuerpo.activar(!cuerpo.activo); rotulo(); };
    rotulo();
    const graficos = $('graficos'), decir = () => { graficos.textContent = `Gráficos: ${juego.render.calidad === 'alta' ? 'altos' : 'livianos'}`; };
    graficos.onclick = () => { juego.render.elegirCalidad(juego.render.calidad === 'alta' ? 'liviana' : 'alta'); decir(); };
    decir();
    this.deslizador('sensibilidad', juego.entrada.sensibilidad, ' %');
    this.deslizador('fov', juego.render.vision, '°');
    this.deslizador('volumen', volumenGeneral, ' %', aplicarVolumen);
    const { entrada } = juego;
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
    $('configurar').onclick = () => this.configurar(!!$('ajustes').hidden);
    addEventListener('keydown', (e) => this.atajo(e));
    // Soltar algo fuera del panel lo tira al mundo.
    const fuera = $('taller');
    fuera.ondragover = (e) => { if (e.target === fuera) e.preventDefault(); fuera.classList.toggle('tirando', e.target === fuera); };
    fuera.ondrop = (e) => { if (e.target === fuera && this.arrastre) juego.tirar(true, this.arrastre.num); fuera.classList.remove('tirando'); };
    $('mochila').ondragover = (e) => { if (this.arrastre?.lugar != null) e.preventDefault(); };
    $('mochila').ondrop = () => { if (this.arrastre?.lugar != null) juego.inventario.despejar(this.arrastre.lugar); };
    $('cerrar').onclick = () => juego.ir('juego');
    this.mostrar();
  }

  /** Muestra la configuración en lugar de los controles. */
  private configurar(si: boolean): void {
    $('ajustes').hidden = !si;
    $('controles').hidden = si;
    $('configurar').setAttribute('aria-expanded', String(si));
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

  /** Con la mochila abierta: los números ponen en la barra y la tecla de tirar tira. */
  private atajo(e: KeyboardEvent): void {
    if (this.juego.estado !== 'taller' || e.repeat) return;
    const n = this.encima || this.ficha, digito = /^Digit([1-9])$/.exec(e.code), { inventario: inv, registro } = this.juego;
    if (!n || !inv.cuenta(n)) return;
    if (digito && registro.def(n).colocable) inv.poner(Number(digito[1]) - 1, n);
    if (this.juego.entrada.mapa.accion(e.code) === 'tirar') this.juego.entrada.tirar(n);
  }

  listo(habiaPartida: boolean): void { $('jugar').textContent = habiaPartida ? 'Continuar' : 'Jugar'; }

  /** Los cambios se juntan y se dibujan una vez por cuadro. */
  cuadro(): void {
    $('mira').style.setProperty('--p', String(this.juego.picado));
    $('punto').classList.toggle('ataque', !!this.juego.enMira);
    const pista = this.juego.estado === 'juego' && this.juego.aQuien ? `${this.juego.aQuien.rotulo} (clic derecho)` : '';
    if ($('pista').textContent !== pista) $('pista').textContent = pista;
    if (!this.pendiente) return;
    this.pendiente = false;
    this.pintarBarra();
    this.pintarVida();
    if (this.juego.estado === 'taller') this.pintarTaller();
  }

  private mostrar(): void {
    const e = this.juego.estado;
    $('menu').classList.toggle('on', e === 'menu');
    if (e !== 'menu') this.configurar(false);
    $('taller').classList.toggle('on', e === 'taller');
    $('hud').classList.toggle('abierta', e === 'taller');
    $('caido').classList.toggle('on', e === 'caido');
    $('dialogo').classList.toggle('on', e === 'dialogo');
    if (e === 'caido') $('levantarse').focus();
    this.encima = 0;
    this.arrastre = null;
    $('taller').classList.remove('tirando');
    $('hud').style.display = e === 'menu' ? 'none' : '';
    this.pendiente = true;
  }
  /** Descargar la partida y volver a cargarla desde un archivo. */
  private prepararCopia(): void {
    const { juego } = this, archivo = $('archivo') as HTMLInputElement, confirmar = $('reemplazar'), decir = (t: string) => { $('copia-aviso').textContent = t; };
    let texto = '';
    const olvidar = () => { texto = ''; confirmar.hidden = true; };
    $('descargar').onclick = () => {
      olvidar();
      const a = document.createElement('a'), f = new Date(), dos = (n: number) => String(n).padStart(2, '0');
      a.href = URL.createObjectURL(new Blob([juego.exportar()], { type: 'application/json' }));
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
      if (f.size > 30e6) return decir('Ese archivo es demasiado grande para ser una partida.');
      try { texto = await f.text(); } catch { return decir('No se pudo leer ese archivo.'); }
      decir(`${f.name} va a reemplazar la partida que tenés ahora.`);
      confirmar.hidden = false;
      confirmar.focus();
    };
    confirmar.onclick = () => {
      try { juego.importar(texto); this.listo(true); decir('Partida cargada. Apretá Continuar para jugar.'); } catch (e) { decir((e as Error).message); }
      olvidar();
    };
  }
  private nuevo(): void {
    const b = $('nuevo');
    if (Date.now() - this.confirmar < 4000) {
      this.confirmar = 0;
      b.textContent = 'Mundo nuevo';
      this.juego.nuevo();
      this.juego.ir('juego');
      return;
    }
    this.confirmar = Date.now();
    b.textContent = '¿Borrar el actual?';
    setTimeout(() => { b.textContent = 'Mundo nuevo'; }, 4000);
  }
  private avisar(texto: string, ms: number): void {
    $('aviso').textContent = texto;
    $('aviso').classList.add('on');
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => $('aviso').classList.remove('on'), ms);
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

  private pintarBarra(): void {
    const { inventario: inv, registro } = this.juego;
    $('barra').replaceChildren(...inv.barra.map((n, i) => {
      const b = registro.bloques[n], cant = n ? inv.cuenta(n) : 0, color = this.icono(n);
      return nodo('div', `item${i === inv.elegido ? ' sel' : ''}${b ? (cant ? '' : ' vacio') : ' libre'}`,
        nodo('span', 'n', b?.nombre ?? 'Vacío'), nodo('span', 'c', b && (!b.herramienta || cant > 1) ? String(cant) : ''), color);
    }));
    $('notas').replaceChildren(...registro.notas.flatMap((n) => n.renglones(this.juego)).map((n) => nodo('div', n.listo ? 'listo' : '', nodo('b', '', n.titulo), ` ${n.detalle}`)));
    $('metas').replaceChildren(...registro.contadores.filter((c) => c.valor(this.juego) !== '').map((c) => {
      const valor = nodo('b', '', String(c.valor(this.juego)));
      valor.style.color = c.color;
      return nodo('span', '', valor, ` ${c.etiqueta}`);
    }));
  }

  private pintarDialogo(d: Dialogo): void {
    $('quien').textContent = d.nombre;
    $('quien').style.color = d.color;
    $('dicho').replaceChildren(...d.parrafos.map((t) => nodo('p', '', t)));
    $('opciones').replaceChildren(...d.opciones.map((o, i) => {
      const b = nodo('button', '', o.texto);
      b.onclick = () => this.juego.responder(i);
      return b;
    }));
    ($('opciones').firstElementChild as HTMLElement | null)?.focus();
  }

  private icono(n: number): HTMLElement {
    const i = nodo('i');
    if (n) i.style.backgroundImage = `url(${this.juego.render.icono(n)})`;
    return i;
  }

  private pintarTaller(): void {
    // Al redibujar no se pierde el foco: se puede tirar varias veces seguidas con el teclado.
    const foco = (document.activeElement as HTMLElement | null)?.dataset.k;
    this.pintarRecetas();
    this.pintarMochila();
    this.pintarRanuras();
    this.pintarFicha();
    if (foco) (document.querySelector(`#taller [data-k="${foco}"]:not(:disabled)`) as HTMLElement | null)?.focus();
  }

  private pintarRecetas(): void {
    const { inventario: inv, registro } = this.juego, def = (id: string) => registro.def(registro.num(id));
    $('recetas').replaceChildren(...[...registro.recetas].sort((a, b) => Number(inv.alcanza(b)) - Number(inv.alcanza(a))).map((r) => {
      const pide = Object.entries(r.pide).map(([id, k]) => {
        const p = nodo('span', inv.cuentaDe(id) >= k ? 'si' : 'no', this.icono(registro.num(id)), `${Math.min(inv.cuentaDe(id), 999)}/${k}`);
        p.title = def(id).nombre;
        p.setAttribute('aria-label', `${def(id).nombre}: tenés ${inv.cuentaDe(id)} de ${k}`);
        return p;
      });
      const da = def(r.da), e = nodo('button', 'rec', this.icono(da.num),
        nodo('span', 'que', nodo('b', '', `${da.nombre}${da.herramienta || r.cantidad === 1 ? '' : ` ×${r.cantidad}`}`), nodo('small', '', da.detalle ?? '')),
        nodo('span', 'pide', ...(inv.yaTiene(r) ? ['Ya la tenés'] : pide)));
      e.dataset.k = `r${registro.recetas.indexOf(r)}`;
      e.disabled = !inv.alcanza(r);
      e.onclick = () => { if (inv.fabricar(r)) sonar({ tono: 520, dura: 0.12, onda: 'triangle' }); };
      return e;
    }));
  }

  private pintarMochila(): void {
    const { inventario: inv, registro } = this.juego, tengo = [...inv.cantidades].filter(([, k]) => k > 0).map(([n, k]) => ({ b: registro.def(n), k }));
    if (!inv.cuenta(this.ficha)) this.ficha = tengo.find(({ b }) => b.num === inv.actual)?.b.num ?? tengo[0]?.b.num ?? 0;
    $('mochila').replaceChildren(...(tengo.length ? CLASES.flatMap((c) => {
      const suyos = tengo.filter(({ b }) => clase(b) === c).sort((a, b) => a.b.num - b.b.num);
      if (!suyos.length) return [];
      return [nodo('h3', '', c), nodo('div', 'grilla', ...suyos.map(({ b, k }) => {
        const e = nodo('button', `casilla${b.num === this.ficha ? ' sel' : ''}`, this.icono(b.num), nodo('span', '', b.herramienta && k === 1 ? '' : String(k)));
        e.dataset.k = `m${b.num}`;
        e.title = b.nombre;
        e.setAttribute('aria-label', `${b.nombre}, ${k}`);
        e.setAttribute('aria-pressed', String(b.num === this.ficha));
        e.onclick = () => { this.ficha = b.num; this.pendiente = true; };
        e.ondblclick = () => { if (b.colocable) inv.asignar(b.num); };
        this.arrastrable(e, b.num, null);
        return e;
      }))];
    }) : [nodo('p', '', 'Todavía no juntaste nada. Mantené el clic izquierdo sobre un bloque para picarlo.')]));
  }

  private pintarRanuras(): void {
    const { inventario: inv, registro } = this.juego;
    $('ranuras').replaceChildren(...inv.barra.map((n, i) => {
      const b = registro.bloques[n], cant = n ? inv.cuenta(n) : 0;
      const e = nodo('button', `casilla${i === inv.elegido ? ' sel' : ''}${b && !cant ? ' vacio' : ''}`, nodo('small', '', String(i + 1)), this.icono(n), nodo('span', '', b && (!b.herramienta || cant > 1) ? String(cant) : ''));
      e.dataset.k = `b${i}`;
      e.title = b?.nombre ?? 'Vacío';
      e.setAttribute('aria-label', `Lugar ${i + 1} de la barra: ${b?.nombre ?? 'vacío'}`);
      e.onclick = () => { if (cant) this.ficha = n; inv.elegir(i); };
      e.ondragover = (v) => { v.preventDefault(); e.classList.add('recibe'); };
      e.ondragleave = () => e.classList.remove('recibe');
      e.ondrop = () => { const a = this.arrastre; if (a && registro.def(a.num).colocable) inv.poner(i, a.num); else if (a) this.juego.avisar('Ese material no se coloca: se usa para fabricar.'); };
      if (cant) this.arrastrable(e, n, i);
      return e;
    }));
  }

  private arrastrable(e: HTMLElement, num: number, lugar: number | null): void {
    e.draggable = true;
    e.onmouseenter = () => { this.encima = num; };
    e.onmouseleave = () => { this.encima = 0; };
    e.ondragstart = (v) => { this.arrastre = { num, lugar }; v.dataTransfer?.setData('text/plain', String(num)); };
    e.ondragend = () => { this.arrastre = null; $('taller').classList.remove('tirando'); this.pendiente = true; };
  }

  private pintarFicha(): void {
    const { inventario: inv, registro } = this.juego, n = this.ficha, cant = inv.cuenta(n);
    if (!cant) return $('ficha').replaceChildren();
    const b = registro.def(n), lugar = inv.barra.indexOf(n), boton = (k: string, texto: string, accion: () => void) => {
      const e = nodo('button', '', texto);
      e.dataset.k = k;
      e.onclick = accion;
      return e;
    };
    const usos = registro.recetas.filter((r) => b.id in r.pide).map((r) => registro.def(registro.num(r.da)).nombre);
    $('ficha').replaceChildren(this.icono(n), nodo('div', '', nodo('b', '', b.nombre), nodo('p', '', [b.detalle ? `${b.detalle}.` : '', usos.length ? `Con esto se hace: ${[...new Set(usos)].join(', ').toLowerCase()}.` : ''].filter(Boolean).join(' '))),
      nodo('div', 'acciones',
        ...(!b.colocable ? [] : [lugar >= 0 ? boton('f-barra', 'Sacar de la barra', () => inv.despejar(lugar)) : boton('f-barra', 'Poner en la barra', () => { const libre = inv.barra.indexOf(0); inv.poner(libre >= 0 ? libre : inv.elegido, n); })]),
        boton('f-una', cant > 1 ? 'Tirar 1' : 'Tirar', () => this.juego.tirar(false, n)),
        ...(cant > 1 ? [boton('f-todo', `Tirar ${cant}`, () => this.juego.tirar(true, n))] : [])));
  }
}
