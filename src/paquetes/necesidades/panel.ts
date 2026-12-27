import './necesidades.css';
import { BAJA, ESTADOS, NECESIDADES, type Cual, type Necesidades } from './reglas';

const DIBUJOS: Record<Cual, string> = {
  hambre: '<path d="M6 3v6a3 3 0 0 0 6 0V3M9 3v18M17 21V3c-3 1-4 5-4 9h4"/>',
  energia: '<path d="M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10Z"/>',
  diversion: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  compania: '<circle cx="8" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M15 14.5c4-.5 7 1.5 7 5.5"/>',
  higiene: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/>',
};
const BOCAS = { radiante: 'M7 13q5 6 10 0Z', bien: 'M8 14q4 3 8 0', regular: 'M8 15h8', mal: 'M8 16q4-3 8 0' };

/** Las barras de abajo a la izquierda, con la cara del ánimo. */
export class Panel {
  private raiz = document.createElement('div');
  private antes = '';
  constructor() {
    this.raiz.id = 'necesidades';
    this.raiz.innerHTML = `<div class="animo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path class="ojos" d="M9 8.5v1.5M15 8.5v1.5"/><path class="boca"/></svg><b></b></div>${NECESIDADES.map((n) =>
      `<div class="fila" data-n="${n.id}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="${n.nombre}" style="--c:${n.color}"><svg viewBox="0 0 24 24">${DIBUJOS[n.id]}</svg><span>${n.nombre}</span><i></i></div>`).join('')}`;
    document.getElementById('hud')!.append(this.raiz);
  }
  pintar(n: Necesidades, oculto: boolean): void {
    this.raiz.hidden = oculto;
    if (oculto) return;
    const { estado } = n, vista = estado + NECESIDADES.map(({ id }) => Math.round(n.niveles[id])).join();
    if (vista === this.antes) return;
    this.antes = vista;
    this.raiz.dataset.estado = estado;
    this.raiz.querySelector('b')!.textContent = ESTADOS[estado];
    this.raiz.querySelector('.boca')!.setAttribute('d', BOCAS[estado]);
    for (const f of this.raiz.querySelectorAll<HTMLElement>('.fila')) {
      const v = Math.round(n.niveles[f.dataset.n as Cual]);
      f.style.setProperty('--v', `${v}%`);
      f.classList.toggle('poca', v <= BAJA);
      f.setAttribute('aria-valuenow', String(v));
    }
  }
}
