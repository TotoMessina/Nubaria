import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import * as B from './bloques';

/**
 * Lo que late abajo. Los pasos van en orden:
 * 0 nadie contó nada · 1 escuchar en las trompetas · 2 llevárselo a quien anota los ruidos · 3 contestar en el tambor grande · 4 entrar detrás de la cera · 5 decidir · 6 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; final: 'abrir' | 'contestar' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], final: null });
const LUZ = '#b98fd0', COBRE = '#d9ae58', FIESTA = 100, AMISTAD = 25;

export const OIDOS: readonly string[] = [
  'Apoyás la oreja. Primero, nada. Después, muy abajo: pum, pum, pum... pum. Como un corazón que se olvida un latido.',
  'Desde acá arriba se oye finito, mezclado con el viento. Pum, pum, pum... pum. Entre golpe y golpe, algo sopla.',
  'Suena más cerca. No es roca que se acomoda: siempre son tres seguidos, una pausa, y uno.',
  'Acá los golpes hacen temblar la bocina. Y cuando paran, se oye un silbido, como de aire apretado que busca por dónde salir.',
];
export const HOJA: readonly string[] = [
  'Detrás de la cera hay un brocal de piedra, y adentro no hay agua: hay aire que se mueve. Sube frío, se frena, y vuelve a golpear. Pum, pum, pum... pum.',
  'En el borde quedó pegada una hoja, la que falta en el cuaderno: «Por acá baja la bruma a dormir. Desde que los faros se apagaron ruge toda la noche, y los chicos no pegan un ojo. Hoy la tapamos con cera. Qué silencio».',
  '«Tercer mes. No bajó más. Al principio dio gusto. Después miramos por el borde, y ya no se veía la isla de al lado. Golpea para volver a su casa. No le contesten. Y que nadie sepa que fuimos nosotros.»',
];
/** Desde cuántos segundos un silencio es una pausa, y desde cuántos es que se dejó de tocar. */
const PAUSA = 0.95, OLVIDO = 4;
/** Los silencios entre golpe y golpe: tres seguidos, una pausa y uno. */
export const RITMO = ['corto', 'corto', 'largo'] as const;
/** Cada cuánto se repite el latido, y desde qué distancia se siente. */
const CADA = 11, SE_SIENTE = 34;
const golpe = (volumen: number, demora = 0, tono = 62): void => { sonar({ tono, hasta: tono * 0.55, dura: 0.42, volumen, demora }); sonar({ tono: tono * 2.4, hasta: tono, dura: 0.12, volumen: volumen * 0.35, demora }); };
/** Los cuatro golpes, como suenan abajo. */
const latido = (volumen: number, demora = 0): void => [0, 0.5, 1, 2.5].forEach((t) => golpe(volumen, demora + t));
/** Un tambor cualquiera: cuanto más alto está puesto, más agudo. */
export const tocar = (y: number): void => golpe(0.16, 0, 70 + Math.max(0, y) * 1.6);

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  /** Los silencios de lo que se lleva tocado, y cuándo fue el último golpe. */
  private van: ('corto' | 'largo')[] = [];
  private ultimo = -Infinity;
  private falta = 3;
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null, private ahora = () => performance.now() / 1000) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad que escucha'; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = LUZ): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [262, 330, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.06, demora: i * 0.13 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /** El latido se siente en toda la ciudad, y más cuanto más abajo. */
  latir(j: Juego, c: Ciudad, dt: number): void {
    if (this.g.final === 'abrir' || (this.falta -= dt) > 0) return;
    this.falta = CADA;
    const { pos } = j.jugador, lejos = Math.hypot(pos[0] - c.centro[0], pos[2] - c.centro[2]);
    if (lejos < SE_SIENTE) latido((pos[1] < c.centro[1] - 3 ? 0.13 : 0.035) * (1 - lejos / SE_SIENTE * 0.6));
  }

  /* ---- Lo que se toca ---- */
  trompeta(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, todas = c.lugares.oido ?? [], i = todas.findIndex((p) => p.join() === pos.join());
    if (!this.esCapital(c)) { this.decir(j, 'Una trompeta de escuchar', [`Se oye algo, lejísimos. Late del lado de ${this.nombre}.`], undefined, COBRE); return true; }
    if (g.final) { this.decir(j, 'Una trompeta de escuchar', [g.final === 'abrir' ? 'Un soplo largo y parejo, que baja. Como alguien que por fin se duerme.' : 'Pum, pum, pum... pum. Y enseguida, de este lado, el tambor grande que contesta.'], undefined, COBRE); return true; }
    latido(0.12, 0.2);
    const nueva = g.paso === 1 && i >= 0 && !g.leidas.includes(i);
    if (nueva) { g.leidas.push(i); j.guardar(); }
    const listo = g.leidas.length >= todas.length, escribe = this.donde()?.vida.quien('escriba')?.nombre ?? 'quien lleva el cuaderno';
    this.decir(j, 'Una trompeta de escuchar', [OIDOS[Math.max(0, i) % OIDOS.length]!, nueva ? (listo ? `Ya escuchaste en todas. ${escribe}, en la sala del cuaderno, sabrá qué hacer con esto.` : `Llevás ${g.leidas.length} de ${todas.length}.`) : ''].filter(Boolean), undefined, COBRE);
    if (nueva && listo) this.pasar(j, 2);
    return true;
  }
  tambor(j: Juego, c: Ciudad): boolean {
    golpe(0.24, 0, 78);
    if (!this.esCapital(c) || this.g.paso !== 3) { this.van = []; this.ultimo = -Infinity; if (this.g.paso < 3 && this.esCapital(c)) j.avisar('El golpe recorre toda la sala. Alguien, en algún lado, chista.', 2500); return true; }
    const t = this.ahora(), pasaron = t - this.ultimo;
    this.ultimo = t;
    if (pasaron > OLVIDO) { this.van = []; j.avisar('Un golpe. Seguí: tres seguidos, una pausa, y uno.', 2500); return true; }
    const fue = pasaron < PAUSA ? 'corto' : 'largo';
    if (RITMO[this.van.length] !== fue) {
      j.avisar(fue === 'corto' ? 'Ésa era la pausa: había que esperar un poco más. Este golpe cuenta como el primero.' : 'Muy despacio: los tres primeros van seguidos. Este golpe cuenta como el primero.', 3500);
      this.van = [];
      return true;
    }
    this.van.push(fue);
    if (this.van.length < RITMO.length) { j.avisar(this.van.length === 1 ? 'Dos golpes...' : 'Tres golpes. Ahora la pausa...', 1800); return true; }
    this.van = []; this.ultimo = -Infinity;
    this.abrir(j, c);
    latido(0.2, 1.4);
    j.avisar('Silencio. Y desde abajo, mucho más fuerte, te contestan. En una galería, la tapia de cera se parte en dos.', 6500);
    this.pasar(j, 4);
    return true;
  }
  cera(j: Juego, c: Ciudad): boolean { golpe(0.08, 0, 90); j.avisar(this.esCapital(c) ? 'Una tapia de cera, vieja y dura. Suena a hueco, y está fría.' : 'Una tapia de cera. Acá también taparon algo.', 4000); return true; }
  soplo(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { this.decir(j, 'La boca del aire', ['También acá la taparon. Lo hicieron todos los pueblos de los hongos, uno por uno, para poder dormir.']); return true; }
    if (this.g.paso === 4) this.pasar(j, 5);
    this.decir(j, 'La boca del aire', this.g.final === 'abrir' ? ['La cera ya no está. La bruma baja despacio, girando, y no hace ningún ruido.'] : [...HOJA]);
    return true;
  }
  cuaderno(j: Juego): boolean { this.decir(j, 'El cuaderno de los ruidos', ['Rayitas largas y cortas, renglón tras renglón, noventa años de golpes. Siempre el mismo dibujo: tres juntas, un espacio, y una.', 'Falta la primera hoja. La arrancaron con cuidado, por el doblez.'], undefined, COBRE); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'custodia' ? { dice: `Donde mejor se oye es en ${this.nombre}. Acá llega gastado.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'escriba') return this.escriba(j, h, vida);
      if (g.paso === 3 && h.rol.id === 'tamborero') return { dice: 'Tres seguidos, contás dos, y uno. Con la palma abierta. Y que no se entere mi madre.' };
      if (g.final && h.cara % 2) return { dice: g.final === 'abrir' ? (h.rol.nino ? '¡Se prendieron todos! ¡Todos juntos! ¡Yo estaba ahí!' : 'Anoche dormí de un tirón. Me despertó el silencio, y seguí durmiendo.') : (h.rol.nino ? '¡Hoy me toca a mí contestar! Tres, espero, y uno.' : 'Le contestamos todas las noches. Desde entonces golpea más despacio. Más tranquila.') };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, yo = h.nombre, escribe = vida.quien('escriba')?.nombre ?? 'quien lleva el cuaderno', son = vida.ciudad.lugares.oido?.length ?? 0;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿Qué es lo que late?', accion: () => this.decir(j, yo, ['Vos también lo sentís. Bien. Hay gente que vive acá veinte años y dice que es la digestión.', `Late desde antes de que naciera mi madre. Y hace unos días, más fuerte. Yo ya estoy muy acostumbrada: necesito una oreja nueva. Hay ${son} trompetas: ésta, la del balcón, y las de abajo. Escuchá en todas y prestá atención a cómo golpea.`], [{ texto: 'Yo escucho', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: `Llevás ${g.leidas.length} de ${son} trompetas. Se sube y se baja por adentro de la Madre: la seta grande, acá al lado.` };
      case 2: return { dice: `¿Siempre igual? ¿Seguro? Contáselo a ${escribe}, abajo, en la sala del cuaderno.` };
      case 3: return { dice: 'Contestarle. Noventa años escuchando, y a nadie se le ocurrió contestarle.' };
      case 4: return { dice: 'Lo oí desde acá. Lo oyeron todos. Andá a ver qué hay detrás de la cera, que a mí me tiemblan las rodillas.' };
      case 5: return { opciones: [{ texto: 'Encontré la hoja que faltaba', accion: () => this.decir(j, yo, ['Era la bruma. Golpeaba la puerta de su casa. Y nosotros anotando, noventa años, con qué fuerza golpeaba.', 'Podemos sacar la cera. Va a rugir, no sé cuánto ni qué más va a salir, pero una parte volvería a bajar. O la dejamos puesta y le contestamos cada noche, para que sepa que alguien la oye, hasta que las otras ciudades estén listas. ¿Qué harías vos?'], [
        { texto: 'Sacar la cera', accion: () => this.cerrar(j, v, vida, yo, 'abrir') }, { texto: 'Contestarle cada noche', accion: () => this.cerrar(j, v, vida, yo, 'contestar') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'abrir' ? 'Shh. ¿Oís? Nada. Es la primera vez en mi vida que no oigo nada. Es hermoso y es rarísimo.' : 'Anoche, después de contestarle, hizo un golpe nuevo. Uno solo, chiquito. Creo que fue un gracias.' };
    }
  }
  private escriba(j: Juego, h: Habitante, vida: Vida): ReturnType<Propio> {
    const yo = h.nombre, cuida = vida.quien('custodia')?.nombre ?? 'quien escucha';
    if (this.g.paso === 2) return { opciones: [{ texto: 'Escuché en todas las trompetas', accion: () => this.decir(j, yo, ['Tres, pausa, uno. Lo mismo que anotó mi abuelo, y su madre. Un derrumbe no lleva el compás. Un corazón, tampoco, no así.', '¿Sabés quién golpea siempre igual? El que está del otro lado de una puerta. Tres golpes, espera a ver si le abren, y uno más, por las dudas.', 'Entonces habría que contestarle. En la sala está el tambor grande. Tocá lo mismo: tres seguidos, una pausa, y uno. Tenés que esperar de verdad en la pausa.'], [{ texto: 'Voy a contestarle', accion: () => this.pasar(j, 3) }]) }] };
    if (this.g.paso === 3) return { dice: 'Tres golpes seguidos, una pausa, y uno. En el tambor grande de la sala. Si te perdés, esperá y empezá de nuevo.' };
    if (this.g.paso === 5) return { dice: `Conozco esa letra. Es la de mi abuelo. En el norte apagaron los faros, en el bosque cortaron la raíz, y nosotros cerramos la puerta. Hablá con ${cuida}.` };
    if (this.g.final) return { dice: this.g.final === 'abrir' ? 'Hoy anoté: «silencio». Me quedé mirando la palabra un rato largo.' : 'Empecé otra columna en el cuaderno. Una para lo que dice ella, y otra para lo que decimos nosotros.' };
    return {};
  }
  /** Se parte la tapia. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares.cera ?? []) for (const k of [0, 1]) if (j.esBloque([x, y + k, z], B.CERA)) j.mundo.cambiar(x, y + k, z, 0); }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'abrir' | 'contestar'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'abrir' ? [[B.DESPIERTO, 8], [B.FAROL, 4], [B.ESTANDARTE, 2]] : [[B.DESPIERTO, 3], [B.TAMBORCITO, 2], [B.FAROL, 6]], m = j.mundo, r = j.registro;
    for (const [id, k] of premios) j.inventario.sumar(r.num(id), k);
    if (final === 'abrir') {
      // Los hongos azules eran los que se alimentaban de ese aire.
      const duerme = r.num(B.DORMIDO), brilla = r.num(B.DESPIERTO);
      for (const [i, b] of vida.ciudad.obra) if (b === duerme && m.celdas[i] === duerme) m.cambiar(...m.posicion(i), brilla);
      sonar({ tono: 90, hasta: 40, dura: 3.5, volumen: 0.16, onda: 'triangle' });
    } else latido(0.12, 0.3);
    this.pasar(j, 6);
    vida.fiesta = FIESTA;
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'abrir' ? ['Rugió como veinte tormentas. Se nos volaron los sombreros, los de verdad y los otros. Y después empezó a bajar, despacito, dando vueltas.', 'Y mirá los azules. Estaban dormidos porque les faltaba ese aire. Llevate unos cuantos: que alumbren en tu casa.'] : ['Bajamos todos a la sala, hasta los más chicos. Tres golpes, la pausa, y uno. Y del otro lado, por primera vez, contestó bajito.', 'Cuando las demás ciudades sepan lo que hicieron, abrimos juntos. Llevate un tambor: por si algún día hay que avisar.'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 5) return [];
    const total = x.ciudad.lugares.oido?.length ?? 0, cuida = x.vida.quien('custodia')?.nombre ?? '', escribe = x.vida.quien('escriba')?.nombre ?? '';
    const detalle = ['', `escuchar en las trompetas ${g.leidas.length}/${total}`, `contarle a ${escribe}, abajo, en la sala del cuaderno`, 'contestar en el tambor grande: tres golpes seguidos, una pausa y uno', 'entrar detrás de la tapia de cera, en las galerías', `contarle a ${cuida} lo que encontraste`][g.paso]!;
    return [{ titulo: `Lo que late en ${x.vecino.t.nombre}:`, detalle, listo: false }];
  }
}
