import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { corteDe } from '../corte/reglas';
import { rumboA } from '../dragon/reglas';
import { feudoDe } from '../feudo/reglas';
import { rumboDe } from '../formas';
import { rumboFrente } from '../muebles/rumbos';
import { ciudadesDe } from '../propiedades/catalogo';
import { reinoDe } from '../reino/reglas';
import { Tarjeta } from '../trabajos/dibujo';
import { Batalla } from './batalla';
import * as M from './modelos';
import { conRumbo, ejeDe, ejes, giroHoja, giroTablon, plegar, PUENTE, TABLON, usar } from './puente';
import { amanecer, type AsedioVivo, type Ayudas, ayudasDe, CADA, demorar, DESDE, type Guardado, HASTA, leer, nuevo, oleadas, perdida, premio, rescate, RIVAL, SACOS, terminar, type Tropa } from './reglas';
import { HOJA, Terreno } from './terreno';

const MONEDA = 'base:moneda', BALISTA = 'asedio:balista', TROFEO = 'asedio:estandarte', VIOLETA = '#a98fd0';
/** Metros al trono a los que hay que estar para que empiece, y segundos entre un bloque arreglado y otro. */
const CERCA = 55, ARREGLA = 0.35;
/** Balistas que tiran como mucho. */
const BALISTAS = 4;
const MANDAN = 2;
type Opcion = Dialogo['opciones'][number];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: i * 0.11 }));
const cuerno = () => { sonar({ tono: 147, hasta: 220, dura: 0.7, onda: 'sawtooth', volumen: 0.08 }); sonar({ tono: 220, hasta: 196, dura: 1.1, onda: 'sawtooth', volumen: 0.08, demora: 0.75 }); };
const NOMBRES: Readonly<Record<Tropa, readonly [string, string]>> = { infante: ['infante', 'infantes'], escalador: ['persona con escalera', 'personas con escaleras'], ballestero: ['ballestero', 'ballesteros'], ariete: ['ariete', 'arietes'], catapulta: ['catapulta', 'catapultas'] };
/** Números al azar que salen siempre iguales para la misma semilla. */
const azarDe = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };

/** Asedios al castillo propio: la hueste del Barón Cardo, un puente levadizo y balistas. */
export default {
  id: 'asedio',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, antes = 0, batalla: Batalla | null = null, arregla = 0, hay = 0, tarjeta: Tarjeta | null = null;
    const trono = (j: Juego): Vec3 | null => { const k = reinoDe(j); return k && k.rango === 3 && k.nivel >= 1 ? k.trono : null; };
    /** Cuán grande viene la hueste: crece con cada asedio resistido y con el castillo. */
    const fuerza = (j: Juego): number => g.ganados + Math.max(0, (reinoDe(j)?.nivel ?? 1) - 1);
    const ayudas = (j: Juego): Ayudas => { const b = bandosDe(j); return ayudasDe(b?.nivel('corona') ?? 0, b?.nivel('magos') ?? 0, b?.nivel('bandada') ?? 0); };
    const terreno = (j: Juego, t: Vec3): Terreno => { const k = reinoDe(j)!; return new Terreno(j.mundo, r, t, k.muro, k.salon ?? new Set(), azarDe(g.ganados * 97 + Math.abs(t[0] * 31 + t[2]) + 7)); };
    const balistas = (j: Juego) => {
      const nums = RUMBOS.map((_, k) => r.num(conRumbo(BALISTA, k))), t = trono(j), l: { pos: Vec3; rumbo: number }[] = [];
      if (t) for (const [i, b] of j.mundo.cambios) { const k = nums.indexOf(b); if (k < 0) continue; const pos = j.mundo.posicion(i); if (plano(pos, t) < 60) l.push({ pos, rumbo: (k * Math.PI) / 2 }); }
      return l.slice(0, BALISTAS);
    };

    /* ---- La pelea ---- */
    const empezar = (j: Juego): void => {
      const t = trono(j);
      if (!t || batalla) return;
      const donde = terreno(j, t);
      if (!donde.zona.length) { terminar(g); j.avisar('La hueste dio tres vueltas alrededor de la isla y no encontró dónde bajar. Se volvieron, de mal humor.', 6000); return; }
      const a = ayudas(j);
      hay = reinoDe(j)!.caja;
      g.enCurso = true; g.faltan = 0;
      batalla = new Batalla(j, donde, { nivel: fuerza(j), ayudas: a, vecinos: (feudoDe(j)?.valientes ?? 0) + (corteDe(j)?.espadas ?? 0), cultura: ciudadesDe(j)[0]?.cultura ?? '', roturas: g.roturas, balistas: () => balistas(j), avisar: (s) => j.avisar(s, 4000) });
      cuerno();
      j.avisar(`¡La hueste baja por el ${rumboA(donde.centro[0] - t[0], donde.centro[2] - t[2])}! Cuidá el cofre del trono.${a.refuerzos ? ' La Corona mandó refuerzos.' : ''}`, 6000);
      j.guardar();
    };
    const cerrar = (j: Juego, b: Batalla): void => {
      const gano = b.final === 'gano', nivel = b.nivel, falta = perdida(hay, b.perdidos), pago = gano ? premio(nivel) : 0;
      b.liberar();
      batalla = null;
      if (falta) reinoDe(j)?.quitar(falta);
      terminar(g);
      const deja = b.perdidos ? (falta ? `Se llevaron ${monedas(falta)} del cofre.` : 'Se llevaron sacos llenos de nada: el cofre estaba vacío.') : 'No se llevaron nada.', arreglo = g.roturas.length ? ' Lo que rompieron se arregla solo.' : '';
      if (gano) {
        const primero = !g.ganados;
        g.ganados++;
        j.inventario.sumar(r.num(MONEDA), pago);
        if (primero) j.inventario.sumar(r.num(TROFEO), 1);
        acorde(392, 523, 659, 784, 1047);
        const p = j.jugador.pos;
        j.render.particulas.estallar([p[0] - 0.5, p[1] + 1.5, p[2] - 0.5], { arriba: '#ffe08a', lado: VIOLETA }, 60);
        j.eventos.emitir('experiencia', { puntos: 40 + 5 * Math.min(6, nivel) });
        j.eventos.emitir('fama', { por: 'asedio', puntos: 8 });
        j.eventos.emitir('hazana', { id: 'asedio' });
        bandosDe(j)?.hecho('asedio');
        j.avisar(`¡El castillo resistió! ${deja} En el apuro dejaron ${monedas(pago)}${primero ? ' y un estandarte' : ''}.${arreglo}`, 8000);
      } else {
        acorde(330, 294, 262);
        j.avisar(`La hueste se fue contenta. ${deja}${arreglo} Van a tardar unos días en volver.`, 8000);
      }
      j.guardar();
    };
    /** Vuelve a poner lo que rompieron, de lo último a lo primero. Si en ese lugar ya hay otra cosa, el bloque se devuelve. */
    const arreglar = (j: Juego, dt: number): void => {
      if (!g.roturas.length || (arregla -= dt) > 0) return;
      arregla = ARREGLA;
      const q = g.roturas.pop()!, pos: Vec3 = [q[0], q[1], q[2]];
      if (!r.existe(q[3])) return;
      if (j.jugador.ocupa(pos)) { g.roturas.unshift(q); return; }
      if (j.mundo.get(...pos) && !j.mundo.soloLiquido(...pos)) j.inventario.sumar(r.num(q[3]), 1);
      else {
        j.ponerBloque(pos, q[3]);
        if (plano(pos, j.jugador.pos) < 40) { j.render.particulas.estallar(pos, r.def(r.num(q[3])), 5); sonar({ tono: 240, hasta: 320, dura: 0.07, onda: 'triangle', volumen: 0.05 }); }
      }
      if (!g.roturas.length) { j.avisar('El castillo quedó como estaba.', 3000); j.guardar(); }
    };

    /* ---- El trono ---- */
    const temprano = (j: Juego) => j.hora < HASTA;
    const contar = (w: Partial<Record<Tropa, number>>): string => (Object.entries(w) as [Tropa, number][]).map(([k, n]) => `${n} ${NOMBRES[k][n === 1 ? 0 : 1]}`).join(', ');
    const defensa = (j: Juego, volver: () => void): void => {
      const t = trono(j);
      if (!t) return;
      const otra = () => defensa(j, volver), a = ayudas(j), viene = g.faltan !== null, cuesta = rescate(fuerza(j)), tiene = j.inventario.cuentaDe(MONEDA), n = balistas(j).length, valen = feudoDe(j)?.valientes ?? 0, espadas = corteDe(j)?.espadas ?? 0;
      const lado = viene && a.espia ? terreno(j, t) : null;
      const amigos = [
        a.refuerzos ? `la Corona manda ${a.refuerzos === 1 ? 'un guardia' : `${a.refuerzos} guardias`}` : '', a.burbuja ? `los Candiles frenan ${a.burbuja} piedras` : '', a.sabotaje ? 'la Bandada les aflojó las ruedas a las máquinas' : '', valen ? `de tu gente ${valen === 1 ? 'sale uno' : `salen ${valen}`} a ayudar` : '', espadas ? `${espadas === 1 ? 'viene una amistad' : 'vienen dos amistades'} de tu corte` : '',
      ].filter(Boolean);
      const empezarYa: Opcion = { texto: 'Que vengan ahora', ...(!temprano(j) || g.hoy ? { apagada: g.hoy ? 'Hoy ya vinieron' : 'Sólo de mañana' } : {}), accion: () => empezar(j) };
      j.hablar({
        nombre: 'Las defensas', oficio: g.ganados ? `Asedios resistidos: ${g.ganados}` : 'Todavía sin estrenar', color: VIOLETA,
        parrafos: [
          viene ? `${RIVAL.replace('el', 'El')} viene ${g.faltan! > 1 ? `en ${g.faltan} días` : g.faltan === 1 ? 'mañana' : 'hoy'}, de mañana. Empieza cuando estés en el castillo.` : g.paz ? 'Le mandaste decir al Barón Cardo que no recibís visitas. No va a venir.' : 'No hay ningún asedio anunciado. Cuando venga uno, avisan con tres días.',
          ...(viene ? [oleadas(fuerza(j)).map((w, i) => `${i + 1}.ª oleada: ${contar(w)}`).join('. ') + '.'] : []),
          ...(lado?.zona.length ? [`La Bandada te avisó: van a bajar por el ${rumboA(lado.centro[0] - t[0], lado.centro[2] - t[2])}.`] : []),
          ...(amigos.length ? [`De tu lado: ${amigos.join(', ')}.`] : []),
          `Quieren el cofre del trono. Si se llevan los ${SACOS} sacos, se van con parte de lo que haya juntado. Nada de lo que construiste se pierde: lo roto se arregla solo.`,
          n ? `Tenés ${n === 1 ? 'una balista' : `${n} balistas`} cerca.` : 'Un puente levadizo y un par de balistas ayudan mucho.',
        ],
        opciones: [
          { texto: 'Volver', accion: volver },
          ...(viene ? [empezarYa, { texto: `Pagarles para que no vengan (${monedas(cuesta)})`, ...(tiene < cuesta ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!j.inventario.gastar(r.num(MONEDA), cuesta)) return; terminar(g); acorde(523, 440); j.avisar('El Barón mandó un recibo y una tarjeta con flores. Por unos días no viene.', 5000); j.guardar(); } }]
            : [{ texto: 'Desafiar al Barón Cardo', ...(g.hoy ? { apagada: 'Hoy ya vinieron' } : {}), accion: () => { g.paz = false; g.faltan = MANDAN; cuerno(); j.guardar(); otra(); } }]),
          g.paz ? { texto: 'Que vuelvan los asedios', accion: () => { g.paz = false; g.calma = 0; j.guardar(); otra(); } } : { texto: 'No quiero más asedios', accion: () => { g.paz = true; g.faltan = null; j.guardar(); otra(); } },
        ],
      });
    };

    /* ---- Bloques ---- */
    const madera = { arriba: '#8a6440', lado: '#5f4329', pisada: 'madera', dureza: 0.7 } as const, mueve = usar(r);
    RUMBOS.forEach((_, k) => r.bloque({ id: conRumbo(PUENTE, k), nombre: 'Puente levadizo', ...madera, choca: true, modelo: M.eje, giro: () => (k * Math.PI) / 2, miniatura: M.puenteChico, alUsar: mueve, ...(k ? { colocable: false, suelta: { [PUENTE]: 1 } } : { detalle: 'Va en el piso de la entrada, mirando hacia afuera. Baja hasta 4 bloques sobre un foso, y levantado cierra la puerta. Los que están pegados se mueven juntos', alColocar: (j: Juego) => r.num(conRumbo(PUENTE, rumboDe(j.jugador.yaw))) }) }));
    const cuelga = (j: Juego, pos: Vec3): boolean => { const e = ejeDe(j.mundo, r, pos); return !!e && mueve(j, e); };
    r.bloque({ id: TABLON, nombre: 'Puente levadizo', ...madera, colocable: false, choca: true, modelo: M.tablon, giro: (m, p) => giroTablon(m, r, p), miniatura: M.puenteChico, suelta: {}, alUsar: cuelga });
    r.bloque({ id: HOJA, nombre: 'Puente levantado', ...madera, colocable: false, choca: true, cerca: true, modelo: M.hoja, giro: (m, p) => giroHoja(m, r, p), miniatura: M.puenteChico, suelta: {}, alUsar: cuelga });
    RUMBOS.forEach((_, k) => r.bloque({ id: conRumbo(BALISTA, k), nombre: 'Balista', ...madera, choca: true, modelo: M.balista, giro: () => (k * Math.PI) / 2, miniatura: M.balistaChica, ...(k ? { colocable: false, suelta: { [BALISTA]: 1 } } : { detalle: 'En un asedio tira sola, para el lado al que mirabas al ponerla. Mejor arriba de una torre. Cuentan hasta 4', alColocar: (j: Juego) => r.num(conRumbo(BALISTA, rumboDe(j.jugador.yaw))) }) }));
    r.bloque({ id: TROFEO, nombre: 'Estandarte de Cardo', arriba: '#6b4a86', lado: '#5f4329', pisada: 'madera', dureza: 0.3, modelo: M.trofeo, giro: rumboFrente, miniatura: M.trofeoChico, detalle: 'Se lo olvidó la hueste la primera vez que tu castillo resistió' });
    r.receta({ da: PUENTE, cantidad: 2, pide: { 'base:tronco': 2, 'base:tabla': 6 } });
    r.receta({ da: BALISTA, cantidad: 1, pide: { 'base:tronco': 4, 'base:tabla': 3, 'base:nubita': 2 } });
    r.ficha({ id: 'asedio', capitulo: 'Viajes', nombre: 'Asedios', objeto: TROFEO, detalle: 'Cuando sos señor de un castillo, el Barón Cardo avisa y viene con escaleras, ariete y catapulta. Quiere el cofre del trono. Lo que rompe se arregla solo.', pista: 'Alguien mira tu muralla con demasiado interés' });
    r.nota({ id: 'asedio', renglones: (j) => (batalla || g.faltan === null || !trono(j) ? [] : [{ titulo: 'Asedio:', detalle: g.faltan > 1 ? `faltan ${g.faltan} días` : g.faltan ? 'es mañana' : temprano(j) ? 'es hoy. Andá al castillo' : 'hoy ya no vienen', listo: false }]) });

    r.sistema({
      id: 'asedio',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        batalla = null; antes = j.hora; arregla = 0;
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        j.datos.asedio = {
          get activo() { return !!batalla || g.roturas.length > 0; }, get pelea() { return !!batalla && !batalla.final; }, get hoy() { return !!batalla || g.hoy; },
          opciones: (volver) => (trono(j) && !batalla ? [{ texto: g.faltan === null ? 'Las defensas' : 'Las defensas (viene un asedio)', accion: () => defensa(j, volver) }] : []),
          demorar: (dias) => demorar(g, dias),
          resumen: () => (!trono(j) || batalla || g.faltan === null ? '' : `Se viene un asedio: ${g.faltan > 1 ? `faltan ${g.faltan} días` : g.faltan ? 'es mañana' : 'es hoy'}.`),
        } satisfies AsedioVivo;
        if (oyendo) return;
        oyendo = true;
        const cambio = ({ bloque }: { bloque: { id: string } }) => { batalla?.cambio(); if (bloque.id.startsWith(BALISTA)) batalla?.rearmar(); };
        j.eventos.on('bloque:poner', cambio);
        j.eventos.on('bloque:romper', cambio);
        // Sin el eje, lo que colgaba se va con él.
        j.eventos.on('bloque:romper', ({ pos, bloque }) => { const k = ejes(r).indexOf(bloque.num); if (k >= 0) plegar(j.mundo, r.num(TABLON), r.num(HOJA), k, pos); });
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5, t = trono(j);
        antes = j.hora;
        if (batalla) {
          // Se rompió el trono en el medio: no hay más que defender.
          if (!t) batalla.retirada('nada');
          if (!batalla.actualizar(dt)) cerrar(j, batalla);
          const b = batalla;
          tarjeta?.pintar(b && !b.final ? { titulo: `Asedio · oleada ${b.oleada} de 3 · cofre: ${SACOS - b.perdidos} de ${SACOS} sacos`, grande: b.faltan === 1 ? 'Queda 1' : `Quedan ${b.faltan}`, parte: 1 - b.faltan / b.total, apura: b.quedan < SACOS - b.perdidos } : null);
          return;
        }
        arreglar(j, dt);
        if (nace) {
          const que = amanecer(g, !!t, corteDe(j)?.amigo('cardo') ? CADA * 2 : CADA);
          if (que === 'anuncia') { cuerno(); j.avisar(`Un cuervo dejó una carta en tu trono: «En ${g.faltan} días paso a buscar tu cofre. Atentamente, ${RIVAL}». En el trono están las defensas.`, 8000); }
          else if (que === 'faltan') j.avisar(g.faltan === 1 ? 'Mañana llega la hueste del Barón Cardo.' : `Faltan ${g.faltan} días para el asedio.`, 5000);
          else if (que === 'hoy') j.avisar('Hoy llega la hueste del Barón Cardo. Empieza cuando estés en el castillo.', 7000);
          else if (que === 'cansados') j.avisar('La hueste esperó todo el día en la puerta de tu castillo. No había con quién pelear, y se fueron.', 6000);
          if (que) j.guardar();
        }
        if (g.faltan === 0 && !g.hoy && t && !corteDe(j)?.cena && j.estado === 'juego' && j.hora > DESDE && temprano(j) && !g.roturas.length && plano(j.jugador.pos, t) < CERCA && reinoDe(j)!.muro.length) empezar(j);
      },
    });
  },
} satisfies Paquete;
