import { rayo } from '../../motor/fisica';
import type { Intencion, Jugador } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Hasta dónde llega el hilo, y desde cuánto por encima de los ojos sirve para colgarse. */
export const LARGO = 30, ALTO = 3.5;
/** Más cerca que esto no hay envión que valga la pena. */
const CERCA = 4;
/** Altura del cuerpo de la que tira el hilo, y lo más corto que queda. */
const PECHO = 1, CORTO = 3;
/** Metros entre los pies y el piso en lo más bajo de la vuelta, y qué tan rápido se acorta el hilo para lograrlo. */
const DESPEGA = 1.4, RECOGE = 12;
/** Cuánto frena la caída al rozar el piso, en m/s². */
const AFLOJA = 160;
/** Lo que empujan las piernas, y las velocidades hasta las que empujan y hasta las que se puede llegar. */
const IMPULSO = 10, EMPUJA = 14.5, TOPE = 20;
/** Al soltarse: cuánto más rápido se sale y cuánto se sube, y lo que suma saltar. */
const SALE = 1.08, SUBE = 3.5, SALTA = 7;
/** Contra una pared: segundos sin avanzar para empezar a trepar por el hilo, y metros por segundo. */
const TRABADO = 0.3, TREPA = 6;
/** Hacia dónde se busca de qué agarrarse si no se está mirando nada: cuánto hacia arriba y cuánto hacia los costados. */
const ARRIBA = [0.55, 0.8, 1.05, 0.35], COSTADO = [0, 0.25, -0.25, 0.5, -0.5, 0.85, -0.85, 1.2, -1.2];
const GRAVEDAD = 24;

/** `cuelga`: hay algo alto y uno se balancea. `tira`: es algo bajo, y el hilo da un solo tirón hacia ahí. */
export interface Agarre { clase: 'cuelga' | 'tira'; punto: Vec3; celda: Vec3 }

/** De dónde se agarraría el hilo ahora: de lo que se mira o, si no, de lo mejor que haya arriba y adelante. */
export function buscar(m: Mundo, j: Jugador): Agarre | null {
  const o = j.ojos, mira = rayo(m, o, j.mirada, LARGO, true), lejos = (p: Vec3) => Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
  const hay = mira && lejos(mira.punto) >= CERCA ? mira : null;
  if (hay && hay.punto[1] - o[1] >= ALTO) return { clase: 'cuelga', punto: hay.punto, celda: hay.pos };
  let mejor: Agarre | null = null, nota = -Infinity;
  for (const sube of ARRIBA) for (const gira of COSTADO) {
    const c = Math.cos(sube), a = j.yaw + gira, q = rayo(m, o, [Math.sin(a) * c, Math.sin(sube), -Math.cos(a) * c], LARGO, true);
    if (!q || q.punto[1] - o[1] < ALTO || lejos(q.punto) < CERCA) continue;
    // Conviene alto y adelante; muy al costado, dobla de más.
    const alto = q.punto[1] - o[1], adelante = Math.hypot(q.punto[0] - o[0], q.punto[2] - o[2]) * Math.cos(gira), n = Math.min(alto, 14) + Math.min(adelante, 14) * 0.8 - Math.abs(gira) * 7;
    if (n > nota) { nota = n; mejor = { clase: 'cuelga', punto: q.punto, celda: q.pos }; }
  }
  return mejor ?? (hay ? { clase: 'tira', punto: hay.punto, celda: hay.pos } : null);
}

/** La altura de lo primero sólido que hay abajo, hasta `hasta` bloques. */
function pisoDe(m: Mundo, { pos: [x, y, z] }: Jugador, hasta = 8): number {
  let piso = Math.floor(y);
  for (let k = 0; k < hasta && piso > 0 && !m.solido(Math.floor(x), piso - 1, Math.floor(z)); k++) piso--;
  return piso;
}

/** Ir colgado de un hilo. Sin dibujo ni energía. */
export class Balanceo {
  agarre: Agarre | null = null;
  largo = 0;
  private meta = 0;
  private quieto = 0;

  /** Lanza el hilo. Si es un tirón, da el envión y listo; si no, queda colgado. */
  lanzar(m: Mundo, j: Jugador, a: Agarre): void {
    if (a.clase === 'tira') return tirar(j, a.punto);
    this.agarre = a;
    this.quieto = 0;
    this.largo = this.lejos(j);
    const piso = pisoDe(m, j, 256);
    this.meta = Math.max(CORTO, Math.min(this.largo, a.punto[1] - PECHO - (piso + DESPEGA)));
    if (j.pos[1] - piso < 0.6) j.vel[1] = Math.max(j.vel[1], 7);
    j.enSuelo = false;
    j.suelto = 'hilo';
  }
  /** Corta el hilo y conserva el envión. Con `salta`, sale más para arriba. */
  soltar(j: Jugador, salta = false): void {
    if (!this.agarre) return;
    this.agarre = null;
    if (j.suelto) j.suelto = 'aire';
    if (j.enSuelo) return;
    j.vel[0] *= SALE; j.vel[2] *= SALE;
    if (salta) j.vel[1] = Math.max(j.vel[1] + SUBE, SALTA); else if (j.vel[1] > -4) j.vel[1] += SUBE;
  }
  /** Olvida el hilo sin tocar a nadie: por ejemplo, al cambiar de mundo. */
  olvidar(): void { this.agarre = null; }

  /** Se llama después de mover a quien juega. Devuelve false si el hilo se cortó solo. */
  actualizar(m: Mundo, j: Jugador, i: Pick<Intencion, 'avance' | 'lateral'>, dt: number): boolean {
    const a = this.agarre;
    if (!a) return false;
    // Lo picaron, lo movieron lejos o se metió en el agua.
    if (!m.solido(...a.celda) || this.lejos(j) > this.largo + 8 || j.nadando || j.montura || j.volando) { this.soltar(j); return false; }
    j.suelto = 'hilo';
    const { vel, pos } = j, cs = Math.cos(j.yaw), sn = Math.sin(j.yaw), l = Math.hypot(i.lateral, i.avance);
    if (l) {
      const x = (i.lateral * cs + i.avance * sn) / l, z = (i.lateral * sn - i.avance * cs) / l;
      if (vel[0] * x + vel[2] * z < EMPUJA) { vel[0] += x * IMPULSO * dt; vel[2] += z * IMPULSO * dt; }
    }
    this.quieto = l && Math.hypot(vel[0], vel[2]) < 1.5 ? this.quieto + dt : 0;
    if (this.quieto > TRABADO) this.meta = Math.max(0, Math.min(this.meta, this.largo) - TREPA * dt);
    this.largo = Math.max(this.meta, this.largo - RECOGE * dt);
    if (this.largo < 1.8) { vel[0] += sn * 3; vel[2] -= cs * 3; this.soltar(j, true); return false; }

    const v: Vec3 = [pos[0] - a.punto[0], pos[1] + PECHO - a.punto[1], pos[2] - a.punto[2]], d = Math.hypot(...v);
    if (d > this.largo && d > 0.01) {
      const n = v.map((k) => k / d) as Vec3, sale = vel[0] * n[0] + vel[1] * n[1] + vel[2] * n[2], sobra = d - this.largo;
      // El hilo no estira: se pierde lo que se alejaba, y se vuelve a la vuelta en pasos cortos, sin meterse en un bloque.
      if (sale > 0) for (const e of [0, 1, 2] as const) vel[e] -= n[e] * sale;
      const pasos = Math.ceil(sobra / 0.2);
      for (let k = 0; k < pasos; k++) for (const e of [1, 0, 2] as const) { const p: Vec3 = [...pos]; p[e] -= (n[e] * sobra) / pasos; if (j.cabe(m, p)) pos[e] = p[e]; }
    }
    // Cerca del piso, lo que se caía pasa a ser envión para adelante: se roza el suelo sin tocarlo.
    if (vel[1] < 0 && pos[1] - DESPEGA + vel[1] * 0.15 < pisoDe(m, j)) {
      const baja = Math.min(-vel[1], AFLOJA * dt), h = Math.hypot(vel[0], vel[2]), antes = Math.hypot(...vel);
      vel[1] += baja;
      const k = h > 1 ? Math.sqrt(Math.max(0, antes ** 2 - vel[1] ** 2)) / h : 1;
      vel[0] *= k; vel[2] *= k;
    }
    const va = Math.hypot(...vel);
    if (va > TOPE) for (const e of [0, 1, 2] as const) vel[e] *= TOPE / va;
    return true;
  }
  private lejos({ pos }: Jugador): number { const p = this.agarre!.punto; return Math.hypot(pos[0] - p[0], pos[1] + PECHO - p[1], pos[2] - p[2]); }
}

/** Un envión en arco hacia ese punto, como un salto muy largo. */
function tirar(j: Jugador, p: Vec3): void {
  const x = p[0] - j.pos[0], z = p[2] - j.pos[2], l = Math.hypot(x, z) || 1, va = Math.min(17, 7 + l * 0.5), t = l / va;
  j.vel = [(x / l) * va, Math.max(5, Math.min(15, (p[1] + 0.5 - j.pos[1]) / t + (GRAVEDAD / 2) * t)), (z / l) * va];
  j.enSuelo = false;
  j.suelto = 'aire';
}
