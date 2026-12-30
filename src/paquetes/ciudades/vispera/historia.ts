import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Interactuable, Vec3 } from '../../../motor/tipos';
import { Persona } from '../../habitantes/persona';
import { aguas } from '../../pesca/aguas';
import { celdaDe } from '../../pueblo/caminos';
import type { Cultura } from '../tipos';
import type { Habitante, Propio } from '../vida';
import { Suelta } from './dibujo';
import { CARTA, DESPUES, LLEGAN, MORALEJA, NOMBRE, ORDEN, PARES, PIEZAS, RECLAMOS, type Tierra } from './textos';

export const MESA = 'ciudades:mesa-vispera', LLAVES = 'ciudades:llaves-serena';
/** Un pedazo de la carta: cómo terminó esa ciudad y quién la cuidaba. */
interface Pista { final: string; nombre: string; cara: number }
/**
 * La historia que une las seis ciudades. Viaja con quien juega. Los pasos:
 * 0 juntar los seis pedazos · 1 ponerlos en orden · 2 invitar a las seis · 3 los tres reclamos · 4 los cinco faros y la noche · 5 terminado.
 */
export interface Guardado {
  pistas: Partial<Record<Tierra, Pista>>; paso: number; dia: number;
  /** Dónde está la mesa, en casa, y desde qué día están las invitadas. */
  mesa: Vec3 | null; llegan: number;
  /** Cómo quedó cada par: 0 sin hablar, 1 le dieron la razón a la primera, 2 a la segunda, 3 en paz. */
  pactos: number[];
  final: 'dormir' | 'visita' | null;
  /** El último día en que se abrió lo que mandan las ciudades. */
  paquete: number;
}
export const nuevo = (): Guardado => ({ pistas: {}, paso: 0, dia: 0, mesa: null, llegan: 0, pactos: [0, 0, 0], final: null, paquete: -1 });
const COLOR = '#ffd98a', PAZ = 3, FIN = 5, PUNTOS = 80;
/** Lo que manda cada ciudad que quedó bien con vos. */
const MANDAN: Record<Tierra, [string, number]> = { escarcha: ['escarcha:hielo', 4], bosque: ['base:tronco', 6], hongos: ['hongos:espora', 2], prisma: ['prisma:cristal', 2], volcan: ['volcan:obsidiana', 3], cerezos: ['cerezos:tabla', 5] };
const VUELTAS = [2.4, 1.9, 3, 1.5, 3.6];

interface Enviada { tierra: Tierra; figura: Persona; charla: Interactuable; pos: Vec3 }

export class Vispera {
  g: Guardado = nuevo();
  private enviadas: Enviada[] = [];
  private suelta: Suelta | null = null;
  private antes = 0;
  constructor(private culturas: Record<string, Cultura>) {}

  get sabeElNombre(): boolean { return this.g.paso >= 2; }
  private tiene(t: Tierra): boolean { return !!this.g.pistas[t]; }
  private get juntadas(): number { return ORDEN.filter((t) => this.tiene(t)).length; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }]): void { j.hablar({ nombre, color: COLOR, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [262, 392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.06, demora: i * 0.13 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- Los pedazos ---- */
  /** Terminó la historia de una ciudad: queda su pedazo. */
  sumar(j: Juego, t: Tierra, pista: Pista): void {
    if (this.tiene(t)) return;
    const primera = !this.juntadas;
    this.g.pistas[t] = pista;
    if (primera) {
      j.inventario.sumar(j.registro.num(MESA), 1);
      j.avisar('Te llevás un pedazo de una carta, y una mesa redonda con seis lugares. Ponela en casa: ahí se van juntando los pedazos.', 9000);
    } else j.avisar(`Otro pedazo de la misma carta. Tenés ${this.juntadas} de ${ORDEN.length}.`, 6000);
    if (this.juntadas === ORDEN.length) this.pasar(j, 1);
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- La mesa ---- */
  tocar(j: Juego, pos: Vec3): boolean {
    const { g } = this, casa = !j.distancia;
    if (casa && g.mesa?.join() !== pos.join()) { g.mesa = [...pos]; this.irse(j); j.guardar(); }
    if (g.paso === 0) this.pedazos(j);
    else if (g.paso === 1) this.ordenar(j, []);
    else if (!casa) j.avisar('Para que vengan las seis, la mesa tiene que estar en tu archipiélago, donde están los faros.', 5000);
    else if (g.paso === 2) this.decir(j, 'La mesa de seis lugares', [MORALEJA, 'Serena quería que juntaran los pedazos. Todavía se puede: hay seis lugares, y seis personas que nunca se sentaron juntas.'], [{ texto: 'Mandar las seis invitaciones', accion: () => { g.llegan = g.dia + 1; this.pasar(j, 3); j.avisar('Las cartas salieron con el primer barco. Van a llegar mañana, cuando aclare.', 6000); } }, { texto: 'Leer la carta otra vez', accion: () => this.carta(j) }, { texto: 'Todavía no' }]);
    else if (g.paso === 3) this.decir(j, 'La mesa de seis lugares', [this.estan ? `Están las seis, y nadie empieza. Hablá con ellas: hay tres reclamos viejos, y resolviste ${g.pactos.filter(Boolean).length}.` : 'Las invitaciones ya salieron. Van a llegar mañana, cuando aclare.']);
    else if (g.paso === 4) this.noche(j);
    else this.correo(j);
    return true;
  }
  private pedazos(j: Juego): void {
    const faltan = ORDEN.filter((t) => !this.tiene(t));
    this.decir(j, `Una carta en pedazos: ${this.juntadas} de ${ORDEN.length}`, [...ORDEN.filter((t) => this.tiene(t)).map((t) => PIEZAS[t].texto), this.juntadas ? `Faltan ${faltan.length === 1 ? 'el de' : 'los de'} ${faltan.map((t) => PIEZAS[t].ciudad).join(', ')}. Cada ciudad da el suyo cuando se anima a contar su parte.` : 'Seis lugares vacíos. Cada ciudad guarda algo de la noche en que subió la bruma.']);
  }
  private ordenar(j: Juego, van: Tierra[]): void {
    const letras = van.map((t) => PIEZAS[t].letra).join(' ');
    if (van.length === ORDEN.length) {
      if (van.map((t) => PIEZAS[t].letra).join('') === NOMBRE) { this.pasar(j, 2); return this.carta(j); }
      return this.decir(j, letras, ['Así no dice nada, y los bordes no encajan. Algo pasó antes, o después.', 'En una de las miras del observatorio estaba escrito: «Sin faros que la llamen, sin raíz que la beba y sin pozo donde dormir, sube». Y las llaves, primero, hubo que hacerlas.'], [{ texto: 'Empezar de nuevo', accion: () => this.ordenar(j, []) }, { texto: 'Pensarlo' }]);
    }
    // Siempre en la misma mezcla, para que el orden no se lea en los botones.
    const mezcla: Tierra[] = ['hongos', 'escarcha', 'volcan', 'bosque', 'prisma', 'cerezos'];
    this.decir(j, van.length ? letras : 'Los seis pedazos', [van.length ? '¿Y después, qué pasó?' : 'Están los seis. Los bordes encajan, pero sólo si van en el orden en que pasaron las cosas. Cada pedazo tiene una letra. ¿Qué pasó primero?'], mezcla.filter((t) => !van.includes(t)).map((t) => ({ texto: PIEZAS[t].que, accion: () => this.ordenar(j, [...van, t]) })));
  }
  private carta(j: Juego): void { this.decir(j, 'S E R E N A', [...CARTA]); }

  /* ---- Las invitadas ---- */
  private get estan(): boolean { return (this.g.paso === 3 || this.g.paso === 4) && this.g.dia >= this.g.llegan; }
  private irse(j: Juego): void { for (const e of this.enviadas.splice(0)) { j.interactuables.delete(e.charla); e.figura.objeto.removeFromParent(); } }
  /** Se paran alrededor de la mesa, cada una donde haya piso. */
  private venir(j: Juego, mesa: Vec3): void {
    const usados = new Set([mesa.join()]);
    PARES.flat().forEach((tierra, i) => {
      const pista = this.g.pistas[tierra], cultura = this.culturas[tierra];
      if (!pista || !cultura) return;
      const a = (i / 6) * Math.PI * 2;
      let en: Vec3 | null = null;
      for (const r of VUELTAS) for (const d of [0, 0.35, -0.35, 0.7, -0.7]) {
        const c: Vec3 | null = en ? null : celdaDe(j.mundo, [mesa[0] + 0.5 + Math.cos(a + d) * r, mesa[1], mesa[2] + 0.5 + Math.sin(a + d) * r]);
        if (c && Math.abs(c[1] - mesa[1]) <= 2 && !usados.has(c.join()) && (c[0] !== mesa[0] || c[2] !== mesa[2])) { usados.add(c.join()); en = [c[0] + 0.5, c[1], c[2] + 0.5]; }
      }
      const pos: Vec3 = en ?? [mesa[0] + 0.5 + Math.cos(a) * 0.9, mesa[1], mesa[2] + 0.5 + Math.sin(a) * 0.9];
      const figura = new Persona(cultura.aspecto(cultura.roles.find((r) => r.id === 'custodia')!, pista.cara));
      figura.objeto.position.set(...pos);
      figura.objeto.rotation.y = Math.atan2(mesa[0] + 0.5 - pos[0], mesa[2] + 0.5 - pos[2]);
      j.render.objetos.add(figura.objeto);
      const charla: Interactuable = { radio: 0.7, nombre: pista.nombre, rotulo: `Hablar con ${pista.nombre}`, centro: () => [pos[0], pos[1] + 0.95, pos[2]], alUsar: (x) => this.charlar(x, tierra) };
      j.interactuables.add(charla);
      this.enviadas.push({ tierra, figura, charla, pos });
    });
  }
  charlar(j: Juego, t: Tierra): void {
    const { g } = this, p = g.pistas[t]!, i = PARES.findIndex((x) => x.includes(t)), otra = PARES[i]!.find((x) => x !== t)!, llega = LLEGAN[t][p.final] ?? 'Vine lo más rápido que pude.';
    if (g.paso === 3 && !g.pactos[i]) return this.decir(j, p.nombre, [`Vengo de ${PIEZAS[t].ciudad}. ${llega}`, `Me sentaron enfrente de ${g.pistas[otra]!.nombre}, de ${PIEZAS[otra].ciudad}. Hace noventa años que no nos hablamos.`], [{ texto: 'Que hable cada una', accion: () => this.mediar(j, i) }, { texto: 'Después' }]);
    const quedo = g.pactos[i]!, como = quedo === PAZ ? 0 : (quedo === 1) === (PARES[i]![0] === t) ? 1 : 2;
    this.decir(j, p.nombre, [[`${g.pistas[otra]!.nombre} me convidó de su taza. Noventa años para eso.`, 'Tenía razón, entonces. Pensé que iba a sentirse mejor.', 'Prefiero no hablar ahora. Pero me quedo: esto es más grande que yo.'][como]!, g.paso === 4 ? 'Cuando estén los cinco faros prendidos y caiga la noche, tocá la mesa.' : '']. filter(Boolean));
  }
  /** Escuchar a las dos y poner una prueba en la mesa. */
  mediar(j: Juego, i: number): void {
    const { g } = this, [a, b] = PARES[i]!, r = RECLAMOS[i]!, A = g.pistas[a]!.nombre, B = g.pistas[b]!.nombre;
    this.decir(j, `${A} y ${B}`, [`${A}: ${r.dicen[0]}`, `${B}: ${r.dicen[1]}`, 'Las dos te miran. Viste lo que guardaba cada ciudad. ¿Qué ponés en la mesa?'], r.pruebas.map((q) => ({ texto: q.texto, accion: () => {
      const era = g.pactos[i];
      g.pactos[i] = q.da + 1;
      sonar({ tono: q.da === 2 ? 523 : 294, hasta: q.da === 2 ? 784 : 262, dura: 0.7, onda: 'triangle', volumen: 0.07 });
      this.decir(j, `${A} y ${B}`, [...q.sigue, q.da === 2 ? 'Quedaron en paz.' : `Le diste la razón a ${q.da ? B : A}. ${era ? 'Se' : 'Más adelante se'} puede volver a intentar.`]);
      if (g.paso === 3 && g.pactos.every(Boolean)) this.pasar(j, 4);
      else j.guardar();
      j.eventos.emitir('contadores', undefined);
    } })));
  }
  /** Los reclamos que quedaron a medias se pueden volver a hablar. */
  private pendientes(j: Juego): Dialogo['opciones'] { return PARES.flatMap(([a, b], i) => (this.g.pactos[i] === PAZ ? [] : [{ texto: `Volver a juntar a ${this.g.pistas[a]!.nombre} y ${this.g.pistas[b]!.nombre}`, accion: () => this.mediar(j, i) }])); }

  /* ---- La última noche ---- */
  /** Cuántos faros de casa faltan prender. */
  private apagados(j: Juego): number { return j.registro.existe('faros:encendido') ? ((j.datos.faros as Vec3[] | undefined) ?? []).filter((p) => !j.esBloque(p, 'faros:encendido')).length : 0; }
  private noche(j: Juego): void {
    const faltan = this.apagados(j), otros = this.pendientes(j);
    if (faltan || !j.esNoche) return this.decir(j, 'La mesa de seis lugares', [faltan ? `Serena pensaba volver a prenderlos al día siguiente. ${faltan === 1 ? 'Falta un faro' : `Faltan ${faltan} faros`}.` : 'Los cinco faros están prendidos. Falta que oscurezca.', 'Las seis esperan.'], [{ texto: 'Seguir' }, ...otros, { texto: 'Leer la carta otra vez', accion: () => this.carta(j) }]);
    const paz = this.g.pactos.every((p) => p === PAZ);
    this.decir(j, 'La noche de vuelta', [
      paz ? 'Las seis se paran juntas, sin que nadie lo proponga. Los cinco faros giran al mismo tiempo.' : 'Se paran las seis. Algunas dejan un lugar vacío en el medio. Los cinco faros giran al mismo tiempo.',
      'Desde la bruma, muy abajo, algo contesta: cinco destellos cortos. Sube un farol viejo, con un aro de llaves colgando y un papel: «Las llamas se hicieron una, y no supe separarlas. Voy a buscar otra luz donde nace la bruma. Si encuentran las llaves, sirven para los dos lados: también encienden. S.»',
      'La bruma se queda quieta alrededor de la isla, como quien espera en una puerta. Esta vez, ¿qué le decimos entre todos?',
    ], [
      { texto: 'Que vuelva a dormir', accion: () => this.cerrar(j, 'dormir') }, { texto: 'Que venga de visita', accion: () => this.cerrar(j, 'visita') }, { texto: 'Quiero pensarlo' },
    ]);
  }
  private cerrar(j: Juego, final: 'dormir' | 'visita'): void {
    const { g } = this;
    if (g.final) return;
    g.final = final;
    g.paquete = g.dia;
    j.inventario.sumar(j.registro.num(LLAVES), 1);
    j.eventos.emitir('experiencia', { puntos: PUNTOS });
    this.alumbrar();
    if (g.mesa) this.soltar(j, g.mesa);
    [262, 330, 392, 523, 659, 784, 1046].forEach((tono, i) => sonar({ tono, dura: 1.8, onda: 'triangle', volumen: 0.06, demora: 0.3 + i * 0.22 }));
    this.pasar(j, FIN);
    this.decir(j, 'La noche de vuelta', [
      final === 'dormir' ? 'Tres golpes, una pausa y uno. Se lo dicen las seis, con las manos sobre la mesa. La bruma da una vuelta larga y baja, despacio, a su casa. No va a haber más mareas.' : 'Tres golpes, una pausa y uno. Se lo dicen las seis, con las manos sobre la mesa. La bruma entiende. Va a seguir subiendo algunas noches, pero sin lastimar a nadie, y a dejar lo que encuentre por ahí.',
      'Alguien suelta un farol. Después, todas. En el libro de los perdidos hay un renglón menos: Serena, que prestó el fuego.',
      'Te dejan las llaves. Las ciudades que quedaron bien con vos van a mandar algo cada día: lo encontrás en la mesa.',
    ], [{ texto: 'Mirar los faroles' }]);
  }
  private soltar(j: Juego, mesa: Vec3): void { this.suelta?.borrar(); this.suelta = new Suelta(mesa); j.render.objetos.add(this.suelta.objeto); }
  /** Le avisa a la bruma cómo portarse. */
  alumbrar(): void { aguas.trato = this.g.final; }

  /* ---- Después ---- */
  /** Quiénes mandan cosas: las dos de un par en paz, o sólo a la que se le dio la razón. */
  get aliadas(): Tierra[] { return PARES.flatMap((par, i) => par.filter((_, k) => this.g.pactos[i] === PAZ || this.g.pactos[i] === k + 1)); }
  private correo(j: Juego): void {
    const { g } = this, otros = this.pendientes(j), r = j.registro;
    let llego = '';
    if (g.dia > g.paquete) {
      g.paquete = g.dia;
      const mandan = this.aliadas.filter((t) => r.existe(MANDAN[t][0]));
      for (const t of mandan) j.inventario.sumar(r.num(MANDAN[t][0]), MANDAN[t][1]);
      llego = `Llegó el barco: ${mandan.map((t) => `${MANDAN[t][1]} de ${r.def(r.num(MANDAN[t][0])).nombre.toLowerCase()}, de ${PIEZAS[t].ciudad}`).join('; ')}.`;
      sonar({ tono: 392, hasta: 587, dura: 0.4, onda: 'triangle', volumen: 0.07 });
      j.guardar();
    }
    this.decir(j, 'La mesa de seis lugares', [llego || 'Hoy ya abriste lo que mandaron. Mañana llega otro barco.', otros.length ? 'Hay sillas que siguen lejos una de la otra.' : 'Las seis sillas quedaron cerca, como si recién se hubieran levantado.'], [{ texto: 'Seguir' }, ...otros, { texto: 'Leer la carta otra vez', accion: () => this.carta(j) }]);
  }
  /** Lo que cambia en la charla de cada ciudad. Lo suyo va primero: esto sólo aparece cuando ya no tiene nada para pedir. */
  comenta(t: string, h: Habitante, dicho: ReturnType<Propio>): ReturnType<Propio> {
    const i = PARES.findIndex((x) => x.includes(t as Tierra)), quedo = this.g.pactos[i];
    if (h.rol.id !== 'custodia' || dicho.opciones?.length || !quedo || this.g.paso < 4 || Math.random() < 0.4) return dicho;
    return { ...dicho, dice: DESPUES[t as Tierra][quedo === PAZ ? 0 : (quedo === 1) === (PARES[i]![0] === t) ? 1 : 2] };
  }

  iniciar(j: Juego): void { this.enviadas = []; this.suelta?.borrar(); this.suelta = null; this.antes = j.hora; this.alumbrar(); }
  actualizar(j: Juego, dt: number): void {
    const { g } = this;
    if (j.hora < this.antes - 0.5) g.dia++;
    this.antes = j.hora;
    const mesa = !j.distancia && g.mesa && j.esBloque(g.mesa, MESA) ? g.mesa : null, vienen = !!mesa && (this.estan || (!!this.suelta && j.esNoche));
    if (!vienen && this.enviadas.length) this.irse(j);
    else if (vienen && !this.enviadas.length) this.venir(j, mesa);
    for (const e of this.enviadas) {
      const [x, y, z] = j.jugador.ojos, lejos = Math.hypot(x - e.pos[0], z - e.pos[2]), giro = e.figura.objeto.rotation, meta = lejos < 4 ? Math.atan2(x - e.pos[0], z - e.pos[2]) : mesa ? Math.atan2(mesa[0] + 0.5 - e.pos[0], mesa[2] + 0.5 - e.pos[2]) : giro.y, falta = Math.atan2(Math.sin(meta - giro.y), Math.cos(meta - giro.y));
      e.figura.objeto.visible = lejos < 46;
      if (lejos >= 46) continue;
      giro.y += falta * (1 - Math.exp(-dt * 2.2));
      e.figura.animar(dt, falta, lejos < 4 ? Math.atan2(e.pos[1] + 1.55 - y, lejos) : 0, g.paso === 3 && !g.pactos[PARES.findIndex((p) => p.includes(e.tierra))]);
      e.figura.llevarFarol(e.figura.plantarse(true, dt));
    }
    if (this.suelta) { this.suelta.actualizar(dt); if (!j.esNoche) { this.suelta.borrar(); this.suelta = null; } }
  }

  renglon(j: Juego): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, n = this.juntadas;
    if (!n || g.paso >= FIN) return [];
    const faltan = j.distancia ? 0 : this.apagados(j);
    const detalle = [`pedazos de la carta ${n}/${ORDEN.length}. Cada ciudad guarda uno`, 'poner los seis pedazos en orden, en la mesa redonda', 'invitar a las seis ciudades, desde la mesa de casa', this.estan ? `escuchar los tres reclamos ${g.pactos.filter(Boolean).length}/3` : 'esperar a que lleguen, mañana a la mañana', j.distancia ? 'volver a casa y prender los cinco faros' : faltan ? `prender los faros que faltan: ${faltan}` : 'tocar la mesa redonda de noche'][g.paso]!;
    return [{ titulo: 'La víspera:', detalle, listo: false }];
  }
}
