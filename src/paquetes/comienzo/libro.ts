import type { Juego } from '../../motor/juego';
import type { Accion } from '../../motor/teclas';
import { completar, guiaDe, receta, type Capitulo } from './guia';

interface Acciones { siguiendo(): boolean; saltar(): void }
function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
const boton = (texto: string, accion: () => void, clase = ''): HTMLButtonElement => { const b = nodo('button', clase, texto); b.type = 'button'; b.onclick = accion; return b; };
const liso = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Todo lo que se puede hacer y cómo: los capítulos a la izquierda y lo de cada uno a la derecha. */
export class Libro {
  private raiz: HTMLElement;
  private capitulos = nodo('nav', 'capitulos');
  private hoja = nodo('section', 'hoja-guia');
  private buscar = nodo('input', 'buscar');
  private pie = nodo('footer');
  private cual = 0;
  private guia: Capitulo[];

  constructor(private j: Juego, private a: Acciones) {
    this.guia = guiaDe(j.registro);
    const cerrar = boton('×', () => j.ir('juego'), 'cerrar');
    cerrar.setAttribute('aria-label', 'Cerrar');
    this.buscar.type = 'search';
    this.buscar.placeholder = 'Buscar…';
    this.buscar.setAttribute('aria-label', 'Buscar en la guía');
    this.buscar.autocomplete = 'off';
    this.buscar.oninput = () => this.pintar();
    const panel = nodo('div', 'panel', nodo('header', '', nodo('h2', '', 'Qué se puede hacer'), this.buscar), cerrar, nodo('div', 'columnas', this.capitulos, this.hoja), this.pie);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Guía: qué se puede hacer y cómo');
    this.raiz = nodo('div', 'capa', panel);
    this.raiz.id = 'guia';
    document.body.append(this.raiz);
    j.eventos.on('estado', (e) => {
      this.raiz.classList.toggle('on', e === 'guia');
      if (e !== 'guia') { this.buscar.blur(); return; }
      this.buscar.value = '';
      this.pintar();
      cerrar.focus();
    });
  }
  private pintar(): void {
    const tecla = (a: Accion) => this.j.entrada.mapa.nombre(a), como = receta(this.j.registro), leer = (t: string) => completar(t, tecla, como), { guia } = this, busca = liso(this.buscar.value.trim());
    this.capitulos.replaceChildren(...guia.map((c, i) => {
      const b = boton(c.nombre, () => { this.cual = i; this.buscar.value = ''; this.pintar(); this.hoja.scrollTop = 0; (this.capitulos.children[i] as HTMLElement).focus(); });
      b.setAttribute('aria-pressed', String(!busca && i === this.cual));
      return b;
    }));
    const cosas = busca ? guia.flatMap((c) => c.cosas).filter((x) => liso(`${x.que} ${leer(x.como)}`).includes(busca)) : guia[this.cual]!.cosas;
    this.hoja.replaceChildren(
      nodo('h3', '', busca ? `Con «${this.buscar.value.trim()}»` : guia[this.cual]!.nombre),
      ...(cosas.length ? cosas.map((x) => nodo('article', '', nodo('b', '', x.que), nodo('p', '', leer(x.como)))) : [nodo('p', '', 'No hay nada con esa palabra.')]),
    );
    this.pie.replaceChildren(...(this.a.siguiendo() ? [boton('Saltar los primeros pasos', () => { this.a.saltar(); this.pintar(); }), nodo('small', '', 'Muestra todo de entrada, y las noches dejan de ser tranquilas.')] : []));
  }
}
