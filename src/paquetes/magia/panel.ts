import './magia.css';
import { hechizo, ROMANOS, type Magia } from './reglas';

/** El fulgor y el hechizo elegido, al lado de la barra. */
export class Panel {
  private raiz = document.createElement('div');
  private antes = '';
  constructor() {
    this.raiz.id = 'fulgor';
    this.raiz.innerHTML = '<div><b></b><span></span><kbd></kbd></div><i role="meter" aria-label="Fulgor" aria-valuemin="0"></i>';
    document.getElementById('hud')!.append(this.raiz);
  }
  pintar(m: Magia, oculto: boolean, tecla: string, sinFin: boolean): void {
    this.raiz.hidden = oculto;
    if (oculto) return;
    const h = hechizo(m.elegido), hay = sinFin ? m.max : Math.floor(m.fulgor), vista = [h.id, m.grado(h.id), hay, m.max, tecla].join();
    if (vista === this.antes) return;
    this.antes = vista;
    const [signo, nombre, atajo, barra] = [...this.raiz.querySelectorAll<HTMLElement>('b,span,kbd,i')] as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    signo.textContent = h.signo;
    nombre.textContent = `${h.nombre} ${ROMANOS[m.grado(h.id)]}`;
    atajo.textContent = tecla;
    barra.style.setProperty('--v', `${m.max ? (hay / m.max) * 100 : 0}%`);
    barra.setAttribute('aria-valuenow', String(hay));
    barra.setAttribute('aria-valuemax', String(m.max));
    this.raiz.classList.toggle('poco', hay < h.cuesta);
  }
}
