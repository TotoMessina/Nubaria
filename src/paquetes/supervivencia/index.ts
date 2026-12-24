import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, DefBloque, Golpeable, Paquete, Vec3 } from '../../motor/tipos';
import { hacha, pico } from '../herramientas/modelos';
import { buscarSitio, hondura, quien } from './aparicion';
import { ARCO, ESCUDO, FLECHA, METALES, PIEZAS, USOS } from './equipo';
import { FiguraMonstruo } from './figuras';
import { Flechas } from './flechas';
import { MINERALES, sembrar } from './minerales';
import * as M from './modelos';
import { apuntarA, Monstruo, RASGOS, type Clase } from './monstruo';

/** Cuántos a la vez al aire libre y bajo tierra, y segundos entre uno y otro. */
const AFUERA = 2, ABAJO = 3, CADA = 9, CADA_ABAJO = 12;
/** Metros a los que se lo deja de seguir, y segundos de respiro después de reaparecer. */
const SE_PIERDE = 38, RESPIRO = 20;
/** Segundos para tensar el arco del todo, lo mínimo para que salga la flecha, y velocidades. */
const TENSA = 0.9, MINIMO = 0.25, SUAVE = 13, FUERTE = 34;
/** Metros por segundo de las flechas de los esqueletos. */
const FLECHAZO = 17;
/** Puntos de experiencia de cada mineral. */
const PUNTOS: Record<string, number> = { carbon: 1, cobre: 2, hierro: 3, diamante: 5 };
const COLORES: Record<Clase, { arriba: Color; lado: Color }> = { errante: { arriba: '#7f8c6c', lado: '#4a5560' }, esqueleto: { arriba: '#d9d2bd', lado: '#a59c84' }, golem: { arriba: '#8f9194', lado: '#6a6c70' } };
const AVISOS: Record<Clase, string> = {
  errante: 'Un errante. Es lento y levanta los brazos antes de pegar: ahí conviene correrse. Le teme a las lámparas.',
  esqueleto: 'Un esqueleto con arco. Cubrite con el escudo (clic derecho) o ponete detrás de algo.',
  golem: 'Un gólem de piedra. Pega fuerte y no le teme a la luz, pero avisa: cuando levante los brazos, alejate.',
};

interface Vivo { logica: Monstruo; figura: FiguraMonstruo; blanco: Golpeable; abajo: boolean }
interface Guardado { vistos: string[] }

/** Minerales según la profundidad, armas y armaduras que se gastan, y monstruos en la oscuridad. */
export default {
  id: 'supervivencia',
  requiere: ['base', 'herramientas', 'maquinas'],
  instalar(r) {
    let vivos: Vivo[] = [], flechas: Flechas | null = null, espera = CADA, carga = 0, oyendo = false, cargado = false, vistos = new Set<string>();
    const pide = (da: DefBloque['id'], cantidad: number, cosas: Record<string, number>) => r.receta({ da, cantidad, pide: cosas });

    /* ---- Minerales ---- */
    for (const m of MINERALES) r.bloque({ id: m.id as DefBloque['id'], nombre: m.nombre, detalle: m.detalle, pisada: 'dura', arriba: m.color, textura: 'mineral', dureza: m.dureza, pide: m.pide, suelta: { [m.suelta]: 1 } });
    // Después de todo: sólo cambia piedra que haya quedado enterrada.
    r.etapa({ id: 'minerales', orden: 110, anillo: 'tambien', borde: 'tambien', generar: sembrar });

    /* ---- Herramientas y armas ---- */
    // Los paquetes de las demás van antes en el abecedario, así que ya están instalados.
    for (const [id, usos] of Object.entries(USOS)) { const h = r.existe(id) ? r.def(r.num(id)).herramienta : undefined; if (h) h.usos = usos; }
    r.bloque({ id: 'supervivencia:hacha-hierro', nombre: 'Hacha de hierro', arriba: '#c3cad0', lado: '#a98f70', detalle: 'Corta más rápido que la de piedra, y también lastima', herramienta: { pica: { blanda: 3.6, madera: 4.6 }, golpe: { dano: 2 }, usos: 320, modelo: () => hacha('#c3cad0') } });
    r.bloque({ id: 'supervivencia:pico-diamante', nombre: 'Pico de diamante', arriba: '#7fd8cc', lado: '#a98f70', detalle: 'El más rápido con la piedra, y el que más dura', herramienta: { nivel: 4, pica: { dura: 6.6, cristal: 5 }, usos: 900, modelo: () => pico('#7fd8cc') } });
    r.bloque({
      id: ARCO, nombre: 'Arco', arriba: '#8a6440', lado: '#e9e2d2', detalle: 'Mantené el clic derecho para tensarlo y soltá para tirar. Usa flechas',
      herramienta: { usos: 260, modelo: M.arco },
      // El disparo sale al soltar, más abajo.
      enMano(j) { if (!j.inventario.cuentaDe(FLECHA)) j.avisar('No te quedan flechas. Se hacen en la mesa de trabajo.', 1800); return false; },
    });
    r.bloque({ id: FLECHA, nombre: 'Flecha', arriba: '#c9a877', lado: '#85878b', colocable: false, miniatura: M.flechaChica, detalle: 'Para el arco. Casi siempre se puede volver a juntar' });
    r.bloque({ id: ESCUDO, nombre: 'Escudo', arriba: '#8a6440', lado: '#9aa3ab', colocable: false, miniatura: M.escudo, detalle: 'Puesto, frena lo que viene de adelante: clic derecho con un arma o sin nada en la mano', equipo: { lugar: 'escudo', defensa: 0, usos: 150 } });
    pide('supervivencia:hacha-hierro', 1, { 'maquinas:lingote-hierro': 3, 'base:tronco': 2 });
    pide('supervivencia:pico-diamante', 1, { 'base:esquirla': 3, 'base:tronco': 2 });
    pide(ARCO, 1, { 'base:tronco': 3, 'base:nubita': 2 });
    pide(FLECHA, 6, { 'base:tabla': 1, 'base:pizarra': 1, 'base:fronda': 1 });
    pide(ESCUDO, 1, { 'base:tabla': 6, 'base:pizarra': 2 });
    for (const m of METALES) for (const p of PIEZAS) {
      const id = `supervivencia:${p.id}-${m.id}` as const;
      r.bloque({ id, nombre: `${p.nombre} ${m.de}`, arriba: m.color, lado: m.borde, colocable: false, detalle: `Puesto, ataja el ${m.defensa[p.lugar] * 4} % de cada golpe`, miniatura: () => M.ARMADURAS[p.lugar](m.color, m.borde), equipo: { lugar: p.lugar, defensa: m.defensa[p.lugar], usos: m.usos } });
      pide(id, 1, { [m.material]: p.cuesta });
    }

    /* ---- Cuaderno ---- */
    r.ficha(
      { id: 'errante', capitulo: 'Monstruos', nombre: 'Errante', detalle: 'Camina despacio y levanta los brazos antes de pegar. Le teme a las lámparas.', pista: 'Sale de noche, y a cualquier hora bajo tierra.', figura: () => new FiguraMonstruo('errante').objeto },
      { id: 'esqueleto', capitulo: 'Monstruos', nombre: 'Esqueleto', detalle: 'Tira flechas de lejos. El escudo las frena. Deja flechas al vencerlo.', pista: 'Sale de noche, y a cualquier hora bajo tierra.', figura: () => new FiguraMonstruo('esqueleto').objeto },
      { id: 'golem', capitulo: 'Monstruos', nombre: 'Gólem de piedra', detalle: 'Aguanta mucho y pega muy fuerte, pero es lento. No le teme a la luz. Deja hierro y diamantes.', pista: 'Vive en lo más hondo de las cuevas.', figura: () => new FiguraMonstruo('golem').objeto },
      ...MINERALES.map((m) => ({ id: m.id.split(':')[1]!, capitulo: 'Minerales', nombre: m.nombre, objeto: m.suelta, detalle: `Aparece desde los ${m.desde} bloques de profundidad, y es más común cerca de los ${m.mejor}.`, pista: `Está enterrado en la piedra. ${m.detalle}.` })),
    );

    const presentar = (j: Juego, cual: string, texto: string, ms = 7000) => { if (!vistos.has(cual)) { vistos.add(cual); j.avisar(texto, ms); } };
    const polvo = (j: Juego, a: Monstruo, n: number) => { const [x, y, z] = a.centro; j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], COLORES[a.clase], n); };

    /* ---- Monstruos ---- */
    const sacar = (j: Juego, v: Vivo) => { j.render.objetos.remove(v.figura.objeto); v.figura.liberar(); j.golpeables.delete(v.blanco); };
    const dejar = (j: Juego, c: Clase, pos: Vec3) => {
      const al = (id: string, k: number, chance = 1) => { if (k > 0 && r.existe(id) && Math.random() < chance) j.caidos.soltar(r.num(id), k, pos, [(Math.random() - 0.5) * 2, 3, (Math.random() - 0.5) * 2]); }, hasta = (n: number) => 1 + Math.floor(Math.random() * n);
      if (c === 'errante') { al('maquinas:carbon', hasta(2), 0.6); al('maquinas:lingote-hierro', 1, 0.12); al('base:esquirla', 1, 0.15); }
      else if (c === 'esqueleto') { al(FLECHA, hasta(4)); al('base:esquirla', 1, 0.2); }
      else { al('maquinas:hierro', 1 + hasta(3)); al('base:esquirla', hasta(3)); }
    };
    const nacer = (j: Juego, clase: Clase, pos: Vec3, abajo: boolean) => {
      const a = new Monstruo(clase, pos), figura = new FiguraMonstruo(clase);
      const v: Vivo = { logica: a, figura, abajo, blanco: {
        nombre: RASGOS[clase].nombre, radio: clase === 'golem' ? 0.85 : 0.62, hostil: true, centro: () => a.centro,
        alGolpear(juego, d, g) {
          if (!a.vida || a.seVa) return;
          a.golpear(g.dano, d, g.empuje, g.congela);
          polvo(juego, a, a.vida ? 7 : 28);
          sonar({ tono: clase === 'golem' ? 150 : 330, hasta: 110, dura: 0.12, onda: 'square', volumen: 0.05 });
          if (a.vida) return;
          sonar({ tono: clase === 'golem' ? 120 : 260, hasta: 45, dura: 0.6, onda: 'sawtooth', volumen: 0.06 });
          dejar(juego, clase, a.centro);
          juego.eventos.emitir('criatura:vencida', { tipo: clase });
        },
      } };
      figura.objeto.position.set(...a.cuerpo.pos);
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(v.blanco);
      vivos.push(v);
    };
    const aparecer = (j: Juego) => {
      const { pos } = j.jugador, celda = pos.map(Math.floor) as Vec3, adentro = hondura(j.mundo, ...celda) > 0, noche = j.esNoche && !j.nocheEnCalma;
      const tope = adentro ? ABAJO : AFUERA + Math.min(3, j.distancia);
      espera = (adentro ? CADA_ABAJO : CADA) * (0.7 + Math.random() * 0.6);
      if ((!adentro && !noche) || vivos.filter((v) => v.abajo === adentro).length >= tope) return;
      const sitio = buscarSitio(j.mundo, r, pos, noche);
      if (!sitio || (sitio.hondo > 0) !== adentro) return;
      let clase = quien(sitio.hondo);
      // De a un gólem por vez alcanza.
      if (clase === 'golem' && vivos.some((v) => v.logica.clase === 'golem')) clase = 'errante';
      nacer(j, clase, sitio.pos, adentro);
    };
    const mover = (j: Juego, v: Vivo, aSalvo: boolean, dt: number): boolean => {
      const { logica: a, figura } = v, { pos } = j.jugador, p = a.cuerpo.pos, lejos = Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]);
      if (!a.vida || p[1] < 0 || (a.seVa && !a.presencia)) return false;
      if (lejos > SE_PIERDE || (!v.abajo && (!j.esNoche || j.nocheEnCalma))) a.seVa = true;
      const s = a.actualizar(j.mundo, { pos, aSalvo }, dt), { nombre, dano } = RASGOS[a.clase];
      figura.actualizar(a, dt);
      if (s === 'nota') {
        presentar(j, a.clase, AVISOS[a.clase]);
        sonar(a.clase === 'esqueleto' ? { tono: 900, hasta: 700, dura: 0.12, onda: 'square', volumen: 0.03 } : { tono: a.clase === 'golem' ? 70 : 130, hasta: a.clase === 'golem' ? 50 : 85, dura: 0.8, onda: 'sawtooth', volumen: 0.06 });
      } else if (s === 'avisa') sonar(a.clase === 'esqueleto' ? { tono: 200, hasta: 420, dura: 0.8, onda: 'triangle', volumen: 0.05 } : { tono: 110, hasta: 210, dura: 0.45, onda: 'sawtooth', volumen: 0.05 });
      else if (s === 'golpea') {
        const k = a.clase === 'golem' ? 9 : 5, { rumbo } = a.cuerpo;
        if (a.clase === 'golem') { j.render.particulas.estallar([p[0] + Math.sin(rumbo) - 0.5, p[1], p[2] + Math.cos(rumbo) - 0.5], COLORES.golem, 18); sonar({ tono: 90, hasta: 35, dura: 0.4, onda: 'triangle', volumen: 0.16 }); }
        j.herir(dano, `Te venció un ${nombre.toLowerCase()}.`, { empuje: [Math.sin(rumbo) * k, 3.2, Math.cos(rumbo) * k] });
      } else if (s === 'dispara' && flechas) {
        const o: Vec3 = [a.centro[0], p[1] + 1.35, a.centro[2]], error = () => (Math.random() - 0.5) * 0.7;
        flechas.disparar(o, apuntarA(o, [pos[0] + error(), pos[1] + 1 + error() * 0.5, pos[2] + error()], FLECHAZO), dano, false);
        sonar({ tono: 480, hasta: 190, dura: 0.12, onda: 'triangle', volumen: 0.07 });
      }
      return true;
    };

    /* ---- Arco ---- */
    const tensar = (j: Juego, dt: number) => {
      const { inventario: inv, entrada, jugador } = j, num = r.num(ARCO), lleva = inv.actual === num && inv.cuenta(num) > 0;
      if (lleva && entrada.coloca && !j.aQuien && inv.cuentaDe(FLECHA) > 0) { carga = Math.min(1, carga + dt / TENSA); j.picado = carga; return; }
      const fuerza = carga;
      carga = 0;
      if (!lleva || fuerza < MINIMO || !flechas || !inv.gastar(r.num(FLECHA))) return;
      const [x, y, z] = jugador.ojos, d = jugador.mirada, v = SUAVE + (FUERTE - SUAVE) * fuerza;
      flechas.disparar([x + d[0] * 0.4, y - 0.08 + d[1] * 0.4, z + d[2] * 0.4], [d[0] * v, d[1] * v, d[2] * v], fuerza < 0.55 ? 1 : fuerza < 1 ? 2 : 3, true);
      sonar({ tono: 300 + fuerza * 320, hasta: 150, dura: 0.13, onda: 'triangle', volumen: 0.1 });
      j.desgastar(num);
    };

    r.sistema({
      id: 'supervivencia',
      viaja: true,
      guardar: (): Guardado => ({ vistos: [...vistos] }),
      cargar(_, d) { vistos = new Set((d as Guardado).vistos); cargado = true; },
      iniciar(j) {
        if (!cargado) vistos = new Set();
        cargado = false;
        vivos = []; espera = RESPIRO; carga = 0;
        flechas = new Flechas(j, r.num(FLECHA));
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => { for (const v of vivos) v.logica.seVa = true; flechas?.lista.splice(0); espera = RESPIRO; });
        j.eventos.on('bloque:romper', ({ bloque, perdido }) => {
          const puntos = !perdido && bloque.id.startsWith('supervivencia:mineral-') ? PUNTOS[bloque.id.slice(22)] : 0;
          if (puntos) j.eventos.emitir('experiencia', { puntos });
          if (j.herramienta?.usos && !j.creativo) presentar(j, 'desgaste', 'Las herramientas se gastan con el uso. La barrita de abajo muestra cuánto les queda; podés hacer otra de repuesto.');
        });
      },
      actualizar(j, dt) {
        tensar(j, dt);
        flechas?.actualizar(j, dt);
        if ((espera -= dt) <= 0) aparecer(j);
        if (!vivos.length) return;
        const aSalvo = !!j.mundo.luzFuerte(j.jugador.pos);
        vivos = vivos.filter((v) => { if (mover(j, v, aSalvo, dt)) return true; sacar(j, v); return false; });
      },
    });
  },
} satisfies Paquete;
