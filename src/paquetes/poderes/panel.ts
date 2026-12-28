import './poderes.css';
import { actual, FICHAS, LLENO, nivel, tope, type Guardado } from './reglas';

/** La energía del rol y lo que junta para el máximo, al lado de la barra. Durante la prueba, cuánto falta. */
export class Panel {
  private raiz = document.createElement('div');
  private antes = '';
  constructor() {
    this.raiz.id = 'poder';
    this.raiz.hidden = true;
    this.raiz.innerHTML = '<div><b></b><span></span><small></small><kbd></kbd></div><i role="meter" aria-label="Energía" aria-valuemin="0"></i><em role="meter" aria-label="Poder máximo" aria-valuemin="0" aria-valuemax="100"></em>';
    document.getElementById('hud')!.append(this.raiz);
  }
  /** `maximo` es null si el rol no tiene; `furia`, los segundos que le quedan. */
  pintar(g: Guardado, oculto: boolean, tecla: string, maximo: { atajo: string; furia: number } | null, minimo: number, cuenta?: { hay: number; tope: number }): void {
    const e = actual(g);
    this.raiz.hidden = oculto || !e;
    if (oculto || !e || !g.activo) return;
    const f = FICHAS[g.activo], hay = Math.floor(g.energia), max = tope(g), lleno = !!maximo && g.maximo >= LLENO, furia = Math.ceil(maximo?.furia ?? 0);
    const texto = e.titulo ? (furia ? `${f.furia ?? 'Furia'}: ${furia} s` : lleno ? '¡Poder máximo!' : `${e.titulo} ${nivel(g)}`) : `Prueba ${Math.floor(e.prueba ?? 0)}/${f.prueba}`, atajo = lleno && maximo ? maximo.atajo : tecla;
    const vista = [f.signo, texto, hay, max, atajo, maximo ? Math.floor(g.maximo) : '', cuenta?.hay, cuenta?.tope].join();
    if (vista === this.antes) return;
    this.antes = vista;
    const [signo, nombre, puntos, kbd, barra, otra] = [...this.raiz.querySelectorAll<HTMLElement>('b,span,small,kbd,i,em')] as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    signo.textContent = f.signo;
    nombre.textContent = texto;
    puntos.textContent = cuenta && !lleno && !furia ? '●'.repeat(cuenta.hay) + '○'.repeat(Math.max(0, cuenta.tope - cuenta.hay)) : '';
    kbd.textContent = atajo;
    barra.style.setProperty('--v', `${(hay / max) * 100}%`);
    barra.setAttribute('aria-valuenow', String(hay));
    barra.setAttribute('aria-valuemax', String(max));
    otra.hidden = !maximo || !e.titulo;
    otra.style.setProperty('--v', `${g.maximo}%`);
    otra.setAttribute('aria-valuenow', String(Math.floor(g.maximo)));
    this.raiz.style.setProperty('--rol', f.color);
    this.raiz.classList.toggle('poco', hay < minimo);
    this.raiz.classList.toggle('lleno', lleno || furia > 0);
  }
}
