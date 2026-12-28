import type { Juego } from '../../motor/juego';
import type { Jugador } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import type { Efectos } from './efectos';
import { enemigos, metros, type Ayuda, type Poder, type Tecla } from './rol';

/** Lo que gasta un salto, según cuánto se cargó, y tirarse contra el piso. */
export const SALTA = [8, 22] as const, CAE = 8;
/** Segundos para cargar el salto entero, y velocidades de salida: para arriba y para adelante. */
const CARGA = 0.9, ARRIBA = [11, 21] as const, ADELANTE = [4, 15] as const;
/** Velocidad con la que se tira, y desde cuánta altura vale la pena. */
const BAJA = 30, DESDE = 1.2;
/** El golpe contra el piso: metros a los que llega y medios corazones, flojo y fuerte. */
export const ONDA = { radio: [3.5, 7], dano: [4, 9] } as const;
/** Segundos de furia. */
export const FURIA = 12;
const entre = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * Math.max(0, Math.min(1, k));

/** Un salto enorme hacia donde se mira. `carga` va de 0 a 1. */
export function saltar(j: Jugador, carga: number): void {
  const v = entre(ADELANTE, carga) * Math.cos(j.pitch * 0.6);
  j.vel = [Math.sin(j.yaw) * v, entre(ARRIBA, carga), -Math.cos(j.yaw) * v];
  j.enSuelo = false;
  j.suelto = 'aire';
}
/** Se tira contra el piso y conserva poco de lo que venía avanzando. */
export function tirarse(j: Jugador): void { j.vel = [j.vel[0] * 0.35, -BAJA, j.vel[2] * 0.35]; j.suelto = 'aire'; }
/** Metros hasta lo primero sólido que hay abajo. */
function alto(j: Juego): number {
  const [x, y, z] = j.jugador.pos;
  let b = Math.floor(y);
  while (b > 0 && !j.mundo.solido(Math.floor(x), b - 1, Math.floor(z))) b--;
  return y - b;
}

/** En el piso, mantener y soltar: salto. En el aire: tirarse, y el golpe aleja a lo que ataque. */
export class Coloso implements Poder {
  private carga = 0;
  /** Se está tirando: desde qué altura. */
  private cae = 0;
  furia = 0;
  constructor(private a: Ayuda, private efectos: () => Efectos | null) {}
  get ocupado(): boolean { return this.cae > 0 || this.carga > 0; }
  cortar(): void { this.carga = this.cae = this.furia = 0; }

  private golpear(j: Juego, desde: number): void {
    const k = Math.min(1, desde / 14) * 0.8 + (this.a.nivel - 1) * 0.1, fuerte = this.furia > 0 ? 1.4 : 1, radio = entre(ONDA.radio, k) * fuerte, dano = Math.round(entre(ONDA.dano, k) * fuerte);
    const [x, y, z] = j.jugador.pos, centro: Vec3 = [x, y + 0.6, z], van = enemigos(j.golpeables, centro, radio);
    for (const g of van) {
      const c = g.centro(), l = Math.hypot(c[0] - x, c[2] - z) || 1;
      g.alGolpear(j, [(c[0] - x) / l, 0.3, (c[2] - z) / l], { dano, empuje: 2, congela: 0 });
    }
    this.efectos()?.onda([x, y + 0.06, z], radio);
    j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#cbb89a', lado: '#8d7a62' }, 40);
    j.render.cuerpo.golpear(20);
    sonar({ tono: 120, hasta: 38, dura: 0.45, onda: 'sawtooth', volumen: 0.14 });
    this.a.usar(1);
    this.a.cargar(5 + van.length * 9);
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador;
    this.furia = Math.max(0, this.furia - dt);
    if (!t.libre) { this.carga = this.cae = 0; return; }
    if (this.cae) {
      yo.poder.caida = 0;
      if (yo.enSuelo) { this.golpear(j, Math.max(1, this.cae - yo.pos[1])); this.cae = 0; }
      return;
    }
    if (t.baja && !yo.enSuelo && alto(j) > DESDE) {
      if (this.a.gastar(this.furia ? 0 : CAE)) { this.cae = yo.pos[1]; yo.poder.caida = 0; tirarse(yo); sonar({ tono: 420, hasta: 120, dura: 0.25, onda: 'triangle', volumen: 0.08 }); }
      return;
    }
    if (t.pide && (this.carga || t.baja)) {
      const antes = this.carga;
      this.carga = Math.min(CARGA, this.carga + dt);
      // Un pulso cada vez más agudo dice cuánto falta.
      if (Math.floor((antes / CARGA) * 4) < Math.floor((this.carga / CARGA) * 4)) sonar({ tono: 90 + (this.carga / CARGA) * 130, dura: 0.12, onda: 'triangle', volumen: 0.09 });
      this.efectos()?.cargar(yo.pos, this.carga / CARGA);
      return;
    }
    if (this.carga) {
      const k = this.carga / CARGA;
      this.carga = 0;
      if (!yo.enSuelo || !this.a.gastar(this.furia ? 0 : entre(SALTA, k))) return;
      saltar(yo, k);
      j.render.particulas.estallar([yo.pos[0] - 0.5, yo.pos[1], yo.pos[2] - 0.5], { arriba: '#cbb89a', lado: '#8d7a62' }, 16);
      sonar({ tono: 110, hasta: 320, dura: 0.28, onda: 'triangle', volumen: 0.12 });
    }
  }
  /** Furia: un rato sin gastar energía, pegando y aguantando más. */
  maximo(j: Juego): boolean {
    this.furia = FURIA;
    this.efectos()?.onda([j.jugador.pos[0], j.jugador.pos[1] + 0.06, j.jugador.pos[2]], 6);
    for (const g of enemigos(j.golpeables, j.jugador.pos, 6)) { const c = g.centro(), l = Math.max(0.1, metros(c, j.jugador.pos)); g.alGolpear(j, [(c[0] - j.jugador.pos[0]) / l, 0.3, (c[2] - j.jugador.pos[2]) / l], { dano: 2, empuje: 2.5, congela: 0 }); }
    [70, 88, 110].forEach((tono, i) => sonar({ tono, hasta: tono * 0.6, dura: 0.7, onda: 'sawtooth', volumen: 0.11, demora: i * 0.09 }));
    return true;
  }
}
