import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { precioDe } from '../fama/reglas';
import { Guardia } from '../guardias/guardia';
import { guardiasDe } from '../guardias/reglas';
import type { PuenteMapa } from '../mapa';
import { lugaresPara } from '../plaza/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { Parada } from '../trabajos/dibujo';
import { trabajosDe, type MagiaViva } from '../trabajos/encargos';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { Senal } from './dibujo';
import { armarFavor, enLugar, GUIONES, OFRECE } from './favores';
import { botinDe, Hipo, Perseguidor, type Clase } from './persigue';
import { ABANDONO, amanecer, anotar, ANTES, BANDOS, comoDe, esconditeCon, extraCon, fulgorCon, HECHOS, leer, mover, nivelDe, nuevo, PACES, pacesDe, parteDe, precioCon, QUIENES, recuerdos, resumenDe, siguiente, TRAE, traeDe, TRAICION, type Bando, type BandosVivos, type Favor, type Hecho, type Nivel } from './reglas';

const MONEDA = 'base:moneda', META = 'bandos:favor', CELSA = QUIENES.magos.voz;
type Opciones = Dialogo['opciones'];
/** Metros a los que se ve a Celsa, y hasta los que llega una ciudad. */
const SE_VE = 60, CIUDAD = 46;
/** Segundos en una ciudad antes de que pase algo, y con cuánta diferencia. */
const LLEGA = 12, ENTRE = 90;
/** Lo que vende cada bando a quien tiene ese nivel. Siempre más caro que lo que pagan por lo mismo. */
export const VENDEN: Readonly<Record<Bando, readonly (readonly [id: string, cantidad: number, precio: number, nivel: Nivel])[]>> = {
  corona: [['supervivencia:flecha', 16, 12, 1], ['maquinas:lingote-hierro', 4, 20, 1], ['reino:pendon', 2, 14, 2], ['herreria:lanza-fina', 1, 90, 3]],
  magos: [['pociones:buho', 1, 18, 1], ['pociones:pluma', 1, 18, 1], ['noches:lucero', 1, 36, 2], ['pociones:elixir', 1, 120, 3]],
  bandada: [['cuevas:farol', 1, 14, 1], ['pociones:resorte', 1, 18, 1], ['cofres:engranaje', 1, 46, 2], ['pociones:topo-larga', 1, 60, 3]],
};
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));

/** Tres bandos que se acuerdan de lo que hacés: la Corona, los Candiles y la Bandada. Cambian precios, trabajos y quién te persigue. */
export default {
  id: 'bandos',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, recien = false, oyendo = false, antes = 0, juego: Juego | null = null;
    let celsa: { ciudad: Ciudad; cuerpo: Guardia; llama: Senal; charla: Interactuable } | null = null, busca = 0, marcas: Parada[] = [], marcado = '', aviso = 0;
    let sigue: Perseguidor | null = null, espera = LLEGA, donde = '';
    const hipo = new Hipo();
    const nivel = (b: Bando): Nivel => nivelDe(g.puntos[b]), lugarDe = (clave: string) => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave)?.t.nombre ?? '';
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };

    /** Hace algo que mueve puntos y cuenta si cambió lo que alguien piensa. */
    const mirando = (j: Juego, hacer: () => void): void => {
      const era = BANDOS.map(nivel);
      hacer();
      BANDOS.forEach((b, i) => {
        const n = nivel(b), q = QUIENES[b];
        if (n === era[i]) return;
        const sube = n > era[i]!, trae = traeDe(b, n);
        j.avisar(`${q.signo} Para ${q.con} ahora sos: ${comoDe(b, n)}.${trae ? ` ${trae}.` : sube ? ' Se les pasó el enojo.' : ''}`, 7500);
        if (sube) acorde(523, 659, 784); else acorde(392, 330, 262);
      });
    };
    const hecho = (que: Hecho, unica?: string): void => { const j = juego; if (j && !j.creativo) mirando(j, () => anotar(g, que, unica)); };

    /* ---- Los favores ---- */
    const borrar = (j: Juego): void => { for (const m of marcas) j.render.objetos.remove(m.objeto); marcas = []; marcado = ''; };
    const marcar = (j: Juego): void => {
      const f = g.favor, k = f && !f.lleva ? `${f.bando}:${f.puntos.join(';')}` : '';
      if (k === marcado) return;
      borrar(j);
      marcado = k;
      if (f && k) for (const p of f.puntos) { const m = new Parada(p, f.clase === 'recado' || f.bando !== 'magos'); marcas.push(m); j.render.objetos.add(m.objeto); }
    };
    const meta = (): Lugar | null => {
      const f = g.favor;
      if (!f || !f.puntos.length) return null;
      const s = GUIONES[f.bando][f.clase], de = juego?.jugador.pos ?? [0, 0, 0], pos = [...f.puntos].sort((a, b) => plano(a, de) - plano(b, de))[0]!;
      return f.lleva ? null : { id: META, nombre: s.titulo, detalle: f.clase === 'recado' ? `Hay que buscar ${s.que}` : `Faltan ${f.puntos.length} de ${f.total}`, pos, signo: 'mision', color: QUIENES[f.bando].color, propio: true };
    };
    const seguir = (j: Juego): void => { const l = meta(); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };
    const cobrar = (j: Juego, f: Favor): void => {
      g.favor = null;
      j.inventario.sumar(r.num(MONEDA), f.paga);
      acorde(659, 784, 988);
      hecho(`favor-${f.bando}`);
      j.eventos.emitir('experiencia', { puntos: 10 });
      j.eventos.emitir('logro', { que: 'favor', cosa: f.bando });
      listo(j);
    };
    const hacerFavor = (j: Juego, dt: number): void => {
      const f = g.favor;
      aviso -= dt;
      marcar(j);
      for (const m of marcas) m.actualizar(dt);
      const i = f ? enLugar(f, j.jugador.pos) : -1;
      if (!f || i < 0) return;
      const s = GUIONES[f.bando][f.clase];
      if (f.clase === 'vuelta') {
        const { cuando, luego, toca, listo: fin } = GUIONES[f.bando].vuelta;
        if (j.esNoche !== (cuando === 'noche')) { if (aviso <= 0) { aviso = 12; j.avisar(luego, 3500); } return; }
        const [p] = f.puntos.splice(i, 1);
        j.render.particulas.estallar([p![0], p![1] + 0.7, p![2]], { arriba: QUIENES[f.bando].color, lado: '#fff3d6' }, 24);
        acorde(784, 1047);
        if (f.puntos.length) { j.avisar(`${toca} Faltan ${f.puntos.length}.`, 2500); return listo(j); }
        j.avisar(`${fin} Te mandan ${monedas(f.paga)}.`, 5000);
        return cobrar(j, f);
      }
      f.lleva = true;
      acorde(440, 587, 659);
      j.avisar(`${GUIONES[f.bando].recado.aviso} ${f.bando === 'magos' ? 'Llevaselo' : 'Llevasela'} ${QUIENES[f.bando].a}. ${GUIONES[f.bando].recado.tienta}`, 7000);
      // De día la ve cualquiera.
      if (f.bando === 'bandada' && !j.esNoche) guardiasDe(j)?.alerta(f.ciudad, 1, `Alguien te vio agarrar ${s.titulo.toLowerCase()} y llamó a la guardia.`);
      listo(j);
    };

    /* ---- Las charlas ---- */
    const decir = (j: Juego, b: Bando, parrafos: string[], opciones: Opciones, mas: Partial<Dialogo> = {}): void => j.hablar({ nombre: QUIENES[b].voz, oficio: `Para ${QUIENES[b].con}: ${comoDe(b, nivel(b))}`, color: QUIENES[b].color, parrafos: parrafos.filter(Boolean), opciones, ...mas });
    /** Lo que se lleva encima, si es para alguien. */
    const entregas = (j: Juego, b: Bando): Opciones => {
      const f = g.favor;
      if (!f?.lleva) return [];
      const s = GUIONES[f.bando].recado;
      if (f.bando === b) return [{ texto: `Entregar ${s.que}`, accion: () => { if (g.favor !== f) return; cobrar(j, f); decir(j, b, [s.listo, `Te da ${monedas(f.paga)}.`], [{ texto: 'De nada' }]); } }];
      return [{ texto: `Ofrecerle ${s.que}`, accion: () => decir(j, b, [`«¿Eso es ${s.que}? Te doy ${monedas(OFRECE)}, y no pregunto cómo ${f.bando === 'magos' ? 'lo' : 'la'} conseguiste.»`, `${QUIENES[f.bando].nombre} ${f.bando === 'magos' ? 'van' : 'va'} a saber que fuiste vos, y no lo ${f.bando === 'magos' ? 'olvidan' : 'olvida'} rápido.`], [
        { texto: 'No, tiene dueño' },
        { texto: `Aceptar las ${monedas(OFRECE)}`, accion: () => {
          if (g.favor !== f) return;
          g.favor = null;
          j.inventario.sumar(r.num(MONEDA), OFRECE);
          mirando(j, () => { mover(g, f.bando, TRAICION, `le diste ${s.que} a ${QUIENES[b].con}`); mover(g, b, TRAE, `nos trajiste ${s.que}`); });
          acorde(330, 392, 370);
          listo(j);
        } },
      ]) }];
    };
    const pedir = (j: Juego, b: Bando, ciudad: string, desde: Vec3, volver: () => void): void => {
      const c = ciudadesDe(j).find((x) => x.clave === ciudad), no = (t: string) => decir(j, b, [t], [{ texto: 'Entiendo', accion: volver }]);
      if (g.favor) return no(g.favor.bando === b ? '«Lo que te pedí todavía está por hacerse.»' : '«Primero terminá lo que tenés entre manos. Se te nota en la cara.»');
      if (g.pidieron.includes(b)) return no('«Por hoy está todo. Mañana seguro que hay algo.»');
      const f = c && armarFavor(j.mundo, c, b, desde, nivel(b), Math.random);
      if (!f) return no('«Acá no hay nada para hacer. En otra ciudad, quizás.»');
      const s = GUIONES[b][f.clase], hora = f.clase === 'vuelta' ? ` Son ${f.total}, y se hace ${GUIONES[b].vuelta.cuando === 'noche' ? 'de noche' : 'de día'}.` : '';
      decir(j, b, [`«${s.pide}»`, `${s.titulo}.${hora} Paga ${monedas(f.paga)}. No hay apuro.`, b === 'corona' ? 'A la Bandada no le va a gustar.' : 'A la Corona no le va a gustar.'], [{ texto: 'Mejor no', accion: volver }, { texto: 'Me ocupo', accion: () => {
        g.favor = f; g.pidieron.push(b); aviso = 0;
        acorde(523, 784); marcar(j); seguir(j); listo(j);
      } }]);
    };
    const vender = (j: Juego, b: Bando, volver: () => void): void => {
      const hay = VENDEN[b].filter(([id]) => r.existe(id)), oro = j.inventario.cuentaDe(MONEDA), n = nivel(b);
      const trato = ([id, cantidad, precio]: (typeof hay)[number], falta = false) => ({ pide: [{ id: MONEDA, cantidad: precioDe(j, precio, b), ...(falta ? { hay: oro } : {}) }], da: [{ id, cantidad }], detalle: r.def(r.num(id)).nombre });
      const puede = (x: (typeof hay)[number]) => n >= x[3] && (j.creativo || oro >= precioDe(j, x[2], b));
      decir(j, b, [`Tenés ${monedas(oro)}.`, hay.some((x) => x[3] > n) ? '«Hay más cosas, para quien tenga más confianza.»' : ''], [{ texto: 'Volver', accion: volver }, ...hay.filter(puede).map((x) => ({ texto: 'Comprar', trato: trato(x), accion: () => {
        if (!j.creativo && !j.inventario.gastar(r.num(MONEDA), precioDe(j, x[2], b))) return;
        j.inventario.sumar(r.num(x[0]), x[1]);
        acorde(988, 1319); j.guardar();
        vender(j, b, volver);
      } }))], { tratos: hay.filter((x) => n >= x[3] && !puede(x)).map((x) => trato(x, true)) });
    };
    const contar = (j: Juego, b: Bando, volver: () => void): void => decir(j, b, BANDOS.flatMap((x) => { const n = nivel(x), t = traeDe(x, n), s = siguiente(g.puntos[x]); return [`${QUIENES[x].signo} ${QUIENES[x].nombre}: ${comoDe(x, n)} (${g.puntos[x]}${s === null ? '' : `, sigue en ${s}`}). ${t ? `${t}.` : 'Ni bien ni mal.'}`]; }), [{ texto: 'Volver', accion: volver }]);
    const abrir = (j: Juego, b: Bando, ciudad: string, desde: Vec3, salir: (() => void) | null): void => {
      const volver = () => abrir(j, b, ciudad, desde, salir), n = nivel(b), p = g.puntos[b], f = g.favor, cuesta = pacesDe(p), s = siguiente(p), que = recuerdos(g, b);
      decir(j, b, [
        ...(b === 'magos' ? [que.length ? '' : '«Cuidamos la luz de los faros, uno por candil. ¿Vos también la viste inclinarse? Entonces ya nos conocemos.»'] : []),
        ...(que.length ? que : ['«De vos no sabemos nada. Todavía.»']), traeDe(b, n) ? `${traeDe(b, n)}.` : '',
      ], [
        ...(salir ? [{ texto: 'Volver', accion: salir }] : [{ texto: 'Hasta luego' }]),
        ...entregas(j, b),
        ...(f ? [] : [{ texto: '¿Hace falta algo?', accion: () => pedir(j, b, ciudad, desde, volver) }]),
        ...(n < 0 ? [{ texto: `Hacer las paces (${monedas(cuesta)})`, ...(j.inventario.cuentaDe(MONEDA) < cuesta ? { apagada: `Te faltan ${monedas(cuesta - j.inventario.cuentaDe(MONEDA))}. También se arregla con favores` } : {}), accion: () => {
          if (nivel(b) >= 0 || !j.inventario.gastar(r.num(MONEDA), cuesta)) return;
          mirando(j, () => mover(g, b, PACES - g.puntos[b], 'viniste a hacer las paces'));
          listo(j); volver();
        } }] : []),
        ...(n > 0 ? [{ texto: '¿Qué tenés para vender?', accion: () => vender(j, b, volver) }] : []),
        ...(f?.bando === b ? [{ texto: 'No voy a poder con lo que me pediste', accion: () => { g.favor = null; mirando(j, () => mover(g, b, ABANDONO, HECHOS.dejar.dice)); listo(j); volver(); } }] : []),
        { texto: '¿Qué se dice de mí?', accion: () => contar(j, b, volver) },
      ], { avance: { texto: s === null ? `${p}, lo más alto` : `${p} de ${s}`, parte: parteDe(p) } });
    };

    /* ---- Celsa ---- */
    const sacarCelsa = (j: Juego): void => { if (!celsa) return; celsa.cuerpo.liberar(); celsa.llama.liberar(); j.interactuables.delete(celsa.charla); celsa = null; };
    const verCelsa = (j: Juego, dt: number): void => {
      if (celsa) { celsa.cuerpo.actualizar(dt, 0, true); celsa.llama.actualizar(celsa.cuerpo.pos, dt); if (plano(celsa.ciudad.centro, j.jugador.pos) > SE_VE + 12) sacarCelsa(j); return; }
      if ((busca -= dt) > 0) return;
      busca = 2;
      const ciudad = ciudadesDe(j).find((x) => plano(x.centro, j.jugador.pos) < SE_VE);
      // El último lugar es del heraldo, y los primeros, del mercado y la fiesta.
      const l = ciudad ? lugaresPara(j.mundo, ciudad.centro, ciudad.puertas, 9) : [], p = l.length > 1 ? l.at(-2) : undefined;
      if (!ciudad || !p) return;
      const cultura = CULTURAS[ciudad.cultura]!, rol = cultura.roles.find((x) => x.ella && !x.nino && !x.vela && x.id !== 'custodia') ?? cultura.roles.find((x) => !x.nino && !x.vela), cuerpo = new Guardia(j, ciudad, 941, [p[0] + 0.5, p[1], p[2] + 0.5], rol);
      cuerpo.mirar(ciudad.centro);
      const llama = new Senal('llama', '#ffd98a');
      j.render.objetos.add(llama.objeto);
      const charla: Interactuable = { radio: 0.7, nombre: CELSA, rotulo: `Hablar con ${CELSA}`, centro: () => [cuerpo.pos[0], cuerpo.pos[1] + 1, cuerpo.pos[2]], alUsar: (q) => { cuerpo.mirar(q.jugador.pos); abrir(q, 'magos', ciudad.clave, p, null); } };
      j.interactuables.add(charla);
      celsa = { ciudad, cuerpo, llama, charla };
    };

    /* ---- Quién te persigue ---- */
    const soltar = (): void => { sigue?.liberar(); sigue = null; };
    const salir = (j: Juego, c: Ciudad, clase: Clase): boolean => {
      const p = Perseguidor.sitio(j, Math.random);
      if (!p) return false;
      sigue = new Perseguidor(j, c, clase, p, {
        toca() {
          if (clase === 'ratero') {
            const n = botinDe(j.inventario.cuentaDe(MONEDA));
            if (!n || !j.inventario.gastar(r.num(MONEDA), n)) { j.avisar('Un ratero te revisó los bolsillos y se fue decepcionado.', 4000); return 0; }
            sonar({ tono: 900, hasta: 500, dura: 0.15, onda: 'square', volumen: 0.05 });
            j.avisar(`¡Un ratero de la Bandada te sacó ${monedas(n)}! Corré: si lo alcanzás, las devuelve.`, 5500);
            listo(j);
            return n;
          }
          hipo.empezar();
          (j.datos.magia as MagiaViva | undefined)?.apagar?.(0.5);
          j.avisar('Un candil ofendido te echó un hechizo de hipo. Se pasa solo, pero te apagó la mitad del fulgor.', 5500);
          return 0;
        },
        devuelve(n) { j.inventario.sumar(r.num(MONEDA), n); acorde(988, 1319); j.avisar(`«¡Está bien, está bien! Tomá.» Recuperaste ${monedas(n)}.`, 4000); listo(j); },
        fin(n) { j.avisar(n ? `El ratero se perdió entre las casas con ${monedas(n)}. ${QUIENES.bandada.voz} sabe cómo arreglar esto.` : 'Quien te seguía se cansó.', 4500); },
      });
      j.avisar(clase === 'ratero' ? 'Alguien te viene siguiendo. No le debés caer bien a la Bandada.' : 'Alguien te sigue, y le brilla la mano. Los Candiles no se olvidaron.', 4500);
      return true;
    };
    const vigilar = (j: Juego, dt: number): void => {
      if (sigue) {
        // Con lo que se llevó no desaparece: lo devuelve si hay que cortar.
        sigue.actualizar(dt);
        if (sigue.acabo) soltar();
        return;
      }
      const c = ciudadesDe(j).find((x) => plano(x.centro, j.jugador.pos) < CIUDAD);
      if (c?.clave !== donde) { donde = c?.clave ?? ''; espera = Math.max(espera, LLEGA); }
      if (!c || j.jugador.montura || j.soloCubre || guardiasDe(j)?.estrellas || (espera -= dt) > 0) return;
      const una = (que: string, hacer: () => boolean): boolean => { const k = `${que}:${c.clave}`; if (g.salieron.includes(k) || !hacer()) return false; g.salieron.push(k); espera = ENTRE; return true; };
      if (nivel('corona') === -2 && !j.esNoche && una('cartel', () => { guardiasDe(j)?.alerta(c.clave, 1, 'La guardia te reconoció: tu cara está en un cartel.'); return !!guardiasDe(j)?.estrellas; })) return;
      if (nivel('corona') === 3) return;
      if (nivel('bandada') === -2 && una('ratero', () => salir(j, c, 'ratero'))) return;
      if (nivel('magos') === -2 && una('bromista', () => salir(j, c, 'bromista'))) return;
      espera = 5;
    };

    /** Lo que ya se había hecho antes de que hubiera bandos. Queda anotado, pero no deja a nadie en contra. */
    const recordar = (j: Juego): void => {
      const rango = (j.datos.reino as { rango: number } | undefined)?.rango ?? 0, golpes = (j.datos.golpe as { hechos: number } | undefined)?.hechos ?? 0, hechos = trabajosDe(j)?.hechos ?? {}, magia = j.datos.magia as MagiaViva | undefined;
      const caza = Math.min(12, (hechos.caza ?? 0) * 2), encargos = Math.min(12, (hechos.magia ?? 0) * 2);
      mirando(j, () => {
        mover(g, 'corona', rango * 12, HECHOS.rango.dice); mover(g, 'corona', caza, HECHOS.caza.dice);
        mover(g, 'magos', magia?.sabe('chispa') ? 10 : 0, HECHOS.faro.dice); mover(g, 'magos', encargos, HECHOS.magia.dice); mover(g, 'magos', magia?.sabe('llama') ? 25 : 0, HECHOS.proeza.dice);
        mover(g, 'bandada', Math.min(50, golpes * 12), HECHOS.limpio.dice);
        for (const b of BANDOS) for (const x of g.memoria[b]) x.dia = ANTES;
      });
    };

    r.nota({ id: 'bandos', renglones: () => { const f = g.favor; return f ? [{ titulo: GUIONES[f.bando][f.clase].titulo, detalle: f.lleva ? `llevale ${GUIONES[f.bando].recado.que} ${QUIENES[f.bando].a}` : f.clase === 'recado' ? 'seguí la marca' : `${f.total - f.puntos.length} de ${f.total}, ${GUIONES[f.bando].vuelta.cuando === 'noche' ? 'de noche' : 'de día'}`, listo: f.lleva }] : []; } });
    r.lugar({ id: 'bandos', lista: () => { const m = meta(); return [...(m ? [m] : []), ...(celsa ? [{ id: `bandos:celsa:${celsa.ciudad.clave}`, nombre: CELSA, detalle: `${QUIENES.magos.nombre}, en ${lugarDe(celsa.ciudad.clave)}`, pos: celsa.cuerpo.pos, signo: 'persona', color: QUIENES.magos.color, cerca: 12 } as const] : [])]; } });
    r.ficha({ id: 'bandos', capitulo: 'Pueblos', nombre: 'Los bandos', objeto: MONEDA, detalle: 'La Corona, los Candiles y la Bandada se acuerdan de lo que hacés. Hablá con el heraldo, con Celsa Candil o con Pía Urraca. Según cómo te lleves con cada uno cambian los precios, los trabajos y quién te persigue.', pista: 'En las plazas se habla de vos.' });

    r.sistema({
      id: 'bandos',
      // Lo que piensan viaja con quien juega; el favor queda en el archipiélago donde se pidió.
      viaja: (d, alla) => ({ ...leer(d), favor: leer(alla).favor }),
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        recien = !cargado;
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j; antes = j.hora; busca = 0; espera = LLEGA; donde = ''; aviso = 0;
        // Lo dibujado se fue con el mundo anterior.
        celsa = null; sigue = null; marcas = []; marcado = ''; hipo.parar();
        const vale = (b: Bando) => (j.creativo ? 0 : nivel(b));
        j.datos.bandos = {
          nivel: vale, precio: (b, n) => precioCon(n, vale(b)), extra: (b, n) => extraCon(n, vale(b)), hecho,
          perdona() { if (j.creativo || g.perdono || nivel('corona') < 2) return false; g.perdono = true; return true; },
          get escondite() { return esconditeCon(vale('bandada')); }, get fulgor() { return fulgorCon(vale('magos')); },
          charla: (b, ciudad, desde, volver) => (j.creativo ? [] : [...entregas(j, b), { texto: `¿Cómo estoy con ${QUIENES[b].con}?`, accion: () => abrir(j, b, ciudad, desde, volver) }]),
          resumen: (b) => resumenDe(b, vale(b)),
        } satisfies BandosVivos;
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        e.on('fama', ({ por, unica }) => { if (por === 'torneo' && !unica) hecho('torneo'); else if (por === 'caza') hecho('caza'); else if (por === 'magia') { if (unica && !unica.startsWith('varita:')) hecho('proeza', unica); else if (!unica) hecho('magia'); } });
        e.on('hazana', ({ id }) => { if (id.startsWith('reino:rango-')) hecho('rango', id); });
        e.on('jefe:vencido', ({ id }) => hecho(id === 'dragon' ? 'dragon' : 'jefe'));
        e.on('logro', ({ que }) => { if (que === 'faro') hecho('faro'); });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) mirando(j, () => amanecer(g));
        antes = j.hora;
        if (j.creativo) { sacarCelsa(j); soltar(); return; }
        if (recien) { recien = false; recordar(j); }
        verCelsa(j, dt);
        hacerFavor(j, dt);
        hipo.actualizar(j, dt);
        if (j.estado === 'juego') vigilar(j, dt);
      },
    });
  },
} satisfies Paquete;
