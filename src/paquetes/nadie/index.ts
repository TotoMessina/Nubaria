import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import type { Cosido } from '../cosido/tejido';
import { costureraDe } from '../costurera/reglas';
import { Guardia } from '../guardias/guardia';
import type { PuenteMapa } from '../mapa';
import { acorde, Escena, medio, plano } from '../relatos/historia';
import { relatosDe } from '../relatos/reglas';
import { HILO_NEGRO } from '../relatos/textos';
import { charlas, colorDe, senoresDe } from '../senores/reglas';
import { Tarjeta } from '../trabajos/dibujo';
import type { Poblado } from '../vecindad/trazado';
import { Aguja, Agujero, bastidor, Cabo, cicatriz, cruzado, Puntadas, tijera } from './dibujo';
import { buscarSitio, Carrera, CONFIA, CORRE, CERCA, DECIDE, type Destino, DEVUELVE, DUELO, escape, HECHO, leer, libre, LEJOS, type NadieVivo, nuevo, PISA, PREMIO, PUNTADAS, puntadasDe, REGALO, RONDAS, SE_ESCAPA, Volea } from './reglas';
import { CON_LUGAR, GRIS, SUELTO } from './ropa';
import { ACORRALADO, AFUERA, COSIDO, CUENTA, DIARIO, NOMBRES, OREJA, PIERDE, PREGUNTA, RETAL_AFUERA, RETAL_COSIDO, SIN_LUGAR, TREGUA, VISTE } from './textos';

const MONEDA = 'base:moneda', BORDADO = 'nadie:bastidor', TIJERA = 'nadie:tijera';
/** Metros a los que se arma y se desarma, y celda del camino donde espera la primera vez. */
const SE_VE = 70, SE_VA = 85, INICIO = 14;
type Opciones = Dialogo['opciones'];
/** El tramo final de los hilos negros: quién descose, por qué, y qué hacer con eso. */
export default {
  id: 'nadie',
  // Como la Costurera: sin pedir `senores`, que lo haría instalarse antes de tiempo.
  requiere: ['base', 'cosido'],
  instalar(r) {
    let g = nuevo(), cargado = false, ruta: Vec3[] | null = null, busca = 0, tarjeta: Tarjeta | null = null, antes = 0, marcada = '', visto = false;
    let e: { escena: Escena; paso: number; quien: Guardia | null; agujero: Agujero | null; cicatriz: Puntadas | null } | null = null;
    /** Lo de cada paso, mientras se está haciendo. */
    let corre: { c: Carrera; desde: number; hilos: ReturnType<typeof cruzado>[]; cabo: Cabo } | null = null, duelo: { v: Volea; a: Aguja; lado: number } | null = null, cose: { destino: Destino; nombre: number; van: number; l: Vec3[]; dibujo: Puntadas } | null = null;
    let quieto: { t: number; pos: Vec3 } | null = null, deja = INICIO;

    r.bloque({ id: BORDADO, nombre: 'Bastidor de retazos', detalle: 'Un pedacito de cada dominio, y ninguno combina', arriba: '#d8a24a', lado: '#8a6238', pisada: 'madera', dureza: 0.3, modelo: bastidor, giro: () => 0, miniatura: () => bastidor().translate(0, -0.4, 0).scale(0.55, 0.55, 0.55) });
    r.bloque({ id: TIJERA, nombre: 'Tijera de descoser', detalle: 'La dejó quien ya no la necesita', arriba: '#4a4452', lado: '#b98a52', pisada: 'madera', dureza: 0.3, modelo: tijera, giro: () => 0, miniatura: () => tijera().translate(0, -0.4, 0).scale(0.55, 0.55, 0.55) });

    const activo = (j: Juego): boolean => !!j.datos.cosido && !j.dimension && !j.creativo && !!senoresDe(j)?.sitio('costura');
    const comoSeLlama = (): string => (g.destino === 'cosido' && g.nombre !== null ? NOMBRES[g.nombre]!.nombre : 'Nadie');
    /** Con todas las historias terminadas ya se tienen todos los hilos. */
    const hilos = (j: Juego): number => { const x = relatosDe(j); return !x || x.quedan() ? 0 : x.hechas().length; };
    const colores = (j: Juego): Color[] => { const l = relatosDe(j)?.hechas() ?? []; return Array.from({ length: PUNTADAS }, (_, i) : Color => (l.length ? (colorDe(l[i % l.length]!) as Color) : (['#e0b24a', '#d9463d', '#4fa3c8'] as const)[i % 3]!)); };
    const decir = (j: Juego, nombre: string, oficio: string, parrafos: readonly string[], opciones: Opciones): void => j.hablar({ nombre, oficio, color: GRIS, parrafos: parrafos.filter(Boolean), opciones });

    /* ---- El lugar ---- */
    const buscar = (j: Juego) => {
      const c = j.datos.cosido as Cosido, sede = senoresDe(j)!.sitio('costura')!, aguja = costureraDe(j)?.sitio, hechos: Vec3[] = [];
      const ciudades = (j.datos.ciudades as Ciudad[] | undefined) ?? [], pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], cerca = (p: Readonly<Vec3>, x: number, z: number, d: number) => Math.hypot(p[0] - x, p[2] - z) < d;
      for (const [i, b] of j.mundo.cambios) if (b) hechos.push(j.mundo.posicion(i));
      return buscarSitio(j.mundo, sede, (x, z) => c.dominioEn(x, z)?.id === 'costura' && !(aguja && cerca(aguja, x, z, 20)) && !ciudades.some((q) => cerca(q.centro, x, z, 48)) && !pueblos.some((q) => cerca(q.centro, x, z, 32)) && !hechos.some((p) => cerca(p, x, z, 9)));
    };
    /** El camino hasta el agujero. Si se construyó ahí, se corre a otro lado. */
    const camino = (j: Juego): Vec3[] | null => {
      if (ruta) return ruta;
      const l = g.sitio && libre(j.mundo, g.sitio, 3) ? escape(j.mundo, senoresDe(j)!.sitio('costura')!, g.sitio, (x, z) => (j.datos.cosido as Cosido).dominioEn(x, z)?.id === 'costura') : null;
      if (l && l.length > INICIO + 6) return (ruta = l);
      const q = buscar(j);
      if (!q) return null;
      if (g.sitio && plano(g.sitio, q.sitio) > 1) { j.avisar('Donde estaba el agujero ya no hay lugar, y se corrió. Mirá el mapa.', 4500); deja = INICIO; }
      g.sitio = q.sitio; ruta = q.ruta; j.guardar();
      return ruta;
    };
    const lugar = (): Lugar | null => {
      if (!g.paso || !g.sitio) return null;
      const signo = g.paso < HECHO ? 'mision' : 'maravilla', base = { id: `nadie:${g.paso}:${g.destino ?? ''}`, signo, color: GRIS, propio: true, importante: true } as const;
      if (g.paso === CORRE) return ruta ? { ...base, nombre: 'La otra punta del hilo', detalle: 'El nudo tira para allá', pos: ruta[Math.min(deja, ruta.length - 1)]! } : null;
      return { ...base, pos: g.sitio, nombre: g.paso < HECHO ? 'El agujero' : g.destino === 'cosido' ? `La costura de ${comoSeLlama()}` : 'La costura cerrada', detalle: g.paso === DUELO ? 'Quien descose te espera ahí' : g.paso === DECIDE ? 'Falta decidir qué hacer' : g.destino === 'cosido' ? 'Pasá a saludar' : 'Si apoyás la oreja, se oye algo' };
    };
    const seguir = (j: Juego, otra = false): void => { const l = lugar(); if (!l || (!otra && l.id === marcada)) return; marcada = l.id; (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };
    const avanza = (j: Juego, paso: number): void => { g.paso = paso; acorde(294, 392, 523); j.eventos.emitir('experiencia', { puntos: 15 }); j.eventos.emitir('contadores', undefined); seguir(j); j.guardar(); };

    /* ---- Con Retal ---- */
    const conRetal = (j: Juego, nombre: string, volver: () => void): Opciones => {
      const hablar = (parrafos: readonly string[], opciones: Opciones) => j.hablar({ nombre, oficio: 'el hilo negro', color: colorDe('costura'), parrafos: parrafos.filter(Boolean), opciones }), n = hilos(j);
      if (g.paso === HECHO) return [{ texto: 'Contarle cómo terminó lo del hilo', accion: () => hablar([g.destino === 'cosido' ? RETAL_COSIDO(comoSeLlama()) : RETAL_AFUERA], [{ texto: 'Volver', accion: volver }]) }];
      if (g.paso) return [{ texto: '¿Para dónde tira el hilo?', accion: () => { camino(j); seguir(j, true); hablar(['«Para allá. No aflojó ni un poco.» Te lo marca en el mapa.'], [{ texto: 'Voy', accion: volver }]); } }];
      if (!n) return [];
      return [{ texto: 'Contarle del hilo negro', accion: () => hablar([HILO_NEGRO, ...CUENTA(n)], [{ texto: 'Ahora no', accion: volver }, { texto: 'Seguir el hilo', accion: () => {
        if (g.paso) return;
        const q = buscar(j);
        if (!q) return hablar([SIN_LUGAR], [{ texto: 'Voy a hacer lugar', accion: volver }]);
        g.sitio = q.sitio; ruta = q.ruta; deja = INICIO; avanza(j, CORRE);
        j.avisar('El nudo tira. Seguilo: te lo marca la brújula. Conviene ir a pie y con ganas de correr.', 6000);
      } }]) }];
    };
    charlas.add((j, d, nombre, volver) => (d === 'costura' && activo(j) && j.datos.nadie ? conRetal(j, nombre, volver) : []));

    /* ---- Armar y desarmar ---- */
    const desarmar = (): void => {
      if (cose) cose.dibujo.liberar();
      if (e) { e.quien?.liberar(); e.cicatriz?.liberar(); e.escena.limpiar(); tarjeta?.pintar(null); }
      e = null; corre = null; duelo = null; cose = null; quieto = null;
    };
    const figura = (j: Juego, pos: Readonly<Vec3>, cosida = false): Guardia => { const q = new Guardia(j, { cultura: '' }, 611, medio(pos), (cosida ? CON_LUGAR : SUELTO).roles[0], cosida ? CON_LUGAR : SUELTO); q.soltarFarol(); return q; };
    const charla = (nombre: () => string, rotulo: string, centro: () => Vec3, hace: (j: Juego) => void, radio = 0.8): Interactuable => e!.escena.charla({ radio, get nombre() { return nombre(); }, rotulo, centro, alUsar: hace });
    const alto = (q: Guardia): Vec3 => [q.pos[0], q.pos[1] + 1.15, q.pos[2]];
    const armar = (j: Juego, l: Vec3[]): void => {
      const s = g.sitio!, escena = new Escena(j), cosida = g.paso === HECHO && g.destino === 'cosido', c = costureraDe(j), enRonda = c?.fase === 2 && (!c.eleccion || c.deFiesta);
      const quien = g.paso === CORRE ? figura(j, l[deja]!) : g.paso < HECHO ? figura(j, [s[0] + 2, s[1], s[2]]) : cosida && !enRonda ? figura(j, [s[0] + 3, s[1], s[2]], true) : null;
      e = { escena, paso: g.paso, quien, agujero: g.paso < HECHO ? new Agujero(s) : null, cicatriz: g.paso < HECHO ? null : cicatriz(puntadasDe(s), colores(j)) };
      escena.poner((e.agujero ?? e.cicatriz!).objeto);
      if (g.paso === CORRE) {
        const carrera = new Carrera(l.slice(deja)), cabo = new Cabo();
        corre = { c: carrera, desde: deja, hilos: carrera.hilos.map((h) => { const o = escena.poner(cruzado(h)); o.visible = false; return o; }), cabo };
        escena.poner(cabo.objeto);
      } else if (g.paso === DUELO) nuevaRonda(j);
      else if (g.paso === DECIDE) charla(() => 'Nadie', 'Hablar', () => alto(quien!), (q) => { if (!cose) preguntar(q); });
      else if (quien) charla(comoSeLlama, `Hablar con ${comoSeLlama()}`, () => alto(quien), visitar);
      else if (g.destino === 'afuera') charla(() => 'La costura cerrada', 'Apoyar la oreja', () => medio(s, 0.4), escuchar, 0.9);
    };

    /* ---- La persecución ---- */
    const perseguir = (j: Juego, dt: number, l: Vec3[]): void => {
      const { c, desde, hilos: dibujos, cabo } = corre!, q = e!.quien!, u = j.jugador, d = plano(q.pos, u.pos), va = c.espera ? 0 : c.ruta.length - 1 - q.a.ruta.length;
      if (quieto) { u.pos = [quieto.pos[0], u.pos[1], quieto.pos[2]]; u.vel = [0, Math.min(0, u.vel[1]), 0]; if ((quieto.t -= dt) <= 0) quieto = null; }
      // A caballo no: los hilos son para saltarlos.
      const que = u.montura && c.espera ? null : c.pasar(dt, va, q.pos, u.pos);
      // Está en lo suyo, de espaldas, hasta que se le acercan.
      if (c.espera) q.mirar([2 * q.pos[0] - u.pos[0], 0, 2 * q.pos[2] - u.pos[2]]);
      q.actualizar(dt, c.rapidez(d), false);
      dibujos.forEach((o, k) => { o.visible = c.puesto(k, va); });
      cabo.objeto.visible = !c.espera; if (!c.espera) cabo.tender([u.pos[0] + Math.cos(u.yaw) * 0.25, u.pos[1] + 0.95, u.pos[2] + Math.sin(u.yaw) * 0.25], alto(q));
      if (c.espera) { if (que !== 'escapa') { tarjeta?.pintar(d < 24 ? { titulo: u.montura ? 'A pie, que hay que saltar' : 'Acercate', grande: 'Está ahí', parte: 0, apura: false } : null); return; } }
      else tarjeta?.pintar({ titulo: quieto ? 'Te enredaste' : 'Saltá los hilos cruzados', grande: `A ${Math.round(d)} m`, parte: Math.max(0, 1 - d / SE_ESCAPA), apura: d > SE_ESCAPA * 0.7 });
      if (que === 'arranca') {
        q.a.ruta = c.ruta.slice(1).map((p) => [...p] as Vec3); sonar({ tono: 700, hasta: 1500, dura: 0.25, onda: 'triangle', volumen: 0.08 });
        if (!visto) { visto = true; decir(j, 'Quien descose', 'con una aguja en la mano', VISTE, [{ texto: '¡Esperá!' }]); }
      } else if (que === 'enreda') { quieto = { t: c.enredo, pos: [...u.pos] }; sonar({ tono: 180, hasta: 90, dura: 0.3, onda: 'triangle', volumen: 0.1 }); } else if (que === 'salta') sonar({ tono: 880, hasta: 1100, dura: 0.12, onda: 'sine', volumen: 0.06 });
      else if (que === 'escapa') { deja = Math.max(INICIO, c.vuelve(va + desde)); desarmar(); seguir(j, true); j.avisar('El hilo se te escapó de la mano. Quedó esperando más atrás: por alguna razón, quiere que llegues.', 4500); } else if (que === 'llega') {
        desarmar(); avanza(j, DUELO); armar(j, l);
        decir(j, 'Quien descose', 'contra el agujero', ACORRALADO, [{ texto: 'Ponerse en guardia', accion: () => j.avisar('Pegale a la aguja cuando esté cerca, así vuelve. Si te toca, te cose la manga y la ronda empieza de nuevo.', 7000) }]);
      }
    };

    /* ---- El duelo ---- */
    const nuevaRonda = (j: Juego): void => {
      const v = new Volea(Math.min(g.ronda, RONDAS.length - 1));
      if (duelo) { duelo.v = v; v.t = 3.5; return; }
      const a = new Aguja(); e!.escena.poner(a.objeto); e!.escena.poner(a.cola.objeto);
      duelo = { v, a, lado: Math.sign(j.jugador.pos[0] - g.sitio![0] - 0.5) || 1 };
      e!.escena.blanco({ nombre: 'La aguja', get radio() { return duelo?.v.fase === 'viene' ? 0.7 : 0; }, centro: () => duelo?.v.pos ?? [0, -99, 0], alGolpear: () => { if (duelo?.v.pegar()) sonar({ tono: 1200 + duelo.v.van * 120, hasta: 1900, dura: 0.18, onda: 'square', volumen: 0.05 }); } });
    };
    const pelear = (j: Juego, dt: number): void => {
      const x = duelo!, q = e!.quien!, u = j.jugador, s = medio(g.sitio!), pecho: Vec3 = [u.pos[0], u.ojos[1] - 0.3, u.pos[2]];
      if (quieto) { u.pos = [quieto.pos[0], u.pos[1], quieto.pos[2]]; u.vel = [0, Math.min(0, u.vel[1]), 0]; if ((quieto.t -= dt) <= 0) quieto = null; }
      // Si le dan la vuelta, cruza por el agujero.
      const lado = Math.sign(u.pos[0] - s[0]) || 1;
      if (x.v.fase === 'apunta' && lado !== x.lado && Math.abs(u.pos[0] - s[0]) > 1.5) { x.lado = lado; sonar({ tono: 300, hasta: 900, dura: 0.25, onda: 'sine', volumen: 0.07 }); }
      q.a.pos = [s[0] + x.lado * 1.6, s[1], s[2] + Math.sin(performance.now() / 900) * 0.6]; q.mirar(u.pos); q.actualizar(dt, 0, true);
      const suyo = alto(q), que = x.v.pasar(dt, suyo, pecho), d = plano(q.pos, u.pos), cerca = x.v.fase === 'viene' && Math.hypot(x.v.pos[0] - pecho[0], x.v.pos[1] - pecho[1], x.v.pos[2] - pecho[2]) < DEVUELVE;
      x.a.actualizar(dt, x.v.pos, x.v.fase === 'apunta' ? [-(u.pos[0] - s[0]), -0.6, -(u.pos[2] - s[2])] : x.v.vel, suyo, cerca);
      tarjeta?.pintar({ titulo: d < CERCA ? 'Tomá distancia' : d > LEJOS ? 'Acercate' : cerca ? '¡Ahora! Clic izquierdo' : 'Devolvele la aguja', grande: `Ronda ${Math.min(g.ronda + 1, RONDAS.length)}: ${Math.min(x.v.van, x.v.pide)}/${x.v.pide}`, parte: x.v.van / x.v.pide, apura: cerca });
      if (que === 'tira' || que === 'resta') { q.reaccionar('asiente'); sonar({ tono: 420, hasta: 980, dura: 0.3, onda: 'sine', volumen: 0.08 }); }
      if (que === 'cose') { quieto = { t: 0.7, pos: [...u.pos] }; sonar({ tono: 240, hasta: 110, dura: 0.35, onda: 'triangle', volumen: 0.1 }); j.render.particulas.estallar([u.pos[0] - 0.5, u.pos[1] + 0.8, u.pos[2] - 0.5], { arriba: '#17141a', lado: '#4a4452' }, 18); j.avisar('Te cosió la manga al aire. No duele, pero la ronda empieza de nuevo.', 2800); }
      if (que !== 'corta') return;
      const dice = PIERDE[g.ronda]!;
      g.ronda++; acorde(392, 523, 698);
      j.render.particulas.estallar([q.pos[0] - 0.5, q.pos[1] + 0.8, q.pos[2] - 0.5], { arriba: '#17141a', lado: '#efe3c8' }, 34);
      if (g.ronda < RONDAS.length) { j.avisar(dice, 6500); j.guardar(); nuevaRonda(j); return; }
      desarmar(); avanza(j, DECIDE); armar(j, camino(j)!);
      decir(j, 'Nadie', 'un retazo que quedó afuera', [dice, ...TREGUA(!!relatosDe(j)?.hechas().includes('cerezo'))], [{ texto: 'Escuchar', accion: () => preguntar(j) }]);
    };

    /* ---- La decisión ---- */
    const preguntar = (j: Juego): void => decir(j, 'Nadie', 'un retazo que quedó afuera', PREGUNTA, [
      { texto: 'Coserte al mundo', accion: () => decir(j, 'Nadie', 'hace falta un nombre', ['«¿Con qué nombre? El mío no lo encontré. Lo busqué en todos lados, y sólo quedaban los agujeritos.»', 'Le podés dar uno.'], [...NOMBRES.map((n, i) => ({ texto: n.nombre, accion: () => decir(j, n.nombre, 'recién con nombre', [n.dice], [{ texto: 'Empezar a coser', accion: () => coser(j, 'cosido', i) }]) })), { texto: 'Pensarlo un poco más' }]) },
      { texto: 'Cerrar el agujero, con vos del otro lado', accion: () => decir(j, 'Nadie', 'un retazo que quedó afuera', ['«Está bien. Del revés también se ven las estrellas. Más desprolijas.»'], [{ texto: 'Esperá, quiero pensarlo mejor', accion: () => preguntar(j) }, { texto: 'Cerrar', accion: () => coser(j, 'afuera', 0) }]) },
      { texto: 'Necesito pensarlo' },
    ]);
    const coser = (j: Juego, destino: Destino, nombre: number): void => {
      if (!e || g.paso !== DECIDE || cose) return;
      const l = puntadasDe(g.sitio!), dibujo = new Puntadas(l, destino === 'cosido' ? colores(j) : l.map((_, i): Color => (i % 2 ? '#b9b2a6' : '#7d7488')), 0);
      cose = { destino, nombre, van: 0, l, dibujo }; e.escena.poner(dibujo.objeto);
      j.avisar('Caminá de aro en aro, de un lado al otro del agujero. Cada paso es una puntada.', 6000);
    };
    const puntear = (j: Juego, dt: number): void => {
      const x = cose!, u = j.jugador.pos, q = e!.quien!, p = x.l[x.van];
      if (x.destino === 'cosido') { q.a.ruta = plano(q.pos, u) > 2 ? [[Math.floor(u[0]), g.sitio![1], Math.floor(u[2])]] : []; q.actualizar(dt, 4.3, true); } else { q.a.ruta = []; if (x.van < 3) q.actualizar(dt, 0, true); else if (q.pos[1] > -50) q.a.pos = [q.pos[0], -99, q.pos[2]], q.actualizar(dt, 0, false); }
      x.dibujo.actualizar(dt, x.van, u);
      e!.agujero!.actualizar(dt, 1 - x.van / PUNTADAS);
      tarjeta?.pintar({ titulo: x.destino === 'cosido' ? 'De un lado al otro' : 'Cerrá, puntada por puntada', grande: `${x.van} de ${PUNTADAS}`, parte: x.van / PUNTADAS, apura: false });
      if (plano(g.sitio!, u) > 20) { desarmar(); j.avisar('Te fuiste con el hilo a medio pasar, y se soltó. No pasó nada: el agujero sigue ahí.', 4000); return; }
      if (!p || plano(p, u) > PISA || Math.abs(u[1] - p[1]) > 1.6) return;
      x.van++; sonar({ tono: 330 * 2 ** (x.van / 8), dura: 0.35, onda: 'triangle', volumen: 0.08 });
      if (x.van >= PUNTADAS) terminar(j, x.destino, x.nombre);
    };
    const terminar = (j: Juego, destino: Destino, nombre: number): void => {
      const estrena = !g.premiado, s = senoresDe(j)!;
      g.destino = destino; g.nombre = destino === 'cosido' ? nombre : null; g.premiado = true; g.hoy = true;
      desarmar(); avanza(j, HECHO); acorde(392, 523, 659, 784, 1047);
      const cosa = destino === 'cosido' ? BORDADO : TIJERA;
      if (estrena) {
        j.inventario.sumar(r.num(MONEDA), PREMIO);
        for (const d of relatosDe(j)?.hechas() ?? []) s.mover(d, CONFIA, false);
        j.eventos.emitir('experiencia', { puntos: 80 }); j.eventos.emitir('fama', { por: 'aventura', puntos: 12, unica: 'nadie' });
      }
      // Cada final deja lo suyo, aunque sea el segundo.
      if (estrena || destino === 'cosido') j.inventario.sumar(r.num(cosa), 1);
      j.guardar(); camino(j); if (ruta) armar(j, ruta);
      decir(j, destino === 'cosido' ? comoSeLlama() : 'La última puntada', destino === 'cosido' ? 'con lugar en el mundo' : 'el hilo negro se terminó', [...(destino === 'cosido' ? COSIDO(comoSeLlama()) : AFUERA), estrena ? `En cada dominio se corrió la voz: confianza +${CONFIA}. Retal juntó ${PREMIO} monedas para vos, y te llevás ${destino === 'cosido' ? 'un bastidor de retazos' : 'la tijera'}.` : ''], [{ texto: destino === 'cosido' ? 'Hola' : 'Irse despacio' }]);
    };

    /* ---- Después ---- */
    const visitar = (j: Juego): void => {
      e?.quien?.mirar(j.jugador.pos);
      decir(j, comoSeLlama(), 'arregla lo que encuentra', [`«${DIARIO[g.dias % DIARIO.length]}»`], [{ texto: 'Hasta luego' }, { texto: '¿Qué encontraste entre las costuras?', ...(g.hoy ? { apagada: 'Hoy ya buscó. Mañana hay más' } : {}), accion: () => {
        if (g.hoy) return;
        g.hoy = true; g.dias++; j.inventario.sumar(r.num(MONEDA), REGALO); acorde(784, 988); j.guardar();
        decir(j, comoSeLlama(), 'arregla lo que encuentra', [`«${REGALO} monedas. Estaban entre dos mundos, así que no son de nadie.» Se queda pensando. «Eso antes me hacía menos gracia.»`], [{ texto: 'Gracias' }]);
      } }]);
    };
    const escuchar = (j: Juego): void => decir(j, 'La costura cerrada', 'del otro lado', OREJA, [{ texto: 'Dejar que siga' }, { texto: 'Descoser una puntada', accion: () => { if (g.paso !== HECHO || g.destino !== 'afuera') return; g.destino = null; desarmar(); avanza(j, DECIDE); if (camino(j)) armar(j, ruta!); decir(j, 'Nadie', 'un retazo que quedó afuera', ['El hilo cede enseguida, como si alguien lo hubiera estado empujando del otro lado.', '«¡Volviste! No. Digo. Hola. Pasaba por acá.»'], [{ texto: 'Hablar', accion: () => preguntar(j) }]); } }]);

    /* ---- Las notas, el mapa y la partida ---- */
    r.nota({ id: 'nadie', renglones: (j) => {
      if (!activo(j) || !j.datos.nadie || g.paso === HECHO) return [];
      if (!g.paso) return hilos(j) ? [{ titulo: 'El hilo negro', detalle: 'ya los tenés todos: mostráselos a Retal', listo: true }] : [];
      return [{ titulo: 'La otra punta del hilo', detalle: g.paso === CORRE ? 'seguilo a pie, y saltá los hilos cruzados' : g.paso === DUELO ? `devolvele la aguja: ronda ${g.ronda + 1} de ${RONDAS.length}` : 'junto al agujero, falta decidir', listo: false }];
    } });
    r.lugar({ id: 'nadie', lista: (j) => { const l = activo(j) ? lugar() : null; return l ? [l] : []; } });
    r.ficha({ id: 'nadie', cosido: true, capitulo: 'Pueblos', nombre: 'La otra punta del hilo negro', objeto: BORDADO, detalle: 'Todos los hilos negros eran uno solo. En la otra punta había un retazo que no entró en la costura, y que se quedó sin nombre. Descosía para que le quedara un lugar: lo que no se termina, no se cierra. Se lo puede coser al mundo, con un nombre nuevo, o cerrar el agujero. Si se cierra, después se puede volver a abrir.', pista: 'Terminá las historias de todos los dominios, y llevale los hilos a Retal.' });
    r.sistema({
      id: 'nadie',
      guardar: () => g,
      cargar(_, d) { g = leer(d, NOMBRES.length); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        e = null; corre = null; duelo = null; cose = null; quieto = null; ruta = null; busca = 0; marcada = ''; deja = INICIO; visto = false; antes = j.hora;
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        if (!j.datos.cosido || j.dimension) { delete j.datos.nadie; return; }
        j.datos.nadie = { get enCurso() { return g.paso >= CORRE && g.paso < HECHO; }, get destino() { return g.paso === HECHO ? g.destino : null; }, get nombre() { return g.paso === HECHO && g.destino === 'cosido' ? comoSeLlama() : null; }, get sitio() { return g.sitio; } } satisfies NadieVivo;
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) g.hoy = false;
        antes = j.hora;
        if (!activo(j)) { if (e) desarmar(); return; }
        if (!g.paso || !g.sitio) return;
        if (!ruta) { if ((busca -= dt) > 0) return; busca = 3; if (plano(g.sitio, j.jugador.pos) > 190 || !camino(j)) return; seguir(j); }
        const l = ruta!, u = j.jugador.pos, foco = g.paso === CORRE ? e?.quien?.pos ?? l[deja]! : g.sitio, d = plano(foco, u);
        const c = costureraDe(j), enRonda = c?.fase === 2 && (!c.eleccion || c.deFiesta);
        if (e && (e.paso !== g.paso || d > SE_VA || (g.paso === HECHO && g.destino === 'cosido' && !!e.quien === enRonda))) desarmar();
        if (!e) { if (d > SE_VE) return; if (g.paso === DUELO && g.ronda >= RONDAS.length) g.paso = DECIDE; armar(j, l); }
        if (g.paso === CORRE) { e!.agujero!.actualizar(dt, 1); return perseguir(j, dt, l); }
        if (cose) return puntear(j, dt);
        e!.agujero?.actualizar(dt, 1);
        if (g.paso === DUELO) { if (d < 30) pelear(j, dt); else { tarjeta?.pintar(null); if (duelo && duelo.v.van) nuevaRonda(j); } return; }
        e!.quien?.actualizar(dt, 0, true);
      },
    });
  },
} satisfies Paquete;
