import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Ficha, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { DOMINIOS } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { pieCerca } from '../costurera/claro';
import { metros, punto as haciaDonde, rumboA } from '../mapa/bitacora';
import { abierto, conocer } from '../silvestre/entorno';
import { suelo, type Suelos } from '../silvestre/siembra';
import { Tarjeta } from '../trabajos/dibujo';
import { HACE } from './actividades';
import * as D from './dibujo';
import type { Paraje, Sitio } from './paraje';
import { DIARIA, leer, nuevo, PAGA, QUE, type Que, Ronda, TODOS } from './reglas';
import { buscarSitio, orilla, parejo, RADIO } from './sitios';

const MONEDA = 'base:moneda';
/** Metros a los que aparece y a los que se guarda, a los que se lo encuentra, y los que lo separan de una ciudad y de cualquier otro lugar. */
const APARECE = 78, OLVIDA = 92, ENCUENTRA = 26, CIUDAD = 46, OTRO = 24;
type Info = { nombre: string; detalle: string; pista: string; /** Lo que se oye por radio. */ dicen: string; figura: () => THREE.Object3D[] };
const en = <T extends THREE.Object3D>(o: T, [x, y, z]: Readonly<Vec3>, giro = 0): T => { o.position.set(x, y, z); o.rotation.y = giro; return o; };
/** Cada lugar: cómo se llama, qué es y dónde buscarlo. */
export const INFO: Readonly<Record<Que, Info>> = {
  corona: { nombre: 'Molino dormido', detalle: 'Nemesio espera el viento. Empujando la rueda en círculos, las aspas arrancan.', pista: 'Se le ven las aspas desde lejos, en los campos de Alta Corona.', dicen: 'un molino que se olvidó de girar', figura: () => [D.molino(), en(D.aspas(), D.EJE), en(D.noria(), D.NORIA)] },
  voltaje: { nombre: 'Antena vieja', detalle: 'Hay que frenarla justo donde se escucha. Arreglada, cuenta algo nuevo cada día.', pista: 'Pita sola, lejos de las torres de Voltaje.', dicen: 'una antena que nos quiere escuchar', figura: () => [D.torreAntena(), en(D.plato(), [0, 3, -1]), en(D.foco(), [0, 3, -1]), D.luzConsola(), en(D.manivela(), [0.6, 0.7, 1.6])] },
  canon: { nombre: 'Campamento de los buscadores', detalle: 'Rufo y Mecha no se ponen de acuerdo. La varilla tiembla cerca del oro.', pista: 'Una carpa a rayas en el Cañón Rojo.', dicen: 'dos buscadores de oro que discuten desde marzo', figura: () => [D.campamento(), D.fuego()] },
  selva: { nombre: 'Ídolo de las raíces', detalle: 'Quiere que las tres cabezas de piedra lo miren a la vez. Al girar una, gira también la que sigue.', pista: 'Lo abrazan las raíces, en la Selva Honda.', dicen: 'una cara de piedra a la que nadie mira', figura: () => [D.idolo(), D.ojosIdolo(), ...D.CABEZAS.map(([x, z]) => en(D.cabezaPiedra(), [x, 0.57, z], Math.atan2(-x, -1.6 - z)))] },
  noche: { nombre: 'Carruaje que espera', detalle: 'Wenceslao no sale sin sus cuatro faroles prendidos. Después te lleva a donde quieras.', pista: 'Espera entre la niebla de Noche Larga.', dicen: 'un cochero que no sale a oscuras', figura: () => [D.carruaje(), ...D.FAROLES.flatMap(([x, z]) => [en(D.posteFarol(), [x, 0, z]), en(D.llama(), [x, 0, z])])] },
  escarcha: { nombre: 'Refugio de la abuela Nieves', detalle: 'Con tres atados de leña se prende el fuego, y con el fuego hay sopa.', pista: 'Tres paredes de troncos en la nieve de Escarcha.', dicen: 'una olla de sopa que espera leña', figura: () => [D.refugio(), en(D.fuego(), [0, 0, 0.3]), D.olla()] },
  palmares: { nombre: 'Botella con mensaje', detalle: 'Dice cuántos pasos contar y para dónde. Donde se cruzan dos palos, agachate y cavá. Cada día trae otro mensaje.', pista: 'La trajo el mar a la arena de los Palmares.', dicen: 'una botella con letra apurada', figura: () => [D.orillaRestos(), en(D.botella(), [0, 0.1, 0])] },
  tinta: { nombre: 'Dibujo sin terminar', detalle: 'Se termina caminando: la línea te sigue los pies de punto en punto. Mañana hay otro.', pista: 'Una hoja enorme en el piso de Tinta.', dicen: 'alguien que se fue a mitad de un dibujo', figura: () => { const l = D.DIBUJOS[0]!.puntos; return [D.hojaGrande(), ...l.map(([x, z]) => en(D.punto(), [x, 0, z])), ...l.slice(1, 6).map((p, i) => D.trazo(l[i]!, p))]; } },
  umbria: { nombre: 'Ronda de hongos', detalle: 'Cada uno tiene su nota. Saltá siempre sobre el que brilla, antes de que se apague.', pista: 'Ocho hongos en círculo, en Umbría.', dicen: 'unos hongos que saben una canción', figura: () => [D.centroRonda(), D.gotas(), ...Array.from({ length: Ronda.HONGOS }, (_, i) => en(D.hongo(i), [Math.cos((i * Math.PI) / 4) * D.RONDA, 0, Math.sin((i * Math.PI) / 4) * D.RONDA]))] },
  prisma: { nombre: 'Cristales que cantan', detalle: 'Tocalos del sonido más grave al más agudo. No te fíes del tamaño: hay que escuchar.', pista: 'Cinco cristales de colores, en Prisma.', dicen: 'cinco cristales desafinados', figura: () => [D.lecho(), ...D.CRISTALES.map((_, i) => D.cristalGrande(i))] },
  cerezo: { nombre: 'Casita de té', detalle: 'Sachiko te deja servir. Tres tazas, ni cortas ni rebalsadas.', pista: 'Un techo de puntas para arriba, en el Valle Cerezo.', dicen: 'una tetera que siempre está caliente', figura: () => [D.casita(), en(D.tetera(), [-0.5, 0.54, -0.3]), ...[0, 1, 2].map((i) => en(D.tacita(), [-0.05 + i * 0.3, 0.54, -0.2]))] },
  brasa: { nombre: 'Forja de lava', detalle: 'Fuelle hasta el naranja, y ahí martillo. Yesca arregla después lo que tengas en la mano.', pista: 'Se oye el martillo entre la ceniza de Tierra Brasa.', dicen: 'un herrero que trabaja con lava', figura: () => [D.forja(), D.lava(), en(D.fuelle(), [D.FUELLE[0], 0.5, D.FUELLE[2]]), D.hierro()] },
};
const NOTICIAS = [
  '«Un oyente pregunta si las ovejas sueñan. Le preguntamos a una. No contestó, pero cerró los ojos.»', '«Se perdió un botón. Si lo encuentra, no lo devuelva: ya compramos otro.»', '«Pronóstico: hoy va a haber tiempo durante todo el día.»',
  '«Nos escribió alguien desde Tinta. Era un dibujo de una carta.»', '«Aclaración: ayer dijimos que el Cañón es rojo. Fuimos y es anaranjado. Pedimos disculpas al Cañón.»', '«Concurso: el primero que llame se gana una radio. Para llamar hace falta una radio.»',
];
/** Lo que tapa el piso de cada lugar, medido desde su medio: ahí no asoma pasto. */
const PELA: Partial<Record<Que, (x: number, z: number) => boolean>> = {
  corona: (x, z) => { const d = Math.hypot(x - D.NORIA[0], z - D.NORIA[2]); return (d > 1.65 && d < 2.6) || d < 0.55 || Math.hypot(x + 2.2, z + 2.2) < 2.15; },
  cerezo: (x, z) => (Math.abs(x) < 2.35 && z > -2.9 && z < 1.1) || [[-0.6, 1.5], [0.1, 2.0], [-0.4, 2.7], [0.3, 3.3]].some(([a, b]) => Math.hypot(x - a!, z - b!) < 0.36),
  selva: (x, z) => Math.abs(x) < 1.6 && z > -2.8 && z < -0.4,
};
const SIGNO: Partial<Record<Que, string>> = { corona: 'persona', canon: 'persona', noche: 'persona', escarcha: 'casa', cerezo: 'casa', brasa: 'persona', palmares: 'cofre' };
const color = (q: Que): Color => DOMINIOS.find((d) => d.id === q)!.color;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Doce lugares para encontrar en el campo abierto, uno por dominio, cada uno con algo para hacer. No son bloques: no pisan nada de lo construido. */
export default {
  id: 'parajes',
  requiere: ['base', 'cosido', 'silvestre'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, mira = 0, listo = false, afuera = false, suelos: Suelos | null = null, aca: { q: Que; p: Paraje; vence: boolean } | null = null, tarjeta: Tarjeta | null = null, dichas = new Set<Que>();
    /** La experiencia llega un poco después: si sube de nivel, ese aviso taparía el del premio. */
    let debe: { t: number; puntos: number } | null = null;
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined)), id = (q: Que): string => `paraje-${q}`;
    const guardar = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const claros = (j: Juego): void => {
      j.datos.claros = Object.values(g.sitios).map(([x, , z]) => [x, z, RADIO + 0.5] as const);
      const l = (Object.entries(g.sitios) as [Que, Vec3][]).filter(([q]) => PELA[q]);
      j.render.pelar((x, z) => l.some(([q, p]) => { const a = x - p[0] - 0.5, b = z - p[2] - 0.5; return Math.abs(a) < RADIO && Math.abs(b) < RADIO && PELA[q]!(a, b); }));
    };

    /** Le busca lugar a los que no tienen, o a los que se quedaron sin él porque alguien construyó ahí. */
    const ubicar = (j: Juego, c: Cosido): void => {
      const s = (suelos ??= conocer(r)), lejos = abierto(j, c, CIUDAD);
      let otros: Readonly<Vec3>[] | null = null;
      for (const d of c.tela.dominios) {
        const q = QUE.find((x) => x === d.id), era = q && g.sitios[q];
        if (!q || (era && parejo(j.mundo, s, d.bioma, era[0], era[2]) > 0)) continue;
        otros ??= r.lugares.flatMap((l) => l.lista(j)).filter((l) => !l.id.startsWith('paraje-')).map((l) => l.pos);
        const libre = (x: number, z: number): boolean => c.dominioEn(x, z)?.id === d.id && lejos(x, z) && otros!.every((p) => Math.hypot(p[0] - x, p[2] - z) > OTRO);
        const p = buscarSitio(j.mundo, s, d.bioma, c.tela.medio(d), c.tela.mide(d), j.semilla, libre, q === 'palmares' ? orilla(j.mundo) : undefined);
        if (p) g.sitios[q] = p; else delete g.sitios[q];
      }
      claros(j);
      listo = true;
    };

    const destinos = (j: Juego, desde: Vec3): ReturnType<Sitio['destinos']> => {
      const l = ((j.datos.ciudades as Ciudad[] | undefined) ?? []).filter((c) => !!c.centro).sort((a, b) => plano(a.centro, desde) - plano(b.centro, desde)), cerca = l[0], casa = j.jugador.nacer;
      const alLado = ([x, y, z]: Readonly<Vec3>): Vec3 | null => pieCerca(j.mundo, [Math.floor(x), Math.floor(y), Math.floor(z)]);
      return [
        { texto: 'A casa', a: () => alLado(casa) },
        ...(cerca ? [{ texto: 'A la ciudad más cercana', a: () => alLado([cerca.centro[0] + 3, cerca.centro[1], cerca.centro[2]]) ?? alLado(cerca.centro) }] : []),
        // Los otros lugares que ya se resolvieron, los tres más lejanos: para lo que queda a mano están los pies.
        ...g.hechos.filter((q) => q !== 'noche' && g.sitios[q]).sort((a, b) => plano(g.sitios[b]!, desde) - plano(g.sitios[a]!, desde)).slice(0, 3).map((q) => ({ texto: `A ver: ${INFO[q].nombre.toLowerCase()}`, a: () => { const [x, y, z] = g.sitios[q]!; return alLado([x, y, z + RADIO]); } })),
      ];
    };
    const noticia = (desde: Vec3): string => {
      const faltan = QUE.filter((q) => !g.hechos.includes(q) && g.sitios[q]), q = faltan[g.dia % Math.max(1, faltan.length)], p = q && g.sitios[q];
      return q && p && g.dia % 3 < 2 ? `«Nos cuentan de ${INFO[q].dicen}. Desde esta antena queda al ${haciaDonde(rumboA(desde, p))}, a unos ${Math.round(metros(desde, p) / 10) * 10} metros. Si va, mande saludos.»` : NOTICIAS[g.dia % NOTICIAS.length]!;
    };
    const armar = (j: Juego, q: Que): void => {
      const [x, , z] = g.sitios[q]!, s = suelos!, piso = (a: number, b: number): number | null => { const k = suelo(j.mundo, s, a, b); return k && k.bioma === medio!.bioma ? k.y + 1 : null; }, medio = suelo(j.mundo, s, x, z);
      // Alguien construyó ahí: no se dibuja encima. La próxima vez que se abra la partida se muda.
      if (!medio || !parejo(j.mundo, s, medio.bioma, x, z)) return;
      const pos: Vec3 = [x, medio.y + 1, z];
      const sitio: Sitio = {
        j, r, q, pos, piso, semilla: j.semilla + QUE.indexOf(q) * 97 + g.dia * 13, hecho: g.hechos.includes(q), hoy: g.hoy.includes(q), carta: g.carta === g.dia,
        leida() { g.carta = g.dia; guardar(j); },
        diaria() { if (g.hoy.includes(q)) return false; g.hoy.push(q); guardar(j); return true; },
        gana() {
          const primera = !g.hechos.includes(q), ultima = primera && g.hechos.length === QUE.filter((k) => g.sitios[k] || g.hechos.includes(k)).length - 1, n = (primera ? PAGA : DIARIA) + (ultima ? TODOS : 0);
          if (primera) g.hechos.push(q);
          if (!g.hoy.includes(q)) g.hoy.push(q);
          j.inventario.sumar(r.num(MONEDA), n);
          debe = { t: 7, puntos: (debe?.puntos ?? 0) + (primera ? 30 : 8) };
          guardar(j);
          return `Monedas: +${n}.${ultima ? ' Y con éste conocés todos los lugares del Mundo Cosido.' : ''}`;
        },
        noticia: () => noticia(pos), destinos: () => destinos(j, pos),
      };
      aca = { q, p: new HACE[q](sitio), vence: false };
    };
    const sacar = (): void => { aca?.p.liberar(); aca = null; tarjeta?.pintar(null); };

    r.lugar({ id: 'parajes', lista: (j): Lugar[] => (cosido(j) ? (Object.entries(g.sitios) as [Que, Vec3][]).map(([q, pos]) => ({ id: id(q), nombre: INFO[q].nombre, detalle: INFO[q].detalle, pos, signo: SIGNO[q] ?? 'maravilla', color: color(q), cerca: ENCUENTRA, importante: true })) : []) });
    r.ficha(...QUE.map((q): Ficha => ({ id: id(q), capitulo: 'Viajes', nombre: INFO[q].nombre, detalle: INFO[q].detalle, pista: INFO[q].pista, cosido: true, lejos: ENCUENTRA, figura: () => { const o = new THREE.Group(); o.name = id(q); o.add(...INFO[q].figura()); return o; } })));
    r.sistema({
      id: 'parajes',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false; listo = afuera = false; aca = null; debe = null; mira = 0; antes = j.hora; dichas = new Set();
        tarjeta?.pintar(null);
      },
      actualizar(j, dt) {
        if (debe && (debe.t -= dt) <= 0) { const { puntos } = debe; debe = null; j.eventos.emitir('experiencia', { puntos }); }
        const c = cosido(j);
        if (!c) { if (aca) sacar(); afuera = true; return; }
        if (!listo) { ubicar(j, c); return; }
        // Al volver de otra dimensión, el mundo se dibuja de nuevo.
        if (afuera) { afuera = false; claros(j); }
        if (j.hora < antes - 0.5) { g.dia++; g.hoy = []; if (aca) aca.vence = true; }
        antes = j.hora;
        const { pos } = j.jugador;
        if ((mira -= dt) <= 0) {
          mira = 0.4;
          const a = aca && g.sitios[aca.q];
          if (aca && (!a || plano(a, pos) > OLVIDA || (aca.vence && !aca.p.ocupado))) sacar();
          if (!aca) { const q = (Object.entries(g.sitios) as [Que, Vec3][]).find(([, p]) => plano(p, pos) < APARECE)?.[0]; if (q) armar(j, q); }
          // Al llegar por primera vez, qué se hace ahí.
          else if (a && !dichas.has(aca.q) && !g.hechos.includes(aca.q) && plano(a, pos) < 9 && j.aconsejar(`${INFO[aca.q].nombre}. ${INFO[aca.q].detalle}`, 6500)) dichas.add(aca.q);
        }
        if (!aca) return;
        aca.p.actualizar(dt);
        const v = aca?.p.cartel ?? null;
        if (v && !tarjeta && typeof document !== 'undefined') tarjeta = new Tarjeta();
        tarjeta?.pintar(j.estado === 'juego' ? v : null);
      },
    });
  },
} satisfies Paquete;
