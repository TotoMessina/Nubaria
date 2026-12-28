import type { Juego } from '../../motor/juego';
import { rayo } from '../../motor/fisica';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { Bote, cuanto, flota, orilla, superficie, type Guardado } from './bote';
import { abrirCarga } from './carga';
import { DibujoBote, maqueta } from './dibujo';

export const BOTE = 'botes:bote';
/** Golpes para levantarlo, y segundos para que se olvide de los que recibió. */
const GOLPES = 3, OLVIDA = 4, ALCANCE = 5.5;
/** Más abajo que esto se lo tragó la bruma. */
const PERDIDO = 2;
interface Puesto { b: Bote; dibujo: DibujoBote; golpes: number; olvido: number; /** La última remada que se oyó. */ palada: number; blanco: Golpeable; piezas: Interactuable[] }

/** Botes a remo para las lagunas y los canales, con un cajón para llevar cosas. Las reglas están en `bote.ts`. */
export default {
  id: 'botes',
  // Sin `liquidos` no hay dónde usarlos, pero tampoco molestan.
  requiere: ['base'],
  instalar(r) {
    const botes = new Set<Puesto>();
    let guardados: Guardado[] = [];
    const lista = () => flota;

    const poner = (j: Juego, g: Pick<Guardado, 'pos' | 'rumbo'> & Partial<Guardado>): Bote => {
      const b = new Bote([...g.pos], g.rumbo, Object.fromEntries(Object.entries(g.carga ?? {}).filter(([id]) => r.existe(id))));
      b.otros = lista;
      b.vuelve = !!g.vuelve;
      flota.add(b);
      const p: Puesto = {
        b, dibujo: new DibujoBote(), golpes: 0, olvido: 0, palada: 0,
        blanco: {
          nombre: 'Bote', cosa: true,
          get radio() { return b.abordo ? 0 : 0.6; }, centro: () => b.punto(0, 0.1),
          alGolpear(j) {
            j.render.particulas.estallar(b.punto(0, 0.2).map((v, e) => (e === 1 ? v : v - 0.5)) as Vec3, { arriba: '#b98d5c', lado: '#5f4128' }, 8);
            p.olvido = OLVIDA;
            if (++p.golpes < GOLPES) return j.avisar(`Levantando el bote (${p.golpes} de ${GOLPES}).`, 1500);
            quitar(j, p, b.pos);
          },
        },
        piezas: [
          { get radio() { return b.abordo || j.jugador.montura ? 0 : 0.5; }, centro: () => b.punto(-0.4, 0.2), rotulo: 'Subir al bote', alUsar: () => {
            b.subir(j.jugador);
            const t = j.entrada.mapa;
            j.avisar(`${t.nombre('avanzar')}: remar hacia donde mirás. ${t.nombre('correr')}: más rápido. ${t.nombre('agacharse')}: bajarte.`, 6000);
            chapotear(0.1);
          } },
          { get radio() { return j.jugador.montura && !b.abordo ? 0 : 0.34; }, centro: () => b.punto(0.34, 0.18), rotulo: 'Carga del bote', alUsar: () => abrirCarga(j, b.carga) },
        ],
      };
      botes.add(p);
      j.render.objetos.add(p.dibujo.objeto);
      j.golpeables.add(p.blanco);
      for (const x of p.piezas) j.interactuables.add(x);
      return b;
    };
    /** Lo saca y deja el bote y su carga en el piso, en `donde`. */
    const quitar = (j: Juego, p: Puesto, donde: Vec3) => {
      botes.delete(p);
      flota.delete(p.b);
      if (j.jugador.montura === p.b) j.jugador.montura = null;
      j.render.objetos.remove(p.dibujo.objeto);
      j.golpeables.delete(p.blanco);
      for (const x of p.piezas) j.interactuables.delete(x);
      for (const [id, k] of [[BOTE, 1] as const, ...Object.entries(p.b.carga)]) j.caidos.soltar(r.num(id), k, [donde[0], donde[1] + 0.4, donde[2]], [(Math.random() - 0.5) * 1.5, 2.4, (Math.random() - 0.5) * 1.5]);
    };
    const chapotear = (volumen: number) => sonar({ tono: 380 + Math.random() * 120, hasta: 150, dura: 0.2, volumen });

    r.bloque({
      id: BOTE, nombre: 'Bote', utensilio: true, arriba: '#b98d5c', lado: '#5f4128', pisada: 'madera', miniatura: maqueta,
      detalle: 'Clic derecho sobre agua. Entra en los canales y lleva 300 cosas. A golpes se levanta',
      enMano(j) {
        const a = rayo(j.mundo, j.jugador.ojos, j.jugador.mirada, ALCANCE, false, true);
        if (j.jugador.montura) return false;
        const [x, y, z] = a?.pos ?? [0, 0, 0], agua = a && superficie(j.mundo, x + 0.5, y + 0.9, z + 0.5);
        if (!agua) { j.avisar('Va en el agua: una laguna o un canal lleno.', 2000); return false; }
        if ([...flota].some((b) => Math.hypot(b.pos[0] - x - 0.5, b.pos[1] - agua, b.pos[2] - z - 0.5) < 1.6)) { j.avisar('Ahí ya hay un bote.', 1800); return false; }
        const corre = j.mundo.cauces.get(j.mundo.indice(x, y, z))?.corre;
        poner(j, { pos: [x + 0.5, agua, z + 0.5], rumbo: corre && (corre[0] || corre[2]) ? Math.atan2(corre[0], -corre[2]) : j.jugador.yaw });
        chapotear(0.12);
        return true;
      },
    });
    r.receta({ da: BOTE, cantidad: 1, pide: { 'base:tabla': 5, 'base:tronco': 2 } });
    r.ficha({ id: 'botes:bote', capitulo: 'Viajes', nombre: 'Bote', objeto: BOTE, detalle: 'Cruza lagunas y entra en los canales. Vacío se queda donde lo dejes; cargado, baja con la corriente hasta una compuerta cerrada o el final del canal.', pista: 'Se arma con tablas y troncos.' });
    r.lugar({ id: 'botes', lista: () => [...botes].filter((p) => !p.b.abordo).map((p, i) => ({ id: `bote/${i}`, nombre: cuanto(p.b.carga) ? 'Tu bote, con carga' : 'Tu bote', pos: p.b.pos, signo: 'barco', color: '#e0b67a', propio: true })) });

    r.sistema({
      id: 'botes',
      guardar: (): Guardado[] => [...flota].map((b) => ({ pos: [...b.pos], rumbo: b.rumbo, abordo: b.abordo, carga: { ...b.carga }, ...(b.vuelve ? { vuelve: true } : {}) })),
      cargar(_, d) { guardados = (d as Guardado[] | null) ?? []; },
      iniciar(j) {
        for (const p of botes) j.render.objetos.remove(p.dibujo.objeto);
        botes.clear();
        flota.clear();
        for (const g of guardados) { const b = poner(j, g); if (g.abordo && j.salud.vida) b.subir(j.jugador); }
        guardados = [];
      },
      actualizar(j, dt) {
        for (const p of [...botes]) {
          const { b } = p, yo = j.jugador;
          if (b.abordo && yo.montura !== b) b.abordo = false;
          if (b.abordo && b.pideBajar) {
            b.pideBajar = b.abordo = false;
            b.vel.fill(0);
            yo.montura = null;
            yo.pos = orilla(j.mundo, b.pos, yo.yaw);
            yo.vel = [0, 0, 0];
            j.entrada.desfijar();
          }
          if (!b.abordo) b.esperar(j.mundo, dt);
          if (b.pos[1] < PERDIDO) { quitar(j, p, yo.pos); j.avisar('La bruma te devolvió el bote.', 3000); continue; }
          if (p.golpes && (p.olvido -= dt) <= 0) p.golpes = 0;
          p.dibujo.actualizar(b, dt);
          if (b.abordo && Math.floor(b.remada) !== p.palada) { p.palada = Math.floor(b.remada); chapotear(0.05); }
        }
      },
    });
  },
} satisfies Paquete;
