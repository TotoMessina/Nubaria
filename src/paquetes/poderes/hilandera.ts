import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import { blanco } from './centella';
import type { DibujoHilo } from './dibujo';
import type { DibujoRed } from './dibujo-red';
import { Balanceo, buscar, type Agarre } from './hilo';
import { APRIETA, ATADO, Ataduras } from './red';
import type { Ayuda, Poder, Tecla } from './rol';

/** Lo que gasta lanzar un hilo, dar un tirón y cada segundo de ir colgado. */
export const LANZA = 8, TIRON = 10, CUELGA = 3, ATA = 10;
/** Segundos entre dos ataduras, y los que hay que seguir apretando para colgarse después de atar. */
const ENTRE = 0.35, SIGUE = 0.3;
/** Segundos entre dos búsquedas de dónde agarrarse. */
const MIRA = 0.1;

/** Mantener la tecla: colgarse. Soltarla: salir volando. Apuntando a algo que ataca, lo ata; si ya está atado, tira de él. */
export class Hilandera implements Poder {
  private hilo = new Balanceo();
  private espera: '' | 'todo' | 'alto' = '';
  private busca = 0;
  private marca: Agarre | null = null;
  private red = new Ataduras();
  private descansa = 0;
  private lleva = -1;
  constructor(private a: Ayuda, private dibujo: () => DibujoHilo | null, private dibujoRed: () => DibujoRed | null = () => null) {}
  get furia(): number { return this.red.queda; }
  get ocupado(): boolean { return !!this.hilo.agarre; }
  cortar(j: Juego): void { this.soltar(j); this.hilo.olvidar(); this.espera = ''; this.marca = null; this.lleva = -1; this.dibujo()?.ocultar(); this.red.vaciar(); this.dibujoRed()?.actualizar(this.red); }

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
  /** Le tira un hilo a lo que se está apuntando. Devuelve false si no hay a quién. */
  private atar(j: Juego): boolean {
    const g = blanco(j.mundo, j.jugador, j.golpeables);
    if (!g) return false;
    if (this.descansa > 0 || !this.a.gastar(ATA)) return true;
    this.descansa = ENTRE;
    this.dibujo()?.lanzar([...g.centro()]);
    this.dibujo()?.soltar();
    const ya = this.red.atados.has(g);
    if (ya) this.red.tironear(j, g); else this.red.atar(j, g, ATADO[this.a.nivel - 1] ?? ATADO[0], APRIETA, j.jugador.ojos);
    sonar(ya ? { tono: 420, hasta: 900, dura: 0.12, onda: 'triangle', volumen: 0.08 } : { tono: 1200, hasta: 300, dura: 0.18, onda: 'triangle', volumen: 0.08 });
    this.a.usar(12, true);
    this.a.cargar(ya ? 5 : 8);
    return true;
  }
  /** La red gigante: cae alrededor y ata a todo lo que ataque, y a lo que entre mientras dura. */
  maximo(j: Juego): boolean { return this.red.tirar(j); }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador, { hilo } = this;
    this.descansa -= dt;
    this.red.actualizar(j, dt);
    this.dibujoRed()?.actualizar(this.red);
    if (this.lleva >= 0) { this.lleva += dt; if (!t.pide) this.lleva = -1; else if (this.lleva > SIGUE) { this.lleva = -1; this.espera = 'alto'; } }
    if (t.baja && t.libre && this.atar(j)) this.lleva = 0;
    else if (t.baja && t.libre) {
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
        const va = Math.min(2, Math.hypot(...yo.vel) * dt);
        this.a.usar(va); this.a.cargar(va * 0.06);
        if (!sigue) this.dibujo()?.soltar();
        else if (!this.a.gastar(CUELGA * dt)) { this.a.agotar(); this.soltar(j); }
      }
    }
    if ((this.busca -= dt) <= 0) { this.busca = MIRA; this.marca = null; if (t.libre && !hilo.agarre) { const g = blanco(j.mundo, yo, j.golpeables); this.marca = g ? { clase: 'tira', punto: [...g.centro()], celda: [0, 0, 0] } : buscar(j.mundo, yo); } }
    this.dibujo()?.actualizar(yo, dt, hilo.agarre ? null : this.marca?.punto ?? null);
  }
}
