import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { barraDeJefe } from '../estructuras/barra';
import { guardiasDe } from '../guardias/reglas';
import { Faro } from '../heroe/dibujo';
import { calleA, CIUDAD, sitiosDe, type Sitios } from '../heroe/lugares';
import { heroeDe } from '../heroe/reglas';
import type { PuenteMapa } from '../mapa';
import { poderesDe, ROLES, type Rol } from '../poderes/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { Pelea } from './pelea';
import { amanecer, frenar, FUGA, hayFuga, leer, NADIE, nuevo, OLEADAS, PAREJAS, presos, puedeRetar, RENOMBRE, RIVALES, vencer, vidaDe, type VillanosVivos } from './reglas';

type Opciones = Dialogo['opciones'];
const MONEDA = 'base:moneda', DIAMANTE = 'base:esquirla';
/** Segundos de patrulla hasta que aparece alguien, hasta volver a intentar, y lo que espera un reto sin que vayas. */
const TARDA = 35, OTRA = 90, ESPERA = 200;
/** Metros a los que te habla, a los que se da por abandonado, y a los que aparece. */
const HABLA = 8, LEJOS = 64, SALE = [13, 32] as const;
const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: i * 0.11 }));
interface Curso { rol: Rol | null; pelea: Pelea; pos: Vec3; t: number; fase: 'cita' | 'pelea' | 'pausa'; faro: Faro; charla: Interactuable; toque: Golpeable; rechazo: number }

/** Un rival por rol, que aparece cuando ya se habla de vos, y una fuga en la que vuelven todos. */
export default {
  id: 'villanos',
  requiere: ['base', 'poderes', 'heroe'],
  instalar(r) {
    let g = nuevo(), cargado = false, juego: Juego | null = null, oyendo: Juego | null = null, hora = 0, reloj = 0, espera = TARDA, curso: Curso | null = null, barra = false, aviso = false;
    const sitios = new Map<string, Sitios>();
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const ciudadDe = (j: Juego): Ciudad | undefined => (j.dimension ? undefined : ciudadesDe(j).find((c) => Math.hypot(c.centro[0] - j.jugador.pos[0], c.centro[2] - j.jugador.pos[2]) < CIUDAD));
    const cortar = (j: Juego | null): void => {
      if (barra) { barraDeJefe(null); barra = false; }
      if (!curso) return;
      curso.pelea.liberar(); j?.render.objetos.remove(curso.faro.objeto); curso.faro.liberar(); j?.interactuables.delete(curso.charla); j?.golpeables.delete(curso.toque);
      curso = null;
    };
    const titulo = (c: Curso): string => (c.rol ? RIVALES[c.rol].nombre : 'La fuga');
    const meta = () => (curso ? { id: 'villanos:reto', nombre: titulo(curso), detalle: curso.fase === 'cita' ? (curso.rol ? 'Te está esperando' : 'Se escaparon todos') : 'Pelea en curso', pos: [...curso.pos] as Vec3, signo: 'mision', color: '#e0566c' as const, propio: true } : null);

    /* ---- La cita ---- */
    const citar = (j: Juego, c: Ciudad, rol: Rol | null): boolean => {
      let s = sitios.get(c.clave);
      if (!s) sitios.set(c.clave, s = sitiosDe(j.mundo, c));
      // Un lugar con espacio: el que tenga más calle alrededor, entre varios.
      let sitio: Vec3 | null = null, mejor = 0;
      for (let i = 0; i < 8; i++) { const p = calleA(s, j.jugador.pos, ...SALE, Math.random); if (!p) break; const n = s.calles.filter((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 7 && Math.abs(q[1] - p[1]) < 2).length; if (n > mejor) { mejor = n; sitio = p; } }
      if (!sitio) return false;
      const pos: Vec3 = [sitio[0] + 0.5, sitio[1], sitio[2] + 0.5], pelea = new Pelea(j), quien = rol ? RIVALES[rol] : null;
      if (rol) pelea.sumar(rol, RIVALES[rol], vidaDe(RIVALES[rol], g.vencidos[rol]), pos); else tanda(pelea, pos);
      const centro = (): Vec3 => [pos[0], pos[1] + 1, pos[2]], nombre = quien?.nombre ?? 'La fuga', hablar = (): void => { if (curso?.fase === 'cita') encarar(j); };
      curso = { rol, pelea, pos, t: 0, fase: 'cita', rechazo: 0, faro: new Faro(quien?.color ?? '#e0566c'), charla: { radio: 0.9, nombre, rotulo: rol ? `Encarar a ${nombre}` : 'Frenar la fuga', centro, alUsar: hablar }, toque: { radio: 0.7, nombre, hostil: true, centro, alGolpear: () => empezar(j) } };
      j.render.objetos.add(curso.faro.objeto); j.interactuables.add(curso.charla); j.golpeables.add(curso.toque);
      acorde(196, 233, 185);
      j.avisar(quien ? `Alguien dejó un mensaje para vos en una pared: «${quien.nombre} estuvo acá. Y sigue.» Seguí la luz.` : '¡Se fugaron los seis! Están en la ciudad, y alguien los juntó. Seguí la luz.', 7500);
      const l = meta();
      if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true);
      return true;
    };
    const tanda = (p: Pelea, pos: Vec3): void => {
      if (g.oleada >= PAREJAS.length) { p.sumar('nadie', NADIE, vidaDe(NADIE, g.fugas), pos); return; }
      PAREJAS[g.oleada]!.forEach((rol, i) => p.sumar(rol, RIVALES[rol], vidaDe(RIVALES[rol], g.fugas, true), i ? (p.alLado(pos) ?? pos) : pos));
    };
    const encarar = (j: Juego): void => {
      const c = curso!;
      const no = { texto: 'Todavía no', accion: () => { c.rechazo = 12; } };
      if (c.rol) { const v = RIVALES[c.rol]; j.hablar({ nombre: v.nombre, color: v.color, parrafos: [v.reta, v.consejo], opciones: [{ texto: 'Acá se termina', accion: () => empezar(j) }, no] }); return; }
      const mio = poderesDe(j)?.titulo ?? 'vos';
      j.hablar({ nombre: 'La fuga', color: NADIE.color, parrafos: g.oleada ? ['Siguen ahí, y los que ya frenaste no volvieron.', 'Los otros trajes esperan tu señal.'] : ['Dos te esperan en la luz. Los otros cuatro miran desde los techos, y con ellos hay alguien de blanco, con una percha en los hombros.', `Entonces oís tela que se arrastra. Los otros cinco trajes salieron solos del ropero, y sin nadie adentro cada uno tomó la forma que quiso. El ovillo, la piedra, la vara, la armadura, el escudo, la herradura: cada uno eligió una vez, y hoy eligen de nuevo. Se paran al lado de ${mio}.`], opciones: [{ texto: '¡Todos juntos!', accion: () => empezar(j) }, no] });
    };
    const empezar = (j: Juego): void => {
      const c = curso;
      if (!c || c.fase !== 'cita') return;
      c.fase = 'pelea'; c.t = 0;
      c.faro.objeto.visible = false;
      j.interactuables.delete(c.charla); j.golpeables.delete(c.toque);
      if (!c.rol) c.pelea.llamar(ROLES.filter((q) => q !== poderesDe(j)?.rol));
      for (const v of c.pelea.villanos) v.empezar();
      acorde(262, 311, 392, 523);
      if (c.rol && !g.vencidos[c.rol]) j.avisar('Cada tanto se queda sin aire: ahí tus golpes valen más del doble.', 5500);
    };

    /* ---- Cómo termina ---- */
    const pagar = (j: Juego, p: { monedas: number; renombre: number }): void => {
      j.inventario.sumar(r.num(MONEDA), p.monedas);
      poderesDe(j)?.cargar(50);
      if (heroeDe(j)?.publica) j.eventos.emitir('fama', { por: 'heroe', puntos: p.renombre });
    };
    const ganar = (j: Juego): void => {
      const c = curso!;
      if (c.rol) {
        const v = RIVALES[c.rol], otra = g.vencidos[c.rol] > 0, p = vencer(g, c.rol), n = presos(g);
        cortar(j);
        espera = OTRA;
        pagar(j, p);
        const junta = heroeDe(j)?.sumar(p.renombre) ?? 0;
        j.eventos.emitir('experiencia', { puntos: otra ? 25 : 60 });
        acorde(523, 659, 784, 1047);
        j.avisar(`${v.nombre}: ${v.pierde} La guardia se lo lleva. Te dan ${p.monedas + junta} monedas.${!otra && n === ROLES.length ? ' Ya están los seis… todos en la misma cárcel. ¿Será buena idea?' : otra ? '' : ` Llevás ${n} de ${ROLES.length} rivales.`}`, 9000);
        if (!otra && n === ROLES.length) g.faltaFuga = FUGA;
        return listo(j);
      }
      if (g.oleada + 1 < OLEADAS) {
        g.oleada++;
        c.pelea.limpiar();
        c.fase = 'pausa'; c.t = 0;
        j.salud.curar(6);
        acorde(392, 523, 659);
        j.avisar(g.oleada === PAREJAS.length ? 'Los seis se rinden. Queda uno solo, de blanco, que se saca la percha de los hombros…' : `¡Dos menos! Vienen ${PAREJAS[g.oleada]!.map((q) => RIVALES[q].nombre).join(' y ')}.`, 4500);
        return listo(j);
      }
      const primera = !g.fugas, p = frenar(g);
      cortar(j);
      espera = OTRA;
      pagar(j, p);
      const junta = heroeDe(j)?.sumar(p.renombre) ?? 0;
      if (primera) j.inventario.sumar(r.num(DIAMANTE), 1);
      j.eventos.emitir('experiencia', { puntos: primera ? 200 : 80 });
      acorde(392, 523, 659, 784, 1047, 1319);
      j.hablar({ nombre: 'Después de la fuga', color: NADIE.color, parrafos: [NADIE.pierde, `Los otros trajes te saludan, uno por uno, y se vuelven al ropero caminando. ${primera ? 'El blanco se va con ellos. Desde hoy hay una percha vacía, y está muy bien así.' : 'El blanco pide perdón. Dice que extrañaba la compañía.'}`, `La ciudad juntó ${p.monedas + junta} monedas para vos${primera ? ', y un diamante que alguien guardaba para una ocasión' : ''}.`], opciones: [{ texto: 'A descansar' }] });
      listo(j);
    };
    const perder = (j: Juego, dice: string): void => { cortar(j); espera = OTRA; j.avisar(dice, 7000); };

    const patrullar = (j: Juego, dt: number): void => {
      const c = ciudadDe(j), p = poderesDe(j), h = heroeDe(j);
      if (!c || !p?.puesto || !p.titulo || !p.rol || !h || h.ocupado || guardiasDe(j)?.estrellas) return;
      const fuga = hayFuga(g);
      if (!fuga && !puedeRetar(g, p.rol, h.renombre)) return;
      if ((espera -= dt) > 0) return;
      espera = citar(j, c, fuga ? null : p.rol) ? OTRA : 20;
    };
    /** Lo que sabe la gente de quien te busca. */
    const preguntar = (j: Juego): void => {
      const rol = poderesDe(j)!.rol!, v = RIVALES[rol], h = heroeDe(j);
      const dice = curso ? `¡Está acá nomás! Seguí la luz.` : hayFuga(g) ? 'Dicen que en la cárcel sobran celdas. Quedate cerca, por favor.' : (h?.renombre ?? 0) < RENOMBRE ? 'Todavía nadie habla tanto de vos. Seguí ayudando y vas a ver.' : g.faltan[rol] > 0 ? `${v.nombre} está a la sombra. ${presos(g) < ROLES.length ? 'Pero con otro de tus trajes puede que te busque alguien más.' : 'Por ahora.'}` : `Sí: ${v.nombre}. ${v.cuentan} Si te quedás patrullando con ese traje, va a aparecer.`;
      if (!curso && !hayFuga(g) && puedeRetar(g, rol, h?.renombre ?? 0)) espera = Math.min(espera, 6);
      j.avisar(dice, 5500);
    };
    const otras = pueblosVecinos.charla;
    pueblosVecinos.charla = (j, v) => { const p = poderesDe(j); return [...(otras?.(j, v) ?? []), ...(!j.creativo && p?.puesto && p.titulo && p.rol && ciudadesDe(j).some((c) => c.clave === claveDe(v.t)) ? [{ texto: '¿Alguien me anda buscando?', accion: () => preguntar(j) }] as Opciones : [])]; };

    r.ficha(
      { id: 'villanos', capitulo: 'Viajes', nombre: 'Los seis rivales', objeto: 'base:pizarra', detalle: `Uno por cada traje: ${ROLES.map((q) => RIVALES[q].nombre).join(', ')}. Ninguno se parece a otro: hay uno de un metro y otro de casi cuatro. Aparecen en las ciudades si patrullás con el traje que les toca y ya tenés renombre. Avisan antes de atacar y cada tanto se quedan sin aire.`, pista: 'Cuando se habla mucho de alguien con traje, alguien más se compra uno.' },
      { id: 'villanos-nadie', capitulo: 'Viajes', nombre: 'Nadie', objeto: 'base:nubita', detalle: 'El séptimo traje, el que no eligió ninguna persona. Mide más de tres metros, de tanto colgar de la percha. Copia lo que hacen los seis rivales.', pista: 'Una cárcel con seis rivales adentro es una mala idea.' },
    );
    r.lugar({ id: 'villanos', lista: () => { const l = meta(); return l ? [l] : []; } });
    r.nota({ id: 'villanos', renglones: () => (curso ? [{ titulo: titulo(curso), detalle: curso.rol ? RIVALES[curso.rol].consejo : `tanda ${g.oleada + 1} de ${OLEADAS}`, listo: false }] : hayFuga(g) ? [{ titulo: 'Rumores de fuga', detalle: 'patrullá una ciudad con un traje', listo: false }] : []) });

    r.sistema({
      id: 'villanos',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        cortar(juego);
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j; hora = j.hora; espera = TARDA; aviso = false; sitios.clear();
        j.datos.villanos = { get ocupado() { return !!curso; } } satisfies VillanosVivos;
        if (oyendo === j) return;
        oyendo = j;
        j.eventos.on('jugador:caido', () => { if (juego !== j || !curso) return; const c = curso; if (c.fase === 'cita') return; perder(j, c.rol ? `${RIVALES[c.rol].nombre}: ${RIVALES[c.rol].burla} Se fue, y no te sacó nada. Va a volver.` : `${NADIE.burla} Los trajes te sacaron de ahí. A los que ya frenaste no hay que frenarlos de nuevo.`); });
      },
      actualizar(j, dt) {
        if (j.hora < hora - 0.5) { const antes = hayFuga(g); amanecer(g); if (!antes && hayFuga(g)) aviso = true; }
        hora = j.hora;
        if (j.creativo) { if (curso) cortar(j); return; }
        const c = curso, u = j.jugador;
        if (c) {
          c.t += dt; c.rechazo -= dt;
          c.pelea.actualizar(dt);
          const lejos = Math.hypot(c.pos[0] - u.pos[0], c.pos[1] - u.pos[1], c.pos[2] - u.pos[2]);
          if (c.fase === 'cita') {
            c.faro.actualizar(c.pos, lejos, dt);
            if (lejos < HABLA && c.rechazo <= 0 && u.enSuelo) encarar(j);
            else if (c.t > ESPERA || lejos > 130) perder(j, c.rol ? `${RIVALES[c.rol].nombre} se cansó de esperarte. Va a volver.` : 'Se escondieron. Hay que volver a buscarlos.');
          } else if (lejos > LEJOS) perder(j, c.rol ? `${RIVALES[c.rol].nombre}: ${RIVALES[c.rol].burla}` : 'Te alejaste y se escondieron. Hay que volver a buscarlos.');
          else if (c.fase === 'pausa') { if (c.t > 4) { tanda(c.pelea, c.pelea.alLado(c.pos) ?? c.pos); for (const v of c.pelea.villanos) v.empezar(); c.fase = 'pelea'; } }
          else if (c.pelea.ganada) ganar(j);
        }
        const v = curso && curso.fase === 'pelea' ? curso.pelea.villanoCerca(u.pos) : undefined;
        if (v) barraDeJefe({ nombre: v.r.nombre, parte: v.vida / v.vidaMax }); else if (barra) barraDeJefe(null);
        barra = !!v;
        if ((reloj -= dt) > 0) return;
        const paso = 0.5 - reloj; reloj = 0.5;
        if (aviso) { aviso = false; j.avisar('Se oyen rumores de fuga. Mejor patrullar alguna ciudad con el traje puesto.', 6500); }
        if (!curso) patrullar(j, paso);
      },
    });
  },
} satisfies Paquete;
