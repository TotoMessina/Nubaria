import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Trato } from '../../motor/tipos';
import { COMIDA, LABORES, porciones, PRECIOS } from './economia';
import { alguienNuevo, oficioDe, otroNombreDe, type Datos } from './gente';
import type { Convivencia } from './convivencia';
import { enamorado } from './lazos';
import type { Puente } from './puente';
import type { Pueblo } from './pueblo';
import { vecinosDe, type DatosReino } from './reino';
import { soles } from './tratos';
import { AMIGO, anotar, BEBE, CHARLA, corazones, CORAZONES, CRECE, dibujados, dicho, ENTRE_FIESTAS, enCasa, esNino, ganados, gustoDe, idDe, MAX_HIJOS, querer, semillaDeCria, SOLES_TITULO, tituloDe, TITULOS, TITULOS_POR_CORAZON, vale } from './vida';

export const ANILLO = 'pueblo:anillo', DIARIO = 'pueblo:diario';
type Opcion = Dialogo['opciones'][number];
/** Falta en las pruebas que no arman un mundo. */
const puente = (j: Juego) => (j.datos as Juego['datos'] | undefined)?.pueblo as Puente | undefined;
const ROSA = '#ff9fae', PAPEL = '#e9d3a8';
/** De cada cuánto un amigo te guarda algo, y lo que cuesta una fiesta. */
const DETALLE = 0.35, COSTO_FIESTA = 10;

/** Amistades, pareja, crías y títulos: todo lo que se hace charlando. */
export class Familia {
  constructor(private g: DatosReino, private pueblos: () => readonly Pueblo[], private r: Registro, private convivencia?: Convivencia) {}
  private get v() { return this.g.vida; }
  private nombre(id: string): string { return this.r.def(this.r.num(id)).nombre; }
  private get gente(): Datos[] { return this.g.pueblos.flatMap((p) => p.gente); }
  private get hijos(): Datos[] { return this.gente.filter((d) => d.hijo); }
  /** El pueblo donde está tu casa. */
  private get hogar(): Pueblo | undefined { return this.pueblos().find((p) => p.casaMia); }
  private gusto(d: Datos): string { return gustoDe(d, (id) => this.r.existe(id)); }
  private alegrar(j: Juego, d: Datos): void {
    const [x, y, z] = d.pos;
    j.render.particulas.estallar([x - 0.5, y + 1.3, z - 0.5], { arriba: '#ff7d8f', lado: '#ffd0d6' }, 14);
    [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.25, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
  }
  private avance(d: Datos): Dialogo['avance'] {
    const n = corazones(d);
    return { texto: `${dibujados(n)}${d.id === this.v.pareja ? ' Tu pareja' : d.hijo ? ' Tu familia' : n >= AMIGO ? ' Amistad' : ''}`, parte: d.amistad / (CORAZONES * 20) };
  }

  /* ---- Charlas ---- */
  /** Lo que cambia en la charla de alguien según cuánto te conoce. */
  charla(j: Juego, d: Datos): { parrafos: string[]; opciones: Opcion[]; avance: Dialogo['avance'] } {
    const { v } = this, conocido = d.hablo > 0, primera = d.hablo !== v.dia, antes = corazones(d), parrafos: string[] = [];
    if (primera) { d.hablo = v.dia; querer(d, CHARLA); }
    const n = corazones(d), titulo = tituloDe(v);
    if (titulo && primera && conocido && !d.hijo && d.id !== v.pareja) parrafos.push(`¡Buen día, ${titulo}!`);
    const algo = dicho(v, d, Math.random);
    if (algo) parrafos.push(algo);
    if (n >= 1 && !esNino(d) && (antes < 1 || Math.random() < 0.25)) parrafos.push(`¿Sabés qué me encanta? ${this.nombre(this.gusto(d))}.`);
    if (primera) {
      const da = d.id === v.pareja ? 'jardin:compota' : n >= AMIGO && !esNino(d) && Math.random() < DETALLE ? Object.keys(LABORES[d.oficio]!.hace[0]!)[0] : undefined;
      if (da && this.r.existe(da)) { const k = d.id === v.pareja ? 1 : 2; j.inventario.sumar(this.r.num(da), k); parrafos.push(`Te guardé esto. (Recibiste ${k} × ${this.nombre(da)})`); }
    }
    const opciones: Opcion[] = [];
    if (d.dio !== v.dia) opciones.push({ texto: 'Hacerle un regalo', accion: () => this.regalar(j, d) });
    if (!d.hijo && v.pareja === null && n >= CORAZONES && !enamorado(this.g.lazos, d.id) && (puente(j)?.propone?.(d) ?? true)) opciones.push({ texto: 'Proponerle compartir la vida', accion: () => this.proponer(j, d) });
    if (d.id === v.pareja) opciones.push(...(!v.llega && this.hijos.length < MAX_HIJOS ? [{ texto: 'Agrandar la familia', accion: () => this.agrandar(j, d) }] : []), { texto: 'Hablar de nosotros', accion: () => this.nosotros(j, d) });
    if (d.hijo) opciones.push({ texto: 'Cambiarle el nombre', accion: () => this.renombrar(j, d) });
    if (primera) j.guardar();
    return { parrafos, opciones, avance: this.avance(d) };
  }
  private renombrar(j: Juego, d: Datos): void {
    d.nombre = otroNombreDe(d.nombre, this.gente.map((x) => x.nombre));
    j.guardar();
    this.decir(j, d, [`¿${d.nombre}? ¡Me gusta!`], [{ texto: 'Te queda bien' }, { texto: 'Mejor otro', accion: () => this.renombrar(j, d) }]);
  }
  private decir(j: Juego, d: Datos, parrafos: string[], opciones: Opcion[] = [{ texto: 'Hasta luego' }]): void {
    j.hablar({ nombre: d.nombre, color: ROSA, avance: this.avance(d), parrafos, opciones });
  }

  regalar(j: Juego, d: Datos): void {
    const gusto = this.gusto(d), sabe = corazones(d) >= 1;
    const ids = [...j.inventario.cantidades].filter(([, k]) => k > 0).map(([n]) => this.r.def(n).id).filter((id) => PRECIOS[id] || COMIDA[id]);
    ids.sort((a, b) => (sabe ? +(b === gusto) - +(a === gusto) : 0) || +!!COMIDA[b] - +!!COMIDA[a] || this.nombre(a).localeCompare(this.nombre(b)));
    const trato = (id: string): Trato => ({ pide: [{ id, cantidad: 1 }], da: [{ signo: '♥', color: '#ff5a6e', que: 'Amistad', cantidad: 1 }], detalle: `${this.nombre(id)}${sabe && id === gusto ? ': le encanta' : ''}` });
    this.decir(j, d, [ids.length ? '¿Para mí? ¿Qué es?' : 'No llevás nada para regalar. Sirven la comida, las flores, las piedras lindas y los materiales.'], [
      { texto: ids.length ? 'Ahora no' : 'Ya vuelvo' },
      ...ids.map((id) => ({ texto: this.nombre(id), trato: trato(id), accion: () => this.dar(j, d, id) })),
    ]);
  }
  private dar(j: Juego, d: Datos, id: string): void {
    const { v } = this, gusto = this.gusto(d), antes = corazones(d);
    if (d.dio === v.dia || !j.inventario.gastar(this.r.num(id))) return;
    d.dio = v.dia;
    v.regalos++;
    j.eventos.emitir('logro', { que: 'regalar', quien: idDe(d) });
    this.convivencia?.regalo(d, id);
    querer(d, vale(id, gusto, !!COMIDA[id]));
    this.alegrar(j, d);
    const n = corazones(d);
    if (n > antes && n === AMIGO && !d.hijo) anotar(v, `Con ${d.nombre} nació una amistad.`);
    this.decir(j, d, [
      id === gusto ? `¡${this.nombre(id)}! ¿Cómo supiste? Es lo que más me gusta.` : COMIDA[id] ? '¡Qué rico! Lo voy a comer despacio, para que dure.' : 'Qué lindo detalle. Ya sé dónde ponerlo.',
      ...(n > antes ? [n === CORAZONES ? 'No tengo a nadie más cerca que vos.' : n === AMIGO ? 'Ya te considero de mi gente. Voy a trabajar con más ganas.' : ''] : []),
    ].filter(Boolean));
    j.guardar();
  }

  /* ---- Pareja y crías ---- */
  proponer(j: Juego, d: Datos): void {
    const { v } = this, h = this.hogar, falta = [
      ...(j.inventario.cuentaDe(ANILLO) ? [] : ['un anillo, que se arma en la mesa de trabajo con 4 de oro y un diamante']),
      ...(!h ? ['una casa tuya terminada'] : h.casaMia!.length < 2 ? ['otra cama en tu casa'] : []),
    ];
    if (falta.length) return this.decir(j, d, [`Todavía no es el momento. Te falta ${falta.join(' y ')}.`], [{ texto: 'Ya va a llegar' }]);
    this.decir(j, d, ['¿Por qué me mirás así?'], [
      { texto: 'Dejalo para otro día' },
      { texto: 'Darle el anillo', accion: () => {
        if (v.pareja !== null || d.hijo || !j.inventario.gastar(this.r.num(ANILLO))) return;
        v.pareja = d.id;
        anotar(v, `${d.nombre} y vos empezaron una vida juntos.`);
        this.reunir(j);
        h!.revisar(j);
        h!.festejo(j);
        this.alegrar(j, d);
        [392, 494, 587, 784, 988, 1175].forEach((tono, i) => sonar({ tono, dura: 0.8, volumen: 0.08, demora: i * 0.16 }));
        j.guardar();
        this.decir(j, d, ['Sí. Claro que sí. Hace rato que te quería decir lo mismo.', `${h!.enCasaMia(d) ? 'Llevo mis cosas a tu casa hoy' : `Me mudo a ${h!.g.nombre} en cuanto haya una cama libre`}. ¡Y que lo festeje todo el pueblo!`], [{ texto: 'Vamos a casa' }]);
      } },
    ]);
  }
  private agrandar(j: Juego, d: Datos): void {
    this.decir(j, d, ['¿Alguien más en casa? Yo ya le había pensado un rincón.', 'Hace falta una cama libre en nuestra casa. Al amanecer siguiente llega.'], [
      { texto: 'Esperemos un poco' },
      { texto: 'Tengamos un bebé', accion: () => { this.esperar(false); this.alegrar(j, d); j.guardar(); } },
      { texto: 'Adoptemos a alguien más grande', accion: () => { this.esperar(true); this.alegrar(j, d); j.guardar(); } },
    ]);
  }
  private esperar(adopta: boolean): void { this.v.llega = true; this.v.adopta = adopta; for (const p of this.pueblos()) p.revisa = 0; }
  /** También se puede formar una familia sin pareja. */
  private adoptar(j: Juego): void {
    const casa = !!this.hogar, hoja = (parrafos: string[], opciones: Opcion[]) => j.hablar({ nombre: 'Adoptar', color: PAPEL, parrafos, opciones });
    if (!casa) return hoja(['Primero hace falta una casa tuya terminada, con otra cama.'], [{ texto: 'Volver', accion: () => this.diario(j) }]);
    hoja(['Hay chicos que buscan una casa donde crecer.', 'Llega al amanecer siguiente, si en tu casa hay una cama libre. Va a necesitar que le dediques un rato cada día.'], [
      { texto: 'Mejor más adelante', accion: () => this.diario(j) },
      { texto: 'Que venga a casa', accion: () => { this.esperar(true); j.guardar(); this.diario(j); } },
    ]);
  }
  private nosotros(j: Juego, d: Datos): void {
    const { v } = this;
    this.decir(j, d, ['Decime. Te escucho.'], [
      { texto: 'Nada, que te quiero' },
      { texto: 'Seguir por caminos separados', accion: () => this.decir(j, d, ['¿Lo pensaste bien? Me voy a mudar a otra casa. Vamos a seguir siendo amigos.'], [
        { texto: 'No, quedate' },
        { texto: 'Sí, es lo mejor', accion: () => { v.pareja = null; v.llega = false; delete v.adopta; d.cama = null; d.amistad = Math.min(d.amistad, AMIGO * 20); anotar(v, `${d.nombre} y vos siguieron por caminos separados.`); for (const p of this.pueblos()) p.revisa = 0; j.guardar(); } },
      ]) },
    ]);
  }
  /** Camas que no hay que dar a gente nueva porque las espera la familia. */
  reserva(p: Pueblo): number { return p.casaMia ? +this.v.llega + this.gente.filter((d) => enCasa(this.v, d) && !p.enCasaMia(d)).length : 0; }
  /** Trae a tu casa a la familia que vive en otro pueblo. */
  reunir(j: Juego): void {
    const h = this.hogar;
    if (!h) return;
    for (const p of this.pueblos()) if (p !== h) for (const d of [...p.g.gente]) if (enCasa(this.v, d) && h.hayLugar) p.mudarA(j, d, h);
  }

  amanecer(j: Juego): void {
    const { v } = this;
    v.dia++;
    for (const d of this.gente) {
      if (d.edad === undefined || ++d.edad < CRECE) continue;
      delete d.edad;
      anotar(v, `${d.nombre} creció.`);
      const como = puente(j)?.crece?.(d) ?? '';
      j.avisar(`${d.nombre} ya creció, y puede trabajar en ${oficioDe(d).nombre}.${como} Si preferís otro oficio, hablale.`, 7000);
    }
    if (!v.llega) return;
    const h = this.hogar;
    h?.revisar(j);
    if (!h?.hayLugar) return j.avisar('En casa falta una cama libre para agrandar la familia.', 5000);
    const otra = this.gente.find((d) => d.id === v.pareja), d = alguienNuevo(this.gente, this.g.proximo++, h.puertaMia(), Math.random);
    Object.assign(d, { hijo: true, edad: v.adopta ? 0 : -BEBE, amistad: 2 * 20, regalo: true, ...(v.adopta ? {} : { semilla: semillaDeCria(otra?.semilla ?? d.semilla, Math.random) }) });
    v.llega = false;
    delete v.adopta;
    h.sumarFamilia(j, d);
    anotar(v, `Llegó ${d.nombre} a la familia.`);
    j.avisar(`¡Llegó ${d.nombre} a la familia! Te espera en casa.`, 7000);
    [523, 659, 784, 1047, 1319].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.08, demora: i * 0.14 }));
    j.guardar();
  }

  /* ---- Fiesta ---- */
  fiesta(j: Juego, p: Pueblo): Opcion[] {
    const { v, g } = this, n = p.g.gente.length;
    if (n < 2) return [];
    return [{ texto: 'Hacer una fiesta', accion: () => {
      const falta = v.dia - v.fiesta < ENTRE_FIESTAS ? 'La gente todavía se está reponiendo de la última. Esperá unos días.' : j.esNoche ? 'De noche duermen todos. Mejor de día.'
        : g.soles < COSTO_FIESTA || porciones(p.g.deposito) < n ? `Hacen falta ${soles(COSTO_FIESTA)} y comida en el almacén para ${n}.` : '';
      if (falta) return j.hablar({ nombre: p.g.nombre, color: '#f0c65a', parrafos: [falta], opciones: [{ texto: 'Bien' }] });
      g.soles -= COSTO_FIESTA;
      v.fiesta = v.dia;
      p.convidar();
      for (const d of p.g.gente) querer(d, 8);
      anotar(v, `Fiesta en ${p.g.nombre}.`);
      this.convivencia?.deTodos(p.g.id, 'fiesta');
      p.festejo(j);
      j.avisar(`¡Fiesta en ${p.g.nombre}! Todos se juntan en el estandarte, y te quieren un poco más.`, 6000);
      j.guardar();
    } }];
  }

  /* ---- Títulos y diario ---- */
  premiar(j: Juego): void {
    const { v, g } = this, gente = this.gente, completo = (id: string) => { const [a, b] = String(this.r.contadores.find((c) => c.id === id)?.valor(j) ?? '').split('/'); return !!b && +b > 0 && a === b; };
    const antes = v.titulos.length, l = ganados(v, { amigos: gente.filter((d) => !d.hijo && corazones(d) >= AMIGO).length, mejores: gente.filter((d) => !d.hijo && corazones(d) >= CORAZONES).length, hijos: this.hijos.length, grandes: this.hijos.filter((d) => !esNino(d)).length, vecinos: vecinosDe(g.pueblos), rango: g.rango, completo });
    if (!l.length) return;
    g.soles += SOLES_TITULO * l.length;
    v.titulo ??= l[0]!.id;
    for (const t of l) anotar(v, `Ganaste el título ${t.nombre}.`);
    const vidas = Math.floor(v.titulos.length / TITULOS_POR_CORAZON) - Math.floor(antes / TITULOS_POR_CORAZON), [x, y, z] = j.jugador.pos;
    if (vidas && this.r.existe('cofres:latido')) j.caidos.soltar(this.r.num('cofres:latido'), vidas, [x, y + 1.6, z], [0, 3, 0], 1);
    j.avisar(`${l.length > 1 ? 'Títulos nuevos' : 'Título nuevo'}: ${l.map((t) => t.nombre).join(', ')}. Recibís ${soles(SOLES_TITULO * l.length)}${vidas ? ' y un corazón' : ''}.`, 7000);
    [523, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.08, demora: i * 0.13 }));
    j.guardar();
  }
  diario(j: Juego): void {
    const { v } = this, gente = this.gente, pareja = gente.find((d) => d.id === v.pareja), hijos = this.hijos, cercanos = gente.filter((d) => corazones(d) >= AMIGO && !d.hijo && d !== pareja).length;
    const hoja = (nombre: string, parrafos: string[], opciones: Opcion[]) => j.hablar({ nombre, color: PAPEL, parrafos, opciones });
    const volver: Opcion = { texto: 'Volver', accion: () => this.diario(j) };
    hoja('Tu vida', [
      `Día ${v.dia}.${tituloDe(v) ? ` Te conocen como ${tituloDe(v)}.` : ''}`,
      pareja ? `Compartís la vida con ${pareja.nombre}.` : 'Con 5 corazones de amistad, un anillo y otra cama en tu casa podés formar una pareja.',
      ...(v.llega ? ['Alguien está por llegar a la familia: falta una cama libre en casa, o que amanezca.'] : []),
      ...(hijos.length ? [`Tu familia: ${hijos.map((d) => `${d.nombre}${esNino(d) ? ` (crece en ${CRECE - d.edad!} ${CRECE - d.edad! === 1 ? 'día' : 'días'})` : ''}`).join(', ')}.`] : []),
      `Amistades: ${cercanos}. Títulos: ${v.titulos.length} de ${TITULOS.length}.`,
    ], [
      { texto: 'Cerrar' },
      ...(puente(j)?.diario?.flatMap((f) => f(j)) ?? []),
      ...(!v.llega && v.pareja === null && hijos.length < MAX_HIJOS ? [{ texto: 'Adoptar', accion: () => this.adoptar(j) }] : []),
      { texto: 'Amistades', accion: () => hoja('Amistades', gente.length ? [...gente].sort((a, b) => b.amistad - a.amistad).slice(0, 14).map((d) => `${dibujados(corazones(d))} ${d.nombre}${corazones(d) >= 1 ? `. Le encanta: ${this.nombre(this.gusto(d)).toLowerCase()}` : ''}${d.dio === v.dia ? '. Hoy ya le regalaste algo' : ''}.`) : ['Todavía no vive nadie en tu pueblo.'], [volver]) },
      ...(this.convivencia && gente.length > 1 ? [{ texto: 'Entre vecinos', accion: () => { const l = this.convivencia!.resumen(); hoja('Entre vecinos', l.length ? l : ['Todavía se están conociendo.'], [volver]); } }] : []),
      { texto: 'Títulos', accion: () => this.titulos(j) },
      { texto: 'Tu historia', accion: () => hoja('Tu historia', v.historia.length ? v.historia.slice(-12).map((x) => `Día ${x.dia}: ${x.texto}`) : ['Las primeras hojas están en blanco.'], [volver]) },
    ]);
  }
  private titulos(j: Juego): void {
    const { v } = this;
    j.hablar({
      nombre: 'Títulos', color: PAPEL,
      parrafos: ['Tocá uno para que te saluden con él.', ...TITULOS.filter((t) => !v.titulos.includes(t.id)).slice(0, 6).map((t) => `${t.nombre}: ${t.como}.`)],
      opciones: [{ texto: 'Volver', accion: () => this.diario(j) }, ...TITULOS.filter((t) => v.titulos.includes(t.id)).map((t) => ({ texto: `${v.titulo === t.id ? '✓ ' : ''}${t.nombre}`, accion: () => { v.titulo = t.id; j.guardar(); this.titulos(j); } }))],
    });
  }
}
