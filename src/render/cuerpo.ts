import type { Jugador } from '../motor/jugador';

const CLAVE = 'nubaria-balanceo';
/** Metros que sube y se mueve de costado la cabeza en cada paso. */
const SUBE = 0.055, LADEA = 0.03;
/** Inclinación máxima, en radianes, al ir de costado y al doblar planeando. */
const INCLINA = 0.022, INCLINA_PLANEO = 0.16;
/** Grados de visión extra al ir rápido. */
const APERTURA = 7;
/** Resorte de las piernas al aterrizar. */
const RIGIDEZ = 170, FRENO = 20, HUNDE_MAX = 0.38;

const limitar = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** Lo que el cuerpo le hace a la cámara. No cambia la física ni la puntería. */
export class Cuerpo {
  lateral = 0;
  vertical = 0;
  giro = 0;
  apertura = 0;
  activo = preferencia();
  private fuerza = 0;
  private hundido = 0;
  private velHundido = 0;
  private yaw = NaN;

  activar(si: boolean): void {
    this.activo = si;
    this.reiniciar();
    try { localStorage.setItem(CLAVE, si ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
  }
  reiniciar(): void {
    this.lateral = this.vertical = this.giro = this.apertura = this.fuerza = this.hundido = this.velHundido = 0;
    this.yaw = NaN;
  }
  golpear(caida: number): void { if (this.activo) this.velHundido -= Math.min(9, caida * 0.38); }

  /** Tirón de costado al recibir un golpe. */
  sacudir(lado: number): void { if (this.activo) this.giro += 0.1 * Math.sign(lado || 1); }

  actualizar(j: Jugador, dt: number): void {
    if (!this.activo) return;
    const suave = (r: number) => 1 - Math.exp(-dt * r);
    const vel = Math.hypot(j.vel[0], j.vel[2]), deCostado = j.vel[0] * Math.cos(j.yaw) + j.vel[2] * Math.sin(j.yaw);
    const doblando = Number.isNaN(this.yaw) || !dt ? 0 : (j.yaw - this.yaw) / dt;
    this.yaw = j.yaw;

    this.fuerza += ((j.enSuelo ? Math.min(1.35, vel / 4.6) : 0) - this.fuerza) * suave(9);
    const fase = j.marcha * Math.PI; // en cada entero apoya un pie: ahí la cabeza está abajo
    this.lateral = Math.sin(fase) * LADEA * this.fuerza;

    // Pasos chicos para que el resorte no explote si un cuadro tarda.
    for (let t = dt; t > 0; t -= 0.008) {
      const h = Math.min(t, 0.008);
      this.velHundido += (-RIGIDEZ * this.hundido - FRENO * this.velHundido) * h;
      this.hundido = limitar(this.hundido + this.velHundido * h, HUNDE_MAX);
    }
    this.vertical = Math.abs(Math.sin(fase)) * SUBE * this.fuerza + this.hundido;

    const giro = j.planeando || j.suelto === 'hilo' || j.suelto === 'vuelo' ? limitar(-doblando * 0.07 - deCostado * 0.012, INCLINA_PLANEO) : -limitar(deCostado / 4, 1) * INCLINA;
    this.giro += (giro - this.giro) * suave(j.planeando ? 3 : 8);
    this.apertura += (limitar(Math.max(0, vel - 5) / 2.2, 1) * APERTURA - this.apertura) * suave(5);
  }
}

/** Si el sistema pide menos movimiento, arranca apagado. */
function preferencia(): boolean {
  try {
    const g = localStorage.getItem(CLAVE);
    return g ? g === 'si' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch { return true; }
}
