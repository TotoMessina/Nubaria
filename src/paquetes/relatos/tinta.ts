import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import { Goma, Mancha, Palabra, salida } from './dibujo';
import { acorde, type Historia, type Mesa, type Opciones, plano, puestoDe } from './historia';
import { buscarCielo, CUADROS, ENTRADAS, FONDO, GOMA, GRIS, Hoja, LARGO, limpiar, MANCHAS, NEGRA, PALABRAS, PAPEL, RAYADO } from './hoja';
import { LISTA } from './reglas';

const NUBE = { arriba: '#18171b', lado: '#f6f3ea' } as const;
interface Adentro { hoja: Hoja; palabras: Palabra[]; van: number; manchas: Mancha[]; goma: Goma; /** Hasta qué columna borró. */ borro: number; espera: number; sale: Interactuable; puerta: { removeFromParent(): unknown } }

/** Entrar en una historieta, juntar tres palabras y salir antes de que la borren. */
export class Tinta implements Historia {
  private en: Adentro | null = null;
  /** Hay que volver a dibujar lo que se rompió. */
  private tocada = false;
  constructor(private m: Mesa) {}
  get adentro(): boolean { return !!this.en; }
  empieza(): void {}
  meta(j: Juego) {
    const g = this.m.g(), pos = g.pasos.tinta === 1 ? puestoDe(this.m.ciudad(j, 'tinta'), g.gente.tinta[0]) : null;
    return pos ? { nombre: 'Tinta fresca', detalle: 'Pedí un frasco para Doña Viñeta', pos } : null;
  }
  van(): string { const p = this.m.g().pasos.tinta; return this.en ? `${this.en.van} de 3 palabras` : p === 1 ? 'en la ciudad de papel' : 'con Doña Viñeta'; }
  private frasco(j: Juego, nombre: string, oficio: string): Opciones {
    return this.m.g().pasos.tinta !== 1 ? [] : [{ texto: 'Pedir tinta para Doña Viñeta', accion: () => {
      if (this.m.g().pasos.tinta === 1) this.m.avanza(j, 'tinta', 2);
      this.m.decir(j, 'tinta', nombre, oficio, ['«¿Otra vez se le escapó un cuento? Llevá ésta, que es negro lunes: de la que no se corre.»', '«Un consejo. Adentro, si te caés, te vuelven a dibujar. Pero en el último cuadrito hay algo que borra, y no lo hizo nadie de acá. Ahí no te quedes a mirar.»', 'Te da un frasco de tinta fresca.'], [{ texto: 'Se lo llevo' }]);
    } }];
  }
  persona(j: Juego, h: Habitante): Opciones { return this.m.g().gente.tinta[0] === h.rol.id ? this.frasco(j, h.nombre, h.rol.oficio) : []; }
  senor(j: Juego, nombre: string, volver: () => void): Opciones {
    const g = this.m.g();
    if (g.pasos.tinta === 1) return g.gente.tinta.length ? [] : this.frasco(j, nombre, 'la tinta');
    if (g.pasos.tinta !== 2 && g.pasos.tinta !== 3) return [];
    return [{ texto: 'Entrar en el dibujo', accion: () => this.m.decir(j, 'tinta', nombre, 'el cuento sin principio', ['Doña Viñeta vuelca la tinta sobre la hoja, y los bordes se corren para hacerte lugar.', '«Son tres cuadritos. Juntá las palabras en orden: había, una, vez. Las manchas empujan, y si te caés empezás el cuadrito de nuevo. Para salir antes, tocá la hoja doblada de la entrada.»'], [{ texto: 'Saltar adentro', accion: () => this.entrar(j) }, { texto: 'Todavía no', accion: volver }]) }];
  }

  /* ---- Entrar y salir ---- */
  entrar(j: Juego): void {
    const g = this.m.g(), c = this.m.ciudad(j, 'tinta'), r = j.registro;
    if (this.en || !c) return;
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
    const o = [PAPEL, NEGRA, GRIS, RAYADO].every((id) => r.existe(id)) ? buscarCielo(j.mundo, c.centro) : null;
    // Si no queda cielo libre, no se traba la historia: las palabras vuelven solas.
    if (!o) { this.m.avanza(j, 'tinta', LISTA); return j.avisar('La hoja no encontró lugar donde abrirse, pero las tres palabras se cayeron solas. Contáselo a Doña Viñeta.', 7000); }
    g.vuelta = [...j.jugador.pos]; g.hoja = o;
    const hoja = new Hoja(j.mundo, o, (id) => r.num(id)), y = o[1] + 3, z = o[2] + FONDO / 2, puerta = salida([o[0] + 1.3, o[1] + 2, z]);
    const sale: Interactuable = { radio: 0.8, nombre: 'La hoja doblada', rotulo: 'Salir del dibujo', centro: () => [o[0] + 1.3, o[1] + 3, z], alUsar: (q) => { this.salir(q); q.avisar('Saliste del dibujo. Las palabras siguen adentro: podés volver a entrar.', 4500); } };
    const palabras = PALABRAS.map((p) => new Palabra(hoja.lugar(p.a), p.dice)), manchas = MANCHAS.map((a, i) => new Mancha(o[0] + a + 0.5, y, z, 1.9, 1.7 + i * 0.35, i * 2.1)), goma = new Goma(o[1] + 2, z);
    this.en = { hoja, palabras, van: 0, manchas, goma, borro: GOMA.desde, espera: GOMA.espera, sale, puerta };
    for (const x of [...palabras, ...manchas, goma]) j.render.objetos.add(x.objeto);
    j.render.objetos.add(puerta); j.interactuables.add(sale);
    goma.objeto.visible = false;
    this.llevar(j, 0);
    acorde(330, 415, 494, 659);
    this.pintar();
    j.guardar();
  }
  private llevar(j: Juego, cuadro: number): void {
    const { jugador } = j;
    jugador.pos = this.en!.hoja.lugar(ENTRADAS[cuadro]!); jugador.pos[1] += 0.01;
    jugador.vel = [0, 0, 0]; jugador.yaw = Math.PI / 2; jugador.pitch = -0.1;
    jugador.liberar(j.mundo);
    j.render.particulas.estallar([jugador.pos[0] - 0.5, jugador.pos[1] + 0.6, jugador.pos[2] - 0.5], NUBE, 24);
  }
  private desarmar(j: Juego): void {
    const e = this.en, g = this.m.g();
    if (!e) return;
    this.en = null;
    for (const p of e.palabras) p.liberar();
    for (const x of [...e.manchas, e.goma]) x.objeto.removeFromParent();
    e.puerta.removeFromParent(); j.interactuables.delete(e.sale);
    e.hoja.quitar();
    g.vuelta = g.hoja = null;
    this.m.tarjeta(null);
  }
  salir(j: Juego): void {
    const v = this.m.g().vuelta;
    this.desarmar(j);
    if (v) { j.jugador.pos = [...v]; j.jugador.vel = [0, 0, 0]; j.jugador.liberar(j.mundo); }
    j.guardar();
  }
  /** Una partida que se cerró adentro del dibujo: se borra la hoja y se vuelve a la ciudad. */
  volverDe(j: Juego): void {
    const g = this.m.g(), { hoja, vuelta } = g;
    g.hoja = g.vuelta = null;
    if (!hoja) return;
    limpiar(j.mundo, hoja);
    const [x, y, z] = j.jugador.pos;
    if (vuelta && x > hoja[0] - 6 && x < hoja[0] + LARGO + 6 && z > hoja[2] - 6 && z < hoja[2] + FONDO + 6 && y > hoja[1] - 6) { j.jugador.pos = [...vuelta]; j.jugador.vel = [0, 0, 0]; j.jugador.liberar(j.mundo); }
  }
  /** Adentro nada se rompe ni se construye: lo puesto vuelve a la mochila. */
  toca(j: Juego, pos: Vec3, puso: Record<string, number> | null): void {
    if (!this.en?.hoja.adentro(pos)) return;
    this.tocada = true;
    if (!puso) return;
    for (const [id, k] of Object.entries(puso)) if (j.registro.existe(id)) j.inventario.sumar(j.registro.num(id), k);
    j.avisar('En el dibujo no se puede construir: la hoja te lo devuelve.', 2500);
  }

  /* ---- Los tres cuadros ---- */
  private pintar(): void { const e = this.en!; this.m.tarjeta({ titulo: e.van < 3 ? `Buscá «${PALABRAS[e.van]!.dice.toLowerCase()}»` : 'Había una vez', grande: `${e.van} de 3`, parte: e.van / 3, apura: e.van === 2 && e.espera <= 0 }); }
  /** Vuelve al principio del cuadro donde se estaba. */
  private repetir(j: Juego, porque: string): void {
    const e = this.en!;
    if (e.van === 2) { e.hoja.repasar(); e.borro = GOMA.desde; e.espera = GOMA.espera; e.goma.objeto.visible = false; }
    sonar({ tono: 420, hasta: 120, dura: 0.35, onda: 'triangle', volumen: 0.1 });
    this.llevar(j, Math.min(2, e.van));
    this.pintar();
    j.avisar(porque, 2200);
  }
  actualizar(j: Juego, dt: number): void {
    const e = this.en;
    if (!e) return;
    const p = j.jugador.pos, [ox, oy] = e.hoja.o, a = p[0] - ox;
    // Se fue por otro lado: con una pluma, con un hechizo o porque reapareció en casa.
    if (!e.hoja.adentro(p, 26)) { this.desarmar(j); j.guardar(); return j.avisar('El dibujo se cerró solo. Podés volver a entrar desde Tinta.', 4500); }
    if (this.tocada) { this.tocada = false; e.hoja.corregir(); }
    for (const w of e.palabras) w.actualizar(dt);
    for (const x of e.manchas) x.actualizar(dt);
    if (p[1] < oy + 0.6 || !e.hoja.adentro(p, 3)) return this.repetir(j, 'Te caíste de la hoja, y te volvieron a dibujar.');
    if (e.van < 2 && a > CUADROS[e.van]![1] + 1.4) return this.repetir(j, `Te faltó una palabra: «${PALABRAS[e.van]!.dice.toLowerCase()}».`);
    if (e.manchas.some((x) => { const m = x.pos; return Math.hypot(m[0] - p[0], m[2] - p[2]) < 0.85 && p[1] - m[1] < 0.8 && p[1] - m[1] > -1; })) return this.repetir(j, 'Una mancha te pasó por encima.');
    if (e.van === 2) {
      // La goma arranca cuando se entra en el último cuadro, y no espera a nadie.
      if (e.espera > 0) { if (a > CUADROS[2][0] - 0.5 && (e.espera -= dt) <= 0) { sonar({ tono: 80, hasta: 140, dura: 0.8, onda: 'sawtooth', volumen: 0.09 }); this.pintar(); } } else {
        const hasta = Math.min(LARGO, e.borro + GOMA.rapidez * dt);
        for (let c = Math.floor(e.borro) + 1; c <= Math.floor(hasta); c++) { e.hoja.borrar(c); sonar({ tono: 160 + (c % 3) * 30, dura: 0.06, onda: 'square', volumen: 0.025 }); }
        e.borro = hasta;
      }
      e.goma.objeto.visible = e.espera <= 0;
      e.goma.actualizar(dt, ox + e.borro, true);
      if (e.espera <= 0 && a < e.borro + 0.5) return this.repetir(j, 'La goma te alcanzó. Esta vez, corré.');
    }
    const w = PALABRAS[e.van]!, l = e.hoja.lugar(w.a);
    if (plano(l, p) > 1.5 || Math.abs(l[1] - p[1]) > 1.8) return;
    e.palabras[e.van]!.objeto.visible = false;
    j.render.particulas.estallar([l[0] - 0.5, l[1] + 0.8, l[2] - 0.5], { arriba: '#ffd36b', lado: '#18171b' }, 34);
    e.van++;
    acorde(523 * 1.12 ** e.van, 659 * 1.12 ** e.van, 784 * 1.12 ** e.van);
    if (e.van < 3) { this.pintar(); j.avisar(`Encontraste «${w.dice.toLowerCase()}».`, 2200); return; }
    this.salir(j);
    this.m.avanza(j, 'tinta', LISTA);
    j.avisar('«Había una vez.» A la goma no le quedó nada que borrar, y la hoja te devolvió a la ciudad.', 7000);
  }
  olvidar(): void { this.en = null; this.tocada = false; }
}
