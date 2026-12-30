import type { Juego } from '../../motor/juego';
import { ANCHO, CENTRO, DESDE, HASTA } from '../../motor/mundo';
import type { Ficha, Lugar } from '../../motor/tipos';
import { COLORES, DIBUJOS, idMarca, LARGO_NOMBRE, MAX_MARCAS, metros, punto, rumboA, type Bitacora } from './bitacora';
import { diario } from './diario';
import './diario.css';
import { buscar, esMenor, grupoDe } from './importancia';
import { signo } from './signos';
import { pintar } from './terreno';

interface Datos { bitacora: Bitacora; fichas: readonly Ficha[]; lugares: Lugar[] }
/** Puntos de pantalla por bloque: de lejos, de cerca y al abrir. */
const LEJOS = 0.45, CERCA = 10, AL_ABRIR = 3.2;
/** En la vista de detalles, por debajo de este acercamiento los dibujos se achican para no taparse. */
const CHICOS = 2;
/** Puntos que puede moverse el mouse para que siga siendo un clic. */
const TEMBLOR = 4;
/** Desde cuántos puntos por bloque se escribe el nombre de las tierras enormes, y el de las islas grandes. */
const NOMBRES = 0.9, NOMBRES_CHICOS = 2.4;

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
const boton = (texto: string, accion: () => void, clase = ''): HTMLButtonElement => { const b = nodo('button', clase, texto); b.type = 'button'; b.onclick = accion; return b; };

/** La ventana con el mapa y el cuaderno. */
export class Pantalla {
  private lienzo = nodo('canvas');
  private signos = nodo('div', 'signos');
  private vista = nodo('div', 'vista', this.lienzo, this.signos);
  private elegido = nodo('div', 'elegido');
  private lista = nodo('div', 'lista');
  private avance = nodo('p', 'avance');
  private titulo = nodo('h3');
  private busca = nodo('input', 'busca');
  private grupos = nodo('div', 'grupos');
  private vistas: HTMLButtonElement[];
  /** La vista especial: lo menor adelante y lo importante de fondo. */
  private detalles = false;
  /** Grupos de lugares menores que se eligió no ver. */
  private apagados = new Set<string>();
  private capitulos = nodo('div', 'capitulos');
  private pagina = nodo('div', 'pagina');
  private curso = nodo('div', 'capitulos');
  private logros = nodo('div', 'pagina');
  private solapas: HTMLButtonElement[];
  private hojas: HTMLElement[];
  private raiz: HTMLElement;
  private suelo = document.createElement('canvas');
  private centro: [x: number, z: number] = [CENTRO, CENTRO];
  private zoom = AL_ABRIR;
  /** Id del lugar elegido, o un punto cualquiera del mapa. */
  private sel: string | [x: number, z: number] | null = null;
  private ficha: string | null = null;
  private d!: Datos;

  constructor(private j: Juego, private leer: () => Datos) {
    this.suelo.width = this.suelo.height = ANCHO;
    const zoom = nodo('div', 'zoom', boton('+', () => this.acercar(1.5)), boton('−', () => this.acercar(1 / 1.5)), boton('Dónde estoy', () => this.irAMi()));
    zoom.children[0]!.setAttribute('aria-label', 'Acercar');
    zoom.children[1]!.setAttribute('aria-label', 'Alejar');
    this.vistas = ['Principal', 'Detalles'].map((t, i) => boton(t, () => { this.detalles = !!i; this.refrescar(); }));
    this.vistas[1]!.title = 'Cuevas, ruinas, animales, gente, comercios y refugios';
    const vistas = nodo('div', 'vistas', ...this.vistas);
    vistas.setAttribute('role', 'group');
    vistas.setAttribute('aria-label', 'Vista del mapa');
    this.busca.type = 'search';
    this.busca.placeholder = 'Buscar un lugar importante…';
    this.busca.autocomplete = 'off';
    this.busca.spellcheck = false;
    this.busca.setAttribute('aria-label', 'Buscar un lugar importante');
    this.busca.oninput = () => this.pintarLista();
    this.busca.onkeydown = (e) => {
      // Escape primero borra lo escrito; con el campo vacío, cierra el mapa.
      if (e.key === 'Escape' && this.busca.value) { e.preventDefault(); e.stopPropagation(); this.busca.value = ''; this.pintarLista(); }
      if (e.key === 'Enter' && this.busca.value.trim()) this.lista.querySelector('button')?.click();
    };
    this.vista.append(nodo('b', 'norte', 'N'), vistas, zoom);
    this.hojas = [
      nodo('div', 'hoja-mapa', this.vista, nodo('section', '', this.elegido, this.avance, this.titulo, this.busca, this.grupos, this.lista)),
      nodo('div', 'hoja-cuaderno', this.capitulos, this.pagina),
      nodo('div', 'hoja-cuaderno hoja-diario', this.curso, this.logros),
    ];
    this.solapas = ['Mapa', 'Cuaderno', 'Misiones'].map((t, i) => { const b = boton(t, () => this.abrir(i)); b.setAttribute('role', 'tab'); b.id = `solapa-${i}`; return b; });
    this.solapas.forEach((s, i) => { s.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const n = diario.leer ? 3 : 2, k = (i + (e.key === 'ArrowLeft' ? n - 1 : 1)) % n; this.abrir(k); this.solapas[k]!.focus(); } }; });
    this.hojas.forEach((h, i) => { h.id = `hoja-${i}`; h.setAttribute('role', 'tabpanel'); h.setAttribute('aria-labelledby', `solapa-${i}`); this.solapas[i]!.setAttribute('aria-controls', h.id); });
    const cerrar = boton('×', () => j.ir('juego'), 'cerrar'), solapas = nodo('div', 'solapas', ...this.solapas);
    cerrar.setAttribute('aria-label', 'Cerrar');
    solapas.setAttribute('role', 'tablist');
    const panel = nodo('div', 'panel', solapas, cerrar, ...this.hojas);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Mapa, cuaderno y misiones');
    this.raiz = nodo('div', 'capa', panel);
    this.raiz.id = 'carta';
    document.body.append(this.raiz);
    this.arrastrar();
    addEventListener('resize', () => { if (j.estado === 'mapa') this.dibujar(); });
    j.eventos.on('estado', (e) => {
      this.raiz.classList.toggle('on', e === 'mapa');
      if (e !== 'mapa') return;
      this.d = leer();
      if (this.imagen.width !== ANCHO) { this.imagen = new ImageData(ANCHO, ANCHO); this.suelo.width = this.suelo.height = ANCHO; }
      pintar(j.mundo, j.registro, this.d.bitacora, this.imagen.data);
      this.suelo.getContext('2d')!.putImageData(this.imagen, 0, 0);
      this.sel = null;
      this.busca.value = '';
      this.solapas[2]!.hidden = !diario.leer;
      this.centro = [j.jugador.pos[0], j.jugador.pos[2]];
      this.abrir(this.abierta);
      this.solapas[this.abierta]!.focus();
    });
    j.eventos.on('mundo:listo', () => { this.zoom = AL_ABRIR; this.ficha = null; this.detalles = false; this.apagados.clear(); });
  }
  private imagen = new ImageData(ANCHO, ANCHO);
  private abierta = 0;

  private abrir(i: number): void {
    this.abierta = i;
    this.solapas.forEach((s, k) => { s.setAttribute('aria-selected', String(k === i)); s.tabIndex = k === i ? 0 : -1; this.hojas[k]!.hidden = k !== i; });
    [() => this.refrescar(), () => this.pintarCuaderno(), () => this.pintarDiario()][i]!();
  }

  /* ---- Mapa ---- */
  private refrescar(): void {
    this.d = this.leer();
    this.dibujar();
    this.pintarElegido();
    this.pintarLista();
  }
  /** Va en el mapa principal: lo importante, lo que se fijó a mano y lo que sigue la brújula. */
  private principal(l: Lugar): boolean { const { bitacora: b } = this.d; return !esMenor(l) || b.fijados.has(l.id) || b.meta === l.id; }
  /** Va en la vista de detalles, con los grupos que estén prendidos. */
  private detalle(l: Lugar): boolean { return esMenor(l) && !this.apagados.has(grupoDe(l)); }
  /** Del mundo a la pantalla. */
  private aPantalla(x: number, z: number): [number, number] {
    return [this.vista.clientWidth / 2 + (x - this.centro[0]) * this.zoom, this.vista.clientHeight / 2 + (z - this.centro[1]) * this.zoom];
  }
  private dibujar(): void {
    const { vista, lienzo, zoom: k } = this, w = vista.clientWidth, h = vista.clientHeight, pr = Math.min(2, devicePixelRatio), c = lienzo.getContext('2d')!;
    this.centro = this.centro.map((v) => Math.max(DESDE, Math.min(HASTA, v))) as [number, number];
    if (lienzo.width !== Math.round(w * pr) || lienzo.height !== Math.round(h * pr)) { lienzo.width = Math.round(w * pr); lienzo.height = Math.round(h * pr); }
    c.setTransform(pr, 0, 0, pr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = k < 2;
    const [x0, z0] = this.aPantalla(DESDE, DESDE);
    c.drawImage(this.suelo, x0, z0, ANCHO * k, ANCHO * k);
    // El borde del paño, con su pespunte.
    c.strokeStyle = '#b8443c'; c.lineWidth = 2; c.setLineDash([9, 6]);
    c.strokeRect(x0, z0, ANCHO * k, ANCHO * k);
    c.setLineDash([]);
    this.nombrar(c);
    const { detalles } = this, fondo = (l: Lugar) => detalles && !this.detalle(l);
    // En la vista de detalles lo importante queda atrás, apagado: sirve para ubicarse.
    const van = this.d.lugares.filter((l) => l.id === this.sel || this.principal(l) || (detalles && this.detalle(l))).sort((a, b) => Number(fondo(b)) - Number(fondo(a)));
    this.signos.classList.toggle('chicos', detalles && k < CHICOS);
    this.signos.replaceChildren(...van.map((l) => {
      const b = boton('', () => this.elegir(l.id)), [a, z] = this.aPantalla(l.pos[0], l.pos[2]);
      b.append(signo(l.signo, l.color));
      b.title = l.nombre;
      b.setAttribute('aria-label', l.nombre);
      b.tabIndex = -1; // con el teclado se eligen en la lista
      b.className = [this.sel === l.id ? 'sel' : '', this.d.bitacora.meta === l.id ? 'meta' : '', fondo(l) ? 'fondo' : ''].join(' ');
      b.style.transform = `translate(${a}px,${z}px)`;
      if (this.sel === l.id) b.append(nodo('span', '', l.nombre));
      return b;
    }));
    // Por encima de los demás: lo primero que se busca es dónde está uno.
    const p = this.j.jugador, [x, y] = this.aPantalla(p.pos[0], p.pos[2]), yo = nodo('i', 'yo');
    yo.innerHTML = '<svg viewBox="-12 -16 24 30" aria-hidden="true"><path d="M0-13 9 10 0 5-9 10Z"/></svg>';
    yo.style.transform = `translate(${x}px,${y}px) rotate(${p.yaw}rad)`;
    this.signos.append(yo);
    if (Array.isArray(this.sel)) {
      const e = signo('marca', '#ffffff'), [a, z] = this.aPantalla(...this.sel);
      e.classList.add('nuevo');
      e.style.transform = `translate(${a}px,${z}px)`;
      this.signos.append(e);
    }
  }
  /** Escribe qué tierra es cada una de las grandes que ya se conocen. */
  private nombrar(c: CanvasRenderingContext2D): void {
    if (this.zoom < NOMBRES) return;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 3;
    const puestos: [number, number, number][] = [];
    for (const I of [...this.j.islas].sort((a, b) => b.r - a.r)) {
      const enorme = I.tipo === 'vasta';
      if (!I.bioma || I.tipo === 'comarca' || (!enorme && (I.r < 14 || this.zoom < NOMBRES_CHICOS)) || !this.d.bitacora.conoce(I.x, I.z)) continue;
      const [x, z] = this.aPantalla(I.x, I.z + I.r * 1.1), tam = enorme ? 15 : 12;
      c.font = `600 ${tam}px "Trebuchet MS", sans-serif`;
      const medio = c.measureText(I.bioma.nombre).width / 2;
      if (puestos.some(([a, b, m]) => Math.abs(a - x) < m + medio + 6 && Math.abs(b - z) < 18)) continue;
      puestos.push([x, z, medio]);
      c.strokeStyle = '#fbf0d6e6';
      c.fillStyle = '#5a2340';
      c.strokeText(I.bioma.nombre, x, z);
      c.fillText(I.bioma.nombre, x, z);
    }
  }
  private acercar(k: number, [px, py] = [this.vista.clientWidth / 2, this.vista.clientHeight / 2]): void {
    const nuevo = Math.max(LEJOS, Math.min(CERCA, this.zoom * k)), dx = px - this.vista.clientWidth / 2, dy = py - this.vista.clientHeight / 2;
    // Lo que está bajo el mouse se queda en su lugar.
    this.centro = [this.centro[0] + dx / this.zoom - dx / nuevo, this.centro[1] + dy / this.zoom - dy / nuevo];
    this.zoom = nuevo;
    this.dibujar();
  }
  private irAMi(): void { const { pos } = this.j.jugador; this.centro = [pos[0], pos[2]]; this.dibujar(); }
  private arrastrar(): void {
    const { lienzo: l } = this;
    /** El punto del mundo que está bajo el mouse, si cae adentro. */
    const bajo = (e: MouseEvent): [number, number] | null => {
      const c = l.getBoundingClientRect(), x = this.centro[0] + (e.clientX - c.left - c.width / 2) / this.zoom, z = this.centro[1] + (e.clientY - c.top - c.height / 2) / this.zoom;
      return x >= DESDE && z >= DESDE && x < HASTA && z < HASTA ? [x, z] : null;
    };
    // Con doble clic o clic derecho la marca queda puesta en el momento.
    const ya = (e: MouseEvent): void => { e.preventDefault(); const p = bajo(e); if (p) this.marcar(...p); };
    l.ondblclick = ya;
    l.oncontextmenu = ya;
    let desde: { x: number; y: number; cx: number; cz: number; movio: boolean } | null = null;
    l.onpointerdown = (e) => { if (e.button) return; l.setPointerCapture(e.pointerId); desde = { x: e.clientX, y: e.clientY, cx: this.centro[0], cz: this.centro[1], movio: false }; };
    l.onpointermove = (e) => {
      if (!desde) return;
      const dx = e.clientX - desde.x, dy = e.clientY - desde.y;
      if (!desde.movio && Math.hypot(dx, dy) < TEMBLOR) return;
      desde.movio = true;
      this.centro = [desde.cx - dx / this.zoom, desde.cz - dy / this.zoom];
      this.dibujar();
    };
    l.onpointercancel = () => { desde = null; };
    l.onpointerup = (e) => {
      const d = desde;
      desde = null;
      if (!d || d.movio) return;
      this.sel = bajo(e);
      this.refrescar();
    };
    this.vista.addEventListener('wheel', (e) => {
      e.preventDefault();
      const c = l.getBoundingClientRect();
      this.acercar(e.deltaY < 0 ? 1.25 : 0.8, [e.clientX - c.left, e.clientY - c.top]);
    }, { passive: false });
  }
  private elegir(id: string, centrar = false): void {
    this.sel = id;
    const l = this.d.lugares.find((x) => x.id === id);
    if (centrar && l) this.centro = [l.pos[0], l.pos[2]];
    this.refrescar();
  }
  private donde(p: readonly number[]): string {
    const { pos } = this.j.jugador, m = metros(pos, p);
    return m < 4 ? 'Estás acá' : `A ${m} m, al ${punto(rumboA(pos, p))}`;
  }
  private marcar(x: number, z: number): void {
    const m = this.d.bitacora.marcar(x, z);
    if (!m) { this.sel = null; return this.refrescar(); }
    this.sel = idMarca(m);
    this.refrescar();
    const campo = this.elegido.querySelector('input');
    campo?.focus();
    campo?.select();
  }
  private pintarElegido(): void {
    const { bitacora: b, lugares } = this.d, { pos } = this.j.jugador, lleno = b.marcas.length >= MAX_MARCAS;
    const l = lugares.find((x) => x.id === this.sel);
    if (!l) {
      const p = Array.isArray(this.sel) ? this.sel : null, poner = boton(p ? 'Poner una marca acá' : 'Marcar donde estoy', () => this.marcar(...(p ?? [pos[0], pos[2]] as [number, number])));
      poner.disabled = lleno;
      return this.elegido.replaceChildren(
        nodo('p', '', lleno ? `Ya tenés ${MAX_MARCAS} marcas. Borrá alguna para poner otra.` : p ? `${this.donde([p[0], 0, p[1]])}.` : 'Doble clic en el mapa para poner una marca tuya. Tocá un lugar para que lo señale la brújula.'),
        nodo('div', 'acciones', poner));
    }
    const m = b.marcas.find((x) => idMarca(x) === l.id), sigue = b.meta === l.id;
    const seguir = boton(sigue ? 'Dejar de seguir' : 'Seguir con la brújula', () => { b.meta = sigue ? null : l.id; this.refrescar(); });
    const fijo = b.fijados.has(l.id), fijar = boton(fijo ? 'Sacar del mapa principal' : 'Ver en el mapa principal', () => { if (fijo) b.fijados.delete(l.id); else b.fijados.add(l.id); this.refrescar(); });
    if (!m) return this.elegido.replaceChildren(nodo('h2', '', signo(l.signo, l.color), l.nombre), nodo('p', '', `${l.detalle ? `${l.detalle}. ` : ''}${this.donde(l.pos)}.`), nodo('div', 'acciones', seguir, ...(esMenor(l) ? [fijar] : [])));
    const campo = nodo('input');
    campo.type = 'text'; campo.maxLength = LARGO_NOMBRE; campo.value = m.nombre;
    campo.setAttribute('aria-label', 'Nombre de la marca');
    campo.oninput = () => { m.nombre = campo.value; this.d = this.leer(); this.dibujar(); this.pintarLista(); };
    campo.onkeydown = (e) => { if (e.key === 'Enter') campo.blur(); };
    this.elegido.replaceChildren(
      nodo('div', 'nombre', signo(l.signo, l.color), campo),
      nodo('p', '', `${this.donde(l.pos)}.`),
      nodo('div', 'colores', ...COLORES.map((c, i) => {
        const e = boton('', () => { m.color = c; this.refrescar(); });
        e.style.background = c;
        e.setAttribute('aria-label', `Color ${i + 1}`);
        e.setAttribute('aria-pressed', String(m.color === c));
        return e;
      })),
      nodo('div', 'colores dibujos', ...Object.entries(DIBUJOS).map(([cual, nombre]) => {
        const e = boton('', () => { m.dibujo = cual; this.refrescar(); });
        e.append(signo(cual, m.color));
        e.title = nombre;
        e.setAttribute('aria-label', `Dibujo: ${nombre}`);
        e.setAttribute('aria-pressed', String((m.dibujo ?? 'marca') === cual));
        return e;
      })),
      nodo('div', 'acciones', seguir, boton('Borrar', () => { b.borrar(m); this.sel = null; this.refrescar(); })));
  }
  private pintarLista(): void {
    const cosido = this.j.forma !== 'archipielago', islas = this.j.islas.filter((I) => (cosido ? I.tipo === 'comarca' : I.tipo !== 'comarca')), vistas = islas.filter((I) => this.d.bitacora.conoce(I.x, I.z)).length;
    this.avance.hidden = !islas.length;
    this.avance.textContent = cosido ? `Conocés ${vistas} de ${islas.length} comarcas del Mundo Cosido.` : `Conocés ${vistas} de ${islas.length} islas de este archipiélago.`;
    const { pos } = this.j.jugador, { detalles } = this, texto = this.busca.value, orden = [...this.d.lugares].sort((a, b) => metros(pos, a.pos) - metros(pos, b.pos));
    this.vistas.forEach((v, i) => v.setAttribute('aria-pressed', String(detalles === !!i)));
    this.titulo.textContent = detalles ? 'Lugares menores' : 'Lugares importantes';
    this.busca.hidden = detalles;
    this.grupos.hidden = !detalles;
    const menores = orden.filter(esMenor);
    if (detalles) this.grupos.replaceChildren(...[...new Set(menores.map(grupoDe))].sort().map((g) => {
      const b = boton(`${g} ${menores.filter((l) => grupoDe(l) === g).length}`, () => { if (!this.apagados.delete(g)) this.apagados.add(g); this.refrescar(); });
      b.setAttribute('aria-pressed', String(!this.apagados.has(g)));
      return b;
    }));
    const salen = detalles ? orden.filter((l) => this.detalle(l)) : buscar(orden.filter((l) => this.principal(l)), texto);
    if (!salen.length) {
      const otros = detalles ? 0 : buscar(menores, texto).length;
      return this.lista.replaceChildren(nodo('p', '', !detalles ? 'Ningún lugar importante que conozcas se llama así.' : menores.length ? 'Prendé algún grupo para ver sus lugares.' : 'Todavía no encontraste ninguno. Se anotan solos al acercarte.'),
        ...(otros ? [boton(`Hay ${otros} en la vista de detalles`, () => { this.detalles = true; this.refrescar(); })] : []));
    }
    this.lista.replaceChildren(...salen.map((l) => {
      const b = boton('', () => this.elegir(l.id, true), this.sel === l.id ? 'sel' : '');
      b.append(signo(l.signo, l.color), nodo('span', '', l.nombre), nodo('small', '', `${metros(pos, l.pos)} m`));
      return b;
    }));
  }

  /* ---- Misiones ---- */
  private pintarDiario(): void {
    const d = diario.leer?.(this.j);
    if (!d) return;
    const premio = (t: string) => nodo('p', '', nodo('b', '', 'Premio: '), t);
    this.curso.replaceChildren(...(d.curso.length ? d.curso.map((a) => {
      const dejar = a.dejar && boton('Dejar la misión', () => {
        // Se pide dos veces: un clic de más no puede tirar el avance.
        if (dejar!.dataset.seguro) { a.dejar!(); this.pintarDiario(); return; }
        dejar!.dataset.seguro = 'si';
        dejar!.textContent = '¿Seguro? Dejarla';
      });
      return nodo('section', '', nodo('h2', '', a.titulo), nodo('p', '', a.texto), nodo('ul', '', ...a.pasos.map((p) => nodo('li', p.ya ? 'ya' : '', p.texto))), premio(a.premio),
        nodo('div', 'acciones', ...(a.lugar ? [boton('Ver en el mapa', () => { this.abrir(0); this.elegir(a.lugar!, true); this.solapas[0]!.focus(); })] : []), ...(dejar ? [dejar] : [])));
    }) : [nodo('p', '', d.vacio)]));
    const lleno = nodo('i');
    lleno.style.width = `${Math.round(d.rango.parte * 100)}%`;
    this.logros.replaceChildren(nodo('h2', '', d.rango.nombre), nodo('div', 'barra-rango', lleno), nodo('p', '', d.rango.texto),
      ...(d.hechas.length ? [nodo('h3', '', 'Las últimas que hiciste'), ...d.hechas.map((h) => nodo('p', '', h.titulo, nodo('small', '', h.detalle)))] : []));
  }

  /* ---- Cuaderno ---- */
  private foto(f: Ficha): HTMLElement {
    const i = nodo('i');
    i.style.backgroundImage = `url(${f.figura ? this.j.render.foto(f.id, f.figura) : this.j.render.icono(this.j.registro.num(f.objeto!))})`;
    return i;
  }
  private pintarCuaderno(): void {
    this.d = this.leer();
    const { fichas, bitacora: { fichas: ya } } = this.d, nombres = [...new Set(fichas.map((f) => f.capitulo))];
    this.capitulos.replaceChildren(...nombres.map((c) => {
      const suyas = fichas.filter((f) => f.capitulo === c);
      return nodo('section', '', nodo('h3', '', `${c} `, nodo('b', '', `${suyas.filter((f) => ya.has(f.id)).length} de ${suyas.length}`)), nodo('div', 'grilla', ...suyas.map((f) => {
        const b = boton('', () => { this.ficha = f.id; this.pintarCuaderno(); this.capitulos.querySelector<HTMLElement>('.sel')?.focus(); }, `casilla${ya.has(f.id) ? '' : ' falta'}${this.ficha === f.id ? ' sel' : ''}`);
        b.append(this.foto(f));
        b.setAttribute('aria-label', ya.has(f.id) ? f.nombre : `${c}: sin descubrir`);
        return b;
      })));
    }));
    const f = fichas.find((x) => x.id === this.ficha), tengo = !!f && ya.has(f.id);
    if (!f) return this.pagina.replaceChildren(nodo('h2', '', `${ya.size && fichas.filter((x) => ya.has(x.id)).length} de ${fichas.length}`), nodo('p', '', 'Se anota solo: los animales, al verlos de cerca; lo demás, cuando lo tenés o llegás. Tocá una sombra para ver una pista.'));
    const foto = this.foto(f);
    foto.className = tengo ? 'foto' : 'foto falta';
    this.pagina.replaceChildren(foto, nodo('h2', '', tengo ? f.nombre : 'Sin descubrir'), nodo('p', '', tengo ? f.detalle : `Pista: ${f.pista}`));
  }
}
