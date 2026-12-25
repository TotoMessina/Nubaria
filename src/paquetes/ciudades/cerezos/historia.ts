import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import { Aguas, PUESTOS, recorrido, type Fin } from './aguas';
import * as B from './bloques';

/**
 * El nombre que borraron. Los pasos van en orden:
 * 0 nadie contó nada · 1 leer las piedras del jardín · 2 llevárselo a quien escribe el libro · 3 llevar un farol hasta la casa · 4 ver la tablilla · 5 decidir · 6 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; timones: number[]; final: 'encender' | 'contar' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], timones: [...PUESTOS], final: null });
const COLOR = '#f2a9c2', GRIS = '#9aa096', FIESTA = 100, AMISTAD = 25;
/** Metros desde los que se ve moverse el agua. */
const SE_VE = 52;

export const PIEDRAS: readonly string[] = [
  '«Los de la isla que se hundió la primera noche. Cuarenta y un nombres». Alguien dejó un cuenco con agua fresca.',
  '«Los que salieron a buscarlos. Doce nombres». Abajo, con otra letra: «Volvió uno. Se lo saca de la piedra con alegría».',
  '«Los que todavía esperamos. Este lado queda en blanco». El blanco está lustrado de tanto pasarle la mano.',
  '«Un nombre. Anotado la víspera». La víspera: el día antes de que subiera la bruma. Donde iba el nombre, la piedra está raspada.',
];
export const LETRA: readonly string[] = [
  'La rasparon con un cuchillo, pero el pincel había marcado la madera. A contraluz, algo se lee.',
  '«Llegó de noche, con cinco llaves en el cinturón, cera en las manos y aserrín en las botas. Pidió que lo anotáramos entre los perdidos. Le dijimos que no había ninguno. "Mañana sí", contestó. "Empiecen por mí"».',
  'Del otro lado, apurado: «Subió la bruma. Era verdad. Si alguien pregunta, acá no vino nadie». Del nombre sólo se salvó un dibujo chiquito, al final: un faro.',
];

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  /** Si ya se sabe el nombre que faltaba. */
  sabe: () => boolean = () => false;
  private aguas: Aguas | null = null;
  private va: Fin | null = null;
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad de los nombres'; }
  private quien(rol: string, si: string): string { return this.donde()?.vida.quien(rol)?.nombre ?? si; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = COLOR): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [349, 440, 523, 698].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.06, demora: i * 0.12 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- El agua ---- */
  /** Se olvida del dibujo: al cambiar de mundo ya no está. */
  olvidar(): void { this.aguas?.borrar(); this.aguas = null; this.va = null; }
  mover(j: Juego, c: Ciudad, dt: number): void {
    const [x, , z] = c.edificios[0]!.pos, lejos = Math.hypot(j.jugador.pos[0] - x, j.jugador.pos[2] - z);
    if (lejos > SE_VE) { if (this.aguas) this.aguas.objeto.visible = false; return; }
    if (!this.aguas) { this.aguas = new Aguas(c.edificios[0]!); this.aguas.poner(this.g.timones, true); j.render.objetos.add(this.aguas.objeto); }
    this.aguas.objeto.visible = true;
    if (this.aguas.mover(dt, !!this.g.final && j.esNoche)) this.llegar(j, c);
  }
  timon(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const i = (c.lugares.timon ?? []).findIndex((p) => p.join() === pos.join());
    if (!this.esCapital(c)) { j.avisar('El timón está atado con una cinta. Acá los faroles van siempre por el mismo lado.', 3000); return true; }
    if (i < 0) return true;
    if (this.va) { j.avisar('Todavía hay un farol navegando.', 2000); return true; }
    if (this.g.final) { j.avisar('El agua va por donde tiene que ir. Mejor dejarla.', 2500); return true; }
    this.g.timones[i] = 1 - this.g.timones[i]!;
    this.aguas?.poner(this.g.timones);
    sonar({ tono: 260, hasta: 190, dura: 0.18, onda: 'triangle', volumen: 0.06 }); sonar({ tono: 520, hasta: 760, dura: 0.25, volumen: 0.025, demora: 0.12 });
    j.guardar();
    return true;
  }
  soltar(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { j.avisar(`Los faroles se sueltan al anochecer. Los más viejos, en ${this.nombre}.`, 3500); return true; }
    if (this.va) { j.avisar('Todavía hay un farol navegando.', 2000); return true; }
    const { puntos, fin } = recorrido(this.g.timones);
    this.va = fin;
    this.aguas?.soltar(puntos);
    [523, 659].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.05, demora: i * 0.15 }));
    j.avisar('Soltaste un farol. Se aleja despacio, girando.', 3000);
    return true;
  }
  /** Lo que pasa cuando el farol termina su viaje. */
  llegar(j: Juego, c: Ciudad): void {
    const fin = this.va;
    this.va = null;
    if (fin === 'apaga') { sonar({ tono: 700, hasta: 180, dura: 0.5, volumen: 0.05 }); j.avisar('El chorro de la caña le cayó justo encima. El farol se apagó y se hundió.', 4500); }
    else if (fin === 'encalla') { sonar({ tono: 240, hasta: 200, dura: 0.4, onda: 'triangle', volumen: 0.05 }); j.avisar('El farol quedó dando vueltas en un rincón sin salida, hasta que se deshizo.', 4500); }
    else if (fin === 'casa' && this.g.paso < 3) j.avisar('El farol se metió debajo de la casa. Se escuchó un golpecito, como contra una traba.', 4500);
    else if (fin === 'casa' && this.g.paso === 3) {
      this.abrir(j, c);
      [294, 370, 440, 587, 740].forEach((tono, i) => sonar({ tono, dura: 1.2, onda: 'triangle', volumen: 0.06, demora: i * 0.14 }));
      j.avisar('El farol se posó en un platillo de piedra, debajo de la casa. Adentro, algo se corrió con un suspiro de papel.', 6000);
      this.pasar(j, 4);
    } else if (fin) j.avisar('El farol llegó a la casa.', 2500);
  }
  /** Se corre el biombo. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares.biombo ?? []) for (const k of [0, 1]) if (j.esBloque([x, y + k, z], B.BIOMBO)) j.mundo.cambiar(x, y + k, z, 0); }
  biombo(j: Juego, c: Ciudad): boolean { sonar({ tono: 180, dura: 0.3, onda: 'triangle', volumen: 0.05 }); j.avisar(this.esCapital(c) ? 'Un cerezo pintado. No se corre: está sujeto desde abajo del piso.' : 'Un cerezo pintado. Detrás guardan las escobas.', 3500); return true; }

  /* ---- Lo que se toca ---- */
  piedra(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, todas = c.lugares.piedra ?? [], i = Math.max(0, todas.findIndex((p) => p.join() === pos.join()));
    if (!this.esCapital(c)) { this.decir(j, 'Una piedra grabada', [`Nombres y más nombres. Al pie dice: «Copiado del libro que está en ${this.nombre}».`], undefined, GRIS); return true; }
    if (g.final && i === 3) { this.decir(j, 'La cuarta piedra', [this.sabe() ? '«Serena. Prestó el fuego». La letra es nueva, y está hecha con una sola respiración.' : g.final === 'encender' ? 'Donde estaba raspado ahora hay un faro chiquito, recién tallado. Y una vela.' : '«Un nombre. Anotado la víspera. Lo borramos por miedo. Si sabés cuál es, escribilo acá».'], undefined, GRIS); return true; }
    const nueva = g.paso === 1 && !g.leidas.includes(i);
    if (nueva) { g.leidas.push(i); j.guardar(); }
    const listo = g.leidas.length >= todas.length;
    this.decir(j, ['La primera piedra', 'La segunda piedra', 'La tercera piedra', 'La cuarta piedra'][i % 4]!, [PIEDRAS[i % PIEDRAS.length]!, nueva ? (listo ? `Ya leíste todas. Contale a ${this.quien('escriba', 'quien escribe el libro')}, en la sala de la casa grande.` : `Llevás ${g.leidas.length} de ${todas.length}.`) : ''].filter(Boolean), undefined, GRIS);
    if (nueva && listo) this.pasar(j, 2);
    return true;
  }
  tablilla(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { this.decir(j, 'Una tablilla lisa', ['Está raspada hasta el fondo. No se lee nada.']); return true; }
    this.decir(j, 'La tablilla borrada', [...LETRA]);
    if (this.g.paso === 4) this.pasar(j, 5);
    return true;
  }
  libro(j: Juego): boolean { this.decir(j, 'El libro de los perdidos', ['Una hoja larguísima, doblada como un fuelle. Cada nombre tiene al lado algo que esa persona hacía: «silbaba mal», «daba de más en el vuelto», «le tenía miedo a los patos».', this.g.paso >= 5 ? 'La primera hoja ya está despegada. Hay un renglón vacío, y un faro dibujado.' : 'La primera hoja está pegada a la tapa. No parece un accidente.'], undefined, GRIS); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'custodia' ? { dice: `Acá copiamos los nombres. El libro de verdad está en ${this.nombre}.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'escriba') return this.escriba(j, h);
      if (g.paso === 3 && h.rol.id === 'jardinera') return { dice: 'Soltá el farol acá mismo y mirá dónde termina. La tabla de cada timón tapa un lado: el agua se va por el otro. Y cuidado con las cañas que chorrean.' };
      if (g.final && h.rol.id === 'cartera') return { dice: 'Llaves, cera, aserrín... Y en el observatorio lo calcularon, y en el norte guardaron las llamas. Cada ciudad tiene un pedazo. Alguien tendría que sentarlos a todos a la misma mesa.' };
      if (g.final && h.rol.id === 'farolero') return { dice: g.final === 'encender' ? 'Anoche conté los faroles y no me sobró ninguno. Primera vez en mi vida.' : 'El que me sobraba lo colgué en la puerta. Es para el que venga con el nombre.' };
      if (g.final && h.cara % 2) return { dice: g.final === 'encender' ? (h.rol.nino ? '¡Soltamos faroles todas las noches! ¡El mío casi no se hunde!' : 'De noche el jardín se llena de luces. Vení cuando oscurezca.') : (h.rol.nino ? 'Yo digo que se llamaba Pedro. Como las carpas.' : 'Leímos la tablilla en voz alta, los dos lados. Nos temblaba la voz, pero la leímos.') };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, yo = h.nombre, libro = this.quien('escriba', 'quien escribe el libro'), son = vida.ciudad.lugares.piedra?.length ?? 0;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿De quién son los nombres?', accion: () => this.decir(j, yo, ['De los que se llevó la bruma. De todas las islas, no sólo de la nuestra. Alguien tenía que acordarse, y nosotros tenemos buena letra.', `Cada noche prendemos un farol por nombre. Y cada noche, cuando terminamos, sobra uno. Un farol sin nombre. Mi madre decía «contaste mal», y se iba. En el jardín hay ${son} piedras grabadas, las más viejas. ¿Las leés por mí? Yo ya las sé de memoria, y así no se ve nada.`], [{ texto: 'Yo las leo', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: `Llevás ${g.leidas.length} de ${son} piedras. Dos están en la plaza, y dos en el jardín, entre los puentes.` };
      case 2: return { dice: `¿La víspera? Eso no puede ser. La víspera no se había perdido nadie. Preguntale a ${libro}, adentro.` };
      case 3: return { dice: 'De chica jugábamos a llegar con un farol hasta la casa. No llegó nunca ninguno. Pensábamos que era así el juego.' };
      case 4: return { dice: 'Escuché correrse el biombo. Entrá vos. A mí me enseñaron a no mirar para ese lado.' };
      case 5: return { opciones: [{ texto: 'Borraron un nombre', accion: () => this.decir(j, yo, ['Entonces no contaba mal. Era para él. O para ella. Ni eso dejamos anotado.', 'Vino a avisarnos, y lo único que pidió fue que alguien se acordara. Y nosotros, justo nosotros, lo borramos para que no nos hicieran preguntas.', 'Podemos prender su farol, aunque no sepamos el nombre, y dejar que baje por el agua con los demás. O sacar la tablilla a la puerta, contar lo que hicimos y pedirle a cada uno que pase que ayude a encontrarlo. ¿Qué harías vos?'], [
        { texto: 'Encender su farol', accion: () => this.cerrar(j, v, vida, yo, 'encender') }, { texto: 'Contar lo que pasó', accion: () => this.cerrar(j, v, vida, yo, 'contar') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'encender' ? 'Digo todos los nombres, y al final hago un silencio. Ése es el suyo.' : 'Ya pasaron cuatro con una pista. Una era mentira, pero venía con un pastel.' };
    }
  }
  private escriba(j: Juego, h: Habitante): ReturnType<Propio> {
    const yo = h.nombre, dirige = this.quien('custodia', 'quien cuida el farol');
    if (this.g.paso === 2) return { opciones: [{ texto: 'Una piedra dice «la víspera»', accion: () => this.decir(j, yo, ['Bajá la voz. Las paredes son de papel.', 'Nosotros no borramos. Es la primera regla. Pero la regla la escribieron después de haber borrado uno. La tablilla está ahí, atrás del biombo, y no la vi nunca.', 'Se abre con peso: abajo de la casa hay un platillo, y un farol que llegue por el agua alcanza. Por eso dieron vuelta los timones, para que no llegue ninguno. Yo saco la cuña. Vos soltá un farol en el embarcadero y andá cambiando los timones hasta que llegue.'], [{ texto: 'Voy al embarcadero', accion: () => this.pasar(j, 3) }]) }] };
    if (this.g.paso === 3) return { dice: 'La boca del canal está al pie de la galería, a un costado de la escalera. Ahí tiene que entrar.' };
    if (this.g.paso === 5) return { dice: `Un faro, dibujado. No es una letra, es una firma. Contale a ${dirige}, antes de que me arrepienta.` };
    if (this.g.final) return { dice: 'Despegué la primera hoja. El renglón está vacío, pero ahora está.' };
    return {};
  }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'encender' | 'contar'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'encender' ? [[B.PRENDIDO, 4], [B.FAROL, 4], [B.CINTAS, 4]] : [[B.PRENDIDO, 2], [B.NOMBRES, 2], [B.ESTANDARTE, 3]], m = j.mundo, r = j.registro;
    for (const [id, k] of premios) j.inventario.sumar(r.num(id), k);
    if (final === 'encender') {
      const frio = r.num(B.FRIO), prendido = r.num(B.PRENDIDO);
      for (const [i, b] of vida.ciudad.obra) if (b === frio && m.celdas[i] === frio) m.cambiar(...m.posicion(i), prendido);
    }
    [262, 349, 440, 523, 698].forEach((tono, i) => sonar({ tono, dura: 1.6, onda: 'triangle', volumen: 0.06, demora: 0.3 + i * 0.2 }));
    this.pasar(j, 6);
    vida.fiesta = FIESTA;
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'encender' ? ['Lo soltamos entre todos. Fue el único que no giró: bajó derecho, como si supiera el camino.', 'Y prendimos los faroles de piedra, que esperaban desde esa noche. Llevate algunos. Si algún día anda cerca, que vea luz.'] : ['La leí yo, en la plaza, de los dos lados. Nadie se fue. Alguien dijo «yo sabía», y le hicieron un lugar en el banco.', 'La tablilla queda en la entrada, con un pincel al lado. Tomá, llevate un estante: los nombres se cuidan mejor si están en muchas casas.'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 5) return [];
    const total = x.ciudad.lugares.piedra?.length ?? 0;
    const detalle = ['', `leer las piedras de la plaza y del jardín ${g.leidas.length}/${total}`, `contarle a ${this.quien('escriba', '')}, en la casa grande`, 'soltar un farol y cambiar los timones hasta que llegue a la casa', 'ver qué hay detrás del biombo', `contarle a ${this.quien('custodia', '')} lo que leíste`][g.paso]!;
    return [{ titulo: `El secreto de ${x.vecino.t.nombre}:`, detalle, listo: false }];
  }
}
