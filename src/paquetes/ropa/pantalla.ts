import { Box3 } from 'three';
import './ropa.css';
import type { Juego } from '../../motor/juego';
import type { Persona } from '../habitantes/persona';
import { desvio, NOMBRES, type Cual } from '../fisico/reglas';
import { fisicoDe } from '../fisico/vivo';
import { CUANTOS, LARGO, personajeDe, poner, rasgo, RASGOS } from '../personaje/rasgos';
import { POSTURA, vestir } from './figura';
import { DIBUJOS, type Dibujo } from './dibujos';
import { ropaDe, type Traje } from './viva';
import { alAzar, atuendoDe, BARBAS, CEJAS, COLORES, CORTES, CUERPOS, estiloDe, igualAdorno, LUGARES, MARCAS, OJOS, PELOS, PIELES, prenda, PRENDAS, ROSTROS, TENIR, type Adorno, type Aspecto, type Guardado, type Lugar, type Prenda } from './prendas';

export interface Vista { g: Guardado; monedas: number; nivel: number; fama: string; niveles: readonly string[]; precio(n: number): number; gratis: boolean }
interface Acciones { leer(): Vista; comprar(x: Prenda, color: number, adorno: Adorno): void; poner(x: Prenda): void; tenir(x: Prenda, color: number, adorno: Adorno): void; aspecto(a: Aspecto): void }

function nodo<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', ...hijos: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = clase;
  e.append(...hijos);
  return e;
}
const boton = (texto: string, accion: () => void, clase = ''): HTMLButtonElement => { const b = nodo('button', clase, texto); b.type = 'button'; b.onclick = accion; return b; };
const ANCHO = 300, ALTO = 460;
type Pestana = Lugar | 'aspecto' | 'fisico' | 'forma';
/** Dónde se abrió: en la tienda se compra, en casa se cambia de ropa, y en cualquier lado se elige cómo es uno. */
type Modo = 'tienda' | 'casa' | 'yo' | 'nuevo';
/** Lo más alto que entra en el espejo, en metros. */
const ENTRA = 1.93;

/** A la izquierda, quien juega con lo que se está probando; a la derecha, la ropa. En la tienda se compra y se tiñe; en casa, sólo se cambia. */
export class Pantalla {
  private raiz: HTMLElement;
  private titulo = nodo('h2');
  private oro = nodo('b', 'oro');
  private espejo = nodo('div', 'espejo');
  private pie = nodo('p', 'pie');
  private lado = nodo('section', 'lado');
  private modo: Modo = 'yo';
  /** Los rasgos marcados que todavía no se confirmaron. */
  private elegidos: string[] | null = null;
  private cabecera: HTMLElement;
  private cerrar: HTMLButtonElement;
  private pestana: Pestana = 'torso';
  /** Lo que se está probando, si no es lo que ya lleva. */
  private prueba: { x: Prenda; color: number; adorno: Adorno } | null = null;
  private giro = 0.35;
  /** De cuerpo entero, aunque se esté eligiendo la cara. */
  private entera = false;
  private figura: { clave: string; persona: Persona } | null = null;

  constructor(private j: Juego, private a: Acciones) {
    const cerrar = boton('×', () => j.ir('juego'), 'cerrar');
    cerrar.setAttribute('aria-label', 'Cerrar');
    this.cerrar = cerrar;
    this.cabecera = nodo('header', '', this.titulo, this.oro);
    const girar = (texto: string, como: string, k: number) => { const b = boton(texto, () => { this.giro += k; this.retratar(); }, 'girar'); b.setAttribute('aria-label', como); return b; };
    const panel = nodo('div', 'panel', this.cabecera, cerrar, nodo('div', 'columnas', nodo('section', 'vos', nodo('div', 'marco', girar('‹', 'Girar a la izquierda', -Math.PI / 4), this.espejo, girar('›', 'Girar a la derecha', Math.PI / 4)), this.pie), this.lado));
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Tu ropa');
    this.raiz = nodo('div', 'capa', panel);
    this.raiz.id = 'ropero';
    document.body.append(this.raiz);
    j.eventos.on('estado', (e) => {
      const abierta = e === 'ropero';
      if (!abierta && !this.raiz.classList.contains('on')) return;
      this.raiz.classList.toggle('on', abierta);
      if (!abierta) { this.soltar(); if (this.modo === 'nuevo') { const yo = personajeDe(this.j); if (this.elegidos) yo?.ser(this.elegidos); yo?.presentar(); } this.elegidos = null; this.modo = 'yo'; return; }
      if (this.modo === 'yo' || this.modo === 'nuevo') { this.prueba = null; this.giro = 0.35; if (this.modo === 'nuevo' || !(this.pestana === 'forma' || this.pestana === 'fisico') || ropaDe(this.j)?.traje) this.pestana = 'aspecto'; this.entera = !!ropaDe(this.j)?.traje?.puesto; }
      this.pintar();
      (this.modo === 'nuevo' ? this.raiz.querySelector<HTMLElement>('.nombre') ?? cerrar : cerrar).focus();
    });
  }
  private get tienda(): boolean { return this.modo === 'tienda'; }
  abrir(modo: Modo): void { this.modo = modo; this.prueba = null; this.giro = 0.35; if (modo === 'nuevo') this.pestana = 'aspecto'; else if (modo !== 'yo' && !(this.pestana in LUGARES)) this.pestana = 'torso'; this.j.ir('ropero'); }

  /** Lo que lleva, con la prenda que se está probando encima. */
  private conjunto(g: Guardado): Guardado { const p = this.prueba; return p ? { ...g, tiene: { ...g.tiene, [p.x.id]: p.color }, adornos: { ...g.adornos, [p.x.id]: p.adorno }, puesto: { ...g.puesto, [p.x.lugar]: p.x.id } } : g; }
  /** El traje, si se lo lleva puesto. Al elegir la cara o en la tienda, se ve a la persona. */
  private get traje(): Traje | null { const t = ropaDe(this.j)?.traje; return t?.puesto && !this.tienda && !this.prueba && this.pestana !== 'fisico' && (this.pestana !== 'aspecto' || this.entera) ? t : null; }
  private soltar(): void {
    this.figura?.persona.objeto.traverse((o) => { const m = o as unknown as { geometry?: { dispose(): void }; material?: { dispose(): void } }; m.geometry?.dispose(); m.material?.dispose(); });
    this.figura = null;
  }
  /** Dibuja la figura. Lo que lleva cuernos o cresta se achica un poco para que entre en el cuadro. */
  private retratar(): void {
    const g = this.conjunto(this.a.leer().g), t = atuendoDe(g), traje = this.traje, f = fisicoDe(this.j)?.niveles, clave = JSON.stringify([t, g.aspecto, traje?.nombre, f && Object.values(f).map(Math.round)]);
    if (this.figura?.clave !== clave) { this.soltar(); this.figura = { clave, persona: vestir(t, g.aspecto, traje ?? undefined, f) }; this.figura.persona.animar(0, 0, 0, true); this.figura.persona.posar(traje?.postura ?? POSTURA); const { objeto } = this.figura.persona, alto = new Box3().setFromObject(objeto, true).max.y; if (alto > ENTRA) objeto.scale.multiplyScalar(ENTRA / alto); }
    const lienzo = this.j.render.retrato(this.figura!.persona.objeto, this.giro, ANCHO, ALTO, this.pestana === 'aspecto' && !this.entera);
    lienzo.setAttribute('role', 'img');
    lienzo.setAttribute('aria-label', `Vos, con ${Object.values(g.puesto).map((id) => prenda(id)!).filter((x) => x.ese).map((x) => x.nombre.toLowerCase()).join(', ')}`);
    this.espejo.replaceChildren(lienzo);
  }
  /** Después de un clic se dibuja todo de nuevo: el foco vuelve a donde estaba. */
  private hacer(f: () => void, k?: string): void { this.entera = !!k?.startsWith('cuerpo:'); f(); this.pintar(); (k ? this.raiz.querySelector<HTMLElement>(`[data-k="${k}"]`) : null)?.focus(); }
  private con(b: HTMLButtonElement, k: string, elegido?: boolean): HTMLButtonElement { b.dataset.k = k; if (elegido !== undefined) { b.setAttribute('aria-pressed', String(elegido)); b.classList.toggle('elegido', elegido); } return b; }

  private pintar(): void {
    const v = this.a.leer(), g = this.conjunto(v.g), e = estiloDe(g);
    const yo = personajeDe(this.j), solo = this.modo === 'yo' || this.modo === 'nuevo';
    this.titulo.textContent = this.tienda ? 'Tienda de ropa' : this.modo === 'casa' ? 'Tu ropero' : this.modo === 'nuevo' ? '¿Quién sos?' : 'Tu personaje';
    this.cerrar.hidden = this.oro.hidden = this.modo === 'nuevo';
    this.oro.textContent = `● ${v.monedas}`;
    if (solo) this.pie.replaceChildren(nodo('b', '', yo?.nombre || 'Sin nombre todavía'), nodo('small', '', yo?.rasgos.map((id) => rasgo(id)!.nombre).join(' y ') ?? '')); else this.pie.replaceChildren(nodo('b', '', `Estilo ${e.puntos}`), e.combina ? ' · El conjunto combina' : ' · Con tres prendas y sólo dos colores, combina', nodo('small', '', v.fama));
    const trajes = this.modo === 'nuevo' || this.tienda ? [] : ropaDe(this.j)?.trajes?.(this.modo === 'casa') ?? [];
    // Con uno solo se dice qué hace; con varios, en una fila, queda marcado el que se lleva.
    if (trajes.length) this.pie.append(nodo('span', 'trajes', ...(trajes.length > 1 ? ['Trajes'] : []), ...trajes.map((t, i) => { const k = `cuerpo:traje-${i}`, varios = trajes.length > 1; return this.con(boton(varios ? t.nombre : t.puesto ? 'Sacarte el traje' : `Ponerte el traje de ${t.nombre}`, () => this.hacer(() => { this.prueba = null; t.cambiar(); }, k), 'traje'), k, varios ? t.puesto : undefined); })));
    this.raiz.classList.toggle('en-forma', this.pestana === 'forma');
    if (this.pestana !== 'forma') this.retratar();
    const pestanas = nodo('div', 'pestanas', ...([...(solo ? [] : Object.entries(LUGARES)), ['aspecto', 'Tu cara'], ...(fisicoDe(this.j) && !this.tienda && this.modo !== 'nuevo' ? [['fisico', 'Tu físico']] : []), ...(yo ? [['forma', 'Forma de ser']] : [])] as [Pestana, string][]).map(([id, n]) => this.con(boton(n, () => this.hacer(() => { this.pestana = id; this.prueba = null; }, `p:${id}`)), `p:${id}`, id === this.pestana)));
    this.lado.replaceChildren(pestanas, ...(this.pestana === 'aspecto' ? this.cara(v.g.aspecto) : this.pestana === 'fisico' ? this.fisico() : this.pestana === 'forma' ? this.forma(v.monedas) : this.ropa(v, this.pestana)));
    if (this.modo === 'nuevo') this.lado.append(this.empezar());
  }
  private ropa(v: Vista, lugar: Lugar): Node[] {
    const { g } = v, actual = prenda(g.puesto[lugar])!, elegida = this.prueba?.x ?? actual, color = this.prueba?.color ?? g.tiene[actual.id]!, adorno = this.prueba?.adorno ?? g.adornos[actual.id] ?? {}, mia = elegida.id in g.tiene;
    const falta = (x: Prenda) => (!v.gratis && (x.fama ?? 0) > v.nivel ? `Para ${v.niveles[x.fama!]!.toLowerCase()}` : '');
    const lista = PRENDAS.filter((x) => x.lugar === lugar && (this.tienda || x.id in g.tiene)).sort((a, b) => a.precio - b.precio).map((x) => {
      const tengo = x.id in g.tiene, b = boton('', () => this.hacer(() => { this.prueba = x.id === g.puesto[lugar] ? null : { x, color: g.tiene[x.id] ?? x.color, adorno: g.adornos[x.id] ?? {} }; }, x.id), 'prenda');
      b.append(nodo('b', '', x.nombre), nodo('small', '', x.id === g.puesto[lugar] ? 'Puesta' : tengo ? (x.ese ? 'Tuya' : '') : falta(x) || `● ${v.precio(x.precio)}`), nodo('small', 'da', [x.estilo ? `Estilo ${x.estilo}` : '', x.abriga ? 'abriga' : '', x.refresca ? 'fresca' : ''].filter(Boolean).join(', ')));
      return this.con(b, x.id, x === elegida);
    });
    const abajo: Node[] = [];
    const colores = (k: string, nombre: string, elegido: number | undefined, f: (i: number) => void) => nodo('div', 'colores', ...COLORES.map((c, i) => {
      const b = this.con(boton('', () => this.hacer(() => f(i), `${k}:${i}`), 'color'), `${k}:${i}`, i === elegido);
      b.style.background = c.color; b.title = c.nombre; b.setAttribute('aria-label', `${nombre}: ${c.nombre.toLowerCase()}`);
      return b;
    }));
    const probar = (c: number, a: Adorno) => { this.prueba = { x: elegida, color: c, adorno: a }; }, dibujo = adorno.dibujo ?? 'liso', pinta = elegida.dibuja && dibujo !== 'liso', opcion = (t: string, n: Node) => nodo('div', 'opcion', nodo('h3', '', t), n);
    if (elegida.ese && this.tienda) {
      abajo.push(opcion('Color', colores('c', 'Color', color, (i) => probar(i, adorno))));
      if (elegida.dibuja) abajo.push(opcion('Estampado', nodo('div', 'pestanas', ...(Object.entries(DIBUJOS) as [Dibujo, string][]).map(([id, n]) => this.con(boton(n, () => this.hacer(() => { const { dibujo: _, ...resto } = adorno; probar(color, id === 'liso' ? resto : { ...resto, dibujo: id }); }, `d:${id}`)), `d:${id}`, id === dibujo)))));
      if (pinta || elegida.dos) abajo.push(opcion('Segundo color', colores('o', 'Segundo color', adorno.otro, (i) => probar(color, { ...adorno, otro: i }))));
    }
    const cuesta = !mia ? v.precio(elegida.precio) : g.tiene[elegida.id] !== color || !igualAdorno(g.adornos[elegida.id], adorno) ? v.precio(TENIR) : 0, traba = mia ? '' : falta(elegida);
    if (this.prueba) {
      const b = this.con(boton(!mia ? `Comprar por ${cuesta}` : cuesta ? `Cambiarla por ${cuesta}` : elegida.ese ? 'Ponerte esto' : 'Sacarte lo que llevás', () => this.hacer(() => {
        if (!mia) this.a.comprar(elegida, color, adorno); else if (cuesta) this.a.tenir(elegida, color, adorno); else this.a.poner(elegida);
        this.prueba = null;
      }, elegida.id), 'comprar'), 'comprar');
      b.disabled = !!traba || (!v.gratis && cuesta > v.monedas);
      abajo.push(nodo('div', 'accion', b, nodo('small', '', traba ? `Sólo se la venden a gente con fama de ${v.niveles[elegida.fama!]!.toLowerCase()}.` : b.disabled ? `Te faltan ${cuesta - v.monedas} monedas.` : 'Así te queda. Todavía no la pagaste.')));
      if (!cuesta) abajo.at(-1)!.lastChild!.remove();
    }
    return [nodo('div', 'prendas', ...lista), ...abajo, ...(this.tienda ? [] : [nodo('p', 'nota', 'Para comprar, teñir o cambiar un estampado, buscá la tienda de ropa de una ciudad.')])];
  }
  /** Las tres medidas del cuerpo, con lo que las cambia y para qué sirven. */
  private fisico(): Node[] {
    const { niveles, nombre, ayuda } = fisicoDe(this.j)!, tanto = (x: number) => `${Math.round(x * 100)} %`;
    const da: Record<Cual, string> = { fuerza: tanto(ayuda.pica - 1), aguante: tanto(ayuda.paso - 1), grasa: tanto(ayuda.abrigo) };
    return [
      nodo('p', '', 'Contextura ', nodo('b', '', nombre.toLowerCase()), '. Cambia de a poco con lo que hacés.'),
      ...(Object.keys(NOMBRES) as Cual[]).map((k) => {
        const n = niveles[k], x = NOMBRES[k], barra = nodo('div', 'barra', nodo('i'), nodo('span'));
        (barra.firstChild as HTMLElement).style.cssText = `width:${n}%;background:${x.color}`;
        barra.setAttribute('role', 'meter'); barra.setAttribute('aria-label', x.nombre); barra.setAttribute('aria-valuenow', String(Math.round(n))); barra.setAttribute('aria-valuemin', '0'); barra.setAttribute('aria-valuemax', '100');
        return nodo('div', 'medida', nodo('h3', '', x.nombre, nodo('small', '', String(Math.round(n)))), barra, nodo('small', '', `Sube: ${x.sube.toLowerCase()}.`), nodo('small', '', `${x.baja}.`), ...(desvio(n) > 0.02 && da[k] !== '0 %' ? [nodo('small', 'da', `${x.da}: ${da[k]}.`)] : []));
      }),
      nodo('p', 'nota', 'En casa podés entrenar con pesas o con una bolsa de arena. La marca es el cuerpo que elegiste al empezar.'),
    ];
  }
  /** Al empezar: de la cara a la forma de ser, y de ahí a jugar. */
  private empezar(): HTMLElement {
    const cara = this.pestana === 'aspecto', faltan = CUANTOS - (this.elegidos ?? personajeDe(this.j)?.rasgos ?? []).length;
    const sigue = this.con(boton(cara && personajeDe(this.j) ? 'Seguir' : 'Empezar a jugar', () => {
      if (cara && personajeDe(this.j)) return this.hacer(() => { this.pestana = 'forma'; }, 'sigue');
      this.j.ir('juego');
    }, 'comprar'), 'sigue');
    return nodo('div', 'accion', sigue, nodo('small', '', cara ? '' : faltan ? `Podés elegir ${faltan === 1 ? 'uno más' : 'dos'}, o dejarlo para después con ${this.j.entrada.mapa.nombre('personaje')}.` : 'Tu ropa se compra en las ciudades.'));
  }
  private forma(monedas: number): Node[] {
    const yo = personajeDe(this.j)!, l = this.elegidos ?? yo.rasgos, cambio = l.length !== yo.rasgos.length || l.some((x) => !yo.rasgos.includes(x)), { cuesta } = yo;
    const lista = RASGOS.map((x) => {
      const tiene = l.includes(x.id), { lista: queda, traba } = poner(l, x.id), b = this.con(boton('', () => this.hacer(() => { this.elegidos = queda; }, x.id), 'rasgo'), x.id, tiene);
      b.append(nodo('b', '', `${x.signo} ${x.nombre}`), nodo('small', '', `${x.bien}.`), nodo('small', 'da', traba && l.length < CUANTOS ? `${traba}.` : `${x.mal}.`));
      b.disabled = !!traba;
      return b;
    });
    const abajo: Node[] = [];
    if (cambio && this.modo !== 'nuevo') {
      const b = this.con(boton(cuesta ? `Cambiar por ${cuesta}` : 'Ser así', () => this.hacer(() => { if (yo.ser(l)) this.elegidos = null; }, 'ser'), 'comprar'), 'ser');
      b.disabled = cuesta > monedas;
      abajo.push(nodo('div', 'accion', b, nodo('small', '', b.disabled ? `Te faltan ${cuesta - monedas} monedas.` : '')));
    }
    return [nodo('p', '', `Elegí dos rasgos. Cada uno te ayuda en algo y te pide algo a cambio.`), nodo('div', 'rasgos', ...lista), ...abajo];
  }
  private cara(a: Aspecto): Node[] {
    const cambia = (k: string, d: Partial<Aspecto>) => () => this.hacer(() => this.a.aspecto({ ...a, ...d }), k);
    const tonos = (que: 'piel' | 'pelo' | 'ojos', l: readonly string[], nombre: string) => nodo('div', 'colores', ...l.map((c, i) => { const k = `${que}:${i}`, b = this.con(boton('', cambia(k, { [que]: i }), 'color'), k, a[que] === i); b.style.background = c; b.setAttribute('aria-label', `${nombre} ${i + 1}`); return b; }));
    const yo = personajeDe(this.j), nombre = nodo('input', 'nombre');
    nombre.type = 'text'; nombre.maxLength = LARGO; nombre.placeholder = 'Tu nombre'; nombre.value = yo?.nombre ?? ''; nombre.autocomplete = 'off'; nombre.spellcheck = false;
    nombre.setAttribute('aria-label', 'Tu nombre');
    nombre.onchange = () => { yo?.llamarse(nombre.value); nombre.value = yo?.nombre ?? ''; this.pie.firstElementChild!.textContent = yo?.nombre || 'Sin nombre todavía'; };
    nombre.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') nombre.blur(); };
    const dado = this.con(boton('🎲 Al azar', () => this.hacer(() => this.a.aspecto(alAzar()), 'azar')), 'azar');
    const textos = <K extends 'corte' | 'barba' | 'cejas' | 'marca' | 'cuerpo' | 'rostro'>(que: K, l: Readonly<Record<Aspecto[K], string>>) => nodo('div', 'pestanas', ...(Object.entries(l) as [Aspecto[K], string][]).map(([id, n]) => this.con(boton(n, cambia(`${que}:${id}`, { [que]: id })), `${que}:${id}`, a[que] === id)));
    const grupo = (t: string, ...l: Node[]) => nodo('div', 'grupo', nodo('h3', '', t), ...l);
    return [
      nodo('div', 'fila', ...(yo ? [nombre] : []), dado),
      nodo('div', 'grupos', grupo('Piel', tonos('piel', PIELES, 'Piel')), grupo('Ojos', tonos('ojos', OJOS.map((o) => o.color), 'Ojos')), grupo('Pelo', tonos('pelo', PELOS, 'Pelo'), textos('corte', CORTES)), grupo('Forma de la cara', textos('rostro', ROSTROS)), grupo('Cejas', textos('cejas', CEJAS)), grupo('Barba', textos('barba', BARBAS)), grupo('En la cara', textos('marca', MARCAS)), grupo('Contextura', textos('cuerpo', CUERPOS))),
      ...(this.modo === 'nuevo' ? [] : [nodo('p', 'nota', 'Esto es gratis: cambialo cuando quieras.')]),
    ];
  }
}
