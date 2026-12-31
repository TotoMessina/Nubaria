import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { type Cual, DOMINIOS } from '../cosido/dominios';
import { type Cosido, HILO } from '../cosido/tejido';
import { conquistaDe } from '../conquista/reglas';
import { BATALLA, eleccionDe } from '../costurera/reglas';
import { Guardia } from '../guardias/guardia';
import type { PuenteMapa } from '../mapa';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, rivalDe, RIVALIDADES, parejaDe, senoresDe } from '../senores/reglas';
import { genteDe } from '../senores/ropa';
import { Tarjeta } from '../trabajos/dibujo';
import type { Poblado } from '../vecindad/trazado';
import { buscar, type Campo, medir } from './campo';
import { Carpa, Pendon } from './dibujo';
import { type Lado, Pelea } from './pelea';
import { amanecer, anunciar, type Bando, CADA, defiende, DESDE, type FronterasVivas, HASTA, leer, META, nuevo, olvidar, PAGA, proxima, quienes, terminar, VALE } from './reglas';

const MONEDA = 'base:moneda', LUGAR = 'fronteras:campo';
/** Metros a los que se arma el campo y a los que se desarma. */
const SE_VE = 75, SE_VA = 95;
/** Lo que regala cada dominio la primera vez que se gana con su gente. */
const ESTANDARTE: Partial<Record<Cual, string>> = { corona: 'corona:estandarte', escarcha: 'ciudades:estandarte-norte', selva: 'selva:estandarte', noche: 'noche:estandarte', palmares: 'palmares:estandarte', tinta: 'tinta:estandarte', voltaje: 'voltaje:cartel', canon: 'vapor:cartel', umbria: 'ciudades:estandarte-espiral', prisma: 'ciudades:estandarte-astro', cerezo: 'ciudades:estandarte-petalo', brasa: 'ciudades:estandarte-rueda' };
/** Lo que dice al recibirte quien lleva el pendón. */
const GRITA: Partial<Record<Cual, string>> = {
  corona: 'Por la reina, por el prado, y por el almuerzo que nos espera.', voltaje: 'Probabilidad de ganar: sesenta por ciento. Con usted, sesenta y uno.', canon: 'Esto se resuelve antes de que hierva el agua.', selva: 'La selva no empuja. La selva crece, y el otro se corre.',
  noche: 'Vinimos de día. Que se note el esfuerzo.', escarcha: 'Traje el almohadón de mi abuela. Está relleno de piedras. Es broma. Creo.', palmares: 'El que cae, se sienta. El que se sienta, cuenta un cuento. Reglas del mar.', tinta: 'Si perdemos, lo tachamos y lo dibujamos de nuevo.',
  umbria: 'Vamos a ganar. Pero calladitos.', prisma: 'Los astros están de nuestro lado. El sol, por ejemplo, les da en la cara.', cerezo: 'Con respeto, con calma y con todo el almohadón.', brasa: '¡Al rojo vivo! Es una forma de decir. No traigan nada al rojo vivo.',
};
type Opciones = Dialogo['opciones'];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), mayus = (t: string) => t.replace(/^./, (l) => l.toUpperCase());
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
const cuerno = () => { sonar({ tono: 196, hasta: 294, dura: 0.6, onda: 'sawtooth', volumen: 0.06 }); sonar({ tono: 294, hasta: 262, dura: 0.9, onda: 'sawtooth', volumen: 0.06, demora: 0.6 }); };
const COMO = 'Hay tres pendones. Un lado toma uno cuando tiene más gente alrededor, y vos contás por dos. Cada pendón tomado suma puntos: gana quien llega primero a 100.';

/** Batallas de frontera entre dominios rivales, con almohadones y sin muertes. Sólo en el Mundo Cosido. */
export default {
  id: 'fronteras',
  // Sin pedir `senores`: lo haría instalarse antes que los bloques que usa.
  requiere: ['base', 'cosido'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, tarjeta: Tarjeta | null = null, pelea: Pelea | null = null, mide = 0;
    let escena: { campo: Campo; lados: [Cual, Cual]; pendones: Pendon[]; k: number[]; carpas: Carpa[]; gente: Guardia[]; charlas: Interactuable[] } | null = null;
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));
    const puntadas = (j: Juego) => (j.datos.puntadas as { x: number; y: number; z: number }[] | undefined) ?? [];
    /** Uno de los dos responde a otro reino: no pelea por su cuenta. */
    const responde = (j: Juego, ...l: Cual[]): Cual | undefined => l.find((d) => conquistaDe(j)?.senor(d));
    /** Las que se pueden pelear: con la costura puesta, sin tregua, y de las que ya se conoce a alguno de los dos. */
    const abiertas = (j: Juego): string[] => { const s = senoresDe(j); return s && eleccionDe(j) !== 'descoser' ? RIVALIDADES.filter((p) => !s.tregua(p.a) && !responde(j, p.a, p.b) && (s.conoce(p.a) || s.conoce(p.b))).map((p) => p.id) : []; };
    const temprano = (j: Juego) => j.hora < HASTA;
    const cuando = (j: Juego): string => (g.faltan === null ? '' : g.faltan > 1 ? `en ${g.faltan} días` : g.faltan ? 'mañana' : temprano(j) ? 'hoy' : 'hoy, pero ya se hizo tarde');
    const campoPara = (j: Juego, d: Cual): Campo | null => {
      const c = cosido(j);
      if (!c) return null;
      const ciudades = (j.datos.ciudades as Ciudad[] | undefined) ?? [], pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], hechos: Vec3[] = [];
      for (const [i, b] of j.mundo.cambios) if (b) hechos.push(j.mundo.posicion(i));
      return buscar(j.mundo, c, puntadas(j), d, (x, z) => ciudades.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 58) || pueblos.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 44) || hechos.reduce((n, p) => n + Number(Math.hypot(p[0] - x, p[2] - z) < 20), 0) > 5, Math.random);
    };
    /** Busca dónde y la anuncia. Si en la orilla de quien defiende no hay lugar, se pelea en la del otro. */
    const armar = (j: Juego, id: string, dias?: number): boolean => {
      const [ataca, d] = quienes(g, id), campo = campoPara(j, d) ?? campoPara(j, ataca);
      if (!campo) return false;
      g.paz = false;
      anunciar(g, id, campo.sitio, dias);
      return true;
    };
    const lugar = (): Lugar | null => { const d = defiende(g); return g.sitio && g.ataca && d ? { id: LUGAR, nombre: `Batalla: ${nombreDe(g.ataca)} contra ${enFrase(d)}`, detalle: g.faltan ? `Es ${g.faltan > 1 ? `en ${g.faltan} días` : 'mañana'}, desde temprano` : 'Es hoy. Hablá con quien lleva el pendón de cada lado', pos: g.sitio.centro, signo: 'mision', color: colorDe(g.ataca), propio: true, importante: true } : null; };

    /* ---- El campo ---- */
    const desarmar = (j: Juego): void => {
      if (!escena) return;
      for (const x of [...escena.pendones, ...escena.carpas, ...escena.gente]) x.liberar();
      for (const c of escena.charlas) j.interactuables.delete(c);
      escena = null;
    };
    const cortar = (): void => { pelea?.liberar(); pelea = null; tarjeta?.pintar(null); };
    const ladoDe = (d: Cual): Lado => ({ nombre: enFrase(d), color: colorDe(d), cultura: DOMINIOS.find((x) => x.id === d)!.ciudad ?? '', suya: genteDe(d) ?? undefined });
    const montar = (j: Juego): void => {
      const d = defiende(g), a = g.ataca;
      if (!g.sitio || !d || !a) return;
      let campo = medir(j.mundo, g.sitio);
      if (!campo) {
        // Se construyó o se cavó ahí: hay que correrse.
        campo = campoPara(j, d) ?? campoPara(j, a);
        if (!campo) { olvidar(g); j.avisar('Los dos lados dieron vueltas buscando un campo parejo, no encontraron, y se fueron a comer.', 5000); return; }
        g.sitio = campo.sitio;
        j.avisar('Donde iban a pelear ya no hay lugar. Se corrieron un poco: mirá el mapa.', 5000); j.guardar();
        return;
      }
      const lados: [Cual, Cual] = [a, d], colores = [colorDe(a), colorDe(d)] as const, medio = campo.sitio.centro;
      escena = { campo, lados, k: [0, 0, 0], pendones: campo.pendones.map((p) => new Pendon(j, p, colores)), carpas: campo.campamentos.map((p, i) => new Carpa(j, p, medio, colores[i]!)), gente: [], charlas: [] };
      lados.forEach((x, i) => {
        const l = ladoDe(x), c = campo.campamentos[i]!, p = [...campo.tiendas[i]!].sort((q, w) => plano(q, medio) - plano(w, medio))[0] ?? c, quien = new Guardia(j, { cultura: l.cultura }, 520 + i * 41, [p[0] + 0.5, p[1], p[2] + 0.5], undefined, l.suya), nombre = `El pendón ${conDe(x)}`;
        quien.soltarFarol(); quien.mirar([medio[0] + 0.5, medio[1], medio[2] + 0.5]);
        const charla: Interactuable = { radio: 0.75, nombre, rotulo: 'Hablar', centro: () => [quien.pos[0], quien.pos[1] + 1, quien.pos[2]], alUsar: (q) => { quien.mirar(q.jugador.pos); if (q.creativo) q.avisar('«Vos mirá tranquilo, que esto es entre nosotros.»', 2500); else hablar(q, i as Bando); } };
        j.interactuables.add(charla);
        escena!.gente.push(quien); escena!.charlas.push(charla);
      });
    };

    /* ---- La pelea ---- */
    const empezar = (j: Juego, mio: Bando): void => {
      if (!escena || pelea || g.hoy || g.faltan !== 0) return;
      const { campo, lados } = escena;
      pelea = new Pelea(j, campo, [ladoDe(lados[0]), ladoDe(lados[1])], mio, g.ganadas, (t) => j.avisar(t, 3000));
      cuerno();
      j.avisar(`¡Empezó! Peleás con ${enFrase(lados[mio])}. Parate al lado de los pendones para tomarlos.`, 5000);
    };
    const cerrar = (j: Juego, p: Pelea): void => {
      const { lados } = escena!, final = p.final, mio = lados[p.mio], otro = lados[1 - p.mio]!, s = senoresDe(j)!;
      // Si quien juega se fue, los demás siguieron: gana quien iba adelante.
      const gana = final === 'lejos' ? (p.puntos[0] === p.puntos[1] ? null : lados[p.puntos[0] > p.puntos[1] ? 0 : 1]) : final === 'empate' ? null : lados[final!], cuenta = `${Math.floor(p.puntos[p.mio])} a ${Math.floor(p.puntos[1 - p.mio]!)}`;
      escena!.k = p.tomas.map(() => (gana ? (gana === lados[1] ? 1 : -1) : 0));
      cortar();
      terminar(g, gana);
      const cambia = gana ? conquistaDe(j)?.batalla(gana, gana === mio ? otro : mio) ?? '' : '';
      if (final === 'lejos') { j.avisar(`Te fuiste del campo y siguieron sin vos. ${gana ? `Ganó ${enFrase(gana)}. ${cambia}` : 'Terminó en empate.'}`, 6000); j.guardar(); return; }
      const bien = gana === mio, paga = bien ? PAGA.gana + (eleccionDe(j) === 'dejar' ? BATALLA : 0) : PAGA.pierde, premio = bien && !g.premios.includes(mio) ? ESTANDARTE[mio] : undefined, regalo = premio && r.existe(premio) ? premio : null;
      j.inventario.sumar(r.num(MONEDA), paga);
      if (regalo) { g.premios.push(mio); j.inventario.sumar(r.num(regalo), 1); }
      if (bien) {
        g.ganadas++;
        acorde(392, 523, 659, 784, 1047);
        const q = j.jugador.pos;
        j.render.particulas.estallar([q[0] - 0.5, q[1] + 1.5, q[2] - 0.5], { arriba: colorDe(mio), lado: '#efe4cc' }, 60);
        j.eventos.emitir('fama', { por: 'aventura', puntos: 4 });
        j.eventos.emitir('hazana', { id: 'fronteras' });
        s.mover(mio, VALE.gana);
      } else { acorde(392, 349, 330); s.mover(mio, VALE.pierde, false); }
      j.eventos.emitir('experiencia', { puntos: bien ? 40 : 15 });
      j.guardar();
      j.hablar({ nombre: `El pendón ${conDe(mio)}`, oficio: bien ? 'Victoria en la frontera' : gana ? 'Esta vez no fue' : 'Empate', color: colorDe(mio), parrafos: [
        bien ? `Ganaron ${cuenta}. Del otro lado ya están doblando las carpas, y alguien pidió que le devuelvan un zapato.` : gana ? `Ganó ${enFrase(gana)}, ${cuenta.split(' a ').reverse().join(' a ')}. «Igual viniste, y eso no se olvida.»` : `Empataron ${cuenta}. Nadie sabe bien qué hacer con un empate, así que se dieron la mano.`,
        `Te dan ${monedas(paga)}.${regalo ? ` Y de recuerdo, esto: ${r.def(r.num(regalo)).nombre.toLowerCase()}.` : ''}`,
        cambia,
        gana ? `La próxima vez, ${enFrase(gana === mio ? otro : mio)} va a ir a buscar el desquite a una orilla ${conDe(gana)}.` : '',
      ].filter(Boolean), opciones: [{ texto: bien ? '¡Bien peleado!' : 'Será la próxima' }] });
    };
    const hablar = (j: Juego, i: Bando): void => {
      if (!escena || pelea) return;
      const d = escena.lados[i], otro = escena.lados[1 - i]!, s = senoresDe(j), volver = () => hablar(j, i), pinta = (parrafos: string[], opciones: Opciones) => j.hablar({ nombre: `El pendón ${conDe(d)}`, oficio: i ? 'defiende su orilla' : g.ganan[g.cual] ? 'viene a buscar el desquite' : 'viene a desafiar', color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones });
      if (!s) return;
      if (g.hoy) return pinta(['«Por hoy ya está. Me duele hasta el almohadón.»'], [{ texto: 'Que descansen' }]);
      const tarde = j.hora < DESDE || !temprano(j) ? 'Sólo se pelea de mañana' : g.faltan ? 'Todavía no es el día' : '', echado = s.nivel(d) === -2 ? 'Te tienen en la lista negra' : '', paz = s.puntos(d) >= 20 && s.puntos(otro) >= 20;
      pinta([`«${GRITA[d] ?? ''}»`, COMO, 'Se pelea con almohadones. A quien no puede más lo sientan un rato, y vuelve.', s.nivel(d) === 3 ? '' : `Pelear acá acerca ${aDe(d)}, y si ganan, le molesta ${aDe(otro)}.`], [
        { texto: 'Los dejo prepararse' },
        { texto: `Pelear con ${enFrase(d)}`, ...(echado || tarde ? { apagada: echado || tarde } : {}), accion: () => empezar(j, i) },
        { texto: 'Proponer que hoy no peleen', ...(!paz ? { apagada: 'Los dos lados te tienen que abrir la puerta' } : tarde ? { apagada: tarde } : {}), accion: () => pinta(['Los dos lados te escuchan. Compartirían la comida y se irían a casa. Nadie gana, y los dos te lo agradecen un poco.', 'Una tregua de verdad la cocina Retal, en La Costura.'], [{ texto: 'Mejor no', accion: volver }, { texto: 'Que coman juntos', accion: () => {
          if (g.hoy || g.faltan !== 0) return;
          terminar(g, null);
          s.mover(d, VALE.paz, false); s.mover(otro, VALE.paz, false);
          acorde(392, 494, 587, 784); j.eventos.emitir('experiencia', { puntos: 25 }); j.guardar();
          pinta(['Sacaron una manta, pan y tres clases de queso. Alguien usó un pendón de mantel.'], [{ texto: 'Buen provecho' }]);
        } }]) },
      ]);
    };

    /* ---- Con cada señor ---- */
    const estado = (j: Juego, d: Cual, nombre: string, volver: () => void): void => {
      const id = parejaDe(d)!, rival = rivalDe(d)!, s = senoresDe(j)!, otra = () => estado(j, d, nombre, volver), dueno = g.ganan[id], viene = g.faltan !== null && g.cual === id, l = viene ? lugar() : null, suelta = eleccionDe(j) === 'descoser', sujeto = responde(j, d, rival), tregua = suelta || s.tregua(d) || !!sujeto;
      j.hablar({ nombre, oficio: `La frontera con ${enFrase(rival)}`, color: colorDe(d), parrafos: [
        suelta ? 'El mundo está descosido: ya no hay frontera por la que pelear.' : sujeto ? `Ahora ${enFrase(sujeto)} le responde ${aDe(conquistaDe(j)!.senor(sujeto)!)}, y un vasallo no pelea por su cuenta.` : tregua ? 'Con la tregua, en la frontera sólo se cruzan saludos.' : viene ? `Se pelea ${cuando(j)}, desde temprano, en una orilla ${conDe(defiende(g)!)}. ${mayus(enFrase(g.ataca!))} ${dueno ? 'va a buscar el desquite' : 'es quien desafía'}.` : g.paz ? 'Pediste que no te cuenten de batallas. Se arreglan solos.' : `No hay ninguna batalla anunciada por este lado. Suele haber una cada ${CADA + 2} días, más o menos.`,
        dueno ? `La última la ganó ${enFrase(dueno)}.` : 'Todavía no se midieron desde que llegaste.',
        tregua ? '' : `${COMO} Nadie sale lastimado, y faltar no enoja a nadie.`, g.ganadas ? `Batallas que ganaste: ${g.ganadas}.` : '',
      ].filter(Boolean), opciones: [
        { texto: 'Volver', accion: volver },
        ...(l ? [{ texto: 'Marcar el campo en el mapa', accion: () => { (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); otra(); } }] : []),
        ...(tregua || viene ? [] : [{ texto: 'Desafiarlos para mañana', ...(g.faltan !== null ? { apagada: 'Ya hay una batalla anunciada en otra frontera' } : s.nivel(d) < 0 ? { apagada: 'Primero tienen que confiar un poco en vos' } : {}), accion: () => { if (g.faltan !== null) return; if (!armar(j, id, 1)) { j.avisar('No encontraron un campo parejo donde pelear. Probá otro día.', 4000); return otra(); } cuerno(); j.guardar(); otra(); } }]),
        ...(tregua ? [] : [g.paz ? { texto: 'Que me avisen de las batallas', accion: () => { g.paz = false; g.calma = 0; j.guardar(); otra(); } } : { texto: 'No quiero más avisos de batallas', accion: () => { g.paz = true; if (!pelea) olvidar(g); j.guardar(); otra(); } }]),
      ] });
    };
    charlas.add((j, d, nombre, volver) => (rivalDe(d) && cosido(j) && j.datos.fronteras ? [{ texto: `La frontera con ${enFrase(rivalDe(d)!)}`, accion: () => estado(j, d, nombre, volver) }] : []));

    /* ---- Cada mañana ---- */
    const manana = (j: Juego): void => {
      const puede = abiertas(j), a = g.ataca, d = defiende(g), que = amanecer(g, puede);
      if (que === 'toca') {
        const id = proxima(g, puede);
        // Sin lugar para pelear, prueba con otra dentro de unos días.
        if (!id || !armar(j, id)) { g.cual = id ?? g.cual; g.calma = 0; return; }
        cuerno();
        j.avisar(`Hay batalla en ${g.faltan} días: ${enFrase(g.ataca!)} contra ${enFrase(defiende(g)!)}. Podés pelear con quien quieras, o no ir. El campo está en el mapa.`, 8000);
      } else if (que === 'faltan') j.avisar(`Mañana pelean ${enFrase(a!)} y ${enFrase(d!)} en la frontera.`, 5000);
      else if (que === 'hoy') j.avisar(`Hoy pelean ${enFrase(a!)} y ${enFrase(d!)}. Te esperan hasta el atardecer: el campo está en el mapa.`, 7000);
      else if (que === 'tregua') { desarmar(j); j.avisar(eleccionDe(j) === 'descoser' ? 'Sin costura no hay frontera: la batalla se suspendió. Devolvieron los almohadones.' : 'La batalla se suspendió: ya no hay por qué pelear ahí. Devolvieron los almohadones.', 5000); }
      else if (que === 'sola') { const gana = Math.random() < Math.max(0.25, Math.min(0.75, conquistaDe(j)?.fuerza(a!, d!) ?? 0.5)) ? a! : d!; desarmar(j); terminar(g, gana); g.hoy = false; const cambia = conquistaDe(j)?.batalla(gana, gana === a ? d! : a!); j.avisar(`Ayer pelearon sin vos en la frontera, y ganó ${enFrase(gana)}. ${cambia || 'Nadie se enojó.'}`, 6000); }
      if (que) j.guardar();
    };

    r.nota({ id: 'fronteras', renglones: (j) => { const d = defiende(g); return cosido(j) && g.faltan !== null && g.ataca && d && !pelea ? [{ titulo: `${nombreDe(g.ataca)} contra ${enFrase(d)}:`, detalle: `se pelea ${cuando(j)}`, listo: false }] : []; } });
    r.lugar({ id: 'fronteras', lista: (j) => { const l = cosido(j) && g.faltan !== null ? lugar() : null; return l ? [l] : []; } });
    r.ficha({ id: 'fronteras', cosido: true, capitulo: 'Viajes', nombre: 'Batallas de frontera', objeto: HILO, detalle: 'Los dominios rivales se miden cada tantos días en una orilla. Avisan antes, y podés pelear con cualquiera de los dos lados. Gana quien junta 100 puntos con los pendones. Se pelea con almohadones: nadie sale lastimado, y faltar no enoja a nadie.', pista: 'Juntá un pedazo del hilo que cose el mundo.' });

    r.sistema({
      id: 'fronteras',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        escena = null; pelea = null; antes = j.hora; mide = 0;
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        if (cosido(j)) j.datos.fronteras = { get pelea() { return !!pelea; } } satisfies FronterasVivas;
        else delete j.datos.fronteras;
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5;
        antes = j.hora;
        if (!cosido(j)) { cortar(); desarmar(j); return; }
        if (nace) { if (pelea) cortar(); if (!g.sitio) desarmar(j); manana(j); }
        if (escena) {
          for (const x of escena.gente) x.actualizar(dt, 0, !pelea);
          if (pelea) {
            if (j.creativo) { cortar(); return; }
            pelea.actualizar(dt, escena.pendones);
            const p = pelea, mios = p.tomas.filter((x) => x.de === p.mio).length;
            if (p.final !== null) return cerrar(j, p);
            tarjeta?.pintar({ titulo: `${nombreDe(escena.lados[p.mio])} contra ${enFrase(escena.lados[1 - p.mio]!)} · ${mios} de 3 pendones`, grande: `${Math.floor(p.puntos[p.mio])} a ${Math.floor(p.puntos[1 - p.mio]!)}`, parte: Math.min(1, p.puntos[p.mio] / META), apura: p.puntos[1 - p.mio]! > p.puntos[p.mio] + 15 });
          } else {
            escena.pendones.forEach((x, i) => x.actualizar(escena!.k[i]!, dt));
            if (plano(escena.campo.sitio.centro, j.jugador.pos) > SE_VA) desarmar(j);
          }
        } else if (g.sitio && g.faltan === 0 && (mide -= dt) <= 0) { mide = 0.5; if (plano(g.sitio.centro, j.jugador.pos) < SE_VE) montar(j); }
      },
    });
  },
} satisfies Paquete;
