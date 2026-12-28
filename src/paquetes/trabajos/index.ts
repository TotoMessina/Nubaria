import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { bandosDe, type Bando } from '../bandos/reglas';
import { famaDe } from '../fama/reglas';
import { apoyar } from '../fauna/lugares';
import type { PuenteMapa } from '../mapa';
import { Cartel } from '../propiedades/cartel';
import { ciudadesDe, type PropiedadesVivas } from '../propiedades/catalogo';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import type { Puente } from '../pueblo/puente';
import { criaderos } from '../supervivencia/criadero';
import type { Monstruo } from '../supervivencia/monstruo';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { Parada, Pendiente, reloj, Tarjeta } from './dibujo';
import { alcanzaPunto, armarEncargo, pedido, PEDIDOS, type Encargo, type MagiaViva, type TrabajosVivos } from './encargos';
import { armarBuscado, armarReparto, armarViaje, cobroDe, DESDE, fuerzaDe, nivelDe, NOMBRES, pistaDe, PREMIO, propinaDe, SUSTO, tableroDe, type Buscado, type Oficio, type Reparto, type Viaje } from './reglas';
import { RUMBOS } from '../../motor/formas';

const MONEDA = 'base:moneda', DORADO = '#f0c65a', AZUL = '#2f5f86', ROJO = '#e2604c', META = 'trabajos:reparto', PRESA = 'trabajos:buscado', VIAJE = 'trabajos:viaje', ENCARGO = 'trabajos:encargo';
/** Metros a los que se ve un tablero, a los que se entrega, y a los que aparece a quien se busca. */
const SE_VE = 48, ENTREGA = 1.7, APARECE = 26;
/** Puntos de experiencia por trabajo y nivel, y qué parte de un reparto entra además en la caja del negocio propio. */
const EXPERIENCIA = 8, AL_NEGOCIO = 0.5;
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;
type Trabajo = Reparto | Buscado | Viaje | Encargo;
/** Cambio de velocidad de un momento al otro que se siente como un golpe, y lo despacio que hay que ir para que alguien suba o baje. */
const GOLPE = 4.5, DESPACIO = 2.6;
type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
interface Guardado {
  dia: number; numero: number;
  hechos: Record<Oficio, number>;
  /** Lo que ofrece cada ciudad, y de qué día es. */
  ofertas: Record<string, { dia: number; lista: Trabajo[]; /** Ya se colgó el encargo de magia de hoy. */ magia?: true }>;
  reparto: Reparto | null; buscado: Buscado | null; viaje: Viaje | null; encargo: Encargo | null;
}
const nuevo = (): Guardado => ({ dia: 0, numero: 0, hechos: { reparto: 0, caza: 0, viaje: 0, magia: 0 }, ofertas: {}, reparto: null, buscado: null, viaje: null, encargo: null });

/** Tableros en las ciudades con repartos contra reloj, monstruos buscados y encargos para quien sabe magia. Cada oficio tiene su carrera. */
export default {
  id: 'trabajos',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, tableros: { c: Ciudad; pos: Vec3; mira: readonly [number, number] }[] | null = null, paradas: Parada[] = [], tarjeta: Tarjeta | null = null, presa: Monstruo | null = null, tic = 0, cosas: Pendiente[] = [], alarde = 0, gente: { v: Viaje; figura: FiguraPoblador; visible: Quien; marca: Parada } | null = null, traia: Vec3 = [0, 0, 0], enojo = 0;
    const vistos = new Map<string, { cartel: Cartel; charla: Interactuable }>();
    const nivel = (o: Oficio) => nivelDe(g.hechos[o]), lugarDe = (clave: string) => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave)?.t.nombre ?? '';
    const negociosEn = (j: Juego, clave: string) => (j.datos.propiedades as PropiedadesVivas | undefined)?.negocios(clave) ?? [];
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.09, demora: i * 0.1 }));

    const buscar = (j: Juego) => (tableros ??= ciudadesDe(j).flatMap((c) => { const t = tableroDe(j.mundo, c); return t ? [{ c, pos: t.pos, mira: RUMBOS[t.edificio.giro]! }] : []; }));

    /* ---- Lo que hay para hacer ---- */
    /** Aparte de los demás: quien aprende magia a mitad del día ya encuentra su encargo. */
    const conMagia = (j: Juego, t: { c: Ciudad; pos: Vec3 }): Trabajo[] => {
      const o = g.ofertas[t.c.clave]!, magia = j.datos.magia as MagiaViva | undefined;
      if (o.magia || !magia) return o.lista;
      const e = armarEncargo(j.mundo, t.c, [t.pos[0], t.pos[1] - 1, t.pos[2]], nivel('magia'), (h) => magia.sabe(h), Math.random);
      if (e) { o.magia = true; o.lista.push({ ...e, id: ++g.numero }); }
      return o.lista;
    };
    const ofertasDe = (j: Juego, t: { c: Ciudad; pos: Vec3 }): Trabajo[] => {
      const { c } = t, hay = g.ofertas[c.clave];
      if (hay?.dia === g.dia) return conMagia(j, t);
      const lista: Trabajo[] = [], negocios = negociosEn(j, c.clave);
      for (let i = 0; i < 2; i++) {
        const q = armarReparto(j.mundo, c, [t.pos[0], t.pos[1] - 1, t.pos[2]], Math.max(1, nivel('reparto') - i), Math.random), de = i ? undefined : negocios[Math.floor(Math.random() * negocios.length)];
        if (q) lista.push({ ...q, id: ++g.numero, ...(de ? { negocio: de.nombre } : {}) });
      }
      const otros = pueblosVecinos.lista().filter((v) => claveDe(v.t) !== c.clave).map((v) => { const x = tableros?.find((y) => y.c.clave === claveDe(v.t))?.c; return { nombre: v.t.nombre, pos: v.t.centro, ...(x ? { pista: () => pistaDe(j.mundo, x) } : {}) }; });
      for (let i = 0; i < (nivel('viaje') > 1 ? 2 : 1); i++) {
        const id = ++g.numero, v = armarViaje(j.mundo, c, [t.pos[0], t.pos[1] - 1, t.pos[2]], otros, i ? 1 : nivel('viaje'), id, Math.random);
        if (v) lista.push({ ...v, id });
      }
      if (r.existe('supervivencia:arco')) {
        const suyos = (j.datos.pueblo as Puente | undefined)?.reino.pueblos.flatMap((p) => (p.estandarte ? [p.estandarte] : [])) ?? [], pueblos = [...pueblosVecinos.lista().map((v) => v.t.centro), ...suyos];
        for (let i = 0; i < (nivel('caza') > 2 ? 2 : 1); i++) {
          const usados = [g.buscado, ...lista].flatMap((x) => (x?.clase === 'caza' ? [x.nombre] : [])), b = armarBuscado(j.mundo, r, j.islas, c, pueblos, Math.max(1, nivel('caza') - i), usados, Math.random);
          if (b) lista.push({ ...b, id: ++g.numero });
        }
      }
      g.ofertas[c.clave] = { dia: g.dia, lista };
      return conMagia(j, t);
    };
    const seguir = (j: Juego, id: string): void => { const l = lugares().find((x) => x.id === id), mapa = j.datos.mapa as PuenteMapa | undefined; if (l) mapa?.revelar(l, true); };
    let aqui: Readonly<Vec3> = [0, 0, 0];
    const lugares = () => [
      ...(g.reparto?.paradas.length ? [{ id: META, nombre: 'Próxima entrega', detalle: `Faltan ${g.reparto.paradas.length} de ${g.reparto.total}`, pos: [...g.reparto.paradas].sort((a, b) => dista(a) - dista(b))[0]!, signo: 'mision', color: '#ffd36b' as const, propio: true }] : []),
      ...(g.buscado && !g.buscado.vencido ? [{ id: PRESA, nombre: `Se busca: ${g.buscado.nombre}`, detalle: 'Se lo vio por acá', pos: g.buscado.pos, signo: 'mision', color: '#e2604c' as const, propio: true }] : []),
      ...(g.viaje ? [{ id: VIAJE, nombre: g.viaje.abordo ? `Llevar a ${g.viaje.quien.nombre}` : `Buscar a ${g.viaje.quien.nombre}`, detalle: g.viaje.abordo ? `Va a ${g.viaje.destino}` : 'Te espera acá', pos: g.viaje.abordo ? g.viaje.baja : g.viaje.sube, signo: 'mision', color: '#8fd6a8' as const, propio: true }] : []),
      ...(g.encargo?.puntos.length ? [{ id: ENCARGO, nombre: pedido(g.encargo.hechizo).titulo, detalle: `Faltan ${g.encargo.puntos.length} de ${g.encargo.total}`, pos: [...g.encargo.puntos].sort((a, b) => dista(a) - dista(b))[0]!, signo: 'mision', color: '#c9b8ff' as const, propio: true }] : []),
      ...(tableros ?? []).map((t) => ({ id: `trabajos:tablero:${t.c.clave}`, nombre: 'Tablero de trabajos', detalle: lugarDe(t.c.clave), pos: t.pos, signo: 'negocio', color: '#7fb4d0' as const, cerca: 12 })),
    ];
    const dista = (p: Readonly<Vec3>) => Math.hypot(p[0] - aqui[0], (p[1] - aqui[1]) * 2, p[2] - aqui[2]);
    r.lugar({ id: 'trabajos', lista: lugares });
    r.nota({ id: 'trabajos', renglones: () => (g.buscado ? [{ titulo: `Se busca: ${g.buscado.nombre}`, detalle: g.buscado.vencido ? 'cobrá en un tablero' : 'seguí la brújula', listo: g.buscado.vencido }] : []) });

    /** Suma un trabajo hecho. Devuelve lo que se dice si subió de nivel. */
    const ascender = (j: Juego, o: Oficio): string => {
      const era = nivel(o);
      g.hechos[o]++;
      j.eventos.emitir('experiencia', { puntos: EXPERIENCIA + 4 * era });
      j.eventos.emitir('fama', { por: o, puntos: (o === 'caza' ? 4 : 2) + era });
      const es = nivel(o);
      if (es === era) return '';
      j.inventario.sumar(r.num(MONEDA), PREMIO[es - 1]!);
      acorde(523, 659, 784, 1047, 1319);
      return ` ¡Subiste a ${NOMBRES[o].niveles[es - 1]}! Te dan ${monedas(PREMIO[es - 1]!)} y trabajos mejores.`;
    };

    /** Lo que se paga de más a quien ya es conocido, con cómo se dice. */
    const porFama = (j: Juego, paga: number, bando: Bando = 'corona'): string => {
      const n = famaDe(j)?.extra(paga) ?? 0, b = bandosDe(j)?.extra(bando, paga) ?? 0, quien = bando === 'magos' ? 'los Candiles' : 'la Corona';
      if (n) j.inventario.sumar(r.num(MONEDA), n);
      // Lo que se quedan sale de lo que se acaba de cobrar.
      if (b > 0) j.inventario.sumar(r.num(MONEDA), b); else if (b < 0) j.inventario.gastar(r.num(MONEDA), -b);
      return `${n ? ` Te dan ${n} más por tu fama.` : ''}${b ? ` Por cómo te llevás con ${quien}, ${b > 0 ? `te dan ${b} más` : `te sacan ${-b}`}.` : ''}`;
    };

    /* ---- Repartos ---- */
    const guardarParadas = (j: Juego): void => { for (const p of paradas) j.render.objetos.remove(p.objeto); paradas = []; };
    const poner = (j: Juego): void => { guardarParadas(j); for (const p of g.reparto?.paradas ?? []) { const x = new Parada(p); paradas.push(x); j.render.objetos.add(x.objeto); } };
    const terminar = (j: Juego, q: Reparto): void => {
      const { paga, propina } = cobroDe(q), todo = !q.paradas.length;
      g.reparto = null;
      guardarParadas(j);
      if (paga + propina) j.inventario.sumar(r.num(MONEDA), paga + propina);
      if (!todo) { sonar({ tono: 300, hasta: 160, dura: 0.5, onda: 'triangle', volumen: 0.09 }); j.avisar(paga ? `Se acabó el tiempo. Te pagan lo que llegaste a entregar: ${monedas(paga)}.` : 'Se acabó el tiempo y no llegó ningún paquete. Probá con otro.', 5000); return listo(j); }
      acorde(659, 784, 1047);
      const mio = q.negocio && negociosEn(j, q.ciudad).find((n) => n.nombre === q.negocio), entra = mio ? mio.sumar(Math.round(q.paga * AL_NEGOCIO)) : 0;
      j.avisar(`¡Reparto completo! Cobraste ${monedas(paga)}${propina ? ` y ${propina} de propina` : ''}.${porFama(j, paga)}${entra ? ` En la caja de ${q.negocio} entraron ${entra}.` : ''}${ascender(j, 'reparto')}`, 7000);
      listo(j);
    };
    const repartir = (j: Juego, dt: number): void => {
      const q = g.reparto!, [x, y, z] = j.jugador.pos;
      if (paradas.length !== q.paradas.length) poner(j);
      for (const p of paradas) p.actualizar(dt);
      q.falta -= dt;
      const i = q.paradas.findIndex((p) => Math.hypot(p[0] + 0.5 - x, p[2] + 0.5 - z) < ENTREGA && Math.abs(p[1] - y) < 1.6);
      if (i >= 0) {
        const [p] = q.paradas.splice(i, 1);
        j.render.particulas.estallar([p![0], p![1] + 0.6, p![2]], { arriba: '#ffd36b', lado: '#b98a5a' }, 22);
        poner(j);
        if (!q.paradas.length) return terminar(j, q);
        acorde(784, 1047);
      }
      if (q.falta <= 0) return terminar(j, q);
      // Los últimos segundos se oyen.
      if (q.falta < 10 && Math.ceil(q.falta) !== tic) { tic = Math.ceil(q.falta); sonar({ tono: 880, dura: 0.06, onda: 'square', volumen: 0.04 }); }
    };

    /* ---- Encargos de magia ---- */
    const guardarCosas = (j: Juego): void => { for (const p of cosas) { j.render.objetos.remove(p.objeto); j.render.luces?.delete(p.luz); } cosas = []; alarde = 0; };
    const ponerCosas = (j: Juego): void => { guardarCosas(j); for (const p of g.encargo?.puntos ?? []) { const x = new Pendiente(p, pedido(g.encargo!.hechizo).cosa); cosas.push(x); j.render.objetos.add(x.objeto); } };
    const hechizar = (j: Juego, id: string): Vec3 | null => {
      const e = g.encargo, i = e ? alcanzaPunto(e, id, j.jugador.pos) : -1;
      if (!e || i < 0) return null;
      const [p] = e.puntos.splice(i, 1), q = pedido(e.hechizo), x = cosas.find((c) => c.pos.join() === p!.join());
      if (x?.arreglar()) j.render.luces?.add(x.luz);
      if (e.puntos.length) acorde(784, 1047); else {
        g.encargo = null;
        // Lo arreglado queda a la vista un rato.
        alarde = 60;
        j.inventario.sumar(r.num(MONEDA), e.paga);
        acorde(659, 784, 988, 1319);
        j.avisar(`${q.listo} Cobraste ${monedas(e.paga)}.${porFama(j, e.paga, 'magos')}${ascender(j, 'magia')}`, 7000);
      }
      listo(j);
      return p!;
    };

    /* ---- Pasajeros ---- */
    const bajarGente = (j: Juego): void => { if (!gente) return; j.render.objetos.remove(gente.figura.objeto, gente.marca.objeto); gente.figura.liberar(); gente = null; };
    const presentar = (j: Juego, v: Viaje): void => {
      bajarGente(j);
      const p = v.abordo ? v.baja : v.sube, visible: Quien = { datos: v.quien, cuerpo: { pos: [v.sube[0] + 0.5, v.sube[1], v.sube[2] + 0.5], rumbo: 0 } as Quien['cuerpo'], animo: v.abordo ? 'sentado' : 'quieto', rapidez: 0 };
      gente = { v, visible, figura: new FiguraPoblador(visible), marca: new Parada(p, false, Math.min(3, v.radio)) };
      j.render.objetos.add(gente.figura.objeto, gente.marca.objeto);
    };
    const llevar = (j: Juego, dt: number): void => {
      const v = g.viaje!, u = j.jugador, [x, y, z] = u.pos, m = u.montura, asiento = m?.pasajero, [vx, vy, vz] = u.vel, quieto = Math.hypot(vx, vy, vz) < DESPACIO, dice = (t: string, ms = 4000) => j.avisar(`${v.quien.nombre}: ${t}`, ms);
      if (gente?.v !== v) presentar(j, v);
      const q = gente!, meta = v.abordo ? v.baja : v.sube, cerca = Math.hypot(meta[0] + 0.5 - x, meta[2] + 0.5 - z) < Math.max(3, v.abordo ? v.radio : v.lejos ? 8 : 3) && Math.abs(meta[1] - y) < (v.lejos ? 8 : 2.2);
      q.marca.actualizar(dt);
      if (!v.abordo) {
        q.figura.actualizar(q.visible, u.ojos, j.esNoche, dt);
        if (cerca && !asiento && !q.visible.rapidez && enojo <= 0) { enojo = 12; dice(v.lejos ? 'Voy lejos. ¿Venís con algo que vuele?' : '¿Y en qué vamos? Traé una bicicleta, una moto o algo así.'); }
        enojo -= dt;
        if (!cerca || !asiento || !quieto) return;
        v.abordo = true; traia = [...u.vel]; enojo = 2;
        presentar(j, v); acorde(523, 659); seguir(j, VIAJE); listo(j);
        return dice(`Hola. Voy a ${v.destino}. ${v.lejos ? 'Sin apuro, pero sin golpes.' : 'Con cuidado en las esquinas.'}`);
      }
      if (!asiento) {
        // Se bajó, o se cayó: espera donde haya piso, y si no, donde estaba.
        const p = apoyar(j.mundo, [x, y, z]);
        if (p && y - p[1] < 3 && y > 0) v.sube = p.map(Math.floor) as Vec3;
        v.abordo = false;
        presentar(j, v); seguir(j, VIAJE); listo(j);
        return dice('Te espero acá.');
      }
      v.va += dt;
      const r0 = m.rumbo ?? u.yaw, [atras, alto] = asiento, c = q.visible.cuerpo;
      c.pos = [x - Math.sin(r0) * atras, y + alto, z + Math.cos(r0) * atras];
      c.rumbo = Math.atan2(Math.sin(r0), -Math.cos(r0));
      q.visible.rapidez = 0.3;
      q.figura.actualizar(q.visible, u.ojos, j.esNoche, dt);
      // Pegado al asiento: sin el retraso con que camina la gente.
      q.figura.objeto.position.set(...c.pos); q.figura.objeto.rotation.y = c.rumbo;
      const golpe = Math.hypot(vx - traia[0], vz - traia[2]) > GOLPE || (traia[1] < -9 && vy > -2);
      traia = [vx, vy, vz]; enojo -= dt;
      if (golpe && enojo <= 0) { enojo = 1.5; v.humor = Math.max(0, v.humor - SUSTO); dice(v.humor > 0.5 ? '¡Eh, cuidado!' : v.humor > 0 ? '¡Ay! ¿Siempre manejás así?' : 'Quiero llegar entero, nada más.', 2500); }
      if (!cerca || !quieto) return;
      const propina = propinaDe(v);
      g.viaje = null; bajarGente(j);
      j.inventario.sumar(r.num(MONEDA), v.paga + propina);
      acorde(659, 784, 1047);
      j.avisar(`${v.quien.nombre}: ${v.humor > 0.9 ? '¡Qué buen viaje!' : v.humor > 0.4 ? 'Llegamos, que es lo importante.' : 'La próxima voy caminando.'} Cobraste ${monedas(v.paga)}${propina ? ` y ${propina} de propina` : ''}.${porFama(j, v.paga)}${ascender(j, 'viaje')}`, 7000);
      listo(j);
    };

    /* ---- Recompensas ---- */
    const perseguir = (j: Juego): void => {
      const b = g.buscado!, f = fuerzaDe(b), lejos = Math.hypot(b.pos[0] - aqui[0], b.pos[1] - aqui[1], b.pos[2] - aqui[2]);
      if (presa) {
        // Tirarlo de la isla también vale.
        if (!presa.vida || presa.cuerpo.pos[1] < 0) {
          presa = null; b.vencido = true;
          acorde(392, 523, 659, 784);
          j.avisar(`¡Venciste a ${b.nombre}! Cobrá ${monedas(b.paga)} en cualquier tablero de trabajos.`, 6500);
          return listo(j);
        }
        if (presa.seVa) presa = null;
        return;
      }
      if (lejos > APARECE) return;
      const pos = apoyar(j.mundo, b.pos), nacer = criaderos.get(j)?.nacer;
      if (!pos || !nacer) return;
      presa = nacer(b.monstruo, pos, { id: b.monstruo, escala: f.escala, tono: f.tono, rasgos: { nombre: b.nombre, causa: `Te venció ${b.nombre}.`, vida: f.vida, dano: f.dano, audaz: true, ve: 20, ...(f.rapidez ? { rapidez: f.rapidez } : {}) } });
      for (let k = 0; k < f.banda; k++) { const q = apoyar(j.mundo, [pos[0] + (k ? -2 : 2), pos[1], pos[2] + 1]); if (q && Math.abs(q[1] - pos[1]) < 3) nacer('errante', q); }
      j.avisar(`Ahí está ${b.nombre}. ${f.banda ? 'No vino solo.' : 'Está solo.'}`, 4000);
      sonar({ tono: 110, hasta: 70, dura: 0.9, onda: 'sawtooth', volumen: 0.08 });
    };

    /* ---- El tablero ---- */
    const pago = (cantidad: number): Pieza => ({ id: MONEDA, cantidad });
    const abrir = (j: Juego, t: { c: Ciudad; pos: Vec3 }): void => {
      const volver = () => abrir(j, t), decir = (parrafos: string[], opciones: Dialogo['opciones']) => j.hablar({ nombre: 'Tablero de trabajos', oficio: lugarDe(t.c.clave), color: '#7fb4d0', parrafos, opciones });
      const quitar = (id: number) => { const o = g.ofertas[t.c.clave]; if (o) o.lista = o.lista.filter((x) => x.id !== id); };
      const carrera = (o: Oficio): string => { const n = nivel(o), falta = (DESDE[n] ?? 0) - g.hechos[o]; return `${NOMBRES[o].oficio}: ${NOMBRES[o].niveles[n - 1]}, nivel ${n}${n < DESDE.length ? `. ${falta === 1 ? 'Falta 1 trabajo' : `Faltan ${falta} trabajos`} para el siguiente` : ', el más alto'}.`; };
      const lista = ofertasDe(j, t), b = g.buscado, opciones: Dialogo['opciones'] = [{ texto: 'Hasta luego' }];
      if (b?.vencido) opciones.push({ texto: `Cobrar por ${b.nombre} (${monedas(b.paga)})`, accion: () => {
        if (g.buscado !== b) return;
        g.buscado = null;
        j.inventario.sumar(r.num(MONEDA), b.paga);
        acorde(988, 1319);
        j.avisar(`Cobraste ${monedas(b.paga)} por ${b.nombre}.${porFama(j, b.paga)}${ascender(j, 'caza')}`, 6000);
        listo(j);
      } });
      for (const x of lista) {
        if (x.clase === 'magia') {
          const q = pedido(x.hechizo), trato: Trato = { pide: [{ signo: q.signo, color: q.color, que: q.nombre, cantidad: x.total }], da: [pago(x.paga)], detalle: `Se busca mago: ${q.titulo.toLowerCase()}` };
          opciones.push({ texto: 'Magia', trato, accion: () => {
            if (g.encargo) return decir(['Ya tenés un encargo de magia. Terminalo primero.'], [{ texto: 'Entiendo', accion: volver }]);
            decir([q.dice, `Son ${x.total} ${q.que}, marcados con una luz. Acercate a cada uno y lanzá ${q.signo} ${q.nombre} con la varita. No hay apuro.`], [{ texto: 'Mejor no', accion: volver }, { texto: 'Me ocupo', accion: () => {
              quitar(x.id);
              g.encargo = x;
              ponerCosas(j); acorde(587, 880); seguir(j, ENCARGO); listo(j);
            } }]);
          } });
        } else if (x.clase === 'viaje') {
          const largo = Math.round(Math.hypot(x.baja[0] - x.sube[0], x.baja[2] - x.sube[2]) / 10) * 10;
          const trato: Trato = { pide: [{ signo: x.lejos ? '✈' : '☺', color: '#8fd6a8', que: 'pasajero', cantidad: 1 }], da: [pago(x.paga)], detalle: `Pasajero: ${x.quien.nombre}, a ${x.destino}${x.lejos ? `, ${largo} metros` : ''}` };
          opciones.push({ texto: 'Pasajero', trato, accion: () => {
            if (g.viaje) return decir([`${g.viaje.quien.nombre} todavía te espera.`], [{ texto: 'Entiendo', accion: volver }]);
            decir([`${x.quien.nombre} quiere ir a ${x.destino}.`, x.lejos ? 'Es a otra ciudad: hace falta una avioneta o un barco volador. Espera en un lugar abierto, donde se puede aterrizar.' : 'Hace falta algo para llevarlo: una bicicleta, una moto o lo que tengas.', 'Frená al lado para que suba, y frená de nuevo al llegar. Si no hay golpes y no tardás de más, deja propina.'], [{ texto: 'Mejor no', accion: volver }, { texto: 'Lo llevo', accion: () => {
              quitar(x.id);
              g.viaje = x; enojo = 0;
              acorde(523, 784); seguir(j, VIAJE); listo(j);
            } }]);
          } });
        } else if (x.clase === 'reparto') {
          const trato: Trato = { pide: [{ signo: '✉', color: DORADO, que: 'entregas', cantidad: x.total }], da: [pago(x.paga)], detalle: `${x.negocio ? `${x.negocio}, tu negocio` : 'Reparto'}: ${x.total} entregas en ${reloj(x.tiempo)}` };
          opciones.push({ texto: 'Reparto', trato, accion: () => {
            if (g.reparto) return decir(['Ya estás con un reparto. Terminalo primero.'], [{ texto: 'Entiendo', accion: volver }]);
            decir([`Son ${x.total} paquetes para distintas puertas de la ciudad. Tenés ${reloj(x.tiempo)}, y el reloj arranca cuando salís de acá.`, 'Una luz marca cada puerta, y las hacés en el orden que quieras. Pasá por el aro y queda entregado. Si te sobra tiempo hay propina.', x.negocio ? `Como ${x.negocio} es tu negocio, también entra plata en su caja.` : ''].filter(Boolean), [{ texto: 'Mejor no', accion: volver }, { texto: 'Empezar', accion: () => {
              quitar(x.id);
              g.reparto = x; tic = 0;
              poner(j); acorde(523, 784); seguir(j, META); listo(j);
            } }]);
          } });
        } else {
          const buscado = bandosDe(j)?.nivel('corona') === -2, f = fuerzaDe(x), lejos = Math.round(Math.hypot(x.pos[0] - aqui[0], x.pos[2] - aqui[2]) / 10) * 10;
          const trato: Trato = { pide: [{ signo: '☠', color: ROJO, que: 'nivel', cantidad: x.nivel }], da: [pago(x.paga)], detalle: `Se busca: ${x.nombre}, nivel ${x.nivel}, a ${lejos} metros` };
          opciones.push({ texto: 'Se busca', trato, ...(buscado ? { apagada: 'La Corona no le paga recompensas a quien tiene la cara en un cartel' } : {}), accion: () => {
            if (g.buscado) return decir([g.buscado.vencido ? 'Primero cobrá la recompensa que tenés pendiente.' : `Ya estás buscando a ${g.buscado.nombre}.`], [{ texto: 'Entiendo', accion: volver }]);
            decir([`${x.nombre}. ${f.dicen}`, `Es de nivel ${x.nivel}: aguanta como ${Math.round(f.vida / 6)} errantes y saca ${f.dano / 2 === 1 ? '1 corazón' : `${String(f.dano / 2).replace('.', ',')} corazones`} por golpe sin armadura. Lo vieron a unos ${lejos} metros.`, 'La recompensa se cobra en el tablero de cualquier ciudad.'], [{ texto: 'Mejor no', accion: volver }, { texto: 'Salir a buscarlo', accion: () => {
              quitar(x.id);
              g.buscado = x; presa = null;
              acorde(262, 330, 392); seguir(j, PRESA); listo(j);
              j.avisar(`Buscás a ${x.nombre}. La brújula marca dónde lo vieron.`, 5000);
            } }]);
          } });
        }
      }
      if (b && !b.vencido) opciones.push({ texto: `Dejar de buscar a ${b.nombre}`, accion: () => { if (presa) presa.seVa = true; g.buscado = presa = null; listo(j); volver(); } });
      if (g.viaje) opciones.push({ texto: `Dejar el viaje de ${g.viaje.quien.nombre}`, accion: () => { g.viaje = null; bajarGente(j); listo(j); volver(); } });
      if (g.encargo) opciones.push({ texto: 'Dejar el encargo de magia', accion: () => { g.encargo = null; guardarCosas(j); listo(j); volver(); } });
      if (g.reparto) opciones.push({ texto: 'Dejar el reparto', accion: () => { g.reparto = null; guardarParadas(j); listo(j); volver(); } });
      decir([carrera('reparto'), carrera('viaje'), carrera('caza'), g.hechos.magia || PEDIDOS.some((p) => (j.datos.magia as MagiaViva | undefined)?.sabe(p.hechizo)) ? carrera('magia') : '', famaDe(j)?.resumen() ?? '', bandosDe(j)?.nivel('corona') === -2 ? 'Al lado hay un cartel de «Se busca» con tu cara. El dibujo es bastante bueno.' : '', lista.length ? '' : 'Por hoy no queda nada. Mañana cuelgan trabajos nuevos, y en otras ciudades también hay.'].filter(Boolean), opciones);
    };

    const sacar = (j: Juego, k: string): void => { const v = vistos.get(k)!; v.cartel.liberar(); j.interactuables.delete(v.charla); vistos.delete(k); };
    r.sistema({
      id: 'trabajos',
      guardar: () => g,
      cargar(_, d) { const x = d as Partial<Guardado>; g = { ...nuevo(), ...x, hechos: { ...nuevo().hechos, ...x.hechos } }; cargado = true; },
      // La carrera va con quien viaja; los trabajos en curso son de cada archipiélago.
      viaja: (d, alla) => ({ ...nuevo(), ...(alla as Guardado | undefined), hechos: (d as Guardado).hechos }),
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        for (const k of [...vistos.keys()]) sacar(j, k);
        guardarParadas(j); bajarGente(j); guardarCosas(j);
        j.datos.trabajos = { get hechos() { return g.hechos; }, hechizo: hechizar } satisfies TrabajosVivos;
        antes = j.hora; tableros = null; presa = null; tic = 0;
        tarjeta?.pintar(null);
      },
      actualizar(j, dt) {
        aqui = j.jugador.pos;
        if (j.hora < antes - 0.5) g.dia++;
        antes = j.hora;
        for (const t of buscar(j)) {
          const k = t.c.clave, seVe = dista(t.pos) < SE_VE;
          let v = vistos.get(k);
          if (!seVe) { if (v) sacar(j, k); continue; }
          if (!v) {
            const cartel = new Cartel(t.pos, t.mira), { x, y, z } = cartel.objeto.position, centro: Vec3 = [x, y, z];
            cartel.escribir('TRABAJOS', '✉  ☠', AZUL);
            v = { cartel, charla: { radio: 0.45, nombre: 'Tablero de trabajos', rotulo: 'Ver los trabajos', centro: () => centro, alUsar: (juego) => abrir(juego, t) } };
            vistos.set(k, v);
            j.render.objetos.add(cartel.objeto);
            j.interactuables.add(v.charla);
          }
          v.cartel.actualizar(dt, !!g.buscado?.vencido);
        }
        if (g.reparto) repartir(j, dt);
        if (g.viaje) llevar(j, dt);
        if (g.encargo && !cosas.some((x) => x.pos.join() === g.encargo!.puntos[0]?.join())) ponerCosas(j);
        for (const x of cosas) x.actualizar(dt);
        if (alarde > 0 && (alarde -= dt) <= 0) guardarCosas(j);
        if (g.buscado && !g.buscado.vencido) perseguir(j);
        tarjeta ??= new Tarjeta();
        const q = g.reparto;
        tarjeta.pintar(presa && g.buscado ? { titulo: g.buscado.nombre, grande: '', parte: presa.vida / presa.r.vida, apura: true }
          : q ? { titulo: `Reparto: ${q.total - q.paradas.length} de ${q.total}`, grande: reloj(q.falta), parte: Math.max(0, q.falta / q.tiempo), apura: q.falta < 15 }
          : g.encargo ? { titulo: `${pedido(g.encargo.hechizo).titulo}: ${g.encargo.total - g.encargo.puntos.length} de ${g.encargo.total}`, grande: `${pedido(g.encargo.hechizo).signo} ${pedido(g.encargo.hechizo).nombre}`, parte: 1 - g.encargo.puntos.length / g.encargo.total, apura: false }
          : g.viaje?.abordo ? { titulo: `${g.viaje.quien.nombre} va ${g.viaje.humor > 0.9 ? 'conforme' : g.viaje.humor > 0.4 ? 'con miedo' : 'de mal humor'}`, grande: '', parte: Math.max(0.02, g.viaje.humor * Math.max(0, Math.min(1, 2 - g.viaje.va / g.viaje.tiempo))), apura: g.viaje.humor < 0.5 } : null);
      },
    });
  },
} satisfies Paquete;
