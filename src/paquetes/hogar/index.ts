import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete } from '../../motor/tipos';
import { casaDe } from '../casa/index';
import { rincones, type Visitante } from '../casa/visitas';
import { necesidadesDe } from '../necesidades/siesta';
import { posible } from '../pueblo/economia';
import type { Datos } from '../pueblo/gente';
import { enamorado } from '../pueblo/lazos';
import type { Cita } from '../pueblo/poblador';
import type { Puente } from '../pueblo/puente';
import { igual } from '../pueblo/registro';
import { anotar, corazones, CRECE, dibujados, esNino, idDe, querer } from '../pueblo/vida';
import type { Encuentro } from '../social/encuentros';
import { tratoDe } from '../trato/index';
import { caracterDe } from '../trato/reglas';
import { Boda, Mesa, Paseo } from './encuentros';
import { ADOLESCENTE, ARREGLADO, DICE, elegir, HACEN, MIMOS, NO_NOVIOS, REGALO_GRANDE, ROCES_TEXTO, SALIDAS, SI_NOVIOS, TODAVIA } from './frases';
import { aceptaNovios, acercarse, alejarse, amanecerHijo, amanecerPareja, arreglar, AYUDA, CELOS, comoEstan, crecer, crianzaDe, cumplen, DISCUTIR, ensenar, esGesto, ETAPAS, etapaDe, FESTEJA, GANA, leer, mirar, MAESTRO, mudarse, nuevo, RACIONES, SABE, TAREAS, totalDe, traba, TRAE, UNIDOS, VETAS, vetaDe, VUELVE, type Gesto, type Guardado, type Salida, type Tarea, type Veta } from './reglas';

type Opcion = Dialogo['opciones'][number];
const ROSA = '#ff9fae', MONEDA = 'base:moneda', ORO = 'horizonte:oro';
/** Horas del día, de 0 a 1, hasta la que se desayuna y desde la que se cena. */
const DESAYUNO = 0.2, CENA = 0.36;
/** Lo que deja en la mesa quien cocina o se ocupa de la huerta. */
const PLATOS = [['cocina:guiso-verduras', 1], ['cocina:tortilla-papas', 1], ['cocina:empanadas', 1], ['cocina:pan-campo', 2], ['jardin:compota', 2]] as const;
const COSECHA = [['jardin:nabo', 4], ['jardin:baya', 5], ['jardin:papa', 4], ['jardin:tomate', 3]] as const;
/** Monedas que regala cada invitado al casamiento, y segundos entre un paseo de un bebé por la casa y otro. */
const REGALO = 4, GATEA = 11;
const LISTA = Object.keys(VETAS) as Veta[];
const plural = (n: number, uno: string) => `${n} ${uno}${n === 1 ? '' : 's'}`;

/** La vida en casa: noviazgo, casamiento, convivir y criar. */
export default {
  id: 'hogar',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, ahora: Encuentro | null = null, renglon = '', mira = 0, celosa = false, puestos = 0;
    let cola: { falta: number; hace(): void }[] = [];
    const gatean = new Map<number, { cita: Cita; falta: number }>();
    const puente = (j: Juego) => j.datos.pueblo as Puente | undefined, dia = (j: Juego) => puente(j)?.reino.vida.dia ?? 0;
    const gente = (j: Juego): Visitante[] => { const p = puente(j); return p ? p.reino.pueblos.flatMap((x) => (x.estandarte ? [...p.gente(x.estandarte)] : [])) : []; };
    const datos = (j: Juego): Datos[] => puente(j)?.reino.pueblos.flatMap((p) => p.gente) ?? [];
    const pareja = (j: Juego): Visitante | undefined => { const id = puente(j)?.reino.vida.pareja; return id == null ? undefined : gente(j).find((v) => v.p.datos.id === id); };
    const chicos = (j: Juego): Visitante[] => gente(j).filter((v) => v.p.datos.hijo && esNino(v.p.datos));
    const despierto = (v: Visitante) => !v.p.datos.viaja && v.p.animo !== 'duerme' && v.p.animo !== 'llega';
    const libre = (v: Visitante) => despierto(v) && (!v.p.cita || v.p.cita === gatean.get(v.p.datos.id)?.cita);
    const enCasa = (j: Juego) => !!casaDe(j)?.aca()?.cama;
    const nombreDe = (id: string) => r.def(r.num(id)).nombre;
    const luego = (falta: number, hace: () => void) => { cola.push({ falta, hace }); };
    const refrescar = (j: Juego) => j.eventos.emitir('contadores', undefined);
    const decir = (j: Juego, v: Visitante, texto: string, signo = '💬', como: 'encanta' | 'bien' | 'mal' = 'bien') => { tratoDe(j)?.expresar(v.charla, signo, como); j.avisar(`${v.p.datos.nombre}: «${texto}»`, 5000); };
    const hoja = (j: Juego, v: Visitante, parrafos: string[], opciones: Opcion[] = [{ texto: 'Está bien' }], avance = { texto: dibujados(corazones(v.p.datos)), parte: v.p.datos.amistad / 100 }) => j.hablar({ nombre: v.p.datos.nombre, color: ROSA, avance, parrafos, opciones });
    const alegrar = (j: Juego, v: Visitante, k = 16) => { const [x, y, z] = v.p.centro; j.render.particulas.estallar([x - 0.5, y + 0.4, z - 0.5], { arriba: '#ff7d8f', lado: '#ffd0d6' }, k); [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.25, onda: 'triangle', volumen: 0.07, demora: i * 0.09 })); };
    const bien = (j: Juego, puntos: number) => { for (const cual of ['compania', 'diversion']) j.eventos.emitir('necesidad', { cual, puntos }); };
    const empezar = (j: Juego, e: Encuentro) => { ahora = e; refrescar(j); };

    /* ---- La pareja ---- */
    const gesto = (j: Juego, que: Gesto): void => {
      if (!g.con) return;
      const antes = comoEstan(g.armonia);
      acercarse(g, que);
      if (cumplen(g, dia(j)) && FESTEJA.includes(que) && !g.hoy.includes('aniversario')) {
        acercarse(g, 'aniversario');
        const v = pareja(j), da = r.existe(ORO) ? ORO : MONEDA;
        if (v) luego(2.5, () => { j.inventario.sumar(r.num(da), 2); alegrar(j, v, 30); decir(j, v, `Feliz aniversario. Esto es para vos. (Recibiste 2 × ${nombreDe(da)})`, '♥', 'encanta'); });
        anotar(puente(j)!.reino.vida, `Festejaron ${plural(dia(j) - g.juntos, 'día')} de vivir juntos.`);
      }
      if (comoEstan(g.armonia) !== antes) refrescar(j);
    };
    /** Pone al día con quién vive y con quién está de novio, según lo que diga el pueblo. */
    const alDia = (j: Juego): void => {
      const p = puente(j);
      if (!p) return;
      const l = datos(j), d = l.find((x) => x.id === p.reino.vida.pareja), id = d ? idDe(d) : null;
      if (id && g.con !== id) {
        const recien = g.novio === id;
        mudarse(g, id, dia(j));
        if (recien) luego(9, () => j.avisar(`Falta el casamiento. De día, y cuando quieras, elegí «Nosotros» en la rueda de ${d!.nombre}.`, 7500));
      } else if (!id && g.con) Object.assign(g, { con: null, roce: null, boda: false });
      const n = l.find((x) => idDe(x) === g.novio);
      if (g.novio && !n) g.novio = null;
      p.reservados.clear();
      if (n) p.reservados.add(n.id);
    };
    const ponerseDeNovios = (j: Juego, v: Visitante): void => {
      const d = v.p.datos, id = idDe(d), p = puente(j)!;
      if (g.novio || p.reino.vida.pareja !== null) return;
      if (tratoDe(j)?.enojado(v.charla.persona!) || p.celosos.has(d.id)) { v.charla.persona?.reaccionar?.('niega'); return hoja(j, v, ['Hoy no es un buen día para hablar de esto. Preguntame mañana.']); }
      if (!aceptaNovios(corazones(d), tratoDe(j)?.chispa(id) ?? 0)) { v.charla.persona?.reaccionar?.('niega'); return hoja(j, v, [NO_NOVIOS]); }
      g.novio = id;
      g.desde = dia(j);
      alDia(j);
      querer(d, 6);
      tratoDe(j)?.encender(id, 20);
      v.charla.persona?.reaccionar?.('abraza');
      alegrar(j, v, 30);
      anotar(p.reino.vida, `${d.nombre} y vos se pusieron de novios.`);
      hoja(j, v, [elegir(SI_NOVIOS), 'Con 5 corazones y un anillo ya podemos pensar en una casa para los dos.'], [{ texto: 'Vamos despacio' }]);
      refrescar(j);
      j.guardar();
    };
    const loNuestro = (j: Juego, v: Visitante): void => {
      const d = v.p.datos, n = dia(j) - g.desde;
      hoja(j, v, [n ? `Ya van ${plural(n, 'día')} de novios. Los cuento, no te rías.` : 'Todavía no lo puedo creer.', corazones(d) >= 5 ? 'Si algún día me lo preguntás, ya sé qué te voy a contestar.' : 'Invitame a salir, vení a comer, contame cosas. Así se hace.'], [
        { texto: 'Te quiero', accion: () => { v.charla.persona?.reaccionar?.('abraza'); decir(j, v, 'Y yo a vos.', '♥', 'encanta'); } },
        { texto: 'Prefiero que seamos amigos', accion: () => hoja(j, v, ['¿Lo pensaste bien?'], [{ texto: 'No, me equivoqué' }, { texto: 'Sí, es lo mejor', accion: () => {
          g.novio = null; alDia(j); d.amistad = Math.min(d.amistad, 60); tratoDe(j)?.encender(idDe(d), -100);
          v.charla.persona?.reaccionar?.('niega');
          anotar(puente(j)!.reino.vida, `${d.nombre} y vos dejaron de estar de novios.`);
          hoja(j, v, ['Me va a llevar unos días. Pero gracias por decírmelo de frente.']);
          refrescar(j); j.guardar();
        } }]) },
      ]);
    };

    /* ---- Comer en familia ---- */
    const comida = (j: Juego): 'desayuno' | 'cena' | null => (j.esNoche ? null : j.hora < DESAYUNO ? 'desayuno' : j.hora >= CENA ? 'cena' : null);
    const comer = (j: Juego, cual: 'desayuno' | 'cena'): void => {
      const casa = casaDe(j)?.aca(), l = [...(pareja(j) ? [pareja(j)!] : []), ...chicos(j)].filter(libre);
      if (ahora || !casa?.cama || g.hoy.includes(cual)) return;
      if (!l.length) return j.avisar('Ahora nadie de tu familia puede sentarse a comer. Probá en un rato.', 4500);
      // El desayuno lo pone la casa si alguien cocina o si están muy unidos.
      const invita = cual === 'desayuno' && !!g.con && !g.roce && (g.tarea === 'cocina' || g.armonia >= UNIDOS), bocas = l.length + 1;
      const hay = Object.keys(RACIONES).filter((id) => r.existe(id) && j.inventario.cuentaDe(id) > 0).sort((a, b) => RACIONES[a]! - RACIONES[b]!), total = hay.reduce((s, id) => s + RACIONES[id]! * j.inventario.cuentaDe(id), 0);
      if (!invita && total < bocas) return hoja(j, l[0]!, [`Somos ${bocas} y en la mochila tenés comida para ${total}. Traé algo más y ponemos la mesa.`]);
      let falta = invita ? 0 : bocas;
      for (const id of hay) while (falta > 0 && j.inventario.cuentaDe(id) > 0) { j.inventario.gastar(r.num(id), 1); falta -= RACIONES[id]!; }
      // Se anota al servir; al terminar, `gesto` lo cuenta para la pareja.
      g.hoy.push(cual);
      j.avisar(invita ? 'La mesa ya está puesta. ¡A desayunar!' : `¡A la mesa! Pusiste comida para ${bocas}.`, 4000);
      empezar(j, new Mesa(l, casa, j, casaDe(j)!.asientos(), cual, (v, t, s, k) => decir(j, v, t, s, k), (estan) => {
        if (!estan.length) return j.avisar('La mesa quedó servida y sin nadie.', 4500);
        g.hoy = g.hoy.filter((x) => x !== cual);
        if (estan.some((v) => idDe(v.p.datos) === g.con)) gesto(j, cual); else g.hoy.push(cual);
        for (const v of estan) { querer(v.p.datos, 3); if (etapaDe(v.p.datos) === 'bebe') crianzaDe(g, idDe(v.p.datos)).mimado = true; }
        j.eventos.emitir('jugador:come', { puntos: 4 });
        bien(j, 8 + estan.length * 6);
        j.eventos.emitir('logro', { que: 'mesa' });
        j.avisar(estan.length > 1 ? 'Qué lindo comer así, en familia.' : `Qué lindo comer con ${estan[0]!.p.datos.nombre}.`, 4500);
        j.guardar();
      }));
    };
    const mesa = (j: Juego): Opcion[] => { const c = comida(j); return c && enCasa(j) && !ahora && !g.hoy.includes(c) ? [{ texto: c === 'cena' ? 'Cenar en familia' : 'Desayunar en familia', accion: () => comer(j, c) }] : []; };

    /* ---- El casamiento ---- */
    const casarse = (j: Juego, v: Visitante): void => {
      const p = puente(j)!, d = v.p.datos, pueblo = p.reino.pueblos.find((x) => x.gente.includes(d)), plaza = pueblo?.estandarte, no = j.esNoche || j.hora > 0.4 ? 'Ya es tarde para juntar a todos. Mejor mañana, temprano.' : ahora || v.p.cita ? 'Ahora estamos en otra cosa. Después.' : !plaza ? 'Falta el estandarte: nos casamos ahí, delante de todo el pueblo.' : '';
      if (no || !plaza) return hoja(j, v, [no]);
      const l = [...p.gente(plaza)].filter((q) => q === v || (libre(q) && etapaDe(q.p.datos) !== 'bebe' && !p.celosos.has(q.p.datos.id)));
      hoja(j, v, ['¿Hoy? ¿Ahora? …¡Sí! Voy a avisarle a todo el mundo.', l.length > 1 ? `Nos casamos junto al estandarte de ${pueblo!.nombre}. ${l.length > 2 ? `Vienen ${l.length - 1} personas` : `Viene ${l.find((q) => q !== v)!.p.datos.nombre}`}.` : `Nos casamos junto al estandarte de ${pueblo!.nombre} a solas, vos y yo.`], [{ texto: 'Mejor otro día' }, { texto: '¡Vamos!', accion: () => {
        if (ahora) return;
        const b: Boda = new Boda(l, v, plaza, j, (q, t, s, k) => decir(j, q, t, s, k), {
          votos: () => votos(j, v, b),
          corta: () => j.avisar('El casamiento quedó para otro día.', 4500),
          fin: (estan) => {
            const da = estan.filter((q) => corazones(q.p.datos) >= 2 && !esNino(q.p.datos)).length * REGALO;
            for (const q of estan) querer(q.p.datos, 5);
            if (da) { j.inventario.sumar(r.num(MONEDA), da); j.avisar(`Entre los invitados juntaron ${da} monedas para la casa.`, 5500); }
            j.guardar();
          },
        });
        empezar(j, b);
        j.avisar('Andá al estandarte: ahí te esperan.', 5500);
      } }]);
    };
    const votos = (j: Juego, v: Visitante, b: Boda): void => {
      const d = v.p.datos, si = (respuesta: string) => () => {
        b.si();
        g.boda = true;
        gesto(j, 'boda');
        g.roce = null;
        querer(d, 20);
        const p = puente(j)!, [x, y, z] = v.p.centro;
        for (const color of ['#ffffff', '#ffd0d6', '#ffd36b'] as const) j.render.particulas.estallar([x - 0.5, y + 1.6, z - 0.5], { arriba: color, lado: color }, 45);
        [392, 494, 587, 784, 988, 1175, 1568].forEach((tono, i) => sonar({ tono, dura: 0.9, volumen: 0.08, demora: i * 0.16 }));
        v.charla.persona?.reaccionar?.('abraza');
        for (const q of b.gente) if (q !== v) q.charla.persona?.reaccionar?.('baila');
        p.festejar(j, p.reino.pueblos.find((o) => o.gente.includes(d))!.id);
        anotar(p.reino.vida, `${d.nombre} y vos se casaron delante de todo el pueblo.`);
        bien(j, 60);
        j.eventos.emitir('logro', { que: 'boda', quien: idDe(d) });
        decir(j, v, respuesta, '♥', 'encanta');
        refrescar(j);
        j.guardar();
      };
      hoja(j, v, ['Vine buscando un lugar donde empezar de nuevo, y te encontré a vos.', 'Quiero todos los amaneceres que nos toquen. ¿Y vos?'], [
        { texto: 'Donde estés vos, está mi casa', accion: si('Entonces ya llegamos.') },
        { texto: 'Prometo no dejar más las botas en la puerta', accion: si('¡Hay testigos! ¡Lo escucharon todos!') },
        { texto: 'Sí. Mil veces sí', accion: si('Con una me alcanzaba. Pero me gustan las mil.') },
        { texto: 'Esperá, me tiemblan las manos', accion: () => b.dudar() },
      ]);
    };

    /* ---- «Nosotros» ---- */
    const estado = () => ({ texto: `Están ${comoEstan(g.armonia)}`, parte: g.armonia / 100 });
    const nosotros = (j: Juego, v: Visitante): void => {
      const hoy = dia(j), n = hoy - g.juntos;
      hoja(j, v, [
        ...(g.roce ? [ROCES_TEXTO[g.roce.motivo]] : [g.armonia >= UNIDOS ? 'Me levanto y lo primero que pienso es que tuve suerte.' : g.armonia >= 40 ? 'Estamos bien. Con un ratito por día alcanza para estar mejor.' : 'Últimamente nos cruzamos y nada más. Quiero que volvamos a hacer cosas juntos.']),
        ...(cumplen(g, hoy) ? [`Hoy hace ${plural(n, 'día')} que vivimos juntos. Un regalo, una cita o una cena, y me hacés feliz.`] : []),
        `De la casa se ocupa así: ${TAREAS[g.tarea].nombre.toLowerCase()}.`,
      ], [
        { texto: 'Nada más, seguí con lo tuyo' },
        ...(g.roce ? [{ texto: 'Hablar de lo que pasa', accion: () => hablarlo(j, v) }] : []),
        ...(g.boda ? [] : [{ texto: '¿Hacemos el casamiento?', accion: () => casarse(j, v) }]),
        ...mesa(j),
        { texto: '¿Quién hace qué en casa?', accion: () => tareas(j, v) },
        ...(g.tarea !== 'juntos' && !g.hoy.includes('ayudar') ? [{ texto: 'Hoy te doy una mano', accion: () => { gesto(j, 'ayudar'); j.eventos.emitir('necesidad', { cual: 'energia', puntos: -10 }); alegrar(j, v); decir(j, v, 'Entre dos se hace en la mitad. Y más divertido.', '♥', 'encanta'); j.guardar(); } }] : []),
      ], estado());
    };
    const hablarlo = (j: Juego, v: Visitante): void => {
      const { roce } = g;
      if (!roce) return;
      if (roce.hablo === dia(j)) return hoja(j, v, [TODAVIA[1]!]);
      hoja(j, v, [ROCES_TEXTO[roce.motivo]], [{ texto: 'Mejor después' }, ...(Object.keys(SALIDAS) as Salida[]).map((s): Opcion => ({ texto: SALIDAS[s], accion: () => {
        const si = arreglar(g, caracterDe(v.p.datos.semilla), s, dia(j), Math.random);
        v.charla.persona?.reaccionar?.(si ? 'abraza' : 'niega');
        if (si) { alegrar(j, v, 24); querer(v.p.datos, 4); }
        hoja(j, v, [si ? ARREGLADO[s] : elegir(TODAVIA)], undefined, estado());
        refrescar(j);
        j.guardar();
      } }))], estado());
    };
    const tareas = (j: Juego, v: Visitante): void => hoja(j, v, ['¿Cómo nos repartimos? Lo que me toque, lo hago con ganas si estamos bien.', `Ahora: ${TAREAS[g.tarea].nombre.toLowerCase()}. ${TAREAS[g.tarea].dice}`], [
      { texto: 'Dejarlo así' },
      ...(Object.keys(TAREAS) as Tarea[]).filter((t) => t !== g.tarea && (t !== 'crianza' || chicos(j).length)).map((t): Opcion => ({ texto: TAREAS[t].nombre, accion: () => { g.tarea = t; j.guardar(); hoja(j, v, [`Dale. ${TAREAS[t].dice}`, 'Empiezo mañana.'], [{ texto: 'Gracias' }], estado()); } })),
    ], estado());

    /* ---- Criar ---- */
    const criar = (j: Juego, v: Visitante): void => {
      const d = v.p.datos, c = crianzaDe(g, idDe(d)), etapa = etapaDe(d), veta = vetaDe(c), falta = CRECE - d.edad!;
      const crece = `${etapa === 'bebe' ? 'Es un' : 'Está'} ${ETAPAS[etapa]}. Crece en ${plural(falta, 'día')}.`;
      if (etapa === 'bebe') {
        const cuidar = (texto: string) => { c.mimado = true; querer(d, 5); alegrar(j, v); v.charla.persona?.reaccionar?.('abraza'); bien(j, 10); decir(j, v, texto, '♥', 'encanta'); refrescar(j); j.guardar(); };
        const come = Object.keys(RACIONES).filter((id) => r.existe(id) && j.inventario.cuentaDe(id)).sort((a, b) => RACIONES[a]! - RACIONES[b]!)[0];
        return hoja(j, v, [crece, c.mimado ? 'Hoy ya tuvo todos los mimos del mundo.' : 'Te mira y levanta los brazos.'], [{ texto: 'Dejar que juegue' }, ...(c.mimado ? [] : [
          { texto: 'Acunar un rato', accion: () => cuidar(MIMOS.bebe) },
          { texto: 'Darle de comer', ...(come ? {} : { apagada: 'No llevás comida' }), accion: () => { if (come && j.inventario.gastar(r.num(come))) cuidar('(Come la mitad. La otra mitad la tenés en la cara.)'); } },
        ]), ...mesa(j)]);
      }
      hoja(j, v, [
        crece,
        c.pide ? `Hoy tiene ganas de una cosa: ${VETAS[c.pide].pide}.` : c.hoy.length ? 'Hoy ya hicieron algo juntos.' : etapa === 'adolescencia' ? elegir(ADOLESCENTE) : '¿Qué hacemos? ¿Qué hacemos? ¿Qué hacemos?',
        veta ? `En lo que más crece: ${LISTA.filter((x) => c.puntos[x]).sort((a, b) => c.puntos[b] - c.puntos[a]).map((x) => `${VETAS[x].nombre.toLowerCase()} ${c.puntos[x]}`).join(', ')}. ${totalDe(c) + c.mimos * 2 >= MAESTRO ? 'Va a ser increíble en lo suyo.' : totalDe(c) + c.mimos * 2 >= SABE ? 'Ya sabe bastante.' : ''}`.trim() : 'Lo que le enseñes ahora decide de qué va a trabajar.',
      ], [
        { texto: 'Después jugamos' },
        ...LISTA.map((x): Opcion => { const t = traba(c, x); return { texto: `${VETAS[x].signo} ${VETAS[x].hacer}`, ...(t ? { apagada: t } : {}), accion: () => juntos(j, v, x) }; }),
        ...(ahora || !libre(v) || j.esNoche ? [] : [{ texto: 'Salir de paseo', accion: () => pasear(j, v) }]),
        ...mesa(j),
      ]);
    };
    const juntos = (j: Juego, v: Visitante, x: Veta): void => {
      const d = v.p.datos, c = crianzaDe(g, idDe(d)), queria = c.pide === x, k = ensenar(c, x);
      if (!k) return;
      querer(d, queria ? 8 : 4);
      v.p.atender();
      v.charla.persona?.reaccionar?.(x === 'curiosidad' ? 'asiente' : x === 'alegria' ? 'baila' : 'rie');
      j.render.gesto(x === 'mana' ? 'da' : 'acaricia');
      alegrar(j, v, queria ? 34 : 16);
      bien(j, queria ? 22 : 14);
      decir(j, v, elegir(HACEN[x]), VETAS[x].signo, 'encanta');
      j.eventos.emitir('logro', { que: 'crianza', quien: idDe(d), cosa: x });
      refrescar(j);
      j.guardar();
    };
    const pasear = (j: Juego, v: Visitante): void => {
      if (ahora) return;
      const d = v.p.datos;
      empezar(j, new Paseo(v, j, (q, t, s, k) => decir(j, q, t, s, k), (como) => j.avisar(como === 'noche' ? `Se hizo de noche: ${d.nombre} vuelve a casa a dormir.` : como === 'perdido' ? `${d.nombre} se cansó de seguirte y vuelve a casa.` : `Terminó el paseo con ${d.nombre}.`, 4500)));
      decir(j, v, '¡Vamos! ¿A dónde? ¡No me digas! ¡Decime!', '🧭', 'encanta');
      luego(6, () => j.avisar('Mientras te sigue aprende de lo que hacés: explorar, construir, cosechar, tocar música.', 6500));
    };

    /* ---- Cada mañana ---- */
    const dejar = (id: string | undefined, k: number, de: string) => { if (id && r.existe(id)) g.deja.push({ id, k, de }); if (g.deja.length > 4) g.deja.shift(); };
    const amanecer = (j: Juego): void => {
      const hoy = dia(j), v = pareja(j), d = v?.p.datos, p = puente(j)!, casa = p.reino.miCama, vive = !!d?.cama && !!casa, novedades: string[] = [];
      celosa = false;
      if (g.con && d) {
        const { roce } = amanecerPareja(g, hoy, Math.random);
        if (roce) novedades.push(`${d.nombre} está mal por algo. Elegí «Nosotros» en su rueda y hablen.`);
        else if (cumplen(g, hoy)) novedades.push(`Hoy hace ${plural(hoy - g.juntos, 'día')} que vivís con ${d.nombre}. Un regalo, una cita o una cena lo festejan.`);
        if (vive && !g.roce && g.armonia >= AYUDA) {
          if (g.tarea === 'cocina') { const l = PLATOS.filter(([id]) => r.existe(id)), x = l[hoy % Math.max(1, l.length)]; dejar(x?.[0], x?.[1] ?? 0, d.nombre); }
          if (g.tarea === 'huerta') { const l = COSECHA.filter(([id]) => r.existe(id)), x = l[hoy % Math.max(1, l.length)]; dejar(x?.[0], x?.[1] ?? 0, d.nombre); }
          if (g.tarea === 'afuera') dejar(MONEDA, GANA, d.nombre);
        }
      } else g.hoy = [];
      const ids = new Set<string>(), ayuda = !!d && !g.roce && g.tarea === 'crianza';
      for (const q of datos(j)) {
        if (!q.hijo) continue;
        const id = idDe(q);
        ids.add(id);
        if (!esNino(q)) {
          const veta = g.hijos[id] && vetaDe(g.hijos[id]);
          if (veta && !q.viaja && (hoy + q.id) % VUELVE === 0) { const x = TRAE[veta].filter(([o]) => r.existe(o)); if (x.length) dejar(...x[hoy % x.length]!, q.nombre); }
          continue;
        }
        const c = crianzaDe(g, id), sin = etapaDe(q) === 'bebe' && !c.mimado && !ayuda;
        amanecerHijo(c, etapaDe({ edad: q.edad! - 1 }), etapaDe(q), ayuda, Math.random);
        if (sin && hoy > 1 && q.edad! > -2) novedades.push(`${q.nombre} extrañó tus mimos ayer.`);
        else if (c.pide) novedades.push(`${q.nombre} hoy quiere una cosa: ${VETAS[c.pide].pide}.`);
      }
      for (const id of Object.keys(g.hijos)) if (!ids.has(id)) delete g.hijos[id];
      novedades.slice(0, 2).forEach((t, i) => luego(14 + i * 8, () => j.avisar(t, 6500)));
    };
    /** Lo que dejaron en la mesa se encuentra al estar en casa. */
    const encontrar = (j: Juego): void => {
      const x = g.deja.shift();
      if (!x) return;
      j.inventario.sumar(r.num(x.id), x.k);
      const suyo = datos(j).find((d) => d.nombre === x.de && d.hijo);
      j.avisar(suyo ? `${x.de}: «${elegir(REGALO_GRANDE)}» (${x.k} × ${nombreDe(x.id)})` : x.id === MONEDA ? `${x.de} dejó ${x.k} monedas de su trabajo en la mesa.` : `${x.de} te dejó algo en la mesa: ${x.k} × ${nombreDe(x.id)}.`, 5000);
      sonar({ tono: 520, hasta: 780, dura: 0.14, onda: 'triangle', volumen: 0.07 });
      j.guardar();
    };
    /** Los bebés no salen de casa: gatean de un lado a otro. */
    const cuidar = (j: Juego, dt: number): void => {
      const l = chicos(j).filter((v) => etapaDe(v.p.datos) === 'bebe');
      for (const id of gatean.keys()) if (!l.some((v) => v.p.datos.id === id)) { const v = gente(j).find((x) => x.p.datos.id === id), c = gatean.get(id)!.cita; if (v?.p.cita === c) v.p.cita = null; gatean.delete(id); }
      for (const v of l) {
        const x = gatean.get(v.p.datos.id);
        if (x) x.falta -= dt;
        if (!libre(v) || j.esNoche || (x && x.falta > 0)) continue;
        const casa = casaDe(j)?.hogar(), c = casa && rincones(j, casa.casa);
        const cita: Cita = { lugares: c?.length ? [elegir(c)] : [], estado: 'va', paso: 0.8 };
        gatean.set(v.p.datos.id, { cita, falta: GATEA + Math.random() * 6 });
        if (cita.lugares.length) v.p.citar(cita);
      }
    };

    /* ---- Lo que se suma a la rueda y al diario ---- */
    const opciones = (j: Juego, v: Visitante): Opcion[] => {
      const d = v.p.datos, { vida, lazos } = puente(j)!.reino, id = idDe(d);
      if (ahora instanceof Paseo && ahora.v === v) { const s = ahora; return [{ texto: 'Volver a casa', signo: '🏠', accion: () => { s.cortar(); if (ahora === s) ahora = null; decir(j, v, '¿Ya? Bueno. ¡Mañana otra vez!', '👋'); refrescar(j); } }]; }
      if (ahora?.gente.includes(v)) return [];
      if (d.hijo && esNino(d)) return [{ texto: 'Pasar un rato', signo: '🧸', accion: () => criar(j, v) }];
      if (d.id === vida.pareja) return [{ texto: 'Nosotros', signo: '🏠', accion: () => nosotros(j, v) }];
      if (g.novio === id) return [{ texto: 'Lo nuestro', signo: '💞', accion: () => loNuestro(j, v) }];
      if (d.hijo || g.novio || vida.pareja !== null || enamorado(lazos, d.id) || corazones(d) < 3) return [];
      return [{ texto: '¿Somos novios?', signo: '💞', accion: () => ponerseDeNovios(j, v) }];
    };
    const renglones = (j: Juego): { titulo: string; detalle: string; listo: boolean }[] => {
      if (ahora) return [{ titulo: ahora instanceof Paseo ? 'Paseo:' : ahora instanceof Boda ? 'Casamiento:' : 'A la mesa:', detalle: ahora.renglon(), listo: false }];
      const l = chicos(j), pide = l.find((v) => g.hijos[idDe(v.p.datos)]?.pide), bebe = l.find((v) => etapaDe(v.p.datos) === 'bebe' && !g.hijos[idDe(v.p.datos)]?.mimado), v = pareja(j);
      const que = g.con && v && g.roce ? `${v.p.datos.nombre} quiere hablar con vos` : pide ? `${pide.p.datos.nombre} quiere ${VETAS[g.hijos[idDe(pide.p.datos)]!.pide!].pide}` : bebe ? `${bebe.p.datos.nombre} quiere mimos` : enCasa(j) && g.con && v ? `con ${v.p.datos.nombre} están ${comoEstan(g.armonia)}` : '';
      return que ? [{ titulo: 'Familia:', detalle: que, listo: !g.roce && !pide && !bebe }] : [];
    };

    r.nota({ id: 'hogar', renglones });
    r.sistema({
      id: 'hogar',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        ahora = null; cola = []; renglon = ''; mira = 0; celosa = false; puestos = 0;
        gatean.clear();
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        e.on('mundo:listo', () => {
          const p = puente(j);
          if (!p) return;
          p.propone = (d) => g.novio === idDe(d);
          p.crece = (d) => {
            const c = g.hijos[idDe(d)];
            if (!c) return '';
            const x = crecer(c, (o) => posible(r, o), Math.random);
            if (x.oficio) d.oficio = x.oficio;
            d.nivel = Math.max(d.nivel, x.nivel);
            querer(d, x.carino);
            return x.veta ? ` ${VETAS[x.veta].crecio}.${x.nivel ? ` ${x.nivel > 1 ? 'Empieza haciendo su oficio como nadie' : 'Ya sabe bastante de su oficio'}.` : ''}` : '';
          };
          p.diario.push((q) => {
            const v = pareja(q), l = chicos(q);
            return v || l.length ? [{ texto: 'Tu casa y los tuyos', accion: () => q.hablar({ nombre: 'Tu casa', color: '#e9d3a8', ...(v ? { avance: estado() } : {}), parrafos: [
              ...(v ? [`Con ${v.p.datos.nombre} viven juntos hace ${plural(dia(q) - g.juntos, 'día')}. ${TAREAS[g.tarea].nombre}: ${TAREAS[g.tarea].dice.toLowerCase()}`, ...(g.boda ? [] : ['Todavía no festejaron el casamiento.'])] : []),
              ...l.map((x) => { const c = crianzaDe(g, idDe(x.p.datos)), veta = vetaDe(c); return `${x.p.datos.nombre}, ${ETAPAS[etapaDe(x.p.datos)]}. ${veta ? `En lo que más crece: ${VETAS[veta].nombre.toLowerCase()}.` : 'Todavía no se sabe qué le va a gustar.'}`; }),
            ], opciones: [{ texto: 'Bien' }] }) }] : [];
          });
          tratoDe(j)?.extras.push((q, quien: Interactuable) => { const v = gente(q).find((x) => x.charla === quien); return v ? opciones(q, v) : []; });
          alDia(j);
        });
        e.on('trato', ({ accion, id, resultado }) => {
          if (id === g.con) {
            if (accion === 'discutir' && resultado !== 'encanta') { alejarse(g, DISCUTIR); if (!g.roce && g.armonia < 50) g.roce = { motivo: 'discusion', dia: dia(j), hablo: -1 }; } else if (resultado !== 'mal' && esGesto(accion)) gesto(j, accion);
          }
          const c = g.hijos[id];
          if (c && resultado !== 'mal' && (accion === 'abrazo' || accion === 'jugar') && !c.mimado) { c.mimado = true; refrescar(j); }
        });
        const aprende = (que: string) => {
          if (!(ahora instanceof Paseo)) return;
          const { v } = ahora, u = j.jugador.pos, q = v.p.cuerpo.pos;
          if (Math.hypot(u[0] - q[0], u[2] - q[2]) > 16) return;
          const x = mirar(crianzaDe(g, idDe(v.p.datos)), que);
          if (x) luego(1.5, () => decir(j, v, DICE[x], VETAS[x].signo, 'encanta'));
        };
        e.on('logro', ({ que, quien }) => { if (quien && quien === g.con && (que === 'comida' || que === 'cita' || que === 'regalar')) gesto(j, que); aprende(que); });
        e.on('bloque:poner', () => { if (ahora instanceof Paseo && ++puestos % 8 === 0) aprende('construir'); });
        e.on('jugador:durmio', () => {
          const v = pareja(j), d = v?.p.datos;
          if (!g.con || !d?.cama || !igual(puente(j)!.reino.miCama, j.jugador.nacer.map(Math.floor) as [number, number, number])) return;
          gesto(j, 'dormir');
          if (g.armonia >= UNIDOS && !j.creativo) necesidadesDe(j)?.mimar(6);
        });
      },
      actualizar(j, dt) {
        const p = puente(j);
        if (!p) return;
        for (const x of cola) x.falta -= dt;
        const listo = cola.find((x) => x.falta <= 0);
        if (listo) { cola = cola.filter((x) => x !== listo); listo.hace(); }
        const hoy = dia(j);
        if (hoy !== g.dia) { const primera = !g.dia; g.dia = hoy; alDia(j); if (!primera) { amanecer(j); refrescar(j); } }
        if (ahora && !ahora.actualizar(j, dt)) { ahora = null; refrescar(j); }
        cuidar(j, dt);
        if ((mira -= dt) > 0) return;
        mira = 1.5;
        alDia(j);
        const v = pareja(j);
        if (v && !celosa && p.celosos.has(v.p.datos.id)) { celosa = true; alejarse(g, CELOS); g.roce ??= { motivo: 'celos', dia: hoy, hablo: -1 }; }
        if (g.deja.length && !cola.length && enCasa(j) && !j.creativo) encontrar(j);
        const t = JSON.stringify(renglones(j));
        if (t !== renglon) { renglon = t; refrescar(j); }
      },
    });
  },
} satisfies Paquete;
