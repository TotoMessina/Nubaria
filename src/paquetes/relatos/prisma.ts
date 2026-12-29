import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar } from '../pueblo/caminos';
import { astrolabio, Cielo, Fugaz } from './dibujo';
import { acorde, camino, Escena, type Historia, hueco, medio, type Mesa, type Opciones, plano } from './historia';
import { ATAJA, BALANZA, type Cae, FIGURAS, HUECOS, LISTA, Lluvia, Trazo, VA } from './reglas';
import { COLGADA } from './textos';

const SE_VE = 60, SE_VA = 6;
/** Grados de margen para que una mirada cuente, y segundos que hay que sostenerla para unir y para colgar. */
const PUNTERIA = 3.4, POSA = 0.2, CUELGA = 1.3;
/** Pasos a la redonda donde caen, desde los que empieza, y a los que se corta. */
const RONDA = 9, ENTRA = 7, SALE = 18;

/** Dibujar con la mirada, atajar lo que cae y encontrarle el lugar. */
export class Prisma implements Historia {
  private sitio: Vec3 | null | undefined;
  private claro: { medio: Vec3; lugares: Vec3[] } | null | undefined;
  private escena: Escena | null = null;
  private paso = 0;
  private cielo: Cielo | null = null;
  private trazo: Trazo | null = null;
  private mira = -1;
  private posa = 0;
  private corta = 0;
  private lluvia: Lluvia | null = null;
  private fugaces = new Map<Cae, Fugaz>();
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().figura = 0; }
  private atril(j: Juego): Vec3 | null { if (this.sitio === undefined) { const c = this.m.centro(j, 'prisma'); this.sitio = c && (hueco(j.mundo, c, 1, 6, 26) ?? hueco(j.mundo, c, 0, 5, 26)); } return this.sitio; }
  private caida(j: Juego) {
    if (this.claro === undefined) {
      const p = camino(j, this.m.centro(j, 'prisma'), 'prisma', 30)?.at(-1);
      this.claro = p ? { medio: p, lugares: alcanzar(j.mundo, p, 900).lugares.filter((q) => plano(q, p) <= RONDA && Math.abs(q[1] - p[1]) < 4) } : null;
    }
    return this.claro;
  }
  meta(j: Juego) {
    const p = this.m.g().pasos.prisma;
    if (p === 2) { const c = this.caida(j); return c ? { nombre: 'Donde caen las estrellas', detalle: 'Ponete abajo de las doradas; de las negras, salí', pos: c.medio } : null; }
    const pos = p === 1 || p === 3 ? this.atril(j) : null;
    return pos ? { nombre: 'El astrolabio', detalle: p === 1 ? 'Dibujá las figuras con la mirada, de un solo trazo' : 'Buscale el lugar a la estrella', pos } : null;
  }
  van(): string { const g = this.m.g(), p = g.pasos.prisma; return p === 1 ? `${g.figura} de ${FIGURAS.length} figuras` : p === 2 ? `hay que atajar ${ATAJA}` : p === 3 ? 'la figura es pareja de los dos lados' : 'en su mirador'; }
  persona(): Opciones { return []; }
  senor(): Opciones { return []; }

  /* ---- El pedazo de noche ---- */
  private abrir(j: Juego): void {
    if (this.cielo) return this.cerrar();
    const g = this.m.g(), p = this.atril(j)!, c = this.m.centro(j, 'prisma')!, tres = g.pasos.prisma === 3, f = tres ? BALANZA : FIGURAS[g.figura]!;
    // De espaldas al mirador, para que la cúpula no tape.
    this.cielo = new Cielo(Math.atan2(p[0] - c[0], -(p[2] - c[2])), f, tres ? HUECOS : []); this.escena!.poner(this.cielo.objeto);
    this.trazo = tres ? null : new Trazo(f); this.mira = -1; this.posa = 0; this.corta = 0;
    sonar({ tono: 880, hasta: 1320, dura: 0.5, onda: 'sine', volumen: 0.06 });
    j.avisar(tres ? '«La balanza» tiene un lugar vacío. Sostené la mirada donde te parezca que va la estrella.' : `«${f.nombre}». Está arriba, de espaldas al mirador. Empezá por la estrella que quieras y pasá una sola vez por cada línea.`, 6500);
  }
  private cerrar(): void { if (this.cielo) this.escena?.sacar(this.cielo.objeto); this.cielo = null; this.trazo = null; this.m.tarjeta(null); }
  private mirar(j: Juego, dt: number): void {
    const x = this.cielo!, u = j.jugador, t = this.trazo;
    if (plano(medio(this.atril(j)!), u.pos) > SE_VA) return this.cerrar();
    x.mover(u.ojos);
    const i = x.cual(u.mirada, PUNTERIA);
    if (i !== this.mira) { this.mira = i; this.posa = 0; }
    this.posa += dt;
    x.actualizar(dt, t ? t.hechas : null, t ? t.actual : null, i);
    if (!t) return this.colgar(j, i);
    this.m.tarjeta({ titulo: this.corta > 0 ? 'Se cortó el trazo' : t.actual === null ? 'Mirá una estrella para empezar' : 'Seguí sin repetir líneas', grande: t.figura.nombre, parte: t.hechas.size / t.figura.lineas.length, apura: this.corta > 0 });
    if (this.corta > 0) { if ((this.corta -= dt) <= 0) { t.borrar(); this.posa = -0.4; } return; }
    if (i < 0 || this.posa < POSA) return;
    const que = t.mirar(i);
    if (!que) return;
    sonar({ tono: 523 * 2 ** (([0, 2, 4, 7, 9][t.hechas.size % 5]! + 12 * Math.floor(t.hechas.size / 5)) / 12), dura: 0.5, onda: 'sine', volumen: 0.09 });
    if (t.trabado) { this.corta = 1.4; sonar({ tono: 300, hasta: 140, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: 0.15 }); return; }
    if (!t.lista) return;
    const g = this.m.g(), nombre = t.figura.nombre;
    g.figura++; acorde(659, 784, 988, 1319); this.cerrar();
    if (g.figura < FIGURAS.length) { this.m.anota(j, 'prisma'); return j.avisar(`${nombre}, de un solo trazo. ${g.figura === 1 ? 'Quedan dos' : 'Queda una'}: volvé a mirar por el astrolabio.`, 5000); }
    this.limpiar(); this.m.avanza(j, 'prisma', 2);
    j.avisar('Las tres están enteras, pero algo se soltó allá arriba. ¡Se están cayendo estrellas! Te marqué dónde.', 6500);
  }
  private colgar(j: Juego, i: number): void {
    const k = i - BALANZA.puntos.length;
    this.m.tarjeta({ titulo: 'Sostené la mirada', grande: 'La balanza', parte: k >= 0 ? Math.min(1, this.posa / CUELGA) : 0, apura: false });
    if (k < 0 || this.posa < CUELGA) return;
    this.posa = -1;
    if (k !== VA) { sonar({ tono: 260, hasta: 170, dura: 0.3, onda: 'triangle', volumen: 0.08 }); return j.avisar('Ahí se tuerce. Una balanza tiene lo mismo de los dos lados.', 3000); }
    acorde(523, 659, 784, 1047, 1319); this.limpiar(); this.terminar(j);
  }
  private terminar(j: Juego): void { this.m.avanza(j, 'prisma', LISTA); this.m.decir(j, 'prisma', 'La estrella impuntual', 'en su lugar', COLGADA, [{ texto: 'Avisarle al visir' }]); }

  /* ---- Las que caen ---- */
  private atajar(j: Juego, dt: number, c: { medio: Vec3; lugares: Vec3[] }): void {
    const u = j.jugador, d = plano(medio(c.medio), u.pos);
    this.escena ??= new Escena(j);
    if (!this.lluvia) { if (d > ENTRA) return; this.lluvia = new Lluvia(c.lugares, j.semilla); j.avisar('Caen. Ponete donde se marca la luz dorada. La sombra negra, esquivala: viene a buscarte.', 5000); }
    const x = this.lluvia;
    if (d > SALE) { this.dejar(); return this.m.tarjeta(null); }
    const tenia = x.tiene;
    for (const { que, e } of x.pasar(dt, u.pos)) {
      if (que === 'nueva') { const f = new Fugaz(e.en, e.negra); this.escena.poner(f.objeto); this.fugaces.set(e, f); sonar({ tono: e.negra ? 220 : 1400, hasta: e.negra ? 110 : 700, dura: 0.9, onda: e.negra ? 'sawtooth' : 'sine', volumen: e.negra ? 0.03 : 0.05 }); continue; }
      const f = this.fugaces.get(e); if (f) { this.escena.sacar(f.objeto); this.fugaces.delete(e); }
      const [a, b, z] = e.en;
      j.render.particulas.estallar([a, b + 0.3, z], e.negra ? { arriba: '#2a2430', lado: '#17141a' } : { arriba: '#fff3b8', lado: '#ffcf5a' }, que === 'cae' ? 8 : 20);
      if (que === 'ataja') sonar({ tono: 660 + x.tiene * 60, hasta: 990 + x.tiene * 60, dura: 0.25, onda: 'triangle', volumen: 0.11 });
      if (que === 'negra') { sonar({ tono: 130, hasta: 60, dura: 0.4, onda: 'sawtooth', volumen: 0.08 }); j.avisar(`Esa no era una estrella: era un ovillo de hilo negro.${tenia ? ' Se llevó una de las tuyas.' : ' Por suerte no tenías ninguna.'}`, 2800); }
    }
    for (const [e, f] of this.fugaces) f.actualizar(dt, e.falta / e.dura);
    this.m.tarjeta({ titulo: 'Atajá las doradas', grande: `${x.tiene} de ${ATAJA}`, parte: x.tiene / ATAJA, apura: x.caen.some((e) => e.negra) });
    if (!x.lista) return;
    this.limpiar(); this.m.avanza(j, 'prisma', 3);
    j.avisar('Seis se apagan contentas en tus manos. La séptima tironea de un hilo negro: esa no se cayó, la bajaron. Llevala al astrolabio.', 7500);
  }
  private dejar(): void { for (const f of this.fugaces.values()) this.escena?.sacar(f.objeto); this.fugaces.clear(); this.lluvia = null; }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.dejar(); this.escena?.limpiar(); this.escena = null; this.cielo = null; this.trazo = null; }
  actualizar(j: Juego, dt: number): void {
    const g = this.m.g(), p = g.pasos.prisma, u = j.jugador.pos;
    if (this.escena && p !== this.paso) this.limpiar();
    this.paso = p;
    if (p === 2) {
      const c = this.caida(j);
      // Sin un claro donde caer, la estrella llega sola.
      if (!c) return this.m.avanza(j, 'prisma', 3);
      if (plano(medio(c.medio), u) < SE_VE) this.atajar(j, dt, c); else if (this.escena) this.limpiar();
      return;
    }
    const s = this.atril(j);
    if (!s) { if (p >= 1 && p < LISTA) this.terminar(j); return; }
    if (p === 1 && g.figura >= FIGURAS.length) return this.m.avanza(j, 'prisma', 2);
    if (plano(medio(s), u) > SE_VE) { if (this.escena) this.limpiar(); return; }
    if (!this.escena) {
      const e = (this.escena = new Escena(j));
      e.poner(astrolabio(s));
      e.charla({ radio: 0.6, nombre: 'El astrolabio', rotulo: p < LISTA ? 'Mirar el cielo' : 'Mirar cómo quedó', centro: () => medio(s, 1.05), alUsar: (q) => { if (this.m.g().pasos.prisma >= LISTA) q.avisar('Está todo en su lugar. Atrasa un poquito, y nadie se queja.', 3000); else this.abrir(q); } });
    }
    if (this.cielo) this.mirar(j, dt);
  }
  olvidar(): void { this.sitio = undefined; this.claro = undefined; this.escena = null; this.cielo = null; this.trazo = null; this.lluvia = null; this.fugaces.clear(); this.paso = 0; this.mira = -1; this.posa = 0; this.corta = 0; }
}
