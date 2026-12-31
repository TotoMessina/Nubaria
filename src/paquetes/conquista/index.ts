import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { DOMINIOS, type Reino } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { fronterasDe } from '../fronteras/reglas';
import type { Poblado } from '../vecindad/trazado';
import { eleccionDe } from '../costurera/reglas';
import { reinos, type Reinos } from '../mapa/reinos';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, PROPIO, rivalDe, senoresDe } from '../senores/reglas';
import { amanecer, APOYO, apoyar, batalla, CARACTER, type ConquistaViva, DURA, enfriar, LLENA, enPaz, genteDe, type Guardado, HARTO, leer, libres, nuevo, type Objetivo, objetivos, parDe, RECUERDA, REFUERZO, registrar, reforzar, resolver, tieneDe, vasallosDe, vecinosDe } from './reglas';
import { amanecerPropio, cabe, calmar, CEDE, cede, COLORES, FIESTA, fundar, llegan, type Obra, OBRAS, PAZ, podar, presentar, rangoDe, RECLUTA, REINOS, renta, TORRE, trajes } from './propio';
import { reinoDe } from '../reino/reglas';
import { tropaDe } from '../fronteras/tropas';
import { puestos } from './puestos';
import { rumor } from './rumores';
import { armar, type Tablero, type Zona, zona as idDe } from './tablero';
import { type Mando, Terreno } from './terreno';
import { COLOR, contar, mayus, titular } from './textos';
import { comarcaEn, type Trama, tramar } from './trama';

const MONEDA = 'base:moneda';
const lista = (l: readonly string[]): string => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
const cuantas = (n: number, una: string): string => `${n} ${una}${n === 1 ? '' : 's'}`;

/** Los reinos se mueven solos: cada mañana juntan gente, pactan, se sacan comarcas y a veces uno domina a otro. Sólo en el Mundo Cosido. */
export default {
  id: 'conquista',
  requiere: ['base', 'cosido'],
  instalar(r) {
    let crudo: unknown = null, cargado = false, t: Tablero | null = null, g: Guardado | null = null, trama: Trama | null = null, antes = 0, espera = 0, terreno: Terreno | null = null, donde = '', callado = 0, aviso = new Set<string>(), aparte: string | null = null;
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));
    /** Con esos finales no hay guerra: uno trae la paz, y el otro se lleva las fronteras. */
    const quieta = (j: Juego): string => { const e = eleccionDe(j); return e === 'gobernar' ? 'Con vos al frente de La Costura, los reinos están en paz.' : e === 'descoser' ? 'El mundo está descosido: ya no hay fronteras por las que pelear.' : ''; };
    const tregua = (j: Juego) => (a: Reino, b: Reino): boolean => { const s = senoresDe(j); return !!s && s.tregua(a) && rivales(a, b); };
    const rivales = (a: Reino, b: Reino): boolean => rivalDe(a) === b;
    const tramaDe = (j: Juego, c: Cosido): Trama => (trama ??= tramar(c.tela, t!, (d) => senoresDe(j)?.sitio(d) ?? null));
    const comarca = (j: Juego, x: number, z: number): Zona | null => { const c = cosido(j); return (c && t?.zonas[comarcaEn(tramaDe(j, c), x, z) - 1]) || null; };

    /* ---- En el terreno ---- */
    const caliente = (j: Juego, id: string): boolean => !quieta(j) && !!g!.calor[id];
    const mando = (j: Juego, id: string): Mando => { const z = t!.de.get(id)!, dueno = g!.zonas[id]!.de; return { dueno, vasallo: z.capital && g!.vasallos[z.de] ? z.de : null, caliente: caliente(j, id), ...(dueno === 'propio' && g!.propio?.obras[id] ? { obra: g!.propio.obras[id] } : {}) }; };
    const cuenta = (j: Juego, id: string): string => {
      const z = t!.de.get(id)!, { dueno, vasallo } = mando(j, id);
      return `${z.nombre}, ${z.capital ? 'capital' : 'comarca'} ${conDe(z.de)}. ${vasallo ? `${mayus(enFrase(z.de))} le responde ${aDe(dueno)}: el pendón a media asta es el de antes.` : dueno === 'propio' ? 'Es tuya.' : dueno === z.de ? 'La cuida su gente.' : `Ahora la tiene ${enFrase(dueno)}.`}${caliente(j, id) ? ' Hace poco hubo pelea, y las cosas cuestan un poco más.' : ''}`;
    };
    /** Lo que contesta la patrulla: según cómo te ven y cómo está la comarca. */
    const dice = (j: Juego, id: string): string => {
      const { dueno, caliente: arde } = mando(j, id), z = t!.de.get(id)!, n = senoresDe(j)?.nivel(dueno) ?? 0;
      if (dueno === 'propio') return arde ? `¡Aguantamos en ${z.nombre}! Bueno, casi todos. Uno se durmió.` : ['¡Buen día! ¿Está bien así el saludo, o más arriba?', 'Todo en orden. Contamos el pendón: hay uno.', 'La gente pregunta si hay que decirte «majestad». Dije que después veíamos.'][(g!.dia + z.k) % 3]!;
      if (n < 0) return n === -2 ? 'A vos te estamos mirando. Con los cuatro ojos.' : 'Circulando, circulando. Y sin tocar el pendón.';
      if (arde) return dueno === z.de ? `Ayer nomás hubo pelea por ${z.nombre}. Todavía encontramos plumas de almohadón.` : `${z.nombre} es nuestra desde hace poco. Estamos aprendiendo dónde queda todo.`;
      if (dueno !== z.de) return 'Acá ahora mandamos nosotros. La gente nos saluda igual, que ya es algo.';
      return n >= 2 ? `¡Mirá quién vino! En ${enFrase(dueno)} siempre hay un lugar para vos.` : ['Todo tranquilo. Aburrido, pero tranquilo.', 'Damos la vuelta, miramos el pendón y damos la vuelta. Así todo el día.', 'Si ves a alguien con un almohadón y cara de apuro, avisá.'][(g!.dia + z.k) % 3]!;
    };
    /** Al entrar en una comarca que cambió de manos o donde se pelea, se cuenta una vez. */
    const pasar = (j: Juego, dt: number): void => {
      callado -= dt;
      const [x, , z] = j.jugador.pos, q = comarca(j, x, z);
      if (!q || q.id === donde) return;
      if (callado > 0) return;
      donde = q.id;
      const { dueno } = mando(j, q.id), cambio = (g!.sabe[q.id] ?? q.de) !== dueno, arde = caliente(j, q.id) && !aviso.has(q.id);
      if (!cambio && !arde) return;
      g!.sabe[q.id] = dueno; aviso.add(q.id);
      if (g!.calla || !g!.empezada) return;
      callado = 25;
      j.avisar(`${q.nombre}. ${cambio ? (dueno === q.de ? `Volvió a ser ${conDe(q.de)}.` : `Ahora manda ${enFrase(dueno)}.`) : 'Hace poco hubo pelea por acá.'}${arde ? ' Con el revuelo, todo cuesta un poco más.' : ''}`, 5000);
    };
    /* ---- Tu propio reino ---- */
    const mio = (): number => tieneDe(g!, 'propio').length;
    const pintarme = (): void => { presentar(g?.propio ?? null); COLOR.propio = PROPIO.color; };
    /** El trono de quien juega está en una comarca suya: ahí se junta más gente. */
    const castillo = (j: Juego): boolean => { const q = reinoDe(j)?.trono, z = q && comarca(j, q[0], q[2]); return !!z && g!.zonas[z.id]!.de === 'propio'; };
    const plata = (j: Juego, n: number): string => { const oro = j.inventario.cuentaDe(MONEDA); return oro < n ? `Cuesta ${n} monedas, y tenés ${oro}` : ''; };
    const cobra = (j: Juego, n: number): boolean => j.inventario.gastar(r.num(MONEDA), n);
    const fiesta = (...t: number[]) => t.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
    /** Un cartel de tu reino. Siempre deja salir. */
    const cartel = (oficio: string, parrafos: string[], opciones: Dialogo['opciones']): Dialogo => ({ nombre: PROPIO.nombre, oficio, color: PROPIO.color, parrafos: parrafos.filter(Boolean), opciones });
    const elegirNombre = (j: Juego, luego: () => void): void => j.hablar(cartel('¿Cómo se llama?', ['Un nombre para el mapa, para los carteles y para que lo griten en la plaza. Se puede cambiar después.'], REINOS.map((n, i) => ({ texto: n, accion: () => { g!.propio!.nombre = i; pintarme(); luego(); } }))));
    const elegirColor = (j: Juego, luego: () => void): void => j.hablar(cartel('¿De qué color es el pendón?', ['Se va a ver desde lejos, y en el mapa.'], COLORES.map((c, i) => ({ texto: c.nombre, accion: () => { g!.propio!.color = i; pintarme(); luego(); } }))));
    /** Un señor cede una comarca, y ahí empieza todo. */
    const pedir = (j: Juego, d: Reino, nombre: string, volver: () => void): void => {
      const ge = g!, s = senoresDe(j)!, vuelve = !!ge.propio, cuesta = vuelve ? CEDE.vuelve : CEDE.cuesta, l = cede(ge, t!, d), traba = s.nivel(d) < CEDE.nivel ? 'Tienen que tenerte de confianza' : !l.length ? 'No les sobra ninguna comarca' : plata(j, cuesta);
      j.hablar({ nombre, oficio: vuelve ? 'Empezar de nuevo' : 'Fundar tu reino', color: colorDe(d), parrafos: ['«Un pedazo de tierra no se regala. Se cede, que es lo mismo pero con papeles.»', `Por ${cuesta} monedas te queda una comarca, con ${CEDE.gente} de tropa. Desde ahí juntás monedas y gente, levantás cosas y salís a conquistar. Se gobierna desde cualquier pendón tuyo.`, 'Los demás también pueden venir por lo tuyo, pero siempre avisan antes. La última comarca no te la saca nadie, y lo que construiste tampoco se toca.'], opciones: [
        { texto: 'Lo pienso', accion: volver },
        ...(l.length ? l : ['']).map((id) => ({ texto: id ? `Pedir ${t!.de.get(id)!.nombre}` : 'Pedir una comarca', ...(traba ? { apagada: traba } : {}), accion: () => {
          if (!id || ge.zonas[id]!.de !== d || mio() || !cobra(j, cuesta)) return;
          ge.propio ??= fundar(0, 0, d === 'propio' ? t!.reinos[0]! : d);
          ge.zonas[id] = { de: 'propio', gente: CEDE.gente };
          ge.pactos[parDe(d, 'propio')] = DURA.mesa; ge.sabe[id] = 'propio';
          const listo = (): void => {
            const q = { que: 'funda', quien: 'propio', a: d, zona: id } as const;
            registrar(ge, [q]); anotar([contar(q, t!)]); pintarme(); j.guardar();
            fiesta(392, 523, 659, 784, 1047); j.eventos.emitir('hazana', { id: 'reino-propio' });
            j.hablar(cartel(rangoDe(1), [`¡Nace ${PROPIO.nombre}! Su primera comarca es ${t!.de.get(id)!.nombre}.`, `${mayus(enFrase(d))} firmó una paz de ${DURA.mesa} días con vos. Buscá tu pendón ahí: con clic derecho se gobierna.`], [{ texto: '¡A trabajar!' }]));
          };
          if (vuelve) return listo();
          j.guardar(); pintarme(); elegirNombre(j, () => elegirColor(j, listo));
        } })),
      ] });
    };
    /** Todo lo que se puede hacer desde un pendón propio. */
    const gobierno = (j: Juego, id: string): void => {
      const ge = g!, p = ge.propio, tab = t!, s = senoresDe(j);
      if (!p || !s || ge.zonas[id]?.de !== 'propio') return;
      const z = tab.de.get(id)!, otra = () => gobierno(j, id), n = mio(), suyos = vasallosDe(ge, 'propio'), para = quieta(j), obra = p.obras[id], aca = ge.zonas[id]!, con = (texto: string, traba: string, accion: () => void) => ({ texto, ...(traba ? { apagada: traba } : {}), accion });
      const levantar = (): void => j.hablar(cartel(`Levantar algo en ${z.nombre}`, ['Entra una sola cosa por comarca. Si se pierde la comarca, se pierde lo que haya.', obra ? `Ahora hay: ${OBRAS[obra].nombre.toLowerCase()}. Cambiarla cuesta lo mismo.` : ''], [{ texto: 'Volver', accion: otra }, ...(Object.keys(OBRAS) as Obra[]).filter((o) => o !== obra).map((o) => con(`${OBRAS[o].nombre} (${OBRAS[o].cuesta} monedas): ${OBRAS[o].que}`, plata(j, OBRAS[o].cuesta), () => { if (!cobra(j, OBRAS[o].cuesta)) return; p.obras[id] = o; fiesta(330, 440, 523); j.guardar(); otra(); }))]));
      const gente = (): void => j.hablar(cartel('Tu gente', [`Ahora se viste como en ${enFrase(p.viste)}, y con ella van ${tropaDe('propio')!.nombre}: ${tropaDe('propio')!.dice}.`, 'Podés tomar la costumbre de cualquier reino donde tengas una comarca.'], [{ texto: 'Volver', accion: otra }, ...trajes(ge, tab).filter((d) => d !== p.viste).map((d) => ({ texto: `Como en ${enFrase(d)}: ${tropaDe(d)!.nombre}, que ${tropaDe(d)!.dice}`, accion: () => { p.viste = d; pintarme(); j.guardar(); gente(); } }))]));
      const sujetos = (): void => j.hablar(cartel('Quienes te responden', suyos.map((d) => { const { animo } = ge.vasallos[d]!; return `${mayus(enFrase(d))}: ${animo > HARTO * 0.7 ? 'están planchando el pendón viejo. Se levantan en cualquier momento.' : animo > HARTO * 0.35 ? 'se nota que les molesta.' : 'tranquilos, por ahora.'}`; }), [{ texto: 'Volver', accion: otra }, ...suyos.map((d) => con(`Una fiesta para ${enFrase(d)} (${FIESTA.cuesta} monedas)`, ge.hoy.includes(d) ? 'Hoy ya hubo fiesta' : plata(j, FIESTA.cuesta), () => { if (ge.hoy.includes(d) || !cobra(j, FIESTA.cuesta)) return; ge.hoy.push(d); calmar(ge, d); s.mover(d, 3, false); fiesta(392, 494, 587); j.guardar(); sujetos(); }))]));
      const devolver = (): void => j.hablar(cartel(`Devolver ${z.nombre}`, [`Vuelve a ser ${conDe(z.de)}, y te lo agradecen. ${n === 1 ? 'Es la única que tenés: el reino se queda sin tierra, aunque conserva el nombre.' : 'Lo que haya levantado se queda allá.'}`], [{ texto: 'Mejor no', accion: otra }, { texto: 'Devolverla', accion: () => { if (ge.zonas[id]!.de !== 'propio') return; ge.zonas[id]!.de = z.de; podar(ge); ge.sabe[id] = z.de; s.mover(z.de, 10, false); anotar([`${PROPIO.nombre} le devolvió ${z.nombre} ${aDe(z.de)}.`]); j.guardar(); } }]));
      const caja = p.caja, guerra = fronterasDe(j);
      j.hablar(cartel(`${rangoDe(n)} · ${z.nombre}`, [
        para || `Tenés ${cuantas(n, 'comarca')} y ${genteDe(ge, 'propio')} de tropa. Por día dejan ${cuantas(renta(ge, tab), 'moneda')}, y llegan ${llegan(ge, castillo(j))} de tropa.`,
        `En ${z.nombre} hay ${aca.gente} de tropa${obra ? ` y ${{ torre: 'una atalaya', mercado: 'un puesto de feria', cuartel: 'un campo de práctica' }[obra]}` : ''}.${caliente(j, id) ? ' Hubo pelea hace poco: hasta que se calme no deja nada.' : ''}`,
        castillo(j) ? 'Tu castillo está en tierra propia, y por eso viene más gente.' : '', caja >= cabe(ge, tab) ? 'La caja está llena: hasta que la vacíes no entra más.' : '',
      ], [
        { texto: 'Seguir camino' },
        con(`Vaciar la caja (${cuantas(caja, 'moneda')})`, caja ? '' : 'Está vacía', () => { if (!p.caja) return; j.inventario.sumar(r.num(MONEDA), p.caja); p.caja = 0; sonar({ tono: 988, hasta: 1319, dura: 0.18, onda: 'triangle', volumen: 0.08 }); j.guardar(); otra(); }),
        ...(para ? [] : [
          con('Salir a conquistar', guerra ? '' : 'Ahora no se puede', () => guerra!.salir('propio', PROPIO.nombre, otra)),
          con(`Juntar gente acá (${RECLUTA.cuesta} monedas, ${RECLUTA.gente} de tropa)`, aca.gente >= LLENA ? 'No entra nadie más' : plata(j, RECLUTA.cuesta), () => { if (aca.gente >= LLENA || !cobra(j, RECLUTA.cuesta)) return; aca.gente = Math.min(LLENA, aca.gente + RECLUTA.gente); fiesta(294, 392); j.guardar(); otra(); }),
        ]),
        { texto: obra ? 'Cambiar lo que hay levantado' : 'Levantar algo', accion: levantar },
        ...(suyos.length ? [{ texto: `Quienes te responden (${suyos.length})`, accion: sujetos }] : []),
        { texto: 'Tu gente', accion: gente },
        { texto: 'Nombre y color', accion: () => elegirNombre(j, () => elegirColor(j, () => { j.guardar(); otra(); })) },
        ...(z.capital || ge.vasallos[z.de] ? [] : [{ texto: 'Devolver esta comarca', accion: devolver }]),
      ]));
    };
    /** Por dónde se puede pelear, con el lugar de cada comarca. */
    const blancos = (j: Juego, d: Reino): Objetivo[] => {
      const c = cosido(j), s = senoresDe(j);
      if (!c || !g?.empezada || quieta(j)) return [];
      const tr = tramaDe(j, c);
      return objetivos(g, t!, d, { tregua: tregua(j) }).map((z): Objetivo => { const f = tr.fichas[t!.zonas.indexOf(z)]!, sede = z.capital ? s?.sitio(z.de) : null; return { zona: z.id, nombre: z.nombre, capital: z.capital, casa: z.de, dueno: g!.zonas[z.id]!.de, donde: sede ? [sede[0], sede[2]] : [f[0], f[1]] }; });
    };
    const anotar = (l: string[]): void => { g!.parte.push(...l); };

    const estadoDe = (j: Juego, d: Reino): string => {
      const v = g!.vasallos[d], suyos = vasallosDe(g!, d), n = tieneDe(g!, d).length;
      if (v) return `Le responde ${aDe(v.de)}${v.animo > HARTO * 0.7 ? ', y está por levantarse' : v.animo > HARTO * 0.35 ? ', y se nota que le molesta' : ''}.`;
      if (d === 'propio') return `Es tuyo: ${rangoDe(n).toLowerCase()} de ${cuantas(n, 'comarca')} y ${genteDe(g!, d)} de tropa.${suyos.length ? ` Te ${suyos.length > 1 ? 'responden' : 'responde'} ${lista(suyos.map(enFrase))}.` : ''}`;
      const contra = g!.campanas[d]?.contra;
      return [`Tiene ${cuantas(n, 'comarca')} y ${genteDe(g!, d)} de tropa.`, suyos.length ? `Le ${suyos.length > 1 ? 'responden' : 'responde'} ${lista(suyos.map(enFrase))}.` : '', contra && !enPaz(g!, d, contra, { tregua: tregua(j) }) && !quieta(j) ? `Viene avanzando contra ${enFrase(contra)}.` : ''].filter(Boolean).join(' ');
    };

    /* ---- La vista del mapa ---- */
    const vista = (j: Juego): Reinos | null => {
      const c = cosido(j), s = senoresDe(j);
      if (!c || !g || !t || !s) return null;
      const pintada = tramaDe(j, c), tab = t, ge = g, num = new Map(tab.zonas.map((z, i) => [z.id, i])), orden = [...(ge.propio && mio() ? (['propio'] as const) : []), ...tab.reinos].sort((a, b) => Number(b === 'propio') - Number(a === 'propio') || Number(!!ge.vasallos[a]) - Number(!!ge.vasallos[b]) || tieneDe(ge, b).length - tieneDe(ge, a).length);
      return {
        ...pintada,
        comarcas: tab.zonas.map((z, i) => {
          const { de, gente } = ge.zonas[z.id]!, v = ge.vasallos[z.de], [x, zz] = pintada.fichas[i]!;
          return { nombre: z.nombre, x, z: zz, color: COLOR[de]!, ...(v && v.de === de ? { raya: COLOR[z.de]! } : {}), gente, capital: z.capital, detalle: `${z.capital ? `Capital ${conDe(z.de)}` : `Comarca ${conDe(z.de)}`}. ${de === z.de ? 'La tiene su gente' : `Ahora la tiene ${enFrase(de)}`}, con ${gente} de tropa.${v ? ` ${mayus(enFrase(z.de))} le responde ${aDe(v.de)}.` : ''}` };
        }),
        pasos: tab.pasos.map(([a, b]) => [num.get(a)!, num.get(b)!]),
        medio: 'La Costura',
        filas: orden.map((d) => ({ nombre: nombreDe(d), color: COLOR[d]!, detalle: estadoDe(j, d), cuenta: ge.vasallos[d] ? 'vasallo' : String(tieneDe(ge, d).length) })),
        parte: [...ge.parte, ...ge.antes.map((q) => `Día ${q.dia}: ${q.que}`)],
        resumen: quieta(j) || (ge.empezada ? `Día ${ge.dia} de la guerra. ${cuantas(libres(ge, tab).length, 'reino')} ${libres(ge, tab).length === 1 ? 'libre' : 'libres'}.` : 'Por ahora nadie se mueve. Hablá con algún señor y vas a empezar a enterarte.'),
      };
    };

    /* ---- Con cada señor ---- */
    const estado = (j: Juego, d: Reino, nombre: string, volver: () => void): void => {
      const s = senoresDe(j)!, ge = g!, tab = t!, otra = () => estado(j, d, nombre, volver), oro = j.inventario.cuentaDe(MONEDA), pinta = (oficio: string, parrafos: string[], opciones: Dialogo['opciones']) => j.hablar({ nombre, oficio, color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones });
      const calla = { texto: ge.calla ? 'Que me avisen cada mañana' : 'No quiero avisos de la guerra', accion: () => { ge.calla = !ge.calla; j.guardar(); otra(); } }, para = quieta(j);
      if (d === 'costura') return pinta('La guerra de los reinos', [para, ...(ge.parte.length ? ge.parte.slice(0, 4) : ['«Hoy, nada. Disfrutá el silencio, que lo cosí yo.»']), 'La Costura no toma partido: por acá pasan todos, y todos se limpian los pies.'], [{ texto: 'Volver', accion: volver }, calla]);
      const v = ge.vasallos[d], hecho = ge.hoy.includes(d) ? 'Por hoy ya hiciste bastante acá' : '', echado = s.nivel(d) < 0 ? 'Primero tienen que confiar un poco en vos' : '', sin = (n: number) => (oro < n ? `Cuesta ${n} monedas, y tenés ${oro}` : '');
      const con = (texto: string, traba: string, accion: () => void) => ({ texto, ...(traba ? { apagada: traba } : {}), accion });
      /** Cobra, marca el día y guarda. */
      const paga = (n: number): boolean => { if (ge.hoy.includes(d) || (n > 0 && !j.inventario.gastar(r.num(MONEDA), n))) return false; ge.hoy.push(d); return true; };
      const lindan = vecinosDe(ge, tab, d).filter((q) => !ge.vasallos[q] && !enPaz(ge, d, q, { tregua: tregua(j) })), amigos = vecinosDe(ge, tab, d).filter((q) => enPaz(ge, d, q, { tregua: tregua(j) }));
      const opciones: Dialogo['opciones'] = [{ texto: 'Volver', accion: volver }];
      if (para) return pinta('La guerra de los reinos', [para], opciones);
      if (v) opciones.push(con(`Ayudarlos a levantarse (${APOYO.cuesta} monedas)`, hecho || echado || sin(APOYO.cuesta), () => {
        if (!paga(APOYO.cuesta)) return;
        const libre = apoyar(ge, d);
        s.mover(d, APOYO.vale, false); s.mover(v.de, -APOYO.vale, false);
        if (libre) { registrar(ge, [{ que: 'alza', quien: d, a: libre }]); anotar([contar({ que: 'alza', quien: d, a: libre }, tab)]); [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 })); }
        j.guardar();
        pinta(libre ? 'De pie otra vez' : 'En voz baja', [libre ? `«¡Hoy! ¡Es hoy!» Sacaron los pendones viejos de abajo de las camas. ${nombreDe(d)} ya no le responde ${aDe(libre)}.` : '«Esto nunca pasó. Gracias.» Guardaron las monedas en una bota.', `A ${enFrase(v.de)} no le va a gustar.`], [{ texto: 'Suerte', accion: otra }]);
      }));
      else {
        opciones.push(con(`Mandar refuerzos (${REFUERZO.cuesta} monedas)`, hecho || echado || sin(REFUERZO.cuesta), () => {
          if (ge.hoy.includes(d) || oro < REFUERZO.cuesta) return;
          const id = reforzar(ge, tab, d, REFUERZO.gente);
          if (!id) return pinta('Está todo lleno', ['«No entra nadie más. Hay gente durmiendo en los estantes.» No te cobran nada.'], [{ texto: 'Entiendo', accion: otra }]);
          paga(REFUERZO.cuesta);
          s.mover(d, REFUERZO.vale, false); j.guardar();
          pinta('Refuerzos en camino', [`Con eso alcanza para sumar gente en ${tab.de.get(id)!.nombre}, donde más falta hacía.`], [{ texto: 'Que les vaya bien', accion: otra }]);
        }));
        for (const q of lindan.filter((x) => x !== 'propio' && s.conoce(x)).slice(0, 3)) opciones.push(con(`Pedirles una paz con ${enFrase(q)}`, hecho || (s.nivel(d) < 1 || s.nivel(q) < 1 ? 'Los dos lados te tienen que abrir la puerta' : ''), () => {
          if (!paga(0)) return;
          ge.pactos[parDe(d, q)] = DURA.mesa; delete ge.campanas[d]; if (ge.campanas[q]?.contra === d) delete ge.campanas[q];
          anotar([`${mayus(enFrase(d))} y ${enFrase(q)} hicieron las paces por ${DURA.mesa} días, porque se los pediste.`]);
          j.guardar();
          pinta('Hay trato', [`Firmaron por ${DURA.mesa} días. Discutieron más por la lapicera que por la frontera.`], [{ texto: 'Bien firmado', accion: otra }]);
        }));
      }
      const mia = ge.propio && mio() > 0;
      if (!mia) opciones.push({ texto: ge.propio ? 'Pedirles tierra para empezar de nuevo' : 'Pedirles tierra para tu propio reino', accion: () => pedir(j, d, nombre, otra) });
      else if (!v) opciones.push(con(`Firmar la paz con ${PROPIO.nombre} (${PAZ} monedas)`, enPaz(ge, d, 'propio', { tregua: tregua(j) }) ? 'Ya están en paz' : hecho || (s.nivel(d) < 1 ? 'Te tienen que abrir la puerta' : sin(PAZ)), () => { if (!paga(PAZ)) return; ge.pactos[parDe(d, 'propio')] = DURA.mesa; if (ge.campanas[d]?.contra === 'propio') delete ge.campanas[d]; anotar([`${mayus(enFrase(d))} y ${PROPIO.nombre} firmaron una paz por ${DURA.mesa} días.`]); j.guardar(); pinta('Hay trato', [`Por ${DURA.mesa} días, ni ellos van por lo tuyo ni vos por lo de ellos.`], [{ texto: 'Trato hecho', accion: otra }]); }));
      opciones.push(calla);
      pinta('La guerra de los reinos', [estadoDe(j, d), v ? 'Un reino vasallo guarda su casa y a quien lo manda, pero no pelea por su cuenta. Con el tiempo se cansa y se levanta.' : `${CARACTER[d]!.dice}.`, lindan.length ? `Se puede cruzar con ${lista(lindan.map(enFrase))}.` : '', !v && amigos.length ? `Tiene trato con ${lista(amigos.map(enFrase))}.` : '', 'El tablero entero está en el mapa, en la vista Reinos.'], opciones);
    };
    charlas.add((j, d, nombre, volver) => (cosido(j) && g && j.datos.conquista ? [{ texto: 'La guerra de los reinos', accion: () => estado(j, d, nombre, volver) }] : []));

    /* ---- Cada mañana ---- */
    const manana = (j: Juego): void => {
      const s = senoresDe(j), ge = g!, tab = t!;
      if (!s || !ge.empezada) return;
      // En paz, lo tuyo sigue dando.
      if (quieta(j)) { if (ge.propio) { ge.hoy = []; enfriar(ge); amanecerPropio(ge, tab, castillo(j)); j.guardar(); } return; }
      ge.antes = [...ge.parte.map((que) => ({ dia: ge.dia, que })), ...ge.antes].slice(0, RECUERDA);
      const harto = vasallosDe(ge, 'propio').filter((d) => ge.vasallos[d]!.animo > HARTO * 0.7), primera = ge.dia === 0, l = amanecer(ge, tab, { azar: Math.random, tregua: tregua(j), aparte });
      aviso = new Set();
      donde = '';
      enfriar(ge);
      registrar(ge, l);
      amanecerPropio(ge, tab, castillo(j));
      ge.parte = l.filter((x) => x.que !== 'renueva').map((x) => contar(x, tab));
      if (ge.propio && !ge.propio.cumbre && tab.reinos.every((d) => ge.vasallos[d]?.de === 'propio')) {
        ge.propio.cumbre = true; j.inventario.sumar(r.num(MONEDA), 300); fiesta(392, 523, 659, 784, 1047, 1319);
        j.avisar(`Todos los reinos le responden a ${PROPIO.nombre}. Mandaron 300 monedas entre todos, y una torta. La torta no llegó.`, 9000); j.guardar(); return;
      }
      // Antes de que un vasallo se levante, se lo ve venir.
      const [enojado] = vasallosDe(ge, 'propio').filter((d) => ge.vasallos[d]!.animo > HARTO * 0.7 && !harto.includes(d));
      if (enojado && !ge.calla) { j.avisar(`En ${enFrase(enojado)} están planchando el pendón viejo: están por levantarse. Una fiesta los calmaría.`, 7000); j.guardar(); return; }
      const que = titular(l, tab, (d) => s.conoce(d));
      if (que && !ge.calla) j.avisar(primera ? `Los reinos empezaron a moverse. ${que}` : que, 6000);
      j.guardar();
    };

    r.sistema({
      id: 'conquista',
      // En otra dimensión no hay tablero, pero lo guardado tiene que volver igual.
      guardar: () => g ?? crudo ?? undefined,
      cargar(_, d) { crudo = d; cargado = true; },
      iniciar(j) {
        const c = cosido(j);
        if (!cargado) crudo = null;
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        trama = null; t = null; g = null; terreno = null; antes = j.hora; espera = 0; donde = ''; callado = 4; aviso = new Set(); aparte = null;
        delete j.datos.conquista;
        if (c) {
          t = armar(c.tela.dominios, (d) => c.tela.lugar(d), c.tela.trece ? 4 : 3);
          g = crudo ? leer(crudo, t) : nuevo(t);
          crudo = null;
          pintarme();
          j.datos.conquista = {
            senor: (d) => g?.vasallos[d]?.de ?? null,
            fuerza: (a, b, z) => { const x = genteDe(g!, a), y = genteDe(g!, b); return (x + y ? x / (x + y) : 0.5) - (z && b === 'propio' && g!.propio?.obras[z] === 'torre' ? TORRE : 0); },
            batalla: (gana, pierde) => { if (!g!.empezada || quieta(j)) return ''; const s = batalla(g!, t!, gana, pierde), l = s.map((x) => contar(x, t!)); registrar(g!, s); anotar(l); return l.join(' '); },
            objetivos: (d) => blancos(j, d),
            frente: () => {
              const s = senoresDe(j);
              if (!s || !g?.empezada) return null;
              const l = libres(g, t!).flatMap((ataca) => blancos(j, ataca).filter((o) => o.dueno !== 'propio' || Math.random() < 0.4 + mio() * 0.03).filter((o) => s.conoce(ataca) || s.conoce(o.dueno)).slice(0, 2).map((o) => ({ ...o, ataca, vale: (o.capital ? 6 : 0) + (g!.campanas[ataca]?.contra === o.dueno ? 4 : 0) + Number(s.conoce(ataca) && s.conoce(o.dueno)) * 2 + Math.random() * 4 })));
              return l.sort((a, b) => b.vale - a.vale)[0] ?? null;
            },
            gobernar: (id) => gobierno(j, id),
            amenaza: () => { if (!g?.empezada) return null; const l = libres(g, t!).flatMap((ataca) => blancos(j, ataca).filter((o) => o.dueno === 'propio').map((o) => ({ ...o, ataca }))); return l[Math.floor(Math.random() * l.length)] ?? null; },
            sigue: (ataca, defiende, zona) => !!g && g.zonas[zona]?.de === defiende && !quieta(j) && objetivos(g, t!, ataca, { tregua: tregua(j) }).some((z) => z.id === zona),
            apartar: (zona) => { aparte = zona; },
            resolver: (ataca, zona, gana) => { if (!g?.empezada || quieta(j) || !g.zonas[zona]) return ''; const s = resolver(g, t!, ataca, zona, gana), l = s.map((x) => contar(x, t!)); registrar(g, s); podar(g); anotar(l); return l.join(' '); },
            en: (x, z) => { const q = comarca(j, x, z); return q ? { id: q.id, nombre: q.nombre, casa: q.de, dueno: g!.zonas[q.id]!.de, caliente: caliente(j, q.id) } : null; },
            peligro: (a, b) => {
              const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 10));
              for (let i = 0; i <= n; i++) { const q = comarca(j, a[0] + ((b[0] - a[0]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n); if (q && caliente(j, q.id)) return q.nombre; }
              return null;
            },
            rumor: (x, z) => { const q = comarca(j, x, z); return q && g!.empezada && !quieta(j) ? rumor(g!, t!, q.de, q.id, Math.random) : null; },
          } satisfies ConquistaViva;
        }
        reinos.leer = vista;
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5;
        antes = j.hora;
        const c = cosido(j);
        if (!g || !t || !c) { terreno?.liberar(); terreno = null; return; }
        if (nace) manana(j);
        if (!terreno) {
          const tab = t, s = senoresDe(j), plaza = (d: Reino): Vec3 | undefined => { const cultura = DOMINIOS.find((x) => x.id === d)!.ciudad; return cultura ? ((j.datos.ciudades as Ciudad[] | undefined) ?? []).find((q) => q.cultura === cultura)?.centro : undefined; };
          // Los señores se ubican al empezar: hasta entonces no se sabe dónde va el pendón de cada capital.
          if (!s) return;
          terreno = new Terreno(j, puestos(tab, tramaDe(j, c), (j.datos.puntadas as { x: number; z: number }[] | undefined) ?? [], ((j.datos.vecindad as Poblado[] | undefined) ?? []).map((p): Vec3 => p.centro), (id) => (id === idDe(tab.de.get(id)!.de, 4) ? plaza(tab.de.get(id)!.de) ?? s.sitio(tab.de.get(id)!.de) : null)), (id) => mando(j, id), (id) => cuenta(j, id), (id) => dice(j, id), (id) => gobierno(j, id));
        }
        terreno.actualizar(dt, !!fronterasDe(j)?.pelea, fronterasDe(j)?.campo ?? null);
        if (!j.creativo) pasar(j, dt);
        if (g.empezada || (espera -= dt) > 0) return;
        espera = 1;
        const s = senoresDe(j);
        if (s && t.reinos.some((d) => s.conoce(d))) { g.empezada = true; j.guardar(); }
      },
    });
  },
} satisfies Paquete;
