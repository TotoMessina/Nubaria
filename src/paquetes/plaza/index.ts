import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Interactuable, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { precioDe } from '../fama/reglas';
import { Orquesta } from '../feria/musica';
import { guardiasDe } from '../guardias/reglas';
import { VENTA } from '../muebleria/index';
import { ciudadesDe, type PropiedadesVivas } from '../propiedades/catalogo';
import { PRECIOS } from '../pueblo/economia';
import { Parada, Tarjeta } from '../trabajos/dibujo';
import { tratoDe } from '../trato/index';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { conquistaDe } from '../conquista/reglas';
import { anotar, decir as frase, elegir, type Hecho, type Tema } from './charlas';
import { Montaje, type Puestero } from './escena';
import { abierto, BIEN, entran, fiestaDe, GANGA, paga, plazo, surtir, tocaEl, vuelta, type Clase, type Puestos, type Venta } from './reglas';

const MONEDA = 'base:moneda', FESTIVO: Color = '#ff9f6b', FUEGO: readonly Color[] = ['#ffd36b', '#ff7d8f', '#8fd6cb', '#b7a6f2', '#ffb27a'];
/** Metros desde la plaza a los que se arma lo que se ve, y a los que se está en la fiesta. */
const SE_ARMA = 75, EN_FIESTA = 13;
/** Metros a los que alguien comenta y a los que se oye a dos que charlan, lo juntos que tienen que estar, y segundos entre un comentario y otro. */
const CERCA = 4.5, SE_OYE = 7, JUNTOS = 3.4, ENTRE = 32;
/** Las veces que se habla de la guerra de los reinos, si hay de qué. */
const GUERRA = 0.45;
/** Segundos entre fuegos, metros que suben, y segundos hasta que se anuncia lo de hoy: a la mañana hay otros avisos. */
const FUEGOS = 9, ALTURA = 15, ANUNCIO = 14;
/** Metros a los que se pisa un aro, y lo que deja una ronda bien bailada, una vez por fiesta. */
const PISA = 1.35, PREMIO = 'feria:farolito-amarillo', AMISTAD = 6;
/** Una misma cosa que se hizo muchas veces se comenta como una. */
const POR_FAMA: Readonly<Record<string, Tema>> = { reparto: 'reparto', viaje: 'viaje', caza: 'caza', jefe: 'jefe', propiedad: 'arreglo', magia: 'magia', torneo: 'torneo' };
const LOGROS: Readonly<Record<string, Tema>> = { faro: 'faro', cueva: 'cueva' };
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, metros = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface Guardado { dia: number; hechos: Hecho[]; /** Lo que se vende hoy, por ciudad. */ puestos: Puestos | null; /** Fiesta en la que ya se ganó la ronda. */ ronda: string; /** Las propiedades que ya se comentaron. */ mias?: string[] }
const nuevo = (): Guardado => ({ dia: 0, hechos: [], puestos: null, ronda: '' });

/** La vida de la plaza: un mercado y una fiesta por semana en cada ciudad, y gente que comenta lo que pasa. */
export default {
  id: 'plaza',
  requiere: ['base', 'ciudades', 'feria'],
  instalar(r) {
    let g = nuevo(), cargado = false, oyendo = false, juego: Juego | null = null, antes = 0, anuncio = 0, silencio = 0, reloj = 0, fuegos = 0, estrellas = 0, rato = 0;
    let montaje: Montaje | null = null, orquesta = new Orquesta(), tarjeta: Tarjeta | null = null;
    let ronda: { aros: Vec3[]; van: number; bien: number; falta: number; total: number; aro: Parada } | null = null;
    const dijeron = new Set<string>(), nombre = (id: string) => r.def(r.num(id)).nombre;
    const vecinoDe = (c: Ciudad) => pueblosVecinos.lista().find((v) => claveDe(v.t) === c.clave), lugarDe = (c: Ciudad) => vecinoDe(c)?.t.nombre ?? 'la ciudad';
    const hoy = (j: Juego): { c: Ciudad; clase: Clase }[] => ciudadesDe(j).flatMap((c, i) => { const clase = tocaEl(g.dia, i); return clase ? [{ c, clase }] : []; });
    const ahora = (j: Juego) => hoy(j).filter((x) => abierto(x.clase, j.hora));
    const conocida = (c: Ciudad): boolean => !!vecinoDe(c)?.e?.conocido;
    const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));
    const sumar = (tema: Tema, dato?: string, ciudad?: string): void => { g.hechos = anotar(g.hechos, { tema, dia: g.dia, ...(dato ? { dato } : {}), ...(ciudad ? { ciudad } : {}) }); };
    const enCreativo = () => !juego || juego.creativo;

    r.ficha({ id: 'plaza', capitulo: 'Pueblos', nombre: 'Mercado y fiesta de la plaza', objeto: 'feria:farolito-rojo', detalle: 'Cada ciudad tiene un día de mercado y una noche de fiesta por semana. En el mercado compran lo que ahí falta y siempre hay un mueble de oferta. En la fiesta se baila la ronda.', pista: 'Pasá seguido por las ciudades. El cuaderno avisa qué hay hoy.' });
    const titulo = (x: { c: Ciudad; clase: Clase }) => (x.clase === 'mercado' ? `Mercado en ${lugarDe(x.c)}` : `Fiesta en ${lugarDe(x.c)}`);
    r.nota({ id: 'plaza', renglones: (j) => hoy(j).filter((x) => conocida(x.c) && j.hora < (x.clase === 'mercado' ? 0.4 : 0.64)).map((x) => ({ titulo: titulo(x), detalle: x.clase === 'mercado' ? 'hoy, hasta la tarde' : abierto('fiesta', j.hora) ? 'ahora, en la plaza' : 'hoy, a la tarde', listo: abierto(x.clase, j.hora) })) });
    r.lugar({ id: 'plaza', lista: () => (juego ? ahora(juego).filter((x) => conocida(x.c)).map((x) => ({ id: `plaza:${x.c.clave}`, nombre: titulo(x), detalle: x.clase === 'mercado' ? 'Hasta la tarde' : fiestaDe(x.c.cultura).nombre.replace(/^./, (l) => l.toUpperCase()), pos: x.c.centro, signo: 'pueblo', color: FESTIVO, propio: true } as const)) : []) });

    /* ---- El mercado ---- */
    const pago = (cantidad: number, hay?: number): Pieza => ({ id: MONEDA, cantidad, ...(hay === undefined ? {} : { hay }) });
    const atender = (j: Juego, x: Puestero): void => {
      const c = montaje?.ciudad, p = g.puestos, inv = j.inventario;
      if (!c || montaje!.gente.indexOf(x) < 0) return;
      if (x.papel === 'toca') return musica(j, c, x);
      if (!p || p.ciudad !== c.clave) return;
      const oro = j.creativo ? Infinity : inv.cuentaDe(MONEDA), vale = () => g.puestos === p && !!montaje;
      const decir = (parrafos: string[], opciones: Dialogo['opciones'], tratos: Trato[] = []) => j.hablar({ nombre: x.nombre, oficio: x.oficio, color: FESTIVO, parrafos, opciones: [{ texto: 'Hasta luego' }, ...opciones], tratos });
      const listo = () => { acorde(988, 1319); j.eventos.emitir('contadores', undefined); j.guardar(); atender(j, x); };
      const cuanto = j.creativo ? [] : [`Tenés ${monedas(oro)}.`];
      if (x.papel === 'compra') {
        const quieren = p.compras.filter((q) => q.lotes > 0), lote = (id: string) => PRECIOS[id]![0], puede = quieren.filter((q) => entran(q, inv.cuentaDe(q.id)));
        return decir([quieren.length ? 'Acá de esto no hay, así que lo pago mejor que en los pueblos.' : 'Con esto tengo para toda la semana. ¡Gracias!', ...cuanto],
          puede.map((q) => { const n = entran(q, inv.cuentaDe(q.id)), k = n * lote(q.id), s = paga(q.id, n); return { texto: `Vender ${k} × ${nombre(q.id)}`, trato: { pide: [{ id: q.id, cantidad: k }], da: [pago(s)], detalle: `Quiere ${q.lotes * lote(q.id)} × ${nombre(q.id)}` }, accion: () => { if (!vale() || q.lotes < n || !inv.gastar(r.num(q.id), k)) return; q.lotes -= n; inv.sumar(r.num(MONEDA), s); listo(); } }; }),
          quieren.filter((q) => !puede.includes(q)).map((q) => ({ pide: [{ id: q.id, cantidad: q.lotes * lote(q.id), hay: inv.cuentaDe(q.id) }], da: [pago(paga(q.id, q.lotes))], detalle: `Quiere ${q.lotes * lote(q.id)} × ${nombre(q.id)}` })));
      }
      const ganga = x.papel === 'cosas' && p.ganga && !p.ganga.vendida ? p.ganga : null, precio = (v: Venta) => (v === p.ganga ? Math.round(precioDe(j, v.soles, 'bandada') * (1 - GANGA)) : v.soles);
      const l = [...(ganga ? [ganga] : []), ...(x.papel === 'comida' ? p.comida : p.cosas)].filter((v) => !v.vendida);
      const trato = (v: Venta): Trato => ({ pide: [pago(precio(v), ...(j.creativo ? [] : [oro]))], da: [{ id: v.id, cantidad: v.cantidad }], detalle: `${v.cantidad} × ${nombre(v.id)}${v === ganga ? `. De oferta: un ${Math.round(GANGA * 100)} % menos` : ''}` });
      decir([!l.length ? 'Me quedé sin nada. ¡Volvé la semana que viene!' : ganga ? `${nombre(ganga.id)}, con un solo dueño. Bueno, dos. A este precio no lo ves más.` : x.papel === 'comida' ? 'Recién hecho. Si no quema un poco, no es de hoy.' : 'Todo sirve. Algunas cosas, hasta para lo que fueron hechas.', ...cuanto],
        l.filter((v) => precio(v) <= oro).map((v) => ({ texto: `Comprar ${v.cantidad} × ${nombre(v.id)}`, trato: trato(v), accion: () => { if (!vale() || v.vendida || (!j.creativo && !inv.gastar(r.num(MONEDA), precio(v)))) return; v.vendida = true; inv.sumar(r.num(v.id), v.cantidad); listo(); } })),
        l.filter((v) => precio(v) > oro).map(trato));
    };

    /* ---- La fiesta ---- */
    const estaFiesta = (c: Ciudad) => `${c.clave}:${g.dia}`;
    const musica = (j: Juego, c: Ciudad, x: Puestero): void => {
      const f = fiestaDe(c.cultura), gano = g.ronda === estaFiesta(c);
      j.hablar({ nombre: x.nombre, oficio: x.oficio, color: FESTIVO, parrafos: [`¡Llegaste justo para ${f.nombre}! ${f.dice}`, ronda ? 'Seguí los aros, que yo sigo la música.' : `En la ronda se enciende un aro por vez alrededor de la plaza: hay que pisarlo antes de que se apague.${gano ? ' Hoy ya te luciste, pero se puede bailar igual.' : ''}`], opciones: [
        { texto: 'Hasta luego' },
        ...(ronda ? [] : [{ texto: gano ? 'Bailar otra ronda' : 'Bailar la ronda', accion: () => empezar(j, c) }]),
        { texto: 'Que toque otra', accion: () => { orquesta.cambiar(); j.avisar(`Suena «${orquesta.tonada.nombre}».`, 2500); } },
      ] });
    };
    const poner = (j: Juego): void => { if (!ronda) return; j.render.objetos.remove(ronda.aro.objeto); const p = ronda.aros[ronda.van]; if (p) { ronda.aro = new Parada(p, false, 1.2); j.render.objetos.add(ronda.aro.objeto); } };
    const empezar = (j: Juego, c: Ciudad): void => {
      const pos = j.jugador.pos, l = vuelta(j.mundo, c.centro), k = l.reduce((m, p, i) => (metros(p, pos) < metros(l[m]!, pos) ? i : m), 0), aros = [...l.slice(k), ...l.slice(0, k)];
      if (aros.length < 4) return j.avisar('Hoy hay demasiada gente en la plaza para hacer una ronda.', 3000);
      const falta = plazo(j.mundo, pos, aros[0]!) + 1.5;
      ronda = { aros, van: 0, bien: 0, falta, total: falta, aro: new Parada(aros[0]!, false, 1.2) };
      poner(j); acorde(523, 659, 784);
      j.avisar('¡Empieza la ronda! Seguí los aros de luz.', 3000);
    };
    const cortar = (j: Juego): void => { if (ronda) j.render.objetos.remove(ronda.aro.objeto); ronda = null; tarjeta?.pintar(null); };
    const bailar = (j: Juego, c: Ciudad, dt: number): void => {
      const q = ronda!, p = q.aros[q.van]!, { pos } = j.jugador, piso = Math.hypot(p[0] + 0.5 - pos[0], p[2] + 0.5 - pos[2]) < PISA && Math.abs(p[1] - pos[1]) < 1.8;
      q.aro.actualizar(dt);
      q.falta -= dt;
      if (metros(c.centro, pos) > 30) { cortar(j); return j.avisar('Dejaste la ronda. Se puede empezar otra cuando quieras.', 3000); }
      if (piso || q.falta <= 0) {
        if (piso) { q.bien++; sonar({ tono: 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][q.van % 8]! / 12), dura: 0.3, onda: 'triangle', volumen: 0.1 }); j.render.particulas.estallar([p[0], p[1] + 0.4, p[2]], { arriba: FUEGO[q.van % FUEGO.length]!, lado: '#fff3d6' }, 18); j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 4, fuente: 'plaza:ronda' }); }
        else sonar({ tono: 200, hasta: 150, dura: 0.2, onda: 'triangle', volumen: 0.07 });
        const sigue = q.aros[++q.van];
        if (!sigue) return acabar(j, c);
        q.falta = q.total = plazo(j.mundo, [p[0] + 0.5, p[1], p[2] + 0.5], sigue);
        poner(j);
      }
      (tarjeta ??= new Tarjeta()).pintar({ titulo: 'La ronda', grande: `${q.bien} de ${q.aros.length}`, parte: Math.max(0, q.falta / q.total), apura: q.falta < 1 });
    };
    const acabar = (j: Juego, c: Ciudad): void => {
      const { bien, aros } = ronda!, gano = bien >= Math.ceil(aros.length * BIEN), primera = g.ronda !== estaFiesta(c);
      cortar(j);
      if (!gano) return j.avisar(`Pisaste ${bien} de ${aros.length}. Nadie nació sabiendo: ¿otra?`, 4000);
      acorde(523, 659, 784, 1047, 1319);
      if (!primera) return j.avisar(`¡${bien} de ${aros.length}! Otra vez te aplauden todos.`, 4000);
      g.ronda = estaFiesta(c);
      if (!enCreativo()) { j.inventario.sumar(r.num(PREMIO), 2); vecinoDe(c)?.querer(j, AMISTAD); j.eventos.emitir('fama', { por: 'gente', puntos: 4 }); sumar('ronda', undefined, c.clave); }
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: 15, fuente: 'plaza:ronda' });
      j.avisar(`¡${bien} de ${aros.length}! Toda la plaza te aplaude, y te regalan dos farolitos de papel.`, 6000);
      j.guardar();
    };
    const lanzar = (j: Juego, [x, y, z]: Readonly<Vec3>): void => {
      const a = x + (Math.random() - 0.5) * 14, c = z + (Math.random() - 0.5) * 14, v = Math.max(0, 1 - metros([a, y, c], j.jugador.pos) / 60) * 0.1, color = () => FUEGO[Math.floor(Math.random() * FUEGO.length)]!;
      for (let i = 0; i < 3; i++) j.render.particulas.estallar([a + (Math.random() - 0.5) * 3, y + ALTURA + (Math.random() - 0.5) * 2, c + (Math.random() - 0.5) * 3], { arriba: color(), lado: color() }, 30);
      if (v > 0.01) sonar({ tono: 170, hasta: 60, dura: 0.45, onda: 'triangle', volumen: v });
    };

    /* ---- Lo que se comenta ---- */
    const marca = (quien: string, h: Hecho) => `${quien}|${h.tema}|${h.dato ?? ''}`;
    const tema = (ciudad: string, quien: string): Hecho | null => { const h = elegir(g.hechos, g.dia, ciudad, (x) => dijeron.has(marca(quien, x)), Math.random); if (h) dijeron.add(marca(quien, h)); return h; };
    const comentar = (j: Juego): void => {
      const { pos } = j.jugador, c = ciudadesDe(j).find((x) => metros(x.centro, pos) < 45);
      if (!c || j.jugador.montura || estrellas || ronda) return;
      const lejos = (q: Interactuable) => { const [a, b, d] = q.centro(); return Math.hypot(a - pos[0], b - pos[1] - 1, d - pos[2]); };
      const l = [...j.interactuables].filter((q) => q.persona?.id.startsWith('ciudad:') && !q.persona.ocupado && q.nombre && lejos(q) < SE_OYE).sort((a, b) => lejos(a) - lejos(b));
      for (const q of l) {
        const otro = l.find((x) => x !== q && metros(x.centro(), q.centro()) < JUNTOS);
        if (!otro && lejos(q) > CERCA) continue;
        // De la guerra se habla según quién mande y qué pasó de verdad. Cada quien, una vez por día.
        const yaDijo = dijeron.has(`${q.nombre}|guerra`), guerra = !yaDijo && Math.random() < GUERRA ? conquistaDe(j)?.rumor(c.centro[0], c.centro[2]) ?? null : null;
        if (guerra) dijeron.add(`${q.nombre}|guerra`);
        const h = guerra ? null : tema(c.clave, q.nombre!);
        if (!h && !guerra) continue;
        silencio = ENTRE;
        const entre = !!otro && (lejos(q) > CERCA || Math.random() < 0.6);
        q.persona!.reaccionar?.('asiente');
        tratoDe(j)?.expresar(q, entre ? '👂' : '💬');
        return j.avisar(entre ? `${q.nombre} a ${otro!.nombre}: «${guerra ?? frase(h!, 'entre', Math.random)}»` : `${q.nombre}: «${guerra ?? frase(h!, 'vos', Math.random)}»`, 5500);
      }
    };
    /** Mira lo que no se anuncia: compras y corridas. */
    const mirar = (j: Juego): void => {
      const suyas = (j.datos.propiedades as PropiedadesVivas | undefined)?.mias(), e = guardiasDe(j)?.estrellas ?? 0;
      if (suyas) {
        // La primera vez, lo que ya se tenía no es novedad.
        if (g.mias) for (const x of suyas) if (!g.mias.includes(x.clave)) sumar(x.clase === 'casa' ? 'casa' : 'negocio', x.clase === 'casa' ? undefined : x.nombre);
        g.mias = suyas.map((x) => x.clave);
      }
      if (e && !estrellas) { const c = ciudadesDe(j).find((x) => metros(x.centro, j.jugador.pos) < 90); if (c) sumar('guardia', undefined, c.clave); }
      estrellas = e;
    };

    const quitar = (j: Juego): void => {
      cortar(j);
      if (!montaje) return;
      const v = vecinoDe(montaje.ciudad), vida = v && pueblosVecinos.vida?.(v.t);
      if (vida) { vida.mercado = false; if (montaje.clase === 'fiesta') vida.fiesta = Math.min(vida.fiesta ?? 0, 1); }
      montaje.sacar(); montaje = null;
    };
    const armar = (j: Juego, c: Ciudad, clase: Clase): void => {
      if (clase === 'mercado' && g.puestos?.ciudad !== c.clave) g.puestos = surtir(c.clave, c.cultura, (id) => r.existe(id), VENTA.filter((m) => !m.fama), Math.random);
      montaje = new Montaje(j, c, clase, g.dia * 3 + ciudadesDe(j).indexOf(c), (x) => atender(j, x));
      orquesta = new Orquesta(); fuegos = 3; rato = 5;
    };

    r.sistema({
      id: 'plaza',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado> | null) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        if (juego) quitar(juego);
        // Si se sacó un paquete, lo que nombraba ya no está.
        if (g.puestos) { const p = g.puestos, hay = <T extends { id: string }>(l: readonly T[]) => l.filter((x) => r.existe(x.id)); g.puestos = { ...p, compras: hay(p.compras).filter((x) => PRECIOS[x.id]), comida: hay(p.comida), cosas: hay(p.cosas), ganga: p.ganga && r.existe(p.ganga.id) ? p.ganga : null }; }
        juego = j; antes = j.hora; anuncio = ANUNCIO; silencio = 12; reloj = 0; estrellas = 0;
        dijeron.clear();
        pueblosVecinos.comenta = (ciudad, quien) => { const h = Math.random() < 0.6 ? tema(ciudad, quien) : null; return h && frase(h, 'vos', Math.random); };
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        e.on('fama', ({ por, unica }) => {
          if (enCreativo()) return;
          if (unica?.startsWith('golpe:')) return sumar('golpe');
          if (por === 'vehiculo' && unica && r.existe(unica)) return sumar('vehiculo', nombre(unica).toLowerCase());
          const t = POR_FAMA[por]; if (t) sumar(t);
        });
        e.on('logro', ({ que }) => { const t = LOGROS[que]; if (t && !enCreativo()) sumar(t); });
        e.on('hazana', ({ id }) => { if (id.startsWith('misiones:') && !enCreativo()) sumar('mision'); });
        // Mientras se lee otra cosa, nadie comenta.
        e.on('aviso', ({ ms }) => { silencio = Math.max(silencio, ms / 1000 + 1); });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) { g.dia++; g.puestos = null; dijeron.clear(); anuncio = ANUNCIO; }
        antes = j.hora;
        silencio -= dt;
        if (j.estado !== 'juego') return;
        const { pos } = j.jugador;
        if ((reloj -= dt) <= 0) {
          reloj = 0.5;
          mirar(j);
          for (const x of hoy(j)) if (!g.hechos.some((h) => h.tema === x.clase && h.dia === g.dia && h.ciudad === x.c.clave)) sumar(x.clase, x.clase === 'fiesta' ? fiestaDe(x.c.cultura).nombre : undefined, x.c.clave);
          const x = ahora(j).filter((q) => metros(q.c.centro, pos) < SE_ARMA).sort((a, b) => metros(a.c.centro, pos) - metros(b.c.centro, pos))[0];
          if (montaje && (x?.c.clave !== montaje.ciudad.clave || x.clase !== montaje.clase)) { if (!x && metros(montaje.ciudad.centro, pos) < 30) j.avisar(montaje.clase === 'mercado' ? 'Los puestos levantan todo. Hasta la semana que viene.' : 'Se termina la fiesta, y cada uno a su casa.', 4000); quitar(j); }
          if (x && !montaje) armar(j, x.c, x.clase);
          if (silencio <= 0) comentar(j);
        }
        if (anuncio > 0 && (anuncio -= dt) <= 0) {
          const l = hoy(j).filter((x) => conocida(x.c) && j.hora < 0.3);
          if (l.length) j.avisar(`Hoy hay ${l.map((x) => (x.clase === 'mercado' ? `mercado en ${lugarDe(x.c)}` : `fiesta en ${lugarDe(x.c)}, a la tarde`)).join(' y ')}.`, 6000);
        }
        if (!montaje) return;
        const { ciudad: c, clase, musico } = montaje, v = vecinoDe(c), vida = v && pueblosVecinos.vida?.(v.t), d = metros(c.centro, pos);
        montaje.actualizar(dt);
        if (clase === 'mercado') { if (vida) vida.mercado = true; return; }
        if (vida) vida.fiesta = Math.max(vida.fiesta ?? 0, 2);
        if (musico) orquesta.actualizar(dt, metros(musico, pos));
        if (j.esNoche && (fuegos -= dt) <= 0) { fuegos = FUEGOS * (0.7 + Math.random() * 0.6); lanzar(j, c.centro); }
        if (ronda) bailar(j, c, dt);
        if (d < EN_FIESTA && (rato -= dt) <= 0) { rato = 10; j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 5, fuente: 'plaza:fiesta' }); j.eventos.emitir('necesidad', { cual: 'compania', puntos: 4, fuente: 'plaza:fiesta' }); }
      },
    });
  },
} satisfies Paquete;
