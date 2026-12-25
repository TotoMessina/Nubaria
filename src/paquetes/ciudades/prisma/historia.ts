import type * as THREE from 'three';
import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import * as B from './bloques';
import { dibujar, recorrer } from './rayo';

/**
 * El aviso que nadie recibió. Los pasos van en orden:
 * 0 nadie contó nada · 1 mirar por las miras · 2 llevárselo a quien hace las cuentas · 3 llevar la luz hasta la puerta de cristal · 4 leer lo que hay atrás · 5 decidir · 6 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; final: 'cartas' | 'calcular' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], final: null });
const COLOR = '#ffc9a0', LATON = '#d9ae58', FIESTA = 100, AMISTAD = 25;

export const VISTAS: readonly string[] = [
  'La lente apunta al borde de la isla. En el vidrio hay una rayita grabada y, al lado, una fecha. La bruma está justo en la rayita. Ni un dedo más arriba ni más abajo.',
  'Se ve la torre de un faro, sin luz. En el aro de bronce alguien grabó: «Éste, primero. Después los otros cuatro, la misma noche». La letra es prolija, de quien no tiene dudas.',
  'Mirás hacia abajo, donde la bruma gira despacio. En el aro dice: «Sin faros que la llamen, sin raíz que la beba y sin pozo donde dormir, sube. Está calculado».',
  'El telescopio grande. Atrás del ocular, donde nadie limpia, está la fecha en que se hizo la cuenta: tres años antes de que subiera la bruma.',
];
export const LETRA: readonly string[] = [
  'Un cajón lleno de cartas, atadas de a diez. A la ciudad del fuego. A las copas. A los que escuchan. A los pueblos de lava y a los de los cerezos. Todas dicen lo mismo: «No apaguen los faros. No corten la raíz. No tapen el pozo. La bruma va a subir».',
  'Todas tienen el lacre entero. Ninguna salió de acá.',
  'Encima hay una nota: «¿Y si la cuenta está mal? Seríamos la burla de todas las islas. Revisemos una vez más antes de mandarlas». Abajo, con otra tinta: «Ya subió. Digamos que avisamos».',
];

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  private haz: THREE.Object3D | null = null;
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad del observatorio'; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = COLOR): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [330, 415, 494, 659].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.055, demora: i * 0.12 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- La luz ---- */
  /** Se olvida del dibujo: al cambiar de mundo ya no está. */
  olvidar(): void { this.haz = null; }
  private camino(j: Juego, c: Ciudad): ReturnType<typeof recorrer> { const [l, s] = c.lugares.lampara!, n = (id: string) => j.registro.num(id); return recorrer(j.mundo, l!, s!, [n(B.ESPEJO), n(B.ESPEJO_B)]); }
  /** Dibuja el rayo si la lámpara está prendida y todavía no se ve. */
  alumbrar(j: Juego, c: Ciudad): void {
    if (this.g.paso < 3 || this.haz) return;
    this.haz = dibujar(this.camino(j, c).puntos);
    j.render.objetos.add(this.haz);
  }
  private apagar(j: Juego): void { if (this.haz) { j.render.objetos.remove(this.haz); this.haz.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); } this.haz = null; }
  /** ¿La luz llegó a la puerta? Entonces se abre. */
  private probar(j: Juego, c: Ciudad): void {
    this.apagar(j);
    if (this.g.paso !== 3 || !j.esBloque(this.camino(j, c).fin, B.CRISTAL)) return;
    this.abrir(j, c);
    [523, 659, 784, 1047, 1319].forEach((tono, i) => sonar({ tono, dura: 1.2, volumen: 0.05, demora: i * 0.09 }));
    j.avisar('La luz entra en el cristal, el cristal canta, y la puerta se deshace en brillos.', 6000);
    this.pasar(j, 4);
  }
  /** Se deshace la puerta. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares.cristal ?? []) for (const k of [0, 1]) if (j.esBloque([x, y + k, z], B.CRISTAL)) j.mundo.cambiar(x, y + k, z, 0); }
  espejo(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const otro = j.esBloque(pos, B.ESPEJO) ? B.ESPEJO_B : B.ESPEJO;
    j.mundo.cambiar(...pos, j.registro.num(otro));
    sonar({ tono: 520, hasta: 690, dura: 0.16, onda: 'triangle', volumen: 0.06 }); sonar({ tono: 1380, dura: 0.5, volumen: 0.025, demora: 0.12 });
    if (this.esCapital(c)) { this.probar(j, c); if (this.g.paso < 3) j.avisar('El espejo gira sin ruido. La lámpara está apagada.', 2500); } else j.avisar('El espejo gira. Acá la lámpara no anda.', 2500);
    return true;
  }
  lampara(j: Juego, c: Ciudad): boolean { j.avisar(this.esCapital(c) && this.g.paso >= 3 ? 'La luz sale derechita. Girá los espejos para llevarla.' : 'Una lámpara con una lente adelante. Está apagada.', 3500); return true; }
  cristal(j: Juego, c: Ciudad): boolean { sonar({ tono: 988, dura: 1.4, volumen: 0.05 }); j.avisar(this.esCapital(c) ? 'Un cristal entero, sin picaporte. Zumba apenas cuando le da la luz.' : 'Una puerta de cristal. Nadie recuerda cómo se abre.', 4000); return true; }

  /* ---- Lo que se toca ---- */
  mira(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, todas = c.lugares.mira ?? [], i = todas.findIndex((p) => p.join() === pos.join()), titulo = i === todas.length - 1 ? 'El telescopio grande' : 'Una mira de terraza';
    if (!this.esCapital(c)) { this.decir(j, titulo, [`Está trabada apuntando hacia ${this.nombre}. Las cuentas importantes se hacían allá.`], undefined, LATON); return true; }
    if (g.final) { this.decir(j, titulo, [g.final === 'cartas' ? 'Muy lejos, en otra isla, alguien prende y apaga un farol. Tres veces. Están contestando.' : 'Hay cola para mirar. Un chico anota, otro mide, y una abuela discute el resultado.'], undefined, LATON); return true; }
    const nueva = g.paso === 1 && i >= 0 && !g.leidas.includes(i);
    if (nueva) { g.leidas.push(i); j.guardar(); }
    const listo = g.leidas.length >= todas.length, cuenta = this.donde()?.vida.quien('calculista')?.nombre ?? 'quien hace las cuentas';
    this.decir(j, titulo, [VISTAS[Math.max(0, i) % VISTAS.length]!, nueva ? (listo ? `Ya miraste por todas. Llevale las fechas a ${cuenta}, en la sala del cálculo, al fondo del escalonado.` : `Llevás ${g.leidas.length} de ${todas.length}.`) : ''].filter(Boolean), undefined, LATON);
    if (nueva && listo) this.pasar(j, 2);
    return true;
  }
  cartas(j: Juego, c: Ciudad): boolean {
    if (!this.esCapital(c)) { this.decir(j, 'El cajón', ['Está vacío. Acá ni siquiera las escribieron.']); return true; }
    if (this.g.paso === 4) this.pasar(j, 5);
    this.decir(j, 'El cajón de las cartas', this.g.final === 'cartas' ? ['Está vacío. Por fin.'] : [...LETRA]);
    return true;
  }
  planetario(j: Juego): boolean { [392, 494, 587].forEach((tono, i) => sonar({ tono, dura: 0.8, volumen: 0.035, demora: i * 0.16 })); this.decir(j, 'El planetario', ['Los mundos dan una vuelta entera y vuelven a su lugar. En la base dice: «El que mira primero, avisa primero».'], undefined, LATON); return true; }
  reloj(j: Juego): boolean { j.avisar(j.esNoche ? 'De noche el reloj de sol descansa.' : `La sombra marca ${j.hora < 0.12 ? 'que recién empieza el día' : j.hora < 0.3 ? 'el mediodía, más o menos' : 'que la tarde se termina'}.`, 3000); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'custodia' ? { dice: `El telescopio que importa está en ${this.nombre}. Éste es para practicar.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'calculista') return this.calculista(j, h, vida);
      if (g.paso === 3 && h.rol.id === 'pulidora') return { dice: 'Cada espejo tiene dos posiciones. Seguí la luz con el dedo y empezá por el primero que toca.' };
      if (g.final && h.rol.id === 'cartero') return { dice: g.final === 'cartas' ? '¡Cuarenta y dos cartas! ¡Con noventa años de atraso! ¡Es el mejor día de mi vida!' : 'Ahora llevo cuentas de una casa a la otra. No son cartas, pero pesan parecido.' };
      if (g.final && h.cara % 2) return { dice: g.final === 'cartas' ? (h.rol.nino ? '¡Contestaron del norte! Dicen que hace frío y que perdón ellos también.' : 'Da vergüenza, sí. Pero es una vergüenza liviana, de las que se pueden llevar.') : (h.rol.nino ? '¡Me dio lo mismo que al calculista! ¡Y él lo revisó dos veces!' : 'Antes el cielo era de cinco personas. Ahora discutimos todos. Es un lío precioso.') };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, yo = h.nombre, cuenta = vida.quien('calculista')?.nombre ?? 'quien hace las cuentas', son = vida.ciudad.lugares.mira?.length ?? 0;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿A quién le avisaron?', accion: () => this.decir(j, yo, ['A todos. Hace noventa años esta ciudad calculó que la bruma iba a subir, y avisó. Nadie nos creyó. Lo aprendemos antes que a caminar.', `Aunque es curioso: en el norte dicen que nunca les llegó nada. ¿Me hacés un favor? Mirá por las ${son} miras: la de la plaza, las dos de la terraza y el telescopio grande. Tienen fechas grabadas. Quiero saber qué sabíamos, y desde cuándo.`], [{ texto: 'Yo miro', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: `Llevás ${g.leidas.length} de ${son} miras. A la terraza se sube por las escaleras de la cascada.` };
      case 2: return { dice: `¿Tres años antes? Llevale esas fechas a ${cuenta}. Está en la sala del cálculo, al fondo.` };
      case 3: return { dice: 'La puerta de cristal... Mi maestra decía que ahí no había nada. Lo decía demasiado seguido.' };
      case 4: return { dice: 'Vi el brillo desde acá. Entrá vos primero. Yo no sé si quiero saber.' };
      case 5: return { opciones: [{ texto: 'Las cartas nunca salieron', accion: () => this.decir(j, yo, ['Nunca... Entonces no es que no nos creyeron. Es que tuvimos miedo de equivocarnos, y después tuvimos vergüenza de haber acertado.', 'Podemos mandarlas ahora, tal como están, con una hoja más que diga la verdad. O guardar el secreto, pero abrir el observatorio: que cualquiera aprenda a hacer la cuenta, así nunca más depende de que unos pocos se animen. ¿Qué harías vos?'], [
        { texto: 'Mandar las cartas', accion: () => this.cerrar(j, v, vida, yo, 'cartas') }, { texto: 'Enseñar a calcular', accion: () => this.cerrar(j, v, vida, yo, 'calcular') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'cartas' ? 'Firmé todas. Con mi nombre, abajo de «perdón». Tardé noventa años menos que los otros.' : 'Ayer una nena de seis años me corrigió una resta. Delante de todos. Fue maravilloso.' };
    }
  }
  private calculista(j: Juego, h: Habitante, vida: Vida): ReturnType<Propio> {
    const yo = h.nombre, dirige = vida.quien('custodia')?.nombre ?? 'quien dirige';
    if (this.g.paso === 2) return { opciones: [{ texto: 'Traigo las fechas de las miras', accion: () => this.decir(j, yo, ['A ver... Sí. Sí. Ay. Lo sabían tres años antes, y sin un solo error. Con tres años se podía frenar todo.', 'Si avisaron, tiene que haber copias de las cartas. Y si hay copias, están atrás de la puerta de cristal, en la sala de los espejos. Se abre con luz, pero la luz sale para cualquier lado: alguien giró todos los espejos.', 'Yo te prendo la lámpara. Vos llevá el rayo de espejo en espejo hasta la puerta. Con tocarlos, giran.'], [{ texto: 'Vamos a ver qué hay', accion: () => { this.pasar(j, 3); this.probar(j, vida.ciudad); } }]) }] };
    if (this.g.paso === 3) return { dice: 'La luz rebota siempre en ángulo recto. Empezá por el primer espejo que toca y seguí de a uno.' };
    if (this.g.paso === 5) return { dice: `Cuarenta y dos cartas. La cuenta estaba bien. Lo que estaba mal éramos nosotros. Hablá con ${dirige}.` };
    if (this.g.final) return { dice: 'Hice la cuenta al revés. Si vuelven los faros, la raíz bebe y el pozo se abre, la bruma baja. Me dio once veces.' };
    return {};
  }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'cartas' | 'calcular'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'cartas' ? [[B.ASTRO, 6], [B.FAROL, 4], [B.ESTANDARTE, 2]] : [[B.ASTRO, 3], [B.ARENA, 2], [B.CELOSIA, 8]], m = j.mundo, r = j.registro;
    for (const [id, k] of premios) j.inventario.sumar(r.num(id), k);
    if (final === 'cartas') {
      // Los apagaron la noche en que subió la bruma, y nunca dijeron por qué.
      const apagado = r.num(B.APAGADO), prendido = r.num(B.ASTRO);
      for (const [i, b] of vida.ciudad.obra) if (b === apagado && m.celdas[i] === apagado) m.cambiar(...m.posicion(i), prendido);
    }
    [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 1.6, volumen: 0.05, demora: 0.3 + i * 0.2 }));
    this.pasar(j, 6);
    vida.fiesta = FIESTA;
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'cartas' ? ['Salieron todas esta mañana. El cartero no quiso que nadie lo ayudara: las cargó de a una, llorando.', 'Y subimos a la sala de los espejos a prender los astros. Los habían apagado de vergüenza la noche en que subió la bruma. Llevate algunos, que alumbren en tu casa.'] : ['Abrimos las puertas y pusimos bancos. Vinieron todos: la tabernera, los chicos, el del puesto. Al principio nadie se animaba a preguntar.', 'Las cartas quedan ahí, para el día en que podamos mirarlas sin bajar la vista. Llevate un reloj de arena: para que no se te pase el momento de avisar.'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 5) return [];
    const total = x.ciudad.lugares.mira?.length ?? 0, dirige = x.vida.quien('custodia')?.nombre ?? '', cuenta = x.vida.quien('calculista')?.nombre ?? '';
    const detalle = ['', `mirar por las miras y el telescopio ${g.leidas.length}/${total}`, `llevarle las fechas a ${cuenta}, en la sala del cálculo`, 'girar los espejos hasta que la luz llegue a la puerta de cristal', 'ver qué hay detrás de la puerta de cristal', `contarle a ${dirige} lo que encontraste`][g.paso]!;
    return [{ titulo: `El aviso de ${x.vecino.t.nombre}:`, detalle, listo: false }];
  }
}
/** Lo que dice un reloj de arena: cuánto falta para que cambie el cielo. */
export const falta = (hora: number, noche: boolean): string => { const k = (((noche ? 1 : 0.5) - hora) % 1 + 1) % 1; return `${k < 0.06 ? 'Quedan pocos granos' : k < 0.2 ? 'Va por la mitad' : 'Recién empieza a caer'}: ${noche ? 'falta para que amanezca' : 'falta para que se haga de noche'}.`; };
