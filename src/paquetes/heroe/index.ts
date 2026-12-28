import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Persona, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import type { Ciudad } from '../ciudades/tipos';
import { guardiasDe, libre } from '../guardias/reglas';
import type { PuenteMapa } from '../mapa';
import { poderesDe } from '../poderes/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { tratoDe, type TratoVivo } from '../trato/index';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { armar, type Auxilio } from './auxilios';
import { Tarjeta } from './dibujo';
import { COMENTAN, CONOCEN, DEL_ROL, MIRAN, PIDEN, poner, SOSPECHAN } from './frases';
import { CIUDAD, sitiosDe, type Sitios } from './lugares';
import { villanosDe } from '../villanos/reglas';
import { amanecer, ayudar, CONFIANZA, contar, crecer, dificultad, ENTRE, leer, NIVELES, nivelDe, nuevo, POR_DIA, PRIMERO, sospechar, type Clase, type HeroeVivo } from './reglas';

type Opciones = Dialogo['opciones'];
const MONEDA = 'base:moneda', META = 'heroe:auxilio', COLOR = '#ff9d6b' as const;
/** Metros a los que alguien ve un cambio de traje y a los que dice algo, segundos entre comentarios, y lo que se queda quien pidió ayuda. */
const VE = 13, CERCA = 5, CALLAN = 13, SE_QUEDA = 9;
/** Lo que un auxilio suma al poder máximo, y monedas de propina cuando se sabe a quién dárselas. */
const AL_MAXIMO = 25, PROPINA = 5;
const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.09, demora: i * 0.1 }));
const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** La vida con traje: pedidos de auxilio en las ciudades, un nombre propio aparte de la fama, y un secreto para cuidar. */
export default {
  id: 'heroe',
  requiere: ['base', 'poderes'],
  instalar(r) {
    let g = nuevo(), cargado = false, juego: Juego | null = null, oyendo: Juego | null = null, hora = 0, reloj = 0, calla = 0, espera: number = PRIMERO, donde = '', antes: { puesto: boolean; rol: string | null; titulo: string | null } | null = null;
    let curso: Auxilio | null = null, falta = 0, ultima: Clase | null = null, tarjeta: Tarjeta | null = null, trato: TratoVivo | undefined, conto = false;
    let quedan: { a: Auxilio; t: number }[] = [];
    const sitios = new Map<string, Sitios>(), vieron = new Set<string>();
    const alias = (j: Juego): string => poderesDe(j)?.titulo ?? 'esa persona', deTraje = (j: Juego): boolean => { const p = poderesDe(j); return !!p?.puesto && !!p.titulo; };
    const quien = (j: Juego, p: Persona): string => (p.id.startsWith('pueblo:') || p.id.startsWith('habitante:') ? p.id : `${j.archipielago.join()}:${p.id}`);
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const gente = (j: Juego, hasta: number): (Interactuable & { persona: Persona })[] => [...j.interactuables].filter((q): q is Interactuable & { persona: Persona } => !!q.persona && !q.persona.ocupado && !!q.nombre && metros(q.centro(), j.jugador.ojos) < hasta);
    const ciudadDe = (j: Juego): Ciudad | undefined => (j.dimension ? undefined : ciudadesDe(j).find((c) => Math.hypot(c.centro[0] - j.jugador.pos[0], c.centro[2] - j.jugador.pos[2]) < CIUDAD));

    /* ---- El secreto ---- */
    const mostrarse = (j: Juego, dice: string): void => {
      j.eventos.emitir('fama', { por: 'heroe', puntos: 10 + nivelDe(g) * 5, unica: 'heroe:cara' });
      acorde(392, 523, 659, 988);
      j.avisar(dice, 8000);
      listo(j);
    };
    /** Alguien se puso o se sacó el traje: ¿quién estaba mirando? */
    const cambiarse = (j: Juego): void => {
      if (g.publica) return;
      const ven = gente(j, VE).filter((q) => !g.saben.includes(quien(j, q.persona)) && libre(j.mundo, j.jugador.pos, [q.centro()[0], q.centro()[1] - 1, q.centro()[2]]));
      if (!ven.length) return;
      const nombre = ven[0]!.nombre!, mas = ven.length - 1;
      if (sospechar(g, ven.length)) return mostrarse(j, `Ya no quedan dudas: toda la ciudad sabe que ${alias(j)} sos vos. Desde ahora, lo que hagas con el traje también suma a tu fama.`);
      tratoDe(j)?.expresar(ven[0]!, '❓', 'bien');
      j.avisar(`${nombre}${mas ? ` y ${mas === 1 ? 'alguien más' : `${mas} más`}` : ''} te ${mas ? 'vieron' : 'vio'} cambiarte. Sospechan de vos: ${Math.round(g.sospecha)} %. Buscá un lugar donde no te vean.`, 6000);
      listo(j);
    };
    const sacarse = (j: Juego, volver?: () => void): void => j.hablar({ nombre: 'Tu secreto', color: COLOR, parrafos: [`Si te sacás la máscara, todo el mundo va a saber que ${alias(j)} sos vos.`, 'Lo que hagas con el traje va a sumar a tu fama y te van a dar propina. Pero el misterio se termina, y no hay forma de volver atrás.'], opciones: [
      { texto: 'Mejor no', ...(volver ? { accion: volver } : {}) },
      { texto: 'Sacarme la máscara', accion: () => { if (g.publica) return; contar(g); for (const q of gente(j, 12)) q.persona.reaccionar?.('baila'); mostrarse(j, `Silencio. Después, un aplauso. Ahora saben que ${alias(j)} sos vos.`); } },
    ] });

    /* ---- Los auxilios ---- */
    const sortear = (): number => ENTRE[0] + Math.random() * (ENTRE[1] - ENTRE[0]);
    const cortar = (): void => { curso?.liberar(); curso = null; for (const q of quedan) q.a.liberar(); quedan = []; tarjeta?.pintar(null); };
    const llamar = (j: Juego, c: Ciudad): boolean => {
      const rol = poderesDe(j)?.rol;
      if (curso || villanosDe(j)?.ocupado || !rol || g.hoy >= POR_DIA) return false;
      let s = sitios.get(c.clave);
      if (!s) sitios.set(c.clave, s = sitiosDe(j.mundo, c));
      curso = armar(j, c, s, rol, dificultad(nivelDe(g)), ultima);
      if (!curso) return false;
      ultima = curso.clase; falta = curso.tiempo;
      acorde(880, 660, 880);
      j.avisar(`${curso.nombre}: «${poner(PIDEN[curso.clase].grita, alias(j))}» Seguí la luz.`, 6000);
      const l = meta();
      if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true);
      return true;
    };
    const meta = () => (curso ? { id: META, nombre: PIDEN[curso.clase].titulo, detalle: curso.que, pos: [...curso.pos] as Vec3, signo: 'mision', color: COLOR, propio: true } : null);
    const resolver = (j: Juego): void => {
      const a = curso!, traje = deTraje(j), propina = g.publica || !traje ? PROPINA + nivelDe(g) * 2 : 0;
      curso = null; g.hoy++; espera = sortear();
      a.festejar();
      quedan.push({ a, t: SE_QUEDA });
      acorde(659, 784, 988, 1319);
      j.eventos.emitir('experiencia', { puntos: 12 + nivelDe(g) * 3 });
      const junta = traje ? ayudar(g, a.clase) : 0;
      if (traje) poderesDe(j)?.cargar(AL_MAXIMO);
      if (g.publica || !traje) { j.eventos.emitir('fama', { por: 'heroe', puntos: 3 }); bandosDe(j)?.hecho('auxilio'); }
      if (propina + junta) j.inventario.sumar(r.num(MONEDA), propina + junta);
      j.avisar(`${a.nombre}: «${poner(PIDEN[a.clase].gracias, alias(j))}»${propina ? ` Te da ${propina} monedas.` : ''}${junta ? ` Para la gente ahora sos: ${NIVELES[nivelDe(g)]!.nombre.toLowerCase()}. Hicieron una colecta: ${junta} monedas.` : ''}`, junta ? 8000 : 5000);
      listo(j);
    };
    const patrullar = (j: Juego, dt: number): void => {
      const c = ciudadDe(j);
      if (c?.clave !== donde) { donde = c?.clave ?? ''; espera = Math.max(espera, PRIMERO); }
      if (!c || !deTraje(j) || guardiasDe(j)?.estrellas) return;
      if ((espera -= dt) > 0) return;
      espera = llamar(j, c) ? sortear() : 25;
    };

    /* ---- La gente ---- */
    const comentar = (j: Juego): void => {
      const traje = deTraje(j), n = nivelDe(g), rol = poderesDe(j)?.rol;
      if (calla > 0 || villanosDe(j)?.ocupado || j.jugador.montura || !rol || !poderesDe(j)?.titulo || (!traje && (g.publica || !n))) return;
      for (const q of gente(j, CERCA)) {
        const id = `${traje}:${quien(j, q.persona)}`;
        if (vieron.has(id)) continue;
        vieron.add(id);
        if (g.saben.includes(quien(j, q.persona))) { if (!traje) continue; calla = CALLAN; tratoDe(j)?.expresar(q, '🤫', 'encanta'); return j.avisar(`${q.nombre}: «Tranqui. Yo no vi nada.»`, 3000); }
        if (Math.random() > (traje ? 0.75 : 0.3)) continue;
        calla = traje ? CALLAN : CALLAN * 2.5;
        const l = !traje ? (g.sospecha >= 50 ? SOSPECHAN : COMENTAN) : n && Math.random() < 0.3 ? DEL_ROL[rol] : g.publica ? CONOCEN : MIRAN[n]!;
        if (traje) q.persona.reaccionar?.(!n ? 'rie' : q.persona.nino || n > 2 ? 'baila' : 'asiente');
        tratoDe(j)?.expresar(q, !traje ? '💭' : n ? '👏' : '😄', n > 2 ? 'encanta' : 'bien');
        return j.avisar(`${q.nombre}: «${poner(l, alias(j))}»`, 4000);
      }
    };
    const deLaGente = (j: Juego, clave: string): Opciones => {
      if (j.creativo || !deTraje(j)) return [];
      const c = ciudadesDe(j).find((x) => x.clave === clave);
      return [
        ...(c && !curso ? [{ texto: '¿Todo tranquilo por acá?', accion: () => { if (g.hoy >= POR_DIA || espera > ENTRE[0] || !llamar(j, c)) j.avisar(g.hoy >= POR_DIA ? 'Por hoy ya hiciste bastante. Mañana seguro que alguien se sube a un techo.' : 'Por ahora sí. Si pasa algo, vas a oír los gritos.', 4000); } }] : []),
        ...(!g.publica && nivelDe(g) >= 2 ? [{ texto: 'Sacarme la máscara', accion: () => sacarse(j) }] : []),
      ];
    };
    const otras = pueblosVecinos.charla;
    pueblosVecinos.charla = (j, v) => [...(otras?.(j, v) ?? []), ...deLaGente(j, claveDe(v.t))];
    /** A quien quiere mucho a quien juega se le puede contar. */
    const confiar = (j: Juego, q: Interactuable): Opciones => {
      const p = q.persona, id = p && quien(j, p);
      if (!p || !id || g.publica || p.nino || g.saben.includes(id) || !poderesDe(j)?.titulo || deTraje(j) || (tratoDe(j)?.gente().find((x) => x.id === id)?.corazones ?? 0) < CONFIANZA) return [];
      return [{ texto: 'Contarle tu secreto', signo: '🤫', accion: () => {
        g.saben.push(id);
        p.reaccionar?.('abraza');
        tratoDe(j)?.sumar(q, 6); tratoDe(j)?.expresar(q, '🤫', 'encanta');
        j.avisar(`${q.nombre}: «¿${alias(j)}? ¿Vos? … Con razón nunca llegás a horario. No se lo digo a nadie.» Va a inventar excusas por vos: la gente va a sospechar menos.`, 7500);
        listo(j);
      } }];
    };

    r.ficha({ id: 'heroe', capitulo: 'Viajes', nombre: 'Tu otro nombre', objeto: 'base:lampara', detalle: `En las ciudades, con el traje puesto, te piden auxilio. Cada uno suma renombre a tu otro nombre, hasta ${POR_DIA} por día. Mientras nadie sepa quién sos, suma más; si se sabe, también sube tu fama.`, pista: 'Con un traje puesto, alguien siempre termina pidiendo ayuda.' });
    r.lugar({ id: 'heroe', lista: () => { const l = meta(); return l ? [l] : []; } });
    r.nota({ id: 'heroe', renglones: (j) => (curso ? [{ titulo: PIDEN[curso.clase].titulo, detalle: curso.que, listo: false }] : poderesDe(j)?.titulo && g.renombre ? [{ titulo: `${alias(j)}: ${NIVELES[nivelDe(g)]!.nombre.toLowerCase()}`, detalle: `${g.sospecha ? `sospechan ${Math.round(g.sospecha)} % · ` : ''}renombre ${g.renombre}${NIVELES[nivelDe(g) + 1] ? ` de ${NIVELES[nivelDe(g) + 1]!.desde}` : ''}`, listo: false }] : []) });

    r.sistema({
      id: 'heroe',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        cortar();
        juego = j; hora = j.hora; antes = null; espera = PRIMERO; donde = ''; calla = 6; ultima = null; conto = false;
        sitios.clear(); vieron.clear();
        j.datos.heroe = { get oculto() { return !g.publica && deTraje(j); }, get publica() { return g.publica; }, get nivel() { return nivelDe(g); }, get renombre() { return g.renombre; }, get ocupado() { return !!curso; }, sumar(n) { const k = crecer(g, n); if (k) j.inventario.sumar(r.num(MONEDA), k); return k; } } satisfies HeroeVivo;
        if (oyendo === j) return;
        oyendo = j;
        j.eventos.on('jugador:caido', () => { if (juego === j && curso) { cortar(); espera = sortear(); } });
      },
      actualizar(j, dt) {
        if (j.hora < hora - 0.5) { amanecer(g); vieron.clear(); }
        hora = j.hora;
        calla -= dt;
        const p = poderesDe(j), t = tratoDe(j);
        // El trato se arma de nuevo con cada mundo.
        if (t && t !== trato) (trato = t).extras.push(confiar);
        quedan = quedan.filter((q) => { if ((q.t -= dt) > 0) { q.a.despedir(dt); return true; } q.a.liberar(); return false; });
        if (typeof document !== 'undefined') tarjeta ??= new Tarjeta();
        if (!p || j.creativo) { if (curso) cortar(); antes = null; return; }
        // El traje recién ganado no cuenta: aparece solo.
        if (antes && antes.titulo && p.titulo && (antes.puesto !== p.puesto || (p.puesto && antes.rol !== p.rol))) cambiarse(j);
        antes = { puesto: p.puesto, rol: p.rol, titulo: p.titulo };
        if (curso) {
          falta -= dt;
          if (curso.actualizar(dt)) resolver(j);
          else if (falta <= 0 || metros(curso.pos, j.jugador.pos) > 120) { j.avisar(PIDEN[curso.clase].tarde, 5000); g.hoy++; espera = sortear(); curso.liberar(); curso = null; }
        }
        tarjeta?.pintar(curso ? { titulo: PIDEN[curso.clase].titulo, que: curso.que, falta, tiempo: curso.tiempo } : null);
        if ((reloj -= dt) > 0 || j.estado !== 'juego') return;
        const paso = 0.5 - reloj; reloj = 0.5;
        if (!curso) patrullar(j, paso);
        comentar(j);
        if (!conto && p.titulo && !g.renombre && !p.puesto && ciudadDe(j)) { conto = true; j.avisar('Con el traje puesto, en las ciudades te van a pedir auxilio. Cambiate donde no te vean, si querés que nadie sepa quién sos.', 7500); }
      },
    });
  },
} satisfies Paquete;
