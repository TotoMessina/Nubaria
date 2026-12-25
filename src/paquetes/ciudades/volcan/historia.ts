import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import * as B from './bloques';
import { encaje, giran, PUESTAS, RUEDAS, Tren } from './tren';
import { TREN } from './trazado';

/**
 * Las llaves que nadie dijo que había hecho. Los pasos van en orden:
 * 0 nadie contó nada · 1 leer las placas de las máquinas · 2 llevárselo a quien cuida el libro · 3 armar el tren de engranajes · 4 ver el molde · 5 decidir · 6 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; ruedas: number[]; final: 'fundir' | 'grabar' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], ruedas: [...PUESTAS], final: null });
const COLOR = '#ff9a4a', HIERRO = '#8b9098', FIESTA = 100, AMISTAD = 25;
/** Metros desde los que se ven moverse las ruedas, y desde los que se escucha el martillo. */
const SE_VE = 48, SE_OYE = 26;

export const PLACAS: readonly string[] = [
  '«Con este martillo se hizo la máquina del primer faro. Gira sola. Alumbra sola. No se apaga sola». Las tres frases están grabadas hondo, con orgullo.',
  '«Segundo faro y tercero. Para que duren mil años, se hicieron sin llave de apagar». Alguien pasó una lima por encima de «sin».',
  '«Cuarto faro». Abajo, con otra letra y muy chiquito: «Se probó la llave número uno. Anda».',
  '«Quinto faro». Atrás de la placa, donde sólo se ve agachándose: «Llaves dos, tres, cuatro y cinco. Entregadas. No se preguntó».',
];
export const LETRA: readonly string[] = [
  'Un molde de arcilla cocida, con cinco llaves en hueco. Todavía quedan gotas de metal.',
  'La hoja que falta en el libro está acá, doblada en cuatro: «Cinco llaves para apagar cinco faros. Pagan el triple si no se pregunta para qué».',
  'Abajo, la lista de los que trabajaron. Un nombre está tachado, y al lado dice: «La aprendiza preguntó. Se la mandó a su casa».',
];

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  private tren: Tren | null = null;
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad de la fragua'; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = COLOR): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [196, 247, 294, 392].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.06, demora: i * 0.12 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- Las ruedas ---- */
  /** Se olvida del dibujo: al cambiar de mundo ya no está. */
  olvidar(): void { this.tren?.borrar(); this.tren = null; }
  /** Dibuja las ruedas cuando hay alguien cerca, y las mueve. */
  mover(j: Juego, c: Ciudad, dt: number): void {
    const [x, , z] = c.edificios[0]!.pos, lejos = Math.hypot(j.jugador.pos[0] - x, j.jugador.pos[2] - z);
    if (lejos > SE_VE) { if (this.tren) this.tren.objeto.visible = false; return; }
    if (!this.tren) {
      const ejes = c.lugares.tren!, [a] = ejes, m = c.lugares.martillo![0]!, g = c.edificios[0]!.giro, frente = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
      // El frente de la ciudad es hacia donde mira la pared de los ejes.
      const f = frente.find(([p, q]) => !j.mundo.solido(a![0] + p, a![1], a![2] + q) && j.mundo.solido(a![0] - p, a![1], a![2] - q)) ?? frente[g]!;
      this.tren = new Tren(ejes, f, m);
      this.tren.calzar(this.g.ruedas);
      j.render.objetos.add(this.tren.objeto);
    }
    this.tren.objeto.visible = true;
    const golpe = this.tren.mover(dt, this.g.paso >= 3 ? giran(this.g.ruedas) : 0, this.g.paso >= 4);
    if (golpe && lejos < SE_OYE) {
      const k = 1 - lejos / SE_OYE, [p, q, r] = c.lugares.martillo![0]!;
      sonar({ tono: 92, hasta: 46, dura: 0.28, onda: 'triangle', volumen: 0.11 * k }); sonar({ tono: 1240, dura: 0.35, volumen: 0.018 * k });
      j.render.particulas.estallar([p, q + 0.5, r], { arriba: '#ffcf6a', lado: '#ff7a2a' }, 7);
    }
  }
  eje(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const i = (c.lugares.tren ?? []).findIndex((p) => p.join() === pos.join());
    if (!this.esCapital(c)) { j.avisar(`Un eje sin rueda. Se las llevaron todas a ${this.nombre}.`, 3000); return true; }
    if (i <= 0 || i >= TREN.length - 1) { j.avisar(i ? 'La última rueda, la que abre la puerta. Está soldada.' : this.g.paso >= 3 ? 'La primera rueda. La mueve el volcán, y no se saca.' : 'La primera rueda. Está frenada con una traba.', 3000); return true; }
    if (this.g.paso >= 4) { j.avisar('Gira tan parejo que da pena tocarla.', 2500); return true; }
    const { ruedas } = this.g, antes = giran(ruedas);
    ruedas[i - 1] = (ruedas[i - 1]! + 1) % RUEDAS.length;
    this.tren?.calzar(ruedas);
    sonar({ tono: 420, hasta: 300, dura: 0.09, onda: 'square', volumen: 0.04 }); sonar({ tono: 880, dura: 0.3, volumen: 0.03, demora: 0.08 });
    if (this.g.paso < 3) { j.avisar(`Pusiste la rueda ${RUEDAS[ruedas[i - 1]!]!.nombre}. No se mueve nada: la primera está frenada.`, 3000); j.guardar(); return true; }
    const van = giran(ruedas);
    if (van === TREN.length) this.andar(j, c);
    else {
      // Lo que se dice es de esta rueda con la anterior, que es la que le tiene que dar fuerza.
      const k = encaje(ruedas, i - 1), nombre = `Rueda ${RUEDAS[ruedas[i - 1]!]!.nombre}`;
      j.avisar(van > i ? `${nombre}: engancha y gira.` : k > 0 ? `${nombre}: se traba con la anterior. Es demasiado grande.` : k < 0 ? `${nombre}: no llega a tocar a la anterior.` : `${nombre}: encaja, pero a la anterior todavía no le llega fuerza.`, 3000);
      if (van > antes) sonar({ tono: 196, hasta: 262, dura: 0.5, onda: 'triangle', volumen: 0.06, demora: 0.15 });
      j.guardar();
    }
    return true;
  }
  private andar(j: Juego, c: Ciudad): void {
    this.abrir(j, c);
    [98, 131, 165, 196, 262].forEach((tono, i) => sonar({ tono, dura: 1.1, onda: 'triangle', volumen: 0.07, demora: i * 0.12 }));
    j.avisar('Las seis ruedas giran juntas. La puerta de hierro se hunde en el piso, y el martillo grande vuelve a golpear.', 6000);
    this.pasar(j, 4);
  }
  /** Se abre la puerta. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares['puerta-moldes'] ?? []) for (const k of [0, 1]) if (j.esBloque([x, y + k, z], B.PUERTA)) j.mundo.cambiar(x, y + k, z, 0); }
  puerta(j: Juego, c: Ciudad): boolean { sonar({ tono: 110, dura: 0.6, onda: 'triangle', volumen: 0.07 }); j.avisar(this.esCapital(c) ? 'Hierro macizo, sin cerradura. La mueve la última rueda del tren.' : 'Una puerta de hierro. Acá nadie recuerda qué guardaba.', 4000); return true; }

  /* ---- Lo que se toca ---- */
  maquina(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, todas = c.lugares.maquina ?? [], i = todas.findIndex((p) => p.join() === pos.join()), titulo = ['El martillo pilón', 'El fuelle grande', 'El torno', 'La prensa'][Math.max(0, i)]!;
    if (!this.esCapital(c)) { this.decir(j, titulo, [`En la placa dice: «Copia. La primera está en ${this.nombre}».`], undefined, HIERRO); return true; }
    if (g.final) { this.decir(j, titulo, [g.final === 'grabar' ? 'Hay una placa nueva, recién grabada. Dice quién la hizo, y para qué sirve.' : 'Alguien limpió la placa hasta sacarle brillo. Ya no esconde nada.'], undefined, HIERRO); return true; }
    const nueva = g.paso === 1 && i >= 0 && !g.leidas.includes(i);
    if (nueva) { g.leidas.push(i); j.guardar(); }
    const listo = g.leidas.length >= todas.length, libro = this.donde()?.vida.quien('archivera')?.nombre ?? 'quien cuida el libro';
    this.decir(j, titulo, [`Tiene una placa: ${PLACAS[Math.max(0, i) % PLACAS.length]!}`, nueva ? (listo ? `Ya leíste todas. Contale a ${libro}, en el cuarto del libro de pedidos, al costado de la fragua.` : `Llevás ${g.leidas.length} de ${todas.length}.`) : ''].filter(Boolean), undefined, HIERRO);
    if (nueva && listo) this.pasar(j, 2);
    return true;
  }
  molde(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { this.decir(j, 'Un molde', ['Está roto en pedazos. Alguien quiso que no se supiera qué era.']); return true; }
    if (this.g.paso === 4) this.pasar(j, 5);
    this.decir(j, 'El molde número seis', this.g.final === 'fundir' ? ['Donde estaba el molde quedó una mancha negra en la mesa. Nadie la limpia, para acordarse.'] : [...LETRA]);
    return true;
  }
  libro(j: Juego): boolean { this.decir(j, 'El libro de pedidos', ['Mil años de pedidos: bisagras, anclas, cinco máquinas de faro. Cada uno dice quién lo pidió, quién lo hizo y cuánto costó.', this.g.paso >= 5 ? 'La hoja arrancada volvió a su lugar. Es la única que además dice para qué.' : 'Falta una hoja. La arrancaron con cuidado, con una regla.'], undefined, HIERRO); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'custodia' ? { dice: `Las máquinas de los faros se hicieron en ${this.nombre}. Nosotros hacemos bisagras. Muy buenas bisagras.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'archivera') return this.archivera(j, h, vida);
      if (g.paso === 3 && h.rol.id === 'tornero') return { dice: 'Hay ruedas de tres tamaños. Empezá por la que está al lado de la que gira: si no llega, es chica; si se traba, es grande.' };
      if (g.final && h.rol.id === 'aprendiz') return { dice: g.final === 'fundir' ? 'La del nombre tachado era mi bisabuela. Echó ella el molde al crisol. Bueno, yo. Pero en su nombre.' : 'Mi bisabuela fue la que preguntó. Ahora preguntar es lo primero que se enseña. Yo doy la clase.' };
      if (g.final && h.cara % 2) return { dice: g.final === 'fundir' ? (h.rol.nino ? '¡Se prendieron todos los cuencos! ¡Ahora no me pueden mandar a dormir porque está oscuro!' : 'Con el metal de las llaves llenamos los cuencos de la plaza. Al final sirvieron para dar luz.') : (h.rol.nino ? '¡Mi clavo dice para qué sirve! Dice «para clavar».' : 'Ayer rechazamos un pedido. El primero en mil años. Dormí bárbaro.') };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, yo = h.nombre, libro = vida.quien('archivera')?.nombre ?? 'quien cuida el libro', son = vida.ciudad.lugares.maquina?.length ?? 0;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿Quién hizo los faros?', accion: () => this.decir(j, yo, ['Nosotros. Las cinco máquinas salieron de esta fragua, y no falló ninguna. Un faro nuestro no se apaga solo.', `Pero se apagaron los cinco, la misma noche. Y no estaban rotos. Toda la vida dije que eso no era cosa nuestra: nosotros sólo hacemos las piezas... ¿Me hacés un favor? Adentro del volcán hay ${son} máquinas con placa. Leelas vos. Yo las tengo tan vistas que ya no las leo.`], [{ texto: 'Yo las leo', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: `Llevás ${g.leidas.length} de ${son} placas. Están adentro: el martillo, el fuelle, el torno y la prensa.` };
      case 2: return { dice: `¿Una llave? ¿Qué llave? Andá con ${libro}. Si se hizo acá, tendría que estar en el libro.` };
      case 3: return { dice: 'Esos engranajes están mal puestos desde antes de que yo naciera. Siempre pensé que era un descuido.' };
      case 4: return { dice: 'El martillo. Hacía noventa años que no sonaba. Entrá, dale. Yo te espero acá.' };
      case 5: return { opciones: [{ texto: 'Ustedes hicieron las llaves', accion: () => this.decir(j, yo, ['Cinco llaves. Para apagar lo mejor que hicimos. Y alcanzó con pagarnos el triple para que nadie preguntara.', 'Una sola preguntó, y la echamos. «Nosotros sólo hacemos las piezas». Mi abuela me lo enseñó como si fuera un orgullo.', 'El molde sigue sano: se podrían hacer otras cinco. Podemos fundirlo hoy, y que no se pueda repetir. O dejarlo a la vista y cambiar la regla: de ahora en más, cada pieza lleva grabado para qué sirve, y si no se sabe, no se hace. ¿Qué harías vos?'], [
        { texto: 'Fundir el molde', accion: () => this.cerrar(j, v, vida, yo, 'fundir') }, { texto: 'Grabar para qué sirve', accion: () => this.cerrar(j, v, vida, yo, 'grabar') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'fundir' ? 'Lo golpeé yo misma. Tres veces. A la cuarta ya era polvo, pero seguí un rato.' : 'Ahora, antes de prender el horno, preguntamos. Se tarda un poco más. Un poco, nada más.' };
    }
  }
  private archivera(j: Juego, h: Habitante, vida: Vida): ReturnType<Propio> {
    const yo = h.nombre, dirige = vida.quien('custodia')?.nombre ?? 'quien dirige la fragua';
    if (this.g.paso === 2) return { opciones: [{ texto: 'Las placas hablan de unas llaves', accion: () => this.decir(j, yo, ['Entonces es eso lo que decía la hoja que falta. Siempre supe que faltaba. Nunca lo dije. Es lo mismo que arrancarla, ¿no?', 'Pero hay algo que no se puede arrancar: acá se guarda el molde de todo lo que se hizo. Están atrás de la puerta de hierro, en la pared de los engranajes. Se abre cuando giran todos, y alguien los puso mal a propósito.', 'Yo le saco la traba a la primera rueda. Vos cambiá las cuatro del medio hasta que la fuerza llegue a la última. Con tocarlas, se cambian.'], [{ texto: 'Voy a hacerlos girar', accion: () => { this.pasar(j, 3); if (giran(this.g.ruedas) === TREN.length) this.andar(j, vida.ciudad); } }]) }] };
    if (this.g.paso === 3) return { dice: 'Dos ruedas tienen que tocarse justo. Ni aire entre los dientes, ni un diente encima de otro.' };
    if (this.g.paso === 5) return { dice: `Voy a coser esa hoja de vuelta en el libro. Con hilo de cobre. Contale a ${dirige}.` };
    if (this.g.final) return { dice: 'Anoté todo, con nombres. También el tachado: le saqué la raya de encima.' };
    return {};
  }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'fundir' | 'grabar'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'fundir' ? [[B.PEBETERO, 4], [B.FAROL, 4], [B.ESTANDARTE, 2]] : [[B.PEBETERO, 2], [B.ENGRANAJE, 4], [B.REJILLA, 8]], m = j.mundo, r = j.registro;
    for (const [id, k] of premios) j.inventario.sumar(r.num(id), k);
    if (final === 'fundir') {
      // El metal de las llaves llena los cuencos que estaban fríos desde aquella noche.
      const frio = r.num(B.FRIO), prendido = r.num(B.PEBETERO);
      for (const [i, b] of vida.ciudad.obra) if (b === frio && m.celdas[i] === frio) m.cambiar(...m.posicion(i), prendido);
    }
    [131, 196, 262, 330, 392].forEach((tono, i) => sonar({ tono, dura: 1.6, onda: 'triangle', volumen: 0.06, demora: 0.3 + i * 0.2 }));
    this.pasar(j, 6);
    vida.fiesta = FIESTA;
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'fundir' ? ['Tres golpes y al crisol. Se juntó toda la ciudad, y nadie dijo una palabra hasta que se derritió.', 'Con ese metal llenamos los cuencos de la plaza. Estaban fríos desde la noche en que se apagaron los faros. Llevate unos cuantos: que algo que se hizo para apagar, alumbre.'] : ['Pusimos el molde en la entrada, con la hoja al lado, para que lo vea todo el que venga a pedir algo.', 'Y grabamos la primera pieza con la regla nueva. Tomá, son para vos. Dicen: «Para adornar una casa. La hicimos nosotros, y sabemos por qué».'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 5) return [];
    const total = x.ciudad.lugares.maquina?.length ?? 0, dirige = x.vida.quien('custodia')?.nombre ?? '', libro = x.vida.quien('archivera')?.nombre ?? '';
    const detalle = ['', `leer las placas de las máquinas, adentro del volcán ${g.leidas.length}/${total}`, `contarle a ${libro}, en el cuarto del libro de pedidos`, `cambiar los engranajes hasta que giren los seis: van ${giran(g.ruedas)}`, 'ver qué hay detrás de la puerta de hierro', `contarle a ${dirige} lo que encontraste`][g.paso]!;
    return [{ titulo: `El secreto de ${x.vecino.t.nombre}:`, detalle, listo: false }];
  }
}
