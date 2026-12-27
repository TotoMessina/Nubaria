import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { ENGRANAJE } from '../cofres/botin';
import { DibujoGancho, enMano } from './dibujo';
import { apuntar, Tiro } from './tiro';

export const GANCHO = 'gancho:gancho';

/** Una herramienta que se clava en un bloque lejano y te lleva hasta ahí. */
export default {
  id: 'gancho',
  requiere: ['base', 'cofres'],
  instalar(r) {
    const tiro = new Tiro();
    let dibujo = new DibujoGancho();

    r.bloque({
      id: GANCHO, nombre: 'Gancho', arriba: '#c79a4b', lado: '#8d8c99', detalle: 'Clic derecho: se clava y te arrastra. Espacio te suelta',
      herramienta: { gesto: 'estocada', modelo: enMano },
      // Nunca se gasta: por eso siempre devuelve false.
      enMano(j) {
        if (j.jugador.montura) j.avisar('Bajate para usar el gancho.', 1500);
        else if (tiro.lanzar(j.mundo, j.jugador)) sonar({ tono: 240, hasta: 720, dura: 0.16, onda: 'triangle', volumen: 0.1 });
        return false;
      },
    });
    r.recetaSiHay({ da: GANCHO, cantidad: 1, pide: { [ENGRANAJE]: 2, 'base:tronco': 2, 'maquinas:lingote-hierro': 3 } });

    r.sistema({
      id: 'gancho',
      iniciar(j) {
        tiro.reiniciar();
        dibujo = new DibujoGancho();
        j.render.objetos.add(dibujo.objeto);
      },
      actualizar(j, dt) {
        const lleva = j.inventario.actual === r.num(GANCHO) && j.inventario.cuenta(j.inventario.actual) > 0 && !j.jugador.montura;
        if (!lleva) tiro.soltar();
        const pasa = tiro.actualizar(j.mundo, j.jugador, j.entrada.salta, dt);
        if (pasa === 'clava') {
          const b = r.bloques[j.mundo.get(...tiro.celda!)];
          if (b) j.render.particulas.estallar(tiro.celda!, b, 8);
          sonar({ tono: 620, hasta: 180, dura: 0.12, onda: 'square', volumen: 0.05 });
        } else if (pasa === 'erra') sonar({ tono: 260, hasta: 130, dura: 0.15, onda: 'triangle', volumen: 0.06 });
        else if (pasa) sonar({ tono: 380, hasta: 560, dura: 0.1, onda: 'triangle', volumen: 0.07 });
        dibujo.actualizar(j.jugador, tiro.estado === 'libre' ? null : tiro.punta, lleva && tiro.estado === 'libre' ? apuntar(j.mundo, j.jugador.ojos, j.jugador.mirada) : null);
      },
    });
  },
} satisfies Paquete;
