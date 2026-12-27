import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Bloque, Dialogo, Trato, Vec3 } from '../../motor/tipos';
import type { Cosas } from './economia';
import { ANILLO } from './familia';
import type { Datos } from './gente';
import { acercar, AMIGOS, amanecer, amigar, buscar, casar, deAlguien, elOtro, evocar, limpiar, logrado, madurar, PLAZO, recordar, renovar, seNota, sigue, type DatosLazos, type Pedido, type Suceso, type TipoPedido } from './lazos';
import type { Pueblo } from './pueblo';
import type { DatosReino } from './reino';
import { soles } from './tratos';
import { anotar, dibujados, corazones, querer } from './vida';

type Opcion = Dialogo['opciones'][number];
/** «Oriana y Bruno», pero «Oriana e Hilario». */
export const yCon = (a: string, b: string): string => `${a} ${/^h?i(?!e)/i.test(b) ? 'e' : 'y'} ${b}`;
const CALIDO = '#ffd9a0';
/** Amistad y soles por cumplir una promesa, amistad por ayudar sin haberlo prometido, y la que se pierde al fallar. */
const CUMPLIR = 16, PAGA = 8, AYUDAR = 8, FALLAR = 10;
/** Segundos entre que amanece y la primera noticia, y entre una y otra. */
const NOTICIA = 7;
/** Metros al estandarte en los que se nota un adorno nuevo. */
const PLAZA = 14;

/** Amistades, peleas y casamientos entre vecinos; lo que recuerdan de quien juega y lo que piden por lo que les pasa. Las reglas están en `lazos.ts`. */
export class Convivencia {
  private noticias: string[] = [];
  private espera = 0;
  readonly celosos = new Set<number>();

  constructor(private g: DatosReino, private pueblos: () => readonly Pueblo[], private r: Registro) {}
  private get l(): DatosLazos { return this.g.lazos; }
  private get dia(): number { return this.g.vida.dia; }
  private objeto(id: string): string { return this.r.def(this.r.num(id)).nombre; }
  private quien(id: number | null): Datos | undefined { for (const p of this.g.pueblos) { const d = p.gente.find((x) => x.id === id); if (d) return d; } return undefined; }
  private nombre(id: number | null): string { return this.quien(id)?.nombre ?? 'alguien'; }
  private lista(c: Cosas): string { return Object.entries(c).map(([id, k]) => `${k} × ${this.objeto(id)}`).join(' y '); }
  /** Lo que se pide, en pocas palabras. */
  private que(p: Pedido): string {
    const otro = this.nombre(p.con);
    return ({ cama: 'una cama', comida: 'comida para el pueblo', material: 'material para trabajar', puesto: 'un puesto de trabajo', paces: `hacer las paces con ${otro}`, anillo: 'un anillo', juntos: 'una casa con dos camas', luz: 'luz en la puerta', detalle: `un regalo para ${otro}` } satisfies Record<TipoPedido, string>)[p.tipo];
  }
  /** Lo mismo, contado cuando ya se hizo. */
  private hizo(p: Pedido): string {
    const otro = this.nombre(p.con);
    return ({ cama: 'me hiciste lugar en una casa', comida: 'trajiste comida cuando no había', material: 'conseguiste lo que me faltaba para trabajar', puesto: 'me armaste un puesto de trabajo', paces: `hablaste con ${otro} por mí`, anillo: 'nos trajiste el anillo', juntos: `nos diste una casa a ${otro} y a mí`, luz: 'pusiste luz en mi puerta', detalle: `le llevaste mi regalo a ${otro}` } satisfies Record<TipoPedido, string>)[p.tipo];
  }
  private pide(p: Pedido): string[] {
    const otro = this.nombre(p.con), cosas = p.tipo === 'comida' ? '' : this.lista(p.pide), l = p.con === null ? undefined : buscar(this.l, p.de, p.con);
    return ({
      cama: ['Me quedé sin dónde dormir. No quiero irme de acá.', '¿Me hacés un lugar? Con una cama libre en una casa terminada me arreglo.'],
      comida: ['Hoy más de uno se levantó de la mesa con hambre, y con hambre todos discuten.', `Harían falta ${p.pide.porciones} porciones en el almacén. Arándanos, zanahorias, pescado, lo que haya.`],
      material: [`Estoy de brazos cruzados: en el almacén no hay con qué trabajar.`, `¿Conseguís ${cosas}? Dejalo en el almacén, que yo lo encuentro.`],
      puesto: ['Miro trabajar a los demás y me da no sé qué. Yo también quiero hacer lo mío.', '¿Me armás un puesto de trabajo?'],
      paces: [`Con ${otro} no nos hablamos. Empezó por ${l?.motivo || 'una pavada'}, y ahora ninguno afloja.`, `Me da vergüenza ir. ¿Le llevarías ${cosas} de mi parte?`],
      anillo: [`¿Te cuento algo? Con ${otro} nos queremos casar.`, 'Lo único que nos falta es un anillo. Se arma en la mesa de trabajo con 4 de oro y un diamante.'],
      juntos: [`Con ${otro} nos casamos, y seguimos durmiendo en casas distintas.`, '¿Nos hacés una casa con dos camas? O agregá una cama en la que ya tenemos.'],
      luz: ['De noche, la puerta de mi casa queda a oscuras. Anoche escuché algo rascando.', '¿Pondrías una lámpara cerca de la entrada?'],
      detalle: [`${otro} estuvo cuando lo necesité, y le quiero dar algo.`, `Sé que le encanta, pero no tengo de dónde sacarlo: ${cosas}. ¿Se lo llevás de mi parte?`],
    } satisfies Record<TipoPedido, string[]>)[p.tipo];
  }

  /* ---- Charlas ---- */
  /** Lo que alguien cuenta de los demás, lo que recuerda de quien juega y lo que necesita. */
  charla(j: Juego, p: Pueblo, d: Datos): { parrafos: string[]; opciones: Opcion[] } {
    const parrafos: string[] = [], opciones: Opcion[] = [], pedido = this.l.pedidos.find((x) => x.de === d.id);
    const recuerdo = evocar(this.l, d, p.g.id, this.dia), cuenta = this.cuenta(d, p);
    if (recuerdo) parrafos.push(recuerdo);
    if (cuenta && (!recuerdo || !pedido)) parrafos.push(cuenta);
    if (pedido && !pedido.prometido) { parrafos.push('Hay algo que quería pedirte, si tenés un rato.'); opciones.push({ texto: 'Contame qué pasa', accion: () => this.escuchar(j, d, pedido) }); }
    else if (pedido) {
      const quedan = PLAZO - (this.dia - pedido.dia);
      parrafos.push(`Cuento con vos por lo que me prometiste: ${this.que(pedido)}. ${quedan > 1 ? `Me arreglo por ${quedan} días más.` : 'Ojalá sea hoy.'}`);
      if (pedido.tipo === 'anillo' && j.inventario.cuentaDe(ANILLO)) opciones.push({ texto: 'Darle el anillo', accion: () => this.anillo(j, p, d, pedido) });
    }
    // Lo que le mandan otros.
    for (const x of this.l.pedidos) if (x.con === d.id && x.prometido && (x.tipo === 'paces' || x.tipo === 'detalle')) {
      const id = Object.keys(x.pide)[0]!;
      if (j.inventario.cuentaDe(id) >= x.pide[id]!) opciones.push({ texto: `Darle ${this.objeto(id).toLowerCase()} de parte de ${this.nombre(x.de)}`, accion: () => this.llevar(j, d, x) });
    }
    return { parrafos, opciones };
  }
  private cuenta(d: Datos, p: Pueblo): string | undefined {
    const suyos = deAlguien(this.l, d.id).filter((l) => (l.estado !== 'nada' || l.puntos >= AMIGOS) && p.g.gente.some((x) => x.id === elOtro(l, d.id)));
    if (!suyos.length) return undefined;
    // Una pelea o un noviazgo ocupan más la cabeza que una amistad de siempre.
    const fuertes = suyos.filter((l) => l.estado !== 'nada'), de = fuertes.length && Math.random() < 0.75 ? fuertes : suyos, l = de[Math.floor(Math.random() * de.length)]!, otro = this.nombre(elOtro(l, d.id));
    const frases = {
      nada: [`Con ${otro} nos entendemos sin hablar.`, `Anoche nos quedamos hasta tarde charlando con ${otro}.`, `Si no fuera por ${otro}, acá me aburriría bastante.`],
      pelea: [`A ${otro} ni me lo nombres. Todavía me dura el enojo por ${l.motivo}.`, `Si ves a ${otro}, decile que no estoy. Fue por ${l.motivo}, y tengo razón.`],
      novios: [`¿Se nota mucho? Con ${otro} estamos de novios.`, `Le estoy guardando a ${otro} el mejor lugar para ver el atardecer.`],
      casados: [`Desde que me casé con ${otro}, hasta el pan sale mejor.`, `${otro} ronca. No le digas que te conté.`],
    }[l.estado];
    return frases[Math.floor(Math.random() * frases.length)];
  }
  private decir(j: Juego, d: Datos, parrafos: string[], opciones: Opcion[] = [{ texto: 'Hasta luego' }], tratos: Trato[] = []): void {
    j.hablar({ nombre: d.nombre, color: CALIDO, avance: { texto: dibujados(corazones(d)), parte: d.amistad / 100 }, parrafos, opciones, tratos });
  }
  private escuchar(j: Juego, d: Datos, p: Pedido): void {
    const entrega = !seNota(p.tipo);
    this.decir(j, d, this.pide(p), [
      { texto: 'Te lo prometo', accion: () => { p.prometido = true; p.dia = this.dia; j.eventos.emitir('contadores', undefined); j.eventos.emitir('inventario', undefined); j.guardar(); this.decir(j, d, [`Gracias. Con que sea en ${PLAZO} días, está bien.`], [{ texto: 'Dalo por hecho' }]); } },
      { texto: 'No puedo prometerte nada', accion: () => this.decir(j, d, ['Está bien. Prefiero eso a una promesa en el aire.']) },
    ], entrega ? [{ pide: Object.entries(p.pide).map(([id, cantidad]) => ({ id, cantidad, hay: j.inventario.cuentaDe(id) })), da: [{ signo: '♥', color: '#ff5a6e', que: 'Amistad', cantidad: 1 }], detalle: p.con === null || p.tipo === 'anillo' ? '' : `Para ${this.nombre(p.con)}` }] : []);
  }
  private llevar(j: Juego, d: Datos, p: Pedido): void {
    const id = Object.keys(p.pide)[0]!, l = buscar(this.l, p.de, d.id), de = this.quien(p.de);
    if (!l || !de || !j.inventario.gastar(this.r.num(id), p.pide[id])) return;
    if (p.tipo === 'paces') {
      amigar(l, this.dia, 20);
      for (const [a, b] of [[de, d], [d, de]] as const) recordar(this.l, { quien: a.id, pueblo: p.pueblo, tipo: 'paces', que: b.nombre, dia: this.dia });
      querer(d, AYUDAR);
    } else acercar(l, 15);
    this.cumplir(j, p, p.tipo !== 'paces');
    this.alegrar(j, d.pos);
    this.decir(j, d, p.tipo === 'paces' ? [`¿De ${de.nombre}? …Es lo que más me gusta. Y se acordó.`, 'Decile que pase cuando quiera. Bueno, mejor voy yo.'] : [`¿${de.nombre} te mandó con esto? No tenía por qué. Qué lindo.`], [{ texto: 'Me alegro' }]);
  }
  private anillo(j: Juego, p: Pueblo, d: Datos, pedido: Pedido): void {
    const l = buscar(this.l, pedido.de, pedido.con!), otro = this.quien(pedido.con);
    if (!l || !otro || !j.inventario.gastar(this.r.num(ANILLO))) return;
    casar(l, this.dia);
    for (const [a, b] of [[otro, d], [d, otro]] as const) recordar(this.l, { quien: a.id, pueblo: pedido.pueblo, tipo: 'boda', que: b.nombre, dia: this.dia });
    querer(otro, CUMPLIR);
    this.cumplir(j, pedido, false);
    this.boda(j, p, l.a, l.b);
    this.decir(j, d, ['Es… es perfecto. Me tiemblan las manos.', `¡${otro.nombre}! ¡Vení! ¡Que venga todo el pueblo!`], [{ texto: '¡Que vivan!' }]);
  }
  private boda(j: Juego, p: Pueblo, a: number, b: number): void {
    anotar(this.g.vida, `Se casaron ${yCon(this.nombre(a), this.nombre(b))}.`);
    p.festejo(j);
    p.revisa = 0;
    [392, 494, 587, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.07, demora: i * 0.15 }));
  }
  private alegrar(j: Juego, [x, y, z]: Vec3): void { j.render.particulas.estallar([x - 0.5, y + 1.3, z - 0.5], { arriba: '#ff7d8f', lado: '#ffd0d6' }, 14); }

  /* ---- Pedidos ---- */
  private cumplir(j: Juego, p: Pedido, recuerda = true): void {
    const d = this.quien(p.de);
    this.l.pedidos = this.l.pedidos.filter((x) => x !== p);
    if (!d) return;
    querer(d, p.prometido ? CUMPLIR : AYUDAR);
    if (p.prometido) this.g.soles += PAGA;
    if (recuerda) recordar(this.l, { quien: d.id, pueblo: p.pueblo, tipo: p.prometido ? 'promesa' : 'ayuda', que: this.hizo(p), dia: this.dia });
    this.alegrar(j, d.pos);
    [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.25, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
    j.avisar(p.prometido ? `Cumpliste con ${d.nombre}: ${this.que(p)}. Te da ${soles(PAGA)} y no se va a olvidar.` : `${d.nombre} nota lo que hiciste: ${this.que(p)}.`, 5000);
    j.eventos.emitir('contadores', undefined);
    j.eventos.emitir('inventario', undefined);
    j.guardar();
  }
  /** Mira si algo de lo pedido ya está hecho. */
  revisar(j: Juego, p: Pueblo): void {
    const mios = this.l.pedidos.filter((x) => x.pueblo === p.g.id);
    if (!mios.length || !p.g.estandarte) return;
    const s = p.situacion(j);
    for (const x of mios) {
      if (sigue(this.l, x, s)) continue;
      // La comida y el material pueden haberlos juntado los vecinos: sólo cuentan si se prometieron.
      if (seNota(x.tipo) && logrado(x, s) && (x.prometido || (x.tipo !== 'comida' && x.tipo !== 'material'))) this.cumplir(j, x);
      else { this.l.pedidos = this.l.pedidos.filter((y) => y !== x); j.eventos.emitir('inventario', undefined); }
    }
  }
  /** Las promesas pendientes, para la lista de la pantalla. */
  renglones(j: Juego): { titulo: string; detalle: string; listo: boolean }[] {
    return this.l.pedidos.filter((p) => p.prometido).map((p) => {
      const quedan = PLAZO - (this.dia - p.dia), listo = !seNota(p.tipo) && Object.entries(p.pide).every(([id, k]) => j.inventario.cuentaDe(id) >= k);
      const que = p.tipo === 'paces' || p.tipo === 'detalle' ? `llevarle ${this.lista(p.pide)} a ${this.nombre(p.con)}` : p.tipo === 'material' ? `${this.lista(p.pide)} en el almacén` : p.tipo === 'comida' ? `${p.pide.porciones} porciones en el almacén` : this.que(p);
      return { titulo: `${this.nombre(p.de)}:`, detalle: `${que} (${quedan > 1 ? `${quedan} días` : 'último día'})`, listo };
    });
  }

  /* ---- Días ---- */
  /** Quienes ya vivían acá antes de que hubiera lazos se conocen de hace rato. */
  iniciar(j: Juego): void {
    if (this.l.lazos.length) return;
    for (const p of this.pueblos()) if (p.g.gente.length > 1 && this.dia > 1) {
      const s = p.situacion(j);
      madurar(this.l, s, Math.min(6, this.dia - 1), Math.random);
    }
  }
  amanecer(j: Juego): void {
    const ids = new Set(this.g.pueblos.flatMap((p) => p.gente.map((d) => d.id)));
    limpiar(this.l, ids, new Set(this.g.pueblos.map((p) => p.id)), this.dia);
    for (const p of this.pueblos()) {
      if (!p.g.estandarte || !p.g.gente.length) continue;
      const s = p.situacion(j), sucesos = amanecer(this.l, s, Math.random);
      for (const x of sucesos) if (x.tipo === 'boda') this.boda(j, p, x.a, x.b);
      const noticias = sucesos.map((x) => this.noticia(x)).filter(Boolean);
      if (noticias.length) this.noticias.push(`${p.g.nombre}: ${noticias.join(' ')}`);
      for (const rota of renovar(this.l, s, ANILLO, 2, Math.random)) {
        const d = this.quien(rota.de)!;
        d.amistad = Math.max(0, d.amistad - FALLAR);
        recordar(this.l, { quien: d.id, pueblo: rota.pueblo, tipo: 'falla', que: this.que(rota), dia: this.dia });
        this.noticias.push(`${d.nombre} se quedó esperando lo que le prometiste: ${this.que(rota)}.`);
      }
      const nuevos = this.l.pedidos.filter((x) => x.pueblo === p.g.id && x.dia === this.dia && !x.prometido);
      if (nuevos.length) this.noticias.push(`${nuevos.map((x) => this.nombre(x.de)).reduce(yCon)} ${nuevos.length > 1 ? 'quieren' : 'quiere'} pedirte algo en ${p.g.nombre}.`);
    }
    this.espera = NOTICIA;
    j.eventos.emitir('inventario', undefined);
  }
  private noticia({ tipo, a, b }: Suceso): string {
    const los = yCon(this.nombre(a), this.nombre(b));
    return { amistad: '', pelea: `${los} se pelearon.`, paces: `${los} hicieron las paces.`, novios: `${los} están de novios.`, boda: `¡${los} se casan hoy!` }[tipo];
  }
  actualizar(j: Juego, dt: number): void {
    if (!this.noticias.length || (this.espera -= dt) > 0) return;
    this.espera = NOTICIA;
    j.avisar(this.noticias.shift()!, 6000);
  }

  /* ---- Lo que hace quien juega ---- */
  regalo(d: Datos, id: string): void { const p = this.g.pueblos.find((x) => x.gente.includes(d)); if (p) recordar(this.l, { quien: d.id, pueblo: p.id, tipo: 'regalo', que: this.objeto(id).toLowerCase(), dia: this.dia }); }
  deTodos(pueblo: number, tipo: 'fiesta' | 'defensa' | 'obra', que = ''): void { recordar(this.l, { quien: null, pueblo, tipo, que, dia: this.dia }); }
  /** Un adorno o una luz cerca de la plaza. */
  puso(p: Pueblo, bloque: Bloque, [x, , z]: Vec3): void {
    const e = p.g.estandarte;
    if (e && p.g.gente.length && (bloque.luz || /^(muebles|vecindad):/.test(bloque.id)) && Math.hypot(e[0] - x, e[2] - z) < PLAZA) this.deTodos(p.g.id, 'obra', bloque.nombre.toLowerCase());
  }
  /** Le sacaron la cama a alguien. */
  rompio(d: Datos, pueblo: number): void { d.amistad = Math.max(0, d.amistad - 4); recordar(this.l, { quien: d.id, pueblo, tipo: 'rotura', que: '', dia: this.dia }); }

  /** Para el diario: cómo se lleva la gente. */
  resumen(): string[] {
    const que = { pelea: 'no se hablan', novios: 'están de novios', casados: 'se casaron', nada: 'son amigos' }, orden = { pelea: 0, novios: 1, casados: 2, nada: 3 };
    return this.l.lazos.filter((l) => l.estado !== 'nada' || l.puntos >= AMIGOS).sort((a, b) => orden[a.estado] - orden[b.estado] || b.puntos - a.puntos).slice(0, 14)
      .map((l) => `${yCon(this.nombre(l.a), this.nombre(l.b))} ${que[l.estado]}${l.estado === 'pelea' ? ` por ${l.motivo}` : ''}.`);
  }
}
