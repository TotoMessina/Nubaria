import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Vec3 } from '../../motor/tipos';
import { Asiento } from '../muebles/asiento';
import { rumboFrente } from '../muebles/rumbos';
import { ACTIVIDADES, Actividad, type DefActividad } from './actividad';
import * as M from './modelos';
import { Panel } from './panel';
import { CON_HAMBRE, CON_SUENO, NECESIDADES, Necesidades, POR_PUNTO, type Cual } from './reglas';
import type { NecesidadesVivas } from './siesta';

const TINA = 'necesidades:tina', LAVAMANOS = 'necesidades:lavamanos', SILLON = 'necesidades:sillon', GUITARRA = 'necesidades:guitarra', TABLERO = 'necesidades:tablero';
/** Metros a los que alguien hace compañía. */
const CERCA = 7;
/** Una melodía que no se repite igual: grados de una escala pentatónica, y segundos por nota. */
const ESCALA = [196, 220, 262, 294, 330, 392, 440, 523, 587, 659], NOTA = 0.27;
/** Lo que despabila, además de comer. */
const DESPIERTA: Record<string, number> = { 'temperatura:mate': 12 };

interface Guardado { niveles: Partial<Record<Cual, number>>; visto: boolean; descanso?: number }

/** Lo que necesita quien juega para estar bien, el ánimo que le deja y los muebles para cuidarse. */
export default {
  id: 'necesidades',
  requiere: ['base'],
  instalar(r) {
    let n = new Necesidades(), guardada = false, visto = false, cargado = false, oyendo = false, panel: Panel | null = null, reloj = 0, cerca = false, nota = 0, grado = 4, compas = 0, espera = 0, quien: Juego | null = null;

    const hacer = (j: Juego, id: DefActividad['id'], pos: Vec3): boolean => {
      if (j.jugador.agachado || j.jugador.montura) return false;
      const def = ACTIVIDADES[id];
      if (def.baja && !Asiento.entra(j.mundo, pos)) { j.avisar('No hay lugar para meterse ahí.', 2000); return true; }
      j.jugador.montura = new Actividad(def, [...pos], j.mundo.get(...pos));
      nota = compas = 0;
      j.avisar(def.empieza, 3000);
      if (id === 'tina' || id === 'lavamanos') chapuzon(j, pos);
      return true;
    };
    const chapuzon = (j: Juego, [x, y, z]: Vec3) => {
      j.render.particulas.estallar([x, y + 0.4, z], { arriba: '#c9f1f5', lado: '#ffffff' }, 10);
      sonar({ tono: 700 + Math.random() * 300, hasta: 240, dura: 0.16, onda: 'sine', volumen: 0.05 });
    };

    const mueble = { pisada: 'madera', dureza: 0.5, arriba: '#b98a5a', lado: '#9a6f45' } as const satisfies Partial<DefBloque>;
    r.bloque({ id: TINA, nombre: 'Tina', ...mueble, modelo: M.tina, giro: () => 0, miniatura: M.chicos.tina, detalle: 'Clic derecho para bañarte: sube la higiene y relaja', alUsar: (j, p) => hacer(j, 'tina', p) });
    r.bloque({ id: LAVAMANOS, nombre: 'Lavamanos', ...mueble, arriba: '#ece4d3', lado: '#ece4d3', pisada: 'dura', choca: true, modelo: M.lavamanos, giro: rumboFrente, miniatura: M.chicos.lavamanos, detalle: 'Para lavarte rápido', alUsar: (j, p) => hacer(j, 'lavamanos', p) });
    r.bloque({ id: SILLON, nombre: 'Sillón', ...mueble, arriba: '#b5564a', lado: '#9c463c', pisada: 'blanda', modelo: M.sillon, giro: rumboFrente, miniatura: M.chicos.sillon, detalle: 'Sentate a descansar: recupera energía de a poco', alUsar: (j, p) => hacer(j, 'sillon', p) });
    r.bloque({ id: GUITARRA, nombre: 'Guitarra', ...mueble, choca: true, modelo: M.guitarra, giro: rumboFrente, miniatura: M.chicos.guitarra, detalle: 'Clic derecho para tocar. A quien esté cerca le gusta', alUsar: (j, p) => hacer(j, 'guitarra', p) });
    r.bloque({ id: TABLERO, nombre: 'Mesa de juegos', ...mueble, choca: true, modelo: M.tablero, giro: () => 0, miniatura: M.chicos.tablero, detalle: 'Una partida entretiene. Con alguien cerca, además hace compañía', alUsar: (j, p) => hacer(j, 'tablero', p) });
    r.recetaSiHay({ da: TINA, cantidad: 1, pide: { 'base:tabla': 5, 'maquinas:lingote-cobre': 2 } });
    r.receta({ da: LAVAMANOS, cantidad: 1, pide: { 'base:arcilla': 2, 'base:pizarra': 2 } });
    r.receta({ da: SILLON, cantidad: 1, pide: { 'base:tabla': 2, 'base:nubita': 5 } });
    r.receta({ da: GUITARRA, cantidad: 1, pide: { 'base:tronco': 1, 'base:tabla': 3, 'base:nubita': 1 } });
    r.receta({ da: TABLERO, cantidad: 1, pide: { 'base:tabla': 4, 'base:pizarra': 1, 'base:arcilla': 1 } });

    r.ficha({ id: 'necesidades:cuidarse', capitulo: 'Viajes', nombre: 'Estar bien', objeto: SILLON, detalle: 'Comer, dormir, divertirse, ver gente y bañarse. Con buen ánimo caminás y picás más rápido; con algo vacío, más lento. Nunca saca vida.', pista: 'Empieza por hacerte un sillón.' });

    const acompana = (j: Juego): boolean => { const [x, y, z] = j.jugador.pos; for (const q of j.interactuables) if (q.persona && !q.persona.ocupado) { const [a, b, c] = q.centro(); if (Math.hypot(a - x, b - y - 1, c - z) < CERCA) return true; } return false; };
    const aplicar = (j: Juego) => {
      j.jugador.animo = j.creativo ? 1 : n.ritmo * n.natural.rapido;
      j.jugador.conHambre = !j.creativo && n.niveles.hambre < CON_HAMBRE;
      // En una partida nueva aparece con la casa, o antes si algo ya va por la mitad.
      guardada = j.velado('necesidades') && NECESIDADES.every((x) => n.niveles[x.id] > 50);
      panel?.pintar(n, j.creativo || guardada);
    };
    const tocar = (j: Juego, a: Actividad, dt: number) => {
      const musico = (j.datos.necesidades as NecesidadesVivas).musico;
      if (musico) return musico(a, dt);
      if ((nota -= dt) <= 0) {
        // De a pasos cortos por la escala, con un bajo cada cuatro.
        nota = NOTA * (Math.random() < 0.18 ? 2 : 1);
        grado = Math.max(0, Math.min(ESCALA.length - 1, grado + Math.round((Math.random() - 0.5) * 4)));
        sonar({ tono: ESCALA[grado]!, dura: 0.55, onda: 'triangle', volumen: 0.09 });
        if (compas++ % 4 === 0) sonar({ tono: ESCALA[(compas >> 2) % 4]! / 2, dura: 0.9, onda: 'triangle', volumen: 0.08 });
        if (compas % 16 === 2) j.eventos.emitir('musica', { pos: a.mueble });
      }
    };

    r.sistema({
      id: 'necesidades',
      viaja: true,
      guardar: (): Guardado => ({ niveles: Object.fromEntries(Object.entries(n.niveles).map(([k, v]) => [k, Math.round(v * 10) / 10])), visto, ...(n.descanso ? { descanso: Math.round(n.descanso) } : {}) }),
      cargar(_, d) { const g = d as Partial<Guardado>; n = new Necesidades(g.niveles); n.descanso = Math.max(0, Number(g.descanso) || 0); visto = !!g.visto; cargado = true; },
      iniciar(j) {
        if (!cargado) { n = new Necesidades(); visto = false; }
        cargado = false;
        quien = j;
        reloj = 0; espera = visto ? 0 : 20;
        j.datos.necesidades = {
          siesta(juego, cama) { return !juego.creativo && n.niveles.energia < CON_SUENO && hacer(juego, 'siesta', cama); },
          get sucio() { return j.creativo ? 0 : Math.max(0, 1 - n.niveles.higiene / 20); },
          get animo() { return j.creativo ? 0 : n.animo / 50 - 1; },
          nivel: (cual) => n.niveles[cual],
          mimar(k) { for (const { id } of NECESIDADES) n.llenar(id, k); aplicar(j); },
          descansar(seg) { n.descanso = Math.max(n.descanso, seg); },
          get alivio() { return n.alivio; },
          natural(x) { n.natural = x; aplicar(j); },
        } satisfies NecesidadesVivas;
        if (typeof document !== 'undefined') panel ??= new Panel();
        aplicar(j);
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j, sumar = (cual: Cual, puntos: number, fuente?: string) => { n.llenar(cual, puntos, fuente); if (quien) aplicar(quien); };
        e.on('jugador:come', ({ puntos }) => { sumar('hambre', puntos * POR_PUNTO); });
        e.on('jugador:durmio', () => { n.dormir(); if (quien) aplicar(quien); });
        e.on('jugador:reaparece', () => { n.volver(); if (quien) aplicar(quien); });
        e.on('objeto:usar', ({ bloque }) => { const k = DESPIERTA[bloque.id]; if (k) sumar('energia', k); });
        e.on('necesidad', ({ cual, puntos, fuente }) => { if (NECESIDADES.some((x) => x.id === cual)) sumar(cual as Cual, puntos, fuente); });
        e.on('interactuable:usar', ({ quien: q }) => { if (q.gesto === 'acaricia') { sumar('compania', 8, 'mimo'); sumar('diversion', 5, 'mimo-juego'); } else if (q.persona) sumar('compania', 12, `charla:${q.persona.id}`); });
        e.on('criatura:vencida', () => sumar('diversion', 3));
        e.on('hazana', () => sumar('diversion', 15));
        e.on('experiencia', ({ puntos }) => sumar('diversion', Math.min(4, puntos * 0.4)));
      },
      actualizar(j, dt) {
        const u = j.jugador, a = u.montura;
        if (j.creativo) return aplicar(j);
        const mira = (reloj -= dt) <= 0;
        if (mira) { reloj = 0.5; cerca = acompana(j); }
        const corre = u.enSuelo && !a && Math.hypot(u.vel[0], u.vel[2]) > 6.2;
        const avisos = n.pasar(dt, { corre, pica: j.picado > 0, nada: !!u.mojado && !u.mojado.def.quema && u.mojado.hondo > 0.6, acompanado: cerca });
        // Planear y pasear sentado también entretiene, y una silla descansa.
        if (u.planeando) n.llenar('diversion', 0.7 * dt);
        if (a instanceof Asiento) n.llenar('energia', 0.9 * dt);
        if (a instanceof Actividad) {
          if (a.def.id === 'guitarra') tocar(j, a, dt);
          else if ((a.def.id === 'tina' || a.def.id === 'lavamanos') && Math.random() < dt * 0.9) chapuzon(j, a.mueble);
          if (a.contar()) j.eventos.emitir('logro', { que: 'usar', cosa: a.def.id });
          if (a.rendir(n, dt, cerca)) { a.dejar(u, j.mundo); j.avisar(a.def.termina, 2500); }
        }
        for (const { cual, vacia } of avisos) {
          j.avisar(vacia ? `${cual.vacia}: caminás y trabajás más lento. ${cual.baja.split('. ').slice(1).join('. ')}` : cual.baja, vacia ? 6500 : 5000);
          [440, 330].forEach((tono, i) => sonar({ tono, dura: 0.25, onda: 'triangle', volumen: 0.05, demora: i * 0.14 }));
        }
        if (espera > 0 && !guardada && (espera -= dt) <= 0) { if (j.aconsejar('Abajo a la izquierda ves cómo estás. Con buen ánimo rendís más; si algo se vacía, andás más lento.', 8000)) visto = true; else espera = 5; }
        if (mira || avisos.length) aplicar(j);
      },
    });
  },
} satisfies Paquete;
