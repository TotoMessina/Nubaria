import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DibujoHilo } from './dibujo';
import { Balanceo, buscar, type Agarre } from './hilo';
import type { Ayuda, Poder, Tecla } from './rol';

/** Lo que gasta lanzar un hilo, dar un tirón y cada segundo de ir colgado. */
export const LANZA = 8, TIRON = 10, CUELGA = 3;
/** Segundos entre dos búsquedas de dónde agarrarse. */
const MIRA = 0.1;

/** Mantener la tecla: colgarse. Soltarla: salir volando. */
export class Hilandera implements Poder {
  private hilo = new Balanceo();
  private espera: '' | 'todo' | 'alto' = '';
  private busca = 0;
  private marca: Agarre | null = null;
  constructor(private a: Ayuda, private dibujo: () => DibujoHilo | null) {}
  get ocupado(): boolean { return !!this.hilo.agarre; }
  cortar(j: Juego): void { this.soltar(j); this.hilo.olvidar(); this.espera = ''; this.marca = null; this.dibujo()?.ocultar(); }

  private soltar(j: Juego, salta = false): void {
    if (!this.hilo.agarre) return;
    this.hilo.soltar(j.jugador, salta);
    this.dibujo()?.soltar();
    sonar({ tono: 700, hasta: 1100, dura: 0.08, onda: 'triangle', volumen: 0.04 });
  }
  /** Lanza si hay de dónde. Devuelve qué sigue esperando mientras no se suelte la tecla. */
  private lanzar(j: Juego): '' | 'todo' | 'alto' {
    const x = buscar(j.mundo, j.jugador);
    if (!x || (this.espera === 'alto' && x.clase === 'tira')) return this.espera;
    if (!this.a.gastar(x.clase === 'cuelga' ? LANZA : TIRON)) return '';
    this.hilo.lanzar(j.mundo, j.jugador, x);
    this.dibujo()?.lanzar(x.punto);
    if (!this.hilo.agarre) this.dibujo()?.soltar();
    sonar({ tono: 1300, hasta: 420, dura: 0.13, onda: 'triangle', volumen: 0.07 });
    return x.clase === 'tira' ? 'alto' : '';
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador, { hilo } = this;
    if (t.baja && t.libre) {
      this.espera = 'todo';
      if (!buscar(j.mundo, yo)) this.a.avisar('No hay de qué agarrarse. Seguí apretando y el hilo sale cuando haya algo alto.');
    }
    if (!t.pide) { this.espera = ''; this.soltar(j); }
    // Mientras se mantiene la tecla, el hilo sale apenas aparece algo. Después de un tirón, sólo para colgarse.
    if (this.espera && t.libre && !hilo.agarre) this.espera = this.lanzar(j);
    if (hilo.agarre) {
      if (t.salta) this.soltar(j, true);
      else {
        const sigue = hilo.actualizar(j.mundo, yo, j.entrada, dt);
        this.a.usar(Math.min(2, Math.hypot(...yo.vel) * dt));
        if (!sigue) this.dibujo()?.soltar();
        else if (!this.a.gastar(CUELGA * dt)) { this.a.agotar(); this.soltar(j); }
      }
    }
    if ((this.busca -= dt) <= 0) { this.busca = MIRA; this.marca = t.libre && !hilo.agarre ? buscar(j.mundo, yo) : null; }
    this.dibujo()?.actualizar(yo, dt, hilo.agarre ? null : this.marca?.punto ?? null);
  }
}
