import './ui/estilo.css';
import { Juego } from './motor/juego';
import { crearRegistro } from './motor/registro';
import { paquetes } from './paquetes';
import { Interfaz } from './ui/interfaz';

const juego = new Juego(crearRegistro(paquetes), document.querySelector('canvas')!);
const interfaz = new Interfaz(juego);
interfaz.listo(juego.continuar());

let antes = performance.now();
requestAnimationFrame(function cuadro(t) {
  const dt = Math.max(0, Math.min(0.05, (t - antes) / 1000));
  antes = t;
  juego.cuadro(dt);
  interfaz.cuadro();
  requestAnimationFrame(cuadro);
});

// Para curiosear desde la consola mientras desarrollás.
if (import.meta.env.DEV) Object.assign(window, { juego });
