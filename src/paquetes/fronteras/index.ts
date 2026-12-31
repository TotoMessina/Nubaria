import type { Juego } from '../../motor/juego';
import { CORTO } from '../../motor/calma';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { type Cual, DOMINIOS, type Reino } from '../cosido/dominios';
import { type Cosido, HILO } from '../cosido/tejido';
import { conquistaDe, type Objetivo } from '../conquista/reglas';
import { BATALLA, eleccionDe } from '../costurera/reglas';
import { Guardia } from '../guardias/guardia';
import { NOMBRES } from '../conquista/tablero';
import type { PuenteMapa } from '../mapa';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, rivalDe, RIVALIDADES, parejaDe, senoresDe, visteDe } from '../senores/reglas';
import { genteDe } from '../senores/ropa';
import { Tarjeta } from '../trabajos/dibujo';
import type { Poblado } from '../vecindad/trazado';
import { buscar, buscarEn, type Campo, medir } from './campo';
import { Carpa, Pendon } from './dibujo';
import { type Lado, Pelea } from './pelea';
import { amanecer, anunciar, anunciarGuerra, type Bando, BOTIN, CADA, defiende, DESDE, type FronterasVivas, HASTA, leer, MOLESTA, nuevo, olvidar, ORDENES, PAGA, proxima, quienes, terminar, type Tipo, VALE } from './reglas';
import { tropaDe } from './tropas';

const MONEDA = 'base:moneda', LUGAR = 'fronteras:campo';
/** Metros a los que se arma el campo y a los que se desarma. */
const SE_VE = 75, SE_VA = 95;
/** Lo que regala cada dominio la primera vez que se gana con su gente. */
const ESTANDARTE: Partial<Record<Reino, string>> = { corona: 'corona:estandarte', escarcha: 'ciudades:estandarte-norte', selva: 'selva:estandarte', noche: 'noche:estandarte', palmares: 'palmares:estandarte', tinta: 'tinta:estandarte', voltaje: 'voltaje:cartel', canon: 'vapor:cartel', umbria: 'ciudades:estandarte-espiral', prisma: 'ciudades:estandarte-astro', cerezo: 'ciudades:estandarte-petalo', brasa: 'ciudades:estandarte-rueda' };
/** Lo que dice al recibirte quien lleva el pendón. */
const GRITA: Partial<Record<Reino, string>> = {
  corona: 'Por la reina, por el prado, y por el almuerzo que nos espera.', voltaje: 'Probabilidad de ganar: sesenta por ciento. Con usted, sesenta y uno.', canon: 'Esto se resuelve antes de que hierva el agua.', selva: 'La selva no empuja. La selva crece, y el otro se corre.',
  noche: 'Vinimos de día. Que se note el esfuerzo.', escarcha: 'Traje el almohadón de mi abuela. Está relleno de piedras. Es broma. Creo.', palmares: 'El que cae, se sienta. El que se sienta, cuenta un cuento. Reglas del mar.', tinta: 'Si perdemos, lo tachamos y lo dibujamos de nuevo.',
  umbria: 'Vamos a ganar. Pero calladitos.', prisma: 'Los astros están de nuestro lado. El sol, por ejemplo, les da en la cara.', cerezo: 'Con respeto, con calma y con todo el almohadón.', brasa: '¡Al rojo vivo! Es una forma de decir. No traigan nada al rojo vivo.',
};
type Opciones = Dialogo['opciones'];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), mayus = (t: string) => t.replace(/^./, (l) => l.toUpperCase());
/** Lo primero que hay que hacer, atacando y defendiendo. */
const EMPIEZA: Record<Tipo | 'frontera', [string, string]> = { frontera: ['Parate al lado de los pendones para tomarlos.', 'Parate al lado de los pendones para tomarlos.'], campo: ['Sentá a los de enfrente.', 'Sentá a los de enfrente.'], puesto: ['Volteá los parapetos y tomá el pendón.', 'No los dejes quedarse al lado del pendón.'], capital: ['Quedate al lado del ariete para que avance.', 'Pegale al ariete para trabarlo.'] };
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
const cuerno = () => { sonar({ tono: 196, hasta: 294, dura: 0.6, onda: 'sawtooth', volumen: 0.06 }); sonar({ tono: 294, hasta: 262, dura: 0.9, onda: 'sawtooth', volumen: 0.06, demora: 0.6 }); };
const COMO = 'Hay tres pendones. Un lado toma uno cuando tiene más gente alrededor, y vos contás por dos. Cada pendón tomado suma puntos: gana quien llega primero a 100.';

/** A qué se juega en cada batalla de la guerra. */
const REGLAS: Record<Tipo, string> = {
  campo: 'Acá no hay nada que tomar. Cada vez que alguien se sienta, su lado pierde un aliento: gana quien deja al otro sin ninguno.',
  puesto: 'Hay un solo pendón, y ya es de quien defiende. Quien ataca tiene que sacárselo y aguantar al lado hasta juntar 100. Los parapetos frenan: se voltean a golpes, y quien defiende los puede volver a apilar.',
  capital: 'Quien ataca empuja el ariete hasta la puerta de honor: se mueve si hay más gente suya alrededor. Cuando la puerta se abre, hay que tomar el pendón y juntar 100. Quien defiende gana si aguanta hasta que se acabe el tiempo.',
};
const TITULO: Record<Tipo, string> = { campo: 'Campo abierto', puesto: 'La toma de un puesto', capital: 'Asalto a la capital' };
/** Cada comarca se pelea siempre igual: dos en campo abierto y dos por un puesto. */
const tipoDe = (o: Pick<Objetivo, 'capital' | 'zona'>): Tipo => (o.capital ? 'capital' : Number(o.zona.at(-1)) % 2 ? 'puesto' : 'campo');

/** Batallas de frontera entre dominios rivales, con almohadones y sin muertes. Sólo en el Mundo Cosido. */
export default {
  id: 'fronteras',
  // Sin pedir `senores`: lo haría instalarse antes que los bloques que usa.
  requiere: ['base', 'cosido'],
  instalar(r) {
    /** El nombre de la comarca por la que se pelea. */
    const comarca = (): string => { const [d, k] = (g.guerra?.zona ?? '').split(':') as [Cual, string]; return NOMBRES[d]?.[Number(k)] ?? 'esa comarca'; };
    let g = nuevo(), cargado = false, antes = 0, tarjeta: Tarjeta | null = null, pelea: Pelea | null = null, mide = 0;
    let escena: { campo: Campo; lados: [Reino, Reino]; tipo: Tipo | 'frontera'; pendones: (Pendon | null)[]; k: number[]; carpas: Carpa[]; gente: Guardia[]; charlas: Interactuable[] } | null = null;
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));
    const puntadas = (j: Juego) => (j.datos.puntadas as { x: number; y: number; z: number }[] | undefined) ?? [];
    /** Uno de los dos responde a otro reino: no pelea por su cuenta. */
    const responde = (j: Juego, ...l: Reino[]): Reino | undefined => l.find((d) => conquistaDe(j)?.senor(d));
    /** Las que se pueden pelear: con la costura puesta, sin tregua, y de las que ya se conoce a alguno de los dos. */
    const abiertas = (j: Juego): string[] => { const s = senoresDe(j); return s && eleccionDe(j) !== 'descoser' ? RIVALIDADES.filter((p) => !s.tregua(p.a) && !responde(j, p.a, p.b) && (s.conoce(p.a) || s.conoce(p.b))).map((p) => p.id) : []; };
    const temprano = (j: Juego) => j.hora < HASTA;
    const cuando = (j: Juego): string => (g.faltan === null ? '' : g.faltan > 1 ? `en ${g.faltan} días` : g.faltan ? 'mañana' : temprano(j) ? 'hoy' : 'hoy, pero ya se hizo tarde');
    /** Donde no se pelea: ciudades, pueblos y lo que construyó quien juega. */
    const evitar = (j: Juego): ((x: number, z: number) => boolean) => {
      const ciudades = (j.datos.ciudades as Ciudad[] | undefined) ?? [], pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], hechos: Vec3[] = [];
      for (const [i, b] of j.mundo.cambios) if (b) hechos.push(j.mundo.posicion(i));
      return (x, z) => ciudades.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 58) || pueblos.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 44) || hechos.reduce((n, p) => n + Number(Math.hypot(p[0] - x, p[2] - z) < 20), 0) > 5;
    };
    const campoPara = (j: Juego, d: Reino): Campo | null => { const c = cosido(j); return c ? buscar(j.mundo, c, puntadas(j), d as Cual, evitar(j), Math.random) : null; };
    /** Un campo en esa comarca; el de una capital va afuera de la ciudad, en la tierra de su reino. */
    const campoEn = (j: Juego, ataca: Reino, o: Pick<Objetivo, 'zona' | 'capital' | 'casa' | 'donde'>): Campo | null => {
      const c = cosido(j), q = conquistaDe(j);
      if (!c || !q) return null;
      const dom = (d: Reino) => c.tela.dominios.find((x) => x.id === d), de = dom(ataca), [mx, mz] = de ? c.tela.medio(de) : o.donde, l = Math.hypot(o.donde[0] - mx, o.donde[1] - mz) || 1;
      return buscarEn(j.mundo, o.donde, [(o.donde[0] - mx) / l, (o.donde[1] - mz) / l], (x, z) => (o.capital ? c.dominioEn(x, z)?.id === o.casa && c.tela.en(x, z).borde > 6 : q.en(x, z)?.id === o.zona), evitar(j));
    };
    /** Anuncia una batalla por una comarca. */
    const marchar = (j: Juego, ataca: Reino, o: Objetivo, dias?: number): boolean => {
      const campo = campoEn(j, ataca, o);
      if (!campo) return false;
      g.paz = false;
      anunciarGuerra(g, ataca, { tipo: tipoDe(o), zona: o.zona, defiende: o.dueno }, campo.sitio, dias);
      conquistaDe(j)?.apartar(o.zona);
      return true;
    };
    /** Lo que mueve en el tablero. `gana` es null si empataron. */
    const mover = (j: Juego, gana: Reino | null, ataca: Reino, d: Reino, zona: string | null): string => {
      const q = conquistaDe(j);
      if (!zona) return gana ? q?.batalla(gana, gana === ataca ? d : ataca) ?? '' : '';
      q?.apartar(null);
      return q?.resolver(ataca, zona, gana === ataca) ?? '';
    };
    /** Busca dónde y la anuncia. Si en la orilla de quien defiende no hay lugar, se pelea en la del otro. */
    const armar = (j: Juego, id: string, dias?: number): boolean => {
      const [ataca, d] = quienes(g, id), campo = campoPara(j, d) ?? campoPara(j, ataca);
      if (!campo) return false;
      g.paz = false;
      anunciar(g, id, campo.sitio, dias);
      return true;
    };
    const lugar = (): Lugar | null => { const d = defiende(g); return g.sitio && g.ataca && d ? { id: LUGAR, nombre: g.guerra ? `${TITULO[g.guerra.tipo]}: ${nombreDe(g.ataca)} va por ${comarca()}` : `Batalla: ${nombreDe(g.ataca)} contra ${enFrase(d)}`, detalle: g.faltan ? `Es ${g.faltan > 1 ? `en ${g.faltan} días` : 'mañana'}, desde temprano` : 'Es hoy. Hablá con quien lleva el pendón de cada lado', pos: g.sitio.centro, signo: 'mision', color: colorDe(g.ataca), propio: true, importante: true } : null; };

    /* ---- El campo ---- */
    const desarmar = (j: Juego): void => {
      if (!escena) return;
      for (const x of [...escena.pendones, ...escena.carpas, ...escena.gente]) x?.liberar();
      for (const c of escena.charlas) j.interactuables.delete(c);
      escena = null;
    };
    const cortar = (): void => { if (pelea) pelea.j.ordenar = null; pelea?.liberar(); pelea = null; tarjeta?.pintar(null); };
    const ladoDe = (d: Reino): Lado => ({ id: d, nombre: enFrase(d), color: colorDe(d), cultura: DOMINIOS.find((x) => x.id === visteDe(d))!.ciudad ?? '', suya: genteDe(visteDe(d)) ?? undefined });
    const montar = (j: Juego): void => {
      const d = defiende(g), a = g.ataca;
      if (!g.sitio || !d || !a) return;
      let campo = medir(j.mundo, g.sitio);
      if (!campo) {
        // Se construyó o se cavó ahí: hay que correrse.
        const w = g.guerra, o = w && conquistaDe(j)?.objetivos(a).find((q) => q.zona === w.zona);
        campo = w ? (o ? campoEn(j, a, o) : null) : campoPara(j, d) ?? campoPara(j, a);
        if (!campo) { olvidar(g); conquistaDe(j)?.apartar(null); j.avisar('Los dos lados dieron vueltas buscando un campo parejo, no encontraron, y se fueron a comer.', 5000); return; }
        g.sitio = campo.sitio;
        j.avisar('Donde iban a pelear ya no hay lugar. Se corrieron un poco: mirá el mapa.', 5000); j.guardar();
        return;
      }
      const lados: [Reino, Reino] = [a, d], tipo = g.guerra?.tipo ?? 'frontera', colores = [colorDe(a), colorDe(d)] as const, medio = campo.sitio.centro;
      // En campo abierto no hay pendones, y por un puesto o una capital hay uno solo, el del medio.
      escena = { campo, lados, tipo, k: tipo === 'frontera' ? [0, 0, 0] : [0, 1, 0], pendones: campo.pendones.map((p, i) => (tipo === 'frontera' || (tipo !== 'campo' && i === 1) ? new Pendon(j, p, colores) : null)), carpas: campo.campamentos.map((p, i) => new Carpa(j, p, medio, colores[i]!)), gente: [], charlas: [] };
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
      const { campo, lados, tipo } = escena;
      pelea = new Pelea(j, campo, [ladoDe(lados[0]), ladoDe(lados[1])], { tipo, mio, ganadas: g.ganadas, fuerza: conquistaDe(j)?.fuerza(lados[0], lados[1], g.guerra?.zona) ?? 0.5, avisar: (t) => j.avisar(t, 3000) });
      j.ordenar = () => pelea?.ordenar();
      cuerno();
      j.avisar(`¡Empezó! Peleás con ${enFrase(lados[mio])}. ${EMPIEZA[tipo][mio]} Con ${j.entrada.mapa.nombre('orden')}, tu gente te sigue o cuida un lugar.`, 6000);
    };
    const cerrar = (j: Juego, p: Pelea): void => {
      const { lados, tipo } = escena!, guerra = g.guerra, botin = guerra ? BOTIN[guerra.tipo] : null, lugarDe = comarca(), final = p.final, mio = lados[p.mio], otro = lados[1 - p.mio]!, s = senoresDe(j)!;
      // Si quien juega se fue, los demás siguieron: gana quien iba adelante.
      const gana = final === 'lejos' ? ((q) => (q === null ? null : lados[q]))(p.modo.adelante()) : final === 'empate' ? null : lados[final!], cuenta = p.modo.cuenta(p.mio), cuentaDe = p.modo.cuenta(gana === lados[1] ? 1 : 0);
      escena!.k = escena!.k.map(() => (gana ? (gana === lados[1] ? 1 : -1) : tipo === 'frontera' ? 0 : 1));
      cortar();
      terminar(g, gana);
      const cambia = mover(j, gana, lados[0], lados[1], guerra?.zona ?? null);
      if (final === 'lejos') { j.avisar(`Te fuiste del campo y siguieron sin vos. ${gana ? `Ganó ${enFrase(gana)}. ${cambia}` : 'Terminó en empate.'}`, 6000); j.guardar(); return; }
      const bien = gana === mio, paga = bien ? (botin?.gana ?? PAGA.gana) + (eleccionDe(j) === 'dejar' ? BATALLA : 0) : botin?.pierde ?? PAGA.pierde, premio = bien && !g.premios.includes(mio) ? ESTANDARTE[mio] : undefined, regalo = premio && r.existe(premio) ? premio : null;
      j.inventario.sumar(r.num(MONEDA), paga);
      if (regalo) { g.premios.push(mio); j.inventario.sumar(r.num(regalo), 1); }
      if (bien) {
        g.ganadas++;
        acorde(392, 523, 659, 784, 1047);
        const q = j.jugador.pos;
        j.render.particulas.estallar([q[0] - 0.5, q[1] + 1.5, q[2] - 0.5], { arriba: colorDe(mio), lado: '#efe4cc' }, 60);
        j.eventos.emitir('fama', { por: 'aventura', puntos: 4 });
        j.eventos.emitir('hazana', { id: 'fronteras' });
        if (botin) { s.mover(mio, botin.vale, false); s.mover(otro, -MOLESTA, false); } else s.mover(mio, VALE.gana);
      } else { acorde(392, 349, 330); s.mover(mio, VALE.pierde, false); }
      j.eventos.emitir('experiencia', { puntos: bien ? 40 : 15 });
      j.guardar();
      j.hablar({ nombre: `El pendón ${conDe(mio)}`, oficio: bien ? (guerra ? `Victoria en ${lugarDe}` : 'Victoria en la frontera') : gana ? 'Esta vez no fue' : 'Empate', color: colorDe(mio), parrafos: [
        bien ? `Ganaron ${cuenta}. Del otro lado ya están doblando las carpas, y alguien pidió que le devuelvan un zapato.` : gana ? `Ganó ${enFrase(gana)}, ${cuentaDe}. «Igual viniste, y eso no se olvida.»` : `Empataron ${cuenta}. Nadie sabe bien qué hacer con un empate, así que se dieron la mano.`,
        `Te dan ${monedas(paga)}.${regalo ? ` Y de recuerdo, esto: ${r.def(r.num(regalo)).nombre.toLowerCase()}.` : ''}`,
        cambia,
        gana && !guerra ? `La próxima vez, ${enFrase(gana === mio ? otro : mio)} va a ir a buscar el desquite a una orilla ${conDe(gana)}.` : '',
      ].filter(Boolean), opciones: [{ texto: bien ? '¡Bien peleado!' : 'Será la próxima' }] });
    };
    const hablar = (j: Juego, i: Bando): void => {
      if (!escena || pelea) return;
      const d = escena.lados[i], otro = escena.lados[1 - i]!, s = senoresDe(j), volver = () => hablar(j, i), pinta = (parrafos: string[], opciones: Opciones) => j.hablar({ nombre: `El pendón ${conDe(d)}`, oficio: g.guerra ? (i ? `defiende ${comarca()}` : `va por ${comarca()}`) : i ? 'defiende su orilla' : g.ganan[g.cual] ? 'viene a buscar el desquite' : 'viene a desafiar', color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones });
      if (!s) return;
      if (g.hoy) return pinta(['«Por hoy ya está. Me duele hasta el almohadón.»'], [{ texto: 'Que descansen' }]);
      const tarde = j.hora < DESDE || !temprano(j) ? 'Sólo se pelea de mañana' : g.faltan ? 'Todavía no es el día' : '', echado = otro === 'propio' ? 'Enfrente está tu propia gente' : s.nivel(d) === -2 ? 'Te tienen en la lista negra' : '', paz = s.puntos(d) >= 20 && s.puntos(otro) >= 20;
      const w = g.guerra, propia = tropaDe(d);
      pinta([`«${d === 'propio' ? '¡Vos adelante, que nosotros te seguimos! Bueno, al lado. Bueno, cerca.' : GRITA[d] ?? ''}»`, w ? `${TITULO[w.tipo]}. ${REGLAS[w.tipo]}` : COMO, `Se pelea con almohadones. A quien no puede más lo sientan un rato, y vuelve.${propia ? ` De este lado vienen ${propia.nombre}: ${propia.dice}.` : ''}`, w ? (otro === 'propio' ? '' : `Si ganan con vos, ${enFrase(otro)} se va a molestar un poco.`) : s.nivel(d) === 3 ? '' : `Pelear acá acerca ${aDe(d)}, y si ganan, le molesta ${aDe(otro)}.`], [
        { texto: 'Los dejo prepararse' },
        { texto: `Pelear con ${enFrase(d)}`, ...(echado || tarde ? { apagada: echado || tarde } : {}), accion: () => empezar(j, i) },
        { texto: 'Proponer que hoy no peleen', ...(!paz ? { apagada: 'Los dos lados te tienen que abrir la puerta' } : tarde ? { apagada: tarde } : {}), accion: () => pinta(['Los dos lados te escuchan. Compartirían la comida y se irían a casa. Nadie gana, y los dos te lo agradecen un poco.', 'Una tregua de verdad la cocina Retal, en La Costura.'], [{ texto: 'Mejor no', accion: volver }, { texto: 'Que coman juntos', accion: () => {
          if (g.hoy || g.faltan !== 0) return;
          terminar(g, null); conquistaDe(j)?.apartar(null);
          s.mover(d, VALE.paz, false); s.mover(otro, VALE.paz, false);
          acorde(392, 494, 587, 784); j.eventos.emitir('experiencia', { puntos: 25 }); j.guardar();
          pinta(['Sacaron una manta, pan y tres clases de queso. Alguien usó un pendón de mantel.'], [{ texto: 'Buen provecho' }]);
        } }]) },
      ]);
    };

    /* ---- Con cada señor ---- */
    const estado = (j: Juego, d: Reino, nombre: string, volver: () => void): void => {
      const id = parejaDe(d as Cual)!, rival = rivalDe(d)!, s = senoresDe(j)!, otra = () => estado(j, d, nombre, volver), dueno = g.ganan[id], viene = g.faltan !== null && !g.guerra && g.cual === id, l = viene ? lugar() : null, suelta = eleccionDe(j) === 'descoser', sujeto = responde(j, d, rival), tregua = suelta || s.tregua(d) || !!sujeto;
      j.hablar({ nombre, oficio: `La frontera con ${enFrase(rival)}`, color: colorDe(d), parrafos: [
        suelta ? 'El mundo está descosido: ya no hay frontera por la que pelear.' : sujeto ? `Ahora ${enFrase(sujeto)} le responde ${aDe(conquistaDe(j)!.senor(sujeto)!)}, y un vasallo no pelea por su cuenta.` : tregua ? 'Con la tregua, en la frontera sólo se cruzan saludos.' : viene ? `Se pelea ${cuando(j)}, desde temprano, en una orilla ${conDe(defiende(g)!)}. ${mayus(enFrase(g.ataca!))} ${dueno ? 'va a buscar el desquite' : 'es quien desafía'}.` : g.paz ? 'Pediste que no te cuenten de batallas. Se arreglan solos.' : `No hay ninguna batalla anunciada por este lado. Suele haber una cada ${CADA + 2} días, más o menos.`,
        dueno ? `La última la ganó ${enFrase(dueno)}.` : 'Todavía no se midieron desde que llegaste.',
        tregua ? '' : `${COMO} Nadie sale lastimado, y faltar no enoja a nadie.`, g.ganadas ? `Batallas que ganaste: ${g.ganadas}.` : '',
      ].filter(Boolean), opciones: [
        { texto: 'Volver', accion: volver },
        ...(l ? [{ texto: 'Marcar el campo en el mapa', accion: () => { (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); otra(); } }] : []),
        ...(tregua || viene ? [] : [{ texto: 'Desafiarlos para mañana', ...(g.faltan !== null ? { apagada: 'Ya hay una batalla anunciada en otro lado' } : s.nivel(d) < 0 ? { apagada: 'Primero tienen que confiar un poco en vos' } : {}), accion: () => { if (g.faltan !== null) return; if (!armar(j, id, 1)) { j.avisar('No encontraron un campo parejo donde pelear. Probá otro día.', 4000); return otra(); } cuerno(); j.guardar(); otra(); } }]),
        ...(tregua ? [] : [g.paz ? { texto: 'Que me avisen de las batallas', accion: () => { g.paz = false; g.calma = 0; j.guardar(); otra(); } } : { texto: 'No quiero más avisos de batallas', accion: () => { g.paz = true; if (!pelea) { olvidar(g); conquistaDe(j)?.apartar(null); } j.guardar(); otra(); } }]),
      ] });
    };
    /** Salir con su gente a buscar una comarca. */
    const salir = (j: Juego, d: Reino, nombre: string, volver: () => void): void => {
      const q = conquistaDe(j), s = senoresDe(j)!, l = q?.objetivos(d).slice(0, 4) ?? [], v = q?.senor(d), traba = g.faltan !== null ? 'Ya hay una batalla anunciada' : g.hoy ? 'Por hoy ya se peleó bastante' : s.nivel(d) < 0 ? 'Primero tienen que confiar un poco en vos' : '', propia = tropaDe(d);
      j.hablar({ nombre, oficio: 'Salir a pelear', color: colorDe(d), parrafos: [
        v ? `Ahora le responden ${aDe(v)}, y un vasallo no sale por su cuenta.` : l.length ? d === 'propio' ? '¿Por dónde? Tu gente sale mañana temprano, y te espera en el campo.' : '«Decime por dónde, y mañana temprano estamos ahí.» Vas a poder pelear con ellos, o cambiar de idea y ponerte del otro lado.' : 'Por ahora no hay ninguna comarca por la que puedan ir.',
        propia ? `${d === 'propio' ? 'Con vos' : 'Con ellos'} van ${propia.nombre}: ${propia.dice}.` : '', !v && l.length && traba ? `${traba}.` : '',
      ].filter(Boolean), opciones: [{ texto: 'Volver', accion: volver }, ...l.map((o) => ({ texto: `Ir por ${o.nombre}, que tiene ${enFrase(o.dueno)}`, detalle: TITULO[tipoDe(o)], ...(traba ? { apagada: traba } : {}), accion: () => {
        if (g.faltan !== null || g.hoy) return;
        // Si alguien ya juntó gente para venir, lo tuyo va primero.
        const viene = d === 'propio' && g.calma >= CADA ? q?.amenaza() : null;
        if (viene && marchar(j, viene.ataca, viene, 1)) { cuerno(); j.guardar(); return j.hablar({ nombre, oficio: 'Llegó un mensajero', color: colorDe(d), parrafos: [`«¡Pará, pará!» ${mayus(enFrase(viene.ataca))} viene mañana por ${viene.nombre}. Antes de salir, hay que defender lo que ya es tuyo.`, `${TITULO[tipoDe(viene)]}. ${REGLAS[tipoDe(viene)]}`], opciones: [{ texto: 'Que nos encuentren despiertos', accion: volver }] }); }
        if (!marchar(j, d, o, 1)) { j.avisar(`En ${o.nombre} no hay un campo parejo donde pelear. Probá con otra.`, 4000); return salir(j, d, nombre, volver); }
        cuerno(); j.guardar();
        const marca = lugar();
        j.hablar({ nombre, oficio: TITULO[tipoDe(o)], color: colorDe(d), parrafos: [`Mañana ${d === 'propio' ? 'salen' : 'van'} por ${o.nombre}. ${REGLAS[tipoDe(o)]}`, 'Faltar no enoja a nadie: van igual, y se arreglan solos.'], opciones: [{ texto: 'Ahí nos vemos', accion: volver }, ...(marca ? [{ texto: 'Marcar el campo en el mapa', accion: () => { (j.datos.mapa as PuenteMapa | undefined)?.revelar(marca, true); volver(); } }] : [])] });
      } }))] });
    };
    charlas.add((j, d, nombre, volver) => (d !== 'costura' && cosido(j) && j.datos.fronteras && (conquistaDe(j)?.senor(d) || conquistaDe(j)?.objetivos(d).length) ? [{ texto: 'Salir a pelear con su gente', accion: () => salir(j, d, nombre, volver) }] : []));
    charlas.add((j, d, nombre, volver) => (rivalDe(d) && cosido(j) && j.datos.fronteras ? [{ texto: `La frontera con ${enFrase(rivalDe(d)!)}`, accion: () => estado(j, d, nombre, volver) }] : []));

    /* ---- Cada mañana ---- */
    const manana = (j: Juego): void => {
      const puede = abiertas(j), a = g.ataca, d = defiende(g), w = g.guerra, donde = comarca(), q = conquistaDe(j), sigue = !!w && !!q?.sigue(a!, w.defiende, w.zona), hay = g.faltan === null && !g.paz && g.calma + 1 >= CADA ? q?.frente() ?? null : null, que = amanecer(g, puede, { hay: !!hay, sigue });
      if (que === 'toca') {
        // Una de frontera y una de la guerra, por turno.
        if (hay && (!g.seguida || !puede.length)) {
          if (marchar(j, hay.ataca, hay)) { cuerno(); j.avisar(`${hay.dueno === 'propio' ? '¡Vienen por lo tuyo! ' : ''}${mayus(enFrase(hay.ataca))} va por ${hay.nombre}, que ${hay.dueno === 'propio' ? 'es tuya' : `tiene ${enFrase(hay.dueno)}`}. ${TITULO[tipoDe(hay)]}, en ${g.faltan} días. ${hay.dueno === 'propio' ? 'Si no vas, tu gente se defiende sola.' : 'Podés pelear con quien quieras, o no ir.'} El campo está en el mapa.`, 8000); j.guardar(); return; }
          g.seguida = true;
        }
        const id = proxima(g, puede);
        // Sin lugar para pelear, prueba con otra dentro de unos días.
        if (!id || !armar(j, id)) { g.cual = id ?? g.cual; g.calma = 0; return; }
        cuerno();
        j.avisar(`Hay batalla en ${g.faltan} días: ${enFrase(g.ataca!)} contra ${enFrase(defiende(g)!)}. Podés pelear con quien quieras, o no ir. El campo está en el mapa.`, 8000);
      } else if (w && (que === 'faltan' || que === 'hoy')) j.avisar(que === 'hoy' ? `Hoy ${enFrase(a!)} va por ${donde}. Te esperan hasta el atardecer: el campo está en el mapa.` : `Mañana ${enFrase(a!)} va por ${donde}.`, 6000);
      else if (que === 'faltan') j.avisar(`Mañana pelean ${enFrase(a!)} y ${enFrase(d!)} en la frontera.`, 5000);
      else if (que === 'hoy') j.avisar(`Hoy pelean ${enFrase(a!)} y ${enFrase(d!)}. Te esperan hasta el atardecer: el campo está en el mapa.`, 7000);
      else if (que === 'tregua') { desarmar(j); q?.apartar(null); j.avisar(w ? `La batalla por ${donde} se suspendió: las cosas cambiaron. Devolvieron los almohadones.` : eleccionDe(j) === 'descoser' ? 'Sin costura no hay frontera: la batalla se suspendió. Devolvieron los almohadones.' : 'La batalla se suspendió: ya no hay por qué pelear ahí. Devolvieron los almohadones.', 5000); }
      else if (que === 'sola') { const gana = Math.random() < Math.max(0.25, Math.min(0.75, (q?.fuerza(a!, d!, w?.zona) ?? 0.5) - (w ? (w.tipo === 'capital' ? 0.12 : 0.04) : 0))) ? a! : d!; desarmar(j); terminar(g, gana); g.hoy = false; const cambia = mover(j, gana, a!, d!, w?.zona ?? null); j.avisar(`Ayer pelearon sin vos ${w ? `por ${donde}` : 'en la frontera'}, y ganó ${enFrase(gana)}. ${cambia || 'Nadie se enojó.'}`, 6000); }
      if (que) j.guardar();
    };

    r.nota({ id: 'fronteras', renglones: (j) => { const d = defiende(g); return cosido(j) && g.faltan !== null && g.ataca && d && !pelea ? [{ titulo: g.guerra ? `${nombreDe(g.ataca)} va por ${comarca()}:` : `${nombreDe(g.ataca)} contra ${enFrase(d)}:`, detalle: `se pelea ${cuando(j)}`, listo: false }] : []; } });
    r.lugar({ id: 'fronteras', lista: (j) => { const l = cosido(j) && g.faltan !== null ? lugar() : null; return l ? [l] : []; } });
    r.ficha({ id: 'fronteras', cosido: true, capitulo: 'Viajes', nombre: 'Batallas de frontera', objeto: HILO, detalle: 'Los dominios rivales se miden cada tantos días en una orilla, y también se pelea por las comarcas de la guerra: en campo abierto, por un puesto o a las puertas de una capital. Avisan antes, y podés pelear con cualquiera de los dos lados. Se pelea con almohadones: nadie sale lastimado, y faltar no enoja a nadie.', pista: 'Juntá un pedazo del hilo que cose el mundo.' });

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
        if (cosido(j)) j.datos.fronteras = { get pelea() { return !!pelea; }, get campo() { return escena?.campo.sitio.centro ?? null; }, salir: (d, nombre, volver) => salir(j, d, nombre, volver) } satisfies FronterasVivas;
        else delete j.datos.fronteras;
        j.ordenar = null;
        conquistaDe(j)?.apartar(g.guerra?.zona ?? null);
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
            // En medio de una pelea nadie viene a enseñar nada.
            j.calma.dicho(CORTO + 1);
            const p = pelea;
            if (p.final !== null) return cerrar(j, p);
            const v = p.modo.marcador(p.mio);
            tarjeta?.pintar({ ...v, titulo: `${v.titulo} · ${j.entrada.mapa.nombre('orden')}: ${ORDENES.find((o) => o.id === p.orden)!.nombre}` });
          } else {
            escena.pendones.forEach((x, i) => x?.actualizar(escena!.k[i]!, dt));
            if (plano(escena.campo.sitio.centro, j.jugador.pos) > SE_VA) desarmar(j);
          }
        } else if (g.sitio && g.faltan === 0 && (mide -= dt) <= 0) { mide = 0.5; if (plano(g.sitio.centro, j.jugador.pos) < SE_VE) montar(j); }
      },
    });
  },
} satisfies Paquete;
