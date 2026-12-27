import './habilidades.css';
import type { Juego } from '../../motor/juego';
import { talentosDe } from '../talentos/index';
import { estadoDe, HABILIDADES, RAMAS, type Grados, type Habilidad } from './ramas';

export interface Datos { grados: Grados; libres: number; parte: number; faltan: number; monedas: number; pideOlvidar: number }
interface Acciones { leer(): Datos; aprender(id: string): void; olvidar(): void }

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
const boton = (texto: string, accion: () => void, clase = ''): HTMLButtonElement => { const b = nodo('button', clase, texto); b.type = 'button'; b.onclick = accion; return b; };
const buscar = (id: string): Habilidad => HABILIDADES.find((h) => h.id === id)!;
const puntos = (n: number) => (n === 1 ? '1 punto' : `${n} puntos`);

/** La ventana del árbol: cuatro ramas arriba y, abajo, lo que hace la habilidad elegida. */
export class Pantalla {
  private raiz: HTMLElement;
  private libres = nodo('b', 'libres');
  private avance = nodo('div', 'avance');
  private detalle = nodo('div', 'detalle');
  private nodos = new Map<string, HTMLButtonElement>();
  private lineas: { de: string; a: string; linea: SVGLineElement }[] = [];
  private elegida = RAMAS[0]!.habilidades[0]!.id;
  private seguro = false;
  /** Lo que se aprende haciendo, si está ese paquete. */
  private talentos = nodo('div', 'talentos');
  private pestanas: HTMLButtonElement[] = [];

  constructor(private j: Juego, private a: Acciones) {
    const cerrar = boton('×', () => j.ir('juego'), 'cerrar');
    cerrar.setAttribute('aria-label', 'Cerrar');
    const arbol = nodo('div', 'arboles', nodo('div', 'ramas', ...RAMAS.map((r) => this.rama(r))), this.detalle);
    const ver = (cual: number) => { arbol.hidden = cual === 1; this.talentos.hidden = cual === 0; this.pestanas.forEach((b, i) => b.setAttribute('aria-pressed', String(i === cual))); panel.classList.toggle('en-talentos', cual === 1); };
    this.pestanas = ['Árbol', 'Talentos'].map((t, i) => boton(t, () => ver(i), 'pestana'));
    const panel = nodo('div', 'panel', nodo('header', '', nodo('h2', '', 'Habilidades'), ...this.pestanas, this.libres, this.avance), cerrar, arbol, this.talentos);
    ver(0);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Habilidades');
    this.detalle.setAttribute('aria-live', 'polite');
    this.raiz = nodo('div', 'capa', panel);
    this.raiz.id = 'habilidades';
    document.body.append(this.raiz);
    j.eventos.on('estado', (e) => {
      this.raiz.classList.toggle('on', e === 'habilidades');
      if (e !== 'habilidades') return;
      this.pintar();
      this.pintarTalentos();
      (this.talentos.hidden ? this.nodos.get(this.elegida)! : this.pestanas[1]!).focus();
    });
  }
  private rama({ nombre, color, habilidades }: (typeof RAMAS)[number]): HTMLElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    for (const h of habilidades) for (const id of h.pide) {
      const de = buscar(id), linea = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      Object.entries({ x1: de.x, y1: de.y, x2: h.x, y2: h.y }).forEach(([k, v]) => linea.setAttribute(k, String(v)));
      svg.append(linea);
      this.lineas.push({ de: id, a: h.id, linea });
    }
    const arbol = nodo('div', 'arbol');
    arbol.append(svg, ...habilidades.map((h) => {
      const b = boton('', () => this.elegir(h.id), 'nudo');
      b.style.left = `${h.x}%`;
      b.style.top = `${h.y}%`;
      b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${h.dibujo}"/></svg>`;
      b.append(nodo('span', 'grados', ...Array.from({ length: h.max }, () => nodo('i'))));
      b.onfocus = () => this.elegir(h.id);
      this.nodos.set(h.id, b);
      return b;
    }));
    const s = nodo('section', '', nodo('h3', '', nombre), arbol);
    s.style.setProperty('--suyo', color);
    return s;
  }
  private pintarTalentos(): void {
    const filas = talentosDe(this.j)?.filas() ?? [];
    for (const b of this.pestanas) b.hidden = !filas.length;
    this.talentos.replaceChildren(...filas.map((f) => {
      const barra = nodo('div', 'barra'), s = nodo('section', '', nodo('h3', '', nodo('span', '', f.signo), ` ${f.nombre}`, nodo('b', '', `Nivel ${f.nivel}`)), barra, nodo('p', '', `${f.mejora}.`),
        nodo('ul', '', ...f.hitos.map((h) => nodo('li', h.tiene ? 'tiene' : '', nodo('b', '', String(h.nivel)), nodo('span', '', h.texto)))), nodo('small', '', f.como));
      s.style.setProperty('--suyo', f.color);
      barra.style.setProperty('--parte', String(f.parte));
      return s;
    }));
  }
  private elegir(id: string): void {
    if (id === this.elegida) return;
    this.elegida = id;
    this.seguro = false;
    this.pintar();
  }
  private pintar(): void {
    const d = this.a.leer(), sinFin = d.libres === Infinity;
    this.libres.textContent = sinFin ? 'Todo libre en modo creativo' : d.libres === 1 ? '1 punto para usar' : `${d.libres} puntos para usar`;
    this.avance.hidden = sinFin;
    this.avance.style.setProperty('--parte', String(d.parte));
    this.avance.replaceChildren(nodo('i'), nodo('span', '', `Próximo punto: faltan ${d.faltan} de experiencia`));
    for (const [id, b] of this.nodos) {
      const h = buscar(id), g = d.grados[id] ?? 0, estado = estadoDe(h, d.grados, d.libres);
      b.className = `nudo ${estado}${g ? ' tiene' : ''}${id === this.elegida ? ' elegida' : ''}`;
      b.setAttribute('aria-label', `${h.nombre}, ${g} de ${h.max}${estado === 'cerrada' ? ', cerrada' : estado === 'lista' ? ', se puede aprender' : ''}`);
      b.setAttribute('aria-pressed', String(id === this.elegida));
      b.querySelectorAll('.grados i').forEach((e, i) => e.classList.toggle('si', i < g));
    }
    for (const { de, linea } of this.lineas) linea.classList.toggle('si', !!d.grados[de]);
    this.pintarDetalle(d);
  }
  private pintarDetalle(d: Datos): void {
    const h = buscar(this.elegida), g = d.grados[h.id] ?? 0, estado = estadoDe(h, d.grados, d.libres), hay = Object.values(d.grados).some(Boolean), sinFin = d.libres === Infinity;
    const texto = nodo('div', '', nodo('h3', '', h.nombre, h.max > 1 ? nodo('small', '', ` ${g} de ${h.max}`) : ''));
    if (g) texto.append(nodo('p', '', `${h.max > 1 && g < h.max ? 'Ahora: ' : ''}${h.detalle(g)}.`));
    if (g < h.max) texto.append(nodo('p', g ? 'sigue' : '', `${g ? 'Después: ' : ''}${h.detalle(g + 1)}.`));
    const hacer = boton(estado === 'completa' ? 'Ya la tenés' : g ? 'Mejorar' : 'Aprender', () => {
      this.a.aprender(h.id);
      this.pintar();
      const b = this.detalle.querySelector<HTMLButtonElement>('.hacer');
      (b && !b.disabled ? b : this.nodos.get(h.id)!).focus();
    }, 'hacer');
    hacer.disabled = estado !== 'lista';
    const pide = estado === 'completa' ? '' : estado === 'cerrada' ? `Primero aprendé ${h.pide.map((id) => buscar(id).nombre).join(' o ')}.`
      : estado === 'cara' ? `Cuesta ${puntos(h.cuesta)} y tenés ${d.libres}.` : sinFin ? '' : `Cuesta ${puntos(h.cuesta)}.`;
    const lado = nodo('div', 'lado', hacer, nodo('small', '', pide));
    if (hay) {
      const alcanza = sinFin || d.monedas >= d.pideOlvidar, b = boton(this.seguro ? 'Sí, empezar de nuevo' : 'Repartir de nuevo', () => {
        if (this.seguro) this.a.olvidar();
        this.seguro = !this.seguro;
        this.pintar();
        (this.detalle.querySelector<HTMLButtonElement>('.otra') ?? this.nodos.get(h.id)!).focus();
      }, 'otra');
      b.disabled = !alcanza;
      lado.append(b, nodo('small', '', sinFin ? 'Devuelve todos los puntos.' : `Devuelve todos los puntos. Cuesta ${d.pideOlvidar} monedas.`));
    }
    this.detalle.replaceChildren(texto, lado);
  }
}
