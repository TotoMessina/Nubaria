import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';
import { alcanzar, celdaDe } from './caminos';
import { rumboCama } from './casas';
import type { Datos } from './gente';

const PASO = 1.7, APURO = 2.6, BAJADA = 1.9;
/** Lugares que mira para pasear, y para encontrar su cama. */
const CERCA = 500, LEJOS = 6000;
/** Segundos trabado antes de buscar otro camino, y entre un intento de ir a la cama y otro. */
const TRABADO = 1.5, REINTENTO = 6;

export type Animo = 'llega' | 'quieto' | 'camina' | 'trabaja' | 'duerme' | 'sentado';
export interface Entorno {
  noche: boolean;
  /** Es hora de trabajar. */
  jornada?: boolean;
  /** Todos al estandarte. */
  fiesta?: boolean;
  /** Muebles que hay que rodear. */
  estorba?: (x: number, y: number, z: number) => boolean;
  /** Dónde está el estandarte. */
  plaza: Vec3;
  /** Quien juega. */
  quien: Vec3;
  /** Lugares que dan ganas de visitar: puertas, otros pobladores. */
  visitas: Vec3[];
  /** Dónde está cada poblador, también éste. */
  gente?: Vec3[];
}

/** De visita en casa de alguien. La arma otro paquete; `estado` lo va contando quien visita. */
export interface Cita {
  /** Celdas a las que ir: vale la primera a la que llegue. */
  lugares: readonly Vec3[];
  /** Si se sienta ahí: hacia dónde mira y a qué altura queda. */
  asiento?: { rumbo: number; alto: number };
  estado: 'va' | 'esta' | 'falla';
  /** Sigue aunque sea de noche. */
  trasnocha?: boolean;
  /** Metros por segundo, si tiene apuro. */
  paso?: number;
}

/** Alguien del pueblo: de día pasea y visita, de noche se va a su cama. Sin dibujo. */
export class Poblador {
  animo: Animo = 'quieto';
  readonly cuerpo: Andante;
  private ruta: Vec3[] = [];
  private reloj = 0;
  private trabado = 0;
  private fallas = 0;
  /** No encontró cómo llegar a su puesto. */
  sinPaso = false;
  /** Dónde andan quienes busca al pasear y a quienes prefiere no cruzarse. */
  amigos: readonly Vec3[] = [];
  evita: readonly Vec3[] = [];
  cita: Cita | null = null;
  /** Trabaja con algo largo: se para de costado a su puesto, hacia donde haya lugar. */
  deCostado = false;

  constructor(readonly datos: Datos, private azar: () => number = Math.random) {
    this.cuerpo = new Andante([...datos.pos], 0.26, 1.7);
    this.reloj = azar() * 4;
  }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + (this.animo === 'duerme' ? 0.6 : 0.95), z]; }
  /** A qué altura está sentado, si es en un asiento. */
  get asiento(): number | undefined { return this.animo === 'sentado' ? this.cita?.asiento?.alto : undefined; }
  get rapidez(): number { return this.animo === 'camina' ? Math.hypot(this.cuerpo.vel[0], this.cuerpo.vel[2]) : 0; }
  /** Baja del cielo con su sombrilla. */
  llegar(pos: Vec3): void { this.animo = 'llega'; this.mudar(pos); }
  /** Cambia de planes: deja el camino que llevaba y va para allá. */
  citar(cita: Cita): Cita { this.cita = cita; if (this.animo === 'camina') this.ruta = []; this.reloj = Math.min(this.reloj, this.animo === 'camina' ? 1 : 0.1); return cita; }
  /** Deja lo que estaba haciendo para charlar. */
  atender(): void { if (this.animo === 'camina') { this.animo = 'quieto'; this.ruta = []; } this.reloj = Math.max(this.reloj, 4); }

  actualizar(m: Mundo, e: Entorno, dt: number): void {
    const c = this.cuerpo, p = c.pos;
    this.datos.pos = [...p];
    if (this.animo === 'llega') {
      p[1] -= BAJADA * dt;
      if (celdaDe(m, p) && m.solido(Math.floor(p[0]), Math.floor(p[1] - 0.05), Math.floor(p[2]))) { p[1] = Math.floor(p[1] - 0.05) + 1; this.pasar('quieto', 3); }
      else if (p[1] < e.plaza[1] - 12) this.alaPlaza(m, e);
      return;
    }
    if (p[1] < e.plaza[1] - 25) { this.alaPlaza(m, e); return; }
    const { cama } = this.datos;
    if (this.animo === 'duerme') {
      if (e.noche && cama) { this.acostar(m, cama); return; }
      // Al levantarse aparece parado al lado.
      if (cama) this.mudar([cama[0] + 0.5, cama[1], cama[2] + 0.5]);
      this.pasar('quieto', 1 + this.azar() * 6);
      return;
    }
    if (this.cita && !this.cita.trasnocha && (e.noche || e.fiesta)) this.cita = null;
    if (this.animo === 'sentado') {
      const a = this.cita?.asiento;
      if (!a || !celdaDe(m, p)) { this.pasar('quieto', 0.4); return; }
      c.andar(m, 0, 0, 0, dt, false);
      c.rumbo = a.rumbo;
      return;
    }
    // Si quedó encima de otra persona, no espera para moverse.
    const { pos } = this.cuerpo, encima = this.animo === 'quieto' && e.gente?.some((q) => q !== pos && Math.hypot(q[0] - pos[0], q[2] - pos[2]) < 0.7 && Math.abs(q[1] - pos[1]) < 1);
    if (this.animo === 'trabaja') {
      const { puesto } = this.datos;
      c.andar(m, 0, 0, 0, dt, false);
      if (this.cita || !e.jornada || !puesto || Math.hypot(puesto[0] + 0.5 - pos[0], puesto[2] + 0.5 - pos[2]) > 1.6) { this.pasar('quieto', this.azar() * 3); return; }
      const de = Math.atan2(puesto[0] + 0.5 - pos[0], puesto[2] + 0.5 - pos[2]), [x, y, z] = [Math.floor(pos[0]), Math.floor(pos[1] + 0.1), Math.floor(pos[2])];
      const libre = (a: number) => { const u = x + Math.round(Math.sin(a)), w = z + Math.round(Math.cos(a)); return !m.solido(u, y, w) && !m.solido(u, y + 1, w) && !e.estorba?.(u, y, w); };
      c.rumbo = de + (this.deCostado ? [Math.PI / 2, -Math.PI / 2, Math.PI].find((a) => libre(de + a)) ?? 0 : 0);
      return;
    }
    this.reloj -= encima || (e.fiesta && this.animo === 'quieto' && Math.hypot(pos[0] - e.plaza[0], pos[2] - e.plaza[2]) > 6) ? dt * 5 : dt;
    if (this.animo === 'camina') { this.seguir(m, e, dt); return; }
    c.andar(m, 0, 0, 0, dt, false);
    if (this.reloj > 0) return;
    if (this.cita && this.cita.estado !== 'falla') { this.alaCita(m, this.cita, e); return; }
    if (e.noche && cama) this.aLaCama(m, cama, e); else if (!e.jornada || !this.datos.puesto || !this.alPuesto(m, this.datos.puesto, e)) this.pasear(m, e);
  }

  private aLaCama(m: Mundo, cama: Vec3, e: Entorno): void {
    const [x, y, z] = cama, aqui = celdaDe(m, this.cuerpo.pos);
    if (aqui && Math.hypot(aqui[0] - x, aqui[2] - z) < 1.1 && aqui[1] === y) { this.acostar(m, cama); return; }
    const a = aqui && alcanzar(m, aqui, LEJOS, (p) => p[1] === y && Math.abs(p[0] - x) + Math.abs(p[2] - z) <= 1, e.estorba);
    if (a && a.hallado) { this.ruta = a.ruta(a.hallado); this.fallas = 0; this.pasar('camina', 60); return; }
    // Si no hay camino, después de dos intentos aparece en su cama, pero nunca a la vista.
    this.reloj = REINTENTO;
    if (++this.fallas > 2 && Math.hypot(e.quien[0] - x, e.quien[2] - z) > 6 && Math.hypot(e.quien[0] - this.cuerpo.pos[0], e.quien[2] - this.cuerpo.pos[2]) > 6) { this.fallas = 0; this.acostar(m, cama); }
  }
  private alaCita(m: Mundo, cita: Cita, e: Entorno): void {
    const aqui = celdaDe(m, this.cuerpo.pos), es = (p: Vec3) => cita.lugares.some((q) => q[0] === p[0] && q[1] === p[1] && q[2] === p[2]);
    if (cita.estado === 'esta' || (aqui && es(aqui))) {
      cita.estado = 'esta';
      if (cita.asiento && aqui) { this.mudar([aqui[0] + 0.5, aqui[1], aqui[2] + 0.5]); this.pasar('sentado', 0); } else this.pasar('quieto', 1);
      return;
    }
    const a = aqui && alcanzar(m, aqui, LEJOS, es, e.estorba);
    if (!a?.hallado) { cita.estado = 'falla'; this.reloj = 1; return; }
    this.ruta = a.ruta(a.hallado);
    this.pasar('camina', 90);
  }
  /** Se para al lado de su puesto, no encima. Devuelve false si no hay cómo llegar. */
  private alPuesto(m: Mundo, [x, y, z]: Vec3, e: Entorno): boolean {
    const aqui = celdaDe(m, this.cuerpo.pos), alLado = (p: Vec3) => Math.abs(p[1] - y) < 2 && Math.abs(p[0] - x) + Math.abs(p[2] - z) === 1;
    if (aqui && alLado(aqui)) { this.sinPaso = false; this.pasar('trabaja', 0); return true; }
    const a = aqui && alcanzar(m, aqui, LEJOS, alLado, e.estorba);
    this.sinPaso = !a?.hallado;
    if (!a?.hallado) return false;
    this.ruta = a.ruta(a.hallado);
    this.pasar('camina', 60);
    return true;
  }
  private pasear(m: Mundo, e: Entorno): void {
    const aqui = celdaDe(m, this.cuerpo.pos);
    if (!aqui) { this.alaPlaza(m, e); return; }
    const a = this.azar() * Math.PI * 2, d = 2 + this.azar() * 6, amigo = !e.fiesta && this.amigos.length && this.azar() < 0.55 ? this.amigos[Math.floor(this.azar() * this.amigos.length)] : undefined, base = amigo ?? (!e.fiesta && this.azar() < 0.45 && e.visitas.length ? e.visitas[Math.floor(this.azar() * e.visitas.length)]! : e.plaza), k = amigo ? 1.6 : d * 0.6;
    const meta: Vec3 = [base[0] + Math.cos(a) * k, base[1], base[2] + Math.sin(a) * k], { lugares, ruta } = alcanzar(m, aqui, CERCA, undefined, e.estorba);
    // El lugar al que se puede llegar que quede más cerca de donde quiere ir.
    const falta = (q: Vec3) => Math.hypot(q[0] - meta[0], (q[1] - meta[1]) * 2, q[2] - meta[2]) + (e.gente?.some((o) => o !== this.cuerpo.pos && Math.hypot(o[0] - q[0] - 0.5, o[2] - q[2] - 0.5) < 1) ? 6 : 0) + (this.evita.some((o) => Math.hypot(o[0] - q[0], o[2] - q[2]) < 5) ? 8 : 0);
    const mejor = lugares.reduce((x, y) => (falta(y) < falta(x) ? y : x));
    this.ruta = ruta(mejor);
    if (this.ruta.length < 2) { this.reloj = 3 + this.azar() * 4; return; }
    this.pasar('camina', 40);
  }
  private seguir(m: Mundo, e: Entorno, dt: number): void {
    const c = this.cuerpo, sig = this.ruta[0];
    if (!sig || this.reloj <= 0) { this.pasar('quieto', this.cita || e.noche || (e.jornada && this.datos.puesto && !this.sinPaso) ? 0.2 : 3 + this.azar() * 8); return; }
    const [dx, dz, lejos] = hacia(c.pos, [sig[0] + 0.5, sig[1], sig[2] + 0.5]);
    if (lejos < 0.22) { this.ruta.shift(); this.trabado = 0; return; }
    c.andar(m, dx, dz, this.cita?.paso ?? (e.noche ? APURO : PASO), dt, false);
    this.trabado = Math.hypot(c.vel[0], c.vel[2]) < 0.3 ? this.trabado + dt : 0;
    if (this.trabado > TRABADO) { this.trabado = 0; this.pasar('quieto', 0.5); }
  }
  private acostar(m: Mundo, cama: Vec3): void {
    this.animo = 'duerme';
    this.ruta = [];
    this.mudar([cama[0] + 0.5, cama[1], cama[2] + 0.5]);
    this.cuerpo.rumbo = rumboCama(m, cama);
  }
  private alaPlaza(m: Mundo, e: Entorno): void {
    const libre = celdaDe(m, e.plaza) ?? e.plaza;
    this.mudar([libre[0] + 0.5, libre[1], libre[2] + 0.5]);
    this.pasar('quieto', 2);
  }
  private mudar(pos: Vec3): void { this.cuerpo.pos.splice(0, 3, ...pos); this.cuerpo.vel = [0, 0, 0]; }
  private pasar(a: Animo, reloj: number): void { this.animo = a; this.reloj = reloj; }
}
