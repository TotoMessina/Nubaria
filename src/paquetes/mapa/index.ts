import type { Juego } from '../../motor/juego';
import type { Ficha, Lugar, Paquete } from '../../motor/tipos';
import { Bitacora, lugarDe, metros, type Guardado } from './bitacora';
import { Brujula } from './brujula';
import { fichasDe, hallazgos } from './fichas';
import { Pantalla } from './pantalla';

/** Segundos entre las veces que se mira qué hay alrededor. */
const CADA = 0.4;

/** Lo que el mapa comparte con otros paquetes. Queda en `juego.datos` con cada mundo. */
export interface PuenteMapa {
  /** Los lugares que existen y todavía no se encontraron. */
  faltan(): Lugar[];
  /** Anota un lugar en el mapa. La brújula lo señala si no se estaba siguiendo nada, o siempre con `seguir`. */
  revelar(l: Lugar, seguir?: boolean): void;
  /** El lugar que señala la brújula, si se sigue alguno. */
  sigue(): Lugar | null;
}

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
      if (nuevas.length && !estrena) brujula?.anotar(nuevas.map((f) => f.nombre), !j.calma.hay);
      estrena = false;
      lugares = conocidos(j);
    };

    r.sistema({
      id: 'mapa',
      guardar: () => b.guardar(),
      // El mapa y las marcas son de cada archipiélago; el cuaderno, uno solo.
      viaja: (d, alla) => ({ ...(alla as Guardado | undefined), fichas: (d as Guardado).fichas }),
      cargar(_, d) { b = new Bitacora(d as Guardado); cargado = true; },
      iniciar(j) {
        if (!cargado) b = new Bitacora();
        estrena = !cargado;
        cargado = false;
        espera = 0;
        lugares = [];
        fichas = fichasDe(r, j.forma !== 'archipielago');
        j.datos.mapa = {
          faltan: () => { const l = todos(j), ya = new Set(b.conocidos(l)); return l.filter((x) => !ya.has(x)); },
          revelar(l, seguir) { b.vistos.add(l.id); b.explorar(l.pos[0], l.pos[2], 10); if (seguir) b.meta = l.id; else b.meta ??= l.id; espera = 0; },
          sigue: () => (b.meta ? conocidos(j).find((l) => l.id === b.meta) ?? null : null),
        } satisfies PuenteMapa;
        if (typeof document === 'undefined') return;
        if (!brujula) { brujula = new Brujula(document.getElementById('hud')!); j.eventos.on('estado', (e) => { if (e === 'mapa') brujula!.leido(); }); }
        brujula.leido();
        pantalla ??= new Pantalla(j, () => ({ bitacora: b, fichas, lugares: conocidos(j) }));
        brujula.actualizar(j.jugador, [], null);
      },
      actualizar(j, dt) {
        if ((espera -= dt) <= 0) { espera = CADA; mirar(j); }
        brujula?.mostrar(!j.velado('brujula'));
        brujula?.actualizar(j.jugador, lugares, b.meta);
      },
    });
  },
} satisfies Paquete;
