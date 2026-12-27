import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import type { Hueco } from '../../motor/ventana';
import { coleccionesDe, COPAS, Museo, TODO, type Coleccion, type Guardado } from './colecciones';
import { copa, copaChica, Muestra, vidrio, vitrina, vitrinaChica } from './dibujo';

export const VITRINA = 'museo:vitrina';
const MONEDA = 'base:moneda', copaDe = (id: string): `museo:${string}` => `museo:copa-${id}`;
/** Metros a los que se ve lo que hay adentro, y puntos y monedas. */
const CERCA = 22, POR_PIEZA = 3, POR_COLECCION = 40, PREMIO_FINAL = 250;

/** Vitrinas para juntar un ejemplar de cada cosa. Cada colección completa da un premio. */
export default {
  id: 'museo',
  requiere: ['base'],
  instalar(r) {
    let museo = new Museo([]), guardado: Guardado | undefined, version = -1, elegida = 0;
    const vitrinas = new Map<string, Muestra>(), nombre = (id: string) => r.def(r.num(id)).nombre;

    const premiar = (j: Juego, gana: string[]) => {
      for (const id of gana) {
        const c = museo.colecciones.find((x) => x.id === id);
        j.inventario.sumar(r.num(copaDe(id)), 1);
        j.inventario.sumar(r.num(MONEDA), c?.premio ?? PREMIO_FINAL);
        j.eventos.emitir('experiencia', { puntos: POR_COLECCION });
      }
      if (!gana.length) return;
      const final = gana.includes(TODO), c = museo.colecciones.find((x) => x.id === gana[0])!;
      (final ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046]).forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.1, demora: i * 0.11 }));
      j.avisar(final ? '¡Completaste el museo entero! Te llevás la gran copa.' : `¡Colección completa: ${c.nombre}! Te llevás ${c.premio} monedas y su copa.`, 6000);
    };
    /** Deja una pieza en su lugar. */
    const dejar = (j: Juego, id: string): number => {
      const t = museo.poner(id);
      if (!t) return 0;
      sonar({ tono: 700, hasta: 1050, dura: 0.16, onda: 'triangle', volumen: 0.08 });
      if (t.nueva) j.eventos.emitir('experiencia', { puntos: POR_PIEZA });
      premiar(j, t.gana);
      return 1;
    };
    const abrir = (j: Juego, pos: Vec3) => {
      const { colecciones } = museo, vive = () => j.mundo.get(...pos) === r.num(VITRINA), actual = (): Coleccion => colecciones[elegida]!;
      if (!colecciones[elegida]) elegida = 0;
      j.abrirVentana({
        titulo: 'Museo', vive, actualizar: (dt) => mostrar(j, dt),
        botones: () => colecciones.map((c, i) => ({ texto: `${c.nombre} ${museo.hay(c)}/${c.piezas.length}`, elegido: i === elegida, hacer: () => { elegida = i; } })),
        huecos: () => actual().piezas.map((id): Hueco => ({ clase: 'guarda', num: museo.puestas.has(id) ? r.num(id) : 0, k: museo.puestas.has(id) ? 1 : 0, pide: r.num(id), que: nombre(id) })),
        estado() {
          const c = actual(), faltan = c.piezas.length - museo.hay(c);
          return museo.premios.has(c.id) ? `Premio ya recibido. Colecciones completas: ${museo.completas} de ${colecciones.length}.` : `${faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`}. Premio: ${c.premio} monedas y una copa. Shift + clic deja una cosa en su lugar.`;
        },
        poner: (i, num) => (vive() && r.def(num).id === actual().piezas[i] ? dejar(j, r.def(num).id) : 0),
        sacar: (i) => { const id = actual().piezas[i]; return vive() && id && museo.puestas.delete(id) ? 1 : 0; },
        recibir(num) {
          const { id } = r.def(num), i = actual().piezas.includes(id) ? elegida : colecciones.findIndex((c) => c.piezas.includes(id));
          if (!vive() || i < 0) return 0;
          elegida = i;
          return dejar(j, id);
        },
      });
    };
    const quitar = (j: Juego, k: string) => { const v = vitrinas.get(k)!; j.render.objetos.remove(v.objeto); v.liberar(); vitrinas.delete(k); };
    /** Pone al día lo que gira adentro de cada vitrina. */
    const mostrar = (j: Juego, dt: number) => {
      const { mundo: m } = j;
      if (version !== m.versionSueltos) {
        version = m.versionSueltos;
        const hay = new Set<string>();
        for (const [i, num] of m.sueltos) if (num === r.num(VITRINA)) {
          const pos = m.posicion(i), k = pos.join();
          hay.add(k);
          if (vitrinas.has(k)) continue;
          const v = new Muestra(pos);
          vitrinas.set(k, v);
          j.render.objetos.add(v.objeto);
        }
        for (const k of [...vitrinas.keys()]) if (!hay.has(k)) quitar(j, k);
      }
      if (!vitrinas.size) return;
      const ids = [...museo.puestas], [x, y, z] = j.jugador.pos;
      for (const { objeto: o } of vitrinas.values()) o.visible = Math.hypot(o.position.x - x, o.position.y - y, o.position.z - z) < CERCA;
      for (const v of vitrinas.values()) if (v.objeto.visible) v.actualizar(ids, (id) => r.def(r.num(id)), dt);
    };

    r.bloque({
      id: VITRINA, nombre: 'Vitrina de museo', arriba: '#5b3b23', lado: '#8a6240', pisada: 'madera', dureza: 0.7, choca: true, claro: true, modelo: vitrina, vidrio, giro: () => 0, miniatura: vitrinaChica,
      detalle: 'Juntá uno de cada cosa: cada colección completa da un premio. Todas las vitrinas comparten el mismo museo',
      alUsar(j, pos) { if (j.jugador.agachado || !museo.colecciones.length) return false; abrir(j, pos); return true; },
    });
    for (const { id, nombre: n, color } of [...COPAS, { id: TODO, nombre: '', color: '#6fe0cf' as const }]) {
      const final = id === TODO;
      r.bloque({ id: copaDe(id), nombre: final ? 'Gran copa del museo' : `Copa: ${n.toLowerCase()}`, arriba: '#c9973f', lado: color, pisada: 'cristal', dureza: 0.3, modelo: () => copa(color, final), giro: () => 0, miniatura: () => copaChica(color, final), ...(final ? { luz: { color: [1, 0.85, 0.5] as Vec3, radio: 6 } } : {}), detalle: final ? 'Por completar todas las colecciones del museo' : 'Por completar una colección del museo' });
    }
    if (['granja:vidrio', 'base:tabla'].every((id) => r.existe(id))) r.receta({ da: VITRINA, cantidad: 1, pide: { 'granja:vidrio': 5, 'base:tabla': 4 } });

    r.sistema({
      id: 'museo',
      viaja: true,
      guardar: (): Guardado => museo.guardar(),
      cargar(_, d) { guardado = d as Guardado; },
      iniciar(j) {
        museo = new Museo(coleccionesDe(r), guardado);
        guardado = undefined;
        for (const k of [...vitrinas.keys()]) quitar(j, k);
        version = -1;
      },
      actualizar: mostrar,
    });
  },
} satisfies Paquete;
