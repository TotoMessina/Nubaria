import './libro.css';
import type { Juego } from '../../motor/juego';
import { hojas, tapaDe, type Vida } from './repaso';

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
/** El libro que bordó la Costurera: lo que se hizo en la partida, en cuatro hojas. */
export class Libro {
  private readonly tapa = nodo('p');
  private readonly hojas = nodo('div', 'hojas');
  private readonly seguir = nodo('button', 'seguir', 'Seguir escribiendo');

  constructor(private j: Juego) {
    const cerrar = nodo('button', 'cerrar', '×'), panel = nodo('div', 'panel', nodo('header', '', nodo('h2', '', 'Tu historia en Nubaria'), this.tapa), cerrar, this.hojas, nodo('div', 'fin', nodo('p', '', 'Las hojas que siguen están en blanco.'), this.seguir)), raiz = nodo('div', 'capa', panel);
    for (const b of [cerrar, this.seguir]) { b.type = 'button'; b.onclick = () => j.ir('juego'); }
    cerrar.setAttribute('aria-label', 'Cerrar');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Tu historia en Nubaria');
    raiz.id = 'repaso';
    document.body.append(raiz);
    j.eventos.on('estado', (e) => raiz.classList.toggle('on', e === 'repaso'));
  }
  abrir(v: Vida): void {
    this.tapa.textContent = `Bordada por la Costurera. ${tapaDe(v)}.`;
    this.hojas.replaceChildren(...hojas(v).map((h) => nodo('section', '', nodo('h3', '', h.titulo), nodo('ul', '', ...h.renglones.map((r) => (r.cuanto ? nodo('li', '', nodo('b', '', r.cuanto), nodo('span', '', r.que)) : nodo('li', 'frase', r.que)))))));
    this.j.ir('repaso');
    this.seguir.focus();
  }
}
