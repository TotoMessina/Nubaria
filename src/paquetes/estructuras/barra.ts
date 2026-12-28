import './estructuras.css';

/** La vida del jefe con el que se está peleando, arriba en el medio. `parte` va de 0 a 1; con null, se va. */
export function barraDeJefe(v: { nombre: string; parte: number } | null): void {
  if (typeof document === 'undefined') return;
  let e = document.getElementById('jefe');
  if (!v) { if (e) e.hidden = true; return; }
  if (!e) { e = document.createElement('div'); e.id = 'jefe'; e.append(document.createElement('span'), document.createElement('div')); e.lastElementChild!.append(document.createElement('i')); document.body.append(e); }
  e.hidden = false;
  e.firstElementChild!.textContent = v.nombre;
  (e.querySelector('i') as HTMLElement).style.width = `${v.parte * 100}%`;
}
