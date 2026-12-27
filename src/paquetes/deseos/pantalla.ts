import './deseos.css';
import type { Juego } from '../../motor/juego';
import { CAMBIAR, completo, deseo, GUSTO, sueno, SUENOS, textoDe, type Guardado, type Mundo, type Sueno } from './reglas';

export interface Vista { g: Guardado; mundo: Mundo; creativo: boolean }
interface Acciones { leer(): Vista; cambiar(i: number): void; gusto(): void; sonar(id: string): void }

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
const boton = (texto: string, accion: () => void, clase = ''): HTMLButtonElement => { const b = nodo('button', clase, texto); b.type = 'button'; b.onclick = accion; return b; };
const barra = (van: number, cuanto: number) => { const e = nodo('i', 'barra'); e.style.setProperty('--v', `${Math.min(100, (van / cuanto) * 100)}%`); return e; };
const deCuanto = (k: number) => (k === 1 ? '1 estrella' : `${k} estrellas`);

/** A la izquierda, los deseos de hoy; a la derecha, el sueño y sus etapas, o la lista para elegir uno. */
export class Pantalla {
  private raiz: HTMLElement;
  private estrellas = nodo('b', 'estrellas');
  private hoy = nodo('section', 'hoy');
  private lado = nodo('section', 'suenos');
  private eligiendo = false;

  constructor(j: Juego, private a: Acciones) {
    const cerrar = boton('×', () => j.ir('juego'), 'cerrar');
    cerrar.setAttribute('aria-label', 'Cerrar');
    const panel = nodo('div', 'panel', nodo('header', '', nodo('h2', '', 'Deseos y sueños'), this.estrellas), cerrar, nodo('div', 'columnas', this.hoy, this.lado));
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Deseos y sueños');
    this.raiz = nodo('div', 'capa', panel);
    this.raiz.id = 'deseos';
    document.body.append(this.raiz);
    j.eventos.on('estado', (e) => {
      this.raiz.classList.toggle('on', e === 'deseos');
      if (e !== 'deseos') return;
      this.eligiendo = false;
      this.pintar();
      cerrar.focus();
    });
  }
  private hacer(f: () => void): void { f(); this.pintar(); (this.raiz.querySelector<HTMLElement>('.columnas button:not(:disabled)') ?? this.raiz.querySelector<HTMLElement>('.cerrar')!).focus(); }

  private pintar(): void {
    const v = this.a.leer(), { g } = v;
    this.estrellas.textContent = `★ ${deCuanto(g.estrellas)}`;
    this.pintarHoy(v);
    const s = sueno(g.elegido);
    this.lado.replaceChildren(...(s && !this.eligiendo ? this.uno(s, v) : this.todos(v)));
  }
  private pintarHoy({ g, creativo }: Vista): void {
    const tarjetas = g.hoy.map((p, i) => {
      const d = deseo(p.id)!, t = nodo('div', `tarjeta${p.listo ? ' lista' : ''}`, nodo('b', '', textoDe(p)), nodo('span', 'vale', '★'.repeat(d.estrellas)));
      if (p.listo) t.append(nodo('small', '', 'Cumplido'));
      else {
        if (d.cuanto > 1) t.append(barra(p.van, d.cuanto), nodo('small', '', `${Math.floor(p.van)} de ${d.cuanto}`));
        const b = boton('Cambiarlo', () => this.hacer(() => this.a.cambiar(i)), 'cambiar');
        b.disabled = g.estrellas < CAMBIAR;
        b.title = `Cuesta ${deCuanto(CAMBIAR)}`;
        t.append(b);
      }
      return t;
    });
    const gusto = boton('Darte un gusto', () => this.hacer(() => this.a.gusto()), 'gusto');
    gusto.disabled = g.estrellas < GUSTO;
    this.hoy.replaceChildren(
      nodo('h3', '', 'Hoy tenés ganas de…'),
      ...(creativo ? [nodo('p', '', 'En modo creativo no hay deseos.')] : tarjetas.length ? tarjetas : [nodo('p', '', 'Todavía nada. Volvé en un rato.')]),
      nodo('p', 'nota', `Al amanecer cambian. Cumplirlos te alegra y te da estrellas. Cambiar uno cuesta ${deCuanto(CAMBIAR)}.`),
      ...(creativo ? [] : [nodo('div', 'mimo', gusto, nodo('small', '', `Llena todas tus barras. Cuesta ${deCuanto(GUSTO)}.`))]),
    );
  }
  private uno(s: Sueno, { g, mundo }: Vista): Node[] {
    const van = g.etapas[s.id] ?? 0, fin = completo(g, s);
    return [
      nodo('h3', '', `${s.signo} ${s.nombre}`), nodo('p', '', s.detalle),
      nodo('ol', '', ...s.etapas.map((e, i) => {
        const hay = Math.min(e.cuanto, e.mide(g.vida, mundo)), l = nodo('li', i < van ? 'lista' : i === van ? 'ahora' : '', nodo('span', '', e.texto));
        if (i === van) l.append(barra(hay, e.cuanto), nodo('small', '', `${hay} de ${e.cuanto}`));
        return l;
      })),
      nodo('p', `premio${fin ? ' lista' : ''}`, nodo('b', '', fin ? 'Ya es tuyo: ' : 'Premio: '), `${s.premio}.`),
      boton(fin ? 'Elegir otro sueño' : 'Cambiar de sueño', () => this.hacer(() => { this.eligiendo = true; }), 'otro'),
    ];
  }
  private todos({ g }: Vista): Node[] {
    return [
      nodo('h3', '', '¿Con qué soñás?'), nodo('p', '', 'Elegí uno para perseguir. Podés cambiarlo cuando quieras sin perder lo que avanzaste.'),
      nodo('div', 'lista-suenos', ...SUENOS.map((s) => {
        const van = g.etapas[s.id] ?? 0, fin = completo(g, s), b = boton('', () => this.hacer(() => { this.eligiendo = false; this.a.sonar(s.id); }), `sueno${fin ? ' lista' : ''}`);
        b.append(nodo('span', 'dib', s.signo), nodo('b', '', s.nombre), nodo('small', '', fin ? 'Cumplido' : `${s.premio}.`), ...(van && !fin ? [nodo('small', 'va', `Etapa ${van + 1} de ${s.etapas.length}`)] : []));
        return b;
      })),
      ...(g.elegido ? [boton('Volver', () => this.hacer(() => { this.eligiendo = false; }), 'otro')] : []),
    ];
  }
}
