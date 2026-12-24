import type { Juego } from '../../motor/juego';
import type { Ficha, Lugar, Paquete } from '../../motor/tipos';
import { Bitacora, lugarDe, metros, type Guardado } from './bitacora';
import { Brujula } from './brujula';
import { fichasDe, hallazgos } from './fichas';
import { Pantalla } from './pantalla';

/** Segundos entre las veces que se mira qué hay alrededor. */
const CADA = 0.4;

/** Mapa que se descubre al andar, brújula y cuaderno. Los demás paquetes le suman cosas con `r.lugar` y `r.ficha`. */
export default {
  id: 'mapa',
  requiere: ['base'],
  instalar(r) {
    let b = new Bitacora(), cargado = false, estrena = false, espera = 0, fichas: Ficha[] = [], brujula: Brujula | null = null, pantalla: Pantalla | null = null, lugares: Lugar[] = [];

    const todos = (j: Juego): Lugar[] => {
      const l = r.lugares.flatMap((d) => d.lista(j)), n = j.jugador.nacer;
      if (!l.some((x) => x.id === 'casa' && metros(x.pos, n) < 3)) l.push({ id: 'regreso', nombre: 'Donde reaparecés', pos: n, signo: 'regreso', color: '#ffe3a6', propio: true });
      return l;
    };
    const conocidos = (j: Juego): Lugar[] => [...b.conocidos(todos(j)), ...b.marcas.map(lugarDe)];
    const mirar = (j: Juego): void => {
      const { pos } = j.jugador, l = todos(j);
      b.explorar(pos[0], pos[2]);
      b.acercarse(l, pos);
      // Una partida de antes de que hubiera mapa: lo propio ya se conoce, y lo que se lleva encima también.
      if (estrena) for (const x of l) if (x.propio) b.explorar(x.pos[0], x.pos[2]);
      const nuevas = hallazgos(j, fichas, b.fichas);
      for (const f of nuevas) b.fichas.add(f.id);
      if (nuevas.length && !estrena) brujula?.anotar(nuevas.map((f) => f.nombre));
      estrena = false;
      lugares = conocidos(j);
    };

    r.sistema({
      id: 'mapa',
      guardar: () => b.guardar(),
      cargar(_, d) { b = new Bitacora(d as Guardado); cargado = true; },
      iniciar(j) {
        if (!cargado) b = new Bitacora();
        estrena = !cargado;
        cargado = false;
        espera = 0;
        lugares = [];
        fichas = fichasDe(r);
        if (typeof document === 'undefined') return;
        brujula ??= new Brujula(document.getElementById('hud')!);
        pantalla ??= new Pantalla(j, () => ({ bitacora: b, fichas, lugares: conocidos(j) }));
        brujula.actualizar(j.jugador, [], null);
      },
      actualizar(j, dt) {
        if ((espera -= dt) <= 0) { espera = CADA; mirar(j); }
        brujula?.actualizar(j.jugador, lugares, b.meta);
      },
    });
  },
} satisfies Paquete;
