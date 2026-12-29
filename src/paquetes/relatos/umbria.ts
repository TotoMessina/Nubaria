import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import type { Cosido } from '../cosido/tejido';
import { alcanzar } from '../pueblo/caminos';
import { Brote, Dormilon } from './dibujo';
import { acorde, alLado, camino, Escena, type Historia, medio, type Mesa, type Opciones, plano } from './historia';
import { alFrente, APURADO, Arrullo, BROTES, latido, LARGO_HILO, LISTA, Ovillo, SE_DUERME } from './reglas';
import { BROTE, DORMIDO } from './textos';

const SE_VE = 60, ASOMA = 3;

/** Dónde se metió cada brote: lejos entre sí, y todos a pie desde la sede. Null si no hay lugar. */
export function repartirBrotes(m: Mundo, sede: Readonly<Vec3>, semilla: number, esDeAca: (x: number, z: number) => boolean): Vec3[] | null {
  const sale = alLado(m, sede);
  if (!sale) return null;
  const azar = crearAzar(semilla ^ 0xb207), l = alcanzar(m, sale, 20_000).lugares.filter((p) => { const d = plano(p, sede); return d > 16 && d < 46 && esDeAca(p[0], p[2]) && !m.liquido(...p); }), r: Vec3[] = [];
  while (r.length < BROTES) {
    const van = l.filter((p) => r.every((q) => plano(p, q) > 20));
    if (!van.length) return null;
    r.push(van[Math.floor(azar() * van.length)]!);
  }
  return r;
}

/** Buscar de oído, arrullar a compás y desenrollar un hilo caminando. */
export class Umbria implements Historia {
  private ruta: { brotes: Vec3[]; grande: Vec3 } | null | undefined;
  private escena: Escena | null = null;
  private paso = 0;
  private brote: Brote | null = null;
  private dormilon: Dormilon | null = null;
  private arrullo: Arrullo | null = null;
  private ovillo: Ovillo | null = null;
  private late = 0;
  private aviso = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().brote = 0; }
  private lugares(j: Juego) {
    if (this.ruta === undefined) {
      const c = this.m.centro(j, 'umbria'), t = j.datos.cosido as Cosido | undefined, grande = c && camino(j, c, 'umbria', 26)?.at(-1), brotes = c && repartirBrotes(j.mundo, c, j.semilla, (x, z) => t?.dominioEn(x, z)?.id === 'umbria');
      this.ruta = grande && brotes ? { brotes, grande } : null;
    }
    return this.ruta;
  }
  meta(j: Juego) {
    const p = this.m.g().pasos.umbria, l = p >= 1 && p <= 3 ? this.lugares(j) : null, c = this.m.centro(j, 'umbria');
    // A los brotes no los marca la brújula: se buscan de oído.
    if (p === 1) return l && c ? { nombre: 'Los brotes desvelados', detalle: 'Andá por acá, despacio, y seguí el latido', pos: c } : null;
    return l ? { nombre: 'El que no puede dormir', detalle: p === 2 ? 'Acompañá cada latido' : 'Caminá a su alrededor para sacarle el hilo', pos: l.grande } : null;
  }
  van(): string { const g = this.m.g(), p = g.pasos.umbria; return p === 1 ? `${g.brote} de ${BROTES}. Más fuerte y más agudo es para adelante; más seguido, más cerca` : p === 2 ? 'un toque por latido, ni antes ni después' : p === 3 ? 'despacio, siempre para el mismo lado' : 'abajo de su hongo'; }
  persona(): Opciones { return []; }
  senor(): Opciones { return []; }

  private corazon(fuerza: number, tono: number): void { sonar({ tono, hasta: tono * 0.6, dura: 0.13, onda: 'triangle', volumen: 0.02 + fuerza * 0.2 }); sonar({ tono: tono * 0.85, hasta: tono * 0.5, dura: 0.16, onda: 'triangle', volumen: 0.015 + fuerza * 0.13, demora: 0.17 }); }

  /* ---- De oído ---- */
  private buscar(j: Juego, dt: number, l: Vec3[]): void {
    const g = this.m.g(), q = l[g.brote]!, u = j.jugador, d = plano(medio(q), u.pos), corre = Math.hypot(u.vel[0], u.vel[2]) > APURADO, oye = latido(d, alFrente(u.yaw, u.pos, medio(q)));
    if (!this.escena) {
      const e = (this.escena = new Escena(j)), b = (this.brote = new Brote(q));
      e.poner(b.objeto);
      const i: Interactuable = { nombre: 'Un brote desvelado', rotulo: 'Arroparlo', get radio() { return b.asomado > 0.5 ? 0.7 : 0; }, centro: () => medio(q, 0.5), alUsar: (x) => this.arropar(x) };
      e.charla(i);
    }
    this.brote!.actualizar(dt, d < ASOMA, u.pos);
    this.m.tarjeta({ titulo: corre ? 'Corriendo no se escucha' : 'Seguí el latido', grande: `Brote ${g.brote + 1} de ${BROTES}`, parte: corre ? 0 : oye.fuerza, apura: false });
    if ((this.late -= dt) > 0) return;
    this.late = oye.cada;
    if (!corre) this.corazon(oye.fuerza, oye.tono);
  }
  private arropar(j: Juego): void {
    const g = this.m.g();
    if (g.pasos.umbria !== 1) return;
    const dice = BROTE[g.brote]!;
    g.brote++; acorde(330, 392, 494); this.limpiar(); this.late = 1;
    if (g.brote >= BROTES) this.m.avanza(j, 'umbria', 2); else this.m.anota(j, 'umbria');
    this.m.decir(j, 'umbria', 'Un brote desvelado', `${g.brote} de ${BROTES}`, dice, [{ texto: g.brote < BROTES ? 'Que descanses' : 'Voy a verlo' }]);
  }

  /* ---- El grande ---- */
  private armar(j: Juego, p: Vec3): void {
    const e = (this.escena = new Escena(j)), o = (this.dormilon = new Dormilon(p)), paso = this.m.g().pasos.umbria;
    e.poner(o.objeto);
    if (paso === 2) { this.arrullo = new Arrullo(); e.charla({ radio: 1.3, nombre: 'El que no puede dormir', rotulo: 'Acompañar el latido', centro: () => medio(p, 1.4), alUsar: (q) => this.tocar(q) }); }
    if (paso === 3) this.ovillo = new Ovillo(j.semilla % 2 ? 1 : -1);
  }
  private tocar(j: Juego): void {
    const x = this.arrullo, que = x?.tocar();
    if (!x || !que) return;
    if (que === 'mal') { sonar({ tono: 210, hasta: 150, dura: 0.2, onda: 'square', volumen: 0.04 }); if (this.aviso <= 0) { this.aviso = 5; j.avisar('A destiempo. Esperá a que el anillo se cierre, y tocá con el latido.', 2500); } return; }
    sonar({ tono: 392 + (x.calma % 4) * 65, dura: 0.6, onda: 'sine', volumen: 0.1 });
    if (!x.duerme) return;
    this.limpiar(); this.m.avanza(j, 'umbria', 3);
    j.avisar(`Se durmió. Pero tiene un hilo negro enroscado en el tronco. Caminá a su alrededor para el ${j.semilla % 2 ? 'lado del reloj' : 'lado contrario al reloj'}, despacio.`, 7000);
  }
  private latir(j: Juego, dt: number, p: Vec3): void {
    const x = this.arrullo!, d = plano(medio(p), j.jugador.pos);
    this.aviso -= dt;
    if (x.pasar(dt)) { this.dormilon!.latir(); this.corazon(Math.max(0.1, 1 - d / 20) * 0.7, 130 - x.calma * 3); }
    this.dormilon!.actualizar(dt, { sueno: x.calma / SE_DUERME, anillo: x.parte, hilo: 1, tira: null });
    this.m.tarjeta(d < 14 ? { titulo: 'Un toque por latido', grande: x.calma < 4 ? 'Desvelado' : x.calma < 9 ? 'Bosteza' : 'Casi…', parte: x.calma / SE_DUERME, apura: false } : null);
  }
  private desenrollar(j: Juego, dt: number, p: Vec3): void {
    const x = this.ovillo!, u = j.jugador, c = medio(p), d = plano(c, u.pos), que = x.pasar(u.pos[0] - c[0], u.pos[2] - c[2], Math.hypot(u.vel[0], u.vel[2])), cerca = d <= LARGO_HILO[1];
    this.dormilon!.actualizar(dt, { sueno: 1, anillo: null, hilo: x.queda / x.total, tira: cerca ? u.pos : null });
    if ((this.late -= dt) <= 0) { this.late = 2.4; this.corazon(Math.max(0, 1 - d / 20) * 0.3, 95); }
    this.m.tarjeta(d < 16 ? { titulo: que === 'corre' ? 'Más despacio, que se despierta' : que === 'enreda' ? 'Para el otro lado' : cerca ? 'Caminá a su alrededor' : 'Acercate para agarrar el hilo', grande: `${Math.ceil((x.queda / (Math.PI * 2)) * 10) / 10} vueltas`, parte: 1 - x.queda / x.total, apura: que === 'corre' || que === 'enreda' } : null);
    if (!x.suelto) return;
    this.limpiar(); this.terminar(j);
  }
  private terminar(j: Juego): void { this.m.avanza(j, 'umbria', LISTA); this.m.decir(j, 'umbria', 'El que no podía dormir', 'por fin', DORMIDO, [{ texto: 'Irse en puntas de pie' }]); }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.brote = null; this.dormilon = null; this.arrullo = null; this.ovillo = null; }
  actualizar(j: Juego, dt: number): void {
    const g = this.m.g(), p = g.pasos.umbria, u = j.jugador.pos;
    if (this.escena && p !== this.paso && p !== LISTA) this.limpiar();
    this.paso = p;
    const l = p >= 1 ? this.lugares(j) : undefined;
    // Sin lugar para buscarlos, se duerme solo.
    if (l === null) { if (p < LISTA) this.terminar(j); return; }
    if (!l) return;
    if (p === 1) { if (g.brote >= BROTES) return this.m.avanza(j, 'umbria', 2); if (plano(medio(l.brotes[g.brote]!), u) < 110) this.buscar(j, dt, l.brotes); else this.limpiar(); return; }
    if (plano(medio(l.grande), u) > SE_VE) return this.limpiar();
    if (!this.escena) this.armar(j, l.grande);
    if (p === 2) this.latir(j, dt, l.grande); else if (p === 3) this.desenrollar(j, dt, l.grande); else this.dormilon!.actualizar(dt, { sueno: 1, anillo: null, hilo: 0, tira: null });
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.brote = null; this.dormilon = null; this.arrullo = null; this.ovillo = null; this.paso = 0; this.late = 0; this.aviso = 0; }
}
