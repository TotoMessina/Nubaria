import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import { alcanzar } from '../pueblo/caminos';
import { Lampara, Poste, Suenito, TONOS } from './dibujo';
import { alLado, camino, Escena, type Historia, medio, type Mesa, type Opciones, paradas, plano, puestoDe } from './historia';
import { CARGA, LISTA, Sueno, VUELTAS } from './reglas';
import { PRIMERA, TALLER } from './textos';

const SE_VE = 80, DEJA = 14, TOCA = 2.2;
/** Celdas de camino entre un poste y el siguiente. */
export const ENTRE_POSTES = 24;

/** Cuatro lugares alrededor del Núcleo, a la misma altura y separados. */
export function rueda(j: Pick<Juego, 'mundo'>, centro: Readonly<Vec3>): Vec3[] | null {
  const de = alLado(j.mundo, centro);
  if (!de) return null;
  const l = alcanzar(j.mundo, de, 160).lugares.filter((p) => p[1] === de[1] && plano(p, centro) >= 1.9 && plano(p, centro) < 6), r: Vec3[] = [];
  for (const [x, z] of [[0, -3], [3, 0], [0, 3], [-3, 0]] as const) {
    const lejos = (p: Vec3) => Math.hypot(p[0] - centro[0] - x, p[2] - centro[2] - z), libres = l.filter((p) => r.every((q) => plano(p, q) >= 2));
    if (!libres.length) return null;
    r.push(libres.reduce((a, b) => (lejos(b) < lejos(a) ? b : a)));
  }
  return r;
}

/** Repetir lo que sueña el Núcleo, y llevar una carga de poste en poste antes de que se apague. */
export class Voltaje implements Historia {
  private ruta: Vec3[] | null | undefined;
  private escena: Escena | null = null;
  private lamparas: Lampara[] = [];
  private arriba: Suenito | null = null;
  private postes: Poste[] = [];
  private sueno: Sueno | null = null;
  private antes: number | null = null;
  /** Lo que queda de carga, y el poste que sigue. Null si no se la lleva encima. */
  private carga: { queda: number; va: number } | null = null;
  private late = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); }
  private corazon(j: Juego): Vec3 | null { const c = this.m.ciudad(j, 'voltaje'); return c ? c.lugares.corazon?.[0] ?? c.centro : null; }
  /** El poste del Núcleo, los del camino y la primera lámpara, al final. */
  private lugares(j: Juego): Vec3[] | null {
    if (this.ruta === undefined) { const l = camino(j, this.m.ciudad(j, 'voltaje'), 'voltaje'); this.ruta = l && [l[0]!, ...paradas(l, ENTRE_POSTES)]; }
    return this.ruta;
  }
  meta(j: Juego) {
    const g = this.m.g(), p = g.pasos.voltaje, c = this.m.ciudad(j, 'voltaje');
    if (p === 1) { const pos = puestoDe(c, g.gente.voltaje[0]); return pos ? { nombre: 'El taller de repuestos', detalle: 'Ahí saben cómo se le contesta al Núcleo', pos } : null; }
    if (p === 2) { const pos = this.corazon(j); return pos ? { nombre: 'El Núcleo', detalle: 'Tocá una luz y mirá el orden', pos } : null; }
    const l = p === 3 ? this.lugares(j) : null, n = this.carga?.va ?? 0;
    return l ? { nombre: n === 0 ? 'La carga del Núcleo' : n === l.length - 1 ? 'La primera lámpara' : `Poste ${n}`, detalle: n ? 'Corré, antes de que se apague' : 'Tomala y corré de poste en poste', pos: l[n]! } : null;
  }
  van(): string { const p = this.m.g().pasos.voltaje; return p === 1 ? (this.m.g().gente.voltaje.length ? 'en el taller de repuestos' : 'en la Torre Central') : p === 2 ? `${this.sueno?.vuelta ?? 0} de ${VUELTAS.length} vueltas` : p === 3 ? 'desde el Núcleo hasta la primera lámpara' : 'en la Torre Central'; }
  private contar(j: Juego, nombre: string, oficio: string): void {
    this.m.decir(j, 'voltaje', nombre, oficio, TALLER, [{ texto: 'Voy al Núcleo', accion: () => { if (this.m.g().pasos.voltaje === 1) this.m.avanza(j, 'voltaje', 2); } }]);
  }
  persona(j: Juego, h: Habitante): Opciones { const g = this.m.g(); return g.pasos.voltaje === 1 && g.gente.voltaje[0] === h.rol.id ? [{ texto: '¿Cómo se le contesta al Núcleo?', accion: () => this.contar(j, h.nombre, h.rol.oficio) }] : []; }
  senor(j: Juego, nombre: string): Opciones { const g = this.m.g(); return g.pasos.voltaje === 1 && !g.gente.voltaje.length ? [{ texto: '¿Cómo se le contesta al Núcleo?', accion: () => this.contar(j, nombre, 'el sueño') }] : []; }

  /* ---- El sueño ---- */
  private sonarLuz(i: number, volumen = 0.09): void { sonar({ tono: TONOS[i]!.nota, dura: 0.36, onda: 'triangle', volumen }); }
  private ponerLuces(j: Juego): boolean {
    const c = this.corazon(j), l = c && rueda(j, c);
    if (!l) return false;
    const e = (this.escena = new Escena(j));
    this.sueno ??= new Sueno(j.semilla);
    this.arriba = new Suenito(c); e.poner(this.arriba.objeto);
    this.lamparas = l.map((pos, i) => {
      const x = new Lampara(pos, i);
      e.poner(x.objeto);
      e.charla({ radio: 0.6, nombre: `La luz ${TONOS[i]!.nombre}`, rotulo: 'Tocar', centro: () => medio(pos, 0.95), alUsar: (q) => this.tocar(q, i) });
      return x;
    });
    return true;
  }
  private tocar(j: Juego, i: number): void {
    const s = this.sueno;
    if (!s || this.m.g().pasos.voltaje !== 2) return;
    if (s.estado === 'quieto') { s.mostrar(); return j.avisar('El Núcleo sueña. Mirá el orden, y después repetilo.', 3500); }
    const que = s.tocar(i);
    if (!que) return;
    this.lamparas[i]!.prender(); this.sonarLuz(i);
    if (que === 'mal') { sonar({ tono: 170, hasta: 110, dura: 0.4, onda: 'triangle', volumen: 0.1, demora: 0.12 }); j.avisar('Así no era. Lo sueña de nuevo.', 2500); }
    if (que === 'vuelta') j.avisar('¡Eso! Ahora lo mismo, con una luz más.', 2500);
    if (que === 'lista') { this.limpiar(); this.m.avanza(j, 'voltaje', 3); j.avisar('El Núcleo soltó una carga: quiere llegar a la primera lámpara, afuera de la ciudad. Tomala del poste y corré: cada poste la aviva.', 8000); }
  }
  private sonar(j: Juego, dt: number): void {
    // Con la plaza toda construida no entran las luces: el Núcleo se conforma con la visita.
    if (!this.lamparas.length && !this.ponerLuces(j)) return this.m.avanza(j, 'voltaje', 3);
    const s = this.sueno!, c = this.corazon(j)!;
    if (s.estado !== 'quieto' && plano(medio(c), j.jugador.pos) > DEJA) { s.estado = 'quieto'; this.m.tarjeta(null); }
    s.pasar(dt);
    const luz = s.prendida;
    if (luz !== null && luz !== this.antes) this.sonarLuz(luz);
    this.antes = luz;
    this.arriba!.actualizar(dt, luz);
    this.lamparas.forEach((x, i) => x.actualizar(dt, luz === i));
    if (s.estado !== 'quieto') this.m.tarjeta({ titulo: s.estado === 'muestra' ? 'El Núcleo sueña: mirá' : 'Ahora vos', grande: s.estado === 'muestra' ? `Vuelta ${s.vuelta + 1} de ${VUELTAS.length}` : `${s.bien} de ${s.largo}`, parte: s.estado === 'muestra' ? 1 : s.bien / s.largo, apura: false });
  }

  /* ---- La carga ---- */
  private llego(j: Juego): void {
    this.carga = null; this.m.tarjeta(null);
    this.m.avanza(j, 'voltaje', LISTA);
    this.m.decir(j, 'voltaje', 'La primera lámpara', 'todavía tibia', PRIMERA, [{ texto: 'Volver a contarlo' }]);
  }
  private correr(j: Juego, dt: number): void {
    const l = this.lugares(j), g = this.m.g();
    if (!l) return this.llego(j);
    if (!this.postes.length) {
      const e = (this.escena = new Escena(j));
      this.postes = l.map((pos, i) => { const x = new Poste(pos, i === l.length - 1); e.poner(x.objeto); return x; });
      e.charla({ radio: 0.8, nombre: 'El poste del Núcleo', rotulo: 'Tomar la carga', centro: () => medio(l[0]!, 1.3), alUsar: (q) => {
        if (g.pasos.voltaje !== 3) return;
        this.carga = { queda: CARGA.sale, va: 1 }; this.postes.forEach((x, i) => x.prender(i === 0));
        sonar({ tono: 240, hasta: 980, dura: 0.5, onda: 'sawtooth', volumen: 0.05 }); this.m.anota(q, 'voltaje');
      } });
    }
    const x = this.carga;
    if (!x) return;
    const p = j.jugador.pos, q = l[x.va]!;
    x.queda -= dt;
    if ((this.late -= dt) <= 0) { this.late = 0.22; j.render.particulas.estallar([p[0] - 0.5, p[1] + 0.6, p[2] - 0.5], { arriba: '#36e0ff', lado: '#ff62cc' }, 3); }
    if (plano(medio(q), p) < TOCA && Math.abs(q[1] - p[1]) < 3) {
      this.postes[x.va]!.prender(true);
      if (++x.va >= l.length) return this.llego(j);
      x.queda = Math.min(CARGA.tope, x.queda + CARGA.suma);
      sonar({ tono: 440 + x.va * 90, hasta: 660 + x.va * 90, dura: 0.25, onda: 'triangle', volumen: 0.1 });
      this.m.anota(j, 'voltaje');
    } else if (x.queda <= 0) {
      this.carga = null; this.m.tarjeta(null); this.postes.forEach((y) => y.prender(false));
      sonar({ tono: 420, hasta: 90, dura: 0.6, onda: 'sawtooth', volumen: 0.05 });
      this.m.anota(j, 'voltaje');
      return j.avisar('La carga se apagó. El Núcleo tiene más: volvé a la plaza y probá otra vez.', 5000);
    }
    this.m.tarjeta({ titulo: x.va === l.length - 1 ? 'A la primera lámpara' : `Al poste ${x.va} de ${l.length - 2}`, grande: `${Math.max(0, x.queda).toFixed(1)} s`, parte: Math.max(0, x.queda) / CARGA.tope, apura: x.queda < 4 });
  }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; for (const x of this.lamparas) x.soltar(); this.lamparas = []; this.arriba?.soltar(); this.arriba = null; this.postes = []; this.carga = null; this.antes = null; }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.voltaje, c = this.corazon(j), cerca = !!c && plano(medio(c), j.jugador.pos) < SE_VE;
    // Mientras se lleva la carga, los postes de más lejos también tienen que estar.
    if (p === 2 && cerca) { if (this.postes.length) this.limpiar(); this.sonar(j, dt); }
    else if (p === 3 && (cerca || this.carga)) { if (this.lamparas.length) this.limpiar(); this.correr(j, dt); }
    else if (this.escena) this.limpiar();
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.lamparas = []; this.arriba = null; this.postes = []; this.sueno = null; this.antes = null; this.carga = null; }
}
