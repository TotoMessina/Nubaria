import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { casaDe, type Mirada } from '../casa/index';
import { rincones, type Visitante } from '../casa/visitas';
import { yCon } from '../pueblo/convivencia';
import { COMIDA } from '../pueblo/economia';
import { acercar, amigar, buscar, lazoDe, pelear, recordar } from '../pueblo/lazos';
import { llamar } from '../personaje/rasgos';
import type { Puente } from '../pueblo/puente';
import { anotar as anotarVida, corazones, dibujados, esNino, gustoDe, idDe, querer } from '../pueblo/vida';
import { tratoDe } from '../trato/index';
import { Comida, Fiesta, Salida, type Encuentro } from './encuentros';
import { aVos, celoso, COME, elegir, entreVecinos, FINAL, NO, SI } from './frases';
import { aceptaComer, aceptaSalir, anotar, CADA_FIESTA, calmar, celar, celosEntreVecinos, contar, DEJA, DUELE, enfriar, esRomance, EFECTO, finalDe, gustaComer, leDaCelos, leer, nuevo, repartir, sabe, sumaCita, type Chisme, type Guardado, type Invitado, type Tema } from './reglas';

type Opcion = Dialogo['opciones'][number];
const CALIDO = '#ffd9a0';
/** Metros a los que alguien ve lo que se hace, y a los que se escucha a otros charlar. */
const VE = 11, OYE = 8, JUNTOS = 2.8;
/** Segundos entre que se escucha un chisme y otro, y desde el amanecer hasta la primera novedad. */
const ENTRE = 45, NOVEDAD = 26;
/** Gente en una fiesta, y nivel de la casa que hace falta. */
const MIN = 2, MAX = 8, LINDA = 2;
/** Lo que se cuenta aunque nadie lo haya visto. */
const HAZANAS: Readonly<Record<string, Tema>> = { cueva: 'cueva', faro: 'faro', cofre: 'cofre', casa: 'casa' };

/** La vida entre la gente: celos, chismes de lo que hace quien juega, comidas, fiestas y citas. */
export default {
  id: 'social',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, ahora: Encuentro | null = null, renglon = '', mira = 0, silencio = 0, perdon = -1;
    /** Lo que se dice un rato después, para no tapar lo que se acaba de decir. */
    let cola: { falta: number; hace(): void }[] = [];
    const contados = new Set<string>();
    const puente = (j: Juego) => j.datos.pueblo as Puente | undefined, dia = (j: Juego) => puente(j)?.reino.vida.dia ?? 0;
    const gente = (j: Juego): Visitante[] => { const p = puente(j); return p ? p.reino.pueblos.flatMap((x) => (x.estandarte ? [...p.gente(x.estandarte)] : [])) : []; };
    const buscarA = (j: Juego, id: string) => gente(j).find((v) => idDe(v.p.datos) === id);
    const despierto = (v: Visitante) => !v.p.datos.viaja && v.p.animo !== 'duerme' && v.p.animo !== 'llega';
    const luego = (falta: number, hace: () => void) => { cola.push({ falta, hace }); };
    const decir = (j: Juego, v: Visitante, texto: string, signo = '💬', como: 'encanta' | 'bien' | 'mal' = 'bien') => { tratoDe(j)?.expresar(v.charla, signo, como); j.avisar(`${v.p.datos.nombre}: «${texto}»`, 5000); };

    /* ---- Lo que se ve y lo que se cuenta ---- */
    const seVen = (j: Juego, a: Readonly<Vec3>, b: Readonly<Vec3>): boolean => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(d * 2);
      for (let i = 1; i < n; i++) { const k = i / n; if (j.mundo.cubo(Math.floor(a[0] + (b[0] - a[0]) * k), Math.floor(a[1] + 1.5 + (b[1] - a[1]) * k), Math.floor(a[2] + (b[2] - a[2]) * k))) return false; }
      return true;
    };
    const testigos = (j: Juego, sobre: string): Visitante[] => gente(j).filter((v) => { const p = v.p.cuerpo.pos, u = j.jugador.pos; return idDe(v.p.datos) !== sobre && despierto(v) && Math.hypot(p[0] - u[0], p[2] - u[2]) < VE && Math.abs(p[1] - u[1]) < 4 && seVen(j, u, p); });
    const alDia = (j: Juego) => { const c = puente(j)?.celosos; if (!c) return; c.clear(); for (const v of gente(j)) if (g.celos[idDe(v.p.datos)]) c.add(v.p.datos.id); };
    /** Alguien acaba de saber algo. `vio`: lo está viendo ahora. Devuelve si le dio celos. */
    const enterarse = (j: Juego, v: Visitante, c: Chisme, vio: boolean): boolean => {
      const d = v.p.datos, id = idDe(d), { vida, lazos } = puente(j)!.reino, pareja = vida.pareja === d.id;
      if (EFECTO[c.tema]) querer(d, EFECTO[c.tema]);
      if (esNino(d) || !leDaCelos(g, { id, pareja, chispa: tratoDe(j)?.chispa(id) ?? 0 }, c)) return false;
      celar(g, id, c.nombre, vida.dia);
      querer(d, -(pareja ? DUELE.pareja : DUELE.ilusion));
      const otro = buscarA(j, c.sobre)?.p.datos, l = otro && lazoDe(lazos, d, otro, vida.dia);
      if (l?.estado === 'nada' && Math.random() < 0.5) pelear(l, vida.dia, 'los celos');
      alDia(j);
      if (vio) luego(1.8, () => { v.p.atender(); v.charla.persona?.reaccionar?.('enoja'); decir(j, v, celoso('vio'), '💢', 'mal'); });
      return true;
    };
    const paso = (j: Juego, tema: Tema, sobre = '', nombre = ''): void => {
      if (!puente(j) || j.creativo) return;
      const l = testigos(j, sobre), recien = anotar(g, tema, dia(j), l.map((v) => idDe(v.p.datos)), sobre, nombre), c = g.chismes.find((x) => x.tema === tema && x.sobre === sobre && x.dia === dia(j))!;
      for (const v of l) if (recien.includes(idDe(v.p.datos))) enterarse(j, v, c, true);
    };
    const amanecer = (j: Juego): void => {
      const { reino } = puente(j)!, hoy = reino.vida.dia, todos = gente(j), novedades: string[] = [];
      enfriar(g, hoy);
      for (const p of reino.pueblos) {
        const suyos = todos.filter((v) => p.gente.includes(v.p.datos) && !v.p.datos.viaja);
        for (const { c, quien } of repartir(g, suyos.map((v) => ({ id: idDe(v.p.datos), num: v.p.datos.id })), reino.lazos, hoy, Math.random)) {
          const v = suyos.find((x) => idDe(x.p.datos) === quien)!;
          if (enterarse(j, v, c, false)) novedades.unshift(`${v.p.datos.nombre} se enteró de lo tuyo con ${c.nombre} y tiene celos. Escuchar, un abrazo o un regalo ayudan.`);
        }
        const x = celosEntreVecinos(reino.lazos, p.gente, hoy, Math.random), n = (id: number) => p.gente.find((d) => d.id === id)?.nombre ?? '';
        if (x) novedades.push(`${n(x.celoso)} tiene celos: dice que ${yCon(n(x.de), n(x.por))} pasan demasiado tiempo juntos.`);
      }
      alDia(j);
      novedades.slice(0, 2).forEach((t, i) => luego(NOVEDAD + i * 8, () => j.avisar(t, 6500)));
    };
    /** Dos vecinos charlando cerca: se escucha lo que se cuentan. */
    const escuchar = (j: Juego): void => {
      const u = j.jugador.pos, l = gente(j).filter((v) => (v.p.animo === 'quieto' || v.p.animo === 'sentado') && !v.p.datos.viaja && (v.p.datos.edad ?? 0) >= 0 && Math.hypot(v.p.cuerpo.pos[0] - u[0], v.p.cuerpo.pos[1] - u[1], v.p.cuerpo.pos[2] - u[2]) < OYE);
      for (const a of l) for (const b of l) {
        const [x, y] = [a.p.cuerpo.pos, b.p.cuerpo.pos], de = idDe(a.p.datos), al = idDe(b.p.datos);
        if (a === b || Math.hypot(x[0] - y[0], x[2] - y[2]) > JUNTOS || buscar(puente(j)!.reino.lazos, a.p.datos.id, b.p.datos.id)?.estado === 'pelea') continue;
        const c = sabe(g, de).find((q) => contar(q, de, al));
        if (!c) continue;
        silencio = ENTRE;
        a.charla.persona?.reaccionar?.('asiente');
        tratoDe(j)?.expresar(a.charla, '👂');
        j.avisar(`${a.p.datos.nombre} le cuenta a ${b.p.datos.nombre}: «${entreVecinos(c, c.saben[de]!.saltos)}»`, 5500);
        if (enterarse(j, b, c, false)) luego(4, () => { b.charla.persona?.reaccionar?.('enoja'); decir(j, b, celoso('supo', c.nombre), '💢', 'mal'); });
        return;
      }
    };
    const novedades = (j: Juego, v: Visitante): void => {
      const p = puente(j)!, { reino } = p, d = v.p.datos, id = idDe(d), l = sabe(g, id), nuevos = l.filter((c) => !contados.has(`${id}|${c.tema}|${c.sobre}|${c.dia}`)).slice(0, 2);
      for (const c of nuevos) contados.add(`${id}|${c.tema}|${c.sobre}|${c.dia}`);
      const nombre = (n: number) => reino.pueblos.flatMap((x) => x.gente).find((x) => x.id === n)?.nombre ?? 'alguien';
      const otros = reino.lazos.lazos.filter((x) => x.estado !== 'nada' && x.a !== d.id && x.b !== d.id), x = otros.length ? elegir(otros) : undefined, dos = x && yCon(nombre(x.a), nombre(x.b));
      const parrafos = [
        ...nuevos.map((c) => { const { de, saltos } = c.saben[id]!; return aVos(c, saltos, de ? buscarA(j, de)?.p.datos.nombre ?? null : null); }),
        ...(x ? [x.estado === 'pelea' ? `${dos} no se hablan. Fue por ${x.motivo || 'una pavada'}.` : x.estado === 'novios' ? `${dos} andan de novios. Se creen que nadie se da cuenta.` : `${dos} se casaron y siguen de la mano como el primer día.`] : []),
      ];
      j.hablar({ nombre: d.nombre, color: CALIDO, avance: { texto: dibujados(corazones(d)), parte: d.amistad / 100 }, parrafos: parrafos.length ? parrafos : ['Nada nuevo. Hacé algo, así tengo de qué hablar.'], opciones: [{ texto: nuevos.length ? 'Cómo corren las noticias' : 'Ya me voy a enterar' }] });
    };

    /* ---- Invitar ---- */
    const invitado = (j: Juego, v: Visitante): Invitado => { const q = v.charla.persona!, id = idDe(v.p.datos), t = tratoDe(j); return { corazones: corazones(v.p.datos), celoso: !!g.celos[id], enojado: t?.enojado(q) ?? false, pareja: !!q.pareja, chispa: t?.chispa(id) ?? 0, disponible: !!q.disponible }; };
    const contesta = (j: Juego, v: Visitante, parrafos: string[], opciones: Opcion[] = [{ texto: 'Está bien' }]) => j.hablar({ nombre: v.p.datos.nombre, color: CALIDO, avance: { texto: dibujados(corazones(v.p.datos)), parte: v.p.datos.amistad / 100 }, parrafos, opciones });
    const empezar = (j: Juego, e: Encuentro): void => { ahora = e; const c = casaDe(j); if (c) c.ocupada = !(e instanceof Salida); j.eventos.emitir('contadores', undefined); };
    const comer = (j: Juego, v: Visitante): void => {
      const d = v.p.datos, id = idDe(d), c = casaDe(j), casa = c?.hogar();
      if (!casa?.cama) return contesta(j, v, ['Me encantaría, pero ¿a dónde? Primero hacete una casa.']);
      const no = aceptaComer(invitado(j, v), dia(j) - (g.comio[id] ?? -9));
      if (no) { v.charla.persona?.reaccionar?.('niega'); return contesta(j, v, [NO[no]]); }
      contesta(j, v, [llamar(j, elegir(SI)), 'Voy para tu casa. Prepará dos porciones de algo rico.'], [{ texto: 'Te espero' }]);
      empezar(j, new Comida(v, casa, j, c!.asientos(), (q, t, s, k) => decir(j, q, t, s, k), () => { golpear(); j.avisar(`Llegó ${d.nombre}. Hablale para servir la comida.`, 6000); }, (comio) => { if (!comio) querer(d, -3); }));
    };
    const golpear = () => [0, 0.16, 0.32].forEach((demora) => sonar({ tono: 210, hasta: 130, dura: 0.07, onda: 'triangle', volumen: 0.11, demora }));
    const servir = (j: Juego, v: Visitante, m: Comida): void => {
      const d = v.p.datos, gusto = gustoDe(d, (id) => r.existe(id)), hay = Object.keys(COMIDA).filter((id) => r.existe(id) && j.inventario.cuentaDe(id) >= 2).sort((a, b) => Number(b === gusto) - Number(a === gusto) || COMIDA[b]! - COMIDA[a]!);
      const nombre = (id: string) => r.def(r.num(id)).nombre;
      contesta(j, v, [hay.length ? '¡Qué hambre! ¿Qué hay?' : 'Huele a… nada. Hacen falta dos porciones de la misma comida, una para cada quien.'], [{ texto: hay.length ? 'Ya te sirvo' : 'Ya vuelvo' }, ...hay.map((id): Opcion => ({
        texto: nombre(id), trato: { pide: [{ id, cantidad: 2, hay: j.inventario.cuentaDe(id) }], da: [{ signo: '♥', color: '#ff5a6e', que: 'Amistad', cantidad: 1 }], detalle: `${nombre(id)} para los dos${id === gusto && corazones(d) >= 1 ? ': le encanta' : ''}` },
        accion: () => {
          if (ahora !== m || m.estado !== 'espera' || !j.inventario.gastar(r.num(id), 2)) return;
          const k = COMIDA[id]!, quien = idDe(d);
          m.servir();
          g.comio[quien] = dia(j);
          querer(d, gustaComer(k, id === gusto, m.nivel));
          recordar(puente(j)!.reino.lazos, { quien: d.id, pueblo: puente(j)!.reino.pueblos.find((p) => p.gente.includes(d))!.id, tipo: 'regalo', que: `una comida en tu casa, ${nombre(id).toLowerCase()}`, dia: dia(j) });
          j.eventos.emitir('jugador:come', { puntos: k * 2 });
          j.eventos.emitir('necesidad', { cual: 'compania', puntos: 28 });
          j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 12 });
          j.eventos.emitir('logro', { que: 'comida', quien });
          paso(j, 'comida', quien, d.nombre);
          v.charla.persona?.reaccionar?.(id === gusto ? 'rie' : 'asiente');
          [420, 640].forEach((tono, i) => sonar({ tono, hasta: tono * 1.4, dura: 0.14, onda: 'triangle', demora: i * 0.12 }));
          luego(0.6, () => decir(j, v, elegir(id === gusto ? COME.encanta : k >= 2 ? COME.bien : COME.simple), '♥', id === gusto ? 'encanta' : 'bien'));
          j.eventos.emitir('contadores', undefined);
          j.guardar();
        },
      }))]);
    };
    const salir = (j: Juego, v: Visitante): void => {
      const d = v.p.datos, id = idDe(d), no = aceptaSalir(invitado(j, v), dia(j) - (g.salio[id] ?? -9));
      if (no) { v.charla.persona?.reaccionar?.('niega'); return contesta(j, v, [NO[no]]); }
      contesta(j, v, [llamar(j, elegir(SI)), 'Te sigo a donde vayas. Llevame a algún lugar lindo.'], [{ texto: 'Vamos' }]);
      g.salio[id] = dia(j);
      const s: Salida = new Salida(v, j, (q, t, y, k) => decir(j, q, t, y, k), (completa) => {
        if (!completa) { querer(d, -2); return j.avisar(`La cita con ${d.nombre} quedó por la mitad.`, 4500); }
        const f = finalDe(s.puntos), da = DEJA[f];
        querer(d, da.amistad);
        tratoDe(j)?.encender(id, da.chispa);
        for (const cual of ['compania', 'diversion']) j.eventos.emitir('necesidad', { cual, puntos: da.animo });
        v.charla.persona?.reaccionar?.(f === 'floja' ? 'niega' : 'abraza');
        decir(j, v, elegir(FINAL[f]), f === 'floja' ? '💧' : '♥', f === 'floja' ? 'mal' : 'encanta');
        if (f === 'inolvidable') { anotarVida(puente(j)!.reino.vida, `Una cita inolvidable con ${d.nombre}.`); const [x, y, z] = v.p.centro; j.render.particulas.estallar([x - 0.5, y + 0.6, z - 0.5], { arriba: '#ff7d8f', lado: '#ffd0d6' }, 40); [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.07, demora: i * 0.14 })); }
        if (f !== 'floja') j.eventos.emitir('logro', { que: 'cita', quien: id });
        j.guardar();
      });
      empezar(j, s);
      luego(7, () => j.avisar('Una cita dura un par de minutos. Suma estar cerca, sentarse, la puesta de sol, un regalo, y tratarse bien con la rueda.', 7500));
      paso(j, 'cita', id, d.nombre);
    };
    const invitar = (j: Juego, v: Visitante): void => {
      if (ahora) return contesta(j, v, ['Ahora tenés otra cosa entre manos. Después me contás.']);
      contesta(j, v, ['¿Qué tenés en mente?'], [
        { texto: 'Nada, olvidalo' }, { texto: 'Vení a comer a casa', accion: () => comer(j, v) },
        ...(v.charla.persona?.disponible ? [{ texto: '¿Querés salir conmigo?', accion: () => salir(j, v) }] : []),
      ]);
    };
    /** Lo que se puede hacer ahora con esa persona, con el signo de la rueda. */
    const opciones = (j: Juego, v: Visitante): Opcion[] => {
      if (esNino(v.p.datos)) return [];
      if (ahora?.gente.includes(v)) {
        if (ahora instanceof Comida && ahora.estado === 'espera') { const m = ahora; return [{ texto: 'Servir la comida', signo: '🍲', accion: () => servir(j, v, m) }]; }
        if (ahora instanceof Salida) { const s = ahora; return [{ texto: 'Terminar la cita', signo: '🌙', accion: () => { if (ahora === s) { ahora = null; s.terminar(); j.eventos.emitir('contadores', undefined); } } }]; }
        return [];
      }
      return ahora ? [] : [{ texto: 'Invitar', signo: '💌', accion: () => invitar(j, v) }];
    };
    const disculparse = (j: Juego, v: Visitante): void => {
      perdon = dia(j);
      if (Math.random() < 0.55) { calmar(g, idDe(v.p.datos)); alDia(j); v.charla.persona?.reaccionar?.('abraza'); contesta(j, v, [celoso('calma')]); } else { v.charla.persona?.reaccionar?.('niega'); contesta(j, v, ['Todavía no. Dame un poco de tiempo.']); }
    };

    /* ---- Fiesta en casa ---- */
    const fiesta = (j: Juego, casa: Mirada): void => {
      const p = puente(j)!, hoy = dia(j), libres = rincones(j, casa.casa).length;
      const l = [...p.gente(casa.cama!)].filter((v) => despierto(v) && !g.celos[idDe(v.p.datos)]).sort((a, b) => b.p.datos.amistad - a.p.datos.amistad).slice(0, Math.min(MAX, libres - 1));
      const comida = Object.keys(COMIDA).filter((id) => r.existe(id)).sort((a, b) => COMIDA[a]! - COMIDA[b]!), hay = comida.reduce((s, id) => s + COMIDA[id]! * j.inventario.cuentaDe(id), 0);
      const no = ahora ? 'Ya tenés otra cosa entre manos.' : casa.nota.nivel < LINDA ? 'Para una fiesta hace falta por lo menos una casa linda.' : j.esNoche ? 'De noche duermen todos. Mejor de día.'
        : hoy - g.fiesta < CADA_FIESTA ? 'La gente todavía se está reponiendo de la última. Esperá unos días.' : l.length < MIN ? `Hacen falta por lo menos ${MIN} vecinos con ganas de venir, y lugar para bailar.` : hay < l.length ? `Vienen ${l.length}, y no te alcanza la comida: llevá ${l.length} porciones en la mochila.` : '';
      const di = (parrafos: string[], ops: Opcion[]) => j.hablar({ nombre: 'Fiesta en casa', color: '#ffb48a', parrafos, opciones: ops });
      if (no) return di([no], [{ texto: 'Bien' }]);
      di([`Vendrían ${l.map((v) => v.p.datos.nombre).reduce((a, b, i) => (i === l.length - 1 ? yCon(a, b) : `${a}, ${b}`))}.`, `Hay que darles de comer: ${l.length} porciones de lo que llevás, empezando por lo más sencillo.`], [{ texto: 'Mejor otro día' }, { texto: '¡Que empiece la fiesta!', accion: () => {
        if (ahora) return;
        let falta = l.length;
        for (const id of comida) while (falta > 0 && j.inventario.cuentaDe(id) > 0) { j.inventario.gastar(r.num(id), 1); falta -= COMIDA[id]!; }
        g.fiesta = hoy;
        const { lazos, vida } = p.reino;
        j.avisar('Corrió la voz: la gente ya viene para tu casa.', 4500);
        empezar(j, new Fiesta(l, casa, j, (q, t, s, k) => decir(j, q, t, s, k), {
          empieza: () => { golpear(); j.avisar('¡Empezó la fiesta! Quedate a bailar.', 4500); const [x, y, z] = j.jugador.pos; for (const color of ['#ffd36b', '#ff7d8f', '#8fd6cb'] as const) j.render.particulas.estallar([x - 0.5, y + 2, z - 0.5], { arriba: color, lado: color }, 20); },
          medio: (estan) => {
            const pares = estan.flatMap((a, i) => estan.slice(i + 1).map((b) => ({ a: a.p.datos, b: b.p.datos, l: lazoDe(lazos, a.p.datos, b.p.datos, vida.dia) }))), pelea = pares.find((x) => x.l.estado === 'pelea'), cerca = pares.filter((x) => x.l.estado === 'nada').sort((x, y) => y.l.puntos - x.l.puntos)[0];
            if (pelea && Math.random() < 0.55) { amigar(pelea.l, vida.dia, 15); j.avisar(`${yCon(pelea.a.nombre, pelea.b.nombre)} hicieron las paces en tu fiesta.`, 5500); } else if (pelea) j.avisar(`${yCon(pelea.a.nombre, pelea.b.nombre)} se cruzaron, y se dieron la espalda. Qué momento.`, 5500);
            else if (cerca) { acercar(cerca.l, 12); j.avisar(`${yCon(cerca.a.nombre, cerca.b.nombre)} no paran de bailar juntos.`, 4500); }
          },
          termina: (estan) => {
            for (const v of estan) querer(v.p.datos, 6 + casa.nota.nivel);
            for (const [i, a] of estan.entries()) for (const b of estan.slice(i + 1)) { const x = lazoDe(lazos, a.p.datos, b.p.datos, vida.dia); if (x.estado !== 'pelea') acercar(x, 6); }
            recordar(lazos, { quien: null, pueblo: p.reino.pueblos.find((x) => x.gente.includes(l[0]!.p.datos))!.id, tipo: 'fiesta', que: '', dia: vida.dia });
            anotarVida(vida, `Hiciste una fiesta en casa y vinieron ${estan.length}.`);
            for (const cual of ['compania', 'diversion']) j.eventos.emitir('necesidad', { cual, puntos: 50 });
            j.eventos.emitir('logro', { que: 'fiesta' });
            paso(j, 'fiesta');
            j.avisar(`¡Qué fiesta! Vinieron ${estan.length}, y todos te quieren un poco más.`, 6000);
            j.guardar();
          },
        }));
      } }]);
    };

    r.nota({ id: 'social', renglones: () => (ahora ? [{ titulo: ahora instanceof Comida ? 'Comida:' : ahora instanceof Fiesta ? 'Fiesta:' : 'Cita:', detalle: ahora.renglon(), listo: false }] : []) });

    r.sistema({
      id: 'social',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        ahora = null; cola = []; renglon = ''; mira = 3; silencio = 20; perdon = -1;
        contados.clear();
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j, de = (quien: Interactuable) => gente(j).find((v) => v.charla === quien);
        // Cuando ya arrancaron todos los paquetes: el pueblo, el trato y la casa son de cada mundo.
        e.on('mundo:listo', () => {
          puente(j)?.charla.push((q, d) => {
            const v = gente(q).find((x) => x.p.datos === d);
            return v ? [...(tratoDe(q) ? [] : opciones(q, v)), { texto: '¿Qué se cuenta?', accion: () => novedades(q, v) }, ...(g.celos[idDe(d)] && perdon !== dia(q) ? [{ texto: 'Pedirle perdón', accion: () => disculparse(q, v) }] : [])] : [];
          });
          tratoDe(j)?.extras.push((q, quien) => { const v = de(quien); return v ? opciones(q, v) : []; });
          casaDe(j)?.libro.push((q) => { const c = casaDe(q)?.hogar(); return c ? [{ texto: 'Hacer una fiesta', accion: () => fiesta(q, c) }] : []; });
          alDia(j);
        });
        const calma = (id: string) => { if (!calmar(g, id)) return; alDia(j); const v = buscarA(j, id); if (v) luego(2.6, () => decir(j, v, celoso('calma'), '♥')); };
        e.on('trato', ({ accion, quien, id, resultado }) => {
          const { nombre = '' } = quien, bien = resultado !== 'mal';
          if (ahora instanceof Salida && ahora.id === id) ahora.sumar(accion, sumaCita(accion, resultado, ahora.hizo[accion] ?? 0));
          if (bien && (accion === 'escuchar' || accion === 'abrazo')) calma(id);
          if (accion === 'discutir' ? resultado !== 'encanta' : bien && (esRomance(accion as Tema) || accion === 'abrazo')) paso(j, accion as Tema, id, nombre);
        });
        e.on('logro', ({ que, quien }) => {
          if (HAZANAS[que]) return paso(j, HAZANAS[que]!);
          if (que !== 'regalar' || !quien) return;
          calma(quien);
          if (ahora instanceof Salida && ahora.id === quien) ahora.sumar('regalo', 20);
          const nombre = buscarA(j, quien)?.p.datos.nombre;
          if (nombre) paso(j, 'regalar', quien, nombre);
        });
        e.on('musica', ({ pos }) => { if (ahora instanceof Salida) { const q = ahora.v.p.cuerpo.pos; if (Math.hypot(q[0] - pos[0], q[2] - pos[2]) < OYE) ahora.sumar('musica', 7 / (1 + (ahora.hizo.musica ?? 0) * 0.5)); } });
        e.on('jugador:come', () => { if (ahora instanceof Salida && !ahora.hizo.comer) ahora.sumar('comer', 9); });
      },
      actualizar(j, dt) {
        if (!puente(j)) return;
        for (const x of cola) x.falta -= dt;
        const [listo] = cola.filter((x) => x.falta <= 0);
        if (listo) { cola = cola.filter((x) => x !== listo); listo.hace(); }
        const hoy = dia(j);
        if (hoy !== g.dia) { const primera = !g.dia; g.dia = hoy; if (!primera) amanecer(j); }
        if (ahora && !ahora.actualizar(j, dt)) ahora = null;
        const c = casaDe(j);
        if (c && !ahora) c.ocupada = false;
        const t = ahora?.renglon() ?? '';
        if (t !== renglon) { renglon = t; j.eventos.emitir('contadores', undefined); }
        silencio -= dt;
        if ((mira -= dt) > 0) return;
        mira = 3;
        if (ahora instanceof Salida) paso(j, 'cita', ahora.id, ahora.v.p.datos.nombre);
        else if (!ahora && silencio <= 0) escuchar(j);
      },
    });
  },
} satisfies Paquete;
