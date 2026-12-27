import './trato.css';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Persona } from '../../motor/tipos';
import { famaDe } from '../fama/reglas';
import { llamar } from '../personaje/rasgos';
import { necesidadesDe } from '../necesidades/siesta';
import { respuesta } from './frases';
import { ACCIONES, amistadDe, CARACTERES, caracterDe, corazonesDe, HUMORES, humorDe, limpiar, loConoce, nuevo, POR_CORAZON, posibles, relacionDe, tratar, type Accion, type Guardado, type Resultado } from './reglas';
import { Signo } from './signo';

/** Alguien de por acá a quien ya se conoce. */
export interface Conocido { id: string; nombre: string; corazones: number; pareja: boolean; nino: boolean; regalar: boolean }
/** Lo que se comparte con otros paquetes, en `juego.datos.trato`. */
export interface TratoVivo { gente(): Conocido[]; /** Gente de este mundo que todavía no se conoce. */ nuevos(): number; /** A cuántos se trató alguna vez, y cuántos llegaron a esos corazones sin contar a los del pueblo propio. */ conocidos(): number; amigos(corazones: number): number; simpatia: number; /** Lo que da la práctica: a cada cosa, para hacer reír a quien está mal, y a la amistad de quien escucha música. */ talento: Partial<Record<Accion, number>>; /** Lo que suma o resta la forma de ser. */ natural: Partial<Record<Accion, number>>; hielo: boolean; encanta: number; /** Suma amistad con alguien que está cerca, o con quien se acaba de conocer. */ sumar(quien: Interactuable, puntos: number): void; recibir(id: string, puntos: number): void; /** Está triste o de mal humor, y cambiarle el día. */ decaido(p: Persona): boolean; animar(p: Persona): void; /** De 0 a 100. */ chispa(id: string): number; encender(id: string, puntos: number): void; /** Hoy está de mal humor. */ enojado(p: Persona): boolean; /** Lo que otros paquetes suman a la rueda. */ extras: ((j: Juego, quien: Interactuable) => Dialogo['opciones'])[]; /** Un globito sobre la cabeza de alguien, con su voz. */ expresar(quien: Interactuable, signo: string, como?: Resultado): void }
export const tratoDe = (j: Juego): TratoVivo | undefined => j.datos.trato as TratoVivo | undefined;

const sumadas = (t?: TratoVivo): Partial<Record<Accion, number>> => { const s = { ...t?.talento }; for (const [k, v] of Object.entries(t?.natural ?? {}) as [Accion, number][]) s[k] = (s[k] ?? 0) + v; return s; };

type Quien = Interactuable & { persona: Persona };
const CALIDO = '#ffd9a0';
/** Metros desde los que se disfruta la música, y lo que suma a la amistad la primera vez de cada día. */
const OYE = 8, LINDA = 2;
/** El habla de la gente: tonos según cómo le cayó. */
const VOCES: Record<Resultado, readonly number[]> = { encanta: [1, 1.26, 1.12, 1.5, 1.35, 1.6], bien: [1, 1.15, 0.95, 1.2], mal: [1, 0.86, 0.92, 0.7] };

/** Tratar a la gente: una rueda de cosas para hacer, con respuestas según el carácter, el humor y lo que haya pasado antes. */
export default {
  id: 'trato',
  requiere: ['base', 'necesidades'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, signos: Signo[] = [], antes = 0, juego: Juego | null = null;
    const escucharon = new Set<string>();
    /** Las personas de cada archipiélago son otras; las del pueblo propio viajan con su nombre. */
    const conLugar = (j: Juego, p: Persona): Persona => (p.id.startsWith('pueblo:') || p.id.startsWith('habitante:') ? p : Object.create(p, { id: { value: `${j.archipielago.join()}:${p.id}` } }) as Persona);
    const yo = (j: Juego) => ({ animo: necesidadesDe(j)?.animo ?? 0, sucio: necesidadesDe(j)?.sucio ?? 0, simpatia: (tratoDe(j)?.simpatia ?? 0) + (famaDe(j)?.encanto ?? 0), talento: sumadas(tratoDe(j)), hielo: tratoDe(j)?.hielo ?? false });
    const mostrar = (j: Juego, quien: Quien, signo: string) => { if (typeof document === 'undefined') return; const s = new Signo(signo, () => quien.centro()); signos.push(s); j.render.objetos.add(s.objeto); };
    const hablar = (p: Persona, como: Resultado) => { const voz = (280 + (p.semilla % 13) * 24) * (p.nino ? 1.6 : 1); VOCES[como].forEach((k, i) => sonar({ tono: voz * k * (0.96 + Math.random() * 0.08), hasta: voz * k * 0.9, dura: 0.09, onda: 'triangle', volumen: 0.055, demora: i * 0.095 })); };

    const hacer = (j: Juego, quien: Quien, p: Persona, a: Accion): void => {
      const { nombre = 'Alguien', persona } = quien, x = relacionDe(g, p.id), corazones = corazonesDe(p, x), mio = yo(j), e = tratar(a, p, g, mio);
      persona.atender?.();
      persona.reaccionar?.(e.reaccion);
      j.render.gesto(a === 'abrazo' || a === 'beso' ? 'acaricia' : 'da');
      hablar(p, e.resultado);
      mostrar(j, quien, e.signo);
      j.eventos.emitir('trato', { accion: a, quien, id: p.id, resultado: e.resultado });
      if (e.resultado !== 'mal') j.eventos.emitir('logro', { que: a, quien: p.id });
      const k = e.resultado === 'encanta' ? 1.3 : e.resultado === 'bien' ? 1 : 0.3;
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: ACCIONES[a].compania * k, fuente: `trato:${p.id}:${a}` });
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: ACCIONES[a].diversion * k, fuente: `trato:${p.id}:${a}:d` });
      const n = corazonesDe(p, x), sube = n > corazones ? ` ${'♥'.repeat(n)}` : '';
      if (sube) [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.25, onda: 'triangle', volumen: 0.07, demora: 0.5 + i * 0.09 }));
      j.avisar(`${nombre}: «${llamar(j, respuesta(a, e.resultado, p, mio.sucio), e.resultado === 'encanta' ? 0.4 : 0.1)}»${sube}`, 4500);
      j.eventos.emitir('contadores', undefined);
    };

    const abrir = (j: Juego, quien: Quien): boolean => {
      if (quien.persona.ocupado) return false;
      const p = conLugar(j, quien.persona), conocido = !!g.gente[p.id], x = relacionDe(g, p.id);
      // La primera vez se presenta: después ya hay confianza para otra cosa.
      if (!conocido) j.eventos.emitir('logro', { que: 'conocer', quien: p.id });
      if (!conocido && !p.amistad) return false;
      quien.persona.atender?.();
      const n = corazonesDe(p, x), c = CARACTERES[caracterDe(p.semilla)];
      const opciones: Dialogo['opciones'] = [
        { texto: 'Charlar', signo: '💬', accion: () => { j.eventos.emitir('interactuable:usar', { quien }); quien.alUsar(j); } },
        ...posibles(p, x).map(({ accion, falta }) => ({ texto: ACCIONES[accion].nombre, signo: ACCIONES[accion].signo, ...(falta ? { apagada: falta } : {}), accion: () => hacer(j, quien, p, accion) })),
        ...(p.regalar ? [{ texto: 'Regalar', signo: '🎁', accion: () => p.regalar!(j) }] : []),
        ...(tratoDe(j)?.extras.flatMap((f) => f(j, quien)) ?? []),
        { texto: 'Chau', signo: '👋' },
      ];
      j.hablar({
        nombre: quien.nombre ?? 'Alguien', color: CALIDO, rueda: true, oficio: loConoce(x) ? c.nombre : '', avance: { texto: `${'♥'.repeat(n)}${'♡'.repeat(5 - n)}${p.pareja ? ' Tu pareja' : ''}`, parte: amistadDe(p, x) / 100 },
        parrafos: [p.pena === 'celos' ? 'Tiene celos. Escuchar, un abrazo o un regalo ayudan.' : `Hoy ${HUMORES[humorDe(p, x, g.dia)]}.`, ...(loConoce(x) ? [] : ['Todavía no le conocés el carácter.'])], opciones,
      });
      return true;
    };

    r.sistema({
      id: 'trato',
      viaja: true,
      guardar: () => { limpiar(g); return g; },
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j;
        antes = j.hora;
        // Los objetos del mundo anterior ya se sacaron.
        for (const s of signos) s.liberar();
        signos = [];
        escucharon.clear();
        const personas = () => [...j.interactuables].filter((q): q is Quien => !!q.persona && !!q.nombre).map((q) => ({ q, p: conLugar(j, q.persona) }));
        j.datos.trato = {
          gente: () => personas().filter(({ p }) => g.gente[p.id] || p.amistad).map(({ q, p }) => ({ id: p.id, nombre: q.nombre!, corazones: g.gente[p.id] ? corazonesDe(p, g.gente[p.id]!) : Math.floor((p.amistad ?? 0) / POR_CORAZON), pareja: !!p.pareja, nino: !!p.nino, regalar: !!p.regalar })),
          nuevos: () => personas().filter(({ p }) => !g.gente[p.id] && !p.amistad).length,
          conocidos: () => Object.keys(g.gente).length,
          amigos: (k) => Object.entries(g.gente).filter(([id, x]) => !id.startsWith('pueblo:') && x.puntos >= k * POR_CORAZON).length,
          simpatia: 0, talento: {}, natural: {}, hielo: false, encanta: 0,
          sumar(q, k) { if (!q.persona) return; if (q.persona.querer) return q.persona.querer(k); const l = relacionDe(g, conLugar(j, q.persona).id); l.puntos = Math.max(0, Math.min(100, l.puntos + k)); },
          recibir(id, k) { const x = personas().find(({ p }) => p.id === id); if (x) this.sumar(x.q, k); },
          decaido: (q) => { const p = conLugar(j, q), h = humorDe(p, relacionDe(g, p.id), g.dia); return h === 'triste' || h === 'enojado'; },
          animar(q) { relacionDe(g, conLugar(j, q).id).humor = 'normal'; },
          chispa: (id) => g.gente[id]?.chispa ?? 0,
          encender(id, k) { const x = relacionDe(g, id); x.chispa = Math.max(0, Math.min(100, x.chispa + k)); },
          enojado: (q) => humorDe(q, relacionDe(g, q.id), g.dia) === 'enojado',
          extras: [],
          expresar(q, signo, como = 'bien') { if (!q.persona) return; hablar(q.persona, como); mostrar(j, q as Quien, signo); },
        } satisfies TratoVivo;
        j.tratar = (quien) => abrir(j, quien);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('musica', ({ pos: [x, y, z] }) => {
          if (!juego) return;
          for (const q of juego.interactuables) {
            const { persona } = q, [a, b, c] = q.centro();
            if (!persona || persona.ocupado || Math.hypot(a - x, b - y, c - z) > OYE) continue;
            persona.reaccionar?.('baila');
            mostrar(juego, q as Quien, '♪');
            const p = conLugar(juego, persona);
            juego.eventos.emitir('logro', { que: 'publico', quien: p.id });
            if (escucharon.has(p.id)) continue;
            escucharon.add(p.id);
            const t = tratoDe(juego)!;
            t.sumar(q, LINDA + t.encanta);
          }
        });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) { g.dia++; escucharon.clear(); }
        antes = j.hora;
        signos = signos.filter((s) => { if (s.actualizar(dt)) return true; j.render.objetos.remove(s.objeto); s.liberar(); return false; });
      },
    });
  },
} satisfies Paquete;
