import { Ajuste } from './ajustes';

type Teclado = { lock?(teclas: string[]): Promise<void> };
const teclado = (): Teclado | undefined => (navigator as { keyboard?: Teclado }).keyboard;
/** Todo lo que se puede apretar junto con Ctrl mientras se corre, y Escape, para que pause sin salir de la pantalla completa. */
export const PROPIAS: readonly string[] = [...Array.from({ length: 26 }, (_, i) => `Key${String.fromCharCode(65 + i)}`), ...Array.from({ length: 10 }, (_, i) => `Digit${i}`), 'Escape'];

/** Milisegundos que se espera la respuesta del navegador. */
const PACIENCIA = 2000;

/**
 * Ctrl+W cierra la pestaña, y en una ventana común el navegador ni le avisa a la página. En pantalla completa
 * el juego se puede quedar con las teclas: por eso entra solo al jugar.
 */
export class Pantalla {
  /** Entrar en pantalla completa al jugar. */
  readonly sola = new Ajuste('nubaria-pantalla-completa', 1, 0, 1);
  /** Está entrando o saliendo: el mouse se puede soltar un instante. */
  cambia = false;
  private suyas = false;
  constructor(alSalir: () => void) {
    document.addEventListener('fullscreenchange', () => { if (this.completa) void this.trabar(); else { this.suyas = false; if (!this.cambia) alSalir(); } });
  }
  get completa(): boolean { return !!document.fullscreenElement; }
  /** ¿El navegador deja quedarse con las teclas? */
  get puede(): boolean { return !!teclado()?.lock && document.fullscreenEnabled !== false; }
  /** Ctrl+W es del juego: no cierra nada. */
  get segura(): boolean { return this.completa && this.suyas; }

  /** Se queda con las teclas. El navegador las devuelve solo al salir. */
  private async trabar(): Promise<void> {
    if (!this.completa || this.suyas || !teclado()?.lock) return;
    try { await teclado()!.lock!([...PROPIAS]); this.suyas = this.completa; } catch { /* no las presta */ }
  }
  /** Tiene que venir de un clic o de una tecla. Devuelve si quedó en pantalla completa. */
  async entrar(): Promise<boolean> {
    if (this.cambia) return this.completa;
    this.cambia = true;
    try {
      // Hay ventanas que ni contestan: no se las espera para siempre.
      if (!this.completa) await Promise.race([document.documentElement.requestFullscreen(), new Promise((sigue) => setTimeout(sigue, PACIENCIA))]);
      await this.trabar();
    } catch { /* no quiso: se juega en la ventana */ } finally { this.cambia = false; }
    return this.completa;
  }
  /** El botón del menú: lo que se elija queda para la próxima vez. */
  async alternar(): Promise<void> {
    this.sola.valor = this.completa ? 0 : 1;
    if (!this.completa) { await this.entrar(); return; }
    this.cambia = true;
    try { await document.exitFullscreen(); } catch { /* ya había salido */ } finally { this.cambia = false; }
  }
}
