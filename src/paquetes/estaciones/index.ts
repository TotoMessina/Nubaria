import { celda, codigo } from '../../motor/guardado';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { comunes } from '../../render/materiales';
import { flota } from '../botes/bote';
import { tendencia } from '../clima/tendencia';
import { epoca } from '../fauna/epoca';
import { ambiente } from '../jardin/ambiente';
import { DEF, diaDe, ESTACIONES, estacionDe, llevarA, paisaje, ritmoDe, type Estacion } from './calendario';
import { Hielo } from './hielo';

const AGUA = 'liquidos:agua', HIELO = 'estaciones:hielo';
/** Segundos en los que el paisaje pasa de una estación a otra, y los que espera el aviso, porque a la mañana hay otros. */
const CAMBIA = 45, ESPERA = 14;
/** Cuánta nieve tiene que haber para que se congele el agua, y segundos entre un trozo y otro. */
const HIELA = 0.5, TANDA = 0.3;
/** Lo que se comparte con otros paquetes, en `juego.datos.estacion`. */
export interface EpocaViva { readonly actual: Estacion; readonly dia: number }

/** Cuatro estaciones de unos días. Cambian el paisaje, el clima, la huerta y los animales. */
export default {
  id: 'estaciones',
  requiere: ['base', 'clima'],
  instalar(r) {
    let dia = 0, cargado = false, antes = 0, anuncio = 0, espera = 0, hielo: Hielo | null = null, guardadas: number[] = [], oyendo = false;
    const ahora = () => estacionDe(dia), vista = comunes.uEpoca.value;
    const pintar = (k: number): void => { const meta = paisaje(ahora()), v = vista.toArray(); vista.fromArray(v.map((x, i) => x + (meta[i]! - x) * k)); };

    r.bloque({ id: HIELO, nombre: 'Hielo de laguna', detalle: 'El agua de las lagunas en invierno. Si lo rompés, abajo hay agua', pisada: 'cristal', arriba: '#a9cbdc', lado: '#93bbd0', textura: 'hielo', dureza: 0.6, agarre: 0.12, colocable: false, suelta: {} });
    r.contador({ id: 'estacion', discreto: true, etiqueta: '', color: '#f3e6c0', valor: () => DEF[ahora()].nombre });
    r.mando({ id: 'estacion', rotulo: 'Estación', opciones: ESTACIONES.map((e) => ({
      nombre: DEF[e].nombre,
      elegida: () => ahora() === e,
      elegir: (j) => { dia = llevarA(dia, e); anuncio = 0; pintar(1); hielo?.buscar(); j.eventos.emitir('contadores', undefined); },
    })) });

    const empezar = (): void => {
      tendencia.peso = (id) => DEF[ahora()].clima[id] ?? 1;
      tendencia.nieva = () => ahora() === 'invierno';
      ambiente.estacion = (planta, conAgua) => ritmoDe(ahora(), planta, conAgua);
      epoca.crias = () => DEF[ahora()].crias;
      epoca.flores = () => DEF[ahora()].flores;
    };
    r.sistema({
      id: 'estaciones',
      viaja: true,
      guardar: () => ({ dia }),
      cargar(_, d) { const n = (d as { dia?: number }).dia; dia = Number.isFinite(n) ? Math.max(0, Math.floor(n!)) : 0; cargado = true; },
      iniciar(j) {
        if (!cargado) dia = 0;
        cargado = false;
        antes = j.hora; anuncio = 0; espera = 0;
        empezar();
        pintar(1);
        j.datos.estacion = { get actual() { return ahora(); }, get dia() { return dia; } } satisfies EpocaViva;
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) {
          dia++;
          if (diaDe(dia) === 1) anuncio = ESPERA;
          hielo?.buscar();
          j.eventos.emitir('contadores', undefined);
        }
        antes = j.hora;
        if (anuncio > 0 && (anuncio -= dt) <= 0) {
          j.aconsejar(DEF[ahora()].aviso, 9000);
          [523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.06, demora: i * 0.18 }));
        }
        pintar(1 - Math.exp(-dt / CAMBIA * 3));
      },
    });
    /* Aparte, porque cada archipiélago tiene sus lagunas. */
    r.sistema({
      id: 'hielo',
      guardar: (j) => [...(hielo?.celdas ?? [])].map((i) => codigo(j.mundo, i)),
      cargar(_, d) { guardadas = d as number[]; },
      iniciar(j: Juego) {
        hielo = r.existe(AGUA) ? new Hielo(j.mundo, r.num(AGUA), r.num(HIELO)) : null;
        hielo?.recordar(guardadas.map((c) => celda(j.mundo, c)));
        hielo?.buscar();
        guardadas = [];
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos, bloque }) => { if (bloque.id === HIELO) hielo?.romper(pos); });
      },
      actualizar(j, dt) {
        if (!hielo || (espera -= dt) > 0) return;
        espera = TANDA;
        if (ahora() !== 'invierno') return hielo.derretir();
        const botes = [...flota].map((b) => b.pos);
        hielo.abrir(botes);
        if (vista.w >= HIELA) hielo.congelar([...botes, j.jugador.pos]);
      },
    });
  },
} satisfies Paquete;
