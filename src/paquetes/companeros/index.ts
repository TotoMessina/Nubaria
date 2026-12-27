import type { Juego } from '../../motor/juego';
import type { Luz } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Bloque, Dialogo, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { hacia } from '../criaturas/andante';
import { metros, punto, rumboA } from '../mapa/bitacora';
import type { PuenteMapa } from '../mapa/index';
import type { Datos } from '../pueblo/gente';
import { FiguraPoblador } from '../pueblo/figura';
import { puenteDe } from '../pueblo/puente';
import { PUERTA } from '../pueblo/reino';
import { corazones, dibujados, idDe, querer } from '../pueblo/vida';
import { Caminante } from './caminante';
import { cuenta, frente, MATERIALES, puente, refugio, type Paso } from './obras';
import { Aguante, CONFIA, deViaje, GOLPES, relato, ROLES, talento, type DatosViaje, type Guardado, type Regreso, type Rol } from './rol';

type Opciones = Dialogo['opciones'];
const CALIDO = '#ffd9a0', LAMPARA = 'base:lampara';
/** Segundos entre un hallazgo y otro, hasta el primero, y metros a los que se nota algo. */
const HALLAZGO = 160, PRIMERO = 25, NOTA = 110;
/** Segundos por bloque, y desde qué tan lejos llega a poner uno. */
const POR_BLOQUE = 0.32, BRAZO = 5;
/** Metros a los que le sale al cruce a algo, contados desde quien juega, y a los que llega el golpe. */
const DEFIENDE = 9, LLEGA = 2.5;
/** Lo que rinde de más quien hace lo que mejor le sale. */
const TALENTO = 1.5;
/** Amistad por cada mañana de viaje. */
const JUNTOS = 2;
/** Metros a los que se deja de dibujar. */
const SE_VE = 70;
/** En qué lugar del barco va cada quien: hacia adelante y hacia la derecha. */
const CUBIERTA = [[1.15, 0.42], [1.15, -0.42], [1.85, 0]] as const;

interface Obra { pasos: Paso[]; total: number; espera: number; vueltas: number; que: string }
interface Viva { x: DatosViaje; c: Caminante; figura: FiguraPoblador; charla: Interactuable; luz: Luz; aguante: Aguante; busca: number; obra: Obra | null; abordo: boolean; pega: number }

/** Vecinos de tu pueblo que viajan con vos: quien explora, quien construye y quien pelea. */
export default {
  id: 'companeros',
  requiere: ['base', 'pueblo', 'criaturas', 'mapa'],
  instalar(r) {
    let g: Guardado = { lugar: '0,0', lista: [], regresos: [] }, cargado = false, oyendo = false, vivas: Viva[] = [], antes = 0, golpeando: Viva | null = null;
    const nombre = (id: string) => r.def(r.num(id)).nombre;
    const de = (rol: Rol) => vivas.find((v) => v.x.rol === rol);
    const maestria = (x: DatosViaje) => (talento(x.datos) === x.rol ? TALENTO : 1);
    const cambio = (j: Juego) => { j.eventos.emitir('inventario', undefined); j.guardar(); };
    const nube = (j: Juego, [x, y, z]: Vec3) => { j.render.particulas.estallar([x - 0.5, y + 0.6, z - 0.5], { arriba: '#ffe3a6', lado: '#ffffff' }, 14); sonar({ tono: 520, hasta: 780, dura: 0.18, onda: 'triangle', volumen: 0.06 }); };
    const dice = (j: Juego, v: Viva, texto: string, ms = 5000) => j.avisar(`${v.x.datos.nombre}: ${texto}`, ms);

    const sumar = (j: Juego, x: DatosViaje): Viva => {
      const c = new Caminante(x.datos, x.pos), v: Viva = {
        x, c, figura: new FiguraPoblador(c), luz: { pos: [...x.pos], color: [0.6, 0.42, 0.2], radio: 7 }, aguante: new Aguante(Math.round(GOLPES * maestria(x))), busca: PRIMERO, obra: null, abordo: false, pega: 0,
        charla: { radio: 0.7, centro: () => c.centro, nombre: x.datos.nombre, rotulo: `Hablar con ${x.datos.nombre}`, alUsar: (juego) => hablar(juego, v),
          persona: {
            id: idDe(x.datos), semilla: x.datos.semilla, get amistad() { return x.datos.amistad; }, querer: (k) => querer(x.datos, k), reaccionar: (q) => v.figura.reaccionar(q),
            get pareja() { return x.origen === g.lugar && puenteDe(j).reino.vida.pareja === x.datos.id; }, get disponible() { return this.pareja; },
          } },
      };
      vivas.push(v);
      j.render.objetos.add(v.figura.objeto);
      j.interactuables.add(v.charla);
      return v;
    };
    const sacar = (j: Juego, v: Viva) => {
      vivas = vivas.filter((o) => o !== v);
      g.lista = g.lista.filter((o) => o !== v.x);
      j.render.objetos.remove(v.figura.objeto);
      j.render.luces.delete(v.luz);
      j.interactuables.delete(v.charla);
      v.figura.liberar();
    };

    /* ---- Charlas ---- */
    const decir = (j: Juego, d: Datos, parrafos: string[], opciones: Opciones, oficio?: string) => j.hablar({ nombre: d.nombre, color: CALIDO, ...(oficio ? { oficio } : {}), avance: { texto: dibujados(corazones(d)), parte: d.amistad / 100 }, parrafos, opciones });
    const invitar = (j: Juego, d: Datos) => {
      const libres = (Object.keys(ROLES) as Rol[]).filter((k) => !de(k));
      if (!libres.length) return decir(j, d, ['Ya son tres los que van con vos. Con alguien más, no nos vamos a escuchar entre todos.'], [{ texto: 'Tenés razón' }]);
      decir(j, d, ['¿Viajar con vos? Hace rato que miro para afuera y pienso en eso.', 'Decime qué hace falta. Mi cama y mi puesto me van a esperar.'], [
        ...libres.map((rol) => ({ texto: `${ROLES[rol].pide}${talento(d) === rol ? ' (es lo que mejor le sale)' : ''}`, accion: () => partir(j, d, rol) })),
        { texto: 'Mejor otro día' },
      ]);
    };
    const partir = (j: Juego, d: Datos, rol: Rol) => {
      d.viaja = true;
      const x: DatosViaje = { datos: d, origen: j.archipielago.join(), rol, modo: 'sigue', pos: [...d.pos], hizo: 0 };
      g.lista.push(x);
      sumar(j, x);
      [392, 494, 587, 784].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.07, demora: i * 0.1 }));
      cambio(j);
      decir(j, d, ['¡Vamos!', ROLES[rol].detalle, 'Si querés que espere en algún lado o que vuelva al pueblo, me lo decís.'], [{ texto: 'En marcha' }]);
    };
    const volver = (j: Juego, v: Viva) => {
      const { x } = v, que = relato(x), p = puenteDe(j), d = p.vecino(x.datos.id);
      nube(j, v.c.cuerpo.pos);
      sacar(j, v);
      if (x.origen === g.lugar && d) { p.volver(j, d.id); p.viajo(d, que); } else g.regresos.push({ origen: x.origen, id: x.datos.id, amistad: x.datos.amistad, que });
      j.avisar(`${x.datos.nombre} abre su sombrilla y se vuelve al pueblo.`, 4000);
      cambio(j);
    };
    const hablar = (j: Juego, v: Viva): void => {
      const { x } = v, d = x.datos, sigue = x.modo === 'sigue', voz = 280 + (d.semilla % 13) * 24;
      [1, 1.15, 0.9].forEach((k, i) => sonar({ tono: voz * k, dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
      const estado = v.obra ? `Estoy con ${v.obra.que}. Van ${v.obra.total - v.obra.pasos.length} de ${v.obra.total} bloques.`
        : v.aguante.cansado ? 'Dejame recuperar el aire. En un rato vuelvo a dar pelea.'
          : !sigue ? 'Acá estoy, como quedamos.'
            : { explora: x.hizo ? `Ya encontramos ${x.hizo === 1 ? 'un lugar nuevo' : `${x.hizo} lugares nuevos`}. Y falta.` : 'Vengo mirando el horizonte. Algo va a aparecer.', construye: '¿Hace falta cruzar algo, o un techo para esta noche?', pelea: x.hizo ? `Llevo ${x.hizo === 1 ? 'uno' : x.hizo}. Que vengan.` : 'Todo tranquilo por ahora. No bajo la guardia.' }[x.rol];
      decir(j, d, [estado], [
        { texto: 'Hasta luego' },
        ...(x.rol === 'construye' && !v.obra ? [{ texto: 'Un puente hacia donde miro', accion: () => tender(j, v) }, { texto: 'Un refugio acá adelante', accion: () => cobijar(j, v) }] : []),
        ...(v.obra ? [{ texto: 'Dejá la obra', accion: () => { v.obra = null; cambio(j); } }] : []),
        ...(x.rol === 'explora' && sigue ? [{ texto: '¿Qué se ve por acá?', accion: () => preguntar(j, v) }] : []),
        sigue ? { texto: 'Esperame acá', accion: () => { x.modo = 'espera'; v.obra = null; cambio(j); dice(j, v, 'Acá me quedo. Me vas a ver en el mapa.', 3500); } } : { texto: 'Seguime', accion: () => { x.modo = 'sigue'; cambio(j); } },
        { texto: 'Volvé al pueblo', accion: () => volver(j, v) },
      ], ROLES[x.rol].nombre.replace(/^./, (l) => l.toUpperCase()));
    };

    /* ---- Explorar ---- */
    const mapa = (j: Juego) => j.datos.mapa as PuenteMapa | undefined;
    const cercano = (j: Juego) => {
      const { pos } = j.jugador, l = (mapa(j)?.faltan() ?? []).filter((o) => metros(pos, o.pos) < NOTA);
      return l.length ? l.reduce((a, b) => (metros(pos, b.pos) < metros(pos, a.pos) ? b : a)) : null;
    };
    const hallar = (j: Juego, v: Viva): boolean => {
      const l = cercano(j), { pos } = j.jugador;
      v.busca = l ? HALLAZGO / maestria(v.x) : 30;
      if (!l) return false;
      mapa(j)!.revelar(l);
      v.x.hizo++;
      sonar({ tono: 784, hasta: 1175, dura: 0.3, onda: 'triangle', volumen: 0.07 });
      dice(j, v, `¡Mirá! Al ${punto(rumboA(pos, l.pos))}, a unos ${metros(pos, l.pos)} metros: ${l.nombre}. Te lo marqué en el mapa.`, 6500);
      cambio(j);
      return true;
    };
    const preguntar = (j: Juego, v: Viva) => {
      const l = cercano(j);
      decir(j, v.x.datos, !l ? ['Por acá cerca ya vimos todo. Vamos más lejos, que el cielo es grande.']
        : [`Hay algo hacia el ${punto(rumboA(j.jugador.pos, l.pos))}, pero todavía no distingo qué.`, v.busca > 60 ? 'Dame un rato y te digo bien. O vamos a ver.' : 'En un momento te lo marco.'], [{ texto: 'Sigamos' }]);
    };

    /* ---- Construir ---- */
    /** De lo que más haya en la mochila. */
    const pared = (j: Juego) => MATERIALES.filter((id) => r.existe(id)).reduce((a, b) => (j.inventario.cuentaDe(b) > j.inventario.cuentaDe(a) ? b : a));
    const empezar = (j: Juego, v: Viva, pasos: Paso[], que: string, aviso?: string) => {
      const falta = Object.entries(cuenta(pasos)).filter(([id, k]) => !j.inventario.sinFin && j.inventario.cuentaDe(id) < k);
      if (falta.length) return decir(j, v.x.datos, [`Para ${que} hacen falta ${falta.map(([id, k]) => `${k} × ${nombre(id)} (tenés ${j.inventario.cuentaDe(id)})`).join(' y ')}.`, 'También me sirven troncos, piedra, ladrillos o arcilla: uso lo que más haya.'], [{ texto: 'Voy a juntar' }]);
      v.obra = { pasos, total: pasos.length, espera: 0.6, vueltas: 0, que };
      v.x.modo = 'sigue';
      cambio(j);
      dice(j, v, aviso ?? `Manos a la obra: ${pasos.length} bloques.`, 4000);
    };
    const pies = (j: Juego): Vec3 => { const [x, y, z] = j.jugador.pos; return [Math.floor(x), Math.floor(y + 0.1), Math.floor(z)]; };
    const tender = (j: Juego, v: Viva) => {
      const p = j.jugador.enSuelo ? puente(j.mundo, pies(j), frente(j.jugador.yaw), pared(j)) : null;
      if (!p) return decir(j, v.x.datos, ['Para un puente necesito un borde. Parate cerca de uno y mirá hacia donde querés cruzar.'], [{ texto: 'Entendido' }]);
      empezar(j, v, p.pasos, 'un puente', p.llega ? undefined : 'No llego a ver la otra orilla. Avanzo todo lo que pueda, y después seguimos.');
    };
    const cobijar = (j: Juego, v: Viva) => {
      const tiene = (id: string) => (r.existe(id) && j.inventario.cuentaDe(id) ? id : null);
      const p = j.jugador.enSuelo ? refugio(j.mundo, pies(j), frente(j.jugador.yaw), { pared: pared(j), puerta: tiene(PUERTA), lampara: tiene(LAMPARA) }) : null;
      if (!p) return decir(j, v.x.datos, ['Acá no entra. Busquemos un lugar más parejo y despejado, y mirá hacia donde lo querés.'], [{ texto: 'Dale' }]);
      empezar(j, v, p, 'un refugio');
    };
    const obrar = (j: Juego, v: Viva, dt: number, firme: boolean): void => {
      const o = v.obra!, [pos, id] = o.pasos[0]!, medio: Vec3 = [pos[0] + 0.5, pos[1], pos[2] + 0.5], [dx, dz, lejos] = hacia(v.c.cuerpo.pos, medio);
      if (lejos > BRAZO) v.c.ir(j.mundo, medio, false, dt, BRAZO - 1.5, BRAZO); else { v.c.parar(j.mundo, dt); v.c.animo = 'trabaja'; v.c.cuerpo.rumbo = Math.atan2(dx, dz); }
      // Si no logra arrimarse, igual lo termina: no vale la pena quedarse mirando.
      if ((o.espera -= dt * maestria(v.x)) > (lejos > BRAZO ? -2.5 : 0)) return;
      o.espera = POR_BLOQUE;
      const num = r.num(id);
      if (j.mundo.get(...pos) && !j.mundo.liquido(...pos)) o.pasos.shift();
      else if (j.jugador.ocupa(pos) || vivas.some((w) => { const [x, y, z] = w.c.cuerpo.pos; return Math.abs(x - medio[0]) < 0.8 && Math.abs(z - medio[2]) < 0.8 && y < pos[1] + 1 && y + 1.7 > pos[1]; })) {
        // Hay alguien parado ahí: ese queda para después.
        o.pasos.push(o.pasos.shift()!);
        if (++o.vueltas > 40) { o.vueltas = 0; if (firme) for (const w of vivas) w.c.aparecer(j.mundo, j.jugador.pos); }
        return;
      } else if (!j.inventario.gastar(num)) { v.obra = null; dice(j, v, `Se acabó: ${nombre(id).toLowerCase()}. Cuando haya más, sigo.`); return cambio(j); }
      else {
        j.mundo.cambiar(...pos, num);
        o.pasos.shift();
        sonar({ tono: 240, hasta: 300, dura: 0.07, onda: 'triangle', volumen: 0.06 });
        j.eventos.emitir('bloque:poner', { pos, bloque: r.def(num) as Bloque });
      }
      if (o.pasos.length) return;
      v.obra = null;
      v.x.hizo++;
      querer(v.x.datos, 1);
      [523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.3, volumen: 0.07, demora: i * 0.1 }));
      dice(j, v, `Listo, ${o.que}. Quedó firme.`, 4000);
      cambio(j);
    };

    /* ---- Pelear ---- */
    const amenaza = (j: Juego, v: Viva): Golpeable | null => {
      let mejor: Golpeable | null = null, cerca = DEFIENDE;
      for (const o of j.golpeables) {
        if (!o.hostil) continue;
        const c = o.centro(), d = Math.hypot(...c.map((k, i) => k - j.jugador.pos[i]!));
        if (d < cerca && Math.abs(c[1] - v.c.cuerpo.pos[1]) < 4.5) { cerca = d; mejor = o; }
      }
      return mejor;
    };
    /** Devuelve false si no hay con quién. */
    const pelear = (j: Juego, v: Viva, dt: number): boolean => {
      if (v.aguante.pasar(dt)) dice(j, v, 'Ya estoy. Que venga el que sigue.', 2500);
      const o = v.aguante.cansado ? null : amenaza(j, v);
      if (!o) return false;
      const c = o.centro(), p = v.c.centro, d = c.map((k, i) => k - p[i]!) as Vec3, l = Math.hypot(...d) || 1;
      if (l > LLEGA) { v.c.ir(j.mundo, [c[0], v.c.cuerpo.pos[1], c[2]], false, dt, 1.3, 1.5); return true; }
      v.c.parar(j.mundo, dt);
      v.c.cuerpo.rumbo = Math.atan2(d[0], d[2]);
      if (!v.aguante.pegar()) return true;
      v.pega = 0.5;
      sonar({ tono: 420, hasta: 150, dura: 0.1, onda: 'triangle', volumen: 0.09 });
      golpeando = v;
      o.alGolpear(j, [d[0] / l, d[1] / l, d[2] / l], { dano: 1, empuje: 0.8, congela: 0 });
      golpeando = null;
      if (v.aguante.cansado) dice(j, v, 'Necesito un respiro. ¡Cuidate vos un rato!', 4000);
      return true;
    };

    /* ---- Andar ---- */
    const mover = (j: Juego, v: Viva, i: number, dt: number): void => {
      const { mundo: m, jugador: q } = j, { x, c } = v, nave = q.montura?.manos === 'timon', firme = q.enSuelo && !nave;
      if (nave && x.modo === 'sigue' && (v.abordo || metros(c.cuerpo.pos, q.pos) < 30)) {
        if (!v.abordo) { v.abordo = true; v.obra = null; nube(j, c.cuerpo.pos); }
        const rumbo = q.montura!.rumbo ?? q.yaw, [px, pz] = [Math.sin(rumbo), -Math.cos(rumbo)], [adelante, costado] = CUBIERTA[i % 3]!;
        c.mudar([q.pos[0] + px * adelante - pz * costado, q.pos[1], q.pos[2] + pz * adelante + px * costado]);
        c.cuerpo.rumbo = Math.atan2(px, pz);
        c.animo = 'sentado';
        return;
      }
      if (v.abordo) { if (firme && c.aparecer(m, q.pos)) { v.abordo = false; nube(j, c.cuerpo.pos); } else if (!firme) c.mudar([...q.pos]); else { c.mudar([...q.pos]); v.abordo = false; } return; }
      if (x.modo === 'espera') {
        c.parar(m, dt);
        // Si le sacaron el piso, vuelve a donde se le dijo que esperara o al lado de quien juega.
        if (c.cuerpo.pos[1] < -8 && firme && c.aparecer(m, q.pos)) nube(j, c.cuerpo.pos);
        return;
      }
      if (v.obra) return obrar(j, v, dt, firme);
      if (x.rol === 'pelea' && pelear(j, v, dt)) return;
      if (x.rol === 'explora' && (v.busca -= dt) <= 0) hallar(j, v);
      if (c.ir(m, q.pos, firme, dt, 2.4 + i * 0.7, 4.2 + i * 0.7)) nube(j, c.cuerpo.pos);
    };

    r.nota({ id: 'companeros', renglones: () => (vivas.length ? [{ titulo: vivas.length > 1 ? 'Te acompañan:' : 'Te acompaña:', detalle: vivas.map(({ x, obra }) => `${x.datos.nombre} (${obra ? 'en obra' : x.modo === 'espera' ? 'espera' : ROLES[x.rol].nombre})`).join(', '), listo: true }] : []) });
    r.lugar({ id: 'companeros', lista: () => vivas.filter((v) => v.x.modo === 'espera').map(({ x, c }) => ({ id: `espera:${x.origen}:${x.datos.id}`, nombre: x.datos.nombre, detalle: 'Te espera acá', pos: [...c.cuerpo.pos] as Vec3, signo: 'persona', color: CALIDO, propio: true })) });

    r.sistema({
      id: 'companeros',
      guardar: (): Guardado => ({ ...g, lista: vivas.map(({ x, c }) => ({ ...x, pos: [...c.cuerpo.pos] })) }),
      viaja: deViaje,
      cargar(_, d) { g = { lugar: '0,0', lista: [], regresos: [], ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = { lugar: '0,0', lista: [], regresos: [] };
        cargado = false;
        const aca = j.archipielago.join(), llega = g.lugar !== aca, p = puenteDe(j);
        g.lugar = aca;
        vivas = [];
        antes = j.hora;
        // Quienes se volvieron desde lejos ya están en su pueblo.
        g.regresos = g.regresos.filter((x: Regreso) => {
          const d = x.origen === aca ? p.vecino(x.id) : undefined;
          if (d) { d.amistad = x.amistad; d.viaja = false; p.viajo(d, x.que); }
          return x.origen !== aca;
        });
        for (const x of g.lista) {
          const d = x.origen === aca ? p.vecino(x.datos.id) : undefined;
          if (d) { d.amistad = x.datos.amistad; d.viaja = true; x.datos = d; }
          if (llega && x.modo === 'sigue') x.pos = [...j.jugador.pos];
          sumar(j, x);
        }
        for (const o of p.reino.pueblos) for (const d of o.gente) if (d.viaja && !g.lista.some((x) => x.datos === d)) d.viaja = false;
        p.charla.push((juego, d) => (corazones(d) >= CONFIA && !d.viaja ? [{ texto: 'Pedirle que viaje con vos', accion: () => invitar(juego, d) }] : []));
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => { for (const v of vivas) if (v.x.modo === 'sigue') { v.obra = null; v.abordo = false; v.c.aparecer(j.mundo, j.jugador.pos); } });
        j.eventos.on('criatura:vencida', () => { if (golpeando) { golpeando.x.hizo++; querer(golpeando.x.datos, 1); } });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) for (const v of vivas) if (v.x.modo === 'sigue') querer(v.x.datos, JUNTOS);
        antes = j.hora;
        const [ox, oy, oz] = j.jugador.ojos;
        vivas.forEach((v, i) => {
          mover(j, v, i, dt);
          if (!v.abordo && !v.obra && v.x.modo === 'sigue' && v.c.animo === 'quieto') for (const w of vivas) if (w !== v) v.c.apartarse(j.mundo, w.c, dt);
          const { c, figura, luz } = v, [x, y, z] = c.cuerpo.pos, lejos = Math.hypot(x - ox, z - oz);
          v.pega -= dt;
          figura.objeto.visible = lejos < SE_VE;
          // Trabajando o peleando mira lo suyo; si no, a quien tiene cerca.
          const ocupa = v.pega > 0 || c.animo === 'trabaja';
          if (figura.objeto.visible) figura.actualizar(v.pega > 0 ? { datos: c.datos, cuerpo: c.cuerpo, animo: 'trabaja', rapidez: 0 } : c, ocupa || v.abordo ? [x + Math.sin(c.cuerpo.rumbo) * 30, y + 1.5, z + Math.cos(c.cuerpo.rumbo) * 30] : [ox, oy, oz], j.esNoche, dt);
          // La lámpara de quien explora alumbra el camino, pero no espanta a nadie.
          const alumbra = v.x.rol === 'explora' && lejos < 30 && (j.esNoche || j.mundo.cima(Math.floor(x), Math.floor(z)) > y + 3);
          if (alumbra) { luz.pos = [x, y + 1.1, z]; j.render.luces.add(luz); } else j.render.luces.delete(luz);
        });
      },
    });
  },
} satisfies Paquete;
