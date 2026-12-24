import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { Jiron } from './jiron';
import { FiguraMurcielago } from './murcielago';

const MAXIMOS = 4, CADA = 5;

/** De noche, murciélagos enormes salen a buscar a quien ande lejos de la luz. */
export default {
  id: 'jirones',
  requiere: ['base'],
  instalar(r) {
    let jirones: Jiron[] = [], espera = CADA, eraNoche = false, oyendo = false;
    const sacar = (j: Juego, x: Jiron) => { j.render.objetos.remove(x.cuerpo); x.liberar(); j.golpeables.delete(x); };
    r.ficha({ id: 'murcielago', capitulo: 'Animales', nombre: 'Murciélago gigante', detalle: 'Avisa antes de embestir. No se acerca a las lámparas ni a los faros encendidos.', pista: 'Sale de noche, lejos de las luces.', figura: () => new FiguraMurcielago().objeto, lejos: 18 });
    r.sistema({
      id: 'jirones',
      iniciar(j) {
        jirones = []; espera = CADA; eraNoche = j.esNoche;
        if (oyendo) return;
        oyendo = true;
        // Al reaparecer, que no estén esperando encima.
        j.eventos.on('jugador:reaparece', () => { jirones.forEach((x) => x.irse()); espera = CADA * 2; });
      },
      actualizar(j, dt) {
        if (j.esNoche && !eraNoche && !j.nocheEnCalma) {
          j.avisar('Cae la noche y los murciélagos salen a cazar. Le temen a las lámparas y a los faros.', 6000);
          sonar({ tono: 140, hasta: 90, dura: 1.6, volumen: 0.1 });
        }
        eraNoche = j.esNoche;
        if (j.esNoche && !j.nocheEnCalma && jirones.length < MAXIMOS + Math.min(4, j.distancia) && (espera -= dt) <= 0) {
          espera = (CADA * (0.7 + Math.random())) / (1 + 0.2 * Math.min(5, j.distancia));
          const a = Math.random() * Math.PI * 2, [x, y, z] = j.jugador.pos;
          const nuevo = new Jiron([x + Math.cos(a) * 18, y - 6 + Math.random() * 10, z + Math.sin(a) * 18]);
          if (nuevo.enterrado(j)) nuevo.liberar();
          else { jirones.push(nuevo); j.golpeables.add(nuevo); j.render.objetos.add(nuevo.cuerpo); }
        }
        jirones = jirones.filter((x) => {
          if (x.actualizar(j, dt)) return true;
          sacar(j, x);
          return false;
        });
      },
    });
  },
} satisfies Paquete;
