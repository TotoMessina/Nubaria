import type { Ajuste } from '../motor/ajustes';
import type { Juego } from '../motor/juego';
import { activarSonido, aplicarVolumen, sonar, volumenGeneral } from '../motor/sonido';
import { ACCIONES, type Accion } from '../motor/teclas';
import type { Bloque, Dialogo, Pieza, Trato } from '../motor/tipos';

/** Corazón de cuadraditos. Se vacía de arriba hacia abajo. */
const CORAZON = 'M5 3H13V7H17V3H25V7H29V15H25V19H21V23H17V27H13V23H9V19H5V15H1V7H5Z';
const corazon = (clase: string) => `<svg class="${clase}" viewBox="0 0 30 30"><path class="forma" d="${CORAZON}"/>${clase === 'lleno' ? '<path class="brillo" d="M5 7H9V11H5Z"/>' : ''}</svg>`;

const $ = (id: string) => document.getElementById(id)!;
const CLASES = ['Herramientas', 'Bloques', 'Comida y semillas', 'Materiales'] as const;
const clase = (b: Bloque): (typeof CLASES)[number] => (b.herramienta || b.utensilio ? 'Herramientas' : b.enMano ? 'Comida y semillas' : b.colocable ? 'Bloques' : 'Materiales');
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
    const modo = () => {
      $('creativo').textContent = juego.creativo ? 'Volver a tu partida' : 'Modo creativo';
      $('historia').hidden = juego.creativo;
      $('modo-aviso').hidden = !juego.creativo;
      $('hud').classList.toggle('creativo', juego.creativo);
      this.pintarMandos();
    };
    $('creativo').onclick = () => { if (juego.cambiarModo()) this.listo(true); modo(); };
    modo();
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
    this.prepararPestanas();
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
    if (e !== 'menu') this.configurar(false); else this.pintarMandos();
    $('taller').classList.toggle('on', e === 'taller');
    $('hud').classList.toggle('abierta', e === 'taller' || e === 'mapa');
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

  /** En modo creativo no hay nada que contar. */
  private cantidad(k: number): string { return this.juego.inventario.sinFin ? '' : String(k); }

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
        nodo('span', 'n', b?.nombre ?? 'Vacío'), nodo('span', 'c', b && (!b.herramienta || cant > 1) ? this.cantidad(cant) : ''), color);
    }));
    $('notas').replaceChildren(...registro.notas.flatMap((n) => n.renglones(this.juego)).map((n) => nodo('div', n.listo ? 'listo' : '', nodo('b', '', n.titulo), ` ${n.detalle}`)));
    $('metas').replaceChildren(...registro.contadores.filter((c) => c.valor(this.juego) !== '').map((c) => {
      const valor = nodo('b', '', String(c.valor(this.juego)));
      valor.style.color = c.color;
      return nodo('span', '', valor, ` ${c.etiqueta}`);
    }));
  }

  private pintarDialogo(d: Dialogo): void {
    const { inventario: inv, registro } = this.juego, antes = $('quien').textContent === d.nombre ? $('tratos').scrollTop : 0;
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
      const b = o.trato ? this.fila(o.trato, o.texto) : nodo('button', '', o.texto);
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
        const e = nodo('button', `casilla${b.num === this.ficha ? ' sel' : ''}`, this.icono(b.num), nodo('span', '', b.herramienta && k === 1 ? '' : this.cantidad(k)));
        e.dataset.k = `m${b.num}`;
        e.title = b.nombre;
        e.setAttribute('aria-label', inv.sinFin ? b.nombre : `${b.nombre}, ${k}`);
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
      const e = nodo('button', `casilla${i === inv.elegido ? ' sel' : ''}${b && !cant ? ' vacio' : ''}`, nodo('small', '', String(i + 1)), this.icono(n), nodo('span', '', b && (!b.herramienta || cant > 1) ? this.cantidad(cant) : ''));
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
        boton('f-una', cant > 1 && !inv.sinFin ? 'Tirar 1' : 'Tirar', () => this.juego.tirar(false, n)),
        ...(cant > 1 && !inv.sinFin ? [boton('f-todo', `Tirar ${cant}`, () => this.juego.tirar(true, n))] : [])));
  }
}
