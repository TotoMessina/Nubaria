import type { Juego } from '../../motor/juego';
import type { Dialogo, Lugar, Paquete } from '../../motor/tipos';
import { suman } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { DOMINIOS } from '../cosido/dominios';
import { costureraDe } from '../costurera/reglas';
import { HEBRA } from '../costurera/textos';
import type { PuenteMapa } from '../mapa';
import { charlas, colorDe, conDe, nombreDe, senoresDe } from '../senores/reglas';
import { Tarjeta } from '../trabajos/dibujo';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe, type Poblado } from '../vecindad/trazado';
import { Brasa } from './brasa';
import { Canon } from './canon';
import { Cerezo } from './cerezo';
import { Corona } from './corona';
import { Escarcha } from './escarcha';
import { acorde, type Historia, type Mesa } from './historia';
import { type Con, CON_HISTORIA, CONFIA, enCurso, HECHA, hechas, leer, LISTA, nuevo, pagaDe, porCerca, type RelatosVivos, tieneHistoria } from './reglas';
import { FINALES, GUIA, RELATOS } from './textos';
import { Noche } from './noche';
import { Palmares } from './palmares';
import { Prisma } from './prisma';
import { Selva } from './selva';
import { Tinta } from './tinta';
import { Umbria } from './umbria';
import { Voltaje } from './voltaje';

const MONEDA = 'base:moneda';
/** Quiénes pueden ayudar en cada historia, por orden de preferencia, y cuántos hacen falta. */
const AYUDAN: Readonly<Record<Con, readonly [cuantos: number, ...oficios: string[]]>> = {
  corona: [3, 'cronista', 'herrero', 'tabernera', 'panadero', 'mercader'],
  canon: [1, 'telegrafista'],
  tinta: [1, 'tintorero', 'imprentero', 'correctora'],
  voltaje: [1, 'mecanica'],
  selva: [1, 'botica'],
  noche: [1, 'jardinero'],
  palmares: [1, 'tabernera'],
  // Sin ciudad propia, ayuda quien manda.
  escarcha: [0],
  brasa: [0],
  umbria: [0],
  prisma: [0],
  cerezo: [0],
};
/** Cuántas historias ofrece Retal a la vez: al terminar una aparece otra. */
const JUNTAS = 3;
/** Segundos entre las veces que se revisa la marca del mapa. */
const CADA = 0.5;

/** Historias cortas de los dominios: con ellas se gana la hebra. Y Retal, que dice por dónde seguir. */
export default {
  id: 'relatos',
  // Como la Costurera: sin pedir `senores`, que lo haría instalarse antes de tiempo.
  requiere: ['base', 'cosido'],
  instalar(r) {
    let g = nuevo(), cargado = false, juego: Juego | null = null, tarjeta: Tarjeta | null = null, oyendo = false, espera = 0, marcada = '';
    const activo = (j: Juego): boolean => !!j.datos.cosido && !j.dimension && !j.creativo && !!senoresDe(j);
    const culturaDe = (d: Con) => DOMINIOS.find((x) => x.id === d)!.ciudad;
    const ciudad = (j: Juego, d: Con): Ciudad | undefined => { const id = culturaDe(d); if (!id) return undefined; const c = (j.datos.ciudades as Ciudad[] | undefined)?.find((x) => x.cultura === id); return c && (j.datos.vecindad as Poblado[] | undefined)?.some((t) => claveDe(t) === c.clave) ? c : undefined; };
    /** Si en este mundo su ciudad no está en pie, o no hay sede, no hay historia y la hebra se da como antes. */
    const hay = (j: Juego, d: Con): boolean => (!culturaDe(d) || !!ciudad(j, d)) && !!senoresDe(j)?.sitio(d);
    const quedan = (j: Juego): Con[] => CON_HISTORIA.filter((d) => hay(j, d) && g.pasos[d] < HECHA);
    /** Las que se ofrecen ahora: las empezadas, y después las que quedan más cerca de la última que se terminó, o de Retal. */
    const ofrece = (j: Juego): Con[] => { const l = quedan(j), van = l.filter((d) => enCurso(g, d)); return [...van, ...porCerca(l.filter((d) => !van.includes(d)), senoresDe(j)?.sitio(g.ultima ?? 'costura'), (d) => senoresDe(j)?.sitio(d))].slice(0, Math.max(JUNTAS, van.length)); };

    /* ---- La marca del mapa ---- */
    const meta = (j: Juego, d: Con): Lugar | null => {
      if (!enCurso(g, d)) return null;
      const m = historias[d].meta(j), pos = m?.pos ?? senoresDe(j)?.sitio(d);
      // El nombre va en la clave: cada parte es un lugar distinto para la brújula.
      return pos ? { id: `relato:${d}:${g.pasos[d]}:${m?.nombre ?? ''}`, nombre: m?.nombre ?? RELATOS[d].titulo, detalle: m?.detalle ?? RELATOS[d].pasos[g.pasos[d] - 1]!, pos, signo: 'mision', color: colorDe(d), propio: true } : null;
    };
    const seguir = (j: Juego): void => {
      const l = g.sigue && meta(j, g.sigue);
      if (!l || l.id === marcada) return;
      marcada = l.id;
      (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true);
    };
    const senalar = (j: Juego, d: Con | 'costura'): void => { const l = r.lugares.find((x) => x.id === 'senores')?.lista(j).find((x) => x.id === `senor:${d}`); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };

    const mesa: Mesa = {
      g: () => g, ciudad,
      centro: (j, d) => { const c = ciudad(j, d); return c ? c.lugares.corazon?.[0] ?? c.centro : senoresDe(j)?.sitio(d) ?? null; },
      decir: (j, d, nombre, oficio, parrafos, opciones) => j.hablar({ nombre, oficio, color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones }),
      avanza(j, d, paso) { g.pasos[d] = paso; g.sigue = d; acorde(523, 659, 784); j.eventos.emitir('experiencia', { puntos: 8 }); mesa.anota(j, d); },
      anota(j, d) { g.sigue = d; seguir(j); j.eventos.emitir('contadores', undefined); j.guardar(); },
      tarjeta: (v) => tarjeta?.pintar(v),
    };
    const tinta = new Tinta(mesa), historias: Record<Con, Historia> = { corona: new Corona(mesa), canon: new Canon(mesa), tinta, voltaje: new Voltaje(mesa), selva: new Selva(mesa), noche: new Noche(mesa), palmares: new Palmares(mesa), escarcha: new Escarcha(mesa), brasa: new Brasa(mesa), umbria: new Umbria(mesa), prisma: new Prisma(mesa), cerezo: new Cerezo(mesa) };

    /* ---- Con quien manda ---- */
    const empezar = (j: Juego, d: Con): void => {
      if (g.pasos[d]) return;
      const c = ciudad(j, d), v = c && pueblosVecinos.lista().find((x) => claveDe(x.t) === c.clave), vida = v && pueblosVecinos.vida?.(v.t), [n, ...oficios] = AYUDAN[d];
      g.gente[d] = oficios.filter((q) => vida?.quien?.(q)).slice(0, n);
      historias[d].empieza(j);
      // Con la ciudad medio vacía, la reina ya tiene los tres paños.
      mesa.avanza(j, d, d === 'corona' && g.panos.length === 3 ? 2 : 1);
    };
    const cerrar = (j: Juego, d: Con, nombre: string): void => {
      if (g.pasos[d] !== LISTA) return;
      const s = senoresDe(j)!, paga = pagaDe(hechas(g).length, s.nivel(d) >= 1), dada = costureraDe(j)?.dar(d);
      g.pasos[d] = HECHA; g.ultima = d;
      if (g.sigue === d) g.sigue = null;
      if (r.existe(MONEDA)) j.inventario.sumar(r.num(MONEDA), paga);
      // No le quita nada al rival: fue una mano, no un bando.
      s.mover(d, CONFIA, false);
      acorde(392, 523, 659, 784, 1047); j.eventos.emitir('experiencia', { puntos: 40 }); j.eventos.emitir('contadores', undefined); j.guardar();
      const otras = quedan(j).length;
      mesa.decir(j, d, nombre, RELATOS[d].titulo.toLowerCase(), [...RELATOS[d].cierra, `«${HEBRA[d]}»`, `${dada ? `Te da la hebra ${conDe(d)}, ` : 'Te da '}${paga} monedas. Confianza: +${CONFIA}.`], [{ texto: 'Gracias', accion: () => { if (!otras) senalar(j, 'costura'); j.avisar(otras ? 'Una historia menos. En las notas dice cuáles quedan, y Retal te puede orientar.' : 'Terminaste todas las historias. Retal va a querer saber lo del hilo negro.', 6000); } }]);
    };
    const conSenor = (j: Juego, d: Con, nombre: string, volver: () => void): Dialogo['opciones'] => {
      const p = g.pasos[d], q = RELATOS[d], decir = (parrafos: readonly string[], opciones: Dialogo['opciones']) => mesa.decir(j, d, nombre, q.titulo.toLowerCase(), parrafos, opciones);
      if (!hay(j, d) || p === HECHA) return [];
      if (!p) return [{ texto: q.pregunta, ...(senoresDe(j)!.nivel(d) === -2 ? { apagada: 'Con vos no quiere hablar: primero hay que hacer las paces' } : {}), accion: () => decir(q.cuenta, [{ texto: 'Ahora no', accion: volver }, { texto: q.acepta, accion: () => { empezar(j, d); j.avisar(`${q.pasos[g.pasos[d] - 1]}. Te lo marca la brújula.`, 5000); } }]) }];
      if (p < LISTA) return [...historias[d].senor(j, nombre, volver), { texto: `¿Qué falta para «${q.titulo}»?`, accion: () => decir([`${q.pasos[p - 1]}: ${historias[d].van()}.`], [{ texto: 'Marcámelo en el mapa', accion: () => { g.sigue = d; marcada = ''; seguir(j); } }, { texto: 'Volver', accion: volver }]) }];
      if (d !== 'tinta') return [{ texto: 'Contar cómo salió', accion: () => cerrar(j, d, nombre) }];
      return [{ texto: 'Contar cómo sigue el cuento', accion: () => decir(['«Había una vez… Ya está, volvió. ¿Y cómo sigue? No me mires a mí, que lo trajiste vos.»'], FINALES.map((f, i) => ({ texto: f.texto, accion: () => { g.final = i; decir([f.dice], [{ texto: 'Y así empieza', accion: () => cerrar(j, d, nombre) }]); } }))) }];
    };

    /* ---- Retal ---- */
    const conRetal = (j: Juego, nombre: string, volver: () => void): Dialogo['opciones'] => {
      const l = ofrece(j), listas = hechas(g), c = costureraDe(j), decir = (parrafos: readonly string[], opciones: Dialogo['opciones']) => j.hablar({ nombre, oficio: 'por dónde seguir', color: colorDe('costura'), parrafos: parrafos.filter(Boolean), opciones });
      const elegir = (d: Con): void => { c?.empezar(); g.sigue = enCurso(g, d) ? d : null; marcada = ''; if (g.sigue) seguir(j); else senalar(j, d); acorde(392, 523, 659); j.guardar(); j.avisar(`${nombreDe(d)} quedó en la brújula. Hablá con quien manda ahí.`, 5000); };
      // Lo que sigue, con todos los hilos negros en la mano, lo lleva el paquete `nadie`.
      if (!l.length) return [];
      const empezadas = listas.length > 0 || CON_HISTORIA.some((d) => enCurso(g, d));
      const lista = (): void => decir([listas.length ? `«Vas bien: ${listas.length === 1 ? 'una historia' : `${listas.length} historias`}, y ${quedan(j).length === 1 ? 'queda una' : `quedan ${quedan(j).length}`}.»` : '', ...l.map((d) => RELATOS[d].retal)], [...l.map((d) => ({ texto: `${enCurso(g, d) ? 'Seguir en' : 'Ir a'} ${nombreDe(d)}`, accion: () => elegir(d) })), { texto: 'Lo pienso', accion: volver }]);
      return [{ texto: empezadas ? '¿Y ahora, por dónde sigo?' : '¿Por dónde empiezo?', accion: () => (empezadas ? lista() : decir(GUIA, [{ texto: '¿Qué lugares son?', accion: lista }, { texto: 'Después vuelvo', accion: volver }])) }];
    };
    charlas.add((j, d, nombre, volver) => (!activo(j) ? [] : d === 'costura' ? conRetal(j, nombre, volver) : tieneHistoria(d) ? conSenor(j, d, nombre, volver) : []));
    suman.add((j, cultura, h) => { const d = activo(j) && CON_HISTORIA.find((x) => culturaDe(x) === cultura); return d && enCurso(g, d) ? historias[d].persona(j, h) : []; });

    /* ---- Las notas y el mapa ---- */
    r.nota({ id: 'relatos', renglones: (j) => {
      const c = costureraDe(j);
      if (!activo(j) || !c || c.eleccion) return [];
      const van = CON_HISTORIA.filter((d) => enCurso(g, d)).map((d) => ({ titulo: RELATOS[d].titulo, detalle: `${RELATOS[d].pasos[g.pasos[d] - 1]!.toLowerCase()}: ${historias[d].van()}`, listo: g.pasos[d] === LISTA }));
      if (van.length) return van;
      const l = ofrece(j);
      if (!l.length) return [];
      if (!senoresDe(j)!.conoce('costura') && senoresDe(j)!.sitio('costura')) return [{ titulo: 'Retal te espera', detalle: 'en La Costura: sabe cómo empezó todo esto', listo: false }];
      return [{ titulo: hechas(g).length ? 'La próxima historia' : 'Historias para empezar', detalle: `${l.map(nombreDe).join(', ').replace(/, ([^,]*)$/, ' o $1')}. Retal te orienta`, listo: false }];
    } });
    r.lugar({ id: 'relatos', lista: (j) => (activo(j) ? CON_HISTORIA.flatMap((d) => meta(j, d) ?? []) : []) });
    r.ficha({ id: 'relatos', cosido: true, capitulo: 'Pueblos', nombre: 'Las historias de los dominios', objeto: 'corona:estandarte', detalle: 'La Corona tiene un estandarte en pedazos y tres versiones; Cañón Rojo espera un tren desde siempre; en Tinta se escapó el principio de un cuento; Voltaje sueña siempre lo mismo; en la Selva Honda dejó de bajar la tejedora; en Noche Larga quedó un vals por la mitad; en los Palmares renunció un loro; en Escarcha hay un barco trabado en el hielo; en Tierra Brasa, un martillo que no para; en Umbría, un hongo que no se puede dormir; en Prisma, estrellas que se caen; y en Valle Cerezo, una taza que sobra. Con cada historia se gana la hebra de ese dominio. En todas apareció lo mismo: un hilo negro que nadie sabe de quién es.', pista: 'En La Costura, Retal sabe por dónde empezar' });

    r.sistema({
      id: 'relatos',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false; juego = j; espera = 0; marcada = '';
        for (const d of CON_HISTORIA) historias[d].olvidar();
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        if (!j.datos.cosido || j.dimension) { delete j.datos.relatos; return; }
        j.datos.relatos = { traba: (d) => (!tieneHistoria(d) || !hay(j, d) ? undefined : g.pasos[d] === HECHA ? null : `Antes, dale una mano con «${RELATOS[d].titulo}»`), hechas: () => hechas(g), quedan: () => quedan(j).length, enCurso: () => CON_HISTORIA.some((d) => enCurso(g, d)) } satisfies RelatosVivos;
        tinta.volverDe(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos }) => { if (juego) tinta.toca(juego, pos, null); });
        j.eventos.on('bloque:poner', ({ pos, bloque }) => { if (juego) tinta.toca(juego, pos, bloque.suelta ?? { [bloque.id]: 1 }); });
      },
      actualizar(j, dt) {
        if (!activo(j)) return;
        for (const d of CON_HISTORIA) if (g.pasos[d] && hay(j, d)) historias[d].actualizar(j, dt);
        if ((espera -= dt) <= 0) { espera = CADA; seguir(j); }
      },
    });
  },
} satisfies Paquete;
