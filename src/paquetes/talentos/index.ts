import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Persona } from '../../motor/tipos';
import { cocinaDe } from '../cocina/index';
import { platoDe } from '../cocina/platos';
import { Actividad } from '../necesidades/actividad';
import { necesidadesDe } from '../necesidades/siesta';
import { yCon } from '../pueblo/convivencia';
import { amigar, deAlguien, elOtro } from '../pueblo/lazos';
import type { Puente } from '../pueblo/puente';
import { tratoDe } from '../trato/index';
import { Musico } from './musica';
import { ANECDOTA, ANIMAR, cocinero, defDe, DON, GRACIOSO, HIELO, leccion, leer, nivelDe, nuevo, otroDia, PACES, parteDe, platoHecho, practicar, propina, PROPINAS, publico, TALENTOS, TOPE, trato, type Cual, type Guardado } from './reglas';

const MONEDA = 'base:moneda', CALIDO = '#ffd9a0';
/** Metros a los que llega una anécdota y la música. */
const OYEN = 8;
/** Lo que se muestra en la ventana de habilidades. */
export interface Fila { nombre: string; signo: string; color: string; nivel: number; parte: number; como: string; mejora: string; hitos: { nivel: number; texto: string; tiene: boolean }[] }
/** Lo que se comparte con otros paquetes, en `juego.datos.talentos`. */
export interface TalentosVivos { nivel(cual: Cual): number; filas(): Fila[]; /** Por cuánto se multiplica lo que se aprende de cada uno. */ facil: Partial<Record<Cual, number>> }
export const talentosDe = (j: Juego): TalentosVivos | undefined => j.datos.talentos as TalentosVivos | undefined;

const ANECDOTAS = ['…y ahí me di cuenta de que el que roncaba era el ciervo.', '…y el pez, en vez de escaparse, me pidió la caña.', '…así que volví a casa planeando, con una sola bota.', '…y desde ese día, la nube me saluda.'];

/** Lo que se aprende haciendo: tocar, cocinar, hacer reír y caer bien. */
export default {
  id: 'talentos',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, antes = 0, tocando: Actividad | null = null, monedas = 0, conto = false;
    const musico = new Musico(), pagaron = new Set<string>(), animados = new Set<string>();
    const nivel = (cual: Cual) => nivelDe(g.puntos[cual]);
    /** Le pasa a cada paquete lo que ya se sabe hacer. */
    const aplicar = (j: Juego): void => {
      const t = tratoDe(j), c = cocinaDe(j);
      if (t) { t.talento = trato(nivel('humor'), nivel('simpatia')); t.hielo = nivel('humor') >= HIELO; t.encanta = publico(nivel('guitarra')); }
      if (c) Object.assign(c, cocinero(nivel('cocina')));
    };
    const aprender = (j: Juego, cual: Cual, puntos: number): void => {
      if (j.creativo) return;
      const n = practicar(g, cual, puntos * (talentosDe(j)?.facil[cual] ?? 1));
      if (tocando) j.eventos.emitir('contadores', undefined);
      if (!n) return;
      aplicar(j);
      const { nombre, signo, hitos } = defDe(cual), tecla = j.entrada.mapa.nombre('habilidades');
      j.avisar(`${signo} ${nombre}, nivel ${n}.${hitos[n] ? ` ${hitos[n]}.` : n === 1 ? ` Mirá tus talentos con ${tecla}.` : ''}`, hitos[n] || n === 1 ? 5500 : 3000);
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: 0.15 + i * 0.08 }));
      j.eventos.emitir('logro', { que: 'talento', cosa: cual });
      j.guardar();
    };
    const cerca = (j: Juego): (Interactuable & { persona: Persona })[] => { const [x, y, z] = j.jugador.pos; return [...j.interactuables].filter((q): q is Interactuable & { persona: Persona } => { if (!q.persona || q.persona.ocupado) return false; const [a, b, c] = q.centro(); return Math.hypot(a - x, b - y - 1, c - z) < OYEN; }); };

    /* ---- Lo que se suma a la rueda ---- */
    const anecdota = (j: Juego): void => {
      conto = true;
      const n = nivel('humor'), t = tratoDe(j)!, oyen = cerca(j).slice(0, 8);
      let rieron = 0;
      j.avisar(`Contás una anécdota: «${ANECDOTAS[Math.floor(Math.random() * ANECDOTAS.length)]}»`, 5000);
      for (const q of oyen) {
        const ok = Math.random() < 0.55 + n * 0.04;
        q.persona.atender?.();
        q.persona.reaccionar?.(ok ? 'rie' : 'niega');
        t.expresar(q, ok ? '😄' : '💧', ok ? 'encanta' : 'mal');
        if (ok) { rieron++; t.sumar(q, n >= GRACIOSO ? 6 : 3); }
      }
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: 5 * rieron });
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 5 * rieron });
      aprender(j, 'humor', 2 + rieron * 2);
    };
    const opciones = (j: Juego, quien: Interactuable): Dialogo['opciones'] => {
      const p = quien.persona, t = tratoDe(j);
      if (!p || !t) return [];
      const l: Dialogo['opciones'] = [];
      if (nivel('humor') >= ANECDOTA && !conto) l.push({ texto: 'Anécdota', signo: '📣', accion: () => anecdota(j) });
      if (nivel('simpatia') >= ANIMAR && !p.nino && !animados.has(p.id) && t.decaido(p)) l.push({ texto: 'Animar', signo: '🌈', accion: () => {
        animados.add(p.id);
        t.animar(p);
        t.sumar(quien, 3);
        p.atender?.();
        p.reaccionar?.('rie');
        t.expresar(quien, '🌈', 'encanta');
        j.avisar(`${quien.nombre}: «Tenés razón. Ya me siento mejor.»`, 4500);
        aprender(j, 'simpatia', 4);
      } });
      const puente = j.datos.pueblo as Puente | undefined;
      if (nivel('simpatia') >= PACES && puente) {
        const { reino } = puente, gente = reino.pueblos.flatMap((x) => x.gente), yo = gente.find((d) => `pueblo:${d.id}-${d.semilla}` === p.id), l2 = yo && deAlguien(reino.lazos, yo.id).find((x) => x.estado === 'pelea'), otro = l2 && gente.find((d) => d.id === elOtro(l2, yo.id));
        if (yo && l2 && otro) l.push({ texto: 'Hacer las paces', signo: '🕊️', accion: () => {
          amigar(l2, reino.vida.dia, 20);
          p.reaccionar?.('asiente');
          t.sumar(quien, 3);
          t.expresar(quien, '🕊️', 'encanta');
          j.hablar({ nombre: yo.nombre, color: CALIDO, parrafos: [`Es verdad, con ${otro.nombre} nos pusimos tercos.`, `Voy a hablarle. ${yCon(yo.nombre, otro.nombre)}, como antes.`], opciones: [{ texto: 'Así me gusta' }] });
          aprender(j, 'simpatia', 6);
        } });
      }
      return l;
    };

    r.nota({ id: 'talentos', renglones: () => (tocando ? [{ titulo: `${musico.nombre}:`, detalle: `guitarra nivel ${nivel('guitarra')}${nivel('guitarra') < TOPE ? `, al ${Math.floor(parteDe(g.puntos.guitarra) * 100)} % del ${nivel('guitarra') + 1}` : ''}`, listo: false }] : []) });

    r.sistema({
      id: 'talentos',
      viaja: true,
      guardar: () => ({ ...g, puntos: Object.fromEntries(Object.entries(g.puntos).map(([k, v]) => [k, Math.round(v * 100) / 100])) }),
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        antes = j.hora; tocando = null; monedas = 0; conto = false;
        pagaron.clear(); animados.clear();
        j.datos.talentos = {
          nivel, facil: {},
          filas: () => TALENTOS.map(({ id, nombre, signo, color, como, mejora, hitos }) => { const n = nivel(id); return { nombre, signo, color, como, nivel: n, parte: parteDe(g.puntos[id]), mejora: mejora(n), hitos: Object.entries(hitos).map(([k, texto]) => ({ nivel: Number(k), texto, tiene: n >= Number(k) })) }; }),
        } satisfies TalentosVivos;
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        // El trato, la cocina y las necesidades arrancan de nuevo con cada mundo.
        e.on('mundo:listo', () => {
          aplicar(j);
          tratoDe(j)?.extras.push(opciones);
          const n = necesidadesDe(j);
          if (n) n.musico = (a, dt) => {
            if (tocando !== a) { tocando = a; musico.empezar(nivel('guitarra')); }
            if (!musico.tocar(nivel('guitarra'), dt)) return;
            const oyen = cerca(j);
            e.emitir('musica', { pos: a.mueble });
            aprender(j, 'guitarra', 3 + Math.min(3, oyen.length));
            if (nivel('guitarra') < PROPINAS || j.creativo) return;
            // Cada quien deja algo una vez por día, hasta un tope.
            const q = oyen.find((x) => !x.persona.nino && !pagaron.has(x.persona.id)), da = Math.min(1 + Math.floor(nivel('guitarra') / 5), propina(nivel('guitarra')) - monedas);
            if (!q || da <= 0) return;
            pagaron.add(q.persona.id);
            monedas += da;
            j.inventario.sumar(r.num(MONEDA), da);
            j.avisar(`${q.nombre ?? 'Alguien'} te dejó ${da === 1 ? 'una moneda' : `${da} monedas`} por la música.`, 3000);
            sonar({ tono: 1300, hasta: 1900, dura: 0.12, onda: 'triangle', volumen: 0.07 });
          };
        });
        e.on('trato', ({ accion, resultado }) => { const l = leccion(accion, resultado); if (l) aprender(j, ...l); });
        e.on('logro', ({ que, cosa, quien }) => {
          if (que === 'cocinar' && cosa) aprender(j, 'cocina', platoHecho(g, cosa, platoDe(cosa)?.lleva.length ?? 1));
          else if (que === 'quemar') aprender(j, 'cocina', 1);
          else if (que === 'regalar') aprender(j, 'simpatia', 4);
          else if (que === 'conocer' && quien) {
            aprender(j, 'simpatia', 2);
            if (nivel('simpatia') >= DON) tratoDe(j)?.recibir(quien, 20);
          }
        });
      },
      actualizar(j) {
        if (tocando && j.jugador.montura !== tocando) { tocando = null; j.eventos.emitir('contadores', undefined); }
        if (j.hora < antes - 0.5) { otroDia(g); pagaron.clear(); animados.clear(); monedas = 0; conto = false; }
        antes = j.hora;
      },
    });
  },
} satisfies Paquete;
