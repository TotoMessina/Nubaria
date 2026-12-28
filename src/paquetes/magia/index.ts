import type * as THREE from 'three';
import type { Caido } from '../../motor/caidos';
import { rayo, type Impacto } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Luz } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Paquete, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { contadas } from '../ciudades';
import { cocinaDe } from '../cocina/index';
import { guardiasDe } from '../guardias/reglas';
import { arboles } from '../hojarasca';
import { ciudadesDe } from '../propiedades/catalogo';
import { trabajosDe, type MagiaViva } from '../trabajos/encargos';
import { claveDe } from '../vecindad/trazado';
import type { Ciudad } from '../ciudades/tipos';
import type { PuenteMapa } from '../mapa';
import { CORAZONES } from '../pueblo/vida';
import { pueblosVecinos } from '../vecindad/extension';
import type { Vecino } from '../vecindad/vecino';
import { agarrar, CANSADA, cercanas, etapas } from './bosque';
import { Circulo, Figura, leer, nuevo as sinCirculo } from './circulo';
import { alcanza, Escudo, metales, oir, paso as destino } from './escuelas';
import { DE_JEFE, idDe, poderDe, VARITAS, type Legendaria } from './legendarias';
import { brillo, cerco, farolito, llamarada, marca, raiz, varita } from './modelos';
import { Duelo, enfrente, nivelDe, RIVALES, FUERZAS, TOQUES, type Final } from './duelo';
import { Publico } from './mundo';
import { Panel } from './panel';
import { camino, Puente, type Guardada } from './puente';
import { atraer, brisa, brote, chispa, cura, DE_FAROS, empujon, escudo, ESCUELAS, farol, fuego, fundir, hechizo, HECHIZOS, helada, llama, luz, Magia, oido, paso, puente, raices, ROMANOS, sueno, type Cual, type Hechizo, type Lugar } from './reglas';
import { adelante, volar, type Chispa } from './vuelo';

export const VARITA = 'magia:varita', HIELO = 'magia:hielo';
const LUCERO = 'noches:lucero';
/** Segundos entre una vez y otra que la Sexta Llama cura y quema. */
const LATE = 2;
const ENCENDIDO = 'faros:encendido', LLAMA = '#ffc65c';
/** Lo que una chispa prende, como si se lo tocara con la mano. */
const PRENDE: readonly string[] = ['estructuras:pebetero'];
/** Metros a los que un faro enseña, y a los que recarga; y segundos que hay que quedarse cerca para que enseñe. */
const ENSENA = 5, ABRIGA = 10, PACIENCIA = 2.5;
/** Segundos que tira el imán y metros por segundo a los que trae. */
const TIRA = 1.6, TRAE = 13;
/** Segundos entre una mirada y otra a cuánta luz hay. */
const MIRA = 0.5;
/** Lo que dice cada ciudad al enseñar. */
const LECCION: Readonly<Record<string, string>> = {
  escarcha: '«El frío no se manda, se le pide. Sostené la varita quieta, soltá el aire despacio y dejá que haga lo suyo».',
  bosque: '«Acá nadie apura a una semilla: se le cuenta cómo es el sol y ella sola se anima. Prestá la varita, que te mostramos».',
  hongos: '«Sentate un rato y no digas nada. ¿Escuchás? Todo respira. Cuando respirás igual, te hacen caso».',
  prisma: '«La luz no pide permiso ni da vueltas: va. Lo tenemos calculado desde hace años, sólo faltaba quien se animara».',
  volcan: '«El fuego que se suelta con bronca vuelve. Mano firme, brazo largo, y nunca contra una casa».',
  cerezos: '«Las flores se caen y nadie las reta. Lo que duele también se suelta así, de a poquito. Y si te perdés, seguí la luz».',
};
/** Duelos ganados en cada ciudad, y las ciudades donde ya se peleó hoy. */
interface Social { ganados: Record<string, number>; hoy: string[] }
/** Metros a los que el farol dio por terminado el viaje, y los que se adelanta. */
const LLEGO = 5, ADELANTE = 4.5;
/** Segundos antes de que se derrita el hielo que se pisa en que avisa. */
const CRUJE = 3;

/** La magia: una varita, el fulgor que gasta, un hechizo por cada faro que se enciende, los que enseñan las ciudades amigas, y lo que pasa cuando la gente la ve. */
export default {
  id: 'magia',
  requiere: ['base', 'faros'],
  instalar(r) {
    let m = new Magia(), cargado = false, panel: Panel | null = null, chispas: (Chispa & { malla: THREE.Mesh; /** Es una bola de fuego: metros que alcanza al estallar. */ estalla?: number })[] = [], atraidos = new Set<Caido>(), tira = 0;
    let sigue: { malla: THREE.Mesh; luz: Luz; queda: number } | null = null, suelto = true, conBrisa = true, espera = 0, mira = 0, donde: Lugar = 'oscuro', seg = 0;
    let hielo: Puente | null = null, tendido: Guardada[] = [], crujio = false, enredos: { malla: THREE.Mesh; quien: Golpeable; queda: number }[] = [], crecen = new Map<number, string>(), funde = new Map<number, number>(), sumada = false;
    let marcas: { malla: THREE.Mesh; donde: () => Vec3; quien?: Golpeable }[] = [], oye = 0, conPaso = true, bosteza = 0;
    let guia: { malla: THREE.Mesh; luz: Luz; queda: number; meta: Vec3; nombre: string } | null = null;
    let planta: { malla: THREE.Mesh; borde: THREE.Mesh; luz: Luz; queda: number; radio: number; late: number } | null = null;
    const circulo = new Circulo(() => m, (j, p, color, n) => polvo(j, p, color, n));
    let circuloCargado = false;
    const amparo = new Escudo(), publico = new Publico();
    let duelo: Duelo | null = null, seVa: { duelo: Duelo; queda: number } | null = null, tiran = new Map<Chispa, THREE.Mesh>(), social: Social = { ganados: {}, hoy: [] }, socialCargado = false, antes = 0;
    /** Lo que alcanzan los hechizos: lo de siempre y, en un duelo, quien está enfrente. */
    const vivos = (j: Juego): Golpeable[] => (duelo ? [...j.golpeables, duelo.blanco] : [...j.golpeables]);
    /** Hasta cuándo no responde cada planta, y de qué hechizos ya se avisó que los pueden enseñar. */
    const cansadas = new Map<string, number>(), avisados = new Set<Cual>();

    const numero = (): number => r.num(VARITA);
    const faros = (j: Juego): Vec3[] => (j.distancia || j.dimension ? [] : ((j.datos.faros as Vec3[] | undefined) ?? []).filter((p) => j.esBloque(p, ENCENDIDO)));
    const lejosDe = (j: Juego, p: Vec3): number => Math.hypot(p[0] + 0.5 - j.jugador.pos[0], p[1] - j.jugador.pos[1], p[2] + 0.5 - j.jugador.pos[2]);
    /** La varita que va con ese número: la común, una legendaria, o ninguna. */
    const cualEs = (num: number): Legendaria | 'comun' | undefined => (num === numero() ? 'comun' : VARITAS.find((v) => r.num(idDe(v.id)) === num)?.id);
    const tiene = (j: Juego): boolean => j.inventario.cuenta(numero()) > 0 || VARITAS.some((v) => j.inventario.cuenta(r.num(idDe(v.id))) > 0);
    const enMano = (j: Juego): boolean => { const { actual } = j.inventario; return !!cualEs(actual) && j.inventario.cuenta(actual) > 0; };
    const poder = (j: Juego) => { const v = enMano(j) ? cualEs(j.inventario.actual) : undefined; return poderDe(v === 'comun' ? undefined : v); };
    const polvo = (j: Juego, [x, y, z]: Vec3, color: Hechizo['color'], n: number): void => j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: color, lado: '#ffffff' }, n);
    const sacar = (j: Juego, q: THREE.Mesh): void => {
      j.render.objetos.remove(q);
      q.traverse((o) => { const x = o as THREE.Mesh; x.geometry.dispose(); (x.material as THREE.Material).dispose(); });
    };
    const apagarGuia = (j: Juego): void => { if (!guia) return; sacar(j, guia.malla); j.render.luces.delete(guia.luz); guia = null; };
    const callar = (j: Juego): void => { for (const q of marcas) sacar(j, q.malla); marcas = []; oye = 0; };
    /** A dónde lleva el farol: a lo que señala la brújula o, si no, a donde se reaparece. */
    const rumbo = (j: Juego): { meta: Vec3; nombre: string } => {
      const l = (j.datos.mapa as PuenteMapa | undefined)?.sigue();
      return l ? { meta: [...l.pos], nombre: l.nombre } : { meta: [...j.jugador.nacer], nombre: 'donde reaparecés' };
    };
    const apagarPlanta = (j: Juego): void => { if (!planta) return; sacar(j, planta.malla); sacar(j, planta.borde); j.render.luces.delete(planta.luz); planta = null; };
    const apagar = (j: Juego): void => { if (!sigue) return; sacar(j, sigue.malla); j.render.luces.delete(sigue.luz); sigue = null; };

    /* ---- Los hechizos: devuelven false si no hicieron nada, y entonces no gastan ---- */
    const HACER: Record<Cual, (j: Juego, grado: number, apuntado: Impacto | null) => boolean> = {
      chispa(j, g) {
        const { dano, lejos } = chispa(g), malla = brillo(0.07, hechizo('chispa').color), { ojos, mirada } = j.jugador;
        malla.position.set(...ojos);
        // Los primeros centímetros taparían la vista.
        malla.visible = false;
        j.render.objetos.add(malla);
        chispas.push({ pos: [...ojos], dir: [...mirada], queda: lejos, dano: dano + poder(j).dano, malla });
        sonar({ tono: 1100, hasta: 1900, dura: 0.12, onda: 'triangle', volumen: 0.06 });
        return true;
      },
      luz(j, g) {
        const { dura, radio } = luz(g), pos: Vec3 = [...j.jugador.ojos], malla = brillo(0.08, hechizo('luz').color), una: Luz = { pos, color: [1, 0.86, 0.55], radio };
        malla.position.set(...pos);
        j.render.objetos.add(malla);
        j.render.luces.add(una);
        sigue = { malla, luz: una, queda: dura };
        [523, 784].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
        return true;
      },
      atraer(j, g) {
        const [x, y, z] = j.jugador.pos, { lejos } = atraer(g);
        const van = [...j.caidos.lista].filter((c) => Math.hypot(c.pos[0] - x, c.pos[1] - y - 0.9, c.pos[2] - z) < lejos && j.inventario.lugar(c.num) > 0);
        if (!van.length) { j.avisar('No hay nada tirado cerca que puedas llevar.', 1800); return false; }
        for (const c of van) { c.espera = 0; c.aparte = false; polvo(j, c.pos, hechizo('atraer').color, 4); }
        atraidos = new Set(van);
        tira = TIRA;
        sonar({ tono: 300, hasta: 900, dura: 0.4, onda: 'sine', volumen: 0.08 });
        return true;
      },
      empujon(j, g) {
        const { lejos, fuerza } = empujon(g), { ojos, mirada } = j.jugador, van = adelante(j.mundo, ojos, mirada, vivos(j), lejos);
        if (!van.length) { j.avisar('No hay ningún monstruo adelante.', 1500); return false; }
        for (const { quien, dir } of van) quien.alGolpear(j, dir, { dano: 0, empuje: fuerza, congela: 0, magia: true });
        polvo(j, ojos.map((v, i) => v + mirada[i]! * 1.8) as Vec3, hechizo('empujon').color, 26);
        sonar({ tono: 240, hasta: 70, dura: 0.35, onda: 'triangle', volumen: 0.14 });
        return true;
      },
      brisa(j, g) {
        const u = j.jugador, { adelante: va, arriba } = brisa(g);
        if (u.montura || u.volando) { j.avisar('Así no te levanta la brisa.', 1500); return false; }
        if (!conBrisa) { j.avisar('La brisa vuelve cuando toques el piso.', 1500); return false; }
        conBrisa = false;
        u.empujar([Math.sin(u.yaw) * va, arriba, -Math.cos(u.yaw) * va]);
        polvo(j, [u.pos[0], u.pos[1] + 0.3, u.pos[2]], hechizo('brisa').color, 20);
        sonar({ tono: 380, hasta: 820, dura: 0.3, onda: 'sine', volumen: 0.1 });
        return true;
      },
      helada(j, g) {
        const { lejos, dura } = helada(g), { ojos, mirada } = j.jugador, van = adelante(j.mundo, ojos, mirada, vivos(j), lejos);
        if (!van.length) { j.avisar('No hay ningún monstruo adelante.', 1500); return false; }
        for (const { quien, dir } of van) { quien.alGolpear(j, dir, { dano: 0, empuje: 0, congela: dura, magia: true }); polvo(j, quien.centro(), hechizo('helada').color, 14); }
        for (const l of [1.5, 2.8, 4.2]) polvo(j, ojos.map((v, i) => v + mirada[i]! * l) as Vec3, hechizo('helada').color, 12);
        sonar({ tono: 1500, hasta: 500, dura: 0.5, onda: 'sine', volumen: 0.07 });
        return true;
      },
      puente(j, g) {
        const u = j.jugador, { largo, dura } = puente(g);
        if (u.montura || u.nadando) { j.avisar('Para tender el puente tenés que estar de pie.', 1800); return false; }
        const nuevas = hielo!.tender(camino(u.pos, u.yaw, largo), dura);
        if (!nuevas.length) { j.avisar('Ahí ya hay piso. El puente sale de tus pies hacia donde mirás, sobre el aire o el agua.', 3000); return false; }
        crujio = false;
        for (const [x, y, z] of nuevas) polvo(j, [x + 0.5, y + 1, z + 0.5], hechizo('puente').color, 3);
        [880, 1175, 1568].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.06, demora: i * 0.07 }));
        return true;
      },
      brote(j, g, a) {
        const { plantas, lejos } = brote(g), crece = (num: number) => crecen.has(num);
        if (!a) { j.avisar('Apuntá a una planta que esté creciendo.', 1800); return false; }
        const arbol = arboles.crecer(j, a.pos);
        if (arbol === false) j.avisar('No tiene lugar para crecer: despejá seis bloques para arriba.', 3000);
        if (arbol !== null) return arbol;
        const [x, y, z] = a.pos, medio: Vec3 = crece(a.num) ? a.pos : [x, y + 1, z], hay = cercanas(j.mundo, medio, lejos, crece), van = hay.filter((p) => (cansadas.get(p.join()) ?? 0) <= seg).slice(0, plantas);
        if (!van.length) { j.avisar(hay.length ? 'Esa planta ya creció con magia hace poco. Dejala descansar un minuto.' : 'Apuntá a una planta que esté creciendo.', 2200); return false; }
        for (const [k, t] of cansadas) if (t <= seg) cansadas.delete(k);
        for (const p of van) {
          j.ponerBloque(p, crecen.get(j.mundo.get(...p))!);
          cansadas.set(p.join(), seg + CANSADA);
          polvo(j, [p[0] + 0.5, p[1] + 0.5, p[2] + 0.5], hechizo('brote').color, 14);
        }
        [392, 523, 659].forEach((tono, i) => sonar({ tono, hasta: tono * 1.2, dura: 0.25, onda: 'triangle', volumen: 0.07, demora: i * 0.07 }));
        return true;
      },
      raices(j, g) {
        const { lejos, dura, ancho } = raices(g), { ojos, mirada } = j.jugador, { van, vuela } = agarrar(j.mundo, ojos, mirada, vivos(j), lejos, ancho);
        if (!van.length) { j.avisar(vuela ? 'Las raíces sólo agarran a los que caminan.' : 'Apuntale a un monstruo.', 1800); return false; }
        for (const quien of van) {
          quien.atrapar!(dura);
          const malla = raiz(), [x, y, z] = quien.centro();
          let piso = Math.floor(y);
          while (piso > y - 3 && !j.mundo.solido(Math.floor(x), piso - 1, Math.floor(z))) piso--;
          malla.position.set(x, piso, z);
          malla.scale.setScalar(Math.max(0.9, quien.radio * 1.5));
          j.render.objetos.add(malla);
          enredos.push({ malla, quien, queda: dura });
          polvo(j, [x, piso + 0.3, z], hechizo('raices').color, 16);
        }
        sonar({ tono: 110, hasta: 190, dura: 0.4, onda: 'sawtooth', volumen: 0.05 });
        return true;
      },
      sueno(j, g) {
        const { lejos, dura } = sueno(g), { ojos, mirada } = j.jugador, ven = adelante(j.mundo, ojos, mirada, vivos(j), lejos), van = ven.filter((v) => v.quien.dormir);
        if (!van.length) { j.avisar(ven.length ? 'Ése no se duerme.' : 'No hay ningún monstruo cerca, adelante.', 1800); return false; }
        for (const { quien } of van) { quien.dormir!(dura); polvo(j, quien.centro(), hechizo('sueno').color, 18); }
        polvo(j, ojos.map((v, i) => v + mirada[i]! * 2) as Vec3, hechizo('sueno').color, 20);
        [440, 370, 294].forEach((tono, i) => sonar({ tono, hasta: tono * 0.9, dura: 0.6, onda: 'sine', volumen: 0.07, demora: i * 0.18 }));
        return true;
      },
      oido(j, g) {
        const { lejos, dura } = oido(g), hay = oir(j.mundo, r, j.jugador.ojos, j.golpeables, lejos), c = hay.cofres.length, v = hay.vivos.length;
        if (!c && !v) { j.avisar('No se oye nada cerca.', 1800); return false; }
        callar(j);
        const poner = (color: string, donde: () => Vec3, quien?: Golpeable) => { const malla = marca(color); malla.position.set(...donde()); j.render.objetos.add(malla); marcas.push({ malla, donde, ...(quien ? { quien } : {}) }); };
        for (const p of hay.cofres) poner('#ffd76a', () => p);
        for (const q of hay.vivos) poner(q.hostil ? '#ff7a6a' : '#8fe0a0', () => { const [x, y, z] = q.centro(); return [x, y + q.radio + 0.4, z]; }, q);
        oye = dura;
        j.avisar(`Oís ${[...(c ? [c === 1 ? 'un cofre' : `${c} cofres`] : []), ...(v ? [v === 1 ? 'una criatura' : `${v} criaturas`] : [])].join(' y ')}.`, 3000);
        [330, 330, 494].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'sine', volumen: 0.08, demora: i * 0.16 }));
        return true;
      },
      escudo(j, g) {
        const { aguanta, dura } = escudo(g), u = j.jugador;
        amparo.poner(aguanta, dura);
        j.eventos.emitir('contadores', undefined);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; polvo(j, [u.pos[0] + Math.cos(a), u.pos[1] + 1, u.pos[2] + Math.sin(a)], hechizo('escudo').color, 3); }
        [587, 880, 1175].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.06, demora: i * 0.05 }));
        return true;
      },
      paso(j, g) {
        const u = j.jugador;
        if (u.montura) { j.avisar('Montado no se puede.', 1500); return false; }
        if (!conPaso) { j.avisar('El paso de luz vuelve cuando toques el piso.', 1500); return false; }
        const a = destino(u.pos, u.mirada, paso(g).lejos, (p) => u.cabe(j.mundo, p));
        if (!a) { j.avisar('Ahí no hay lugar para llegar.', 1500); return false; }
        polvo(j, [u.pos[0], u.pos[1] + 0.9, u.pos[2]], hechizo('paso').color, 24);
        conPaso = false;
        u.pos = a;
        u.vel = [0, 0, 0];
        polvo(j, [a[0], a[1] + 0.9, a[2]], hechizo('paso').color, 24);
        sonar({ tono: 700, hasta: 2100, dura: 0.18, onda: 'sine', volumen: 0.08 });
        return true;
      },
      fuego(j, g) {
        const { dano, radio, lejos } = fuego(g), malla = brillo(0.17, hechizo('fuego').color), { ojos, mirada } = j.jugador;
        malla.position.set(...ojos);
        malla.visible = false;
        j.render.objetos.add(malla);
        chispas.push({ pos: [...ojos], dir: [...mirada], queda: lejos, dano: dano + poder(j).dano, malla, estalla: radio });
        sonar({ tono: 160, hasta: 420, dura: 0.3, onda: 'sawtooth', volumen: 0.06 });
        return true;
      },
      fundir(j, g) {
        const { inventario: inv } = j, c = inv.casillas.find((x) => x.k > 0 && funde.has(x.num));
        if (!c) { j.avisar('No llevás mineral para fundir: hace falta hierro o cobre en bruto.', 2500); return false; }
        const de = c.num, a = funde.get(de)!, k = Math.min(fundir(g).cuantos, inv.cuentaDe(r.def(de).id), inv.lugar(a));
        if (k < 1) { j.avisar('No tenés lugar para el lingote.', 1800); return false; }
        inv.gastar(de, k);
        inv.sumar(a, k);
        polvo(j, j.jugador.ojos.map((v, i) => v + j.jugador.mirada[i]! * 0.9) as Vec3, hechizo('fundir').color, 16);
        j.avisar(`Fundiste ${k} × ${r.def(a).nombre}.`, 1800);
        sonar({ tono: 240, hasta: 90, dura: 0.5, onda: 'sawtooth', volumen: 0.05 });
        sonar({ tono: 1320, dura: 0.3, onda: 'triangle', volumen: 0.06, demora: 0.35 });
        return true;
      },
      cura(j, g) {
        if (j.salud.vida >= j.salud.max) { j.avisar('No te duele nada.', 1500); return false; }
        j.curar(cura(g).puntos);
        polvo(j, [j.jugador.pos[0], j.jugador.pos[1] + 1.2, j.jugador.pos[2]], hechizo('cura').color, 34);
        [523, 659, 880].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'sine', volumen: 0.08, demora: i * 0.1 }));
        return true;
      },
      farol(j, g) {
        const { dura, radio } = farol(g), va = rumbo(j), pos: Vec3 = [...j.jugador.ojos];
        if (Math.hypot(va.meta[0] - pos[0], va.meta[2] - pos[2]) < LLEGO) { j.avisar(`Ya estás en ${va.nombre}. Elegí otro lugar en el mapa.`, 2500); return false; }
        const malla = farolito(), una: Luz = { pos, color: [1, 0.72, 0.4], radio };
        malla.position.set(...pos);
        j.render.objetos.add(malla);
        j.render.luces.add(una);
        guia = { malla, luz: una, queda: dura, ...va };
        j.avisar(`🏮 El farol te lleva a ${va.nombre}.`, 3000);
        [392, 494, 587].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.07, demora: i * 0.12 }));
        return true;
      },
      llama(j, g) {
        const u = j.jugador, { dura, radio } = llama(g), [x, y, z] = u.pos;
        if (duelo) { j.avisar('En un duelo, no: ahí no se lastima a nadie.', 2000); return false; }
        if (!u.enSuelo || u.montura) { j.avisar('Para plantar la llama tenés que estar de pie en el piso.', 1800); return false; }
        apagarPlanta(j);
        const malla = llamarada(1.7), borde = cerco(), una: Luz = { pos: [x, y + 1.2, z], color: [1, 0.86, 0.55], radio: radio + 7 };
        malla.position.set(x, y, z);
        borde.position.set(x, y + 0.04, z);
        borde.scale.setScalar(radio);
        j.render.objetos.add(malla, borde);
        j.render.luces.add(una);
        planta = { malla, borde, luz: una, queda: dura, radio, late: 0.4 };
        polvo(j, [x, y + 1, z], hechizo('llama').color, 40);
        [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.07, demora: i * 0.08 }));
        return true;
      },
    };
    const practicar = (j: Juego, id: Cual): void => {
      if (j.creativo) return;
      const g = m.practicar(id), h = hechizo(id);
      if (!g) return;
      j.avisar(`${h.signo} ${h.nombre} ${ROMANOS[g]}: ${h.mejora}.`, 4500);
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: 0.1 + i * 0.08 }));
      j.guardar();
    };
    const lanzar = (j: Juego, a: Impacto | null): void => {
      if (!m.faros) return j.avisar('La varita no responde. Se despierta cerca de un faro encendido.', 2500);
      const h = hechizo(m.elegido);
      if (!h.sigue && !suelto) return;
      suelto = false;
      const { cuesta: gasta, grado } = poder(j), cuesta = gasta * (bandosDe(j)?.fulgor ?? 1);
      if (h.id === 'luz' && m.alcanza('luz', cuesta) && circulo.llamar(j)) return j.creativo ? undefined : m.gastar('luz', cuesta);
      // Apagar la luz no cuesta nada.
      if (h.id === 'luz' && sigue) { apagar(j); return sonar({ tono: 520, hasta: 260, dura: 0.2, onda: 'triangle', volumen: 0.06 }); }
      if (h.id === 'farol' && guia) { apagarGuia(j); return sonar({ tono: 480, hasta: 240, dura: 0.2, onda: 'triangle', volumen: 0.06 }); }
      if (!j.creativo && !m.alcanza(h.id, cuesta)) {
        sonar({ tono: 220, hasta: 160, dura: 0.12, onda: 'triangle', volumen: 0.06 });
        return j.avisar('Te falta fulgor. Vuelve solo: rápido con luz, y más rápido al lado de un faro.', 2200);
      }
      // Un encargo de la ciudad: el hechizo hace falta ahí, y no donde se apunta.
      const punto = duelo ? null : trabajosDe(j)?.hechizo(j, h.id);
      if (punto) {
        polvo(j, [punto[0] + 0.5, punto[1] + 0.8, punto[2] + 0.5], h.color, 34);
        if (!j.creativo) m.gastar(h.id, cuesta);
        return practicar(j, h.id);
      }
      if (!HACER[h.id](j, m.grado(h.id) + grado, a)) return;
      if (!duelo && !circulo.peleando) publico.mirar(j, h.id);
      if (!j.creativo) m.gastar(h.id, cuesta);
      // Lo que vuela enseña sólo cuando acierta.
      if (h.id !== 'chispa' && h.id !== 'fuego') practicar(j, h.id);
    };

    r.bloque({
      id: VARITA, nombre: 'Varita', arriba: '#ffd98a', lado: '#a98f70', detalle: 'Clic derecho lanza el hechizo elegido. Gasta fulgor, que vuelve solo con la luz',
      herramienta: { modelo: () => varita() }, enMano(j, a) { lanzar(j, a); return false; },
    });
    for (const v of VARITAS) {
      r.bloque({ id: idDe(v.id), nombre: v.nombre, arriba: v.punta, lado: v.madera, detalle: `${v.detalle}. Varita legendaria`, herramienta: { modelo: () => varita(v) }, enMano(j, a) { lanzar(j, a); return false; } });
      r.ficha({ id: `varita-${v.id}`, capitulo: 'Magia', nombre: v.nombre, objeto: idDe(v.id), detalle: `${v.detalle}.`, pista: v.pista });
    }
    r.recetaSiHay({ da: idDe('lucero'), cantidad: 1, pide: { [VARITA]: 1, [LUCERO]: 2 } });
    r.ficha({ id: 'mago-circulo', capitulo: 'Magia', nombre: 'El Mago del Círculo', detalle: 'Paró las piedras de la sabana y ya nadie le pregunta para qué. El acero lo atraviesa: sólo lo toca la magia.', pista: 'Con los cinco faros y cuatro hechizos de ciudades, hacé Luz de noche en el Círculo de Piedras.', figura: () => new Figura().objeto });
    r.lugar({ id: 'circulo-magia', lista: (j) => circulo.lugares(j) });
    r.nota({ id: 'circulo-magia', renglones: (j) => circulo.renglones(j) });
    r.bloque({ id: HIELO, nombre: 'Hielo de puente', arriba: '#a9d3e8', lado: '#9cc8de', textura: 'hielo', pisada: 'cristal', agarre: 0.3, dureza: 0.3, brillo: 0.12, colocable: false, suelta: {}, detalle: 'Se derrite solo' });
    arboles.cede = (j) => enMano(j) && m.elegido === 'brote' && m.sabe('brote');
    r.contador({ id: 'escudo-luz', etiqueta: 'de escudo', color: '#a8d8ff', valor: () => (amparo.resta ? `${amparo.resta / 2}`.replace('.', ',') : '') });
    r.ficha({ id: 'varita', capitulo: 'Magia', nombre: 'Varita', objeto: VARITA, detalle: 'Una rama con luz de faro en la punta. Cada faro encendido enseña un hechizo, y cada hechizo mejora al usarlo.', pista: 'Quedate un momento al lado de un faro encendido.' });

    /* ---- La rueda ---- */
    const elegir = (j: Juego, h: Hechizo): void => { m.elegido = h.id; j.avisar(`${h.signo} ${h.nombre}: ${h.detalle.charAt(0).toLowerCase()}${h.detalle.slice(1)}.`, 4000); };
    const rueda = (j: Juego): void => {
      if (!m.faros) return j.avisar('Todavía no sabés ningún hechizo. Dicen que los faros enseñan.', 3000);
      if (!tiene(j)) {
        if (!j.creativo && !faros(j).some((p) => lejosDe(j, p) < ENSENA)) return j.avisar('No llevás la varita. Si la perdiste, apretá esta tecla al lado de un faro encendido y te da otra.', 4500);
        j.inventario.sumar(numero(), 1);
        return j.avisar(j.creativo ? 'Ahí tenés una varita.' : 'El faro te da otra varita.', 2500);
      }
      const e = hechizo(m.elegido);
      j.hablar({
        nombre: 'Hechizos', color: LLAMA, rueda: true, oficio: `Fulgor ${j.creativo ? m.max : Math.floor(m.fulgor)} de ${m.max}`, parrafos: [`Ahora: ${e.nombre}`, ...(HECHIZOS.every((h) => !h.escuela || m.sabe(h.id)) ? [] : ['Las ciudades amigas enseñan más'])],
        // De las ciudades va sólo lo aprendido: si no, no entran.
        opciones: HECHIZOS.filter((h) => !(h.escuela || h.final) || m.sabe(h.id)).map((h, i): Dialogo['opciones'][number] => ({
          texto: m.sabe(h.id) ? `${h.nombre}\u00a0${ROMANOS[m.grado(h.id)]}` : h.nombre, signo: h.signo,
          ...(m.sabe(h.id) ? { accion: () => elegir(j, h) } : { apagada: `Faro ${i + 1}` }),
        })),
      });
    };

    /* ---- Los faros enseñan ---- */
    const ensenar = (j: Juego, cuantos: number): void => {
      const primera = !m.faros, nuevos = m.aprender(cuantos), ultimo = nuevos.at(-1);
      if (!ultimo) return;
      if (primera && !tiene(j)) j.inventario.sumar(numero(), 1);
      polvo(j, j.jugador.ojos, LLAMA, 40);
      [392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
      const tecla = j.entrada.mapa.nombre('magia');
      j.hablar({
        nombre: 'La llama', color: LLAMA,
        parrafos: [
          ...(primera ? ['La llama se inclina hacia vos, como si te reconociera. Te deja en la mano una rama seca con un pedazo de luz en la punta: es una varita.'] : ['La llama se inclina hacia vos. Ya sabe quién sos.']),
          ...nuevos.map((h) => `${h.signo} ${h.nombre}: ${h.detalle.charAt(0).toLowerCase()}${h.detalle.slice(1)}.`),
          primera ? `Con la varita en la mano, el clic derecho lanza el hechizo y ${tecla} abre la rueda para elegir otro. Gasta fulgor, que vuelve solo con la luz.` : `Ahora te entran ${m.max} de fulgor. Con ${tecla} elegís el hechizo.`,
        ],
        opciones: [{ texto: `Usar ${ultimo.nombre}`, accion: () => { m.elegido = ultimo.id; } }, ...(primera ? [] : [{ texto: 'Seguir con el de antes' }])],
      });
      j.guardar();
    };

    /* ---- Las ciudades enseñan ---- */
    /** Cómo se lleva con los Candiles: sus amigos aprenden con un corazón menos. */
    let candiles = () => 0;
    /** Los corazones que cuentan para aprender: haber terminado la historia de la ciudad vale por todos. */
    const confianza = (v: Vecino): number => (contadas.lista().includes(v.t.bioma) ? CORAZONES : v.corazones + Number(candiles() >= 2));
    const estudiar = (j: Juego, v: Vecino): void => {
      const ciudad = v.t.bioma, nuevos = m.estudiar(ciudad, confianza(v)), falta = m.proximo(ciudad), ultimo = nuevos.at(-1), color = hechizo(ultimo?.id ?? falta!.id).color, resto = falta ? falta.escuela!.corazones - confianza(v) : 0;
      const luego = falta ? `Hay ${nuevos.length ? 'otro' : 'un'} hechizo que sólo les enseñamos a los amigos. Te ${resto === 1 ? 'falta 1 corazón' : `faltan ${resto} corazones`} con nosotros.` : '';
      if (!ultimo) return j.hablar({ nombre: v.t.nombre, color, parrafos: [luego], opciones: [{ texto: 'Voy a volver' }] });
      if (!tiene(j)) j.avisar('Para usarlo te falta la varita: un faro encendido te da otra.', 4000);
      polvo(j, j.jugador.ojos, color, 40);
      [392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
      j.hablar({
        nombre: v.t.nombre, color,
        parrafos: [LECCION[ciudad]!, ...nuevos.map((h) => `${h.signo} ${h.nombre}: ${h.detalle.charAt(0).toLowerCase()}${h.detalle.slice(1)}.`), ...(luego ? [luego] : [])],
        opciones: [{ texto: `Usar ${ultimo.nombre}`, accion: () => { m.elegido = ultimo.id; } }, { texto: 'Seguir con el de antes' }],
      });
      j.guardar();
    };
    /** Una vez por hechizo, avisa que ya hay quien lo enseñe. */
    const contar = (j: Juego): void => {
      for (const v of pueblosVecinos.lista()) {
        const h = ESCUELAS[v.t.bioma] ? m.proximo(v.t.bioma) : undefined;
        if (!h || avisados.has(h.id) || confianza(v) < h.escuela!.corazones) continue;
        avisados.add(h.id);
        return j.avisar(`${h.signo} En ${v.t.nombre} ya te quieren enseñar un hechizo. Hablá con cualquiera de ahí.`, 7000);
      }
    };

    const estallar = (j: Juego, p: Vec3, dir: Vec3, dano: number, radio: number): void => {
      // Un poco antes de donde chocó: si no, la misma pared taparía todo.
      const centro = p.map((v, i) => v - dir[i]! * 0.15) as Vec3;
      const van = alcanza(centro, vivos(j), radio, (hasta) => { const d = hasta.map((v, i) => v - centro[i]!) as Vec3, l = Math.hypot(...d); return l > 0.3 && !!rayo(j.mundo, centro, d.map((v) => v / l) as Vec3, l, true); });
      for (const g of van) { const d = g.centro().map((v, i) => v - centro[i]!) as Vec3, l = Math.hypot(...d); g.alGolpear(j, l > 0.1 ? (d.map((v) => v / l) as Vec3) : dir, { dano, empuje: 0.9, congela: 0, magia: true }); }
      polvo(j, centro, hechizo('fuego').color, 40);
      polvo(j, centro, '#ffd76a', 20);
      sonar({ tono: 130, hasta: 40, dura: 0.5, onda: 'sawtooth', volumen: 0.12 });
      if (van.length) practicar(j, 'fuego');
      if (duelo) return;
      if (van.length) publico.agradecer(j, centro); else publico.asustar(j, centro, radio + 2);
    };
    const moverChispas = (j: Juego, dt: number): void => {
      chispas = chispas.filter((c) => {
        // El fuego pasa de largo a los animales y a los vecinos.
        const da = volar(c, j.mundo, dt, c.estalla ? vivos(j).filter((g) => g.hostil) : vivos(j));
        c.malla.position.set(...c.pos);
        c.malla.visible = true;
        const asusta = !da && !duelo && publico.asustar(j, c.pos, 0.8);
        if (!da && !asusta && c.queda > 0) return true;
        sacar(j, c.malla);
        if (asusta) { polvo(j, c.pos, hechizo('chispa').color, 8); return false; }
        if (c.estalla) { estallar(j, c.pos, c.dir, c.dano, c.estalla); return false; }
        polvo(j, c.pos, hechizo('chispa').color, da ? 12 : 4);
        if (da?.quien) {
          da.quien.alGolpear(j, c.dir, { dano: c.dano, empuje: 0.5, congela: 0, magia: true });
          practicar(j, 'chispa');
          if (da.quien.hostil && !duelo) publico.agradecer(j, c.pos);
        } else if (da?.celda) {
          const b = r.bloques[j.mundo.get(...da.celda)];
          if (b && PRENDE.includes(b.id) && !j.duerme(b.num)) { b.alUsar?.(j, da.celda); practicar(j, 'chispa'); } else if (cocinaDe(j)?.apurar?.(da.celda)) practicar(j, 'chispa');
        }
        return false;
      });
    };

    /* ---- Duelos amistosos ---- */
    const puedeRetar = (j: Juego, v: Vecino): boolean => m.faros > 0 && !duelo && !guardiasDe(j)?.estrellas && !!RIVALES[v.t.bioma] && ciudadesDe(j).some((c) => c.clave === claveDe(v.t));
    const retar = (j: Juego, v: Vecino): void => {
      const c = ciudadesDe(j).find((x) => x.clave === claveDe(v.t))!, n = nivelDe(social.ganados[c.cultura] ?? 0), nombre = RIVALES[c.cultura]![n], color = '#c9b8ff';
      const no = (dice: string) => j.hablar({ nombre: v.t.nombre, color, parrafos: [dice], opciones: [{ texto: 'Entiendo' }] });
      if (!tiene(j)) return no('«¿Sin varita? Volvé con una. Un faro encendido te da otra».');
      if (j.esNoche) return no('«De noche no, que la gente duerme. Vení con luz».');
      j.hablar({
        nombre, oficio: FUERZAS[n]!.titulo, color,
        parrafos: [
          ['«¿Un duelo? ¡Nunca gané ninguno! Dale, dale, dale».', '«Me dijeron que le ganaste al aprendiz. Yo no me distraigo tanto».', '«Hace mucho que nadie me pide un duelo. Mostrame qué aprendiste».'][n]!,
          `Son chispas que no lastiman. Gana quien toca primero ${TOQUES} veces. Cuando se le junta luz en la mano está por tirar: corrételo de un paso al costado. Todos tus hechizos sirven.`,
          ...(FUERZAS[n]!.escudo ? ['Tiene un escudo que le para el primer toque.'] : []),
        ],
        opciones: [{ texto: 'Otro día' }, { texto: '¡En guardia!', accion: () => empezar(j, c, n) }],
      });
    };
    const empezar = (j: Juego, c: Ciudad, n: 0 | 1 | 2): void => {
      const pos = j.jugador.montura ? null : enfrente(j.mundo, j.jugador.pos, Math.random);
      if (!pos) return j.avisar('Acá no hay lugar para un duelo. Probá en la plaza, a pie.', 3500);
      if (seVa) { seVa.duelo.cuerpo.liberar(); seVa = null; }
      const contar = () => j.eventos.emitir('contadores', undefined);
      duelo = new Duelo(j, c, n, pos, {
        chispa(q) { const malla = brillo(0.12, '#ff9ad0'); malla.position.set(...q.pos); j.render.objetos.add(malla); tiran.set(q, malla); sonar({ tono: 700, hasta: 1200, dura: 0.15, onda: 'triangle', volumen: 0.07 }); },
        borra(q) { const malla = tiran.get(q); if (malla) sacar(j, malla); tiran.delete(q); polvo(j, q.pos, '#ff9ad0', 8); },
        carga(p) { polvo(j, p, '#ff9ad0', 18); sonar({ tono: 300, hasta: 900, dura: 0.5, onda: 'sine', volumen: 0.07 }); },
        toque(p, quien, para) {
          polvo(j, p, para ? hechizo('escudo').color : quien === 'vos' ? '#ff9ad0' : LLAMA, 30);
          sonar({ tono: para ? 1200 : quien === 'vos' ? 330 : 990, hasta: quien === 'vos' ? 200 : 1300, dura: 0.25, onda: 'triangle', volumen: 0.1 });
          j.avisar(para ? 'El escudo paró el toque.' : quien === 'vos' ? 'Te tocó.' : '¡Lo tocaste!', 1200);
        },
        marcador: contar,
      }, () => { if (!amparo.resta) return false; amparo.recibir(2); return true; });
      const i = j.inventario.casillas.findIndex((x, k) => k < 9 && x.k > 0 && !!cualEs(x.num));
      if (i >= 0 && !enMano(j)) j.inventario.elegir(i);
      j.avisar(`${duelo.nombre} se pone enfrente. Tres… dos… uno…`, 2800);
      [392, 392, 392, 784].forEach((tono, k) => sonar({ tono, dura: k === 3 ? 0.5 : 0.15, onda: 'triangle', volumen: 0.08, demora: k }));
      contar();
    };
    const terminar = (j: Juego, d: Duelo, final: Final): void => {
      const { cultura, clave } = d.ciudad, v = pueblosVecinos.lista().find((x) => claveDe(x.t) === clave), hoy = social.hoy.includes(cultura), primero = final === 'gano' && (social.ganados[cultura] ?? 0) === d.nivel;
      d.cortar();
      duelo = null; seVa = { duelo: d, queda: 7 };
      j.eventos.emitir('contadores', undefined);
      if (final === 'nada') return j.avisar(`${d.nombre}: «Lo dejamos para otro día».`, 3000);
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 25, fuente: 'duelo' });
      // Se puede jugar cuanto se quiera; el cariño y la fama, una vez por día.
      if (!hoy) { social.hoy.push(cultura); v?.querer(j, final === 'gano' ? 3 : 1); }
      d.cuerpo.reaccionar(final === 'gano' ? 'asiente' : 'rie');
      if (final === 'perdio') { [440, 392, 330].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.14 })); return void (j.avisar(`${d.nombre}: «¡Buen duelo! Fijate en mi mano la próxima, ahí te aviso». Ganó ${d.suyos} a ${d.mios}.`, 5000), j.guardar()); }
      if (primero) social.ganados[cultura] = d.nivel + 1;
      if (!hoy) j.eventos.emitir('fama', { por: 'magia', puntos: 3 + d.nivel });
      if (primero) j.eventos.emitir('experiencia', { puntos: 15 * (d.nivel + 1) });
      if (primero && d.nivel === 2) j.eventos.emitir('fama', { por: 'magia', puntos: 12, unica: `duelo:${cultura}` });
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: i * 0.1 }));
      publico.festejar(j);
      j.avisar(`¡Le ganaste a ${d.nombre}, ${d.mios} a ${d.suyos}!${primero ? (d.nivel === 2 ? ` Ya no queda nadie mejor en ${v?.t.nombre ?? 'la ciudad'}.` : ` La próxima sale ${RIVALES[cultura]![d.nivel + 1]}.`) : ''}`, 6000);
      j.guardar();
    };
    const batirse = (j: Juego, dt: number): void => {
      if (duelo) {
        const era = duelo.cuenta;
        if (j.jugador.montura) duelo.final ??= 'nada';
        duelo.actualizar(dt);
        if (era > 0 && duelo.cuenta <= 0) j.avisar('¡Ya!', 1000);
        for (const [q, malla] of tiran) malla.position.set(...q.pos);
        if (duelo.final) terminar(j, duelo, duelo.final);
      }
      if (seVa) { seVa.duelo.cuerpo.actualizar(dt, 2, true); if ((seVa.queda -= dt) <= 0) { polvo(j, seVa.duelo.blanco.centro(), '#ff9ad0', 24); seVa.duelo.cuerpo.liberar(); seVa = null; } }
    };
    r.contador({ id: 'duelo', etiqueta: 'en el duelo', color: '#ff9ad0', valor: () => (duelo ? `${duelo.mios} a ${duelo.suyos}` : '') });
    r.ficha({ id: 'duelos', capitulo: 'Magia', nombre: 'Duelos amistosos', objeto: VARITA, detalle: 'Se hacen de día, en las ciudades, con chispas que no lastiman. Cada vez que ganás, la próxima sale alguien mejor.', pista: 'Con la varita ya tuya, preguntá en una ciudad quién se anima.' });

    r.sistema({
      id: 'magia',
      viaja: true,
      guardar: () => m.guardar(),
      cargar(_, d) { m = new Magia(d); cargado = true; },
      iniciar(j) {
        if (!cargado) m = new Magia();
        cargado = false;
        // Lo que se dibujaba se fue con el mundo anterior.
        chispas = []; duelo = null; seVa = null; tiran.clear(); antes = j.hora; atraidos = new Set(); sigue = null; planta = null; enredos = []; marcas = []; guia = null; oye = bosteza = 0; conPaso = true; amparo.quitar(); cansadas.clear(); tira = espera = mira = 0; suelto = conBrisa = true;
        if (j.creativo) { m.aprender(DE_FAROS.length); for (const c of Object.keys(ESCUELAS)) m.estudiar(c, CORAZONES); m.encender(); }
        j.datos.magia = { sabe: (id) => m.faros > 0 && HECHIZOS.some((h) => h.id === id && m.sabe(h.id)), apagar: (parte) => { m.fulgor *= 1 - parte; } } satisfies MagiaViva;
        candiles = () => bandosDe(j)?.nivel('magos') ?? 0;
        crecen = etapas(r);
        funde = metales(r);
        j.amparo = (dano) => {
          if (!amparo.resta) return dano;
          const pasa = amparo.recibir(dano), u = j.jugador;
          polvo(j, [u.pos[0] + u.mirada[0], u.pos[1] + 1.2, u.pos[2] + u.mirada[2]], hechizo('escudo').color, 16);
          sonar({ tono: 1200, hasta: amparo.resta ? 800 : 200, dura: 0.25, onda: 'triangle', volumen: 0.08 });
          if (!amparo.resta) j.avisar('Se rompió el escudo de luz.', 1500);
          j.eventos.emitir('contadores', undefined);
          return pasa;
        };
        // Recién acá están todos los paquetes: el que lleva las misiones también suma lo suyo.
        if (!sumada) {
          sumada = true;
          j.eventos.on('jugador:caido', () => { if (duelo) duelo.final ??= 'nada'; circulo.cortar(j); amparo.quitar(); j.eventos.emitir('contadores', undefined); });
          // Un jefe que vuelve la trae otra vez, por si se perdió.
          j.eventos.on('jefe:vencido', ({ id }) => {
            const l = DE_JEFE[id], num = l && r.num(idDe(l));
            if (!l || !num || j.inventario.cuenta(num)) return;
            const v = VARITAS.find((x) => x.id === l)!, primera = !m.varitas.has(l);
            m.varitas.add(l);
            j.inventario.sumar(num, 1);
            if (primera) j.eventos.emitir('fama', { por: 'magia', puntos: 6, unica: `varita:${l}` });
            j.avisar(`✨ Entre sus cosas había una varita legendaria: ${v.nombre}. ${v.detalle}.${m.faros ? '' : ' Se despierta cerca de un faro encendido.'}`, 9000);
          });
          const otras = pueblosVecinos.charla;
          pueblosVecinos.charla = (q, v) => [...(otras?.(q, v) ?? []), ...(m.faros && ESCUELAS[v.t.bioma] && m.proximo(v.t.bioma) ? [{ texto: '¿Me enseñan magia?', accion: () => estudiar(q, v) }] : []), ...(puedeRetar(q, v) ? [{ texto: '¿Quién se anima a un duelo?', accion: () => retar(q, v) }] : [])];
        }
        j.hechizar = () => rueda(j);
        if (typeof document !== 'undefined') panel ??= new Panel();
      },
      actualizar(j, dt) {
        const { jugador: u } = j;
        seg += dt;
        if (!j.entrada.coloca) suelto = true;
        if (u.enSuelo || u.nadando || u.montura) conBrisa = conPaso = true;
        if (j.hora < antes - 0.5) { publico.vieron.clear(); social.hoy = []; }
        antes = j.hora;
        publico.pasar(dt);
        batirse(j, dt);
        circulo.actualizar(j, dt);
        if (chispas.length) moverChispas(j, dt);
        if ((tira -= dt) > 0) for (const c of atraidos) {
          if (!j.caidos.lista.has(c)) { atraidos.delete(c); continue; }
          const d: Vec3 = [u.pos[0] - c.pos[0], u.pos[1] + 0.9 - c.pos[1], u.pos[2] - c.pos[2]], largo = Math.hypot(...d) || 1;
          c.vel = d.map((v) => (v / largo) * TRAE) as Vec3;
          c.apoyado = false;
        }
        enredos = enredos.filter((e) => {
          if ((e.queda -= dt) > 0 && (j.golpeables.has(e.quien) || duelo?.blanco === e.quien)) { e.malla.scale.y = e.malla.scale.x * Math.min(1, e.queda * 3); return true; }
          sacar(j, e.malla);
          return false;
        });
        if (sigue) {
          const { luz: l, malla } = sigue, [x, y, z] = u.ojos, k = 1 - Math.exp(-dt * 4);
          const meta: Vec3 = [x + Math.cos(u.yaw) * 0.8 + Math.sin(u.yaw) * 0.7, y + 0.35 + Math.sin(seg * 2) * 0.08, z + Math.sin(u.yaw) * 0.8 - Math.cos(u.yaw) * 0.7];
          const lejos = Math.hypot(...meta.map((v, i) => v - l.pos[i]!));
          // Al teletransportarse no la espera.
          for (let i = 0; i < 3; i++) l.pos[i]! += (meta[i]! - l.pos[i]!) * (lejos > 12 ? 1 : k);
          malla.position.set(...l.pos);
          if ((sigue.queda -= dt) <= 0) { apagar(j); j.avisar('Se apagó la luz.', 1500); }
        }
        if (amparo.pasar(dt)) { j.avisar('Se apagó el escudo de luz.', 1500); j.eventos.emitir('contadores', undefined); }
        if (marcas.length) {
          if ((oye -= dt) <= 0) callar(j);
          marcas = marcas.filter((q) => {
            if (q.quien && !j.golpeables.has(q.quien)) { sacar(j, q.malla); return false; }
            const p = q.donde(), [x, y, z] = u.ojos;
            q.malla.position.set(...p);
            q.malla.rotation.y = seg * 2;
            // Lejos se agranda, para que se siga viendo.
            q.malla.scale.setScalar(Math.max(1, Math.hypot(p[0] - x, p[1] - y, p[2] - z) / 9));
            return true;
          });
        }
        if ((bosteza -= dt) <= 0) { bosteza = 1.2; for (const g of vivos(j)) if (g.dormido) { const [x, y, z] = g.centro(); polvo(j, [x, y + g.radio + 0.5, z], hechizo('sueno').color, 3); } }
        if (planta) {
          const { malla, borde, luz: l, radio } = planta, k = Math.min(1, planta.queda), lejos = (p: Readonly<Vec3>) => Math.hypot(p[0] - l.pos[0], p[2] - l.pos[2]) + Math.max(0, Math.abs(p[1] - l.pos[1]) - 2.5);
          malla.scale.set(k, k * (1 + Math.sin(seg * 7) * 0.05), k);
          borde.scale.setScalar(radio * k);
          if ((planta.late -= dt) <= 0) {
            planta.late = LATE;
            if (lejos(u.pos) < radio && j.salud.vida < j.salud.max) { j.curar(1); polvo(j, [u.pos[0], u.pos[1] + 1, u.pos[2]], hechizo('llama').color, 8); }
            for (const q of [...j.golpeables]) {
              const p = q.centro();
              if (!q.hostil || q.radio <= 0 || lejos(p) > radio + q.radio) continue;
              const x = p[0] - l.pos[0], z = p[2] - l.pos[2], n = Math.hypot(x, z) || 1;
              q.alGolpear(j, [x / n, 0, z / n], { dano: 1, empuje: 1.2, congela: 0, magia: true });
            }
          }
          if ((planta.queda -= dt) <= 0) { apagarPlanta(j); j.avisar('Se apagó la llama.', 1500); }
        }
        if (guia) {
          const { luz: l, malla, meta } = guia, [x, y, z] = u.ojos, dx = meta[0] - x, dz = meta[2] - z, lejos = Math.hypot(dx, dz) || 1, sube = Math.max(-0.35, Math.min(0.35, (meta[1] + 1 - y) / lejos));
          const n = Math.hypot(1, sube), dir: Vec3 = [dx / lejos / n, sube / n, dz / lejos / n], pared = rayo(j.mundo, u.ojos, dir, ADELANTE, true);
          const va = Math.min(lejos, ADELANTE, pared ? Math.hypot(...pared.punto.map((v, i) => v - u.ojos[i]!)) - 0.4 : ADELANTE), k = 1 - Math.exp(-dt * 3);
          for (let i = 0; i < 3; i++) l.pos[i]! += (u.ojos[i]! + dir[i]! * Math.max(0.6, va) + (i === 1 ? Math.sin(seg * 2) * 0.1 : 0) - l.pos[i]!) * k;
          malla.position.set(...l.pos);
          if (lejos < LLEGO) { polvo(j, l.pos, hechizo('farol').color, 30); j.avisar(`Llegaste a ${guia.nombre}.`, 2500); apagarGuia(j); } else if ((guia.queda -= dt) <= 0) { apagarGuia(j); j.avisar('Se apagó el farol.', 1500); }
        }
        if ((mira -= dt) <= 0) {
          if (guia) Object.assign(guia, rumbo(j));
          mira = MIRA;
          const l = faros(j), deFaro = l.reduce((s, p) => Math.min(s, lejosDe(j, p)), Infinity), cerca = Math.min(deFaro, circulo.llama(j)), [x, y, z] = u.pos;
          const sol = !j.dimension && (!j.esNoche || poder(j).noche) && j.lluvia < 0.5 && j.mundo.cima(Math.floor(x), Math.floor(z)) < y + 0.5;
          donde = cerca < ABRIGA ? 'faro' : sol || j.mundo.luzFuerte(u.pos) ? 'luz' : 'oscuro';
          // Un momento después de encenderlo, para que se vea la luz antes que el cartel.
          espera = deFaro < ENSENA && l.length > m.faros && !u.montura ? espera + MIRA : 0;
          if (espera >= PACIENCIA) { espera = 0; ensenar(j, l.length); }
          if (m.faros && !j.creativo) contar(j);
        }
        if (m.faros) m.recargar(donde, dt);
        panel?.pintar(m, !m.faros || !enMano(j), j.entrada.mapa.nombre('magia'), j.creativo);
      },
    });
    // Haberle ganado al mago va con quien juega; la llama queda en el archipiélago donde se prendió.
    r.sistema({
      id: 'magia-circulo',
      viaja: (d, alla) => ({ ...leer(d), arde: leer(alla).arde }),
      guardar: () => circulo.g,
      cargar(_, d) { circulo.g = leer(d); circuloCargado = true; },
      iniciar(j) { if (!circuloCargado) circulo.g = sinCirculo(); circuloCargado = false; circulo.iniciar(j); },
    });
    // Los duelos ganados van con quien juega.
    r.sistema({
      id: 'magia-duelos',
      viaja: true,
      guardar: () => social,
      cargar(_, d) { const x = (d ?? {}) as Partial<Social>; social = { ganados: Object.fromEntries(Object.entries(x.ganados ?? {}).filter(([c]) => RIVALES[c]).map(([c, k]) => [c, Math.max(0, Math.min(3, Math.floor(Number(k)) || 0))])), hoy: Array.isArray(x.hoy) ? x.hoy.filter((c) => RIVALES[c]) : [] }; socialCargado = true; },
      iniciar() { if (!socialCargado) social = { ganados: {}, hoy: [] }; socialCargado = false; publico.vieron.clear(); },
    });
    // Aparte de lo que sabe quien juega: el hielo queda en el archipiélago donde se tendió.
    r.sistema({
      id: 'magia-hielo',
      guardar: () => hielo?.guardar((n) => r.def(n).id) ?? [],
      cargar(_, d) { tendido = Array.isArray(d) ? (d as Guardada[]) : []; },
      iniciar(j) {
        hielo = new Puente(j.mundo, r.num(HIELO));
        hielo.recordar(tendido, (id) => (r.existe(id) ? r.num(id) : 0));
        tendido = [];
      },
      actualizar(j, dt) {
        if (!hielo?.cuantas) return;
        const [x, y, z] = j.jugador.pos, queda = hielo.falta([Math.floor(x), Math.floor(y - 0.1), Math.floor(z)]);
        if (queda !== null && queda < CRUJE && !crujio) { crujio = true; sonar({ tono: 1900, hasta: 900, dura: 0.18, onda: 'square', volumen: 0.03 }); j.avisar('El hielo cruje: se está por derretir.', 2000); }
        for (const [a, b, c] of hielo.pasar(dt)) polvo(j, [a + 0.5, b + 0.5, c + 0.5], hechizo('puente').color, 4);
      },
    });
  },
} satisfies Paquete;
