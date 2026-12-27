import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { mandarA, type Hueco, type Ventana } from '../../motor/ventana';
import { rumboDe } from '../formas';
import type { Enchufe } from '../maquinas/extension';
import { casillas, Cofres, meter, ordenar, poner, sacar, type Cofre, type Guardado, type Tope } from './cofre';
import { abierto, cerrado, chico, Tapa } from './modelos';

export const COFRE = 'baules:cofre';
const idDe = (rumbo: number, abre = false): `baules:${string}` => (abre ? `baules:abierto-${rumbo}` : rumbo ? `baules:cofre-${rumbo}` : COFRE);
/** Por acá las cintas y las tolvas dejan y sacan cosas, si están las máquinas. */
const maquinas = import.meta.glob<{ enchufes?: Map<string, Enchufe> }>('../maquinas/extension.ts', { eager: true });

/** Cofres de madera para guardar cosas. Dos pegados forman uno grande. */
export default {
  id: 'baules',
  requiere: ['base', 'formas'],
  instalar(r) {
    let cofres = new Cofres(), guardado: Guardado[] | undefined, version = -1, juego: Juego | null = null;
    const formas = new Map<number, { rumbo: number; abre: boolean }>(), tapas = new Map<string, Tapa>();
    const tope: Tope = (id) => juego!.inventario.tope(r.num(id));

    const leer = (j: Juego) => {
      const m = j.mundo;
      if (version === m.versionSueltos) return;
      const hay: { pos: Vec3; rumbo: number }[] = [];
      for (const [i, n] of m.sueltos) { const f = formas.get(n); if (f) hay.push({ pos: m.posicion(i), rumbo: f.rumbo }); }
      version = m.versionSueltos;
      for (const c of cofres.leer(hay)) {
        quitarTapa(j, c.pos.join());
        for (const p of c.cosas) if (p) j.soltar(p[0], p[1], c.pos);
      }
    };
    const quitarTapa = (j: Juego, k: string) => { const t = tapas.get(k); if (!t) return; j.render.objetos.remove(t.objeto); t.liberar(); tapas.delete(k); };
    /** La tapa que se mueve es un dibujo aparte: mientras tanto, el bloque es la base sola. */
    const mover = (j: Juego, par: readonly Cofre[], dt: number) => {
      for (const c of cofres.todos.values()) {
        const k = c.pos.join(), abre = par.includes(c), t = tapas.get(k);
        if (!abre && !t) continue;
        if (!t) {
          const n = new Tapa(c.pos, r.def(j.mundo.get(...c.pos)).giro!(j.mundo, c.pos));
          tapas.set(k, n);
          j.render.objetos.add(n.objeto);
          j.ponerBloque(c.pos, idDe(c.rumbo, true));
          continue;
        }
        t.mover(abre ? 1 : 0, dt);
        if (!abre && !t.parte) { j.ponerBloque(c.pos, idDe(c.rumbo)); quitarTapa(j, k); sonar({ tono: 150, hasta: 85, dura: 0.12, onda: 'triangle', volumen: 0.12 }); }
      }
    };
    const abrir = (j: Juego, pos: Vec3): boolean => {
      leer(j);
      const k = pos.join(), par = () => cofres.par(k), vive = () => formas.has(j.mundo.get(...pos)) && par().length > 0;
      if (!vive()) return false;
      const v: Ventana = {
        titulo: par().length > 1 ? 'Cofre grande' : 'Cofre', vive, actualizar: (dt) => mover(j, par(), dt),
        huecos: () => casillas(par()).map((c): Hueco => ({ clase: 'guarda', num: c ? r.num(c[0]) : 0, k: c?.[1] ?? 0, que: 'Cofre' })),
        estado: () => { const l = casillas(par()), n = l.filter(Boolean).length; return n ? `Casillas ocupadas: ${n} de ${l.length}.` : 'Está vacío.'; },
        botones: () => {
          const l = casillas(par()), hay = new Set(l.flatMap((c) => (c ? [r.num(c[0])] : []))), inv = j.inventario;
          // La barra no se toca: ahí va lo que se está usando.
          const van = inv.casillas.flatMap((c, i) => (i >= 9 && c.num && hay.has(c.num) ? [i] : []));
          return [
            { texto: 'Guardar repetidos', puede: van.length > 0 && !inv.sinFin, hacer() { let n = 0; for (const i of van) if (mandarA(inv, v, i)) n++; if (n) sonar({ tono: 420, hasta: 560, dura: 0.1, onda: 'triangle', volumen: 0.08 }); } },
            { texto: 'Ordenar cofre', puede: hay.size > 0, hacer() { ordenar(par(), tope, (a, b) => r.num(a) - r.num(b)); } },
          ];
        },
        poner: (i, num, n) => (vive() ? poner(par(), i, r.def(num).id, n, tope) : 0),
        sacar: (i, n) => (vive() ? sacar(par(), i, n) : 0),
        recibir: (num, n) => (vive() ? meter(par(), r.def(num).id, n, tope) : 0),
      };
      sonar({ tono: 110, hasta: 240, dura: 0.22, onda: 'sawtooth', volumen: 0.035 });
      j.abrirVentana(v);
      return true;
    };

    const enchufe: Enchufe = {
      meter: (pos, id, k) => { if (juego) leer(juego); return meter(cofres.par(pos.join()), id, k, tope); },
      hay: (pos) => [...new Set(casillas(cofres.par(pos.join())).flatMap((c) => (c ? [c[0]] : [])))],
      sacar(pos, id) { const par = cofres.par(pos.join()); sacar(par, casillas(par).findIndex((c) => c?.[0] === id), 1); },
    };
    // Los cerrados primero: el que se fabrica es el que mira al frente.
    for (const abre of [false, true]) for (let k = 0; k < 4; k++) {
      const id = idDe(k, abre), primero = !abre && !k;
      r.bloque({
        id, nombre: 'Cofre de madera', arriba: '#a87443', lado: '#5b3b23', pisada: 'madera', dureza: 0.7, choca: true, modelo: abre ? abierto : cerrado, giro: () => (k * Math.PI) / 2, miniatura: chico,
        detalle: 'Guarda 27 montones de cosas. Dos pegados forman uno grande', alUsar(j, pos) { return !j.jugador.agachado && abrir(j, pos); },
        // Con el frente hacia quien lo pone.
        ...(primero ? { alColocar: (j) => r.num(idDe((rumboDe(j.jugador.yaw) + 2) % 4)) } : { colocable: false, suelta: { [COFRE]: 1 } }),
      });
      formas.set(r.num(id), { rumbo: k, abre });
      for (const { enchufes } of Object.values(maquinas)) enchufes?.set(id, enchufe);
    }
    r.receta({ da: COFRE, cantidad: 1, pide: { 'base:tronco': 4, 'base:tabla': 4 } });

    r.sistema({
      id: 'baules',
      guardar: () => cofres.guardar().filter((c) => c.con || c.cosas.some(Boolean)),
      cargar(_, d) { guardado = d as Guardado[]; },
      iniciar(j) {
        juego = j;
        for (const k of [...tapas.keys()]) quitarTapa(j, k);
        cofres = new Cofres(guardado, (id) => r.existe(id));
        guardado = undefined;
        // Si se cerró el juego con uno abierto.
        for (const [i, n] of [...j.mundo.sueltos]) { const f = formas.get(n); if (f?.abre) j.ponerBloque(j.mundo.posicion(i), idDe(f.rumbo)); }
        version = -1;
      },
      actualizar(j, dt) { leer(j); if (tapas.size) mover(j, [], dt); },
    });
  },
} satisfies Paquete;
