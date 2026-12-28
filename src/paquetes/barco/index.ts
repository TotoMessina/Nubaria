import type { Juego } from '../../motor/juego';
import { crearFondo, sonar } from '../../motor/sonido';
import { DESDE, HASTA } from '../../motor/mundo';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { ENGRANAJE } from '../cofres/botin';
import { DibujoBarco, maqueta } from './dibujo';
import { AFUERA, APURO, hueco, Nave, orilla } from './nave';

export const BARCO = 'barco:barco';
/** Golpes para desarmarlo, y segundos para que se olvide de los que recibió. */
const GOLPES = 3, OLVIDA = 4;
interface Datos { pos: Vec3; rumbo: number; abordo: boolean }

/** Un barco que vuela entre las islas. Hay uno solo por mundo. */
export default {
  id: 'barco',
  requiere: ['base', 'cofres'],
  instalar(r) {
    let nave: Nave | null = null, dibujo: DibujoBarco | null = null, guardado: Datos | null = null, golpes = 0, olvido = 0, oyendo = false, avisado = false;
    const viento = crearFondo('bandpass');

    const blanco: Golpeable = {
      nombre: 'Barco volador',
      cosa: true, get radio() { return nave && !nave.abordo ? 1.1 : 0; }, centro: () => nave!.centro,
      alGolpear(j) {
        const n = nave!, [x, y, z] = n.centro;
        j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#8a5f3a', lado: '#5b3b23' }, 10);
        olvido = OLVIDA;
        if (++golpes < GOLPES) return j.avisar(`Desarmando el barco (${golpes} de ${GOLPES}).`, 1500);
        quitar(j);
        j.caidos.soltar(r.num(BARCO), 1, [x, y, z], [0, 2, 0], 0.3);
      },
    };
    const charla: Interactuable = {
      // A bordo hay que mirar la cubierta: así se puede pescar y colocar bloques desde arriba.
      get radio() { return !nave ? 0 : nave.abordo ? 0.5 : 1.25; },
      centro: () => { const n = nave!; if (!n.abordo) return n.centro; const [x, y, z] = n.puesto; return [x, y, z]; },
      get rotulo() { return nave?.abordo ? 'Bajarte del barco' : 'Subir al barco'; },
      alUsar(j) {
        const n = nave!;
        if (n.abordo) return bajar(j);
        if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 1800);
        n.subir(j.jugador);
        const t = j.entrada.mapa;
        j.avisar(`${t.nombre('avanzar')}: hacia donde mirás. ${t.nombre('saltar')}: subir. ${t.nombre('agacharse')}: bajar, y posado, bajarte. ${t.nombre('correr')}: más rápido.`, 8000);
        sonar({ tono: 180, hasta: 260, dura: 0.3, onda: 'triangle', volumen: 0.09 });
      },
    };
    const poner = (j: Juego, pos: Vec3, rumbo: number): Nave => {
      nave = new Nave([...pos], rumbo);
      dibujo = new DibujoBarco();
      golpes = 0;
      j.render.objetos.add(dibujo.objeto);
      j.golpeables.add(blanco);
      j.interactuables.add(charla);
      return nave;
    };
    const quitar = (j: Juego) => {
      if (dibujo) { j.render.objetos.remove(dibujo.objeto); dibujo.liberar(); }
      j.golpeables.delete(blanco);
      j.interactuables.delete(charla);
      nave = dibujo = null;
    };
    const bajar = (j: Juego) => {
      const n = nave!, p = orilla(j.mundo, n.pos);
      n.pideBajar = false;
      if (!p) return j.avisar('Acercate a una isla para bajarte.', 2000);
      n.abordo = false;
      n.vel.fill(0);
      j.jugador.montura = null;
      j.jugador.pos = p;
      j.jugador.vel = [0, 0, 0];
      j.entrada.desfijar();
    };

    r.bloque({
      id: BARCO, nombre: 'Barco volador', arriba: '#b98a55', lado: '#5b3b23', detalle: 'Clic derecho hacia un lugar abierto. A golpes se vuelve a guardar', miniatura: maqueta,
      enMano(j) {
        if (nave) { j.avisar('Ya tenés un barco en este mundo.', 2000); return false; }
        if (j.jugador.montura) return false;
        const p = hueco(j.mundo, j.jugador.pos, j.jugador.yaw, Math.PI * 0.9);
        if (!p) { j.avisar('Acá no entra. Buscá un lugar abierto.', 2000); return false; }
        poner(j, p, j.jugador.yaw + Math.PI / 2);
        j.render.particulas.estallar([p[0] - 0.5, p[1], p[2] - 0.5], { arriba: '#e9dfc6', lado: '#b98a55' }, 40);
        [262, 330, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));
        return true;
      },
    });
    r.recetaSiHay({ da: BARCO, cantidad: 1, pide: { [ENGRANAJE]: 4, 'base:tronco': 2, 'base:nubita': 2, 'horizonte:oro': 1 } });

    r.lugar({ id: 'barco', lista: () => (nave && !nave.abordo ? [{ id: 'barco', nombre: 'Tu barco', pos: nave.pos, signo: 'barco', color: '#9fd8ff', propio: true }] : []) });
    r.sistema({
      id: 'barco',
      guardar: (): Datos | null => nave && { pos: [...nave.pos], rumbo: nave.rumbo, abordo: nave.abordo },
      cargar(_, d) { guardado = d as Datos | null; },
      // Hay uno solo, y va con quien juega aunque no esté a bordo: si no, se perdería.
      viaja(d, _, [x, y, z]) { const n = d as Datos | null; return n && { ...n, pos: n.abordo ? [x, y, z] : [x + 2, y + 4, z + 2] }; },
      iniciar(j) {
        nave = dibujo = null; avisado = false;
        if (guardado) { const n = poner(j, guardado.pos, guardado.rumbo); if (guardado.abordo && j.salud.vida) n.subir(j.jugador); }
        guardado = null;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('estado', (e) => { if (e !== 'juego') viento(0, 400); });
        // Si se cayó navegando, el barco no queda perdido en el aire.
        j.eventos.on('jugador:reaparece', () => {
          if (!nave?.abordo) return;
          nave.abordo = false;
          nave.vel.fill(0);
          const p = hueco(j.mundo, j.jugador.pos, j.jugador.yaw);
          if (p) { nave.pos.splice(0, 3, ...p); j.avisar('El barco volvió con vos.', 3000); }
        });
      },
      actualizar(j, dt) {
        const n = nave;
        if (!n) { viento(0, 400); return; }
        if (n.abordo && n.pideBajar) bajar(j);
        if (!n.abordo) n.esperar(j.mundo, dt);
        // Se avisa una vez por visita al final del archipiélago.
        const [nx, , nz] = n.pos;
        if (Math.max(DESDE - nx, nx - HASTA, DESDE - nz, nz - HASTA) < AFUERA - 10) avisado = false;
        if (n.abordo && n.salida && !avisado) { avisado = true; j.eventos.emitir('borde', { hacia: n.salida }); return; }
        if (golpes && (olvido -= dt) <= 0) golpes = 0;
        if (n.choque) {
          sonar({ tono: 130, hasta: 50, dura: 0.3, onda: 'triangle', volumen: 0.13 });
          if (n.abordo) j.render.cuerpo.golpear(n.choque);
          n.choque = 0;
        }
        const v = Math.hypot(...n.vel);
        viento(n.abordo ? 0.02 + (v / APURO) * 0.1 : 0, 350 + v * 45);
        dibujo!.actualizar(n, dt, j.esNoche);
      },
    });
  },
} satisfies Paquete;
