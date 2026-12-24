import type { Juego } from '../../motor/juego';
import type { Montura } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { apoyar } from '../fauna/lugares';
import { DeTierra, type Especie } from '../fauna/suelo';
import { come } from '../granja/reses';
import { rumboCama } from '../pueblo/casas';
import { cama, camaChica } from '../pueblo/modelos';
import { ARMADURAS } from '../supervivencia/modelos';
import { Aguila } from './aguila';
import './altura.css';
import { FiguraAguila, FiguraMontes } from './figuras';
import { ABRIGA, DEJA, Frio, HIELA } from './frio';
import { ALACENA, alturaEn, CATRE, CELESTITA, despejar, FOGATA, NIDO, pisado, poblar, quitar, type Montana, type Refugio } from './lugares';
import * as M from './modelos';

const VELLON = 'altura:vellon', PLUMA = 'altura:pluma', VACIO = 'altura:nido-vacio', FAROL = 'altura:farol', PIOLET = 'altura:piolet', CELESTE = '#8fc4f2';
/** Lo que da calor si está cerca, y a cuántos bloques. */
const CALIENTAN = ['muebles:hogar', FOGATA, FAROL, 'liquidos:lava', 'ciudades:fuego-eterno', 'ciudades:fogon', 'ciudades:brasa'], CALOR = 4;
/** Metros a los que aparecen y se van los animales, y cuántas cabras hay por montaña. */
const APARECE = 60, OLVIDA = 75, CABRAS = 4;
/** Segundos hasta que a una cabra le vuelve a crecer el vellón y hasta que el águila deja otra pluma, y días hasta que alguien repone la alacena. */
const CRECE = 260, MUDA = 420, REPONE = 3;
/** Horas de anochecer y amanecer, y qué parte del día pasa por segundo durmiendo. */
const ANOCHECE = 0.5, AMANECE = 0.02, SUENO = 0.16;
/** Trepar con el piolet: metros por segundo, segundos que dura cada golpe y metros a los que tiene que estar la pared. */
const TREPA = 3.4, AGARRA = 0.95, PARED = 0.75;
const MONTES: Especie = { medio: 0.3, alto: 1, pasea: 1.2, corre: 7, susto: [6, 11, 1.1], ronda: 9 };

interface Cabra { logica: DeTierra; figura: FiguraMontes; blanco: Golpeable; charla: Interactuable }
interface Vivos { q: Montana; cabras: Cabra[]; aguila: { logica: Aguila; figura: FiguraAguila; blanco: Golpeable } | null }
interface Guardado { sin: string[]; dia: number; /** Día en que se vació cada alacena. */ alacenas: Record<string, number>; /** Segundos que faltan para otra pluma. */ nidos: Record<string, number>; vistos: string[] }
const nuevo = (): Guardado => ({ sin: [], dia: 0, alacenas: {}, nidos: {}, vistos: [] });
const metros = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

class Siesta implements Montura {
  constructor(private p: Vec3) {}
  llevar(j: Parameters<Montura['llevar']>[0]): void { j.pos = [this.p[0] + 0.5, this.p[1], this.p[2] + 0.5]; j.vel = [0, 0, 0]; j.enSuelo = true; }
}

/** La vida en las montañas: cabras y águilas, refugios, celestita, frío y con qué aguantarlo. */
export default {
  id: 'altura',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, frio = new Frio(), reloj = 0, aire = { techo: false, fuego: false, abrigo: 0 }, vivos = new Map<string, Vivos>(), montes: Montana[] = [], refugios: Refugio[] = [], trepa = 0, siesta: Siesta | null = null, velo: HTMLElement | null = null;
    /** Segundos hasta que cada cabra tenga vellón otra vez: `montaña/número`. */
    let pelo = new Map<string, number>();
    const contar = (j: Juego, cual: string, texto: string) => { if (g.vistos.includes(cual)) return; g.vistos.push(cual); j.avisar(texto, 8000); };
    const enMano = (j: Juego) => { const n = j.inventario.actual; return n && j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
    const receta = (da: string, cantidad: number, pide: Record<string, number>) => r.recetaSiHay({ da, cantidad, pide });
    const chillar = (d: number) => { const volumen = 0.09 / (1 + d / 14); if (volumen > 0.006) for (let i = 0; i < 4; i++) sonar({ tono: 1900 - i * 90, hasta: 1350 - i * 80, dura: 0.16, onda: 'triangle', volumen: volumen * (1 - i * 0.15), demora: i * 0.15 }); };
    const balar = (d: number) => { const volumen = 0.08 / (1 + d / 6); if (volumen > 0.006) for (let i = 0; i < 5; i++) sonar({ tono: 380 * (i % 2 ? 1.1 : 1), hasta: 350, dura: 0.08, onda: 'sawtooth', volumen: volumen * (1 - i * 0.14), demora: i * 0.08 }); };

    /* ---- Lo que se junta ---- */
    r.bloque({ id: CELESTITA, nombre: 'Celestita', arriba: CELESTE, lado: '#6fa8e6', pisada: 'cristal', pide: 3, dureza: 1.4, brillo: 0.5, luz: { color: [0.2, 0.34, 0.5], radio: 4 }, modelo: M.celestita, miniatura: M.celestitaChica, detalle: 'Sólo crece en lo alto de las montañas. Guarda el calor' });
    r.bloque({ id: VELLON, nombre: 'Vellón de montaña', arriba: '#d9cbb2', lado: '#c8b594', colocable: false, miniatura: M.vellon, detalle: 'De las cabras montesas. Es lo que más abriga' });
    r.bloque({ id: PLUMA, nombre: 'Pluma de águila', arriba: '#5a4029', lado: '#efe6d2', colocable: false, miniatura: M.pluma, detalle: 'Queda en los nidos de las cumbres. Con una salen muchas flechas' });
    const rama = { arriba: '#8a6d4d', lado: '#6d543b', pisada: 'madera', dureza: 0.4, colocable: false, suelta: { 'base:tronco': 1 }, miniatura: M.chicos.nido } as const;
    r.bloque({
      ...rama, id: NIDO, nombre: 'Nido de águila', modelo: () => M.nido(true), detalle: 'Tiene plumas para llevarse',
      alUsar(j, pos) {
        const k = 1 + Math.floor(Math.random() * 2), q = montes.find((x) => x.nido?.join() === pos.join());
        j.ponerBloque(pos, VACIO);
        if (q) g.nidos[q.id] = MUDA;
        j.inventario.sumar(r.num(PLUMA), k);
        sonar({ tono: 700, hasta: 1000, dura: 0.12, onda: 'triangle', volumen: 0.07 });
        j.eventos.emitir('experiencia', { puntos: 8 });
        j.avisar(k > 1 ? 'Juntaste dos plumas de águila.' : 'Juntaste una pluma de águila.', 2500);
        return true;
      },
    });
    r.bloque({ ...rama, id: VACIO, nombre: 'Nido de águila', modelo: () => M.nido(false), alUsar(j) { j.avisar('No quedan plumas. El águila va a dejar otras.', 2500); return true; } });

    /* ---- Refugio ---- */
    r.bloque({
      id: ALACENA, nombre: 'Alacena del refugio', arriba: '#96703f', lado: '#7d5a3a', pisada: 'madera', dureza: 0.8, choca: true, colocable: false, suelta: { 'base:tabla': 4 }, modelo: M.alacena, giro: () => 0, miniatura: M.chicos.alacena,
      alUsar(j, pos) {
        const k = pos.join(), faltan = REPONE - (g.dia - (g.alacenas[k] ?? -REPONE));
        if (faltan > 0) { j.avisar(`Está vacía. Alguien la repone en ${faltan === 1 ? 'un día' : `${faltan} días`}.`, 3000); return true; }
        g.alacenas[k] = g.dia;
        for (const [id, n] of [['cocina:pan', 3], ['base:tronco', 4], [VELLON, 2]] as const) if (r.existe(id)) j.inventario.sumar(r.num(id), n);
        [440, 554].forEach((tono, i) => sonar({ tono, dura: 0.25, volumen: 0.07, demora: i * 0.1 }));
        j.avisar('Los que suben dejan algo para el que venga después: pan, leña y vellón.', 4500);
        j.guardar();
        return true;
      },
    });
    r.bloque({
      id: CATRE, nombre: 'Catre', arriba: '#8a4a3a', lado: '#9a6f45', pisada: 'madera', dureza: 0.5, colocable: false, suelta: { 'base:tabla': 3 }, modelo: cama, giro: rumboCama, miniatura: camaChica, detalle: 'Para pasar la noche en el refugio',
      alUsar(j, pos) {
        if (siesta || j.jugador.montura) return true;
        const mudanza = Math.hypot(j.jugador.nacer[0] - pos[0] - 0.5, j.jugador.nacer[2] - pos[2] - 0.5) > 1;
        j.jugador.nacer = [pos[0] + 0.5, pos[1], pos[2] + 0.5];
        if (j.hora < ANOCHECE) { j.avisar(mudanza ? 'Si te pasa algo, reaparecés acá. De noche podés dormir.' : 'Todavía no tenés sueño. Volvé cuando anochezca.', 3500); return true; }
        siesta = new Siesta(pos);
        j.jugador.montura = siesta;
        j.jugador.pitch = 0.5;
        [392, 330, 262].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.06, demora: i * 0.25 }));
        return true;
      },
    });
    r.bloque({ id: FOGATA, nombre: 'Fogata', arriba: '#ff7a2f', lado: '#7d7a75', pisada: 'dura', dureza: 0.4, luz: { color: [0.95, 0.5, 0.18], radio: 9 }, modelo: M.fogata, miniatura: M.chicos.fogata, detalle: `Saca el frío a ${CALOR} bloques a la redonda` });
    r.bloque({ id: FAROL, nombre: 'Farol cálido', arriba: '#ffd9a0', lado: '#4b4f57', pisada: 'cristal', dureza: 0.4, luz: { color: [0.95, 0.72, 0.42], radio: 11 }, modelo: M.farol, giro: () => 0, miniatura: M.chicos.farol, detalle: 'En la mano no deja que te enfríes. También sirve puesto en el piso' });
    receta(FOGATA, 1, { 'base:tronco': 3, 'base:pizarra': 3 });
    receta(FAROL, 1, { [CELESTITA]: 3, 'maquinas:lingote-hierro': 2, 'base:lampara': 1 });

    /* ---- Ropa y piolet ---- */
    const ropa = (id: keyof typeof ABRIGA, nombre: string, lugar: 'cabeza' | 'torso' | 'pies', defensa: number, color: `#${string}`, pide: Record<string, number>) => {
      r.bloque({ id: id as `${string}:${string}`, nombre, arriba: color, lado: '#e6dac4', colocable: false, miniatura: () => ARMADURAS[lugar](color, '#e6dac4'), detalle: `Puesto, saca el ${Math.round(ABRIGA[id]! * 100)} % del frío y ataja el ${defensa * 4} % de cada golpe`, equipo: { lugar, defensa, usos: 160 } });
      receta(id, 1, pide);
    };
    ropa('altura:gorro', 'Gorro de lana', 'cabeza', 1, '#a8452f', { [VELLON]: 2, 'base:nubita': 1 });
    ropa('altura:abrigo', 'Abrigo de montaña', 'torso', 3, '#4f6f8a', { [VELLON]: 6, 'base:nubita': 2 });
    ropa('altura:botas', 'Botas de nieve', 'pies', 1, '#6b4a34', { [VELLON]: 3, 'base:nubita': 1 });
    r.bloque({
      id: PIOLET, nombre: 'Piolet', arriba: '#a9b3bb', lado: '#7a5a3c', detalle: 'Mantené el clic derecho contra una pared para treparla', herramienta: { nivel: 2, pica: { dura: 1.8, cristal: 1.8 }, golpe: { dano: 2 }, usos: 320, modelo: M.piolet },
      enMano(j, ap) {
        if (!ap || !contraPared(j)) { if (!trepa) j.avisar('Acercate a una pared y mantené el clic derecho.', 1800); return false; }
        trepa = AGARRA;
        j.desgastar(r.num(PIOLET));
        const b = r.bloques[ap.num];
        if (b) j.render.particulas.estallar(ap.pos, b, 5);
        sonar({ tono: 900, hasta: 300, dura: 0.07, onda: 'square', volumen: 0.05 });
        return false;
      },
    });
    receta(PIOLET, 1, { 'maquinas:lingote-hierro': 3, 'base:tronco': 2 });
    receta('supervivencia:flecha', 16, { [PLUMA]: 1, 'base:tabla': 2, 'base:pizarra': 2 });
    /** ¿Hay una pared pegada, hacia donde mira? */
    const contraPared = (j: Juego): boolean => {
      const { pos: [x, y, z], yaw } = j.jugador, dx = Math.sin(yaw) * PARED, dz = -Math.cos(yaw) * PARED;
      return [0.1, 1, 1.7].some((h) => j.mundo.solido(Math.floor(x + dx), Math.floor(y + h), Math.floor(z + dz)));
    };

    /* ---- Animales ---- */
    const nuevaCabra = (j: Juego, q: Montana, k: number): Cabra | null => {
      const a = k * 1.7, p = apoyar(j.mundo, [q.pasto![0] + Math.cos(a) * 1.6 * Math.min(1, k), q.pasto![1], q.pasto![2] + Math.sin(a) * 1.6 * Math.min(1, k)]), donde = p && Math.abs(p[1] - q.pasto![1]) < 3 ? p : apoyar(j.mundo, q.pasto!);
      if (!donde) return null;
      const logica = new DeTierra(MONTES, donde, [...q.pasto!]), figura = new FiguraMontes(k), clave = `${q.id}/${k}`, lista = () => !pelo.has(clave);
      const c: Cabra = {
        logica, figura,
        blanco: { nombre: 'Cabra montés', radio: 0.6, centro: () => logica.centro, alGolpear(o) { logica.asustar(o.jugador.pos); balar(1); } },
        charla: {
          nombre: 'Cabra montés', radio: 0.7, centro: () => logica.centro,
          get rotulo() { return come.cabras(enMano(j)) ? 'Darle de comer a la cabra montés' : 'Sacarle el vellón suelto'; },
          get gesto() { return come.cabras(enMano(j)) ? 'da' : 'acaricia'; },
          alUsar(o) {
            if (!lista()) return o.avisar('Todavía no le creció. Probá con otra, o volvé en un rato.', 2500);
            const da = come.cabras(enMano(o)), n = da ? 2 : 1, [x, y, z] = logica.cuerpo.pos;
            if (da) o.inventario.gastar(o.inventario.actual);
            pelo.set(clave, CRECE);
            o.inventario.sumar(r.num(VELLON), n);
            o.eventos.emitir('experiencia', { puntos: 3 });
            o.render.particulas.estallar([x - 0.5, y + 0.4, z - 0.5], { arriba: '#e6dac4', lado: '#c8b594' }, 14);
            balar(1);
            if (!da) logica.asustar(o.jugador.pos);
            contar(o, 'vellon', 'El vellón de montaña abriga mucho: sirve para hacer gorro, abrigo y botas. Si le das de comer, te deja sacar el doble.');
          },
        },
      };
      j.render.objetos.add(figura.objeto); j.golpeables.add(c.blanco); j.interactuables.add(c.charla);
      return c;
    };
    const llegar = (j: Juego, q: Montana): Vivos => {
      const v: Vivos = { q, cabras: q.pasto ? Array.from({ length: CABRAS }, (_, k) => nuevaCabra(j, q, k)).filter((x) => !!x) : [], aguila: null };
      if (q.nido && (j.esBloque(q.nido, NIDO) || j.esBloque(q.nido, VACIO))) {
        const [x, y, z] = q.nido, logica = new Aguila([x + 18, y + 10, z], [x + 0.5, y, z + 0.5]), figura = new FiguraAguila();
        const blanco: Golpeable = { nombre: 'Águila', radio: 0.7, centro: () => [...logica.pos], alGolpear() { logica.espantar(); chillar(1); } };
        v.aguila = { logica, figura, blanco };
        j.render.objetos.add(figura.objeto); j.golpeables.add(blanco);
      }
      return v;
    };
    const irse = (j: Juego, v: Vivos): void => {
      for (const c of v.cabras) { j.render.objetos.remove(c.figura.objeto); j.golpeables.delete(c.blanco); j.interactuables.delete(c.charla); }
      if (v.aguila) { j.render.objetos.remove(v.aguila.figura.objeto); j.golpeables.delete(v.aguila.blanco); }
    };

    /* ---- Mapa y cuaderno ---- */
    r.lugar({ id: 'altura', lista: () => refugios.map((x) => ({ id: `refugio:${x.id}`, nombre: 'Refugio de montaña', detalle: 'Tiene fuego, un catre y una alacena', pos: x.centro, signo: 'casa', color: '#ffb347', cerca: 34 })) });
    r.contador({ id: 'frio', etiqueta: 'frío', color: '#a9d8ff', valor: (j) => (j.creativo || frio.nivel < 0.08 ? '' : `${Math.round(frio.nivel * 100)} %`) });
    r.ficha(
      { id: 'cabra-montes', capitulo: 'Animales', nombre: 'Cabra montés', detalle: 'Escapa si te ve de pie. Agachado, o con comida en la mano, podés sacarle vellón.', pista: 'Vive entre las rocas, en lo alto de las montañas.', figura: () => new FiguraMontes(1).objeto, lejos: 22 },
      { id: 'aguila', capitulo: 'Animales', nombre: 'Águila', detalle: 'Defiende su nido: si te acercás de pie, chilla y se tira. Agachado no te ve.', pista: 'Planea sobre las cumbres.', figura: () => new FiguraAguila().objeto, lejos: 34 },
      { id: 'altura:celestita', capitulo: 'Minerales', nombre: 'Celestita', objeto: CELESTITA, detalle: 'Crece sobre la roca, a la vista, cerca de las cumbres. Con ella se hace el farol cálido.', pista: 'Brilla en lo alto de las montañas. Hace falta un pico de hierro.' },
      { id: 'altura:abrigo', capitulo: 'Viajes', nombre: 'Frío de altura', objeto: 'altura:abrigo', detalle: 'En lo alto te vas enfriando, y más de noche o si nieva. El fuego, un techo y la ropa de lana ayudan.', pista: 'Se hace con vellón de cabra montés.' },
    );

    // Última de todas: sólo toca roca pelada que nadie usó.
    r.etapa({ id: 'altura', orden: 140, anillo: 'solo', generar: (ctx) => poblar(ctx, r) });

    r.sistema({
      id: 'altura',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      viaja: (d, alla) => ({ ...nuevo(), ...(alla as Guardado | undefined), vistos: (d as Guardado).vistos }),
      iniciar(j) {
        const todos = (j.datos.refugios as Refugio[] | undefined) ?? [];
        montes = (j.datos.montes as Montana[] | undefined) ?? [];
        if (!cargado) {
          g = nuevo();
          // En una partida de antes, donde ya se construyó no aparece nada.
          if (!j.partidaNueva) {
            for (const x of todos) if (pisado(j.mundo, x) || metros(x.centro, j.jugador.pos) < 9) { quitar(j.mundo, x); g.sin.push(x.id); }
            for (const q of montes) despejar(j.mundo, r, q);
            j.jugador.liberar(j.mundo);
          }
        }
        cargado = false;
        refugios = todos.filter((x) => !g.sin.includes(x.id));
        j.datos.refugios = refugios;
        antes = j.hora; frio = new Frio(); reloj = 0; trepa = 0; siesta = null; vivos = new Map(); pelo = new Map();
        if (typeof document === 'undefined') return;
        if (!velo) { velo = document.createElement('div'); velo.id = 'escarcha'; document.getElementById('hud')!.prepend(velo); }
        velo.style.opacity = '0';
      },
      actualizar(j, dt) {
        const { jugador: u } = j, { pos } = u, noche = j.esNoche;
        if (j.hora < antes - 0.5) g.dia++;
        antes = j.hora;
        if (siesta) {
          if (u.montura !== siesta) siesta = null;
          else if (j.hora >= ANOCHECE || j.hora < AMANECE) j.hora = (j.hora + SUENO * dt) % 1;
          else { u.montura = null; siesta = null; u.pitch = 0; j.curar(j.salud.max); frio.nivel = 0; j.avisar('Dormiste hasta el amanecer.', 3000); j.guardar(); }
        }

        if (trepa > 0) {
          trepa = Math.max(0, trepa - dt);
          if (enMano(j) !== PIOLET || u.montura) trepa = 0;
          else if (contraPared(j)) u.vel[1] = Math.max(u.vel[1], TREPA);
          else { u.vel[1] = Math.min(u.vel[1], 3.6); u.vel[0] += Math.sin(u.yaw) * 14 * dt; u.vel[2] -= Math.cos(u.yaw) * 14 * dt; }
        }

        const alto = alturaEn(j.islas, pos);
        if ((reloj -= dt) <= 0) {
          reloj = 0.5;
          const m = j.mundo, [x, y, z] = pos.map(Math.floor) as Vec3, calor = new Set(CALIENTAN.filter((id) => r.existe(id)).map((id) => r.num(id)));
          let techo = false, fuego = enMano(j) === FAROL;
          if (alto >= HIELA) {
            for (let h = 2; h < 9 && !techo; h++) techo = m.solido(x, y + h, z);
            for (let b = -2; b <= 3 && !fuego; b++) for (let c = -CALOR; c <= CALOR && !fuego; c++) for (let a = -CALOR; a <= CALOR; a++) if (calor.has(m.get(x + a, y + b, z + c))) { fuego = true; break; }
          }
          aire = { techo, fuego, abrigo: j.inventario.puesto.reduce((s, n) => s + (n ? ABRIGA[r.def(n).id] ?? 0 : 0), 0) };
          if (alto >= HIELA && !j.creativo) contar(j, 'altura', 'Acá arriba hace frío. Si te quedás mucho te vas a congelar: buscá un refugio, hacé una fogata o abrigate con vellón de cabra.');
          for (const q of montes) {
            const v = vivos.get(q.id), d = Math.min(q.pasto ? metros(q.pasto, pos) : 999, q.nido ? metros(q.nido, pos) : 999);
            if (!v && d < APARECE) vivos.set(q.id, llegar(j, q)); else if (v && d > OLVIDA) { irse(j, v); vivos.delete(q.id); }
            if (q.nido && g.nidos[q.id] !== undefined && (g.nidos[q.id]! -= 0.5) <= 0) { delete g.nidos[q.id]; if (j.esBloque(q.nido, VACIO)) j.ponerBloque(q.nido, NIDO); }
          }
          if (velo) velo.style.opacity = j.creativo ? '0' : (frio.nivel ** 1.6 * 0.9).toFixed(2);
        }
        for (const [k, t] of pelo) if (t <= dt) pelo.delete(k); else pelo.set(k, t - dt);

        const invierno = (j.datos.estacion as { actual?: string } | undefined)?.actual === 'invierno';
        const pasa = j.creativo ? null : frio.actualizar({ ...aire, alto, noche, cae: j.lluvia, invierno }, dt);
        if (j.creativo) frio.nivel = 0;
        if (pasa === 'avisa') { j.avisar('Estás tiritando. Buscá fuego, techo o bajá un poco.', 4500); [0, 0.09, 0.18, 0.27].forEach((demora) => sonar({ tono: 1500, hasta: 1300, dura: 0.03, onda: 'square', volumen: 0.03, demora })); }
        else if (pasa === 'duele' && j.salud.vida > DEJA) j.herir(1, 'Te congelaste en la montaña.', { siempre: true });

        const rapidez = Math.hypot(u.vel[0], u.vel[2]), convida = come.cabras(enMano(j));
        for (const v of vivos.values()) {
          for (const c of v.cabras) {
            const { cuerpo } = c.logica;
            if (c.logica.actualizar(j.mundo, { pos, agachado: u.agachado, rapidez, convida }, noche, dt) === 'asusta') balar(metros(cuerpo.pos, pos));
            if (cuerpo.pos[1] < v.q.pasto![1] - 25) { const p = apoyar(j.mundo, v.q.pasto!) ?? v.q.pasto!; for (const e of [0, 1, 2] as const) { cuerpo.pos[e] = p[e]; cuerpo.vel[e] = 0; } }
            c.figura.seguir(c.logica, dt);
            if (metros(cuerpo.pos, pos) < 14) contar(j, 'cabra', 'Una cabra montés. Si te ve de pie se escapa: acercate agachado, o con algo de comer en la mano.');
          }
          const { aguila } = v;
          if (!aguila) continue;
          const pego = aguila.logica.actualizar(pos, u.agachado, noche, dt);
          if (pego === 'chilla') { chillar(metros(aguila.logica.pos, pos)); contar(j, 'aguila', '¡El águila defiende su nido! Agachate: si no te ve de pie, no se tira.'); }
          else if (pego === 'golpea') { const { vel } = aguila.logica, l = Math.hypot(vel[0], vel[2]) || 1; j.herir(2, 'El águila te tiró de la montaña.', { empuje: [(vel[0] / l) * 5, 3, (vel[2] / l) * 5] }); chillar(1); }
          aguila.figura.actualizar(aguila.logica, dt);
        }
      },
    });
  },
} satisfies Paquete;
