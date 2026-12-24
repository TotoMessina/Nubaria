import type { Juego } from '../../../motor/juego';
import { sonar } from '../../../motor/sonido';
import type { Dialogo, Vec3 } from '../../../motor/tipos';
import type { Vecino } from '../../vecindad/vecino';
import type { Ciudad } from '../tipos';
import type { Habitante, Propio, Vida } from '../vida';
import * as B from './bloques';

/**
 * El fuego que no se apaga. Los pasos van en orden:
 * 0 nadie contó nada · 1 falta leña · 2 leer las piedras · 3 hablar con quien lleva la memoria · 4 pedir la llave · 5 bajar a la cripta · 6 decidir · 7 terminado.
 */
export interface Guardado { capital: string | null; paso: number; leidas: number[]; final: 'contar' | 'guardar' | null }
export const nuevo = (): Guardado => ({ capital: null, paso: 0, leidas: [], final: null });
export const LENA = 'base:tronco', LENOS = 8;
const TINTA = '#ffb45a', PIEDRA = '#bcd3e6', FIESTA = 100, AMISTAD = 25;

export const PIEDRAS: readonly string[] = [
  '«Primer invierno. Vinimos por el oro de las montañas y encontramos nieve. Enterramos a tres. Hicimos la muralla con las manos.»',
  '«Segundo invierno. La leña no prende: el frío la apaga antes. Las criaturas ya no lloran, y eso es peor.»',
  '«Esta noche volvieron los cinco que salieron a buscar calor. Traen algo tapado con mantas. Alumbra a través de la lana.»',
  '«El fuego arde en la plaza y no pide casi nada. Nadie preguntó de dónde salió. Desde la torre, el mar de nubes amaneció más alto.»',
];
export const QUINTA = '«Lo decimos una vez y lo tapamos. Fuimos a los faros, a los cinco, y de cada uno sacamos la llama. Juntas dieron un solo fuego, que no se apaga. Esa misma noche se apagaron las luces y la bruma empezó a subir. Salvamos a nuestros hijos. No sabemos a cuántos ajenos ahogamos. Quien lea esto, que decida mejor que nosotros.»';

export class Historia {
  g: Guardado = nuevo();
  juego: Juego | null = null;
  constructor(private donde: () => { ciudad: Ciudad; vecino: Vecino; vida: Vida } | null) {}

  esCapital(c: Ciudad): boolean { return this.g.capital === c.clave; }
  private get nombre(): string { return this.donde()?.vecino.t.nombre ?? 'la ciudad del fuego'; }
  private decir(j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones'] = [{ texto: 'Seguir' }], color: Dialogo['color'] = TINTA): void { j.hablar({ nombre, color, parrafos, opciones }); }
  private pasar(j: Juego, paso: number): void {
    if (this.g.paso >= paso) return;
    this.g.paso = paso;
    [392, 494, 587, 740].forEach((tono, i) => sonar({ tono, dura: 0.5, volumen: 0.06, demora: i * 0.12 }));
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }

  /* ---- Lo que se toca ---- */
  fuego(j: Juego, c: Ciudad): boolean {
    const { g } = this;
    if (!this.esCapital(c)) { this.decir(j, 'El fuego de la plaza', [`Lo encendieron con una brasa que trajeron de ${this.nombre}, y tampoco se apaga.`]); return true; }
    if (g.paso !== 1) { this.decir(j, 'El fuego que no se apaga', [g.final === 'contar' ? 'Ahora todos saben de dónde salió. Igual se acercan a calentarse las manos.' : 'Arde sin humo. Si mirás un rato, parece que fueran cinco llamas y no una.']); return true; }
    const hay = j.inventario.cuentaDe(LENA);
    if (hay < LENOS) { j.avisar(`Faltan leños para esta noche: ${hay}/${LENOS} troncos.`, 3500); return true; }
    if (!j.inventario.gastar(j.registro.num(LENA), LENOS)) return true;
    const [x, y, z] = c.lugares.fuego![0]!;
    j.render.particulas.estallar([x, y + 1, z], { arriba: '#ffb347', lado: '#ff7a2e' }, 50);
    this.pasar(j, 2);
    this.decir(j, 'El fuego que no se apaga', ['Los ocho leños se prenden juntos, sin humo. Por un instante la llama se abre en cinco, y cada una tira para un lado distinto.', 'En la piedra de al lado hay algo grabado. No es la única que viste en la ciudad.']);
    return true;
  }
  piedra(j: Juego, c: Ciudad, pos: Vec3): boolean {
    const { g } = this, runas = c.lugares.runa ?? [], i = runas.findIndex((p) => p.join() === pos.join());
    if (i < 0) { this.quinta(j, c); return true; }
    if (!this.esCapital(c)) { this.decir(j, 'Piedra grabada', [`«Salimos de ${this.nombre} con una brasa y un mapa. Lo demás quedó escrito allá.»`], undefined, PIEDRA); return true; }
    if (g.paso >= 2 && !g.leidas.includes(i)) { g.leidas.push(i); j.guardar(); }
    const total = runas.length, todas = g.leidas.length >= total;
    this.decir(j, 'Piedra grabada', [PIEDRAS[i % PIEDRAS.length]!, g.paso === 2 ? (todas ? 'Son todas las de la calle, pero la historia queda cortada. En la Casa de la Memoria tienen que saber.' : `Piedras leídas: ${g.leidas.length} de ${total}.`) : ''].filter(Boolean), undefined, PIEDRA);
    if (g.paso === 2 && todas) this.pasar(j, 3);
    return true;
  }
  private quinta(j: Juego, c: Ciudad): void {
    if (!this.esCapital(c)) return this.decir(j, 'Piedra sin grabar', ['La pulieron para escribir algo y nunca lo hicieron.'], undefined, PIEDRA);
    if (this.g.paso === 5) this.pasar(j, 6);
    this.decir(j, 'La quinta piedra', [QUINTA], undefined, PIEDRA);
  }
  lente(j: Juego, c: Ciudad): boolean {
    this.decir(j, 'Lente partida', this.esCapital(c) ? ['Es la lente de un faro. Alguien la bajó entera y la guardó acá, rajada, con una luz que todavía le queda adentro.', 'En el borde de bronce hay una marca que no es de esta ciudad: un círculo de astros.'] : ['Un farol viejo de los que se usaban en los faros. Ya no sirve.']);
    return true;
  }
  reja(j: Juego, c: Ciudad): boolean {
    j.avisar(!this.esCapital(c) ? `Está cerrada. Acá guardan leña para el invierno largo.` : this.g.paso < 4 ? 'Una reja con candado, abajo del salón. Alguien tiene que tener la llave.' : `La llave la tiene ${this.donde()?.vida.quien('custodia')?.nombre ?? 'quien cuida el fuego'}.`, 4000);
    return true;
  }
  atril(j: Juego): boolean { this.decir(j, 'Libro de la vigilia', ['«Noche 11.204. Ocho leños. Viento del norte. El fuego, bien.»', '«Noche 11.205. Ocho leños. Nevó. El fuego, bien.»', 'Son miles de renglones iguales. Las primeras páginas están arrancadas con cuidado, casi con pena.'], undefined, PIEDRA); return true; }

  /* ---- Lo que se habla ---- */
  propio(v: Vecino, vida: Vida): Propio {
    return (j, h) => {
      const { g } = this, c = vida.ciudad;
      if (!this.esCapital(c)) return h.rol.id === 'cronista' ? { dice: `Nuestro fuego es hijo del de ${this.nombre}. Si te interesan las historias viejas, empezá por ahí.` } : {};
      if (h.rol.id === 'custodia') return this.custodia(j, v, vida, h);
      if (h.rol.id === 'cronista') return this.cronista(h, vida);
      if (g.final === 'contar' && h.cara % 2) return { dice: h.rol.nino ? '¿Entonces el fuego era de los faros? ¡Hay que devolvérselo!' : 'Crecí al lado de ese fuego. Ahora lo miro y pienso en los que se quedaron a oscuras.' };
      return {};
    };
  }
  private custodia(j: Juego, v: Vecino, vida: Vida, h: Habitante): ReturnType<Propio> {
    const { g } = this, hay = j.inventario.cuentaDe(LENA), yo = h.nombre;
    switch (g.paso) {
      case 0: return { opciones: [{ texto: '¿Qué es ese fuego?', accion: () => this.decir(j, yo, ['Lo único que no se apagó desde que subió la bruma. Afuera se murieron los faros, uno tras otro. Este siguió.', `De noche come ocho leños. Hoy la leña viene atrasada, y nunca, nunca faltó uno. ¿Me traés ${LENOS} troncos?`], [{ texto: 'Yo los traigo', accion: () => this.pasar(j, 1) }, { texto: 'Ahora no puedo' }]) }] };
      case 1: return { dice: hay >= LENOS ? 'Traés los leños. Ponelos vos en la copa. Es justo que lo haga quien los cargó.' : `Todavía falta leña para esta noche. Son ${LENOS} troncos, y tenés ${hay}.` };
      case 2: return { dice: 'Te vi mirar las piedras. Las grabaron los primeros. Leelas, si querés. Yo ya sé lo que dicen.' };
      case 3: return { dice: 'Hoy no tengo ganas de hablar de piedras.' };
      case 4: return { opciones: [{ texto: '¿Qué hay abajo del salón?', accion: () => this.decir(j, yo, ['...', 'Mi abuela me dio la llave y me hizo jurar que no la iba a usar. Ella tampoco la usó. Somos tres generaciones cuidando una puerta.', 'Tomá. Estoy cansada de no saber si tengo razón. La escalera está detrás de mi sillón.'], [{ texto: 'Voy a bajar', accion: () => { this.abrir(j, vida.ciudad); this.pasar(j, 5); } }]) }] };
      case 5: return { dice: 'La reja está abierta. La escalera sale de atrás del sillón. Andá sin apuro.' };
      case 6: return { opciones: [{ texto: 'Leí la quinta piedra', accion: () => this.decir(j, yo, ['Entonces es cierto. Apagaron los faros para que nosotros viviéramos.', 'Afuera está toda la ciudad. Puedo tocar la campana y contarlo, o cerrar la reja y seguir poniendo ocho leños por noche. Vos bajaste. ¿Qué harías?'], [
        { texto: 'Contarle la verdad a todos', accion: () => this.cerrar(j, v, vida, yo, 'contar') }, { texto: 'Que quede entre nosotros', accion: () => this.cerrar(j, v, vida, yo, 'guardar') }, { texto: 'Quiero pensarlo' },
      ]) }] };
      default: return { dice: g.final === 'contar' ? 'Dormí de un tirón, por primera vez en años. Cada faro que se prende es un leño menos de culpa.' : 'Ocho leños, como siempre. Pero ahora sé por qué. Gracias por cargarlo conmigo.' };
    }
  }
  private cronista(h: Habitante, vida: Vida): ReturnType<Propio> {
    const yo = h.nombre, guarda = vida.quien('custodia')?.nombre ?? 'quien cuida el fuego';
    if (this.g.paso === 3) return { opciones: [{ texto: 'Leí las piedras de la ciudad', accion: () => { const j = this.juego!; this.decir(j, yo, ['¿Todas? Entonces ya notaste que falta el final. Los primeros grababan de a cinco: una por cada uno de los que salieron a buscar calor.', `En el libro queda media frase: «...la quinta, bajo el asiento, donde no la pise nadie». El único asiento que no se mueve es el sillón del salón. Y la llave de abajo la tiene ${guarda}.`], [{ texto: 'Voy a hablarle', accion: () => this.pasar(j, 4) }]); } }] };
    if (this.g.final) return { dice: this.g.final === 'contar' ? 'Volví a escribir las páginas que faltaban. La marca de los astros en la lente me quita el sueño: alguien sabía lo que iba a pasar.' : 'No me contaste qué había abajo. Está bien. Dejé una página en blanco, por si algún día querés.' };
    return {};
  }
  /** Abre la cripta. Sirve también al volver a una partida. */
  abrir(j: Juego, c: Ciudad): void { for (const [x, y, z] of c.lugares.reja ?? []) for (const k of [0, 1]) if (j.esBloque([x, y + k, z], B.REJA)) j.mundo.cambiar(x, y + k, z, 0); }
  private cerrar(j: Juego, v: Vecino, vida: Vida, yo: string, final: 'contar' | 'guardar'): void {
    if (this.g.final) return;
    this.g.final = final;
    const premios: [string, number][] = final === 'contar' ? [[B.BRASA, 3], [B.ESTANDARTE, 2]] : [[B.BRASA, 3], [B.REMATE, 4]];
    for (const [id, k] of premios) j.inventario.sumar(j.registro.num(id), k);
    this.pasar(j, 7);
    vida.fiesta = final === 'contar' ? FIESTA : 0;
    if (final === 'contar') campanada();
    v.querer(j, AMISTAD);
    this.decir(j, yo, final === 'contar' ? ['Suena la campana y salen todos. Lo cuento yo, de pie, al lado del fuego. Nadie grita. Alguien trae pan. Después, uno por uno, se acercan a la copa.', 'Llevate tres brasas. Son de los faros, no nuestras. Poné luz donde haga falta.'] : ['Entonces lo cargamos entre dos, que pesa menos.', 'Llevate tres brasas. No digas de dónde salieron: decí que son un regalo de Escarcha.'], [{ texto: 'Gracias' }]);
  }

  /** Lo que figura en la lista de pendientes. */
  renglon(j: Juego): { titulo: string; detalle: string; listo: boolean }[] {
    const { g } = this, x = this.donde();
    if (!x || g.paso < 1 || g.paso > 6) return [];
    const hay = Math.min(LENOS, j.inventario.cuentaDe(LENA)), total = x.ciudad.lugares.runa?.length ?? 0, guarda = x.vida.quien('custodia')?.nombre ?? '', memoria = x.vida.quien('cronista')?.nombre ?? '';
    const detalle = ['', `${hay}/${LENOS} troncos para el fuego de la plaza`, `leer las piedras grabadas ${g.leidas.length}/${total}`, `hablar con ${memoria}, en la Casa de la Memoria`, `preguntarle a ${guarda} por la llave`, 'bajar por la escalera de atrás del sillón', `contarle a ${guarda} lo que leíste`][g.paso]!;
    return [{ titulo: `El fuego de ${x.vecino.t.nombre}:`, detalle, listo: g.paso === 1 && hay >= LENOS }];
  }
}
export function campanada(): void { [196, 392, 523, 784].forEach((tono, i) => sonar({ tono, dura: 2.6 - i * 0.5, volumen: 0.09 - i * 0.017 })); sonar({ tono: 196, dura: 2.4, volumen: 0.07, demora: 1.3 }); }
