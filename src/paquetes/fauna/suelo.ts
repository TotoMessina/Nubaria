import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { Andante, hacia } from '../criaturas/andante';

export interface Especie {
  medio: number; alto: number;
  pasea: number; corre: number;
  /** Metros a los que se asusta de alguien quieto o caminando, corriendo y agachado. */
  susto: readonly [parado: number, corriendo: number, agachado: number];
  /** Metros que se aleja de su casa. */
  ronda: number;
  /** Si avanza a saltos: segundos por salto. */
  salto?: number;
}
export const GALLINA: Especie = { medio: 0.18, alto: 0.45, pasea: 0.8, corre: 4.6, susto: [1.3, 3.5, 0], ronda: 6 };
export const CONEJO: Especie = { medio: 0.16, alto: 0.35, pasea: 1.9, corre: 7.5, susto: [5, 9, 0.7], ronda: 9, salto: 0.42 };

export type Animo = 'pasea' | 'come' | 'mira' | 'sigue' | 'huye' | 'duerme';
export interface Visita { pos: Vec3; agachado: boolean; rapidez: number; /** Lleva en la mano algo que le gusta. */ convida: boolean }

/** Animal chico de tierra: pasea cerca de su casa, come, se asusta y sigue a quien le muestre comida. */
export class DeTierra {
  animo: Animo = 'come';
  readonly cuerpo: Andante;
  /** 0 a 1 dentro de cada salto; 0 si está quieto. */
  fase = 0;
  /** Algo rico que vio: va hacia ahí en vez de pasear por cualquier lado. */
  antojo: Vec3 | null = null;
  private reloj: number;
  private dir: [number, number] = [0, 1];

  constructor(readonly e: Especie, pos: Vec3, readonly casa: Vec3, private azar: () => number = Math.random) {
    this.cuerpo = new Andante([...pos], e.medio, e.alto);
    this.cuerpo.rumbo = azar() * Math.PI * 2;
    this.reloj = azar() * 3;
  }
  get centro(): Vec3 { const [x, y, z] = this.cuerpo.pos; return [x, y + this.e.alto * 0.6, z]; }
  asustar(de: Vec3): void {
    const [dx, dz] = hacia(de, this.cuerpo.pos), a = Math.atan2(dx, dz) + (this.azar() - 0.5) * 0.9;
    this.dir = [Math.sin(a), Math.cos(a)];
    this.pasar('huye', 1.4 + this.azar());
  }

  actualizar(m: Mundo, v: Visita, noche: boolean, dt: number): 'asusta' | null {
    const { cuerpo: c, e } = this, [dx, dz, plano] = hacia(c.pos, v.pos), lejos = Math.hypot(plano, v.pos[1] - c.pos[1]);
    this.reloj -= dt;
    if (this.animo !== 'huye') {
      const [parado, corriendo, agachado] = e.susto;
      if (lejos < (v.agachado ? agachado : v.rapidez > 5.5 ? corriendo : v.convida ? 0.4 : parado)) { this.asustar(v.pos); return 'asusta'; }
      if (noche) this.animo = 'duerme';
      else if (v.convida && lejos < 9) this.animo = 'sigue';
      else if (this.animo === 'sigue' || this.animo === 'duerme') this.pasar('come', 1);
      else if (this.animo !== 'mira' && lejos < parado * 1.7 && this.azar() < dt * 2) this.pasar('mira', 1.2);
    }
    let rapidez = 0;
    switch (this.animo) {
      case 'huye':
        rapidez = e.corre;
        if (this.reloj <= 0) this.pasar('mira', 1);
        break;
      case 'sigue':
        this.dir = [dx, dz];
        rapidez = plano > 1.5 ? e.pasea * 1.8 : 0;
        if (!rapidez) c.rumbo = Math.atan2(dx, dz);
        break;
      case 'duerme': {
        // De noche vuelve a su casa y se queda.
        const [cx, cz, falta] = hacia(c.pos, this.casa);
        if (falta > 1.6 && this.reloj > -20) { this.dir = [cx, cz]; rapidez = e.pasea * 1.5; }
        break;
      }
      case 'mira': c.rumbo = Math.atan2(dx, dz); if (this.reloj <= 0) this.pasar('come', 1 + this.azar() * 2); break;
      case 'pasea': rapidez = e.pasea; if (this.reloj <= 0) this.pasar('come', 2 + this.azar() * 4); break;
      case 'come': if (this.reloj <= 0) { this.elegir(); this.pasar('pasea', 1 + this.azar() * 2.5); }
    }
    if (e.salto) {
      // Impulso al principio de cada salto y un respiro al caer. Termina el salto empezado.
      const antes = this.fase;
      this.fase = rapidez || antes ? antes + dt / (this.animo === 'huye' ? e.salto * 0.7 : e.salto) : 0;
      if (this.fase >= 1) this.fase = rapidez ? this.fase % 1 : 0;
      if (this.animo !== 'huye' && this.fase > 0.7) rapidez = 0;
    }
    // En un borde o contra una pared cambia de lado.
    if (c.andar(m, ...this.dir, rapidez, dt, true) && rapidez) {
      const a = Math.atan2(...this.dir) + (this.azar() < 0.5 ? 1 : -1) * (0.9 + this.azar());
      this.dir = [Math.sin(a), Math.cos(a)];
    }
    return null;
  }
  private pasar(a: Animo, reloj: number): void { this.animo = a; this.reloj = reloj; }
  /** Rumbo al azar, o de vuelta si se alejó de su casa. */
  private elegir(): void {
    if (this.antojo) { const [ax, az] = hacia(this.cuerpo.pos, this.antojo); this.dir = [ax, az]; return; }
    const [cx, cz, lejos] = hacia(this.cuerpo.pos, this.casa), a = lejos > this.e.ronda ? Math.atan2(cx, cz) + this.azar() - 0.5 : this.azar() * Math.PI * 2;
    this.dir = [Math.sin(a), Math.cos(a)];
  }
}
