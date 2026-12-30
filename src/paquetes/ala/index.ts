import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { DibujoAla, plegada } from './dibujo';

export const ALA = 'ala:ala';
/** El encargo de Pipa: su manto también hace de ala. */
const MANTO = 'pipa-manto';
/** A qué velocidad de caída se nota que falta el ala, y segundos entre las veces que se avisa. */
const CAE = 10, AVISA = 90;

/**
 * El planeo se gana: con el ala de tela, que se cose una vez y queda puesta para siempre, o con el manto de Pipa.
 * Las partidas de antes ya planeaban y siguen igual. Sin este paquete se planea desde el principio.
 */
export default {
  id: 'ala',
  requiere: ['base'],
  instalar(r) {
    let puesta = true, cargado = false, espera = 0, dibujo = new DibujoAla();

    const poner = (j: Juego, aviso: string): void => {
      puesta = j.jugador.alas = true;
      [392, 523, 659, 880].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.08 }));
      j.avisar(aviso, 8000);
      j.guardar();
    };
    r.bloque({
      id: ALA, nombre: 'Ala de tela', arriba: '#e9dcc0', lado: '#b4553a', detalle: 'Clic derecho: te la ponés y planeás para siempre',
      utensilio: true,
      herramienta: { modelo: plegada },
      enMano(j) {
        if (j.creativo || puesta) { j.avisar('Ya tenés con qué planear. Esta te queda de recuerdo.', 2500); return false; }
        poner(j, `¡Ya podés planear! Saltá desde un lugar alto y mantené ${j.entrada.mapa.nombre('saltar')}. El ala no se gasta ni se pierde.`);
        return true;
      },
    });
    r.receta({ da: ALA, cantidad: 1, pide: { 'base:nubita': 4, 'base:tronco': 2 } });
    r.ficha({ id: ALA, capitulo: 'Viajes', nombre: 'Ala de tela', objeto: ALA, detalle: 'Se pone una sola vez y no se pierde. Desde ahí, saltar y mantener la tecla en el aire es planear, y las columnas de aire te suben.', pista: 'Se cose con lana y troncos.' });

    r.sistema({
      id: 'ala',
      viaja: true,
      guardar: () => puesta,
      cargar(_, d) { puesta = d !== false; cargado = true; },
      iniciar(j) {
        // Sin nada guardado, sólo le falta a lo que recién nace en casa: el resto son partidas de antes, que ya planeaban.
        if (!cargado) puesta = !(j.partidaNueva && !j.distancia);
        cargado = false;
        espera = 0;
        j.jugador.alas = puesta || j.creativo;
        dibujo = new DibujoAla();
        j.render.objetos.add(dibujo.objeto);
      },
      actualizar(j, dt) {
        const u = j.jugador;
        dibujo.actualizar(u, dt, j.render.vista.afuera);
        if (u.alas) return;
        if ((j.datos.encargos as { hecho(id: string): boolean } | undefined)?.hecho(MANTO)) return poner(j, `El manto te hace de ala: mantené ${j.entrada.mapa.nombre('saltar')} en el aire para planear.`);
        espera -= dt;
        if (espera > 0 || !j.entrada.salta || u.enSuelo || u.montura || u.mojado || u.suelto || u.vel[1] > -CAE) return;
        espera = AVISA;
        j.avisar('Para planear te falta un ala: se cose en la mesa de trabajo con 4 lanas y 2 troncos.', 6000);
      },
    });
  },
} satisfies Paquete;
