import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { necesidadesDe } from '../necesidades/siesta';
import type { Puente } from '../pueblo/puente';
import { tratoDe } from '../trato/index';
import { Pantalla, type Vista } from './pantalla';
import { ALIVIO, alDia, anotar, avanzar, CAMBIAR, completo, deseo, ESTRELLAS_ETAPA, EXPERIENCIA_ETAPA, GUSTO, inventar, MONEDAS, nuevo, POR_DIA, progresar, REDONDO, sueno, SUENOS, textoDe, type Entorno, type Guardado, type Hecho, type Mundo } from './reglas';

const MONEDA = 'base:moneda';
/** Medios corazones de una comida bien llenadora, y lo que suma a todas las barras cumplir un deseo. */
const LLENADORA = 6, ALEGRIA = 5;
/** Experiencia por cada estrella de un deseo, y segundos entre un cartel y otro. */
const APRENDE = 5, ENTRE = 3.2;
/** Parte del día en que se pone el sol. */
const PUESTA = [0.44, 0.54] as const;
const MUEBLE = /^(muebles|necesidades):/;

/** Lo que quien juega tiene ganas de hacer hoy, y el sueño grande que persigue. */
export default {
  id: 'deseos',
  requiere: ['base', 'necesidades', 'trato'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, juego: Juego | null = null, antes = 0, reloj = 0, espera = 0, pantalla: Pantalla | null = null;
    /** Los carteles esperan: que no tapen lo que alguien acaba de decir. */
    let carteles: { texto: string; ms: number; notas: readonly number[] }[] = [], proximo = 0;
    const decir = (texto: string, notas: readonly number[] = [], ms = 4500) => { if (!carteles.length) proximo = Math.max(proximo, 1.8); carteles.push({ texto, ms, notas }); };
    const monedas = (j: Juego, k: number) => j.inventario.sumar(r.num(MONEDA), k);

    const entorno = (j: Juego): Entorno => ({ dia: g.dia, nivel: (c) => necesidadesDe(j)?.nivel(c) ?? 100, gente: tratoDe(j)?.gente() ?? [], nuevos: tratoDe(j)?.nuevos() ?? 0, sinAla: !j.jugador.alas, existe: (id) => r.existe(id) });
    const mundo = (j: Juego): Mundo => {
      const reino = (j.datos.pueblo as Puente | undefined)?.reino, gente = reino?.pueblos.flatMap((p) => p.gente) ?? [], t = tratoDe(j), otros = gente.filter((d) => !d.hijo);
      return {
        conocidos: t?.conocidos() ?? 0, amigos: (k) => (t?.amigos(k) ?? 0) + otros.filter((d) => d.amistad >= k * 20).length, vecinos: otros.length,
        cerca: Math.floor(Math.max(0, ...otros.map((d) => d.amistad)) / 20), pareja: (reino?.vida.pareja ?? null) !== null, hijos: gente.filter((d) => d.hijo).length,
      };
    };
    /** Lo que dejan para siempre los sueños cumplidos. */
    const premiar = (j: Juego) => {
      const n = necesidadesDe(j), t = tratoDe(j), hechos = SUENOS.filter((s) => completo(g, s));
      if (n) for (const s of SUENOS) if (s.alivia) { if (hechos.includes(s)) n.alivio[s.alivia] = ALIVIO; else delete n.alivio[s.alivia]; }
      if (t) t.simpatia = hechos.reduce((k, s) => k + (s.simpatia ?? 0), 0);
    };
    const amanecer = (j: Juego) => { g.hoy = inventar(entorno(j), POR_DIA, g.hoy.map((p) => ({ ...p, listo: true }))); g.redondo = false; j.eventos.emitir('contadores', undefined); };

    const hecho = (j: Juego, h: Hecho): void => {
      if (j.creativo) return;
      anotar(g.vida, h);
      // En una partida nueva esperan a que haya casa.
      if (j.velado('nota:deseos')) return;
      for (const p of g.hoy) {
        const van = Math.floor(p.van), listo = avanzar(p, h);
        if (Math.floor(p.van) !== van) j.eventos.emitir('contadores', undefined);
        if (!listo) continue;
        const { estrellas } = deseo(p.id)!;
        g.estrellas += estrellas;
        necesidadesDe(j)?.mimar(ALEGRIA * estrellas);
        j.eventos.emitir('experiencia', { puntos: APRENDE * estrellas });
        decir(`¡Deseo cumplido! ${textoDe(p)}. ${'★'.repeat(estrellas)}`, [523, 659, 784]);
        if (!g.redondo && g.hoy.length >= POR_DIA && g.hoy.every((x) => x.listo)) {
          g.redondo = true;
          g.estrellas += REDONDO;
          decir(`Un día redondo: cumpliste los ${POR_DIA} deseos. ${'★'.repeat(REDONDO)} de más.`, [523, 659, 784, 1047]);
        }
      }
    };
    const mirarSueno = (j: Juego): void => {
      const m = mundo(j);
      for (let p = progresar(g, m); p; p = progresar(g, m)) {
        g.estrellas += ESTRELLAS_ETAPA;
        monedas(j, MONEDAS[p.etapa]!);
        j.eventos.emitir('experiencia', { puntos: EXPERIENCIA_ETAPA });
        if (p.fin) {
          if (p.s.corazon) j.sumarCorazon();
          premiar(j);
          const [x, y, z] = j.jugador.pos;
          j.render.particulas.estallar([x - 0.5, y + 1.6, z - 0.5], { arriba: '#ffd45c', lado: '#ff8fa6' }, 60);
          decir(`¡Cumpliste tu sueño! ${p.s.nombre}. ${p.s.premio}. +${MONEDAS[p.etapa]} monedas.`, [392, 523, 659, 784, 1047, 1319], 9000);
        } else decir(`${p.s.nombre}: listo «${p.s.etapas[p.etapa]!.texto}». +${MONEDAS[p.etapa]} monedas. Ahora: ${p.s.etapas[p.etapa + 1]!.texto.toLowerCase()}.`, [523, 659, 880, 1047], 6500);
        j.eventos.emitir('contadores', undefined);
        j.guardar();
      }
    };

    r.nota({ id: 'deseos', renglones: (j) => {
      if (j.creativo) return [];
      const s = sueno(g.elegido), e = s && !completo(g, s) ? s.etapas[g.etapas[s.id] ?? 0]! : null;
      return [
        ...g.hoy.filter((p) => !p.listo).map((p) => { const { cuanto } = deseo(p.id)!; return { titulo: 'Deseo:', detalle: `${textoDe(p).replace(/^./, (c) => c.toLowerCase())}${cuanto > 1 ? ` (${Math.floor(p.van)} de ${cuanto})` : ''}`, listo: false }; }),
        ...(s && e ? [{ titulo: `${s.nombre}:`, detalle: `${e.texto.replace(/^./, (c) => c.toLowerCase())} (${Math.min(e.cuanto, e.mide(g.vida, mundo(j)))} de ${e.cuanto})`, listo: false }] : []),
      ];
    } });

    r.sistema({
      id: 'deseos',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = alDia(d as Partial<Guardado>); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j;
        antes = j.hora;
        carteles = [];
        reloj = 0;
        // Un ratito después de empezar, para no pisar los primeros avisos.
        espera = g.visto ? 0 : 32;
        j.sonador = true;
        premiar(j);
        if (typeof document !== 'undefined') pantalla ??= new Pantalla(j, {
          leer: (): Vista => ({ g, mundo: mundo(j), creativo: j.creativo }),
          cambiar(i) {
            if (g.estrellas < CAMBIAR || !g.hoy[i] || g.hoy[i]!.listo) return;
            const [otro] = inventar(entorno(j), 1, g.hoy);
            if (!otro) return;
            g.estrellas -= CAMBIAR;
            g.hoy[i] = otro;
            sonar({ tono: 520, hasta: 700, dura: 0.15, onda: 'triangle', volumen: 0.06 });
            j.eventos.emitir('contadores', undefined);
          },
          gusto() {
            if (g.estrellas < GUSTO) return;
            g.estrellas -= GUSTO;
            necesidadesDe(j)?.mimar(100);
            [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.07, demora: i * 0.08 }));
          },
          sonar(id) {
            if (!sueno(id)) return;
            g.elegido = id;
            [392, 523, 784].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.07, demora: i * 0.1 }));
            j.eventos.emitir('contadores', undefined);
            j.guardar();
          },
        });
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j, hizo = (h: Hecho) => { if (juego) hecho(juego, h); };
        e.on('logro', (h) => hizo(h));
        e.on('jugador:come', ({ puntos }) => hizo({ que: 'comer', ...(puntos >= LLENADORA ? { cosa: 'mucho' } : {}) }));
        e.on('jugador:durmio', () => hizo({ que: 'dormir' }));
        e.on('criatura:vencida', () => hizo({ que: 'vencer' }));
        e.on('interactuable:usar', ({ quien }) => { if (quien.gesto === 'acaricia') hizo({ que: 'mimo' }); });
        e.on('bloque:poner', ({ bloque }) => { hizo({ que: 'construir' }); if (MUEBLE.test(bloque.id)) hizo({ que: 'mueble', cosa: bloque.id }); });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) { g.dia++; if (!j.creativo) amanecer(j); }
        antes = j.hora;
        if (carteles.length && (proximo -= dt) <= 0) {
          const c = carteles.shift()!;
          proximo = ENTRE;
          j.avisar(c.texto, c.ms);
          c.notas.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
        }
        if (j.creativo) return;
        const u = j.jugador, [x, y, z] = u.pos.map(Math.floor) as [number, number, number];
        if (u.planeando) hecho(j, { que: 'planear', k: dt });
        if (u.mojado && !u.mojado.def.quema && u.mojado.hondo > 0.6) hecho(j, { que: 'nadar', k: dt });
        if ((reloj -= dt) > 0) return;
        reloj = 0.5;
        if (!j.dimension && j.hora > PUESTA[0] && j.hora < PUESTA[1] && j.mundo.dentro(x, y, z) && j.mundo.cielo[j.mundo.columna(x, z)]! < y) hecho(j, { que: 'atardecer', k: 0.5 });
        if (!g.hoy.length) amanecer(j);
        mirarSueno(j);
        if (espera > 0 && !j.velado('nota:deseos') && (espera -= 0.5) <= 0) { if (!j.calma.hay) espera = 5; else { g.visto = true; decir(`Cada día vas a tener ganas de hacer algo: lo ves arriba a la izquierda. Con ${j.entrada.mapa.nombre('deseos')} elegís además un sueño grande.`, [523, 784], 8000); } }
      },
    });
  },
} satisfies Paquete;
