import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { asedioDe } from '../asedio/reglas';
import { bandosDe } from '../bandos/reglas';
import { rinde, vuelveA } from '../jardin';
import { idEtapa, idFruto } from '../jardin/cultivo';
import { type DefPlanta, plantas } from '../jardin/plantas';
import { rumboFrente } from '../muebles/rumbos';
import { rumboCama } from '../pueblo/casas';
import { alcanza, type Cosas, existentes, PRECIOS, sacar, total } from '../pueblo/economia';
import { alguienNuevo } from '../pueblo/gente';
import type { Puente } from '../pueblo/puente';
import { FALTAS } from '../pueblo/registro';
import { reinoDe } from '../reino/reglas';
import { Aldea, type Destino } from './escena';
import { acomodar, campo, igual, libres, type Puesto, recorrer, type Vista } from './lugares';
import * as M from './modelos';
import { alegrar, sobraDe, type Aldeano, amanecer, casoDe, type Clase, CLASES, comoAnda, conNombres, fallar, type Fallo, type FeudoVivo, GENTE, GRANERO, guardar, type Guardado, HARTO, IMPUESTOS, JERGON, leer, LLAMA, LLEGA, meta, MUELE, nuevo, partes, PESADO, PIEDRA, porciones, PORCIONES, preguntar, PREGUNTAS, promedio, respuesta, ritmo, TRABAJOS } from './reglas';

const MONEDA = 'base:moneda', VERDE = '#8fb35a', ORO = '#e0b354', TRIGO = 'jardin:trigo';
/** Metros a los que se ve a la gente, y segundos entre una mirada a las tierras y otra, de cerca y de lejos. */
const CERCA = 60, REVISA = 5, REVISA_LEJOS = 25;
/** Horas de trabajo; después se pasea, y de noche se duerme. */
const ENTRA = 0.03, SALE = 0.42;
type Opcion = Dialogo['opciones'][number];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));

/** Tus tierras: gente que vive alrededor de tu castillo, trabaja, paga y te pide justicia. */
export default {
  id: 'feudo',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, antes = 0, revisa = 0, llega = LLEGA / 3, vista: Vista | null = null;
    const etapas = new Map<number, { p: DefPlanta; e: number }>();
    const puestos = new Map<number, Clase>();
    const numeros = () => ({ jergon: r.num(JERGON), puerta: r.existe('pueblo:puerta') ? r.num('pueblo:puerta') : -1, piedra: r.num('base:pizarra'), puestos, esPlanta: (n: number) => etapas.has(n) });
    const listo = (j: Juego) => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    /** El trono, si ya manda en sus tierras. */
    const trono = (j: Juego): Vec3 | null => { const q = reinoDe(j); return q && q.rango >= 3 ? q.trono : null; };
    const puestoDe = (a: Aldeano): Puesto | undefined => vista?.puestos.find((p) => igual(p.pos, a.puesto));
    const aldea = new Aldea((j, a) => charlar(j, a));

    const mirar = (j: Juego, t: Vec3): void => {
      revisa = plano(t, j.jugador.pos) < CERCA ? REVISA : REVISA_LEJOS;
      vista = recorrer(j.mundo, t, numeros());
      acomodar(g.gente, vista);
    };

    /* ---- Trabajo ---- */
    /** Por qué alguien está parado, o vacío si está trabajando. */
    const parado = (a: Aldeano): string => {
      const p = puestoDe(a);
      return !p ? 'no tiene dónde trabajar' : total(g.granero) >= GRANERO ? 'el granero está lleno' : p.clase === 'molino' && !alcanza(g.granero, MUELE.usa) ? 'falta trigo en el granero' : '';
    };
    const cosechar = (j: Juego, p: Puesto): boolean => {
      for (const q of campo(p.pos)) {
        const e = j.mundo.dentro(...q) ? etapas.get(j.mundo.get(...q)) : undefined;
        if (e?.e !== 3) continue;
        j.ponerBloque(q, idEtapa(e.p, vuelveA(e.p)));
        guardar(g.granero, idFruto(e.p), rinde(e.p));
        if (plano(q, j.jugador.pos) < 24) j.render.particulas.estallar(q, { arriba: e.p.color, lado: e.p.hoja }, 6);
        return true;
      }
      return false;
    };
    const trabajar = (j: Juego, a: Aldeano, dt: number): void => {
      const p = puestoDe(a);
      if (!p || parado(a) || (a.avance += dt * ritmo(a)) < TRABAJOS[p.clase].cada) return;
      a.avance = 0;
      if (p.clase === 'campo') { if (!cosechar(j, p)) a.avance = TRABAJOS.campo.cada - 4; else a.vuelta++; return; }
      if (p.clase === 'molino') { sacar(g.granero, MUELE.usa); for (const [id, k] of Object.entries(MUELE.hace)) guardar(g.granero, id, k); }
      else for (const [id, k] of Object.entries(existentes(r, PIEDRA[a.vuelta % PIEDRA.length]!))) guardar(g.granero, id, k);
      a.vuelta++;
    };

    /* ---- Quién llega ---- */
    const cupo = (j: Juego): number => GENTE[(reinoDe(j)?.nivel ?? 0) as 0 | 1 | 2 | 3] ?? 0;
    const llegar = (j: Juego, dt: number): void => {
      const cama = vista?.camas.find((c) => !g.gente.some((a) => igual(a.casa, c)));
      if (!cama || j.esNoche || g.gente.length >= cupo(j) || (g.gente.length && promedio(g) < LLAMA) || (llega -= dt) > 0) return;
      llega = LLEGA;
      const p = j.datos.pueblo as Puente | undefined, usados = [...g.gente.map((a) => ({ nombre: a.nombre })), ...(p?.gente(j.jugador.pos) ?? []).map((x) => ({ nombre: x.p.datos.nombre }))];
      const d = alguienNuevo(usados as never, g.proximo, cama, Math.random), a: Aldeano = { id: g.proximo++, nombre: d.nombre, semilla: d.semilla, casa: cama, puesto: null, animo: 65, malos: 0, comio: true, avance: 0, vuelta: 0 };
      g.gente.push(a);
      acomodar(g.gente, vista!);
      acorde(523, 659, 784);
      j.eventos.emitir('experiencia', { puntos: 5 });
      j.eventos.emitir('logro', { que: 'aldeano' });
      j.avisar(`${a.nombre} viene a vivir a tus tierras.${a.puesto ? ` Va a trabajar en ${TRABAJOS[puestoDe(a)!.clase].donde}.` : ' Le falta dónde trabajar.'}`, 5000);
      listo(j);
    };

    /* ---- Charla ---- */
    const queja = (a: Aldeano): string => {
      if (g.pleito?.quienes.includes(a.id)) return '«Vine por el pleito. Espero que hoy se resuelva. Hay que decidirlo en el trono.»';
      if (!a.casa) return '«Me quedé sin techo. Un jergón en una casa con puerta y lámpara, no pido más.»';
      if (a.animo < HARTO) return g.impuesto === PESADO ? '«Trabajo todo el día y a la noche no me queda nada. Estoy pensando en irme.»' : '«Así no se puede seguir. Estoy pensando en irme.»';
      if (!a.comio) return '«Hoy no alcanzó la comida. En el granero se escucha el eco.»';
      if (g.impuesto === PESADO) return '«¿El impuesto? Pesado como piedra de moler. Y la piedra por lo menos hace harina.»';
      if (!a.puesto) return '«Me sobran manos y me falta trabajo. ¿No hay un campo para mí?»';
      const p = puestoDe(a)!, L: Record<Clase, string[]> = {
        campo: ['«El espantapájaros no asusta a nadie. Hay un cuervo que le duerme en el hombro.»', '«Si hay agua cerca de la tierra labrada, la cosecha viene sola. Casi.»'],
        molino: ['«Vuelta y vuelta. A la noche sueño que giro.»', '«Con harina rinde más el trigo: de dos salen cuatro panes.»'],
        cantera: ['«La piedra se parte por donde quiere. Yo le sugiero.»', '«Encontré carbón. Lo dejé en el granero, bien al fondo.»'],
      };
      return a.animo >= 75 && a.vuelta % 3 === 0 ? '«Se vive bien acá. Le escribí a mi familia para que venga, si hay lugar.»' : L[p.clase][(a.semilla + g.dia) % 2]!;
    };
    const charlar = (j: Juego, a: Aldeano): void => {
      if (!g.gente.includes(a)) return;
      const p = puestoDe(a), porque = parado(a);
      if (a.animo < HARTO) aldea.reaccionar(a, 'niega'); else if (a.animo >= 75) aldea.reaccionar(a, 'rie');
      j.hablar({
        nombre: a.nombre, oficio: p ? `Trabaja en ${TRABAJOS[p.clase].donde}` : 'Sin trabajo', color: VERDE,
        parrafos: [queja(a), ...(p && porque ? [`Ahora espera: ${porque}.`] : [])],
        avance: { texto: comoAnda(a.animo), parte: a.animo / 100 },
        opciones: [{ texto: 'Hasta luego' }, { texto: p ? 'Cambiarle el trabajo' : 'Darle un trabajo', accion: () => emplear(j, a) }],
      });
    };
    const emplear = (j: Juego, a: Aldeano): void => {
      const l = CLASES.filter((c) => TRABAJOS[c] && (vista?.puestos ?? []).some((p) => p.clase === c)), es = puestoDe(a);
      j.hablar({
        nombre: a.nombre, color: VERDE, parrafos: [l.length ? '«¿Dónde hago falta?»' : 'Todavía no hay dónde trabajar. Poné un espantapájaros en un campo sembrado, una muela o un banco de cantero.'],
        opciones: [{ texto: 'Dejarlo así' }, ...l.filter((c) => c !== es?.clase).map((c): Opcion => {
          const de = vista!.puestos.filter((p) => p.clase === c), va = de.find((p) => libres(p, g.gente) > 0);
          return { texto: TRABAJOS[c].nombre, ...(va ? { accion: () => { a.puesto = [...va.pos]; a.avance = 0; aldea.reaccionar(a, 'asiente'); listo(j); } } : { apagada: de.every((p) => p.falta) ? de[0]!.falta : 'No hay más lugar' }) };
        })],
      });
    };

    /* ---- El trono ---- */
    const decir = (j: Juego, nombre: string, parrafos: string[], opciones: Opcion[], mas: Partial<Dialogo> = {}) => j.hablar({ nombre, color: ORO, parrafos: parrafos.filter(Boolean), opciones, ...mas });
    /** Lo que más falta hace ahora. */
    const consejo = (j: Juego): string => {
      const v = vista, van = cupo(j), n = g.gente.length, dias = n ? porciones(g.granero) / n : 0;
      if (!v || !van) return 'Para que venga gente, tu castillo tiene que ser por lo menos un fortín.';
      if (!v.jergones.length) return 'Para que venga gente, hacé casas cerca del castillo, con puerta, lámpara y jergones de paja. Cada jergón es para una persona, y ocupa 4 de piso.';
      if (v.falta) return `Hay una casa con jergones que todavía no sirve: ${FALTAS[v.falta].replace('sus camas', 'sus jergones')}.`;
      const malo = v.puestos.find((p) => p.falta);
      if (malo) return `${TRABAJOS[malo.clase].nombre}: ${malo.falta}.`;
      if (g.gente.some((a) => !a.puesto)) return 'Hay gente sin trabajo. Poné un espantapájaros en un campo sembrado, una muela o un banco de cantero.';
      if (n && dias < 1) return 'Falta comida: cada persona come una porción por día. Sembrá más o dejá comida en el granero.';
      if (g.impuesto === PESADO) return 'Con este impuesto la gente se va a ir en unos días.';
      if (n < van && v.camas.length <= n) return `Hay lugar para ${van - n} más: faltan jergones.`;
      return n >= van && van < GENTE[3] ? 'Con un castillo mejor entra más gente.' : '';
    };
    const tierras = (j: Juego, volver: () => void): void => {
      const t = trono(j);
      if (!t) return;
      mirar(j, t);
      const n = g.gente.length, dias = Math.floor(porciones(g.granero) / (n || 1)), otra = () => tierras(j, volver), pagan = g.gente.filter((a) => a.puesto).length, i = IMPUESTOS[g.impuesto]!, p = g.pleito;
      decir(j, 'Tus tierras', [
        n ? `Viven ${n} de ${cupo(j)} personas, y ${pagan === n ? 'todas trabajan' : `${pagan} ${pagan === 1 ? 'trabaja' : 'trabajan'}`}.` : 'Todavía no vive nadie.',
        n ? `Impuesto ${i.nombre.toLowerCase()}: ${monedas(pagan * i.monedas)} por día.` : '',
        n || total(g.granero) ? `En el granero hay ${total(g.granero)} de ${GRANERO} cosas${n ? `, ${dias ? `y comida para ${dias} ${dias === 1 ? 'día' : 'días'}` : 'pero no alcanza la comida'}` : ''}.` : '',
        consejo(j),
      ], [
        { texto: 'Volver', accion: volver },
        ...(p ? [{ texto: `Escuchar un pleito: ${casoDe(p).tema.toLowerCase()}`, ...(j.esNoche ? { apagada: 'De noche la gente duerme' } : {}), accion: () => juzgar(j, otra) }] : []),
        { texto: 'Cambiar el impuesto', accion: () => cobrar(j, otra) },
        { texto: 'Granero', accion: () => granero(j, otra) },
        ...(n ? [{ texto: 'Quién vive acá', accion: () => decir(j, 'Tu gente', g.gente.map((a) => { const q = puestoDe(a), x = parado(a); return `${a.nombre}: ${comoAnda(a.animo).toLowerCase()}. ${q ? `Trabaja en ${TRABAJOS[q.clase].donde}${x ? `, pero ${x}` : ''}` : 'No tiene trabajo'}.${a.casa ? '' : ' No tiene techo.'}`; }), [{ texto: 'Volver', accion: otra }]) }] : []),
      ], n ? { avance: { texto: `Ánimo: ${comoAnda(promedio(g)).toLowerCase()}`, parte: promedio(g) / 100 } } : {});
    };
    const cobrar = (j: Juego, volver: () => void): void => {
      const hacia = (k: number) => comoAnda(Math.round(g.gente.reduce((s, a) => s + meta(a, k), 0) / (g.gente.length || 1))).toLowerCase();
      decir(j, 'El impuesto', ['Lo paga cada persona que trabaja, todos los días. El ánimo no cambia de golpe: tarda unos días.', ...(g.gente.length ? IMPUESTOS.map((x, k) => `${x.nombre}: la gente va a estar ${hacia(k)}.`) : []), g.impuesto === PESADO ? 'A la Bandada no le gustan los señores que aprietan.' : ''], [
        { texto: 'Dejarlo así', accion: volver },
        ...IMPUESTOS.map((x, k): Opcion => ({ texto: `${x.nombre}: ${x.monedas ? `${monedas(x.monedas)} por persona` : 'nada'}`, ...(k === g.impuesto ? { apagada: 'Es el de ahora' } : {}), accion: () => { const sube = k > g.impuesto; g.impuesto = k; for (const a of g.gente) aldea.reaccionar(a, sube ? 'niega' : 'rie'); sonar({ tono: sube ? 330 : 660, dura: 0.3, onda: 'triangle', volumen: 0.08 }); listo(j); volver(); } })),
      ]);
    };
    const granero = (j: Juego, volver: () => void): void => {
      const d = g.granero, otra = () => granero(j, volver), nombre = (id: string) => r.def(r.num(id)).nombre.toLowerCase(), deCasa = (id: string) => id in PORCIONES || id === TRIGO;
      const llevar = (vale: (id: string) => boolean) => { for (const [id, k] of Object.entries(d)) if (vale(id)) { j.inventario.sumar(r.num(id), k); delete d[id]; } acorde(420, 560); listo(j); otra(); };
      const sobra = Object.keys(d).filter((id) => !deCasa(id)), trae = j.inventario.sinFin ? [] : [...new Set(j.inventario.casillas.filter((c) => c.num && c.k).map((c) => r.def(c.num).id as string))].filter(deCasa);
      decir(j, 'Granero', [
        Object.keys(d).length ? Object.entries(d).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ') + '.' : 'Está vacío.',
        'Acá va lo que hace tu gente. Cada persona come una porción por día, y la muela usa el trigo.',
      ], [
        { texto: 'Volver', accion: volver },
        ...(sobra.length ? [{ texto: 'Llevar los materiales', accion: () => llevar((id) => !deCasa(id)) }] : []),
        ...(Object.keys(d).some(deCasa) ? [{ texto: 'Llevar todo, también la comida', accion: () => llevar(() => true) }] : []),
        ...(trae.length ? [{ texto: 'Dejar toda tu comida y tu trigo', accion: () => { for (const id of trae) { const k = guardar(d, id, j.inventario.cuentaDe(id)); if (k) j.inventario.gastar(r.num(id), k); } acorde(560, 420); listo(j); otra(); } }] : []),
      ], { avance: { texto: `${total(d)} de ${GRANERO}`, parte: Math.min(1, total(d) / GRANERO) } });
    };

    /* ---- Pleitos ---- */
    const juzgar = (j: Juego, volver: () => void): void => {
      const p = g.pleito;
      if (!p) return volver();
      const c = casoDe(p), l = partes(g, p), otra = () => juzgar(j, volver), quedan = PREGUNTAS - p.hechas.length, testigo = g.gente.find((a) => !p.quienes.includes(a.id));
      const quien = (q: number) => (q === 2 ? (testigo?.nombre ?? 'Alguien de la guardia') : l[q]!.nombre), hay = j.inventario.cuentaDe(MONEDA);
      const resolver = (f: Fallo) => () => {
        if (f === 'paga' && !j.inventario.gastar(r.num(MONEDA), c.cuesta)) return;
        const justo = fallar(g, f), gana = typeof f === 'number' ? l[f]! : null, pierde = typeof f === 'number' ? l[1 - f]! : null;
        if (justo !== null) bandosDe(j)?.hecho(justo ? 'justicia' : 'injusticia');
        if (justo) j.eventos.emitir('experiencia', { puntos: 6 });
        if (gana) aldea.reaccionar(gana, 'rie'); else for (const a of l) aldea.reaccionar(a, f === 'paga' ? 'asiente' : 'niega');
        if (pierde) aldea.reaccionar(pierde, justo ? 'asiente' : 'enoja');
        if (justo === false) acorde(330, 294, 262); else acorde(523, 659, 784);
        listo(j);
        decir(j, c.tema, [justo ? `${pierde!.nombre} mira para abajo: «Está bien. Es verdad.» Fue justo, y tu gente lo sabe.` : justo === false ? `${pierde!.nombre} se va sin decir nada. A la tarde se supo todo: tenía razón. A tu gente no le gustó.` : f === 'paga' ? `«¿De su bolsillo?» Se miran, se ríen y se van caminando juntos. Quién tenía razón, no se supo.` : 'Mitad para cada parte. Nadie se fue contento, pero nadie se fue gritando.'], [{ texto: 'Que pase el que sigue', accion: volver }]);
      };
      decir(j, c.tema, [
        ...c.dice.map((t, i) => `${l[i]!.nombre}: ${conNombres(t, l)}`), ...p.hechas.map((q) => `${quien(q)}${q === 2 ? ', que mira de afuera' : ''}: ${conNombres(respuesta(p, q), l)}`),
        quedan ? `Podés hacer ${quedan === 1 ? 'una pregunta más' : `${quedan} preguntas`} antes de decidir.` : 'Ya escuchaste bastante. ¿Quién tiene razón?',
      ], [
        { texto: 'Pensarlo un rato', accion: volver },
        ...(quedan ? [0, 1, 2].filter((q) => !p.hechas.includes(q)).map((q): Opcion => ({ texto: q === 2 ? 'Llamar a un testigo' : `Preguntarle más a ${quien(q)}`, accion: () => { preguntar(p, q); listo(j); otra(); } })) : []),
        ...([0, 1] as const).map((f): Opcion => ({ texto: `Darle la razón a ${l[f]!.nombre}`, accion: resolver(f) })),
        { texto: 'Partir la diferencia', accion: resolver('mitad') },
        { texto: `Arreglarlo de tu bolsillo (${monedas(c.cuesta)})`, ...(hay < c.cuesta ? { apagada: 'No te alcanza' } : {}), accion: resolver('paga') },
      ]);
    };

    /* ---- Bloques ---- */
    const madera = { arriba: '#8a6440', lado: '#5f4329', pisada: 'madera', dureza: 0.5 } as const;
    r.bloque({ id: JERGON, nombre: 'Jergón de paja', ...madera, arriba: '#d8b765', modelo: M.jergon, giro: rumboCama, miniatura: M.jergonChico, detalle: 'En una casa cerca de tu castillo, con puerta y lámpara, trae a alguien a vivir en tus tierras' });
    r.receta({ da: JERGON, cantidad: 1, pide: { 'base:tabla': 2, 'base:fronda': 4 } });
    const COMO: Record<Clase, { modelo: typeof M.muela; miniatura: typeof M.muela; detalle: string; pide: Record<string, number> }> = {
      campo: { modelo: M.espantapajaros, miniatura: M.espantapajarosChico, detalle: 'Marca un campo: tu gente cosecha lo que sembraste hasta 5 bloques alrededor. Dos lugares de trabajo', pide: { 'base:tronco': 3, 'base:fronda': 2, 'base:nubita': 1 } },
      molino: { modelo: M.muela, miniatura: M.muelaChica, detalle: 'Tu gente muele el trigo del granero: de 2 salen 4 de harina. Un lugar de trabajo', pide: { 'base:pizarra': 5, 'base:tronco': 2 } },
      cantera: { modelo: M.cantera, miniatura: M.canteraChica, detalle: 'Ponelo donde haya piedra cerca. Tu gente saca piedra, arcilla y carbón, sin romper nada. Dos lugares de trabajo', pide: { 'base:tabla': 3, 'base:pizarra': 4 } },
    };
    for (const k of CLASES) {
      const { modelo, miniatura, detalle, pide } = COMO[k], id = TRABAJOS[k].bloque;
      r.bloque({ id, nombre: { campo: 'Espantapájaros', molino: 'Muela', cantera: 'Banco de cantero' }[k], ...madera, choca: true, modelo, giro: rumboFrente, miniatura, detalle, alUsar(j, pos) {
        if (j.jugador.agachado) return false;
        const t = trono(j);
        if (!t) { j.avisar('Va a servir cuando seas señor de tus tierras: ahí tu gente trabaja acá.', 4000); return true; }
        mirar(j, t);
        const p = vista!.puestos.find((x) => igual(x.pos, pos)), quienes = g.gente.filter((a) => igual(a.puesto, pos)).map((a) => a.nombre);
        j.avisar(!p ? 'Queda lejos de tu trono: tus tierras llegan hasta 48 metros.' : p.falta ? `Todavía no sirve: ${p.falta}.` : quienes.length ? `Acá ${quienes.length > 1 ? 'trabajan' : 'trabaja'} ${quienes.join(' y ')}.` : 'Está listo. Falta quien trabaje acá.', 4500);
        return true;
      } });
      puestos.set(r.num(id), k);
      r.receta({ da: id, cantidad: 1, pide });
    }
    r.ficha({ id: 'feudo', capitulo: 'Viajes', nombre: 'Tus tierras', objeto: JERGON, detalle: 'Con un castillo y el rango de señor, los jergones traen gente. Trabaja en campos, muelas y canteras, paga el impuesto que pongas y trae sus pleitos al trono.', pista: 'Un castillo sin gente es una casa grande y fría' });
    r.nota({ id: 'feudo', renglones: (j) => {
      const t = trono(j);
      if (!t || plano(t, j.jugador.pos) > CERCA) return [];
      const dudan = g.gente.filter((a) => a.malos > 0);
      return [
        ...(g.pleito && !j.esNoche ? [{ titulo: 'Pleito:', detalle: `${partes(g, g.pleito).map((a) => a.nombre).join(' y ')} esperan en el trono`, listo: true }] : []),
        ...(dudan.length ? [{ titulo: 'Se quiere ir:', detalle: dudan.map((a) => a.nombre).join(', '), listo: false }] : []),
      ];
    } });

    const manana = (j: Juego): void => {
      const m = amanecer(g, Math.random), dicen: string[] = [];
      if (m.seFue) dicen.push(`${m.seFue.nombre} se fue de tus tierras${m.seFue.casa ? '' : ': no tenía techo'}.`);
      if (m.dudan.length) dicen.push(`${m.dudan.map((a) => a.nombre).join(' y ')} ${m.dudan.length > 1 ? 'piensan' : 'piensa'} en irse.`);
      if (m.cobro) dicen.push(`Impuesto: entraron ${monedas(m.cobro)}.`);
      if (m.hambre && g.gente.length) dicen.push(`No alcanzó la comida para ${m.hambre} ${m.hambre === 1 ? 'persona' : 'personas'}.`);
      if (m.vencio) dicen.push('Nadie escuchó el pleito, y lo arreglaron a los gritos.');
      if (m.pleito) dicen.push('Hay un pleito para resolver en el trono.');
      if (g.impuesto === PESADO && m.cobro) bandosDe(j)?.hecho('apretar');
      if (dicen.length) j.avisar(`En tus tierras: ${dicen.join(' ')}`, 7000);
    };

    r.sistema({
      id: 'feudo',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        g.granero = existentes(r, g.granero as Cosas);
        aldea.olvidar();
        for (const p of plantas) for (const e of [1, 2, 3] as const) if (r.existe(idEtapa(p, e))) etapas.set(r.num(idEtapa(p, e)), { p, e });
        vista = null; revisa = 0; antes = j.hora; llega = LLEGA / 3;
        const valen = (l: Cosas): number => Math.floor(Object.entries(l).reduce((s, [id, k]) => s + (PRECIOS[id] ? (k / PRECIOS[id]![0]) * PRECIOS[id]![1] : 0), 0));
        const vivo: FeudoVivo = {
          get caja() { return g.caja; },
          get valientes() { return trono(j) ? Math.min(2, Math.floor(g.gente.filter((a) => a.animo >= 75).length / 2)) : 0; },
          sobra: () => (trono(j) ? valen(sobraDe(g)) : 0),
          venderSobra() { if (!trono(j)) return 0; const l = sobraDe(g), n = valen(l); if (n) sacar(g.granero, l); return n; },
          festejar(n) { for (const a of g.gente) alegrar(a, n); },
          vaciar() { const k = g.caja; g.caja = 0; return k; },
          opciones: (volver) => (trono(j) ? [{ texto: g.pleito ? 'Tus tierras (hay un pleito)' : 'Tus tierras', accion: () => tierras(j, volver) }] : []),
          resumen: () => (!trono(j) ? '' : g.gente.length ? `En tus tierras ${g.gente.length === 1 ? 'vive 1 persona' : `viven ${g.gente.length} personas`}. Ánimo: ${comoAnda(promedio(g)).toLowerCase()}.` : 'En tus tierras todavía no vive nadie.'),
        };
        j.datos.feudo = vivo;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('mundo:listo', () => { (j.datos.pueblo as Puente | undefined)?.pasan.push(() => aldea.cuerpos); });
        const pronto = ({ pos }: { pos: Vec3 }) => { const t = trono(j); if (t && plano(pos, t) < 70) revisa = Math.min(revisa, 1); };
        j.eventos.on('bloque:poner', pronto);
        j.eventos.on('bloque:romper', pronto);
      },
      actualizar(j, dt) {
        const t = trono(j), nace = j.hora < antes - 0.5;
        antes = j.hora;
        // Sin trono todo queda como estaba, esperando.
        if (!t) { if (vista) { vista = null; aldea.liberar(j); } return; }
        if ((revisa -= dt) <= 0 || !vista) mirar(j, t);
        if (nace && g.gente.length) manana(j);
        llegar(j, dt);
        const guerra = !!asedioDe(j)?.pelea, labura = !guerra && j.hora > ENTRA && j.hora < SALE;
        if (labura) for (const a of g.gente) trabajar(j, a, dt);
        const cerca = plano(t, j.jugador.pos) < CERCA, salon = reinoDe(j)?.salon;
        aldea.actualizar(j, g.gente, (a): Destino | null => {
          if (!cerca) return null;
          // Con la hueste en la puerta, cada cual se guarda en su casa.
          if (guerra) return a.casa ? { hace: 'espera', donde: a.casa, radio: 1.6 } : null;
          if (j.esNoche && a.casa) return { hace: 'duerme', donde: a.casa, radio: 1.6 };
          if (!j.esNoche && g.pleito?.quienes.includes(a.id)) return { hace: 'espera', donde: t, radio: 3.4, vale: salon ? (p) => salon.has(j.mundo.indice(...p)) && plano(p, t) > 1.2 : undefined, mejor: (p) => { const a = rumboFrente(j.mundo, t); return (p[0] - t[0]) * Math.sin(a) + (p[2] - t[2]) * Math.cos(a) >= 1.5; } };
          const p = puestoDe(a);
          if (labura && p) return { hace: 'trabaja', gesto: ({ campo: 'cava', molino: 'muele', cantera: 'pica' } as const)[p.clase], donde: p.pos, radio: p.clase === 'campo' ? 4 : 1.6 };
          return { hace: 'pasea', donde: a.casa ?? t, radio: 9 };
        }, dt);
      },
    });
  },
} satisfies Paquete;
