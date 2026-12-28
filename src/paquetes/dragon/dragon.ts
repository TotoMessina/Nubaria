import type { Vec3 } from '../../motor/tipos';

export const VIDA = 110;
/** Lo que mide de las garras al medio del cuerpo. */
export const PATAS = 1.35;
/** Metros por segundo: dando vueltas, en picada, al pasar tirando fuego, al bajar y al irse. */
const RONDA = 10, PICADA = 19, PASADA = 13, BAJA = 9, HUYE = 16;
/** Radio de las vueltas y metros que va por encima. */
const VUELTA = 13, ALTO = 9;
/** Segundos: vueltas entre ataques, aviso, y lo que descansa en el piso. */
const ESPERA = 3.2, AVISA = 1.3, DESCANSA = 6.5;
/** Metros a los que alcanzan la picada y el mordisco, y lo que tarda en morder a quien tiene enfrente. */
const TOCA = 2.1, MUERDE = 4.2, ALZA = 0.9;
/** Metros a los que se despierta con alguien de pie y con alguien agachado. */
export const OYE = 11, OYE_AGACHADO = 3.5;
/** Con menos de esta parte de la vida ataca más seguido. */
const FURIA = 0.5;
/** Segundos de más que se queda en el piso si le helaron las alas. */
const HELADO = 2.5;

export type Modo = 'duerme' | 'ronda' | 'avisa' | 'sopla' | 'embiste' | 'baja' | 'cansado' | 'seVa' | 'muere';
/** Lo que pasó en este cuadro y le importa al resto del juego. */
export type Suceso = 'despierta' | 'ruge' | 'sopla' | 'choca' | 'muerde' | 'aterriza' | 'despega' | 'llega' | null;
/** Lo que hace falta saber para dibujar uno, salvaje o propio. `gira` es hacia dónde mira: 0 es +z. */
export interface Pose { readonly pos: Readonly<Vec3>; readonly vel: Readonly<Vec3>; readonly gira: number; readonly inclina: number; readonly modo: Modo; readonly enPiso: boolean; readonly alza: number; readonly ataques: number; readonly furioso: boolean; /** Avance de las patas al caminar. */ readonly paso?: number; /** Cuánto mide: 1 si no se aclara. */ readonly tam?: number; readonly grande?: boolean; /** Con alguien encima baja el cuello, para dejar ver. */ readonly abordo?: boolean }
export interface Presa { pos: Vec3; agachado?: boolean }
/** Altura del piso más cercano a esa altura, o null si ahí no hay. */
export type Piso = (x: number, y: number, z: number) => number | null;

const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Cómo se mueve y pelea. No sabe nada de dibujo, así se puede probar. */
export class Dragon implements Pose {
  modo: Modo = 'duerme';
  vida: number;
  pos: Vec3;
  readonly vel: Vec3 = [0, 0, 0];
  /** Hacia dónde mira, y cuánto se inclina al doblar. */
  rumbo = 0;
  inclina = 0;
  /** Ataques que hizo desde que se despertó. */
  ataques = 0;
  /** Cuánto lleva levantada la cabeza para morder, de 0 a 1. */
  alza = 0;
  private reloj = 0;
  private meta: Vec3 = [0, 0, 0];
  private choco = false;
  private helado = false;

  /** `lecho` es donde duerme, a la altura del piso. */
  constructor(readonly lecho: Readonly<Vec3>, private piso: Piso, readonly vidaMax = VIDA) {
    this.vida = vidaMax;
    this.pos = [lecho[0], lecho[1] + PATAS, lecho[2]];
  }
  get furioso(): boolean { return this.vida < this.vidaMax * FURIA; }
  get gira(): number { return this.rumbo; }
  get enPiso(): boolean { return this.modo === 'duerme' || this.modo === 'cansado'; }
  /** De dónde sale el fuego. */
  get boca(): Vec3 { const s = Math.sin(this.rumbo), c = Math.cos(this.rumbo); return [this.pos[0] + s * 3.6, this.pos[1] + 1.2, this.pos[2] + c * 3.6]; }

  /** Aparece ya volando. */
  salir(pos: Vec3): void { this.pos = [...pos]; this.vel.fill(0); this.ataques = 0; this.pasar('ronda', ESPERA); }
  acostarse(): void { this.pos = [this.lecho[0], this.lecho[1] + PATAS, this.lecho[2]]; this.vel.fill(0); this.inclina = this.alza = 0; this.ataques = 0; this.modo = 'duerme'; }
  irse(): void { if (this.modo !== 'muere' && this.modo !== 'duerme') this.pasar('seVa', 0); }
  private pasar(modo: Modo, reloj: number): void { this.modo = modo; this.reloj = reloj; this.alza = 0; }

  /** Un golpe. Dormido duele el doble, y el frío lo baja del aire. Devuelve true si con ese se terminó. */
  golpear(dano: number, congela = 0): boolean {
    if (this.modo === 'muere') return false;
    const sorpresa = this.modo === 'duerme';
    this.vida = Math.max(0, this.vida - dano * (sorpresa ? 2 : 1));
    if (!this.vida) { this.pasar('muere', 0); return true; }
    if (sorpresa) this.pasar('ronda', ESPERA);
    else if (congela > 0 && !this.enPiso && this.modo !== 'baja' && this.modo !== 'seVa') { this.helado = true; this.meta = [...this.pos]; this.pasar('baja', 4); }
    return false;
  }

  /** Dónde posarse: al lado de quien pelea, en un piso a su altura. Si no hay, se queda en el aire, al alcance. */
  private lugar(p: Vec3): Vec3 {
    const a0 = Math.atan2(this.pos[0] - p[0], this.pos[2] - p[2]);
    let mejor: Vec3 | null = null, malo = Infinity;
    for (let k = 0; k < 12; k++) for (const r of [4, 5.5]) {
      const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6), x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r, y = this.piso(x, p[1], z);
      if (y === null) continue;
      const m = Math.abs(y - p[1]) + k * 0.1;
      if (m < malo) { malo = m; mejor = [x, y + PATAS, z]; }
    }
    return mejor && malo < 5 ? mejor : [p[0] + Math.sin(a0) * 4, p[1] + PATAS, p[2] + Math.cos(a0) * 4];
  }

  actualizar(dt: number, presa: Presa): Suceso {
    const { pos, vel } = this, p = presa.pos, lejos = metros(pos, p);
    this.reloj -= dt;
    let meta: Vec3 = [0, 0, 0], rapidez = RONDA, giro = 1.7, suceso: Suceso = null, mira: number | null = null;
    const hacia = Math.atan2(p[0] - pos[0], p[2] - pos[2]);
    switch (this.modo) {
      case 'duerme':
        if (lejos > (presa.agachado ? OYE_AGACHADO : OYE)) return null;
        this.pasar('ronda', ESPERA);
        return 'despierta';
      case 'muere':
        // Cae hasta el piso y ahí queda.
        vel[0] *= Math.exp(-dt * 2); vel[2] *= Math.exp(-dt * 2); vel[1] = Math.max(-16, vel[1] - 18 * dt);
        for (const e of [0, 1, 2] as const) pos[e] += vel[e] * dt;
        { const y = this.piso(pos[0], pos[1], pos[2]); if (y !== null && pos[1] < y + PATAS) { pos[1] = y + PATAS; vel.fill(0); } }
        return null;
      case 'cansado': {
        // Está clavado en el piso: es el momento de pegarle, mejor de costado que de frente.
        const gira = Math.atan2(Math.sin(hacia - this.rumbo), Math.cos(hacia - this.rumbo));
        vel.fill(0);
        this.inclina *= Math.exp(-dt * 5);
        if (this.reloj <= 0) { this.pasar('ronda', ESPERA * (this.furioso ? 0.6 : 1)); vel[1] = 9; return 'despega'; }
        if (Math.abs(gira) < 0.7 && lejos < MUERDE) { this.alza += dt / ALZA; if (this.alza >= 1) { this.alza = -1; return 'muerde'; } }
        else { this.alza += (this.alza > 0 ? -1 : 1) * Math.min(Math.abs(this.alza), dt * 2); this.rumbo += Math.max(-dt * 0.9, Math.min(dt * 0.9, gira)); }
        return null;
      }
      case 'ronda': {
        const a = Math.atan2(pos[0] - p[0], pos[2] - p[2]) + 0.55;
        meta = [p[0] + Math.sin(a) * VUELTA - pos[0], p[1] + ALTO - pos[1], p[2] + Math.cos(a) * VUELTA - pos[2]];
        // Desde muy lejos todavía está llegando: no ataca.
        if (this.reloj <= 0 && lejos < VUELTA * 2) { this.pasar('avisa', AVISA); suceso = 'ruge'; }
        break;
      }
      case 'avisa':
        // Casi se frena en el aire y apunta: hay tiempo de correrse o taparse.
        meta = [p[0] - pos[0], p[1] + 6 - pos[1], p[2] - pos[2]]; rapidez = 1.5; giro = 4; mira = hacia;
        if (this.reloj > 0) break;
        this.choco = false;
        if (this.ataques++ % 2) { this.meta = [p[0], p[1] + 1.1, p[2]]; this.pasar('embiste', 2); }
        else {
          // Pasa por encima de quien pelea y sigue de largo.
          const l = Math.hypot(p[0] - pos[0], p[2] - pos[2]) || 1;
          this.meta = [p[0] + ((p[0] - pos[0]) / l) * 14, p[1] + 7, p[2] + ((p[2] - pos[2]) / l) * 14];
          this.pasar('sopla', 2.4); suceso = 'sopla';
        }
        break;
      case 'sopla': case 'embiste': {
        meta = this.meta.map((v, i) => v - pos[i]!) as Vec3; rapidez = this.modo === 'embiste' ? PICADA : PASADA; giro = 6;
        if (this.modo === 'embiste' && !this.choco && Math.hypot(pos[0] - p[0], pos[1] - p[1] - 0.9, pos[2] - p[2]) < TOCA) { this.choco = true; suceso = 'choca'; }
        if (this.reloj > 0 && Math.hypot(...meta) > 1.4) break;
        // Baja a descansar cada dos ataques; furioso, cada tres.
        if (this.ataques % (this.furioso ? 3 : 2)) this.pasar('ronda', ESPERA * (this.furioso ? 0.5 : 1));
        else { this.meta = this.lugar(p); this.pasar('baja', 5); }
        break;
      }
      case 'baja':
        if (this.helado && this.piso(pos[0], pos[1], pos[2]) !== null) this.meta = [pos[0], this.piso(pos[0], pos[1], pos[2])! + PATAS, pos[2]];
        else if (this.helado) { this.helado = false; this.meta = this.lugar(p); }
        meta = this.meta.map((v, i) => v - pos[i]!) as Vec3; giro = 4;
        rapidez = Math.min(BAJA, 1.5 + Math.hypot(...meta) * 1.6);
        if (Math.hypot(...meta) < 0.6 || this.reloj <= 0) {
          if (Math.hypot(...meta) < 3) pos.splice(0, 3, ...this.meta);
          vel.fill(0);
          this.pasar('cansado', DESCANSA * (this.furioso ? 0.75 : 1) + (this.helado ? HELADO : 0));
          this.helado = false;
          return 'aterriza';
        }
        break;
      case 'seVa': {
        const plano = Math.hypot(this.lecho[0] - pos[0], this.lecho[2] - pos[2]);
        // Va alto para no meterse en las islas del camino, y baja recién al llegar.
        meta = [this.lecho[0] - pos[0], this.lecho[1] + PATAS + Math.min(22, plano * 0.5) - pos[1], this.lecho[2] - pos[2]]; rapidez = Math.min(HUYE, 2 + Math.hypot(...meta) * 1.2); giro = 1.6;
        if (Math.hypot(...meta) < 0.8) { this.acostarse(); return 'llega'; }
        break;
      }
    }
    const l = Math.hypot(...meta) || 1, k = 1 - Math.exp(-dt * giro), antes = this.rumbo;
    for (const e of [0, 1, 2] as const) { vel[e] += ((meta[e] / l) * rapidez - vel[e]) * k; pos[e] += vel[e] * dt; }
    if (mira === null && Math.hypot(vel[0], vel[2]) > 0.6) mira = Math.atan2(vel[0], vel[2]);
    if (mira !== null) this.rumbo += Math.atan2(Math.sin(mira - antes), Math.cos(mira - antes)) * (1 - Math.exp(-dt * 5));
    const gira = (this.rumbo - antes) / Math.max(dt, 0.001);
    this.inclina += (Math.max(-0.6, Math.min(0.6, -gira * 0.6)) - this.inclina) * (1 - Math.exp(-dt * 3));
    return suceso;
  }
}
