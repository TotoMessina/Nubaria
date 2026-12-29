import type { Paso, Vista } from './reglas';

interface Estado { paso: Paso; vista: Vista; numero: number; total: number; /** Hay una historia en curso: queda sólo el título. */ aparte?: boolean }

/** Arriba a la derecha: lo que toca hacer ahora, y nada más. */
export class Cartel {
  private raiz = document.createElement('div');
  private antes = '';
  private reloj = 0;
  constructor() {
    this.raiz.id = 'comienzo';
    this.raiz.hidden = true;
    this.raiz.setAttribute('role', 'status');
    this.raiz.innerHTML = '<small></small><b></b><p></p><i><span></span></i>';
    document.getElementById('lado')!.append(this.raiz);
  }
  pintar(e: Estado | null): void {
    this.raiz.hidden = !e;
    if (!e) { this.antes = ''; return; }
    this.raiz.classList.toggle('aparte', !!e.aparte);
    const [van, de] = e.paso.van?.(e.vista) ?? [0, 0], como = e.paso.como(e.vista), hay = Math.min(van, de), vista = `${e.paso.id}|${como}|${hay}`;
    if (vista === this.antes) return;
    this.antes = vista;
    const q = (s: string) => this.raiz.querySelector<HTMLElement>(s)!;
    q('small').textContent = `Primeros pasos · ${e.numero} de ${e.total}`;
    q('b').textContent = e.paso.titulo + (de > 1 ? ` (${hay} de ${de})` : '');
    q('p').textContent = como;
    q('i').hidden = de < 2;
    q('span').style.width = `${de ? (hay / de) * 100 : 0}%`;
  }
  festejar(): void {
    this.raiz.classList.add('listo');
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => this.raiz.classList.remove('listo'), 900);
  }
}
