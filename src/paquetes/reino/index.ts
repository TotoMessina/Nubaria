import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { Andante } from '../criaturas/andante';
import { Ciervo, junto } from '../criaturas/ciervo';
import { feudoDe } from '../feudo/reglas';
import { Guardia } from '../guardias/guardia';
import { guardiasDe, libre } from '../guardias/reglas';
import { rumboFrente } from '../muebles/rumbos';
import { lugaresPara } from '../plaza/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { FALTAS } from '../pueblo/registro';
import { FLECHA } from '../supervivencia/equipo';
import { Tarjeta } from '../trabajos/dibujo';
import { claveDe } from '../vecindad/trazado';
import { pueblosVecinos } from '../vecindad/extension';
import { CABALLO, FiguraCaballo } from './caballo';
import { asedioDe } from '../asedio/reglas';
import { corteDe } from '../corte/reglas';
import { mirar, puestos, type Vista } from './castillo';
import { EscenaEspada, EscenaJusta, EscenaTiro } from './escena';
import * as M from './modelos';
import { ALZA, BLANCOS, BLASONES, blason, cobrar, consejo, type Disciplina, DISCIPLINAS, GUARDIAS, type Guardado, JUNTA, leer, listo, nivelDe, NIVELES, NOMBRE, nuevo, PAGA, PASADAS, type Parte, PARTES, pruebas, punteria, puntuar, type Rango, RANGOS, type ReinoVivo, RIVALES, TIRO, TOQUES, TRIBUTO } from './reglas';
import { Combate, dondeLiza, type Encuentro, Justa, rincon, Tiro } from './torneo';

const MONEDA = 'base:moneda', ARCO = 'supervivencia:arco', ORO = '#e0b354', ROJO = '#b23a34';
export const TRONO = 'reino:trono', PENDON = 'reino:pendon', SILBATO = 'reino:silbato';
/** Metros a los que aparece el heraldo, y a los que se ve la guardia del castillo. */
const SE_VE = 60, CERCA = 48;
/** Segundos entre una mirada al castillo y otra. */
const REVISA = 6;
/** Guardias del castillo: metros a los que cuidan, a los que pegan, segundos entre golpes, daño, y lo que corren. */
const CUIDA = 14, PEGA = 2.4, CADA = 1.2, DANO = 2, CORRE = 4.2;
type Opcion = Dialogo['opciones'][number];
interface Castillo { trono: Vec3 | null; caja: number; mejor: number }
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: i * 0.11 }));

/** El reino: rangos, torneos, un caballo y un castillo hecho con bloques. */
export default {
  id: 'reino',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), c: Castillo = { trono: null, caja: 0, mejor: 0 }, cargado = false, conCastillo = false, sumada = false, antes = 0;
    const conEscudo = (j: Juego) => j.inventario.escudo > 0;
    const festejar = (j: Juego, p: Readonly<Vec3>) => { j.render.particulas.estallar([p[0], p[1] + 1.4, p[2]], { arriba: ORO, lado: blason(g.blason).a }, 50); acorde(392, 523, 659, 784, 1047); };
    const cambio = (j: Juego) => j.eventos.emitir('contadores', undefined);

    /* ---- El caballo ---- */
    let caballo: { c: Ciervo; figura: FiguraCaballo; charla: Interactuable } | null = null;
    const ponerCaballo = (j: Juego, pos: Vec3, quieto = false): void => {
      if (!caballo) {
        const x = new Ciervo(pos, CABALLO), figura = new FiguraCaballo(3, g.blason);
        const charla: Interactuable = {
          radio: 1, nombre: 'Tu caballo', centro: () => x.centro,
          get rotulo() { return x.montado ? '' : j.jugador.agachado ? (x.quieto ? 'Pedirle que te siga' : 'Pedirle que espere') : 'Montar'; },
          alUsar(q) {
            if (x.montado) return;
            if (q.jugador.agachado) { x.quieto = !x.quieto; return q.avisar(x.quieto ? 'Te espera acá.' : 'Te sigue.', 1500); }
            if (q.jugador.montura) return;
            if (!x.montar(q.mundo, q.jugador)) return q.avisar('Acá no hay lugar para montar.', 1800);
            q.interactuables.delete(charla);
          },
        };
        caballo = { c: x, figura, charla };
        j.render.objetos.add(figura.objeto);
        j.interactuables.add(charla);
      } else { caballo.c.cuerpo.pos.splice(0, 3, ...pos); caballo.c.cuerpo.vel = [0, 0, 0]; }
      caballo.c.quieto = quieto;
    };
    const silbar = (j: Juego): void => {
      sonar({ tono: 1300, hasta: 2100, dura: 0.18, volumen: 0.07 });
      sonar({ tono: 2100, hasta: 1500, dura: 0.3, volumen: 0.07, demora: 0.2 });
      if (g.rango < 2) return j.avisar('Silba lindo, pero todavía no viene nadie. La Corona da un caballo a sus caballeros.', 3500);
      if (j.jugador.montura) return;
      const p = junto(j.mundo, j.jugador.pos, 2, 5, 0.35, CABALLO.jinete, 3);
      if (!p) return j.avisar('Acá no hay lugar para tu caballo.', 2000);
      ponerCaballo(j, p);
      j.render.particulas.estallar([p[0], p[1] + 0.4, p[2]], { arriba: '#e6dccb', lado: '#bfae93' }, 24);
    };
    const andar = (j: Juego, dt: number): void => {
      if (!caballo) return;
      const { c: x, figura, charla } = caballo, v = x.cuerpo.vel;
      if (x.montado && (x.pideBajar || j.jugador.montura !== x)) { x.bajar(j.mundo, j.jugador); j.interactuables.add(charla); }
      if (!x.montado) x.seguir(j.mundo, j.jugador.pos, j.jugador.enSuelo && !j.jugador.montura, dt);
      figura.mover(x.cuerpo.pos, x.cuerpo.rumbo, Math.hypot(v[0], v[2]), dt, !x.montado && x.animo === 'pasta');
    };
    r.bloque({ id: SILBATO, nombre: 'Silbato de caballería', arriba: '#efe6d0', lado: ROJO, monton: 1, utensilio: true, miniatura: M.silbato, detalle: 'Clic derecho: tu caballo viene desde donde esté', enMano: (j) => { silbar(j); return false; } });
    // Por si se pierde.
    r.recetaSiHay({ da: SILBATO, cantidad: 1, pide: { 'base:tronco': 1, 'maquinas:lingote-cobre': 1 } });

    /* ---- Rangos ---- */
    const elegirColores = (j: Juego, luego: () => void): void => j.hablar({
      nombre: 'Tus colores', color: blason(g.blason).a, parrafos: ['Van en tu caballo, en tu lanza de torneo y en los pendones que pongas. Se pueden cambiar cuando quieras.'],
      opciones: BLASONES.map((b, i) => ({ texto: b.nombre, accion: () => { g.blason = i; caballo?.figura.vestir(i); luego(); } })),
    });
    const ascender = (j: Juego): void => {
      if (!listo(pruebas(g, conEscudo(j)))) return;
      g.rango = (g.rango + 1) as Rango;
      const { nombre, trae } = RANGOS[g.rango];
      const dar = (id: string, n = 1) => { if (r.existe(id)) j.inventario.sumar(r.num(id), n); };
      if (g.rango === 1) dar('herreria:lanza');
      if (g.rango === 2) { dar(SILBATO); const p = junto(j.mundo, j.jugador.pos, 2, 5, 0.35, CABALLO.jinete, 3); if (p) ponerCaballo(j, p); }
      if (g.rango === 3) { dar(PENDON, 4); dar(MONEDA, 60); }
      j.eventos.emitir('fama', { por: 'torneo', puntos: 10 * g.rango, unica: `rango:${g.rango}` });
      j.eventos.emitir('experiencia', { puntos: 25 * g.rango });
      j.eventos.emitir('hazana', { id: `reino:rango-${g.rango}` });
      festejar(j, j.jugador.pos);
      const fin = () => { j.avisar(`Ahora sos: ${nombre.toLowerCase()}. ${trae}.`, 8000); cambio(j); j.guardar(); };
      if (g.rango === 1) elegirColores(j, fin); else fin();
    };

    /* ---- El heraldo ---- */
    let heraldo: { ciudad: Ciudad; cuerpo: Guardia; charla: Interactuable } | null = null, busca = 0;
    const sacarHeraldo = (j: Juego): void => { if (!heraldo) return; heraldo.cuerpo.liberar(); j.interactuables.delete(heraldo.charla); heraldo = null; };
    const DICE: readonly string[] = ['«¡Oíd, oíd! …Perdón, es la costumbre. ¿Venís por los torneos?»', '«¡Escudero! La reina Aldara preguntó por vos. Bueno, preguntó por todos, pero vos estabas en la lista.»', '«¡Mi buen caballero! ¿Y ese caballo? ¿Come bien? Me preocupan más los caballos que los caballeros.»', '«¡Señor de tierras! ¿Tengo que hacer una reverencia? Ya la hice. No me vio nadie.»'];
    const hablarHeraldo = (j: Juego, ciudad: Ciudad): void => {
      const l = pruebas(g, conEscudo(j)), sigue = RANGOS[g.rango + 1], hechas = l.filter((p) => p.hay >= p.de).length;
      j.hablar({
        nombre: 'Heraldo de la Corona', oficio: `Sos ${RANGOS[g.rango].nombre.toLowerCase()}`, color: ORO,
        parrafos: [DICE[g.rango]!, ...(sigue ? [`Para ser ${sigue.nombre.toLowerCase()}:`, ...l.map((p) => `${p.hay >= p.de ? '✔' : '○'} ${p.texto}${p.de > 1 ? `: ${Math.min(p.hay, p.de)} de ${p.de}` : ''}`), `${sigue.trae}.`] : ['No hay rango más alto. Salvo reina, y ese puesto está ocupado.'])],
        ...(sigue ? { avance: { texto: `${hechas} de ${l.length}`, parte: hechas / l.length } } : {}),
        opciones: [
          { texto: 'Hasta luego' },
          ...(listo(l) ? [{ texto: `¡Jurar como ${sigue!.nombre.toLowerCase()}!`, ...((bandosDe(j)?.nivel('corona') ?? 0) < 0 ? { apagada: 'La reina oyó cosas de vos. Primero hacé las paces con la Corona' } : {}), accion: () => ascender(j) }] : []),
          ...(bandosDe(j)?.charla('corona', ciudad.clave, heraldo ? heraldo.cuerpo.pos.map(Math.floor) as Vec3 : ciudad.centro, () => hablarHeraldo(j, ciudad)) ?? []),
          ...DISCIPLINAS.map((d): Opcion => ({ texto: NOMBRE[d], accion: () => anotarse(j, ciudad, d), ...(d === 'justa' && g.rango < 1 ? { apagada: 'Las justas son para escuderos' } : {}) })),
          ...(g.rango ? [{ texto: 'Cambiar mis colores', accion: () => elegirColores(j, () => { cambio(j); j.guardar(); }) }] : []),
        ],
      });
    };
    const llamarHeraldo = (j: Juego, dt: number): void => {
      if (heraldo) {
        heraldo.cuerpo.actualizar(dt, 0, true);
        if (j.esNoche || plano(heraldo.ciudad.centro, j.jugador.pos) > SE_VE + 12) sacarHeraldo(j);
        return;
      }
      if (j.esNoche || (busca -= dt) > 0) return;
      busca = 2;
      const ciudad = ciudadesDe(j).find((x) => plano(x.centro, j.jugador.pos) < SE_VE);
      // Los primeros lugares son de los puestos del mercado y de la fiesta.
      const p = ciudad && lugaresPara(j.mundo, ciudad.centro, ciudad.puertas, 9).at(-1);
      if (!ciudad || !p) return;
      const rol = CULTURAS[ciudad.cultura]!.roles.find((x) => !x.nino && !x.vela), cuerpo = new Guardia(j, ciudad, 907, [p[0] + 0.5, p[1], p[2] + 0.5], rol);
      cuerpo.mirar(ciudad.centro);
      const charla: Interactuable = { radio: 0.7, rotulo: 'Hablar con el heraldo', nombre: 'Heraldo de la Corona', centro: () => [cuerpo.pos[0], cuerpo.pos[1] + 1, cuerpo.pos[2]], alUsar: (q) => { cuerpo.mirar(q.jugador.pos); hablarHeraldo(q, ciudad); } };
      j.interactuables.add(charla);
      heraldo = { ciudad, cuerpo, charla };
    };

    /* ---- Torneos ---- */
    type Vivo = { e: Tiro; v: EscenaTiro } | { e: Combate; v: EscenaEspada } | { e: Justa; v: EscenaJusta };
    let vivo: Vivo | null = null, tarjeta: Tarjeta | null = null;
    const REGLAS: Readonly<Record<Disciplina, (n: 0 | 1 | 2) => string>> = {
      arco: (n) => `Van a salir ${BLANCOS} blancos, de a uno, colgados de globos. Hay que acertarles a ${TIRO[n]!.acertar}. Sirven el arco y la ballesta, y las flechas las pone la Corona.`,
      espada: () => `Gana quien toca primero ${TOQUES} veces. Cuando levante la espada, cubrite con el escudo o andate para atrás: si lo frenás, queda abierto un momento. Nadie se lastima.`,
      justa: () => `Son tres pasadas a caballo. Apuntá al escudo del rival con la mira hasta que se crucen: de lleno son 2 puntos, si roza, 1. Con clic derecho te cubrís, pero sólo aguanta ${String(ALZA).replace('.', ',')} segundos: levantalo justo antes del choque. Las lanzas están despuntadas. El caballo lo prestan.`,
    };
    const anotarse = (j: Juego, ciudad: Ciudad, d: Disciplina): void => {
      const n = nivelDe(g.ganados[d]), no = (dice: string) => j.hablar({ nombre: 'Heraldo de la Corona', color: ORO, parrafos: [dice], opciones: [{ texto: 'Entiendo' }] });
      if (j.esNoche) return no('«De noche no se ve ni al caballo. Vení con luz.»');
      if (guardiasDe(j)?.estrellas) return no('«Primero arreglá lo tuyo con la guardia. Yo no vi nada, pero ellos sí.»');
      if (d === 'arco' && !j.inventario.casillas.some((x) => x.num && x.k && (r.def(x.num).id === ARCO || r.def(x.num).id.startsWith('herreria:ballesta')))) return no('«¿Y el arco? Con las manos no llega. Se hace en la mesa de trabajo.»');
      j.hablar({
        nombre: NOMBRE[d], oficio: `Rival: ${RIVALES[d][n]}`, color: ORO,
        parrafos: [REGLAS[d](n), g.hoy.includes(d) ? 'Hoy ya cobraste este premio: se juega por gusto.' : `Quien gana se lleva ${monedas(PAGA[n]!)}.`, g.ganados[d] ? `Rivales vencidos: ${g.ganados[d]} de 3.` : ''].filter(Boolean),
        opciones: [{ texto: 'Otro día' }, { texto: '¡Vamos!', accion: () => empezar(j, ciudad, d) }],
      });
    };
    const empezar = (j: Juego, ciudad: Ciudad, d: Disciplina): void => {
      if (vivo || j.jugador.montura) return void (j.jugador.montura && j.avisar('Primero bajate.', 1800));
      const n = nivelDe(g.ganados[d]);
      if (d === 'arco') {
        if (r.existe(FLECHA)) j.inventario.sumar(r.num(FLECHA), BLANCOS);
        const v = new EscenaTiro(j, g.blason);
        vivo = { e: new Tiro(j, n, v), v };
      } else if (d === 'espada') {
        const p = rincon(j.mundo, j.jugador.pos, Math.random) ?? (heraldo && rincon(j.mundo, heraldo.cuerpo.pos, Math.random));
        if (!p) return j.avisar('Acá no hay lugar para pelear. Probá en otra ciudad.', 3500);
        const v = new EscenaEspada(j, n);
        vivo = { e: new Combate(j, ciudad, n, p, v), v };
        j.soloCubre = true;
      } else {
        const liza = dondeLiza(j.mundo, ciudad.centro, M.LARGO, M.ANCHO), v = new EscenaJusta(j, { liza, nivel: n }, g.blason);
        g.vuelta = [...j.jugador.pos];
        vivo = { e: new Justa(j, ciudad, n, liza, v), v };
      }
      j.avisar(`${NOMBRE[d]}, contra ${RIVALES[d][n]}. ¡Suerte!`, 3000);
      acorde(392, 392, 523);
    };
    const quitar = (j: Juego): void => {
      if (!vivo) return;
      vivo.e.cerrar(); vivo.v.liberar(); vivo = null; j.soloCubre = false;
      if (g.vuelta) { j.jugador.pos = [...g.vuelta]; j.jugador.vel = [0, 0, 0]; j.jugador.pitch = 0; delete g.vuelta; }
      cambio(j);
    };
    const terminar = (j: Juego, e: Encuentro): void => {
      const { clase: d, nivel: n, final } = e, cuenta = e.marcador();
      quitar(j);
      if (final === 'nada') return j.avisar('El torneo queda para otro momento.', 2500);
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 25, fuente: 'torneo' });
      if (final === 'perdio') { acorde(440, 392, 330); j.avisar(`${d === 'arco' ? 'No alcanzó' : `Ganó ${RIVALES[d][n]}`}: ${cuenta}. Podés probar otra vez cuando quieras.`, 5000); return j.guardar(); }
      const primera = g.ganados[d] === n, paga = !g.hoy.includes(d);
      if (primera) g.ganados[d] = n + 1;
      if (paga) { g.hoy.push(d); j.inventario.sumar(r.num(MONEDA), PAGA[n]!); j.eventos.emitir('fama', { por: 'torneo', puntos: 3 + n }); }
      if (primera) j.eventos.emitir('experiencia', { puntos: 12 * (n + 1) });
      if (primera && n === 2) j.eventos.emitir('fama', { por: 'torneo', puntos: 12, unica: `torneo:${d}` });
      j.eventos.emitir('logro', { que: 'torneo', cosa: d });
      festejar(j, j.jugador.pos);
      const asciende = listo(pruebas(g, conEscudo(j)));
      j.avisar(`¡Ganaste! ${cuenta}.${paga ? ` Te llevás ${monedas(PAGA[n]!)}.` : ''}${primera && n < 2 ? ` La próxima sale ${RIVALES[d][n + 1]}.` : ''}${asciende ? ' El heraldo tiene algo para decirte.' : ''}`, 7000);
      j.guardar();
    };
    const competir = (j: Juego, dt: number): void => {
      if (vivo) {
        const { e } = vivo, era = e instanceof Justa ? 0 : e.cuenta;
        if (!(e instanceof Justa) && j.jugador.montura) e.final ??= 'nada';
        if (e instanceof Justa && j.jugador.montura !== e) e.final ??= 'nada';
        if (!e.final) e.actualizar(dt);
        if (e instanceof Combate && era > 0 && e.cuenta <= 0) j.avisar('¡Ya!', 1000);
        if (e.final) terminar(j, e);
        else if (e instanceof Combate) (vivo.v as EscenaEspada).actualizar(e, dt);
        else if (e instanceof Justa) (vivo.v as EscenaJusta).actualizar(e, dt);
        else (vivo.v as EscenaTiro).actualizar(e as Tiro);
      }
      if (typeof document === 'undefined' || (!vivo && !tarjeta)) return;
      const e = vivo?.e, carga = e instanceof Justa && e.fase === 'carga' && e.falta > 0 ? e : null;
      (tarjeta ??= new Tarjeta()).pintar(e ? {
        titulo: carga ? 'Apuntá al escudo' : e instanceof Justa ? `${e.pasada < PASADAS ? `Pasada ${e.pasada + 1} de ${PASADAS}` : 'Desempate'}. ${RIVALES.justa[e.nivel]}` : e instanceof Tiro ? `${NOMBRE.arco}. Quedan ${BLANCOS - e.van}` : e instanceof Combate && e.pose === 'avisa' ? '¡Cubrite!' : e instanceof Combate && e.pose === 'abierto' ? '¡Ahora, pegale!' : `${NOMBRE[e.clase]}. ${RIVALES[e.clase][e.nivel]}`,
        grande: carga ? ['Desviada', 'Casi', '¡Firme!'][punteria(carga.error(j.jugador))]! : e.marcador(),
        parte: e instanceof Justa ? Math.min(1, e.s / 20) : e instanceof Tiro ? e.aciertos / TIRO[e.nivel]!.acertar : e.mios / TOQUES,
        apura: e instanceof Combate ? e.pose === 'avisa' : !!carga && carga.falta < 12,
      } : null);
    };

    /* ---- El castillo ---- */
    let vista: Vista | null = null, revisa = 0, custodia: { cuerpo: Guardia; puesto: Vec3; espera: number; piensa: number }[] = [];
    const pendones = BLASONES.map((_, i): `${string}:${string}` => (i ? `${PENDON}-${i}` : PENDON));
    const numPendones = () => new Set(pendones.map((id) => r.num(id)));
    const nivel = () => (vista && !vista.casa.falta ? puntuar(vista.medidas).nivel : 0);
    const soltarGuardia = () => { for (const x of custodia) x.cuerpo.liberar(); custodia = []; };
    const revisar = (j: Juego): void => {
      revisa = REVISA;
      if (!c.trono) return void (vista = null);
      if (!j.esBloque(c.trono, TRONO)) { c.trono = null; vista = null; soltarGuardia(); return; }
      vista = mirar(j.mundo, r, c.trono, { trono: r.num(TRONO), puerta: r.existe('pueblo:puerta') ? r.num('pueblo:puerta') : -1, pendones: numPendones() });
      const n = nivel();
      if (n <= c.mejor || j.creativo) return;
      c.mejor = n; g.castillo = Math.max(g.castillo, n);
      festejar(j, c.trono);
      j.eventos.emitir('experiencia', { puntos: 25 * n });
      j.eventos.emitir('fama', { por: 'casa', puntos: 6 * n, unica: `castillo:${n}` });
      j.eventos.emitir('hazana', { id: `reino:castillo-${n}` });
      j.avisar(`¡Lo que construiste ya es un ${NIVELES[n]!.nombre.toLowerCase()}!${g.rango < 3 ? (n >= 2 ? ' Contáselo al heraldo.' : '') : ` El tributo es de ${monedas(TRIBUTO[n]!)} por día.`}`, 7000);
      j.guardar();
    };
    const sentarse = (j: Juego, pos: Vec3): boolean => {
      if (j.jugador.agachado) return false;
      if (c.trono?.join() !== pos.join()) {
        if (c.trono && j.esBloque(c.trono, TRONO)) {
          j.hablar({ nombre: 'Trono', color: ORO, parrafos: ['Ya tenés un castillo en este archipiélago. ¿Lo pasamos acá? Lo que haya en el cofre viene también.'], opciones: [{ texto: 'No, dejarlo donde está' }, { texto: 'Sí, es acá', accion: () => { c.trono = [...pos]; soltarGuardia(); revisar(j); j.guardar(); abrir(j); } }] });
          return true;
        }
        c.trono = [...pos];
        soltarGuardia();
      }
      if (!asedioDe(j)?.activo) revisar(j);
      abrir(j);
      return true;
    };
    const abrir = (j: Juego): void => {
      if (!vista) return;
      const feudo = feudoDe(j), caja = c.caja + (feudo?.caja ?? 0), { casa, medidas } = vista, n = puntuar(medidas), sigue = NIVELES[n.nivel + 1], ayuda = consejo(medidas);
      const parrafos = casa.falta ? [`El salón del trono todavía no cuenta: ${FALTAS[casa.falta].replace('para sus camas', 'para ser un salón')}.`, 'Tiene que ser una pieza cerrada, con techo, puerta y una lámpara, y el trono adentro. Alrededor van la muralla y las torres.']
        : [(Object.keys(PARTES) as Parte[]).map((p) => `${PARTES[p].nombre} ${n.partes[p]}/${PARTES[p].tope}`).join(' · '), ayuda ? `Lo que mejor le vendría: ${ayuda}.` : 'No le falta nada. Hasta la reina miraría dos veces.',
          g.rango === 3 ? `Tributo: ${monedas(TRIBUTO[n.nivel]!)} por día, y se juntan hasta ${JUNTA} días. Guardias: ${GUARDIAS[n.nivel]}.` : 'Cuando la Corona te nombre señor, va a juntar un tributo, a tener guardia propia y a traer gente a tus tierras.'];
      const gente = feudo?.resumen();
      if (gente) parrafos.push(gente);
      const guerra = asedioDe(j);
      if (guerra?.resumen()) parrafos.push(guerra.resumen());
      const corte = corteDe(j);
      if (corte?.resumen()) parrafos.push(corte.resumen());
      j.hablar({
        nombre: 'Tu castillo', oficio: NIVELES[casa.falta ? 0 : n.nivel]!.nombre, color: ORO, parrafos,
        ...(casa.falta ? {} : { avance: { texto: `${n.total} de 100${sigue ? `. Con ${sigue.desde}, ${sigue.nombre.toLowerCase()}` : ''}`, parte: n.total / 100 } }),
        opciones: [{ texto: 'Hasta luego' }, ...(feudo?.opciones(() => abrir(j)) ?? []), ...(guerra?.opciones(() => abrir(j)) ?? []), ...(corte?.opciones(() => abrir(j)) ?? []), ...(caja ? [{ texto: `Retirar ${monedas(caja)}`, accion: () => { const k = c.caja + (feudo?.vaciar() ?? 0); c.caja = 0; j.inventario.sumar(r.num(MONEDA), k); acorde(988, 1319); cambio(j); j.guardar(); abrir(j); } }] : [])],
      });
    };
    const cuidar = (j: Juego, dt: number): void => {
      if (!c.trono) return;
      const cerca = plano(c.trono, j.jugador.pos) < CERCA;
      // En un asedio la muralla tiene agujeros: no es que el castillo valga menos.
      if (cerca && (revisa -= dt) <= 0 && !asedioDe(j)?.activo) revisar(j);
      const van = cerca && g.rango === 3 && c.trono ? GUARDIAS[nivel() as 0 | 1 | 2 | 3] : 0;
      if (custodia.length > van) soltarGuardia();
      if (van && !custodia.length && vista) {
        const cultura = ciudadesDe(j)[0]?.cultura ?? Object.keys(CULTURAS)[0]!;
        custodia = puestos(j.mundo, vista.casa, van).map((p, i) => { const puesto: Vec3 = [p[0] + 0.5, p[1], p[2] + 0.5]; return { puesto, espera: 0, piensa: 0, cuerpo: new Guardia(j, { cultura } as Ciudad, 700 + i * 31, puesto) }; });
        // Si no entran todos, los que hay alcanzan: no se vuelve a buscar en cada cuadro.
        for (const x of custodia) x.cuerpo.a.rumbo = Math.atan2(x.puesto[0] - c.trono[0], x.puesto[2] - c.trono[2]);
      }
      for (const x of custodia) {
        const p = x.cuerpo.pos;
        let malo: Golpeable | null = null, lejos = CUIDA;
        for (const q of j.golpeables) if (q.hostil && q.radio > 0) { const o = q.centro(), d = plano(o, x.puesto); if (d < lejos && Math.abs(o[1] - p[1]) < 3) { malo = q; lejos = d; } }
        x.espera -= dt;
        const meta = malo?.centro() ?? x.puesto, d = plano(meta, p);
        // Va derecho y sólo por donde ve el camino: si no, espera en su puesto.
        if (malo && d < PEGA) {
          x.cuerpo.a.ruta = []; x.cuerpo.mirar(meta);
          if (x.espera <= 0) { x.espera = CADA; malo.alGolpear(j, [(meta[0] - p[0]) / (d || 1), 0, (meta[2] - p[2]) / (d || 1)], { dano: DANO, empuje: 1.3, congela: 0 }); sonar({ tono: 300, hasta: 160, dura: 0.12, onda: 'square', volumen: 0.03 }); }
        } else if ((x.piensa -= dt) <= 0) {
          x.piensa = 0.4;
          const va: Vec3 = [Math.floor(meta[0]), Math.round(p[1]), Math.floor(meta[2])], pie: Vec3 = [va[0] + 0.5, va[1], va[2] + 0.5];
          x.cuerpo.a.ruta = d > 0.4 && firme(j, p, pie) ? [va] : [];
          if (!malo && d > 0.4 && !x.cuerpo.a.ruta.length) x.cuerpo.a.pos = [...x.puesto];
        }
        x.cuerpo.actualizar(dt, malo ? CORRE : 1.6, !malo);
      }
    };
    /** Si hay piso parejo en línea recta entre dos lugares. */
    const firme = (j: Juego, a: Readonly<Vec3>, b: Readonly<Vec3>): boolean => {
      const d = plano(a, b);
      for (let k = 0.5; k <= d; k += 0.5) { const x = Math.floor(a[0] + ((b[0] - a[0]) * k) / d), z = Math.floor(a[2] + ((b[2] - a[2]) * k) / d); if (!j.mundo.solido(x, Math.round(a[1]) - 1, z)) return false; }
      return libre(j.mundo, a, b);
    };

    r.bloque({ id: TRONO, nombre: 'Trono', arriba: '#a8362f', lado: '#8a6440', pisada: 'madera', dureza: 0.8, choca: true, modelo: M.trono, giro: rumboFrente, miniatura: M.tronoChico, detalle: 'Ponelo en un salón cerrado, con puerta y lámpara. Clic derecho: ver qué le falta a tu castillo', alUsar: sentarse });
    r.recetaSiHay({ da: TRONO, cantidad: 1, pide: { 'base:tabla': 6, 'base:nubita': 1, 'maquinas:lingote-cobre': 2 } });
    pendones.forEach((id, i) => r.bloque({ id, nombre: i ? `Pendón ${BLASONES[i]!.nombre.toLowerCase()}` : 'Pendón', arriba: BLASONES[i]!.a, lado: BLASONES[i]!.b, pisada: 'madera', dureza: 0.3, modelo: () => M.pendon(i), giro: rumboFrente, miniatura: M.pendonChico, suelta: { [PENDON]: 1 }, ...(i ? { colocable: false } : { detalle: 'Se planta con tus colores. Suma en tu castillo', alColocar: () => r.num(pendones[g.blason] ?? PENDON) }) }));
    r.receta({ da: PENDON, cantidad: 2, pide: { 'base:tronco': 2, 'base:nubita': 2 } });
    r.ficha({ id: 'reino', capitulo: 'Viajes', nombre: 'La Corona', objeto: SILBATO, detalle: 'El heraldo está de día en la plaza de las ciudades. Toma los torneos y nombra escuderos, caballeros y señores.', pista: 'Alguien grita «¡Oíd!» en las plazas' });
    r.ficha({ id: TRONO, capitulo: 'Viajes', nombre: 'Tu castillo', objeto: TRONO, detalle: 'Un salón con trono, una muralla de 3 bloques o más, torres de 7 o más, almenas y pendones. Sólo cuenta lo que ponés vos.', pista: 'Un asiento demasiado grande para una casa' });
    r.lugar({ id: 'reino', lista: () => [
      ...(c.trono ? [{ id: 'reino:castillo', nombre: 'Tu castillo', detalle: c.caja ? `En el cofre: ${monedas(c.caja)}` : NIVELES[nivel()]!.nombre, pos: c.trono, signo: 'fortaleza', color: ORO, propio: true } as const] : []),
      ...(caballo && !caballo.c.montado ? [{ id: 'reino:caballo', nombre: 'Tu caballo', pos: caballo.c.cuerpo.pos, signo: 'animal', color: '#c79a5c', propio: true } as const] : []),
    ] });

    r.sistema({ id: 'reino-castillo', guardar: () => c, cargar(_, d) { c = { trono: null, caja: 0, mejor: 0, ...(d as Partial<Castillo>) }; conCastillo = true; }, iniciar() { if (!conCastillo) c = { trono: null, caja: 0, mejor: 0 }; conCastillo = false; vista = null; revisa = 1; custodia = []; } });
    r.sistema({
      id: 'reino',
      viaja: true,
      guardar: () => ({ ...g, caballo: caballo ? { pos: caballo.c.cuerpo.pos, quieto: caballo.c.quieto } : null }),
      cargar(_, d) { g = leer(d as Partial<Guardado>); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        j.datos.reino = { get rango() { return g.rango; }, get trono() { return c.trono; }, get nivel() { return vista ? nivel() : c.mejor; }, get salon() { return vista && !vista.casa.falta ? vista.casa.celdas : null; }, get muro() { return vista?.muro ?? []; }, get caja() { return c.caja + (feudoDe(j)?.caja ?? 0); }, quitar(n) { c.caja = Math.max(0, c.caja + (feudoDe(j)?.vaciar() ?? 0) - n); } } satisfies ReinoVivo;
        heraldo = null; caballo = null; vivo = null; busca = 0; antes = j.hora; j.soloCubre = false;
        if (g.vuelta) { j.jugador.pos = [...g.vuelta]; delete g.vuelta; }
        // En otro archipiélago ese lugar puede ser aire: ahí se lo llama con el silbato.
        const h = g.caballo;
        if (h && g.rango >= 2 && !choca(j.mundo, ...h.pos, 0.35, CABALLO.solo) && Andante.piso(j.mundo, h.pos, 1)) ponerCaballo(j, [...h.pos], h.quieto);
        if (sumada) return;
        sumada = true;
        j.eventos.on('criatura:vencida', () => { g.monstruos++; });
        j.eventos.on('logro', ({ que, cosa }) => { if (que === 'forjar' && cosa !== 'comun') g.buenas++; });
        j.eventos.on('jugador:caido', () => { if (vivo) vivo.e.final ??= 'nada'; });
        const mirarPronto = ({ pos }: { pos: Vec3 }) => { if (c.trono && plano(pos, c.trono) < 34) revisa = Math.min(revisa, 1.5); };
        j.eventos.on('bloque:poner', mirarPronto);
        j.eventos.on('bloque:romper', mirarPronto);
        const otras = pueblosVecinos.charla;
        pueblosVecinos.charla = (q, v) => [...(otras?.(q, v) ?? []), ...(!q.esNoche && g.rango < 1 && ciudadesDe(q).some((x) => x.clave === claveDe(v.t)) ? [{ texto: '¿Quién anota para los torneos?', accion: () => q.hablar({ nombre: v.t.nombre, color: ORO, parrafos: ['«El heraldo de la Corona. Está en la plaza todo el día. No te preocupes por encontrarlo: se lo escucha».'], opciones: [{ texto: 'Gracias' }] }) }] : [])];
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) {
          g.hoy = [];
          // Lo que se junta es del castillo que quedó en pie la última vez que se lo vio.
          if (g.rango === 3 && c.trono && c.mejor) {
            const era = c.caja;
            c.caja = cobrar(c.caja, vista ? nivel() : c.mejor);
            if (c.caja > era) j.avisar(`Llegó el tributo a tu castillo: ${monedas(c.caja - era)}.`, 4500);
          }
        }
        antes = j.hora;
        llamarHeraldo(j, dt);
        competir(j, dt);
        andar(j, dt);
        cuidar(j, dt);
      },
    });
  },
} satisfies Paquete;
