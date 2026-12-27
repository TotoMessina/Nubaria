import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { ABIERTO } from '../cofres/ruinas';
import { criaderos } from '../supervivencia/criadero';
import { FiguraMonstruo } from '../supervivencia/figuras';
import type { Monstruo } from '../supervivencia/monstruo';
import { dentro, fase, prender, trabaja } from './acertijo';
import { registrar } from './bloques';
import { botin, botinDeVuelta } from './botin';
import './estructuras.css';
import { JEFES, MOMIA } from './jefes';
import { Llama } from './llamas';
import { enDias, jefeDe, type Vuelta, VUELVE } from './regreso';
import { type Botin, COFRES, type Cual, ENCENDIDO, type Estructura, GENERADOR, GIRADA, LANZADOR, MAPA, PEBETERO, PISO_FLOJO, PLACA, PUERTA, PUNTAS, RADIO, TABLA_FLOJA, TELARANA, VAGONETA, VALVULA } from './plano';
import { levantar, lugarCerca, pisada, quitar } from './trazado';
import { vagonetas } from './vagonetas';

const LUGARES: Record<Cual, { nombre: string; color: Color; signo: string; llega: string }> = {
  mina: { nombre: 'Mina', color: '#c9a877', signo: 'cueva', llega: 'Una mina profunda. La rampa baja en espiral: cuanto más abajo, mejores minerales. En el fondo brilla algo.' },
  abandonada: { nombre: 'Mina abandonada', color: '#9a8f7a', signo: 'cueva', llega: 'Una mina abandonada. Las tablas oscuras ceden si te quedás encima, y las telarañas frenan. Llevá luz.' },
  templo: { nombre: 'Templo', color: '#f0c766', signo: 'cofre', llega: 'Un templo antiguo. Hay placas en el piso que conviene saltar, y un salón con cuatro pebeteros.' },
  mazmorra: { nombre: 'Mazmorra', color: '#b98cff', signo: 'cofre', llega: 'Una mazmorra de tres pisos. El último se abre al romper los tres generadores de monstruos.' },
  fortaleza: { nombre: 'Fortaleza', color: '#ff7a3c', signo: 'fortaleza', llega: 'Una fortaleza sobre la lava. La puerta de la fragua se abre girando las tres válvulas que hay en lo alto de las torres.' },
};
/** Segundos que aguanta un piso flojo, entre flecha y flecha de una placa, y entre monstruos de un generador. */
const CEDE = 0.55, RECARGA = 1.6, GENERA = 8;
const DANO_FLECHA = 3, DANO_PUNTAS = 3, FLECHAZO = 16;
/** Metros desde los que una estructura está activa, y a los que se anuncia. */
const ACTIVA = 48, LLEGA = RADIO + 3;
const PUNTOS: Record<Botin, number> = { comun: 10, bueno: 20, tesoro: 50 }, PUNTOS_GENERADOR = 15, PUNTOS_JEFE = 60;
/** Llamaradas del dueño de la fortaleza: segundos hasta la primera y entre una y otra, lo que avisan, metros que queman y vida que sacan. */
const PRIMERA = 2, LLAMEA = 4, CHISPEA = 1.25, QUEMA = 1.35, DANO_FUEGO = 3;
interface Guardado { /** Días que pasaron en toda la partida, viaje por donde viaje. */ dia?: number; /** Las que no entraron en una partida de antes. */ sin: Cual[]; vistos: Cual[]; vencidos: Cual[]; /** Los que cayeron alguna vez. */ vueltas: Partial<Record<Cual, Vuelta>> }
interface Pelea { e: Estructura; m: Monstruo; fase: number }

/** Minas, templos y mazmorras: islas enteras hechas para explorar, con trampas, acertijos y un dueño al fondo. */
export default {
  id: 'estructuras',
  requiere: ['base', 'archipielago', 'cofres', 'corrientes', 'herramientas', 'maquinas', 'supervivencia'],
  instalar(r) {
    let g: Guardado = { sin: [], vistos: [], vencidos: [], vueltas: {} }, antes = 0, cargado = false, oyendo = false, lista: Estructura[] = [], fuegos: Llama[] = [], llamea = PRIMERA, pelea: Pelea | null = null, espera = 0, tela = 0, ambiente = 8, ronda = 3;
    const llamadores = new Map<string, Interactuable>(), ceden = new Map<string, number>(), relojes = new Map<string, number>(), camadas = new Map<string, { falta: number; vivos: Monstruo[] }>();
    const igual = (a: Vec3, b: Vec3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    const metros = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    const cerrado = (j: Juego, c: Estructura['cofres'][number]) => j.esBloque(c.pos, COFRES[c.clase]);
    const quedan = (j: Juego, e: Estructura) => e.generadores.filter((x) => j.esBloque(x.pos, GENERADOR)).length;
    const retumbar = () => { sonar({ tono: 70, hasta: 40, dura: 1.1, onda: 'sawtooth', volumen: 0.09 }); sonar({ tono: 110, hasta: 60, dura: 0.7, onda: 'square', volumen: 0.04, demora: 0.15 }); };

    /** Abre o cierra una puerta entera, de arriba hacia abajo. */
    const puerta = (j: Juego, celdas: Vec3[], cierra: boolean): void => {
      let cambio = false;
      for (const c of celdas) {
        if (j.esBloque(c, PUERTA) === cierra || (cierra && j.jugador.ocupa(c))) continue;
        cambio = true;
        j.ponerBloque(c, cierra ? PUERTA : null);
        j.render.particulas.estallar(c, r.def(r.num(PUERTA)), 6);
      }
      if (cambio) retumbar();
    };
    const premiar = (j: Juego, e: Estructura, i: number): void => {
      const c = e.cofres[i]!, { pos } = c;
      if (!cerrado(j, c)) return;
      j.ponerBloque(pos, ABIERTO);
      j.interactuables.delete(llamadores.get(pos.join())!);
      const vuelta = c.clase === 'tesoro' ? (g.vueltas[e.id]?.veces ?? 1) - 1 : 0, existe = (id: string) => r.existe(id);
      const cosas = vuelta > 0 ? botinDeVuelta(existe, j.semilla, e.id, vuelta) : botin(existe, j.semilla, e.id, i, c.clase), giro = Math.random() * 6.28;
      cosas.forEach(([id, k], n) => { const a = giro + (n / cosas.length) * Math.PI * 2; j.caidos.soltar(r.num(id), k, [pos[0] + 0.5, pos[1] + 0.6, pos[2] + 0.5], [Math.cos(a) * 1.5, 3.4, Math.sin(a) * 1.5], 1); });
      j.render.particulas.estallar(pos, { arriba: '#ffd45c', lado: LUGARES[e.id].color }, c.clase === 'tesoro' ? 50 : 20);
      (c.clase === 'tesoro' ? [392, 523, 659, 784, 1047] : [440, 554, 659]).forEach((tono, k) => sonar({ tono, dura: 0.45, volumen: 0.08, demora: 0.1 + k * 0.09 }));
      j.eventos.emitir('experiencia', { puntos: PUNTOS[c.clase] });
      j.eventos.emitir('contadores', undefined);
      j.guardar();
    };
    const abrir = (j: Juego, pos: Vec3): boolean => { for (const e of lista) { const i = e.cofres.findIndex((c) => igual(c.pos, pos)); if (i >= 0) premiar(j, e, i); } return true; };

    /* ---- El acertijo del templo ---- */
    const invocar = (j: Juego, cerca: Vec3, clase: Monstruo['clase'], momias: boolean, cuantos: number): Monstruo[] => {
      const nacidos: Monstruo[] = [];
      for (let k = 0; k < cuantos; k++) {
        const p = lugarCerca(j.mundo, cerca, 3), m = p && criaderos.get(j)?.nacer(clase, p, momias ? MOMIA : undefined);
        if (!m) continue;
        nacidos.push(m);
        j.render.particulas.estallar([p[0] - 0.5, p[1], p[2] - 0.5], { arriba: '#ff8a4a', lado: '#4a4e56' }, 16);
      }
      return nacidos;
    };
    const encender = (j: Juego, pos: Vec3): boolean => {
      const e = lista.find((x) => x.pebeteros.some((p) => igual(p.pos, pos)));
      if (!e || j.esBloque(pos, ENCENDIDO)) return true;
      const van = e.pebeteros.filter((p) => j.esBloque(p.pos, ENCENDIDO)).length, paso = prender(e.pebeteros.find((p) => igual(p.pos, pos))!.orden, van, e.pebeteros.length);
      if (paso === 'mal') {
        for (const p of e.pebeteros) if (j.esBloque(p.pos, ENCENDIDO)) j.ponerBloque(p.pos, PEBETERO);
        [330, 262, 196].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'sawtooth', volumen: 0.06, demora: i * 0.12 }));
        if (invocar(j, pos, 'errante', true, 2).length) j.avisar('Se apagaron todos y algo se levantó. Contá los signos prendidos detrás de cada uno.', 5000);
        return true;
      }
      j.ponerBloque(pos, ENCENDIDO);
      sonar({ tono: 330 + van * 90, hasta: 520 + van * 90, dura: 0.5, onda: 'triangle', volumen: 0.09 });
      if (paso === 'resuelto') { puerta(j, e.puertas.reto, false); j.avisar('Se corrió una puerta en el fondo del salón.', 4500); j.guardar(); }
      return true;
    };

    /* ---- Las válvulas de la fortaleza ---- */
    const girar = (j: Juego, e: Estructura, pos: Vec3): void => {
      if (!j.esBloque(pos, VALVULA)) return;
      j.ponerBloque(pos, GIRADA);
      j.interactuables.delete(llamadores.get(pos.join())!);
      [0, 0.18, 0.36].forEach((demora, i) => sonar({ tono: 520 - i * 90, hasta: 300 - i * 60, dura: 0.22, onda: 'square', volumen: 0.05, demora }));
      j.render.particulas.estallar(pos, { arriba: '#e8e2da', lado: '#c9c2b8' }, 24);
      const n = e.valvulas.filter((v) => j.esBloque(v, VALVULA)).length;
      if (n) j.avisar(n === 1 ? 'Se cortó otra corriente de lava. Queda una válvula.' : `Se cortó una corriente de lava. Quedan ${n} válvulas.`, 4500);
      else { puerta(j, e.puertas.reto, false); j.avisar('Era la última válvula. Se abrió la puerta de la fragua, en el medio del patio.', 6500); }
      j.eventos.emitir('experiencia', { puntos: PUNTOS_GENERADOR });
      j.guardar();
    };

    const llamar = (j: Juego, pos: Vec3, rotulo: string, alUsar: () => void): void => {
      const l: Interactuable = { radio: 0.55, rotulo, centro: () => [pos[0] + 0.5, pos[1] + 0.45, pos[2] + 0.5], alUsar };
      llamadores.set(pos.join(), l);
      j.interactuables.add(l);
    };

    /* ---- Los jefes vuelven ---- */
    /** Prepara la sala para otra pelea. Donde se puso otra cosa no se toca. Con el tesoro sin abrir, o algo en su lugar, no vuelve. */
    const volver = (j: Juego, e: Estructura): boolean => {
      const i = e.cofres.findIndex((c) => c.clase === 'tesoro'), { pos } = e.cofres[i]!;
      if (j.mundo.get(...pos) && !j.esBloque(pos, ABIERTO)) return false;
      j.ponerBloque(pos, COFRES.tesoro);
      llamar(j, pos, 'Abrir el cofre', () => premiar(j, e, i));
      for (const c of e.puertas.boveda) if (!j.mundo.get(...c)) j.ponerBloque(c, PUERTA);
      g.vencidos = g.vencidos.filter((id) => id !== e.id);
      return true;
    };
    const amanecer = (): void => {
      g.dia = (g.dia ?? 0) + 1;
      for (const id of g.vencidos) { const v = g.vueltas[id]; if (v && v.faltan > 0) v.faltan--; }
    };
    /** De a uno, y sólo con quien juega lejos. */
    const regresar = (j: Juego): void => {
      const e = lista.find((x) => g.vencidos.includes(x.id) && g.vueltas[x.id]?.faltan === 0 && Math.hypot(x.centro[0] - j.jugador.pos[0], x.centro[2] - j.jugador.pos[2]) > ACTIVA && volver(j, x));
      if (!e) return;
      j.avisar(`Algo se mueve otra vez en ${e.id === 'templo' ? 'el' : 'la'} ${LUGARES[e.id].nombre.toLowerCase()}: su jefe volvió, más fuerte.`, 7000);
      retumbar();
      j.guardar();
    };

    const carros = { poner: (_j: Juego, _p: Vec3): boolean => false };
    registrar(r, abrir, encender, (j, pos) => carros.poner(j, pos));
    Object.assign(carros, vagonetas(r));
    r.etapa({ id: 'estructuras', orden: 120, borde: 'tambien', generar: (ctx) => levantar(ctx, (id) => r.existe(id)) });
    r.lugar({ id: 'estructuras', lista: (j) => lista.map((e) => {
      const faltan = e.cofres.filter((c) => cerrado(j, c)).length, listo = g.vencidos.includes(e.id);
      return { id: `estructura:${e.id}`, importante: true, nombre: LUGARES[e.id].nombre, detalle: `${listo ? `Venciste a su jefe${g.vueltas[e.id]?.faltan ? `; vuelve ${enDias(g.vueltas[e.id]!.faltan)}` : e.cofres.some((c) => c.clase === 'tesoro' && cerrado(j, c)) ? '; no vuelve hasta que abras su cofre' : ''}` : `Al fondo espera: ${jefeDe(e.id, g.vueltas[e.id]?.veces ?? 0).extra.rasgos!.nombre}`}. ${faltan ? `Cofres sin abrir: ${faltan}` : 'Ya abriste todo'}`, pos: e.entrada, signo: LUGARES[e.id].signo, color: listo && !faltan ? '#a9a9b5' : LUGARES[e.id].color, cerca: 16 };
    }) });
    r.ficha(
      { id: 'vagoneta', capitulo: 'Viajes', nombre: 'Vagoneta', objeto: VAGONETA, detalle: 'Corre sobre rieles: se empuja hacia donde mirás y baja sola las cuestas. A golpes se levanta.', pista: 'En la mina hay una lista para usar. También se hace con lingotes de hierro.' },
      { id: 'mapa-tesoro', capitulo: 'Viajes', nombre: 'Mapa del tesoro', objeto: MAPA, detalle: 'Marca el lugar más cercano que todavía no encontraste.', pista: 'Está en algunos cofres de ruinas, y lo venden los pueblos vecinos cuando te conocen.' },
    );
    const figura = (id: Cual) => () => new FiguraMonstruo(JEFES[id].clase, JEFES[id].extra).objeto;
    r.ficha(
      { id: 'momia', capitulo: 'Monstruos', nombre: 'Momia', detalle: 'Es lenta y aguanta más que un errante. Le teme a las lámparas.', pista: 'Se levanta en los templos cuando algo sale mal.', figura: () => new FiguraMonstruo('errante', MOMIA).objeto },
      { id: 'capataz', capitulo: 'Monstruos', nombre: 'Capataz perdido', detalle: 'No le teme a la luz y llama esqueletos cuando le va mal.', pista: 'Está en lo más hondo de una mina abandonada.', figura: figura('abandonada') },
      { id: 'faraon', capitulo: 'Monstruos', nombre: 'Faraón', detalle: 'Es rápido y pega fuerte. Mientras pelea, la tumba queda cerrada.', pista: 'Duerme debajo de un templo.', figura: figura('templo') },
      { id: 'guardian', capitulo: 'Monstruos', nombre: 'Guardián', detalle: 'El más fuerte de todos. Es lento para levantar los brazos: ahí hay que alejarse.', pista: 'Espera en el último piso de una mazmorra.', figura: figura('mazmorra') },
      { id: 'maestro-fragua', capitulo: 'Monstruos', nombre: 'Maestro de la fragua', detalle: 'Hace salir fuego del piso: un círculo al rojo avisa dónde. Deja su martillo.', pista: 'Trabaja en la fortaleza de Las Brasas, detrás de tres válvulas.', figura: figura('fortaleza') },
    );

    /* ---- El dueño del lugar ---- */
    const barra = (m: Monstruo | null): void => {
      if (typeof document === 'undefined') return;
      let e = document.getElementById('jefe');
      if (!m) { if (e) e.hidden = true; return; }
      if (!e) { e = document.createElement('div'); e.id = 'jefe'; e.append(document.createElement('span'), document.createElement('div')); e.lastElementChild!.append(document.createElement('i')); document.body.append(e); }
      e.hidden = false;
      e.firstElementChild!.textContent = m.r.nombre;
      (e.querySelector('i') as HTMLElement).style.width = `${(m.vida / m.r.vida) * 100}%`;
    };
    const dejar = (j: Juego): void => { if (!pelea) return; pelea.m.seVa = true; puerta(j, pelea.e.puertas.entrada, false); pelea = null; barra(null); apagar(); };
    const apagar = (): void => { for (const q of fuegos) q.liberar(); fuegos = []; };
    /** El piso se pone al rojo donde va a salir fuego: siempre debajo de quien juega, y en algunos lugares más. */
    const llamear = (j: Juego, e: Estructura, f: number, dt: number): void => {
      const { pos } = j.jugador, { desde, hasta } = e.jefe, y = desde[1];
      if ((llamea -= dt) <= 0) {
        llamea = LLAMEA - f;
        const al = (v: number, i: 0 | 2) => Math.max(desde[i], Math.min(hasta[i], Math.floor(v))) + 0.5;
        for (let k = 0; k < 3 + f * 2; k++) { const lejos = k ? 5 : 0, q = new Llama([al(pos[0] + (Math.random() - 0.5) * 2 * lejos, 0), y, al(pos[2] + (Math.random() - 0.5) * 2 * lejos, 2)], CHISPEA + (k ? Math.random() * 0.4 : 0), QUEMA); fuegos.push(q); j.render.objetos.add(q.objeto); }
        sonar({ tono: 140, hasta: 420, dura: CHISPEA, onda: 'sawtooth', volumen: 0.05 });
      }
      fuegos = fuegos.filter((q) => {
        const [x, , z] = q.pos, pasa = q.actualizar(dt);
        if (pasa === 'fin') { q.liberar(); return false; }
        if (q.falta > 0) { if (Math.random() < dt * 30) j.render.particulas.estallar([x - 0.5 + (Math.random() - 0.5) * 1.8, y - 0.4, z - 0.5 + (Math.random() - 0.5) * 1.8], { arriba: '#ffd27a', lado: '#ff7a3c' }, 1); return true; }
        if (pasa !== 'sale') return true;
        for (let h = 0; h < 4; h++) j.render.particulas.estallar([x - 0.5, y + h * 0.7, z - 0.5], { arriba: '#ffb347', lado: '#ff5a1f' }, 9);
        sonar({ tono: 200, hasta: 60, dura: 0.4, onda: 'sawtooth', volumen: 0.07 });
        if (Math.hypot(pos[0] - x, pos[2] - z) < QUEMA && pos[1] - y < 2.5) j.herir(DANO_FUEGO, 'Te alcanzó una llamarada de la fragua.', { empuje: [0, 6, 0] });
        return true;
      });
    };
    const pelear = (j: Juego, dt: number): void => {
      const { pos } = j.jugador;
      if (!pelea) {
        const e = lista.find((x) => !g.vencidos.includes(x.id) && dentro(x.jefe, pos, x.puertas.entrada.length ? -0.6 : 0));
        const toca = e && jefeDe(e.id, g.vueltas[e.id]?.veces ?? 0), m = e && criaderos.get(j)?.nacer(toca!.clase, [e.jefe.pos[0] + 0.5, e.jefe.pos[1], e.jefe.pos[2] + 0.5], toca!.extra);
        if (!e || !m) return;
        pelea = { e, m, fase: 0 };
        apagar(); llamea = PRIMERA;
        puerta(j, e.puertas.entrada, true);
        retumbar();
        j.avisar(toca!.avisa, 6000);
      }
      const { e, m } = pelea, jefe = JEFES[e.id];
      if (!m.vida) {
        const veces = (g.vueltas[e.id]?.veces ?? 0) + 1;
        g.vencidos.push(e.id);
        g.vueltas[e.id] = { veces, faltan: VUELVE };
        pelea = null;
        apagar();
        barra(null);
        puerta(j, e.puertas.entrada, false);
        puerta(j, e.puertas.boveda, false);
        [262, 330, 392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.09, demora: 0.3 + i * 0.12 }));
        j.avisar(`${jefe.gana} En ${VUELVE} días vuelve, más fuerte y con otro premio.`, 8000);
        j.eventos.emitir('fama', { por: 'jefe', puntos: 12 });
        j.eventos.emitir('experiencia', { puntos: PUNTOS_JEFE + 15 * Math.min(4, veces - 1) });
        j.eventos.emitir('contadores', undefined);
        j.guardar();
        return;
      }
      if (m.seVa || j.estado === 'caido' || !dentro(e.jefe, pos, e.puertas.entrada.length ? 2 : 14)) return dejar(j);
      // Si se cae de una sala abierta o queda trabado lejos, vuelve a su lugar.
      if (!dentro(e.jefe, m.cuerpo.pos, e.puertas.entrada.length ? 1 : 12)) m.cuerpo.pos.splice(0, 3, e.jefe.pos[0] + 0.5, e.jefe.pos[1], e.jefe.pos[2] + 0.5);
      barra(m);
      const f = fase(m.vida, m.r.vida);
      if (e.id === 'fortaleza') llamear(j, e, f, dt);
      if (f > pelea.fase) { pelea.fase = f; retumbar(); invocar(j, e.jefe.pos, jefe.llama, !!jefe.momias, 1 + f); }
    };

    /* ---- Trampas ---- */
    const reloj = (k: string, cada: number, dt: number): boolean => { const t = (relojes.get(k) ?? cada) - dt; relojes.set(k, t <= 0 ? cada : t); return t <= 0; };
    const tirar = (j: Juego, t: Estructura['trampas'][number]): void => {
      const [x, y, z] = t.boca, [dx, dz] = t.dir;
      criaderos.get(j)?.flecha([x + 0.5 + dx * 0.7, y + 0.45, z + 0.5 + dz * 0.7], [dx * FLECHAZO, 0.8, dz * FLECHAZO], DANO_FLECHA, 'Te alcanzó una trampa de flechas.');
      sonar({ tono: 520, hasta: 180, dura: 0.12, onda: 'triangle', volumen: 0.07 });
    };
    const pisos = (j: Juego, dt: number): void => {
      const { pos, vel } = j.jugador, m = j.mundo, a = Math.floor(pos[0]), b = Math.floor(pos[1] + 0.05), c = Math.floor(pos[2]);
      const bajo = r.bloques[m.get(a, b - 1, c)]?.id;
      if (j.jugador.enSuelo && !j.creativo && (bajo === TABLA_FLOJA || bajo === PISO_FLOJO)) { const k = [a, b - 1, c].join(); if (!ceden.has(k)) { ceden.set(k, CEDE); sonar({ tono: 160, hasta: 90, dura: 0.3, onda: 'sawtooth', volumen: 0.05 }); } }
      for (const [k, t] of ceden) {
        if (t > dt) { ceden.set(k, t - dt); continue; }
        ceden.delete(k);
        const p = k.split(',').map(Number) as Vec3, n = m.get(...p);
        if (r.bloques[n]?.id !== TABLA_FLOJA && r.bloques[n]?.id !== PISO_FLOJO) continue;
        j.render.particulas.estallar(p, r.def(n), 18);
        j.ponerBloque(p, null);
        sonar({ tono: 140, hasta: 50, dura: 0.35, onda: 'square', volumen: 0.07 });
      }
      const pie = r.bloques[m.get(a, b, c)]?.id, cabeza = r.bloques[m.get(a, b + 1, c)]?.id;
      if (pie === TELARANA || cabeza === TELARANA) {
        const k = Math.exp(-dt * 9);
        vel[0] *= k; vel[2] *= k; vel[1] = Math.max(vel[1], -2.2);
        if ((tela -= dt) <= 0) { tela = 0.5; sonar({ tono: 900, hasta: 700, dura: 0.06, volumen: 0.015 }); }
      }
      if (pie === PUNTAS && j.jugador.enSuelo) j.herir(DANO_PUNTAS, 'Pisaste las puntas de una trampa.', { empuje: [0, 5, 0] });
    };
    const generar = (j: Juego, e: Estructura): void => {
      for (const x of e.generadores) {
        if (!j.esBloque(x.pos, GENERADOR)) continue;
        const k = x.pos.join(), en: Vec3 = [x.pos[0] + 0.5, x.pos[1] + 0.5, x.pos[2] + 0.5];
        let c = camadas.get(k);
        if (!c) camadas.set(k, (c = { falta: 2, vivos: [] }));
        c.vivos = c.vivos.filter((m) => m.vida && !m.seVa);
        if (!trabaja(metros(en, j.jugador.pos), !!j.mundo.luzFuerte(en), c.vivos.length) || Math.abs(en[1] - j.jugador.pos[1]) > 4) continue;
        j.render.particulas.estallar(x.pos, { arriba: '#ff8a4a', lado: '#ffd98a' }, 2);
        if ((c.falta -= 0.5) > 0) continue;
        c.falta = GENERA;
        c.vivos.push(...invocar(j, x.pos, x.clases[Math.floor(Math.random() * x.clases.length)]!, !!x.momias, 1));
      }
    };

    r.sistema({
      id: 'estructuras',
      guardar: () => g,
      // Cada lugar tiene lo suyo, pero los días pasan para todos: un jefe también vuelve mientras se anda por otro lado.
      viaja(trae, suyo) {
        const dia = (trae as Guardado).dia ?? 0, q = suyo as Guardado | undefined;
        if (!q) return { dia, nueva: true };
        const pasaron = Math.max(0, dia - (q.dia ?? dia));
        return { ...q, dia, vueltas: Object.fromEntries(Object.entries(q.vueltas ?? {}).map(([id, v]) => [id, { ...v, faltan: Math.max(0, v.faltan - pasaron) }])) };
      },
      cargar(_, d) {
        // Lugar sin nada guardado: queda para `iniciar`, que mira si ya se construyó donde van.
        if ((d as { nueva?: boolean }).nueva) { g.dia = (d as Guardado).dia; return; }
        g = { sin: [], vistos: [], vencidos: [], vueltas: {}, ...(d as Partial<Guardado>) }; for (const id of g.vencidos) g.vueltas[id] ??= { veces: 1, faltan: VUELVE };
        cargado = true;
      },
      iniciar(j) {
        const todas = (j.datos.estructuras as Estructura[] | undefined) ?? [];
        if (!cargado) {
          g = { dia: j.partidaNueva && !j.dimension && !j.distancia ? 0 : g.dia, sin: [], vistos: [], vencidos: [], vueltas: {} };
          // En una partida de antes, donde ya se construyó no aparece nada.
          if (!j.partidaNueva) { for (const e of todas) if (pisada(j.mundo, e) || (!j.dimension && metros(e.centro, j.jugador.pos) < RADIO + 6)) { quitar(j.mundo, e); g.sin.push(e.id); } j.jugador.liberar(j.mundo); }
        }
        cargado = false;
        pelea = null; espera = 0; antes = j.hora; barra(null); apagar();
        llamadores.clear(); ceden.clear(); relojes.clear(); camadas.clear();
        lista = todas.filter((e) => !g.sin.includes(e.id));
        j.datos.nidos = lista.flatMap((e) => e.nidos);
        for (const e of lista) {
          // Nadie queda encerrado por haber guardado en medio de una pelea.
          for (const c of e.puertas.entrada) if (j.esBloque(c, PUERTA)) j.ponerBloque(c, null);
          e.cofres.forEach((c, i) => { if (cerrado(j, c)) llamar(j, c.pos, 'Abrir el cofre', () => premiar(j, e, i)); });
          for (const v of e.valvulas) if (j.esBloque(v, VALVULA)) llamar(j, v, 'Girar la válvula', () => girar(j, e, v));
          for (const p of e.pebeteros) llamar(j, p.pos, 'Prender el pebetero', () => { encender(j, p.pos); });
        }
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => dejar(j));
        j.eventos.on('bloque:romper', ({ pos, bloque }) => {
          if (bloque.id !== GENERADOR) return;
          const e = lista.find((x) => x.generadores.some((y) => igual(y.pos, pos)));
          if (!e) return;
          j.eventos.emitir('experiencia', { puntos: PUNTOS_GENERADOR });
          if (e.id !== 'mazmorra') return;
          const n = quedan(j, e);
          if (n) j.avisar(n === 1 ? 'Queda un generador.' : `Quedan ${n} generadores.`, 3500);
          else { puerta(j, e.puertas.reto, false); j.avisar('Se rompió el último generador. Algo se abrió en el piso de más abajo.', 6000); }
          j.guardar();
        });
      },
      actualizar(j, dt) {
        pisos(j, dt);
        if (j.hora < antes - 0.5) amanecer();
        antes = j.hora;
        if ((ronda -= dt) <= 0) { ronda = 3; regresar(j); }
        const { pos } = j.jugador, a1 = (x: Estructura) => Math.hypot(x.centro[0] - pos[0], x.centro[2] - pos[2]);
        const e = lista.filter((x) => a1(x) < ACTIVA).sort((x, y) => a1(x) - a1(y))[0];
        if (!e) { if (pelea) dejar(j); return; }
        pelear(j, dt);
        const a = Math.floor(pos[0]), b = Math.floor(pos[1] + 0.05), c = Math.floor(pos[2]);
        for (const t of e.trampas) {
          if (metros(t.boca, pos) > 20 || !j.esBloque(t.boca, LANZADOR)) continue;
          const k = t.boca.join();
          if (t.cada) { if (metros(t.boca, pos) < 14 && reloj(k, t.cada, dt)) tirar(j, t); continue; }
          const falta = (relojes.get(k) ?? 0) - dt;
          relojes.set(k, falta);
          if (falta <= 0 && t.placas.some((p) => p[0] === a && p[1] === b && p[2] === c) && j.esBloque([a, b, c], PLACA)) { relojes.set(k, RECARGA); sonar({ tono: 240, hasta: 160, dura: 0.06, onda: 'square', volumen: 0.05 }); tirar(j, t); }
        }
        if ((espera -= dt) > 0) return;
        espera = 0.5;
        generar(j, e);
        if (!g.vistos.includes(e.id) && Math.hypot(e.centro[0] - pos[0], e.centro[2] - pos[2]) < LLEGA && Math.abs(e.centro[1] - pos[1]) < 14) {
          g.vistos.push(e.id);
          j.avisar(LUGARES[e.id].llega, 8000);
          [196, 233, 294].forEach((tono, i) => sonar({ tono, dura: 1.2, volumen: 0.07, demora: i * 0.25 }));
        }
        // Lo que se oye ahí abajo.
        if (j.render.encierro > 0.4 && (ambiente -= 0.5) <= 0) {
          ambiente = 6 + Math.random() * 9;
          const n = Math.random();
          if (e.id === 'mina' || e.id === 'abandonada') [0, 0.12, 0.31].forEach((demora) => sonar({ tono: 120 + n * 60, hasta: 80, dura: 0.16, onda: 'sawtooth', volumen: 0.02, demora }));
          else sonar({ tono: e.id === 'templo' ? 190 + n * 40 : 80 + n * 20, hasta: e.id === 'templo' ? 150 : 55, dura: 1.8, onda: 'sine', volumen: 0.035 });
        }
      },
    });
  },
} satisfies Paquete;
