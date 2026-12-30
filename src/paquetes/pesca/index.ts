import { sonar } from '../../motor/sonido';
import { camaraDe } from '../camara/viva';
import type { Paquete } from '../../motor/tipos';
import { comer } from '../jardin/plantas';
import { aguas } from './aguas';
import { BRUMINA, COMETA, cuantos, elegir, FAROLITO, LUNA, MANTA, type Captura } from './captura';
import { DibujoPesca } from './dibujo';
import { Linea, type Suceso } from './linea';
import { cometa, luna } from './especiales';
import { brumina, cana, farolito, guiso, manta } from './modelos';

export const CANA = 'pesca:cana', GUISO = 'pesca:guiso';
/** Cuánto más rápido pican con lluvia fuerte. */
const LLUVIA = 0.8;
interface Datos { capturas: number; sinTesoro: number; sacadas: string[] }

/** Se tira la línea a la bruma desde un borde, se espera el pique y se recoge sin que se corte. */
export default {
  id: 'pesca',
  requiere: ['base', 'jardin'],
  instalar(r) {
    const linea = new Linea();
    let dibujo = new DibujoPesca(), trae: Captura | null = null, datos: Datos, cargado: Datos | null = null;
    /** El botón ya venía apretado: mantenerlo no vuelve a tirar. */
    let apretado = false, oyendo = false;

    r.bloque({
      id: CANA, nombre: 'Caña de pescar', arriba: '#c79a5e', lado: '#a98f70', detalle: 'Clic derecho desde un borde: tira la línea a la bruma',
      herramienta: { gesto: 'estocada', modelo: cana },
      // Nunca se gasta: por eso siempre devuelve false.
      enMano(j) {
        if (apretado) return false;
        if (linea.estado === 'libre') {
          if (linea.lanzar(j.mundo, j.jugador.ojos, j.jugador.mirada)) sonar({ tono: 900, hasta: 260, dura: 0.35, volumen: 0.07 });
          else j.avisar('Tirá la línea hacia el vacío, parado en el borde.', 2200);
        } else if (linea.tiron(() => (trae = elegir(r, j.esNoche, datos.sinTesoro + aguas.suerte, new Set(datos.sacadas), Math.random, aguas.evento)).fuerza)) {
          sonar({ tono: 300, hasta: 720, dura: 0.16, onda: 'triangle', volumen: 0.11 });
          if (!datos.capturas) j.avisar('¡Enganchó! Mantené el clic derecho para recoger y soltalo cuando tire: si se llena el anillo del centro, se corta.', 8000);
        }
        return false;
      },
    });
    r.receta({ da: CANA, cantidad: 1, pide: { 'base:tronco': 2, 'base:fronda': 3, 'base:nubita': 1 } });

    r.bloque({ id: BRUMINA, nombre: 'Sardina', arriba: '#7fa3c9', lado: '#eef3f7', detalle: 'Se come: cura un corazón', miniatura: brumina, enMano: (j) => comer(j, 2) });
    r.bloque({ id: FAROLITO, nombre: 'Pez linterna', arriba: '#ffe08a', lado: '#4a4478', detalle: 'Se come: cura dos corazones. También sirve para hacer lámparas', miniatura: farolito, enMano: (j) => comer(j, 4) });
    r.bloque({ id: MANTA, nombre: 'Mantarraya', arriba: '#3f6f7d', lado: '#f1ead8', detalle: 'Se come: cura tres corazones', miniatura: manta, enMano: (j) => comer(j, 6) });
    r.bloque({
      id: COMETA, nombre: 'Pez volador', arriba: '#9fd0ff', lado: '#ffe9b0', detalle: 'Se come: cura dos corazones y te lanza hacia arriba', miniatura: cometa,
      enMano(j) {
        j.curar(4);
        j.jugador.empujar([0, 20, 0]);
        const [x, y, z] = j.jugador.pos;
        j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#9fd0ff', lado: '#ffe9b0' }, 40);
        sonar({ tono: 300, hasta: 1400, dura: 0.5, volumen: 0.1 });
        return true;
      },
    });
    r.bloque({ id: LUNA, nombre: 'Pez luna', arriba: '#e9e4ff', lado: '#c8b4ff', detalle: 'Se come: cura cinco corazones', miniatura: luna, enMano: (j) => comer(j, 10) });
    r.bloque({ id: GUISO, nombre: 'Guiso de pescado', arriba: '#e0a25a', lado: '#8a5a44', detalle: 'Se come: cura cuatro corazones', miniatura: guiso, enMano: (j) => comer(j, 8) });
    r.receta({ da: GUISO, cantidad: 1, pide: { [BRUMINA]: 2, 'jardin:baya': 1 } });
    r.receta({ da: 'base:lampara', cantidad: 2, pide: { [FAROLITO]: 1, 'base:pizarra': 1 } });

    r.ficha(...([
      [BRUMINA, 'Es el más común de la bruma.', 'Hacé una caña y tirá la línea desde un borde.'],
      [FAROLITO, 'Sólo pica de noche. Sirve para hacer lámparas.', 'Pescá de noche.'],
      [MANTA, 'Rara y muy fuerte: aflojá cuando tira.', 'Es rara. Seguí pescando, de día o de noche.'],
      [COMETA, 'Sale en la noche de los peces. Al comerlo te lanza hacia arriba.', 'Hay una noche en que los peces saltan: pescá esa noche.'],
      [LUNA, 'El más raro de la noche de los peces.', 'Hay una noche en que los peces saltan. Este es el más difícil.'],
    ] as const).map(([id, detalle, pista]) => ({ id: `pez:${id}`, capitulo: 'Peces', nombre: r.def(r.num(id)).nombre, objeto: id, detalle: `${detalle} ${r.def(r.num(id)).detalle}.`, pista })));
    r.sistema({
      id: 'pesca',
      guardar: () => datos,
      viaja: true,
      cargar(_, d) { cargado = d as Datos; },
      iniciar(j) {
        datos = cargado ?? { capturas: 0, sinTesoro: 0, sacadas: [] };
        cargado = trae = null;
        linea.reiniciar();
        dibujo = new DibujoPesca();
        j.render.objetos.add(dibujo.objeto);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => linea.volver());
      },
      actualizar(j, dt) {
        const p = j.jugador, lleva = j.inventario.actual === r.num(CANA) && j.inventario.cuenta(j.inventario.actual) > 0, luchaba = linea.estado === 'lucha';
        if (!lleva) linea.volver();
        linea.nivel = aguas.nivel;
        const s = linea.actualizar(j.mundo, p.ojos, j.entrada.coloca, (1 + j.lluvia * LLUVIA) * aguas.prisa * aguas.atraccion * j.dotes.pesca, dt);
        apretado = j.entrada.coloca;
        const avisos: Partial<Record<Suceso, () => void>> = {
          cae() {
            sonar({ tono: 420, hasta: 130, dura: 0.25, volumen: 0.08 });
            if (!datos.capturas) j.avisar('Esperá. Cuando el corcho se hunda y salte el signo, hacé clic derecho.', 6000);
          },
          toca() { dibujo.agitar(1); sonar({ tono: 520, hasta: 400, dura: 0.07, volumen: 0.05 }); },
          pica() { [0, 0.13].forEach((demora) => sonar({ tono: 980, hasta: 1240, dura: 0.12, onda: 'triangle', volumen: 0.13, demora })); },
          escapa() { j.avisar('Se escapó.', 1500); sonar({ tono: 400, hasta: 220, dura: 0.2, volumen: 0.06 }); },
          tironea() { sonar({ tono: 170, hasta: 110, dura: 0.25, onda: 'sawtooth', volumen: 0.06 }); },
          corta() { j.avisar('Se cortó la línea. Soltá el clic cuando tire.', 2600); sonar({ tono: 1500, hasta: 200, dura: 0.14, onda: 'square', volumen: 0.07 }); },
          erra() { j.avisar('La línea se enganchó. Acercate más al borde.', 2200); },
          lejos() { j.avisar('La línea no da para tanto.', 1800); },
          saca() {
            const c = trae!, k = cuantos(c), [x, y, z] = p.ojos, d = p.mirada, b = r.def(r.num(c.id));
            // Salta hacia quien pesca, para que caiga en tierra.
            j.caidos.soltar(b.num, k, [x + d[0] * 0.6, y - 0.2, z + d[2] * 0.6], [-d[0] * 1.5, 2.5, -d[2] * 1.5], 0.7);
            j.render.particulas.estallar([x + d[0] - 0.5, y - 0.8, z + d[2] - 0.5], b, 14);
            datos.capturas++;
            j.eventos.emitir('experiencia', { puntos: c.clase === 'tesoro' ? 8 : 3 });
            j.eventos.emitir('logro', { que: 'pescar', cosa: c.id });
            datos.sinTesoro = c.clase === 'tesoro' ? 0 : datos.sinTesoro + 1;
            if (c.unica) datos.sacadas.push(c.id);
            j.avisar(`${c.clase === 'tesoro' ? '¡Un tesoro! ' : ''}${b.nombre}${k > 1 ? ` ×${k}` : ''}`, 2600);
            (c.clase === 'tesoro' ? [523, 659, 784, 1047] : [523, 784]).forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));
          },
        };
        if (s) avisos[s]?.();
        if (linea.estado !== 'lucha') trae = null;
        // El anillo de la mira muestra la tensión. Picando no se toca: es el avance del bloque.
        if (!j.entrada.pica && (luchaba || linea.estado === 'lucha')) j.picado = linea.tension;
        dibujo.actualizar(linea, trae, j.render.camara, j.esNoche, dt, camaraDe(j)?.punta());
      },
    });
  },
} satisfies Paquete;
