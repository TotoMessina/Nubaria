import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { aguas, BRUMA, calmar } from '../pesca/aguas';
import { alturaMarea, avanceNoche, avanzar, NOCHES, nueva, TOPE, type Agenda, type Noche } from './calendario';
import { DibujoNoches } from './dibujo';
import { Lluvia } from './estrellas';

export const LUCERO = 'noches:lucero';
/** Segundos entre un daño y otro dentro de la marea, y cuánto más rápido pican los peces en su noche. */
const AHOGO = 1.6, PRISA = 1.8;
/** En qué parte de la noche la marea deja lo que trajo, y en cuántas islas. */
const DEJA = 0.95, ISLAS = 5;
/** Sólo en islas a las que se puede ir a buscarlo. */
const A_MANO = 110;
/** Lo que puede traer; además, siempre un engranaje. */
const RESTOS: [id: string, min: number, max: number][] = [
  ['base:tabla', 4, 8], ['base:nubita', 3, 5], ['base:ladrillo', 4, 8], ['base:lampara', 1, 2], ['escarcha:hielo', 3, 5], ['hongos:espora', 2, 3], ['prisma:cristal', 2, 3], ['jardin:compota', 1, 1],
];
const TEXTOS: Record<Noche, { aviso: string; titulo: string; detalle: string }> = {
  estrellas: { aviso: 'El cielo está inquieto: esta noche llueven estrellas. Corré a buscarlas antes de que se apaguen.', titulo: 'Lluvia de estrellas:', detalle: 'llegá a las que caen antes de que se apaguen' },
  marea: { aviso: 'La bruma crece: esta noche sube la marea. Quedate en una isla alta, bajo techo o al lado de una lámpara.', titulo: 'Marea de bruma:', detalle: 'altura, techo o una lámpara cerca' },
  peces: { aviso: 'Algo brilla abajo: esta noche suben peces que no se ven nunca. Buena noche para pescar.', titulo: 'Noche de pesca:', detalle: 'pican más rápido, y hay peces que sólo salen hoy' },
};

/** Cada tanto, una noche distinta. Se anuncia al atardecer y termina al amanecer. */
export default {
  id: 'noches',
  requiere: ['base'],
  instalar(r) {
    const lluvia = new Lluvia();
    let agenda: Agenda = nueva(), cargada = false, dibujo = new DibujoNoches(), seg = 0, ahogo = 0, sabe = false;

    r.bloque({ id: LUCERO, nombre: 'Estrella caída', pisada: 'cristal', arriba: '#bfe0ff', lado: '#a9cffa', textura: 'farol', dureza: 0.4, brillo: 1, luz: { color: [0.55, 0.75, 1], radio: 14 }, detalle: 'Ponela donde quieras: alumbra más lejos que una lámpara' });
    r.nota({ id: 'noches', renglones: (j) => (agenda.actual && avanceNoche(j.hora) !== null && !(agenda.actual === 'marea' && aguas.trato === 'dormir') ? [{ ...TEXTOS[agenda.actual], ...(agenda.actual === 'marea' && aguas.trato ? { titulo: 'La bruma de visita:', detalle: 'no lastima, y a la mañana deja cosas en las islas bajas' } : {}), listo: false }] : []) });

    /** Un punto del piso, a esa distancia de quien juega y a una altura parecida. */
    const cerca = (j: Juego): Vec3 | null => {
      const [px, py, pz] = j.jugador.pos;
      for (let k = 0; k < 14; k++) {
        const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 20, x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d), y = j.mundo.cima(x, z);
        if (y >= 0 && Math.abs(y - py) < 9) return [x + 0.5, y + 1, z + 0.5];
      }
      return null;
    };
    /** Al bajar, la marea deja cosas en las islas que tapó. */
    const dejar = (j: Juego) => {
      const hay = RESTOS.filter(([id]) => r.existe(id));
      let islas = 0;
      const [px, , pz] = j.jugador.pos;
      for (const i of j.islas.slice(1).filter((I) => Math.hypot(I.x - px, I.z - pz) < A_MANO).sort(() => Math.random() - 0.5)) {
        if (islas >= ISLAS) break;
        let dejo = false;
        const cosas = [hay[Math.floor(Math.random() * hay.length)]!, hay[Math.floor(Math.random() * hay.length)]!];
        if (!islas && r.existe('cofres:engranaje')) cosas.push(['cofres:engranaje', 1, 1]);
        for (const [id, min, max] of cosas) for (let k = 0; k < 12; k++) {
          const a = Math.random() * Math.PI * 2, d = Math.random() * i.r * 0.7, x = Math.floor(i.x + Math.cos(a) * d), z = Math.floor(i.z + Math.sin(a) * d), y = j.mundo.cima(x, z);
          // Sólo donde llegó la bruma: se mira cada punto, porque un árbol o una ruina no hacen alta a la isla.
          if (y < 0 || y + 1 >= TOPE) continue;
          j.caidos.soltar(r.num(id), min + Math.floor(Math.random() * (max - min + 1)), [x + 0.5, y + 1.2, z + 0.5]);
          dejo = true;
          break;
        }
        if (dejo) islas++;
      }
      if (islas) j.avisar('La marea se retira, y algo dejó en las islas bajas.', 5000);
    };
    /** ¿La marea le llega y no tiene techo ni luz? */
    const tapado = (j: Juego, nivel: number): boolean => {
      const [x, y, z] = j.jugador.pos;
      return y + 0.9 < nivel && j.mundo.cima(Math.floor(x), Math.floor(z)) < y && !j.mundo.luzFuerte(j.jugador.pos);
    };

    r.sistema({
      id: 'noches',
      guardar: () => agenda,
      viaja: true,
      cargar(_, d) { agenda = { ...nueva(), ...(d as Partial<Agenda>) }; cargada = true; },
      iniciar(j) {
        if (!cargada) agenda = nueva();
        cargada = false;
        lluvia.vaciar(); calmar();
        seg = ahogo = 0; sabe = false;
        dibujo = new DibujoNoches();
        j.render.objetos.add(dibujo.objeto);
      },
      actualizar(j, dt) {
        seg += dt;
        // Con las noches en calma no hay marea: es lo que se pidió.
        const posibles = NOCHES.filter((n) => (n === 'marea' ? !j.nocheEnCalma && aguas.trato !== 'dormir' : n !== 'peces' || r.existe('pesca:cana')));
        const antes = agenda.actual;
        if (avanzar(agenda, j.hora, posibles, Math.random)) {
          sabe = false;
          j.avisar(agenda.actual === 'marea' && aguas.trato ? 'La bruma sube de visita esta noche. No lastima, y a la mañana deja cosas en las islas bajas.' : TEXTOS[agenda.actual!].aviso, 8000);
          [392, 587, 880, 784].forEach((tono, i) => sonar({ tono, dura: 0.9, volumen: 0.06, demora: i * 0.22 }));
        }
        if (antes !== agenda.actual) j.eventos.emitir('contadores', undefined);
        const t = avanceNoche(j.hora), hoy = t === null ? null : agenda.actual, p = j.jugador.pos;

        const marea = hoy === 'marea' && !j.nocheEnCalma && aguas.trato !== 'dormir' ? alturaMarea(j.hora) : BRUMA;
        aguas.nivel = marea;
        aguas.evento = hoy;
        aguas.prisa = hoy === 'peces' ? PRISA : 1;
        if (hoy === 'marea' && t! > DEJA && !agenda.dejado) { agenda.dejado = true; dejar(j); }
        if (marea > BRUMA && !aguas.trato && tapado(j, marea)) {
          if (!sabe) { sabe = true; j.avisar('La marea de bruma te cubre. Subí, buscá un techo o poné una lámpara.', 4500); }
          if ((ahogo += dt) > AHOGO) { ahogo = 0; j.herir(1, 'La marea de bruma te cubrió.', { siempre: true }); }
        } else ahogo = 0;

        for (const { tipo, estrella: e } of lluvia.actualizar(p, agenda.caidas, hoy === 'estrellas' && t! < 0.93, () => cerca(j), dt)) {
          const lejos = Math.hypot(e.pos[0] - p[0], e.pos[2] - p[2]), v = 1 / (1 + lejos * 0.06), chispas = (n: number) => j.render.particulas.estallar([e.pos[0] - 0.5, e.pos[1], e.pos[2] - 0.5], e.grande ? { arriba: '#9fd0ff', lado: '#ffffff' } : { arriba: '#ffe9b0', lado: '#ffffff' }, n);
          if (tipo === 'cae') {
            agenda.caidas++;
            sonar({ tono: e.grande ? 1200 : 1800, hasta: 300, dura: 1.7, volumen: 0.07 * v });
            if (e.grande) j.avisar('¡Cae una estrella azul! Es de las que no se apagan, si llegás a tiempo.', 4000);
          } else if (tipo === 'toca') { chispas(e.grande ? 50 : 24); sonar({ tono: 160, hasta: 60, dura: 0.4, onda: 'triangle', volumen: 0.16 * v }); }
          else if (tipo === 'junta') {
            chispas(16);
            // Se junta en el piso, como todo: sale un objeto de cada una.
            j.caidos.soltar(r.num('base:esquirla'), e.grande ? 3 : 1, [e.pos[0], e.pos[1] + 0.4, e.pos[2]], [0, 2, 0], 0.2);
            if (e.grande) { j.caidos.soltar(r.num(LUCERO), 1, [e.pos[0], e.pos[1] + 0.4, e.pos[2]], [0.6, 2.6, 0], 0.3); j.avisar('Una estrella caída. Ponela donde quieras: alumbra más que ninguna lámpara.', 4500); }
            [784, 1047, 1319].forEach((tono, i) => sonar({ tono, dura: 0.3, volumen: 0.07, demora: i * 0.07 }));
          }
        }
        dibujo.actualizar({ vivas: lluvia.vivas, lluvia: hoy === 'estrellas', marea, peces: hoy === 'peces' }, j.jugador.ojos, seg);
      },
    });
  },
} satisfies Paquete;
