import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import { Vecino } from '../habitantes/vecino';
import { ABIERTO } from '../cofres/ruinas';
import { metros } from '../mapa/bitacora';
import { celdaDe } from '../pueblo/caminos';
import { rumboCama } from '../pueblo/casas';
import type { Cosas } from '../pueblo/economia';
import { FiguraPoblador } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { mercado, mercadoChico } from '../pueblo/modelos';
import { Poblador, type Entorno } from '../pueblo/poblador';
import { puenteDe } from '../pueblo/puente';
import { anotar } from '../pueblo/vida';
import { crearAzar } from '../../motor/azar';
import { haciaDonde } from '../vecindad/index';
import { chico } from '../vecindad/modelos';
import { actual, avanzar, completa, disponibles, estadoNuevo, guardadoNuevo, lista, mercaderia, surtido, type Estado, type Guardado } from './historia';
import { CAMPANA, PETALOS, POLEN, TALLO, TOLDO, type Capitulo, type Historia } from './historias';
import { campana } from './modelos';
import { instalar, pendiente, pisado, quitar, trazar, type Sitio } from './trazado';

type Opciones = Dialogo['opciones'];
const MONEDA = 'base:moneda';
/** Metros a los que se llega, a los que se dibuja la gente y a los que hay que estar para ver la obra. */
const LLEGA = 22, SE_VE = 70;
/** Segundos por bloque de una obra, y cada cuántas mañanas alguien cuenta de un lugar que no se vio. */
const POR_BLOQUE = 0.05, RUMOR = 4;
/** No se puede fundar un pueblo más cerca que esto. */
const SEPARACION = 36;
/** Lo que dice la gente que volvió. */
const DICEN: Record<Historia['id'], readonly string[]> = {
  villa: ['Vi la luz desde tres islas más allá. Pensé que me lo imaginaba.', 'Mi cama está en el mismo lugar que cuando era chico el mundo.', 'Casilda dice que no lloró cuando llegamos. No le discutimos.', 'De noche dejamos todas las ventanas prendidas. Por las dudas.'],
  mercado: ['Mirá todo lo que quieras. Tocar cuesta una moneda. Es broma. Casi siempre.', 'Acá arriba no hay vecinos que se quejen del ruido.', 'El globo pierde un poquito. No se lo digas a Baltasar.', 'Mañana cambio todo el puesto. O pasado. Vos vení mañana.'],
  jardin: [],
};

interface Visita { p: Poblador; figura: FiguraPoblador; charla: Interactuable }
interface Lugar { h: Historia; s: Sitio; e: Estado; quien: Vecino; gente: Visita[]; cola: [number, number][] | null; espera: number; total: number }

/** Tres lugares con historia en las islas de afuera: un pueblo abandonado, un mercado colgado de globos y un jardín de flores gigantes. */
export default {
  id: 'leyendas',
  requiere: ['base', 'archipielago', 'corrientes', 'cuevas', 'cofres', 'liquidos', 'jardin', 'muebles', 'habitantes', 'mapa', 'pueblo', 'vecindad'],
  instalar(r) {
    let g: Guardado = guardadoNuevo(), cargado = false, lugares: Lugar[] = [], antes = 0, aviso = 0;
    const nombre = (id: string) => r.def(r.num(id)).nombre;
    const existe = (id: string) => r.existe(id);
    const enPos = (p: Vec3) => lugares.find((l) => metros(l.s.centro, p) < l.s.radio + 4);

    const petalo = { textura: 'lana', pisada: 'blanda', dureza: 0.3, rebote: 0.92 } as const, deJardin = 'Mullido: si le caés encima, rebotás. Sale de las flores gigantes';
    r.bloque({ ...petalo, id: PETALOS[0], nombre: 'Pétalo rosa', arriba: '#f58fb8', lado: '#e87aa8', detalle: deJardin });
    r.bloque({ ...petalo, id: PETALOS[1], nombre: 'Pétalo dorado', arriba: '#f7c04a', lado: '#e8a93a', detalle: deJardin });
    r.bloque({ ...petalo, id: PETALOS[2], nombre: 'Pétalo azul', arriba: '#7fa8f5', lado: '#6a92e6', detalle: deJardin });
    r.bloque({ ...petalo, id: POLEN, nombre: 'Polen gigante', arriba: '#ffe08a', lado: '#f2c95f', brillo: 0.25 });
    r.bloque({ id: TALLO, nombre: 'Tallo gigante', arriba: '#7fb06a', lado: '#5f9150', textura: 'corteza', pisada: 'madera', dureza: 0.7 });
    r.bloque({ id: CAMPANA, nombre: 'Campana', arriba: '#c9973f', lado: '#6d4a2e', pisada: 'madera', dureza: 0.6, modelo: campana, giro: () => 0, miniatura: chico(campana), detalle: 'Clic derecho para que suene. Se escucha de isla a isla', alUsar(j, [x, y, z]) {
      [[523, 1.8, 0.12], [1046, 1.2, 0.05], [1318, 0.9, 0.03], [523, 1.8, 0.07]].forEach(([tono, dura, volumen], i) => sonar({ tono: tono!, dura: dura!, volumen: volumen!, demora: i === 3 ? 0.8 : 0 }));
      j.render.particulas.estallar([x, y, z], { arriba: '#ffe3a6', lado: '#c9973f' }, 8);
      return true;
    } });
    r.bloque({ id: TOLDO, nombre: 'Puesto del aire', arriba: '#ff9e7a', lado: '#efe3c8', pisada: 'madera', dureza: 0.8, colocable: false, suelta: { 'base:tabla': 1 }, modelo: mercado, giro: rumboCama, miniatura: mercadoChico, alUsar(j, p) { const l = enPos(p); if (l?.h.id === 'mercado') vender(j, l); return true; } });

    // La última: se acomoda a todo lo demás, y así las partidas empezadas no notan más cambio que éste.
    r.etapa({ id: 'leyendas', orden: 100, borde: 'solo', lejos: 'no', generar: trazar });

    /* ---- Charlas ---- */
    const piezas = (c: Cosas, j?: Juego): Pieza[] => Object.entries(c).map(([id, cantidad]) => ({ id, cantidad, ...(j ? { hay: j.inventario.cuentaDe(id) } : {}) }));
    const enumerar = (c: Cosas) => Object.entries(c).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ');
    const tiene = (j: Juego, c: Cosas): Cosas => Object.fromEntries(Object.keys(c).map((id) => [id, j.inventario.cuentaDe(id)]));
    const trato = (j: Juego, c: Capitulo): Trato => ({ pide: piezas(c.pide, j), da: [...piezas(c.premio), ...(c.corazon ? [{ signo: '♥', color: '#ff5a4a', que: 'Un corazón más', cantidad: 1 } as Pieza] : [])], detalle: `Para ${c.obra}` });
    const refrescar = (j: Juego) => { for (const l of lugares) l.quien.llama = !!actual(l.h, l.e) && (!l.e.aceptado || lista(l.h, l.e, tiene(j, actual(l.h, l.e)!.pide))); };
    const listo = (j: Juego) => { refrescar(j); j.eventos.emitir('contadores', undefined); j.eventos.emitir('inventario', undefined); j.guardar(); };
    const voz = (tono: number) => [1, 1.2, 0.9, 1.1].forEach((k, i) => sonar({ tono: tono * k, dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
    const decir = (j: Juego, { h, e }: Lugar, parrafos: string[], opciones: Opciones, tratos: Trato[] = []) => {
      voz(h.quien.voz);
      j.hablar({ nombre: h.quien.nombre, color: h.color, oficio: h.oficio, avance: { texto: `${h.nombre}: ${e.cap} de ${h.capitulos.length}`, parte: e.cap / h.capitulos.length }, parrafos, opciones, tratos });
    };
    const hablar = (j: Juego, l: Lugar): void => {
      const { h, e } = l, c = actual(h, e), tienda: Opciones = h.id === 'mercado' ? [{ texto: 'Ver qué hay hoy', accion: () => vender(j, l) }] : [];
      if (e.obra !== null) return decir(j, l, [`Esperá, que están terminando ${h.capitulos[e.obra]!.obra}. ¡Mirá eso!`], [{ texto: 'Miro' }, ...tienda]);
      if (!c) return decir(j, l, h.final, [{ texto: 'Hasta luego' }, ...tienda]);
      if (!e.aceptado) return decir(j, l, c.pedido, [{ texto: 'Contá conmigo', accion: () => { e.aceptado = true; listo(j); } }, { texto: 'Ahora no' }, ...tienda], [trato(j, c)]);
      if (!lista(h, e, tiene(j, c.pide))) return decir(j, l, [c.espera], [{ texto: 'Sigo en eso' }, ...tienda], [trato(j, c)]);
      decir(j, l, ['¿Es todo para mí? A ver…'], [{ texto: 'Entregar', trato: trato(j, c), accion: () => entregar(j, l, c) }, { texto: 'Todavía no' }, ...tienda]);
    };
    const entregar = (j: Juego, l: Lugar, c: Capitulo): void => {
      const { h, e } = l;
      if (!lista(h, e, tiene(j, c.pide))) return hablar(j, l);
      for (const [id, k] of Object.entries(c.pide)) j.inventario.gastar(r.num(id), k);
      for (const [id, k] of Object.entries(c.premio)) j.inventario.sumar(r.num(id), k);
      if (c.corazon) j.sumarCorazon();
      avanzar(e);
      l.cola = null;
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.08, demora: i * 0.1 }));
      if (completa(h, e)) anotar(puenteDe(j).reino.vida, h.diario);
      listo(j);
      decir(j, l, [...c.gracias, `Recibiste: ${[enumerar(c.premio), c.corazon ? 'un corazón más' : ''].filter(Boolean).join(' y ')}.`], [{ texto: 'Quiero ver cómo queda' }]);
    };

    /* ---- Mercado ---- */
    const hoy = (j: Juego, l: Lugar) => mercaderia(j.semilla, g.dia, surtido(l.e.cap), existe);
    const vender = (j: Juego, l: Lugar): void => {
      const quedan = hoy(j, l).filter(([id]) => !g.comprado.includes(id)), hay = j.inventario.cuentaDe(MONEDA);
      const oferta = ([id, k, d]: (typeof quedan)[number]): Trato => ({ pide: [{ id: MONEDA, cantidad: d, hay }], da: [{ id, cantidad: k }], detalle: `${k} × ${nombre(id)}` });
      decir(j, l, [quedan.length ? 'Todo a la vista, todo con garantía hasta que lo toque. Mañana hay otras cosas.' : 'Me dejó sin nada. Vuelva mañana, que esta noche salgo a buscar más.'], [
        { texto: 'Hasta luego' },
        ...quedan.filter(([, , d]) => hay >= d).map((o) => ({ texto: `Comprar ${nombre(o[0])}`, trato: oferta(o), accion: () => {
          if (j.inventario.gastar(r.num(MONEDA), o[2])) { j.inventario.sumar(r.num(o[0]), o[1]); g.comprado.push(o[0]); [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 })); listo(j); }
          vender(j, l);
        } })),
      ], quedan.filter(([, , d]) => hay < d).map(oferta));
    };

    /* ---- Gente que vuelve ---- */
    const traer = (j: Juego, l: Lugar, llegando: boolean): void => {
      const quienes = l.s.gente.filter((x) => l.e.cap > x.cap && !(l.e.obra !== null && l.e.obra <= x.cap)), azar = crearAzar(j.semilla ^ (l.s.centro[0] * 977));
      const nombres = quienes.reduce<ReturnType<typeof alguienNuevo>[]>((d, x, i) => [...d, Object.assign(alguienNuevo(d, 9500 + lugares.indexOf(l) * 10 + i, [...x.pos], azar), { cama: x.cama })], []);
      for (const d of nombres.slice(l.gente.length)) {
        const p = new Poblador(d), figura = new FiguraPoblador(p);
        // En las balsas, por debajo del globo.
        if (llegando) p.llegar([d.pos[0], d.pos[1] + (d.cama ? 14 : 3), d.pos[2]]);
        const charla: Interactuable = { radio: 0.7, nombre: d.nombre, rotulo: `Hablar con ${d.nombre}`, centro: () => p.centro, alUsar: (juego) => {
          if (p.animo === 'duerme') return juego.avisar(`${d.nombre} duerme. Mejor volver de día.`, 2500);
          p.atender();
          voz(280 + (d.semilla % 13) * 24);
          const dice = DICEN[l.h.id];
          juego.hablar({ nombre: d.nombre, color: l.h.color, oficio: l.h.nombre, parrafos: [dice[Math.floor(Math.random() * dice.length)]!], opciones: [{ texto: 'Hasta luego' }, ...(l.h.id === 'mercado' ? [{ texto: 'Ver qué hay hoy', accion: () => vender(juego, l) }] : [])] });
        } };
        l.gente.push({ p, figura, charla });
        j.render.objetos.add(figura.objeto);
        j.interactuables.add(charla);
      }
    };
    const pasear = (j: Juego, l: Lugar, seVe: boolean, dt: number): void => {
      if (!seVe) { for (const v of l.gente) v.figura.objeto.visible = false; return; }
      const m = j.mundo, [x, y, z] = l.s.centro, estorbos = ['vecindad:cama', 'vecindad:fuente', 'vecindad:banco', TOLDO].map((id) => r.num(id));
      l.gente.forEach(({ p, figura }, i) => {
        // En el mercado cada quien atiende su balsa; en la villa pasean por la plaza.
        const propio = l.s.gente[i]!, plaza: Vec3 = propio.cama ? celdaDe(m, [x + 1.5, y, z + 2.5]) ?? [x + 1, y, z + 2] : propio.pos;
        const e: Entorno = { noche: j.esNoche, plaza, quien: j.jugador.pos, visitas: propio.cama ? [l.s.quien] : [], gente: l.gente.map((v) => v.p.cuerpo.pos), estorba: (a, b, c) => estorbos.includes(m.get(a, b, c)) };
        p.actualizar(m, e, dt);
        figura.objeto.visible = true;
        figura.actualizar(p, j.jugador.ojos, j.esNoche, dt);
      });
    };

    /* ---- Obras ---- */
    const terminar = (j: Juego, l: Lugar): void => {
      const c = l.h.capitulos[l.e.obra!]!;
      l.e.obra = null;
      l.cola = null;
      traer(j, l, true);
      const [x, y, z] = l.s.centro;
      for (const [dx, color] of [[-3, l.h.color], [0, '#ffffff'], [3, l.h.color]] as const) j.render.particulas.estallar([x + dx, y + 5, z], { arriba: color as `#${string}`, lado: color as `#${string}` }, 45);
      [392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.08, demora: i * 0.13 }));
      j.avisar(completa(l.h, l.e) ? `Terminaron ${c.obra}. ${l.h.diario}` : `Terminaron ${c.obra} en ${l.h.en}.`, 6000);
      listo(j);
    };
    const construir = (j: Juego, l: Lugar, seVe: boolean, dt: number): void => {
      if (!l.cola) { l.cola = pendiente(j.mundo, l.s, l.e.obra!); l.total = l.cola.length; }
      l.espera -= dt;
      // Si no hay nadie mirando, se termina de una vez.
      for (let k = 0; l.cola.length && (!seVe || (l.espera <= 0 && k < 6)); k++) {
        l.espera += POR_BLOQUE;
        const [i, b] = l.cola.shift()!, pos = j.mundo.posicion(i);
        if (seVe && b && r.def(b) && j.jugador.ocupa(pos)) { if (l.cola.length) { l.cola.push([i, b]); continue; } j.jugador.pos[1] = pos[1] + 1; }
        j.mundo.cambiar(...pos, b);
        if (!seVe) continue;
        if (l.cola.length % 4 === 0) sonar({ tono: 240 + (1 - l.cola.length / Math.max(1, l.total)) * 420, dura: 0.06, onda: 'triangle', volumen: 0.05 });
        if (b && l.cola.length % 5 === 0) j.render.particulas.estallar(pos, r.def(b), 3);
      }
      l.espera = Math.max(l.espera, -0.3);
      if (!l.cola.length) terminar(j, l);
    };

    r.nota({ id: 'leyendas', renglones: (j) => lugares.flatMap(({ h, e }) => {
      const c = actual(h, e);
      if (!c || !e.aceptado) return [];
      const ya = lista(h, e, tiene(j, c.pide));
      return [{ titulo: `${h.quien.nombre}:`, listo: ya, detalle: ya ? `listo para entregar en ${h.en}` : Object.entries(c.pide).map(([id, k]) => `${Math.min(k, j.inventario.cuentaDe(id))}/${k} ${nombre(id).toLowerCase()}`).join(', ') }];
    }) });
    r.lugar({ id: 'leyendas', lista: () => lugares.map(({ h, s, e }) => ({
      id: `leyenda:${h.id}`, importante: true, nombre: h.nombre, detalle: !e.visto ? 'Dicen que ahí hay algo que no se parece a nada' : completa(h, e) ? h.diario : `Historia: ${e.cap} de ${h.capitulos.length}`, pos: s.centro, signo: h.id === 'villa' ? 'casa' : h.id === 'mercado' ? 'barco' : 'marca', color: h.color, cerca: LLEGA + 4,
    })) });

    const manana = (j: Juego): void => {
      g.dia++;
      g.comprado = [];
      const { pos } = j.jugador, l = lugares.filter((x) => !x.e.visto).sort((a, b) => metros(pos, a.s.centro) - metros(pos, b.s.centro))[0];
      if (l && g.dia % RUMOR === 2) j.avisar(`Se cuenta en los muelles: al ${haciaDonde(pos, l.s.centro)}, a unos ${Math.round(metros(pos, l.s.centro) / 10) * 10} metros, ${l.h.rumor}.`, 9000);
    };
    r.sistema({
      id: 'leyendas',
      guardar: () => g,
      cargar(_, d) { g = { ...guardadoNuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        const m = j.mundo, sitios = (j.datos.leyendas as Sitio[] | undefined) ?? [], historias = disponibles(existe);
        // En una partida de antes, donde ya se construyó no aparece nada.
        if (!cargado) {
          g = guardadoNuevo();
          if (!j.partidaNueva && sitios.length) {
            const ajeno = (n: number) => { const { id } = r.def(n); return !id.startsWith('jardin:') && id !== ABIERTO; };
            for (const s of sitios) if (pisado(m, s, ajeno) || metros(s.centro, j.jugador.pos) < s.radio + 3) { quitar(m, s); g.sin.push(s.id); } else instalar(m, s);
            j.jugador.liberar(m);
          }
        }
        cargado = false;
        antes = j.hora;
        lugares = [];
        for (const s of sitios) {
          if (g.sin.includes(s.id)) continue;
          const h = historias.find((x) => x.id === s.id)!, e = (g.estados[s.id] ??= estadoNuevo());
          const l: Lugar = { h, s, e, quien: new Vecino(h.quien, s.quien, (juego) => hablar(juego, l)), gente: [], cola: null, espera: 0, total: 0 };
          l.quien.acomodar(j);
          j.render.objetos.add(l.quien.cuerpo);
          j.interactuables.add(l.quien);
          lugares.push(l);
        }
        for (const l of lugares) traer(j, l, false);
        refrescar(j);
        if (lugares.length) puenteDe(j).vedado.push((p) => { const l = lugares.find((x) => metros(x.s.centro, p) < SEPARACION); return l ? `Este lugar ya tiene dueño: es ${l.h.en}. Buscá otro para tu pueblo.` : null; });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) manana(j);
        antes = j.hora;
        const { pos } = j.jugador, mira = (aviso -= dt) <= 0;
        if (mira) { aviso = 0.5; refrescar(j); }
        for (const l of lugares) {
          const d = metros(l.s.centro, pos), seVe = d < SE_VE;
          l.quien.cuerpo.visible = seVe || l.e.visto;
          if (seVe) l.quien.actualizar(j, dt);
          if (l.e.obra !== null) construir(j, l, seVe, dt);
          pasear(j, l, seVe, dt);
          if (l.e.visto || d > LLEGA || Math.abs(l.s.centro[1] - pos[1]) > 16) continue;
          l.e.visto = true;
          j.avisar(l.h.llegada, 8000);
          [330, 392, 494, 659].forEach((tono, i) => sonar({ tono, dura: 0.9, volumen: 0.08, demora: i * 0.2 }));
          anotar(puenteDe(j).reino.vida, `Encontraste ${l.h.en}.`);
          j.guardar();
        }
      },
    });
  },
} satisfies Paquete;
