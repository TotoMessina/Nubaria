import type { Jugador } from '../../motor/jugador';
import type { Lugar } from '../../motor/tipos';
import { desvio, metros, rumboA } from './bitacora';
import './mapa.css';
import { signo } from './signos';

/** Radianes que entran en la tira de punta a punta. */
const ABRE = Math.PI * 0.8;
const LETRAS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

/** En un renglón: el primero, y cuántos más. */
export const resumen = (l: readonly string[]): string => `Al cuaderno: ${l[0]}${l.length > 1 ? ` y ${l.length - 1} más` : ''}`;

/** Tira de arriba de la pantalla: los puntos cardinales, tu casa y el lugar elegido. */
export class Brujula {
  private tira = document.createElement('div');
  private hallazgo = document.createElement('div');
  private letras: HTMLElement[];
  private marcas = new Map<string, HTMLElement>();
  private reloj = 0;
  private nuevos: string[] = [];
  /** Lo anotado desde la última vez que se abrió el cuaderno. */
  private sinVer = 0;

  constructor(hud: HTMLElement) {
    this.tira.id = 'brujula';
    this.tira.setAttribute('aria-hidden', 'true');
    this.letras = LETRAS.map((l, i) => {
      const e = document.createElement('b');
      e.textContent = l;
      if (i % 2) e.className = 'medio';
      return e;
    });
    this.tira.append(...this.letras);
    this.hallazgo.id = 'hallazgo';
    this.hallazgo.setAttribute('role', 'status');
    hud.append(this.tira, this.hallazgo);
  }

  /** Al abrir el cuaderno, lo nuevo deja de serlo. */
  leido(): void { this.sinVer = 0; this.contar(); }
  private contar(): void { const e = document.getElementById('sin-ver'); if (e) e.textContent = this.sinVer ? `+${this.sinVer}` : ''; }
  mostrar(si: boolean): void { this.tira.hidden = !si; }

  /** Avisa que se sumó algo al cuaderno: con un número al lado de la tecla, y salvo `callado` también con un cartel. Si el cartel sigue puesto, se agrega a lo que ya decía. */
  anotar(nombres: string[], callado = false): void {
    this.sinVer += nombres.length;
    this.contar();
    if (callado) return;
    this.nuevos.push(...nombres);
    this.hallazgo.textContent = resumen(this.nuevos);
    this.hallazgo.classList.add('on');
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => { this.nuevos = []; this.hallazgo.classList.remove('on'); }, 3500);
  }

  actualizar({ pos, yaw }: Pick<Jugador, 'pos' | 'yaw'>, lugares: readonly Lugar[], meta: string | null): void {
    const poner = (e: HTMLElement, rumbo: number, pegado: boolean) => {
      const d = desvio(rumbo, yaw) / (ABRE / 2), fuera = Math.abs(d) > 0.94;
      e.style.left = `${50 + Math.max(-0.94, Math.min(0.94, d)) * 50}%`;
      e.style.opacity = fuera ? (pegado ? '0.6' : '0') : String(pegado ? 1 : Math.min(1, (0.94 - Math.abs(d)) * 5));
    };
    this.letras.forEach((e, i) => poner(e, (i / 8) * Math.PI * 2, false));
    const casa = lugares.find((l) => l.id === 'casa') ?? lugares.find((l) => l.id === 'regreso');
    const van = lugares.filter((l) => l === casa || l.id === meta), quedan = new Set(this.marcas.keys());
    for (const l of van) {
      const clave = [l.id, l.color, l.signo, l.id === meta].join();
      quedan.delete(clave);
      let e = this.marcas.get(clave);
      if (!e) {
        e = document.createElement('span');
        e.className = l.id === meta ? 'meta' : '';
        e.append(signo(l.signo, l.color), document.createElement('small'));
        this.marcas.set(clave, e);
        this.tira.append(e);
      }
      poner(e, rumboA(pos, l.pos), true);
      const texto = l.id === meta ? `${metros(pos, l.pos)} m` : '', cartel = e.lastElementChild!;
      if (cartel.textContent !== texto) cartel.textContent = texto;
    }
    for (const k of quedan) { this.marcas.get(k)!.remove(); this.marcas.delete(k); }
  }
}
