import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import { asedioDe } from '../asedio/reglas';
import { platoDe } from '../cocina/platos';
import { Orquesta } from '../feria/musica';
import { celdaDe } from '../pueblo/caminos';
import { entrada, gracioso, invitar, musica, pistas, plano, type Presente, type Silla } from './escena';
import { type Asunto, ASUNTOS, invitadoDe, type Invitado, SABORES } from './gente';
import { armar, frase, guionDe, type Intriga, senasDe } from './intrigas';
import { acierta, AMIGO, BRINDIS, type Cena, type Cita, comoTrata, type Comensal, DISCUTEN, DURA, type Guardado, INTRIGA, LLEGAN, pelea, PLATOS, PLAZO, servir, tratoDe } from './reglas';
import { BUFON, JUGLARA } from './trajes';

type Opciones = Dialogo['opciones'];
const MONEDA = 'base:moneda';
/** Segundos entre una llegada y otra, lo que dura el baile y lo que tardan en irse. */
const ENTRA = 1.4, BAILE = 24, SE_VAN = 40;
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));
const BROMAS: readonly string[] = [
  '«{q} entró al salón con tanta elegancia que la alfombra pidió disculpas.»',
  '«{q} me contó su vida entera. Yo había preguntado la hora.»',
  '«{q} es tan puntual que hoy llegó antes que la invitación.»',
];
type Lugar = { p: Presente; i: Invitado; c: Comensal; silla: Silla };

/** Una cena, desde que llegan hasta que se van. */
export class Banquete {
  readonly cena: Cena;
  readonly mesa: Lugar[] = [];
  fase: 'llegan' | 'mesa' | 'seVan' | 'fin' = 'llegan';
  reloj = 0;
  private juglar: Presente | null = null;
  private bufon: Presente | null = null;
  private orquesta = new Orquesta();
  private faltan: (() => void)[] = [];
  private pistas: Vec3[];
  private puerta: Vec3;
  private espera = 0;
  private baile = 0;
  private intriga: Intriga | null = null;
  private pleito: { quienes: [string, string]; queda: number } | null = null;
  private pistaBufon = '';
  private aviso = false;

  constructor(private j: Juego, private g: Guardado, cita: Cita, salon: ReadonlySet<number>, trono: Vec3, sillas: readonly Silla[], adornos: number, private azar: () => number = Math.random) {
    this.pistas = pistas(j, salon, sillas, trono);
    this.puerta = entrada(j, salon, this.pistas[0] ?? sillas[0]!.pos);
    this.cena = { gente: [], juglar: cita.juglar, bailaron: false, bufon: cita.bufon, broma: null, adornos, intriga: 'nada', discusion: 'nada' };
    cita.quienes.slice(0, sillas.length).forEach((id, n) => this.faltan.push(() => {
      const i = invitadoDe(id)!, c: Comensal = { id, platos: [], charlo: false, suma: 0 }, silla = sillas[n]!;
      const p = invitar(j, i, n, this.puerta, () => { const m = this.enMano(); return m && this.cabe(c, m) ? `Servirle ${platoDe(m)?.nuevo?.nombre ?? j.registro.def(j.registro.num(m)).nombre} a ${i.nombre}` : `Hablar con ${i.nombre}`; }, () => this.usar(l));
      const l: Lugar = { p, i, c, silla };
      this.mesa.push(l); this.cena.gente.push(c);
      p.ir(silla.pos, silla);
      sonar({ tono: 520, hasta: 470, dura: 0.18, onda: 'triangle', volumen: 0.05 });
      if (n < 3) j.avisar(`${i.nombre}: ${i.saluda}`, 3500);
    }));
    // Quienes trabajan van más lejos de la mesa, y dejan libre el centro para bailar.
    const lejos = this.pistas.slice(Math.min(4, this.pistas.length - 1)), a = lejos[0] ?? this.puerta, b = lejos.find((p) => plano(p, a) > 2) ?? this.pistas.find((p) => plano(p, a) > 1) ?? this.puerta;
    if (cita.juglar) this.faltan.push(() => { this.juglar = musica(j, this.puerta, () => this.conJuglar()); this.juglar.ir(a); });
    if (cita.bufon) this.faltan.push(() => { this.bufon = gracioso(j, this.puerta, () => this.conBufon()); this.bufon.ir(b); });
    this.ocupadas = [cita.juglar ? a : null, cita.bufon ? b : null].filter((p): p is Vec3 => !!p);
  }
  private ocupadas: Vec3[];
  get todos(): Presente[] { return [...this.mesa.map((l) => l.p), ...(this.juglar ? [this.juglar] : []), ...(this.bufon ? [this.bufon] : [])]; }
  get queda(): number { return Math.max(0, DURA - this.reloj); }
  get bailando(): boolean { return this.baile > 0; }

  /* ---- La comida ---- */
  private enMano(): string { const { inventario: v, registro: r } = this.j, n = v.actual, id = n && v.cuenta(n) > 0 ? r.def(n).id : ''; return id && platoDe(id) ? id : ''; }
  private cabe(c: Comensal, id: string): boolean { return this.fase === 'mesa' && c.platos.length < PLATOS && !c.platos.some((p) => p.id === id); }
  private nombre(id: string): string { return this.j.registro.def(this.j.registro.num(id)).nombre.toLowerCase(); }
  servir(l: Lugar, id: string): void {
    const { j, g } = this, num = j.registro.num(id);
    if (!l.p.sentado) { j.avisar(`${l.i.nombre} todavía no está en la mesa.`, 2500); return; }
    if (!this.cabe(l.c, id)) { j.avisar(l.c.platos.length >= PLATOS ? `${l.i.nombre} ya no puede más.` : 'Eso ya lo probó. Mejor otra cosa.', 2500); return; }
    if (!j.inventario.gastar(num, 1)) return;
    const cara = servir(l.c, l.i, id);
    g.servido.push(id);
    l.p.poner(num);
    l.p.reaccionar(cara === 'encanta' ? 'rie' : cara === 'mal' ? 'niega' : 'asiente');
    if (cara !== 'bien' && !g.sabe.includes(l.i.id)) g.sabe.push(l.i.id);
    sonar({ tono: cara === 'mal' ? 220 : 620, hasta: cara === 'mal' ? 180 : 760, dura: 0.14, onda: 'triangle', volumen: 0.07 });
    j.avisar(cara === 'encanta' ? `${l.i.nombre}: «¡Esto está buenísimo!» Le gusta ${SABORES[l.i.gusta[0]]} y ${SABORES[l.i.gusta[1]]}.` : cara === 'mal' ? `${l.i.nombre} lo prueba y sonríe con esfuerzo. No le gusta ${SABORES[l.i.odia]}.` : `${l.i.nombre}: «Está rico, gracias.»`, 4000);
  }
  private usar(l: Lugar): void {
    const id = this.enMano();
    if (id && !this.j.jugador.agachado && this.cabe(l.c, id)) this.servir(l, id);
    else this.hablar(l);
  }

  /* ---- La charla ---- */
  private hablar(l: Lugar, dice = ''): void {
    const { j, g } = this, { i, c } = l, otra = (s: string) => this.hablar(l, s), en = this.fase === 'mesa', x = this.intriga, abierta = en && !!x && this.cena.intriga === 'pendiente', riñe = this.pleito?.quienes.includes(i.id);
    const platos = [...new Set(j.inventario.casillas.filter((q) => q.num).map((q) => j.registro.def(q.num).id))].filter((id) => platoDe(id) && this.cabe(c, id)).slice(0, 5);
    const opciones: Opciones = [{ texto: 'Seguí disfrutando' }];
    if (riñe) opciones.push(...this.arreglos(l));
    if (abierta && !x.hablaron.includes(i.id)) opciones.push({ texto: 'Preguntarle qué vio', accion: () => { x.hablaron.push(i.id); otra(frase(x.dichos[i.id]!)); } });
    if (abierta) opciones.push({ texto: 'Creo que fuiste vos', ...(x.hablaron.length < 2 ? { apagada: 'Primero preguntales a dos personas' } : {}), accion: () => this.acusar(l) });
    if (en && !c.charlo) for (const [a, texto] of Object.entries(ASUNTOS) as [Asunto, string][]) opciones.push({ texto, accion: () => {
      c.charlo = true;
      const bien = acierta(i, a);
      c.suma += bien ? 6 : -1;
      if (bien && !g.oyo.includes(i.id)) g.oyo.push(i.id);
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: bien ? 10 : 5, fuente: 'banquete' });
      l.p.reaccionar(bien ? 'rie' : 'asiente');
      otra(bien ? i.charla : '«Ajá. Qué interesante.» Mira el plato. Mejor otro tema, la próxima.');
    } });
    if (en) for (const id of platos) opciones.push({ texto: `Servirle ${this.nombre(id)}`, accion: () => { this.servir(l, id); } });
    j.hablar({
      nombre: i.nombre, oficio: i.oficio, color: i.adorno,
      parrafos: [
        dice || (en ? (c.platos.length ? `Ya comió ${c.platos.map((p) => this.nombre(p.id)).join(' y ')}.` : 'Mira el plato vacío con mucha educación.') : i.saluda),
        ...(g.sabe.includes(i.id) ? [`Le gusta ${SABORES[i.gusta[0]]} y ${SABORES[i.gusta[1]]}. No le gusta ${SABORES[i.odia]}.`] : []),
        ...(abierta ? [senasDe(i), ...(x.hablaron.includes(i.id) && !dice ? [`Dijo: ${frase(x.dichos[i.id]!)}`] : []), ...(i.id === 'ovidia' && tratoDe(g, i.id) >= AMIGO ? [this.soplo()] : [])] : []),
      ],
      avance: { texto: comoTrata(tratoDe(g, i.id)), parte: tratoDe(g, i.id) / 100 }, opciones,
    });
  }

  /* ---- La intriga ---- */
  private soplo(): string { const q = this.mesa.find((l) => l.i.id !== this.intriga!.culpable && l.i.id !== 'ovidia'); return q ? `Se acerca a tu oído: «${q.i.nombre} no fue. Eso lo sé.»` : ''; }
  private acusar(l: Lugar): void {
    const { j, intriga: x, cena } = this;
    if (!x || cena.intriga !== 'pendiente') return;
    const s = guionDe(x.guion)!, con = (t: string) => t.replaceAll('{q}', l.i.nombre);
    if (l.i.id !== x.culpable) {
      cena.intriga = 'mal'; l.c.suma -= 10;
      l.p.reaccionar('enoja');
      acorde(330, 262);
      const q = invitadoDe(x.culpable)!;
      j.hablar({ nombre: l.i.nombre, oficio: l.i.oficio, color: l.i.adorno, parrafos: ['«¿Yo? ¿En tu propia mesa me lo decís?»', `Al rato alguien ata cabos: ${q.nombre} ${s.quien}. Tarde para tu fama de detective.`], opciones: [{ texto: 'Perdón, perdón' }] });
      return;
    }
    const cerrar = (como: 'cuenta' | 'calla') => {
      cena.intriga = como;
      if (como === 'cuenta') { l.c.suma -= 8; for (const o of this.mesa) if (o !== l) { o.c.suma += 4; o.p.reaccionar('rie'); } l.p.reaccionar('niega'); if (x.guion === 'planos') asedioDe(j)?.demorar(3); } else { l.c.suma += 14; l.p.reaccionar('asiente'); }
      acorde(523, 659, 784);
      j.avisar(con(s[como]), 6000);
    };
    j.hablar({ nombre: l.i.nombre, oficio: l.i.oficio, color: l.i.adorno, parrafos: [`Te mira. Mira la puerta. Te vuelve a mirar. Sí: ${l.i.nombre} ${s.quien}.`, 'Si lo contás, el resto de la mesa se divierte. Si te lo guardás, te va a deber una.'], opciones: [{ texto: 'Contarlo delante de toda la mesa', accion: () => cerrar('cuenta') }, { texto: 'Guardarle el secreto', accion: () => cerrar('calla') }] });
  }

  /* ---- Las discusiones ---- */
  private arreglos(l: Lugar): Opciones {
    const { j } = this, q = this.pleito!, otro = this.mesa.find((o) => o !== l && q.quienes.includes(o.i.id))!, par = [l, otro], hay = j.inventario.cuentaDe(MONEDA);
    const fin = (como: 'paz' | 'parte', dice: string) => { this.cena.discusion = como; this.pleito = null; acorde(440, 523); j.avisar(dice, 4500); };
    const paz = () => { for (const o of par) { o.c.suma += 4; o.p.reaccionar('asiente'); } };
    return [
      { texto: 'Poner paz', ...(par.some((o) => o.c.charlo) ? {} : { apagada: 'Todavía no charlaste con ninguna de las dos partes' }), accion: () => { paz(); fin('paz', `${l.i.nombre} y ${otro.i.nombre} se dan la mano. Fuerte, pero se la dan.`); } },
      { texto: `Darle la razón a ${l.i.nombre}`, accion: () => { l.c.suma += 8; otro.c.suma -= 8; l.p.reaccionar('rie'); otro.p.reaccionar('enoja'); fin('parte', `${l.i.nombre} sonríe. ${otro.i.nombre} corta el pan con demasiada fuerza.`); } },
      { texto: `Proponer un brindis (${BRINDIS} monedas)`, ...(hay < BRINDIS ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!j.inventario.gastar(j.registro.num(MONEDA), BRINDIS)) return; paz(); for (const o of this.mesa) { o.c.suma += 2; o.p.reaccionar('rie'); } fin('paz', 'Todos levantan la copa. Nadie se acuerda de por qué discutían.'); } },
    ];
  }

  /* ---- Música y bromas ---- */
  private conJuglar(): void {
    const { j } = this, puede = this.fase === 'mesa' && !this.bailando;
    j.hablar({ nombre: JUGLARA, oficio: 'Juglara', color: '#d9a441', parrafos: [this.cena.bailaron ? '«Hoy hasta las sillas bailaron. Una crujió, pobre.»' : '«Toco lo que pidan, menos la del pato. La del pato no.»', `Está tocando «${this.orquesta.tonada.nombre}».`], opciones: [
      { texto: 'Seguí tocando' },
      { texto: '¡Que baile toda la mesa!', ...(puede ? (this.mesa.some((l) => l.c.platos.length) ? {} : { apagada: 'Nadie baila con la panza vacía' }) : { apagada: this.bailando ? 'Ya están bailando' : 'Todavía no' }), accion: () => this.bailar() },
      { texto: 'Cambiar de canción', accion: () => { this.orquesta.cambiar(); j.avisar(`Suena «${this.orquesta.tonada.nombre}».`, 2500); } },
    ] });
  }
  bailar(): void {
    const libres = this.pistas.filter((p) => this.ocupadas.every((q) => plano(p, q) > 0.9)), usadas: Vec3[] = [];
    let n = 0;
    for (const l of this.mesa) {
      const p = libres.find((q) => usadas.every((u) => plano(q, u) > 1.2));
      if (!l.p.sentado || !p) continue;
      usadas.push(p); l.p.ir(p); l.p.baila = true; n++;
    }
    if (!n) { this.j.avisar('No hay lugar libre para bailar en el salón.', 3500); return; }
    this.baile = BAILE; this.cena.bailaron = true;
    this.j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 20, fuente: 'banquete' });
    this.j.avisar('Corren las sillas y salen a bailar.', 3000);
  }
  private conBufon(): void {
    const { j } = this, serio = this.mesa.find((l) => !l.i.humor);
    this.pistaBufon ||= serio ? `«Un consejo gratis: de ${serio.i.nombre} no se ríe ni su sombra.»` : '«Hoy vino gente de risa fácil. Me voy a aburrir.»';
    const uno = (l: Lugar) => {
      const bien = l.i.humor;
      this.cena.broma = bien ? 'bien' : 'mal';
      l.c.suma += bien ? 5 : -8;
      l.p.reaccionar(bien ? 'rie' : 'enoja');
      this.bufon?.reaccionar(bien ? 'baila' : 'niega');
      if (bien) for (const o of this.mesa) if (o !== l) { o.c.suma += 1; o.p.reaccionar('rie'); }
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: bien ? 15 : 4, fuente: 'banquete' });
      acorde(...(bien ? [660, 880, 1100] : [300, 240]));
      j.avisar(`${BROMAS[Math.floor(this.azar() * BROMAS.length)]!.replace('{q}', l.i.nombre)} ${bien ? 'Toda la mesa se ríe.' : `${l.i.nombre} no se ríe. Se escucha una cuchara caer.`}`, 5500);
    };
    j.hablar({ nombre: BUFON, oficio: 'Bufón', color: '#b8434a', parrafos: [this.cena.broma ? '«Una broma por noche. Dos ya es un discurso.»' : '«¿De quién nos reímos? Con cariño, claro. Casi siempre.»', ...(this.cena.broma ? [] : [this.pistaBufon])], opciones: [{ texto: 'Después te digo' }, ...(this.cena.broma || this.fase !== 'mesa' ? [] : this.mesa.map((l) => ({ texto: `Una broma sobre ${l.i.nombre}`, accion: () => uno(l) })))] });
  }

  /* ---- El tiempo ---- */
  /** Le sacaron la silla o la mesa: se queda de pie, y el plato se levanta. */
  mueble(pos: Vec3): void { for (const l of this.mesa) if (plano(l.silla.pos, pos) < 0.1 || plano(l.silla.mesa, [pos[0] + 0.5, 0, pos[2] + 0.5]) < 0.1) { l.p.levantar(); if (l.p.sentado) l.p.ir(l.silla.pos); } }
  despedir(): void {
    if (this.fase === 'seVan' || this.fase === 'fin') return;
    this.fase = 'seVan'; this.espera = SE_VAN; this.baile = 0; this.pleito = null; this.faltan = [];
    for (const p of this.todos) { p.baila = false; p.toca = false; p.levantar(); p.ir(this.puerta, null, true); }
  }
  /** Devuelve true cuando se terminó el tiempo y hay que sacar la cuenta. */
  actualizar(dt: number): boolean {
    const { j, mesa } = this, u = j.jugador.pos;
    for (const p of this.todos) p.actualizar(dt);
    if (this.juglar?.llego && this.juglar.toca) this.orquesta.actualizar(dt, plano(this.juglar.pos, u));
    if (this.fase === 'llegan') {
      this.reloj += dt;
      if (this.faltan.length && (this.espera -= dt) <= 0) { this.espera = ENTRA; this.faltan.shift()!(); }
      if (!this.faltan.length && (mesa.every((l) => l.p.llego) || this.reloj > LLEGAN)) { for (const l of mesa) l.p.apurar(); this.fase = 'mesa'; this.reloj = 0; acorde(523, 659, 784); j.avisar('Ya están todos en la mesa. Serviles con el plato en la mano, o hablales.', 5500); }
      return false;
    }
    if (this.fase === 'seVan') {
      this.espera -= dt;
      if (this.espera <= 0 || this.todos.every((p) => p.seFue)) this.liberar();
      return false;
    }
    if (this.fase === 'fin') return false;
    const era = this.reloj;
    this.reloj += dt;
    const pasa = (t: number) => era < t && this.reloj >= t;
    if (this.baile > 0 && (this.baile -= dt) <= 0) for (const l of mesa) if (l.p.baila) { l.p.baila = false; l.p.ir(l.silla.pos, this.enPie(l.silla) ? l.silla : null); }
    if (pasa(INTRIGA)) {
      this.intriga = armar(mesa.map((l) => l.i), this.g.vistas, this.azar);
      if (this.intriga) {
        this.g.vistas = [...this.g.vistas.slice(-4), this.intriga.guion]; this.cena.intriga = 'pendiente';
        sonar({ tono: 392, hasta: 370, dura: 0.5, onda: 'triangle', volumen: 0.07 });
        j.avisar(`${guionDe(this.intriga.guion)!.titulo}. ${guionDe(this.intriga.guion)!.pasa} Preguntá qué vieron: miente una sola persona, la que lo hizo.`, 9000);
      }
    }
    if (pasa(DISCUTEN)) {
      const q = pelea(mesa.map((l) => l.i.id));
      if (q) { this.pleito = { quienes: q, queda: PLAZO }; for (const l of mesa) if (q.includes(l.i.id)) l.p.reaccionar('enoja'); j.avisar(`${invitadoDe(q[0])!.nombre} y ${invitadoDe(q[1])!.nombre} empezaron a discutir. Hablá con cualquiera de los dos lados antes de que vuele un pan.`, 6000); }
    }
    if (this.pleito && (this.pleito.queda -= dt) <= 0) {
      for (const l of mesa) if (this.pleito.quienes.includes(l.i.id)) { l.c.suma -= 5; l.p.reaccionar('enoja'); }
      this.pleito = null; this.cena.discusion = 'mal';
      j.avisar('Voló un pan. Después otro. Se hizo un silencio incómodo.', 4000);
    }
    if (!this.aviso && !this.pleito && !this.bailando && this.reloj > DISCUTEN && this.cena.intriga !== 'pendiente' && mesa.every((l) => l.c.platos.length >= PLATOS && l.c.charlo)) { this.aviso = true; j.avisar('La mesa está contenta. Cuando quieras, despedí a la gente desde el trono.', 5000); }
    return this.reloj >= DURA;
  }
  private enPie(s: Silla): boolean { return !!this.j.mundo.get(...s.pos) && !!celdaDe(this.j.mundo, s.pos); }
  get apura(): string { return this.pleito ? 'Hay una discusión' : this.cena.intriga === 'pendiente' ? guionDe(this.intriga!.guion)!.titulo : ''; }
  liberar(): void { for (const p of this.todos) p.liberar(); this.mesa.length = 0; this.juglar = this.bufon = null; this.fase = 'fin'; }
}
