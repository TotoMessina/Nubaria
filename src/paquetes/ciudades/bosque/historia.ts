import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import * as B from './bloques';

/**
 * El árbol que se seca. Los pasos van en orden:
 * 0 nadie contó nada · 1 juntar savia de los nudos · 2 llevarla a quien lee los años · 3 tocar la canción en las campanillas · 4 bajar a las raíces · 5 decidir · 6 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; final: 'injerto' | 'semilla' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], final: null });
const MIEL = '#d9a64c', MADERA = '#c9a26a', FIESTA = 100, AMISTAD = 25;

export const NUDOS: readonly string[] = [
  'La savia sale espesa y gris. Huele a niebla.',
  'Apoyás la oreja en la corteza. Muy abajo se oye agua, como si el árbol se acordara de ella.',
  'La gota tarda en caer. Está fría, aunque le dé el sol.',
  'Al lado del nudo alguien talló cinco rayitas y un faro. La corteza casi los tapó.',
];
export const CORTE: readonly string[] = [
  'La raíz es más ancha que una rueda de molino y está cortada de lado a lado. No la partió nada: la serrucharon. El serrucho sigue ahí, y en el mango tiene grabados un copo y una llama.',
  'En una tabla, con letra apurada: «La bruma llegó a las ramas bajas. Mientras el Abuelo nos ate al fondo, nos hundimos con él. Esta noche cortamos la raíz mayor, y la isla subió».',
  '«Recién hoy entendimos. Era él quien bebía la bruma. Ya no puede, y ella sigue subiendo. Que nos perdonen el Abuelo y los que quedaron más abajo.»',
];
/** Las voces de las campanillas, de la más grave a la más aguda, y el orden en que las nombra la canción. */
const VOCES = [{ de: 'el abuelo', suena: 'Una voz grave y larga, de abuelo.', tono: 196 }, { de: 'el tío', suena: 'Una voz redonda y alegre, de tío.', tono: 294 }, { de: 'la madre', suena: 'Una voz clara y tibia, de madre.', tono: 440 }, { de: 'la más chica', suena: 'Una voz finita, de nena.', tono: 784 }] as const;
export const CANCION = [0, 3, 2, 1] as const;

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  /** Lo que se lleva tocado de la canción. */
  private van: number[] = [];
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad del árbol grande'; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = MIEL): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [330, 440, 554, 659].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.06, demora: i * 0.13 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- Lo que se toca ---- */
  nudo(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, nudos = c.lugares.nudo ?? [], i = nudos.findIndex((p) => p.join() === pos.join());
    if (!this.esCapital(c)) { this.decir(j, 'Un nudo del árbol', [`Este árbol es hijo del de ${this.nombre}. La savia sale clara, pero poca.`], undefined, MADERA); return true; }
    if (g.final) { this.decir(j, 'Un nudo del árbol', [g.final === 'injerto' ? 'La savia corre clara y tibia. Adentro se oye agua que sube.' : 'Una última gota, dura como el ámbar. Alcanza para un recuerdo.'], undefined, MADERA); return true; }
    const nueva = g.paso === 1 && i >= 0 && !g.leidas.includes(i);
    if (nueva) { g.leidas.push(i); sonar({ tono: 520, hasta: 390, dura: 0.25, volumen: 0.07 }); j.guardar(); }
    const todas = g.leidas.length >= nudos.length;
    this.decir(j, 'Un nudo del árbol', [NUDOS[Math.max(0, i) % NUDOS.length]!, nueva ? (todas ? 'Con esta gota ya tenés la savia de todos los nudos. En la Casa de los Anillos sabrán leerla.' : `Guardás la gota. Llevás ${g.leidas.length} de ${nudos.length}.`) : ''].filter(Boolean), undefined, MADERA);
    if (nueva && todas) this.pasar(j, 2);
    return true;
  }
  /** Qué voz tiene cada campanilla: cambia de una ciudad a otra. */
  voz(j: Juego, c: Ciudad, i: number): number { const giro = (j.semilla + c.centro[0] + c.centro[2]) & 3; return ([1, 3, 0, 2][i & 3]! + giro) & 3; }
  campanilla(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const i = (c.lugares.campanilla ?? []).findIndex((p) => p.join() === pos.join());
    if (i < 0) return true;
    const v = this.voz(j, c, i), { suena, tono } = VOCES[v]!;
    sonar({ tono, dura: 1.6, volumen: 0.1 }); sonar({ tono: tono * 2.76, dura: 0.5, volumen: 0.025 });
    if (!this.esCapital(c) || this.g.paso !== 3) { j.avisar(suena, 2500); return true; }
    this.van.push(v);
    const van = this.van.length;
    if (CANCION[van - 1] !== v) { this.van = CANCION[0] === v ? [v] : []; j.avisar(`${suena} ${this.van.length ? `Con ésa empieza la canción: 1 de ${CANCION.length}.` : van > 1 ? 'Así no iba la canción. A empezar de nuevo.' : 'La canción no empieza por ahí.'}`, 3500); return true; }
    if (van < CANCION.length) { j.avisar(`${suena} Va bien: ${van} de ${CANCION.length}.`, 3000); return true; }
    this.van = [];
    this.abrir(j, c);
    CANCION.forEach((k, n) => sonar({ tono: VOCES[k]!.tono, dura: 1.8, volumen: 0.07, demora: 0.5 + n * 0.28 }));
    j.avisar('Adentro del tronco, algo se destrenza. Las raíces del pie de la escalera se corrieron.', 6000);
    this.pasar(j, 4);
    return true;
  }
  raices(j: Juego, c: Ciudad): boolean { j.avisar(this.esCapital(c) ? 'Raíces vivas, trenzadas a propósito. Detrás hay una escalera que baja.' : 'Raíces trenzadas. Del otro lado no se oye nada.', 4000); return true; }
  corte(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { this.decir(j, 'Una raíz cortada', ['También acá cortaron la raíz mayor. Lo hicieron todos los pueblos del bosque, la misma noche.'], undefined, MADERA); return true; }
    if (this.g.paso === 4) this.pasar(j, 5);
    this.decir(j, 'La raíz cortada', [...CORTE, ...(this.g.final === 'injerto' ? ['Sobre el corte hay un injerto vendado con cera. Late.'] : [])], undefined, MADERA);
    return true;
  }
  anillos(j: Juego): boolean { this.decir(j, 'La mesa de los años', ['Una rodaja del Abuelo, de una rama que cayó sola. Cada anillo es un año.', 'Hay uno anchísimo, casi naranja. Todos los de después son finos como un pelo.'], undefined, MADERA); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'lector' ? { dice: `El Abuelo, el de verdad, está en ${this.nombre}. Los nuestros son nietos.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'lector') return this.lector(j, h, vida);
      if (g.paso === 3 && h.rol.nino) return { dice: '«Llama el abuelo, contesta la más chica...» ¡y después no me acuerdo!' };
      if (g.final && h.cara % 2) return { dice: g.final === 'injerto' ? (h.rol.nino ? '¡Salieron hojas nuevas! ¡Las conté! ¡Son muchas!' : 'Volvió a dar sombra. No sé qué hiciste ahí abajo, pero gracias.') : (h.rol.nino ? 'El brote ya es más alto que mi hermana. Bueno, casi.' : 'Es raro despedirse de un árbol. Pero el nuevo ya mira para arriba.') };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, yo = h.nombre, lee = vida.quien('lector')?.nombre ?? 'quien lee los años', nudos = vida.ciudad.lugares.nudo?.length ?? 0;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿Qué le pasa al árbol?', accion: () => this.decir(j, yo, ['Se seca. De un lado da hojas y del otro cruje. Le pusimos agua, abono, canciones. Nada.', `Si está enfermo, lo tiene que decir la savia. Hay ${nudos} nudos que gotean: el de acá al lado, y otros en los troncos que sostienen las casas, junto al porche. Juntame una gota de cada uno, que yo no me animo a dejarlo solo.`], [{ texto: 'Yo las junto', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: `Llevás ${g.leidas.length} de ${nudos} gotas. Fijate en los porches, donde el tronco toca el tablado. También en los de arriba.` };
      case 2: return { dice: `¿Gris? Nunca la vi gris. Llevásela a ${lee}, en la Casa de los Anillos.` };
      case 3: return { dice: 'Esa canción me la cantaba mi madre para dormir. Nunca pensé que fuera una llave.' };
      case 4: return { dice: '¿Se abrió? Andá vos. Yo cuido la puerta. Y no me cuentes nada hasta que vuelvas a respirar.' };
      case 5: return { opciones: [{ texto: 'Vi la raíz cortada', accion: () => this.decir(j, yo, ['Así que no estaba enfermo. Lo lastimamos nosotros. Y encima él nos estaba salvando a todos.', 'Puedo injertarle la raíz: volvería a beber la bruma. Pero la isla queda atada otra vez, y si la bruma gana, nos lleva con ella. O lo dejamos descansar y plantamos la última semilla que dio. Tarda cien años, pero no ata a nadie. ¿Qué harías vos?'], [
        { texto: 'Injertar la raíz', accion: () => this.cerrar(j, v, vida, yo, 'injerto') }, { texto: 'Plantar la semilla', accion: () => this.cerrar(j, v, vida, yo, 'semilla') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'injerto' ? 'Esta mañana la bruma amaneció un dedo más abajo. Un dedo. Lloré como una nena.' : 'Le hablo a los dos: al que se va y al que llega. Se parecen en el silencio.' };
    }
  }
  private lector(j: Juego, h: Habitante, vida: Vida): ReturnType<Propio> {
    const yo = h.nombre, cuida = vida.quien('custodia')?.nombre ?? 'quien cuida al Abuelo';
    if (this.g.paso === 2) return { opciones: [{ texto: 'Traigo savia de los nudos', accion: () => this.decir(j, yo, ['Gris... Esto no es enfermedad. Es bruma. Mirá este anillo, el ancho: es el año en que subió. Ese año el Abuelo bebió más que en toda su vida. Se la estaba tomando.', 'Y mirá el que sigue. Finito como un pelo, y así todos los demás. No se fue apagando: algo lo cortó de golpe. La respuesta está en las raíces, y las raíces están cerradas.', 'Los viejos dejaron la llave en una canción de cuna: «Llama el abuelo, contesta la más chica, la madre los reta y el tío se ríe». Son las campanillas del arco, abajo, en la entrada.'], [{ texto: 'Voy a tocarlas', accion: () => this.pasar(j, 3) }]) }] };
    if (this.g.paso === 3) return { dice: '«Llama el abuelo, contesta la más chica, la madre los reta y el tío se ríe.» En ese orden. Cada campanilla tiene una voz.' };
    if (this.g.paso === 5) return { dice: `Un serrucho del norte... Ellos encendieron su fuego, nosotros cortamos la raíz. Y nadie avisó a nadie. Hablá con ${cuida}.` };
    if (this.g.final) return { dice: this.g.final === 'injerto' ? 'El próximo anillo va a ser ancho. No lo voy a ver yo, pero lo va a leer alguien.' : 'Guardé una rodaja en blanco para el brote. Que empiece él su propia cuenta.' };
    return {};
  }
  /** Destrenza las raíces. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares.raices ?? []) for (const k of [0, 1, 2]) if (j.esBloque([x, y + k, z], B.RAICES)) j.mundo.cambiar(x, y + k, z, 0); }
  /** El árbol cambia según lo que se eligió. */
  private florecer(j: Juego, c: Ciudad, final: 'injerto' | 'semilla'): void {
    const m = j.mundo, r = j.registro;
    if (final === 'injerto') { const seca = r.num(B.SECA), verde = r.num('base:fronda'); for (const [i, b] of c.obra) if (b === seca && m.celdas[i] === seca) m.cambiar(...m.posicion(i), verde); return; }
    const p = c.lugares.semilla?.[0];
    if (!p) return;
    if (!m.get(...p)) m.cambiar(...p, r.num(B.BROTE));
    j.render.particulas.estallar(p, { arriba: '#e6ff9a', lado: '#86b84f' }, 50);
  }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'injerto' | 'semilla'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'injerto' ? [[B.BROTE, 2], [B.FAROL, 6], [B.ESTANDARTE, 2]] : [[B.BROTE, 4], [B.FAROL, 4]];
    for (const [id, k] of premios) j.inventario.sumar(j.registro.num(id), k);
    this.florecer(j, vida.ciudad, final);
    this.pasar(j, 6);
    vida.fiesta = FIESTA;
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'injerto' ? ['Bajamos entre todos, con cera, vendas y miel. La raíz nueva es fina como un dedo, pero agarró. Y arriba... mirá arriba.', 'Llevate estos brotes. Plantalos donde haga falta un poco de sombra.'] : ['La plantamos en la plaza, donde le da el sol que el Abuelo ya no tapa. Salió antes de que termináramos de cantar.', 'Llevate estos hermanitos. Que haya bosque en más de un lugar, por las dudas.'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 5) return [];
    const total = x.ciudad.lugares.nudo?.length ?? 0, cuida = x.vida.quien('custodia')?.nombre ?? '', lee = x.vida.quien('lector')?.nombre ?? '';
    const detalle = ['', `juntar savia de los nudos ${g.leidas.length}/${total}`, `llevarle la savia a ${lee}, en la Casa de los Anillos`, 'tocar la canción en las campanillas de la entrada', 'bajar a las raíces, al pie de la escalera del tronco', `contarle a ${cuida} lo que viste`][g.paso]!;
    return [{ titulo: `El árbol de ${x.vecino.t.nombre}:`, detalle, listo: false }];
  }
}
