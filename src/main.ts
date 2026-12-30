import './ui/estilo.css';
import { Juego } from './motor/juego';
import { crearRegistro } from './motor/registro';
import { abrirTaller, enTaller, trabajar } from './motor/taller';
import { paquetes } from './paquetes';
import { Compas, mitad, TREINTA } from './render/ritmo';
import { Interfaz } from './ui/interfaz';

// En el hilo de fondo corre este mismo programa, pero sólo para hacer un mundo.
if (enTaller) await trabajar(crearRegistro(paquetes));
else {
  const juego = new Juego(crearRegistro(paquetes), document.querySelector('canvas')!);
  const interfaz = new Interfaz(juego);
  await interfaz.conAvance('Armando tu mundo', async (avance) => interfaz.listo(await juego.continuar(avance)));

  abrirTaller();

  const compas = new Compas();
  let antes = performance.now();
  requestAnimationFrame(function cuadro(t) {
    const paso = Math.max(0, (t - antes) / 1000), dt = mitad.activo ? compas.tocar(paso, TREINTA) : paso;
    antes = t;
    if (dt || !mitad.activo) {
      juego.cuadro(Math.min(0.05, dt));
      interfaz.cuadro();
    }
    requestAnimationFrame(cuadro);
  });

  // Para curiosear desde la consola mientras desarrollás.
  if (import.meta.env.DEV) Object.assign(window, { juego });
}
