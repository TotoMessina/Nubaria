import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { Pantalla } from './pantalla';
import { aplicar, CORAZON, estadoDe, gastados, HABILIDADES, LENADOR, paraPuntos, puntosDe, type Grados } from './ramas';
import { arbolDesde } from './tala';

const DIAMANTE = 'base:esquirla';
/** Diamantes que cuesta devolver todos los puntos para repartirlos de nuevo. */
export const OLVIDAR = 5;
interface Datos { grados: Grados }

/** Árbol de habilidades: la experiencia de toda la partida da puntos, que se reparten como cada uno quiera jugar. */
export default {
  id: 'habilidades',
  requiere: ['base', 'experiencia'],
  instalar(r) {
    let grados: Grados = {}, cargado: Datos | null = null, oyendo = false, talando = false, puntos = 0, pantalla: Pantalla | null = null;
    // En creativo se puede probar todo.
    const libres = (j: Juego): number => (j.creativo ? Infinity : Math.max(0, puntosDe(j.experiencia.total) - gastados(grados)));
    const mostrar = (j: Juego): void => {
      if (typeof document === 'undefined') return;
      const e = document.getElementById('ver-habilidades'), n = libres(j);
      if (!e) return;
      e.hidden = false;
      e.querySelector('em')!.textContent = n && n !== Infinity ? `+${n}` : '';
    };
    const aprender = (j: Juego, id: string): void => {
      const h = HABILIDADES.find((x) => x.id === id)!;
      if (estadoDe(h, grados, libres(j)) !== 'lista') return;
      grados = { ...grados, [id]: (grados[id] ?? 0) + 1 };
      if (id === CORAZON) j.sumarCorazon();
      aplicar(j.dotes, grados);
      (h.pide.length ? [392, 523, 784] : [392, 523]).concat(grados[id] === h.max ? 1046 : []).forEach((tono, i) => sonar({ tono, dura: 0.45, onda: 'triangle', volumen: 0.08, demora: i * 0.07 }));
      mostrar(j);
      j.guardar();
    };
    const olvidar = (j: Juego): void => {
      if (!gastados(grados) || (!j.creativo && !j.inventario.gastar(r.num(DIAMANTE), OLVIDAR))) return;
      const { salud } = j;
      salud.max -= 2 * (grados[CORAZON] ?? 0);
      salud.vida = Math.min(salud.vida, salud.max);
      grados = {};
      aplicar(j.dotes, grados);
      sonar({ tono: 520, hasta: 200, dura: 0.5, onda: 'triangle', volumen: 0.08 });
      j.eventos.emitir('salud', undefined);
      mostrar(j);
      j.guardar();
    };
    const esTronco = (n: number) => r.bloques[n]?.texturas[1] === 'corteza', esHoja = (n: number) => r.bloques[n]?.follaje === 'hojas';

    r.sistema({
      id: 'habilidades',
      guardar: (): Datos => ({ grados }),
      cargar(_, d) { cargado = d as Datos; },
      viaja: true,
      iniciar(j) {
        // Lo que ya no exista se devuelve como puntos.
        grados = Object.fromEntries(HABILIDADES.filter((h) => cargado?.grados[h.id]).map((h) => [h.id, Math.min(h.max, cargado!.grados[h.id]!)]));
        cargado = null;
        aplicar(j.dotes, grados);
        puntos = puntosDe(j.experiencia.total);
        j.dotado = true;
        mostrar(j);
        if (typeof document !== 'undefined') {
          pantalla ??= new Pantalla(j, {
            aprender: (id) => aprender(j, id), olvidar: () => olvidar(j),
            leer: () => {
              const n = puntosDe(j.experiencia.total), desde = paraPuntos(n);
              return { grados, libres: libres(j), parte: (j.experiencia.total - desde) / (paraPuntos(n + 1) - desde), faltan: paraPuntos(n + 1) - j.experiencia.total, diamantes: j.inventario.cuentaDe(DIAMANTE), pideOlvidar: OLVIDAR };
            },
          });
        }
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('aprendido', () => {
          const n = puntosDe(j.experiencia.total);
          if (n <= puntos) return;
          const antes = puntos;
          puntos = n;
          mostrar(j);
          [523, 698, 880].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.07, demora: 0.3 + i * 0.09 }));
          const tecla = j.entrada.mapa.nombre('habilidades');
          j.avisar(antes ? `Ganaste un punto de habilidad. Usalo con ${tecla}.` : `¡Tu primer punto de habilidad! Apretá ${tecla} para elegir en qué mejorar.`, antes ? 3000 : 7000);
        });
        j.eventos.on('bloque:romper', ({ pos, bloque, perdido }) => {
          if (talando || perdido || !grados[LENADOR] || j.creativo || j.jugador.agachado || !esTronco(bloque.num) || !((j.herramienta?.pica?.madera ?? 1) > 1)) return;
          const mano = j.inventario.actual, en = (p: Vec3) => (j.mundo.dentro(...p) ? j.mundo.get(...p) : 0);
          talando = true;
          for (const p of arbolDesde(pos, (q) => esTronco(en(q)), (q) => esHoja(en(q)))) {
            if (j.inventario.actual !== mano || !j.inventario.cuenta(mano)) break; // se rompió el hacha
            j.romper({ pos: p, num: en(p) }, true);
            j.desgastar(mano);
          }
          talando = false;
        });
      },
    });
  },
} satisfies Paquete;
