import type { Juego } from '../../motor/juego';
import { RUMBOS } from '../../motor/formas';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { cuanto, flota, type Carga } from '../botes/bote';
import { guardarEn, llevo, sacarDe } from '../botes/carga';
import { chica, DibujoGrua, pie } from './dibujo';
import { Grua, GUARDA, sumar, type Guardado } from './grua';

export const CARGA = 'muelles:grua', DESCARGA = 'muelles:grua-descarga';
/** Segundos entre cosa y cosa que sale a una cinta, y cuántas puede haber juntas en cada una. */
const SUELTA = 0.25, EN_CINTA = 3, BANDA = 0.1;
/** Metros a los que se la ve moverse. */
const LEJOS = 60;

/** Lo que las máquinas piden para dejar y sacar cosas de un bloque ajeno. Si no están instaladas, la grúa anda igual a mano. */
interface Enchufe { meter(pos: Vec3, id: string, k: number): number; hay(pos: Vec3): string[]; sacar(pos: Vec3, id: string): void }
const maquinas = import.meta.glob<{ enchufes?: Map<string, Enchufe> }>('../maquinas/extension.ts', { eager: true });

/** Grúas que cargan y descargan botes solas. Las reglas están en `grua.ts`. */
export default {
  id: 'muelles',
  requiere: ['base', 'botes'],
  instalar(r) {
    const gruas = new Map<number, { g: Grua; dibujo: DibujoGrua; espera: number }>();
    let guardados: Guardado[] = [], version = -1, juego: Juego | null = null;
    const en = (pos: Vec3): Grua | undefined => { if (!juego) return undefined; if (juego.mundo.versionSueltos !== version) leer(juego); return gruas.get(juego.mundo.indice(...pos))?.g; };

    /** Busca las grúas de nuevo. Lo que había en una que ya no está queda en el piso. */
    const leer = (j: Juego) => {
      const m = j.mundo, carga = r.num(CARGA), descarga = r.num(DESCARGA);
      version = m.versionSueltos;
      for (const [i, x] of gruas) {
        const num = m.sueltos.get(i);
        if (num === carga || num === descarga) continue;
        gruas.delete(i);
        j.render.objetos.remove(x.dibujo.objeto);
        const [a, b, c] = x.g.centro;
        for (const [id, k] of Object.entries(x.g.todo)) j.caidos.soltar(r.num(id), k, [a, b, c], [Math.random() - 0.5, 2, Math.random() - 0.5]);
      }
      for (const [i, num] of m.sueltos) {
        if ((num !== carga && num !== descarga) || gruas.has(i)) continue;
        const pos = m.posicion(i), antes = guardados.find((g) => g.pos.join() === pos.join());
        const x = { g: new Grua(pos, num === descarga, Object.fromEntries(Object.entries(antes?.cosas ?? {}).filter(([id]) => r.existe(id)))), dibujo: new DibujoGrua(), espera: 0 };
        gruas.set(i, x);
        j.render.objetos.add(x.dibujo.objeto);
      }
      guardados = [];
    };

    /** Lo descargado sale por las cintas que tenga al lado, salvo las que vienen hacia ella. */
    const aLaCinta = (j: Juego, g: Grua): boolean => {
      const id = Object.keys(g.cosas)[0], [x, y, z] = g.pos;
      if (!id) return false;
      for (const [dx, dz] of RUMBOS) {
        const cinta = /^maquinas:cinta(?:-(\d))?$/.exec(r.bloques[j.mundo.get(x + dx, y, z + dz)]?.id ?? '');
        if (!cinta) continue;
        const [fx, fz] = RUMBOS[Number(cinta[1] ?? 0)]!;
        if (fx === -dx && fz === -dz) continue;
        const hay = [...j.caidos.lista].filter((c) => Math.floor(c.pos[0]) === x + dx && Math.floor(c.pos[2]) === z + dz && Math.abs(c.pos[1] - y) < 0.9).length;
        if (hay >= EN_CINTA) continue;
        j.caidos.soltar(r.num(id), 1, [x + dx + 0.5, y + BANDA, z + dz + 0.5], [0, 0, 0], 0.4);
        sumar(g.cosas, id, -1);
        return true;
      }
      return false;
    };

    const abrir = (j: Juego, g: Grua): void => {
      const nombre = (id: string) => r.def(r.num(id)).nombre, orden = (l: string[]) => l.sort((a, b) => nombre(a).localeCompare(nombre(b)));
      type Opcion = Dialogo['opciones'][number];
      const decir = (parrafos: string[], opciones: Opcion[]) => j.hablar({ nombre: 'Grúa', oficio: g.descarga ? 'Descarga botes' : 'Carga botes', color: g.descarga ? '#d98a3c' : '#5f9e54', parrafos, opciones });
      const fila = (id: string, k: number, saca: boolean, accion: () => void): Opcion => ({ texto: `${nombre(id)} × ${k}`, trato: saca ? { pide: [], da: [{ id, cantidad: k }] } : { pide: [{ id, cantidad: k }], da: [] }, accion });
      const c: Carga = g.cosas;
      const inicio = () => {
        const hay = cuanto(g.todo), b = g.bote;
        decir([
          g.descarga ? 'Vacía los botes que llegan y los manda de vuelta canal arriba. Lo que saca sale por una cinta al lado o una tolva abajo.' : 'Pasa al bote lo que le dejes vos, una cinta o una tolva. El bote sale lleno, o después de medio minuto sin nada nuevo.',
          `Guarda ${hay} de ${GUARDA}. ${b ? `Hay un bote con ${cuanto(b.carga)} cosas.` : 'No hay ningún bote cerca.'}`,
        ], [
          { texto: 'Listo' },
          { texto: g.descarga ? 'Que cargue botes' : 'Que descargue botes', accion: () => { g.cambiar(); j.ponerBloque(g.pos, g.descarga ? DESCARGA : CARGA); inicio(); } },
          ...(b ? [{ texto: 'Que salga el bote', accion: () => g.despachar() }] : []),
          ...(llevo(j).length && hay < GUARDA ? [{ texto: 'Dejar cosas', accion: dejar }] : []),
          ...orden(Object.keys(c)).map((id) => fila(id, c[id]!, true, () => { sacarDe(j, c, id); inicio(); })),
        ]);
      };
      const dejar = () => {
        const ids = orden(llevo(j)), libre = GUARDA - cuanto(g.todo);
        if (!ids.length || libre <= 0) return inicio();
        decir([`¿Qué dejás? Hay lugar para ${libre}.`], [{ texto: 'Volver', accion: inicio }, ...ids.map((id) => fila(id, Math.min(libre, j.inventario.cuentaDe(id)), false, () => { guardarEn(j, c, id, GUARDA - cuanto(g.todo)); dejar(); }))]);
      };
      inicio();
    };

    const comun = {
      arriba: '#a5764a', lado: '#6d4a2e', pisada: 'madera', dureza: 0.7, choca: true, giro: () => 0, miniatura: chica,
      alUsar(j: Juego, pos: Vec3) { const g = en(pos); if (!g || j.jugador.agachado) return false; abrir(j, g); return true; },
    } as const;
    r.bloque({ id: CARGA, nombre: 'Grúa de muelle', ...comun, modelo: () => pie(false), detalle: 'Al lado de un canal o una laguna, carga o descarga botes sola. Clic derecho para elegir. Se le pueden unir cintas y tolvas' });
    r.bloque({ id: DESCARGA, nombre: 'Grúa que descarga', ...comun, colocable: false, modelo: () => pie(true), suelta: { [CARGA]: 1 } });
    r.receta({ da: CARGA, cantidad: 1, pide: { 'base:tabla': 6, 'base:tronco': 3, 'base:pizarra': 4 } });
    r.ficha({ id: 'muelles:grua', capitulo: 'Viajes', nombre: 'Muelles', objeto: CARGA, detalle: 'Una grúa que carga al comienzo de un canal y otra que descarga al final hacen que un bote vaya y vuelva solo.', pista: 'Se arma con tablas, troncos y piedra.' });

    for (const { enchufes } of Object.values(maquinas)) {
      enchufes?.set(CARGA, { meter: (pos, id, k) => en(pos)?.meter(id, k) ?? 0, hay: () => [], sacar() {} });
      enchufes?.set(DESCARGA, { meter: () => 0, hay: (pos) => Object.keys(en(pos)?.cosas ?? {}), sacar(pos, id) { const g = en(pos); if (g) sumar(g.cosas, id, -1); } });
    }

    r.sistema({
      id: 'muelles',
      guardar: (): Guardado[] => [...gruas.values()].filter(({ g }) => cuanto(g.todo)).map(({ g }) => ({ pos: g.pos, cosas: g.todo })),
      cargar(_, d) { guardados = (d as Guardado[] | null) ?? []; },
      iniciar(j) {
        for (const { dibujo } of gruas.values()) j.render.objetos.remove(dibujo.objeto);
        gruas.clear();
        juego = j;
        leer(j);
      },
      actualizar(j, dt) {
        if (j.mundo.versionSueltos !== version) leer(j);
        const [px, , pz] = j.jugador.pos;
        for (const x of gruas.values()) {
          const { g } = x, antes = g.ciclo, d = Math.hypot(g.pos[0] - px, g.pos[2] - pz);
          g.actualizar(dt, flota);
          if (g.descarga && (x.espera -= dt) <= 0) x.espera = aLaCinta(j, g) ? SUELTA : 0.1;
          if (antes < 0.5 && g.ciclo >= 0.5 && d < 14) sonar({ tono: 150, hasta: 90, dura: 0.12, onda: 'triangle', volumen: 0.08 * (1 - d / 14) });
          x.dibujo.objeto.visible = d < Math.min(LEJOS, j.visibilidad);
          if (x.dibujo.objeto.visible) x.dibujo.actualizar(g);
        }
      },
    });
  },
} satisfies Paquete;
