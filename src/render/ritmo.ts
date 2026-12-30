import { Ajuste } from '../motor/ajustes';

/** Cuántas veces por segundo se dibuja como mucho: 0, las de la pantalla; 1, treinta. */
export const mitad = new Ajuste('nubaria-treinta', 0, 0, 1);
export const TREINTA = 1 / 30;
/** Con un menú abierto el mundo está quieto: alcanza con esto entre un cuadro y otro. */
export const EN_MENU = 1 / 20;

/** Deja pasar los cuadros justos para no ir más rápido que `cada` segundos. */
export class Compas {
  private debe = 0;
  /** Si toca dibujar, los segundos que pasaron desde la última vez; si no, 0. */
  private pasaron = 0;
  tocar(dt: number, cada: number): number {
    this.pasaron += dt; this.debe += dt;
    // Un poco antes también vale: los cuadros de la pantalla no caen justo.
    if (this.debe < cada - 0.004) return 0;
    this.debe = Math.max(0, Math.min(cada, this.debe - cada));
    const van = this.pasaron;
    this.pasaron = 0;
    return van || Number.EPSILON;
  }
}

const PISO = 0.6, INICIAL = 0.8, ASIENTA = 1.4;
/** Qué parte del cuadro puede ocupar la placa: arriba de la primera se baja la resolución hasta la del medio, abajo de la última sobra para subirla. */
const LLENA = 0.95, JUSTA = 0.85, HOLGADA = 0.74;
/** Con menos resolución que ésta conviene dejar el suavizado de los bordes antes que achicar más; vuelve si la placa ocupa menos que `VUELVE`. */
const BORDES = 0.75, VUELVE = 0.58;

/** Cuánto trabaja la placa en cada cuadro. El resultado llega unos cuadros después, sin frenar nada; no todos los navegadores lo dan. */
export class Cronometro {
  /** Segundos por cuadro, promediados, o null si no se puede saber. */
  tarda: number | null = null;
  private readonly ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private libres: WebGLQuery[] = [];
  private esperan: WebGLQuery[] = [];
  private midiendo = false;
  constructor(private gl: WebGL2RenderingContext) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.ext; }

  empezar(): void {
    const { gl, ext, esperan } = this;
    if (!ext) return;
    while (esperan.length && gl.getQueryParameter(esperan[0]!, gl.QUERY_RESULT_AVAILABLE)) {
      const q = esperan.shift()!, s = (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e9;
      this.libres.push(q);
      // Si la placa cambió de velocidad en el medio, la cuenta no vale.
      if (s > 0 && s < 0.5 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) this.tarda = this.tarda === null ? s : this.tarda + (s - this.tarda) * 0.06;
    }
    if (esperan.length > 6) return;
    const q = this.libres.pop() ?? gl.createQuery();
    if (!q) return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    esperan.push(q);
    this.midiendo = true;
  }
  terminar(): void {
    if (this.midiendo) this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT);
    this.midiendo = false;
  }
}
/**
 * Baja la resolución interna si el juego va lento y la vuelve a subir si sobra.
 * Bajarla sólo sirve cuando lo que frena es la cantidad de puntos: si no se gana nada, vuelve atrás y deja la imagen nítida.
 */
export class Resolucion {
  escala = INICIAL;
  private ritmo = 1 / 60;
  private paciencia = 3;
  private sobra = 0;
  private espera = 4;
  /** Mientras dura, no se baja: ya se vio que no servía. */
  private veto = 0;
  private penitencia = 20;
  /** Va justo: conviene ahorrar en lo que no se nota. No cambia enseguida, para no ir y venir. */
  apurado = false;
  /** Achicar no alcanza: hay que dejar también el suavizado de los bordes. */
  alLimite = false;
  /** Cuántas veces volvió el suavizado: a la segunda que no aguanta, no se prueba más. */
  private vueltas = 0;
  private prueba: { desde: number; antes: number } | null = null;

  reiniciar(): void { Object.assign(this, { escala: INICIAL, ritmo: 1 / 60, paciencia: 3, sobra: 0, espera: 4, veto: 0, penitencia: 20, prueba: null, apurado: false, alLimite: false, vueltas: 0 }); }
  /** Lo que tardó el cuadro, lo que debería tardar y, si se sabe, lo que trabajó la placa. */
  actualizar(dt: number, meta = 1 / 60, placa: number | null = null): void {
    if (dt <= 0) return;
    this.ritmo += (dt - this.ritmo) * 0.06;
    if (this.ritmo > meta * 1.12) this.apurado = true; else if (this.ritmo < meta * 1.02) this.apurado = false;
    this.veto -= dt;
    if ((this.espera -= dt) > 0) return;
    if (placa !== null) return this.segunPlaca(placa / meta, this.ritmo > meta * 1.04);
    const { ritmo, prueba } = this;
    if (prueba) {
      this.prueba = null;
      // Lo que cambiaría si todo el tiempo se fuera en puntos.
      const todo = (this.escala / prueba.desde) ** 2 - 1, parte = (ritmo / prueba.antes - 1) / todo;
      if (this.escala < prueba.desde && parte < 0.25) {
        this.escala = prueba.desde;
        this.veto = this.penitencia;
        this.penitencia = Math.min(160, this.penitencia * 2);
        this.espera = 1;
        return;
      }
      if (this.escala > prueba.desde && parte > 0.35) { this.escala = prueba.desde; this.espera = Math.max(1, this.veto); return; }
    }
    const lento = ritmo > meta * 1.1;
    if (lento && this.veto <= 0 && this.escala > PISO) {
      // Si subir no funcionó, tarda más en volver a probar.
      this.paciencia = Math.min(60, this.paciencia * 1.6);
      this.probar(Math.max(PISO, this.escala * Math.max(0.8, Math.sqrt((meta * 1.05) / ritmo))));
    } else if (lento && this.escala <= PISO && !this.alLimite) { this.alLimite = true; this.espera = ASIENTA; }
    else if (lento && this.veto > 0 && this.escala < 1) this.probar(Math.min(1, this.escala * 1.12));
    else if (ritmo < meta * 1.03 && this.escala < 1) {
      this.sobra += 0.5; this.espera = 0.5;
      if (this.sobra >= this.paciencia) { this.escala = Math.min(1, this.escala * 1.08); this.sobra = 0; }
    } else this.espera = 0.5;
  }
  /** Sabiendo cuánto trabaja la placa no hace falta probar: si lo que frena es otra cosa, la imagen queda nítida. */
  private segunPlaca(carga: number, lento: boolean): void {
    this.prueba = null;
    this.espera = 0.5;
    if (lento && carga > LLENA) {
      if (this.escala <= BORDES && !this.alLimite) this.alLimite = true;
      else this.escala = Math.max(this.alLimite ? PISO : BORDES, this.escala * Math.max(0.85, Math.sqrt(JUSTA / carga)));
      this.espera = ASIENTA;
    } else if (this.alLimite && this.escala >= BORDES && this.vueltas < 2) {
      if (carga < VUELVE) { this.alLimite = false; this.vueltas++; this.espera = ASIENTA; }
      else if (carga < HOLGADA && this.escala < 0.9) { this.escala = Math.min(0.9, this.escala * 1.05); this.espera = ASIENTA; }
    } else if (carga < HOLGADA && this.escala < 1) { this.escala = Math.min(1, this.escala * 1.05); this.espera = ASIENTA; }
  }
  private probar(a: number): void { this.prueba = { desde: this.escala, antes: this.ritmo }; this.escala = a; this.sobra = 0; this.espera = ASIENTA; }
}
