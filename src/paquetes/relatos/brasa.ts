import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { parable } from '../pueblo/caminos';
import { Forjador, yunque } from './dibujo';
import { acorde, camino, Escena, type Historia, medio, type Mesa, type Opciones, plano } from './historia';
import { ALCANZA, GOLPES_TEMPLE, HECHA, LISTA, Martillo, TEMPLES } from './reglas';
import { VENCIDO } from './textos';

const SE_VE = 60, SE_VA = 24;
/** Metros por segundo que camina, lo que se aleja de su yunque, y lo que saca el martillazo. */
const CAMINA = 2.5, CORREA = 11, DANO = 3;

/** La altura para pararse ahí viniendo de `y`, si no hay más de un escalón. */
export function piso(m: Mundo, x: number, y: number, z: number): number | null { for (const h of [0, 1, -1]) if (parable(m, Math.floor(x), Math.floor(y) + h, Math.floor(z))) return Math.floor(y) + h; return null; }

/** Una máquina que no sabe parar: hay que hacerla errar y pegarle cuando queda abierta. */
export class Brasa implements Historia {
  private ruta: Vec3[] | null | undefined;
  private escena: Escena | null = null;
  private cuerpo: Forjador | null = null;
  private pos: Vec3 = [0, 0, 0];
  private rumbo = 0;
  private pelea: Martillo | null = null;
  private apunta: Vec3 = [0, 0, 0];
  private hilo: Interactuable | null = null;
  private suena = 0;
  private aviso = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().temple = 0; }
  private lugar(j: Juego): Vec3 | null { if (this.ruta === undefined) this.ruta = camino(j, this.m.centro(j, 'brasa'), 'brasa', 40); return this.ruta?.[this.ruta.length - 1] ?? null; }
  meta(j: Juego) {
    const p = this.m.g().pasos.brasa, pos = p >= 1 && p <= 3 ? this.lugar(j) : null;
    return pos ? { nombre: 'La fragua vieja', detalle: p === 1 ? 'Golpeá el yunque para llamarlo' : p === 2 ? 'Hacelo errar, y pegale en el pecho' : 'Mirale el cuello', pos } : null;
  }
  van(): string { const g = this.m.g(), p = g.pasos.brasa; return p === 2 ? `${g.temple} de ${TEMPLES} temples` : p === LISTA ? 'en su fragua' : 'en la fragua vieja'; }
  persona(): Opciones { return []; }
  senor(): Opciones { return []; }

  private volver(l: Vec3): void { this.pelea = null; this.pos = [l[0] + 0.5, l[1], l[2] + 2.5]; this.rumbo = Math.PI; this.m.tarjeta(null); }
  private llamar(j: Juego): void {
    const g = this.m.g();
    if (this.pelea || (g.pasos.brasa !== 1 && g.pasos.brasa !== 2)) return;
    sonar({ tono: 1200, dura: 0.7, onda: 'triangle', volumen: 0.1 });
    if (g.pasos.brasa === 1) this.m.avanza(j, 'brasa', 2);
    this.pelea = new Martillo(g.temple);
    j.avisar('El Martillo Viejo levanta la cabeza. Cuando alce el brazo, salí del círculo; cuando se clave, pegale en el pecho.', 6500);
  }
  private armar(j: Juego, l: Vec3): void {
    const e = (this.escena = new Escena(j)), f = (this.cuerpo = new Forjador());
    this.volver(l);
    e.poner(yunque(l)); e.poner(f.objeto); e.poner(f.piso);
    e.charla({ radio: 0.6, nombre: 'El yunque', rotulo: 'Golpear el yunque', centro: () => medio(l, 0.8), alUsar: (q) => { if (this.m.g().pasos.brasa > 2) q.avisar('El yunque está tibio. Alguien lo está usando bien.', 2500); else this.llamar(q); } });
    const yo = this;
    e.blanco({ nombre: 'El Martillo Viejo', get hostil() { return !!yo.pelea; }, get radio() { return yo.pelea ? 1.15 : 0; }, centro: () => [this.pos[0], this.pos[1] + 1.75, this.pos[2]], alGolpear: (q) => this.recibir(q) });
  }
  private recibir(j: Juego): void {
    const g = this.m.g(), que = this.pelea?.pegar(), p: Vec3 = [this.pos[0] - 0.5 + Math.sin(this.rumbo) * 0.8, this.pos[1] + 1.4, this.pos[2] - 0.5 + Math.cos(this.rumbo) * 0.8];
    if (!que) return;
    if (que === 'suena') { sonar({ tono: 520, hasta: 480, dura: 0.25, onda: 'square', volumen: 0.05 }); if (this.aviso <= 0) { this.aviso = 6; j.avisar('Puro hierro. Esperá a que clave el martillo.', 2200); } return; }
    j.render.particulas.estallar(p, { arriba: '#ffd36a', lado: '#ff7a2a' }, 16); sonar({ tono: 240, hasta: 420, dura: 0.18, onda: 'triangle', volumen: 0.12 });
    if (que === 'entra') return;
    g.temple = this.pelea!.temple; acorde(262, 330, 392);
    if (que === 'temple') { this.m.anota(j, 'brasa'); return j.avisar(`${g.temple === 1 ? 'Un temple' : 'Dos temples'}. Se sacude el hollín, y ahora viene más rápido.`, 4000); }
    this.m.tarjeta(null); this.pelea = null; this.m.avanza(j, 'brasa', 3);
    j.avisar('Tres temples. El Martillo Viejo se arrodilla, y algo le brilla en el cuello.', 6000);
  }
  /** Se acerca de a poco, sin subir más de un escalón ni alejarse de su yunque. */
  private arrimar(j: Juego, l: Vec3, dt: number): boolean {
    const u = j.jugador.pos, dx = u[0] - this.pos[0], dz = u[2] - this.pos[2], d = Math.hypot(dx, dz);
    if (d < 2.2) return false;
    for (const giro of [0, 0.7, -0.7]) {
      const a = Math.atan2(dx, dz) + giro, x = this.pos[0] + Math.sin(a) * CAMINA * dt, z = this.pos[2] + Math.cos(a) * CAMINA * dt, y = piso(j.mundo, x, this.pos[1] + 0.01, z);
      if (y === null || Math.hypot(x - l[0], z - l[2]) > CORREA) continue;
      this.pos = [x, this.pos[1] + (y - this.pos[1]) * Math.min(1, dt * 9), z];
      if (Math.abs(this.pos[1] - y) < 0.02) this.pos[1] = y;
      return true;
    }
    return false;
  }
  private pelear(j: Juego, l: Vec3, dt: number): void {
    const x = this.pelea!, u = j.jugador, d = plano(this.pos, u.pos);
    if (plano(medio(l), u.pos) > SE_VA) { this.volver(l); return j.avisar('El Martillo Viejo se volvió a su lugar. Los temples que le diste, quedan. Golpeá el yunque para seguir.', 5000); }
    const anda = x.estado === 'camina' && this.arrimar(j, l, dt), que = x.pasar(dt, d);
    if (x.estado === 'camina') { const quiere = Math.atan2(u.pos[0] - this.pos[0], u.pos[2] - this.pos[2]); this.rumbo += Math.atan2(Math.sin(quiere - this.rumbo), Math.cos(quiere - this.rumbo)) * Math.min(1, dt * 6); }
    if (anda && (this.suena -= dt) <= 0) { this.suena = 0.52; sonar({ tono: 70, hasta: 42, dura: 0.16, onda: 'triangle', volumen: 0.1 }); }
    if (que === 'levanta') {
      this.rumbo = Math.atan2(u.pos[0] - this.pos[0], u.pos[2] - this.pos[2]);
      this.apunta = [u.pos[0], piso(j.mundo, u.pos[0], u.pos[1], u.pos[2]) ?? Math.floor(u.pos[1]), u.pos[2]];
      this.cuerpo!.apuntar(this.apunta, ALCANZA); sonar({ tono: 160, hasta: 520, dura: 0.7, onda: 'sawtooth', volumen: 0.045 });
    }
    if (que === 'golpea') {
      const [a, b, c] = this.apunta;
      sonar({ tono: 85, hasta: 34, dura: 0.55, onda: 'triangle', volumen: 0.2 }); j.render.particulas.estallar([a - 0.5, b + 0.1, c - 0.5], { arriba: '#ffb03a', lado: '#5a4a40' }, 34);
      const lejos = plano(this.apunta, u.pos), k = Math.max(0.1, lejos);
      if (lejos < ALCANZA && Math.abs(u.pos[1] - b) < 2) j.herir(DANO, 'Un martillazo del Martillo Viejo.', { empuje: [((u.pos[0] - a) / k) * 7, 5, ((u.pos[2] - c) / k) * 7] });
    }
    const n = x.temple * GOLPES_TEMPLE + x.golpes, total = TEMPLES * GOLPES_TEMPLE;
    this.m.tarjeta({ titulo: x.estado === 'clavado' ? '¡Ahora, al pecho!' : x.estado === 'levanta' ? '¡Salí del círculo!' : 'El Martillo Viejo', grande: `Temple ${Math.min(TEMPLES, x.temple + 1)}/${TEMPLES}`, parte: 1 - n / total, apura: x.estado === 'levanta' });
  }
  private mirarCuello(j: Juego): void {
    if (this.m.g().pasos.brasa !== 3) return;
    this.escena?.callar(this.hilo); this.hilo = null;
    this.m.avanza(j, 'brasa', LISTA);
    this.m.decir(j, 'brasa', 'El Martillo Viejo', 'por fin, en silencio', VENCIDO, [{ texto: 'Dejarlo trabajar' }]);
  }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.cuerpo = null; this.pelea = null; this.hilo = null; }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.brasa, l = this.lugar(j);
    // Sin camino hasta la fragua vieja, es él quien viene a que le miren el cuello.
    if (!l) { if (p < LISTA) { this.m.avanza(j, 'brasa', LISTA); this.m.decir(j, 'brasa', 'El Martillo Viejo', 'por fin, en silencio', VENCIDO, [{ texto: 'Dejarlo trabajar' }]); } return; }
    if (plano(medio(l), j.jugador.pos) > SE_VE) { if (this.escena) this.limpiar(); return; }
    if (!this.escena) this.armar(j, l);
    this.aviso -= dt;
    if (this.pelea && p === 2) this.pelear(j, l, dt);
    if (p === 3 && !this.hilo) this.hilo = this.escena!.charla({ radio: 0.9, nombre: 'El Martillo Viejo', rotulo: 'Mirarle el cuello', centro: () => [this.pos[0], this.pos[1] + 1.8, this.pos[2]], alUsar: (q) => this.mirarCuello(q) });
    // Terminada la historia, se queda forjando.
    const forja = p >= LISTA && p <= HECHA;
    if (forja) { this.pos = [l[0] + 0.5, l[1], l[2] + 2.1]; this.rumbo = Math.PI; if ((this.suena -= dt) <= 0) { this.suena = 2.86; const k = 1 - plano(medio(l), j.jugador.pos) / SE_VE; sonar({ tono: 1150, dura: 0.5, onda: 'triangle', volumen: 0.05 * k * k }); } }
    this.cuerpo!.actualizar(dt, this.pos, this.rumbo, this.pelea?.estado ?? (forja ? 'trabaja' : p === 3 ? 'vencido' : 'camina'), this.pelea?.alza ?? 0, this.pelea?.estado === 'camina' && plano(this.pos, j.jugador.pos) > 2.2);
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.cuerpo = null; this.pelea = null; this.hilo = null; this.suena = 0; this.aviso = 0; }
}
