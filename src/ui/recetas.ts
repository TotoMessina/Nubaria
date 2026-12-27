import type { Juego } from '../motor/juego';
import type { Registro } from '../motor/registro';
import { sonar } from '../motor/sonido';
import type { DefProceso, DefReceta } from '../motor/tipos';
import { $, CLASES, clase, nodo } from './nodos';

/** Sin mayúsculas ni acentos. */
const llano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** ¿Están todas las palabras buscadas? Alcanza con el comienzo o un pedazo de cada una. */
export const coincide = (texto: string, busca: string): boolean => { const t = llano(texto); return llano(busca).split(/\s+/).every((p) => t.includes(p)); };

export type Hoja = { receta: DefReceta } | { proceso: DefProceso };
/** Todas las formas de hacer algo o, con `usos`, todo lo que se hace con eso o ahí. */
export function hojas(r: Registro, id: string, usos: boolean): Hoja[] {
  return [
    ...r.recetas.filter((x) => (usos ? id in x.pide : x.da === id)).map((receta) => ({ receta })),
    ...r.procesos.filter((p) => (usos ? p.en === id || p.pide.some((x) => x.ids.includes(id)) : id in p.da)).map((proceso) => ({ proceso })),
  ];
}
/** Lo que, al romperlo o cosecharlo, da eso. */
export const deDonde = (r: Registro, id: string): string[] => [...new Set(r.bloques.flatMap((b) => (b && b.id !== id && id in (b.suelta ?? {}) ? [b.nombre] : [])))];

/** Íconos que se dibujan por cuadro: la primera vez son muchos y cada uno es una foto. */
const POR_CUADRO = 8, MESA = 'mesa:trabajo';
interface Vista { num: number; usos: boolean; pag: number }

/** La lista de todo lo que hay, con buscador, y cómo se hace y para qué sirve cada cosa. */
export class Recetas {
  private vista: Vista | null = null;
  private antes: Vista[] = [];
  private soloPuedo = false;
  private cosas: { num: number; texto: string; boton: HTMLElement }[] = [];
  private armada: Registro | null = null;
  private faltan: HTMLElement[] = [];
  private mira = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { this.mira.unobserve(e.target); this.faltan.push(e.target as HTMLElement); if (this.faltan.length === 1) requestAnimationFrame(this.dibujar); }
  }, { rootMargin: '120px' });
  private dibujar = () => {
    for (const b of this.faltan.splice(0, POR_CUADRO)) (b.firstElementChild as HTMLElement).style.backgroundImage = `url(${this.juego.render.icono(Number(b.dataset.ver))})`;
    if (this.faltan.length) requestAnimationFrame(this.dibujar);
  };

  constructor(private juego: Juego) {
    const buscar = $('buscar') as HTMLInputElement;
    buscar.oninput = () => { this.filtrar(); $('lista').scrollTop = 0; };
    buscar.onkeydown = (e) => { const b = this.cosas.find((c) => !c.boton.hidden); if (e.key === 'Enter' && buscar.value.trim() && b) this.ver(b.num); };
    $('puedo').onclick = () => { this.soloPuedo = !this.soloPuedo; $('puedo').setAttribute('aria-pressed', String(this.soloPuedo)); this.filtrar(); };
    const cual = (e: Event) => Number((e.target as Element).closest<HTMLElement>('[data-ver]')?.dataset.ver ?? 0);
    for (const caja of [$('lista'), $('visor')]) {
      caja.addEventListener('click', (e) => {
        const n = cual(e), { inventario: inv } = juego;
        if (!n) return;
        // En creativo, la lista es de dónde se sacan las cosas.
        if (caja.id === 'visor' || !inv.sinFin) return this.ver(n);
        if (inv.mano.num) inv.soltarMano(); else if (e.shiftKey) inv.sumar(n); else inv.tomar(n);
      });
      caja.addEventListener('contextmenu', (e) => { const n = cual(e); if (n) this.ver(n, !juego.inventario.sinFin); });
    }
  }

  /** Muestra cómo se hace algo, o para qué sirve. Si de eso no hay nada, muestra lo otro. */
  ver(num: number, usos = false): void {
    const { registro } = this.juego, { id } = registro.def(num);
    if (!hojas(registro, id, usos).length && hojas(registro, id, !usos).length) usos = !usos;
    if (this.vista && (this.vista.num !== num || this.vista.usos !== usos)) this.antes.push(this.vista);
    this.vista = { num, usos, pag: 0 };
    this.pintarVisor();
  }

  /** Lo que se hace en una máquina, mientras está abierta. Sin nada, vuelve a lo que se miraba antes. */
  private propia: number | null = null;
  deMaquina(num: number | null): void {
    if (this.propia !== null && this.vista?.num === this.propia) this.vista = this.antes.pop() ?? null;
    this.propia = num;
    if (num !== null) this.ver(num, true);
  }

  pintar(): void {
    this.armar();
    // En creativo alcanza para todo.
    const { sinFin } = this.juego.inventario;
    if ($('puedo').hidden !== sinFin || this.soloPuedo) { $('puedo').hidden = sinFin; this.filtrar(); }
    this.pintarVisor();
  }

  private armar(): void {
    const { registro } = this.juego;
    if (this.armada === registro) return;
    this.armada = registro;
    this.cosas = [];
    const hay = registro.catalogo.map((n) => registro.def(n));
    $('lista').replaceChildren(...CLASES.flatMap((c) => {
      const grilla = nodo('div', 'grilla', ...hay.filter((b) => clase(b) === c).map((b) => {
        const e = nodo('button', 'casilla', nodo('i'));
        e.dataset.ver = String(b.num);
        e.dataset.k = `v${b.num}`;
        e.setAttribute('aria-label', b.nombre);
        this.cosas.push({ num: b.num, texto: `${b.nombre} ${c}`, boton: e });
        this.mira.observe(e);
        return e;
      }));
      return [nodo('h3', '', c), grilla];
    }), nodo('p', 'nada'));
    this.filtrar();
  }

  private filtrar(): void {
    const busca = ($('buscar') as HTMLInputElement).value.trim(), { registro, inventario: inv } = this.juego;
    const puedo = this.soloPuedo && !inv.sinFin ? new Set(registro.recetas.filter((r) => inv.alcanza(r)).map((r) => registro.num(r.da))) : null;
    for (const c of this.cosas) c.boton.hidden = (!!busca && !coincide(c.texto, busca)) || (!!puedo && !puedo.has(c.num));
    for (const g of $('lista').querySelectorAll<HTMLElement>('.grilla')) { g.hidden = ![...g.children].some((b) => !(b as HTMLElement).hidden); (g.previousElementSibling as HTMLElement).hidden = g.hidden; }
    const nada = $('lista').lastElementChild as HTMLElement;
    nada.hidden = this.cosas.some((c) => !c.boton.hidden);
    nada.textContent = busca ? `No hay nada que se llame “${busca}”${puedo ? ' y que puedas hacer ahora' : ''}.` : 'Con lo que tenés no alcanza para hacer nada todavía.';
  }

  private boton(texto: string, nombre: string, k: string, alTocar: () => void): HTMLButtonElement {
    const b = nodo('button', 'chico', texto);
    b.dataset.k = k;
    b.setAttribute('aria-label', nombre);
    b.title = nombre;
    b.onclick = (e) => { e.stopPropagation(); alTocar(); };
    return b;
  }
  /** Una cosa que se puede tocar para ver su receta. */
  private cosa(id: string | null, k: string, cantidad = 1, falta = false, extra = ''): HTMLElement {
    const { registro, render } = this.juego;
    if (!id) return nodo('span', 'casilla');
    const b = registro.def(registro.num(id)), i = nodo('i'), e = nodo('button', `casilla${falta ? ' falta' : ''}`, i, nodo('span', '', cantidad > 1 ? String(cantidad) : ''));
    i.style.backgroundImage = `url(${render.icono(b.num)})`;
    e.dataset.ver = String(b.num);
    e.dataset.k = k;
    e.title = `${b.nombre}${extra}${falta ? ' (te falta)' : ''}`;
    e.setAttribute('aria-label', `${cantidad > 1 ? `${cantidad} × ` : ''}${e.title}`);
    return e;
  }

  private pintarVisor(): void {
    const foco = $('visor').contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
    this.redibujar();
    if (foco) ($('visor').querySelector(`[data-k="${foco}"]:not(:disabled)`) as HTMLElement | null ?? $('visor').querySelector<HTMLElement>('button'))?.focus();
  }
  private redibujar(): void {
    const v = this.vista, visor = $('visor'), { registro } = this.juego;
    visor.hidden = !v;
    if (!v) return visor.replaceChildren();
    const b = registro.def(v.num), todas = hojas(registro, b.id, v.usos), h = todas[v.pag];
    const solapa = (usos: boolean, texto: string) => {
      const p = this.boton(texto, texto, `vs${Number(usos)}`, () => { this.vista = { ...v, usos, pag: 0 }; this.pintarVisor(); });
      p.setAttribute('aria-pressed', String(v.usos === usos));
      p.disabled = !hojas(registro, b.id, usos).length;
      return p;
    };
    const mover = (paso: number) => { v.pag = (v.pag + paso + todas.length) % todas.length; this.pintarVisor(); };
    visor.replaceChildren(
      nodo('header', '',
        ...(this.antes.length ? [this.boton('‹', 'Volver a lo anterior', 'vv', () => { this.vista = this.antes.pop()!; this.pintarVisor(); })] : []),
        nodo('b', '', b.nombre),
        this.boton('×', 'Cerrar la receta', 'vx', () => { this.vista = null; this.antes = []; this.pintarVisor(); })),
      nodo('div', 'solapas', solapa(false, 'Cómo se hace'), solapa(true, 'Para qué sirve'),
        ...(todas.length > 1 ? [nodo('span', '', this.boton('◂', 'Receta anterior', 'va', () => mover(-1)), ` ${v.pag + 1} de ${todas.length} `, this.boton('▸', 'Receta siguiente', 'vp', () => mover(1)))] : [])),
      ...(!h ? [this.origen(b.id)] : 'receta' in h ? this.receta(h.receta) : this.proceso(h.proceso, b.id)));
  }
  /** Para lo que no se fabrica ni sirve para fabricar. */
  private origen(id: string): HTMLElement {
    const de = deDonde(this.juego.registro, id);
    return nodo('p', '', de.length ? `No se fabrica. Sale de: ${de.join(', ').toLowerCase()}.` : 'No se fabrica: se encuentra en el mundo.');
  }
  private receta(r: DefReceta): HTMLElement[] {
    const { registro, inventario: inv } = this.juego, { recetario } = registro, quedan = new Map(Object.keys(r.pide).map((id) => [id, inv.cuentaCon(id)]));
    const grilla = nodo('div', 'tabla', ...recetario.plano(r).map((id, i) => {
      const hay = id ? quedan.get(id)! : 0;
      if (id) quedan.set(id, hay - 1);
      return this.cosa(id, `vr${i}`, 1, !!id && hay <= 0);
    }));
    // Con una caja o una máquina abierta la tabla no está a la vista.
    const { ventana } = this.juego, tiene = inv.yaTiene(r), cabe = !ventana && inv.cabe(r), pasar = nodo('button', '', 'Poner en la tabla');
    pasar.dataset.k = 'v+';
    pasar.disabled = !cabe || !inv.alcanza(r);
    pasar.title = 'Shift + clic: todo lo que alcance';
    pasar.onclick = (e) => { if (inv.acomodarReceta(r, e.shiftKey)) sonar({ tono: 330, dura: 0.08, onda: 'triangle', volumen: 0.07 }); else this.juego.avisar('No hay lugar en la mochila para lo que está en la tabla.', 2200); };
    const donde = recetario.cabeEnDos(r) ? 'En la mochila o en la mesa de trabajo.' : 'En la mesa de trabajo.';
    return [nodo('div', 'hacer', grilla, nodo('span', 'flecha'), this.cosa(r.da, 'vd', r.cantidad),
      nodo('div', '', nodo('p', '', `${donde}${recetario.suelta(r) && Object.values(r.pide).reduce((s, k) => s + k, 0) > 1 ? ' En cualquier orden.' : ''}`), pasar,
        nodo('p', 'nota', tiene ? 'Ya la tenés, y no se gasta.' : !inv.alcanza(r) ? 'Te falta lo que está en rojo.' : ventana ? 'Cerrá esto para usar la tabla.' : !cabe ? (inv.cuentaDe(MESA) ? 'Poné tu mesa de trabajo y abrila.' : 'Hacé una mesa de trabajo con 4 tablas.') : '')))];
  }
  private proceso(p: DefProceso, id: string): HTMLElement[] {
    const { registro } = this.juego, nombre = (x: string) => registro.def(registro.num(x)).nombre;
    return [nodo('div', 'hacer', nodo('div', 'fila', ...p.pide.map((x, i) => {
      const uno = x.ids.includes(id) ? id : x.ids[0]!, otros = x.ids.filter((o) => o !== uno).map(nombre);
      return this.cosa(uno, `vr${i}`, x.cantidad, false, otros.length ? `, o ${otros.join(', o ').toLowerCase()}` : '');
    })), nodo('span', 'flecha'), nodo('div', 'fila', ...Object.entries(p.da).map(([x, k], i) => this.cosa(x, `vd${i}`, k))),
    nodo('div', 'donde', this.cosa(p.en, 've'), nodo('p', '', `Se hace en: ${nombre(p.en).toLowerCase()}.${p.nota ? ` ${p.nota}.` : ''}`)))];
  }
}
