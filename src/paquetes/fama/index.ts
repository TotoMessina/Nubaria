import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete } from '../../motor/tipos';
import type { PropiedadesVivas } from '../propiedades/catalogo';
import { llamar } from '../personaje/rasgos';
import { ropaDe } from '../ropa/viva';
import { heroeDe } from '../heroe/reglas';
import { tratoDe, type TratoVivo } from '../trato/index';
import { CAE_BIEN, extraCon, NIVELES, nivelDe, nuevo, precioCon, resumen, saludo, SALUDAN, sumar, type FamaViva, type Guardado, type Por } from './reglas';

/** Lo de todos los días que hace conocida a una persona. Lo que no está no suma. */
const LOGROS: Readonly<Record<string, readonly [por: Por, puntos: number]>> = { casa: ['casa', 10], visita: ['casa', 2], faro: ['faro', 8], cueva: ['aventura', 4], cofre: ['aventura', 1], publico: ['musica', 1], conocer: ['gente', 1], atender: ['gente', 1], local: ['gente', 6] };
const MISION = 4, HAZANA = 6;
/** Metros a los que saludan, segundos entre un saludo y otro, y autógrafos que suman por día. */
const CERCA = 4.5, ENTRE = 14;
/** Lo que vale de entrada lo que ya se había hecho antes de que hubiera fama. */
const POR_TRABAJO = 3;

/** Cuánto te conocen: sube con lo que hacés, tenés y vestís, y cambia cómo te tratan. */
export default {
  id: 'fama',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, juego: Juego | null = null, antes = 0, reloj = 0, espera = 0, festejo = 0, recien = false, trato: TratoVivo | undefined;
    const saludaron = new Set<string>(), firmo = new Set<string>();
    const puntos = () => g.puntos + (juego ? ropaDe(juego)?.estilo ?? 0 : 0), nivel = () => nivelDe(puntos());
    const dar = (por: Por, n: number, unica?: string): void => { if (!juego || juego.creativo) return; if (sumar(g, por, n, unica)) mirar(); };
    /** Cada nivel se festeja una sola vez, aunque después se cambie de ropa. */
    const mirar = (): void => {
      if (nivel() > g.mejor && festejo <= 0) festejo = 6;
    };
    const festejar = (j: Juego): void => {
      const n = nivel();
      if (n <= g.mejor) return;
      g.mejor = n;
      j.avisar(`Tu fama creció: ahora sos ${NIVELES[n]!.nombre.toLowerCase()}. ${NIVELES[n]!.trae}, y las tiendas te descuentan un ${n * 5} %.`, 8000);
      [392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.45, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));
      const [x, y, z] = j.jugador.pos;
      j.render.particulas.estallar([x - 0.5, y + 1.6, z - 0.5], { arriba: '#ffd45c', lado: '#fff3d6' }, 50);
      j.guardar();
    };
    const lugar = (j: Juego, q: Interactuable) => `${j.archipielago.join()}:${q.persona!.id}`;
    /** Quien pasa cerca, si te conoce, te dice algo. Cada persona, una vez por día. */
    const pasear = (j: Juego): void => {
      const n = nivel(), [x, y, z] = j.jugador.pos;
      // De traje y sin que se sepa quién es, nadie saluda a la persona de siempre.
      if (!n || espera > 0 || j.jugador.montura || heroeDe(j)?.oculto) return;
      for (const q of j.interactuables) {
        const p = q.persona;
        if (!p || p.ocupado || !q.nombre) continue;
        const [a, b, c] = q.centro(), id = lugar(j, q);
        if (Math.hypot(a - x, b - y - 1, c - z) > CERCA || saludaron.has(id)) continue;
        saludaron.add(id);
        if (Math.random() > SALUDAN[n]!) continue;
        espera = ENTRE;
        p.reaccionar?.(n >= 4 ? 'baila' : 'asiente');
        tratoDe(j)?.expresar(q, n >= 3 ? '🤩' : '👋', n >= 3 ? 'encanta' : 'bien');
        j.avisar(`${q.nombre}: «${llamar(j, saludo(g, n, ropaDe(j)?.lindo() ?? null), 0.6)}»`, 4000);
        j.eventos.emitir('necesidad', { cual: 'compania', puntos: 4, fuente: `fama:${id}` });
        return;
      }
    };
    r.ficha({ id: 'fama', capitulo: 'Viajes', nombre: 'Tu fama', objeto: 'base:moneda', detalle: 'Sube con trabajos, propiedades, jefes vencidos, faros, tu casa, tu música y tu ropa. Te saludan, te descuentan en las tiendas y te pagan más por los trabajos. Tu nivel está en el tablero de trabajos y en cualquier espejo.', pista: 'Hacé trabajos en las ciudades.' });

    r.sistema({
      id: 'fama',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        recien = !cargado;
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j; antes = j.hora; reloj = 1; espera = 8; festejo = 0;
        saludaron.clear(); firmo.clear();
        j.datos.fama = { get puntos() { return puntos(); }, get nivel() { return nivel(); }, hizo: (q) => g.unicas.includes(q) || (g.por[q as Por] ?? 0) > 0, precio: (n) => precioCon(n, nivel()), extra: (n) => extraCon(n, nivel()), get encanto() { return nivel() * CAE_BIEN; }, resumen: () => resumen(puntos(), nivel()) } satisfies FamaViva;
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        e.on('fama', ({ por, puntos: n, unica }) => dar(por as Por, n, unica));
        e.on('logro', ({ que }) => { const l = LOGROS[que]; if (l) dar(...l); });
        e.on('hazana', ({ id }) => (id.startsWith('misiones:') ? dar('aventura', MISION) : dar('aventura', HAZANA, id)));
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) { g.hoy = {}; saludaron.clear(); firmo.clear(); }
        antes = j.hora;
        espera -= dt;
        if (festejo > 0 && (festejo -= dt) <= 0) festejar(j);
        if ((reloj -= dt) > 0 || j.creativo) return;
        reloj = 0.5;
        // Lo que ya se tenía: las propiedades cuentan una vez cada una; los trabajos, sólo si la partida es de antes de la fama.
        for (const { clave, clase } of (j.datos.propiedades as PropiedadesVivas | undefined)?.mias() ?? []) dar('propiedad', clase === 'casa' ? 15 : 25, `propiedad:${clave}`);
        if (recien) { recien = false; const hechos = (j.datos.trabajos as { hechos: Record<string, number> } | undefined)?.hechos ?? {}; for (const [o, k] of Object.entries(hechos)) if (k) dar(o as Por, k * POR_TRABAJO, `antes:${o}`); }
        mirar();
        const t = tratoDe(j);
        // El trato se arma de nuevo con cada mundo.
        if (t && t !== trato) (trato = t).extras.push((_, q) => (nivel() < 2 || firmo.has(lugar(j, q)) ? [] : [{ texto: 'Darle un autógrafo', signo: '✍️', accion: () => {
          firmo.add(lugar(j, q));
          q.persona!.reaccionar?.('rie'); q.persona!.querer?.(1);
          t.expresar(q, '✨', 'encanta');
          j.render.gesto('da');
          j.eventos.emitir('necesidad', { cual: 'compania', puntos: 10, fuente: `autografo:${q.persona!.id}` });
          dar('gente', 1);
          j.avisar(`${q.nombre}: «${['¡Lo voy a poner en un cuadro!', '¡No me lavo más esta mano!', '¡Mirá! ¡Hasta tiene un dibujito!'][Math.floor(Math.random() * 3)]}»`, 4000);
        } }]));
        if (j.estado === 'juego') pasear(j);
      },
    });
  },
} satisfies Paquete;
