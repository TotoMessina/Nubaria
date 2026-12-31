import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Lugar, Paquete, Trato, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { conquistaDe } from '../conquista/reglas';
import { corteDe } from '../corte/reglas';
import { feudoDe } from '../feudo/reglas';
import { rumboFrente } from '../muebles/rumbos';
import { entran, paga as pagan, surtir } from '../plaza/reglas';
import { PRECIOS } from '../pueblo/economia';
import { parable } from '../pueblo/caminos';
import { reinoDe } from '../reino/reglas';
import { Tarjeta } from '../trabajos/dibujo';
import { pueblosVecinos } from '../vecindad/extension';
import { GENTES } from '../vecindad/gentes';
import { claveDe } from '../vecindad/trazado';
import { type Punto, punto, type Sitio, sitio, type Tramo, viaje } from './camino';
import { Carreta } from './carreta';
import { posta as mallaPosta, postaChica } from './dibujo';
import { Peleador, Sombrillero } from './pelea';
import { amanecer, APUESTAS, atacan, avanzar, botin, type Caravana, cobra, cuando, cuantas, custodios, ENOJO, falta, type Guardado, leer, LLAMAR, merma, nuevo, paga, PARADA, PASAJE, PERDON, RIESGO, SACOS, seguros, siguiente, vuelve } from './reglas';

const MONEDA = 'base:moneda', POSTA = 'caravanas:posta', PROPIA = 'propia', ORO = '#e0b354';
const GUIAS = ['Amparo', 'Belisario', 'Clotilde', 'Damián', 'Eulalia', 'Faustino', 'Gervasio', 'Herminia'];
/** Metros a los que se la dibuja y se la deja de dibujar; a los que hay que estar para cuidarla, y segundos que aguanta sin vos. */
const SE_VE = 85, SE_VA = 100, CUIDA = 45, ESPERA = 20;
/** Segundos que se quedan quietos después de perder los sacos, y metros a los que se da por terminado un asalto. */
const HUYE = 35;
type Opcion = Dialogo['opciones'][number];
interface Parada { clave: string; nombre: string; cultura: string; centro: Vec3; propia: boolean }
interface Escolta { id: number; paga: number; van: number; total: number; vienen: number[]; nivel: number; gente: Sombrillero[]; lejos: number }
interface Asalto { id: number; gente: Peleador[]; saca: boolean; t: number; /** Los sacos que había al empezar. */ habia: number }
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));
const tiempo = (s: number) => (s < 60 ? 'menos de un minuto' : `unos ${Math.round(s / 60)} ${Math.round(s / 60) === 1 ? 'minuto' : 'minutos'}`).replace('unos 1 minuto', 'un minuto');

/** Caravanas entre pueblos: se comercia con ellas, se las cuida en el viaje o se las asalta. */
export default {
  id: 'caravanas',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, antes = 0, tarjeta: Tarjeta | null = null, escolta: Escolta | null = null, asalto: Asalto | null = null, suelto: number | null = null, mira = 0, propio: Vec3 | null = null, tocado = false, abordo: number | null = null;
    const vistas = new Map<number, Carreta>(), rutas = new Map<string, Tramo[]>(), sitios = new Map<string, Sitio | null>();
    const nombreDe = (id: string) => r.def(r.num(id)).nombre;

    /* ---- Por dónde andan ---- */
    const buscarPosta = (j: Juego): void => {
      const n = r.num(POSTA);
      let p: Vec3 | null = null;
      for (const [i, b] of j.mundo.sueltos) if (b === n) { p = j.mundo.posicion(i); break; }
      // Sin posta, paran cerca del castillo.
      if (!p) { const k = reinoDe(j); if (k?.trono && k.nivel >= 1) p = [...k.trono]; }
      if (p?.join() !== propio?.join()) { propio = p; olvidar(PROPIA); }
    };
    const olvidar = (clave: string): void => { sitios.delete(clave); for (const k of [...rutas.keys()]) if (k.split('>').includes(clave)) rutas.delete(k); };
    const paradas = (j: Juego): Parada[] => [
      ...pueblosVecinos.lista().map((v): Parada => ({ clave: claveDe(v.t), nombre: v.t.nombre, cultura: v.t.bioma, centro: v.t.centro, propia: false })),
      ...(propio ? [{ clave: PROPIA, nombre: j.mundo.get(...propio) === r.num(POSTA) ? 'tu posta' : 'tu castillo', cultura: '', centro: propio, propia: true }] : []),
    ].filter((p) => !!donde(j, p));
    const donde = (j: Juego, p: Parada): Sitio | null => {
      let s = sitios.get(p.clave);
      if (s === undefined) sitios.set(p.clave, (s = sitio(j.mundo, p.centro, p.propia && p.nombre === 'tu posta' ? 3 : 7, p.propia && p.nombre !== 'tu posta' ? 48 : 30, p.propia ? 14 : 8)));
      return s;
    };
    const parada = (j: Juego, clave: string): Parada | undefined => paradas(j).find((p) => p.clave === clave);
    const ruta = (j: Juego, c: Caravana): Tramo[] | null => {
      const k = `${c.de}>${c.a}`, hay = rutas.get(k);
      if (hay) return hay;
      const l = paradas(j), a = l.find((p) => p.clave === c.de), b = l.find((p) => p.clave === c.a);
      if (!a || !b || a === b) return null;
      const t = viaje(j.mundo, donde(j, a)!, donde(j, b)!, l.map((p) => p.centro));
      rutas.set(k, t);
      return t;
    };
    const estar = (c: Caravana, t: readonly Tramo[]): Punto => (c.fase === 'viaja' ? punto(t[c.tramo] ?? t[0]!, c.t) : c.fase === 'descansa' ? { pos: t[0]!.b.pos, rumbo: t[0]!.b.rumbo, cabeceo: 0, anda: false } : { pos: t[0]!.a.pos, rumbo: t[0]!.a.rumbo, cabeceo: 0, anda: false });

    /* ---- Lo que llevan ---- */
    const surtida = (j: Juego, c: Caravana): void => {
      const l = paradas(j), culturas = Object.keys(GENTES), de = l.find((p) => p.clave === c.de)?.cultura || culturas[c.id % culturas.length]!, a = l.find((p) => p.clave === c.a)?.cultura || culturas[(c.id + 2) % culturas.length]!, existe = (id: string) => r.existe(id);
      c.compras = surtir('', a, existe, [], Math.random).compras;
      c.cosas = surtir('', de, existe, [], Math.random).cosas;
      c.sacos = SACOS;
    };
    /** La comarca en guerra que hay que cruzar para ir de una parada a otra, o null si el camino está tranquilo. */
    const pelea = (j: Juego, de: string, a: string): string | null => { const q = conquistaDe(j), l = q ? paradas(j) : [], x = l.find((p) => p.clave === de), y = l.find((p) => p.clave === a); return q && x && y ? q.peligro(x.centro, y.centro) : null; };
    const seguir = (j: Juego, c: Caravana, aqui: string): boolean => {
      const a = siguiente(seguros(paradas(j).map((p) => p.clave), aqui, g.llamada && propio ? PROPIA : null, (p) => !!pelea(j, aqui, p)), aqui, propio ? PROPIA : null, g.llamada, Math.random);
      if (!a) return false;
      if (a === PROPIA) g.llamada = false;
      c.de = aqui; c.a = a;
      surtida(j, c);
      return true;
    };
    const completar = (j: Juego): void => {
      const l = paradas(j), n = cuantas(l.length);
      // Todavía no se sabe qué pueblos hay: las guardadas esperan.
      if (!l.length) return;
      if (g.lista.length > n) for (const c of g.lista.splice(n)) sacar(c.id);
      while (g.lista.length < n) {
        const id = ++g.numero, libres = l.filter((p) => !g.lista.some((c) => c.de === p.clave)), c: Caravana = { id, guia: GUIAS[id % GUIAS.length]!, semilla: 977 * id + 13, de: '', a: '', fase: 'parada', t: Math.random() * PARADA * 0.6, tramo: 0, sacos: SACOS, compras: [], cosas: [] };
        if (!seguir(j, c, (libres[Math.floor(Math.random() * libres.length)] ?? l[0]!).clave)) return;
        g.lista.push(c);
      }
    };
    const sacar = (id: number): void => { vistas.get(id)?.liberar(); vistas.delete(id); };

    /* ---- Cuidarla ---- */
    const soltar = (): void => { for (const q of escolta?.gente ?? []) q.liberar(); escolta = null; };
    const cuidar = (j: Juego, c: Caravana, t: readonly Tramo[]): void => {
      const amigos = (bandosDe(j)?.nivel('bandada') ?? 0) >= 1, metros = t.reduce((s, x) => s + x.metros, 0), n = atacan(g.escoltas, amigos) + (pelea(j, c.de, c.a) ? RIESGO.vienen : 0), total = metros;
      escolta = { id: c.id, paga: prometen(j, metros, c), van: 0, total, vienen: cuando(n), nivel: g.escoltas, gente: [], lejos: 0 };
      c.t = PARADA;
      vistas.get(c.id)?.subir();
      acorde(392, 523, 659);
      j.avisar(`Salimos. ${amigos ? 'La Bandada mandó decir que hoy no molesta, pero hay otra gente. ' : ''}Si aparece alguien con sombrilla, pegale antes de que enganche un saco. Para bajar, agachate.`, 7000);
    };
    const prometen = (j: Juego, metros: number, c: Caravana): number => { const n = Math.round(paga(metros, g.escoltas) * (pelea(j, c.de, c.a) ? RIESGO.paga : 1)); return n + (bandosDe(j)?.extra('corona', n) ?? 0); };
    const acompanar = (j: Juego, c: Caravana, v: Carreta, p: Punto, t: readonly Tramo[], dt: number): void => {
      const e = escolta!, u = j.jugador;
      if (c.fase === 'viaja') {
        const hecho = ((c.tramo ? t[0]!.metros : 0) + plano(t[c.tramo]!.a.pos, p.pos)) / e.total;
        e.van = hecho;
        if (e.vienen.length && hecho >= e.vienen[0]!) {
          e.vienen.shift();
          const lado = e.gente.at(-1) && Math.random() < 0.6 ? 1 : -1, n = e.gente.length + g.escoltas * 7 + e.vienen.length;
          e.gente.push(new Sombrillero(j, v, lado, n, e.nivel, {
            toma: () => { if (c.sacos <= 0) return false; c.sacos--; j.avisar('¡Se lleva un saco! Todavía lo podés alcanzar.', 3500); return true; },
            vuelve: () => { c.sacos = Math.min(SACOS, c.sacos + 1); j.avisar('Recuperaste el saco.', 2500); },
            roba: () => j.avisar(`Se llevaron un saco. ${c.sacos === 1 ? 'Queda 1' : `Quedan ${c.sacos}`}.`, 3500),
          }));
          sonar({ tono: 660, hasta: 880, dura: 0.25, onda: 'triangle', volumen: 0.08 });
          j.avisar(`Viene alguien con sombrilla por la ${lado === 1 ? 'izquierda' : 'derecha'}.`, 3000);
        }
      }
      e.gente = e.gente.filter((q) => { q.actualizar(dt); if (q.fin) q.liberar(); return !q.fin; });
      e.lejos = plano(u.pos, p.pos) > CUIDA ? e.lejos + dt : 0;
      if (e.lejos > ESPERA) { soltar(); j.avisar('La caravana siguió sin vos. No te van a cobrar nada, pero tampoco a pagar.', 5000); }
    };
    const cobrar = (j: Juego, c: Caravana, llego: string): void => {
      const e = escolta!, n = cobra(e.paga, c.sacos), todo = c.sacos === SACOS;
      soltar();
      g.escoltas++;
      if (n) j.inventario.sumar(r.num(MONEDA), n);
      j.eventos.emitir('experiencia', { puntos: 12 + c.sacos * 4 });
      if (c.sacos) j.eventos.emitir('fama', { por: 'caravana', puntos: todo ? 3 : 1 });
      if (todo) { bandosDe(j)?.hecho('escolta'); j.eventos.emitir('hazana', { id: 'caravana' }); }
      acorde(...(todo ? [523, 659, 784, 1047] : [440, 523]));
      j.avisar(`Llegaron a ${llego} con ${c.sacos} de ${SACOS} sacos. ${n ? `Te pagaron ${monedas(n)}.` : 'No hubo con qué pagarte, pero te agradecieron.'}${todo ? ' ¡No faltó nada!' : ''}`, 6000);
    };

    /* ---- Asaltarla ---- */
    const terminarAsalto = (): void => { for (const q of asalto?.gente ?? []) q.liberar(); asalto = null; };
    const asaltar = (j: Juego, c: Caravana, v: Carreta): void => {
      const m = j.mundo, [x, y, z] = v.pos.map(Math.floor) as Vec3, l: Vec3[] = [], amigos = Math.max(0, bandosDe(j)?.nivel('bandada') ?? 0) >= 1 ? Math.min(2, bandosDe(j)!.nivel('bandada')) : 0, n = custodios(g.asaltos);
      for (let k = 2; k <= 9 && l.length < n + amigos; k++) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (const h of [0, 1, -1]) if (l.length < n + amigos && Math.max(Math.abs(a), Math.abs(b)) === k && (a + b * 3) % 5 === 0 && parable(m, x + a, y + h, z + b) && l.every((q) => Math.hypot(q[0] - x - a, q[2] - z - b) > 1.2)) l.push([x + a, y + h, z + b]);
      j.jugador.montura = null;
      asalto = { id: c.id, gente: l.map((p, i) => new Peleador(j, i < n ? 'custodia' : 'bandada', i, p)), saca: false, t: 0, habia: c.sacos };
      g.asaltos++; g.hoy = true; g.enojo = ENOJO;
      bandosDe(j)?.hecho('asalto');
      v.callar(true);
      v.guia.reaccionar('enoja');
      acorde(220, 196, 165);
      j.avisar(`${c.guia}: «¡Otra vez no!» ${n} de custodia salen a cruzarte.${amigos ? ' La Bandada te da una mano.' : ''}`, 5000);
      j.guardar();
    };
    const seguirAsalto = (j: Juego, c: Caravana, v: Carreta, dt: number): void => {
      const a = asalto!, custodia = a.gente.filter((q) => q.lado === 'custodia'), otros = a.gente.filter((q) => q.lado === 'bandada');
      a.t += dt;
      for (const q of a.gente) q.actualizar(dt, q.lado === 'custodia' ? otros : custodia);
      if (!a.saca && custodia.every((q) => !q.pelea)) { a.saca = true; a.t = 0; v.callar(false); acorde(330, 392, 494); j.avisar('Se rindieron. Los sacos son tuyos, pero la guardia ya viene: apurate.', 5000); }
      const lejos = plano(j.jugador.pos, v.pos) > HUYE;
      if (lejos || (a.saca && (a.t > HUYE || c.sacos <= 0)) || (!a.saca && a.t > 90)) {
        const nada = c.sacos === a.habia;
        terminarAsalto(); v.callar(false);
        c.fase = 'viaja'; c.t = 0; c.tramo = 1;
        j.avisar(nada ? 'La caravana se fue con todo. Al menos corriste un poco.' : `La caravana se va. ${c.guia}: «Nos vamos a acordar de tu cara.»`, 5000);
        j.guardar();
      }
    };
    const abrirSaco = (j: Juego, c: Caravana, v: Carreta): void => {
      if (!asalto?.saca || c.sacos <= 0) return;
      const b = botin(c.cosas, --c.sacos, Math.random), k = v.pos;
      j.inventario.sumar(r.num(MONEDA), b.monedas);
      if (b.cosa && r.existe(b.cosa.id)) j.inventario.sumar(r.num(b.cosa.id), b.cosa.cantidad);
      sonar({ tono: 988, hasta: 1319, dura: 0.15, onda: 'triangle', volumen: 0.09 });
      j.render.particulas.estallar([k[0] - 0.5, k[1] + 1, k[2] - 0.5], { arriba: '#ffe08a', lado: '#c9ab78' }, 12);
      j.avisar(`Sacaste ${monedas(b.monedas)}${b.cosa ? ` y ${b.cosa.cantidad} × ${nombreDe(b.cosa.id)}` : ''}.`, 2500);
    };

    /* ---- La charla ---- */
    const comerciar = (j: Juego, c: Caravana, volver: () => void): void => {
      const otra = () => comerciar(j, c, volver), inv = j.inventario, oro = inv.cuentaDe(MONEDA), precio = (n: number) => Math.max(1, bandosDe(j)?.precio('corona', n) ?? n), a = parada(j, c.a)?.nombre ?? 'otro lado';
      const opciones: Opcion[] = [{ texto: 'Volver', accion: volver }], faltan: Trato[] = [];
      for (const x of c.compras) {
        const n = entran(x, inv.cuentaDe(x.id)), lote = PRECIOS[x.id]![0];
        if (n > 0) opciones.push({ texto: `Vender ${n * lote} × ${nombreDe(x.id)}`, trato: { pide: [{ id: x.id, cantidad: n * lote }], da: [{ id: MONEDA, cantidad: Math.max(1, pagan(x.id, n)) }] }, accion: () => { if (!inv.gastar(r.num(x.id), n * lote)) return; inv.sumar(r.num(MONEDA), Math.max(1, pagan(x.id, n))); x.lotes -= n; acorde(988, 1319); j.guardar(); otra(); } });
        else if (x.lotes > 0) faltan.push({ pide: [{ id: x.id, cantidad: lote, hay: inv.cuentaDe(x.id) }], da: [{ id: MONEDA, cantidad: Math.max(1, pagan(x.id, 1)) }] });
      }
      for (const v of c.cosas) if (!v.vendida) {
        const n = precio(v.soles), t: Trato = { pide: [{ id: MONEDA, cantidad: n, ...(oro < n ? { hay: oro } : {}) }], da: [{ id: v.id, cantidad: v.cantidad }], detalle: nombreDe(v.id) };
        if (oro >= n) opciones.push({ texto: `Comprar ${v.cantidad} × ${nombreDe(v.id)}`, trato: t, accion: () => { if (v.vendida || !inv.gastar(r.num(MONEDA), n)) return; v.vendida = true; inv.sumar(r.num(v.id), v.cantidad); acorde(988, 1319); j.guardar(); otra(); } });
        else faltan.push(t);
      }
      j.hablar({ nombre: c.guia, oficio: 'Guía de caravana', color: ORO, parrafos: [`«En ${a} buscan estas cosas, así que las pago bien. Lo otro lo traigo de donde vengo.»`, `Tenés ${monedas(oro)}.`], opciones, tratos: faltan });
    };
    const hablar = (j: Juego, c: Caravana): void => {
      const v = vistas.get(c.id), t = ruta(j, c), volver = () => hablar(j, c);
      if (!v || !t) return;
      if (asalto?.id === c.id) { abrirSaco(j, c, v); return; }
      const inv = j.inventario, oro = inv.cuentaDe(MONEDA), a = parada(j, c.a)?.nombre ?? 'otro lado', de = parada(j, c.de), va = `Va a ${a}`, quieta = c.fase !== 'viaja', metros = t.reduce((s, x) => s + x.metros, 0), mia = g.inversiones.find((x) => x.id === c.id);
      const decir = (parrafos: string[], opciones: Opcion[]) => j.hablar({ nombre: c.guia, oficio: 'Guía de caravana', color: ORO, parrafos, opciones });
      if (g.enojo > 0) return decir(['«A vos te conozco. La última vez que te vi, faltaban sacos.»', `Se les pasa en ${g.enojo === 1 ? 'un día' : `${g.enojo} días`}.`], [{ texto: 'Bueno, bueno' }, { texto: `Pedir perdón (${monedas(PERDON)})`, ...(oro < PERDON ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!inv.gastar(r.num(MONEDA), PERDON)) return; g.enojo = 0; acorde(440, 523); j.guardar(); volver(); } }]);
      if (escolta?.id === c.id) return decir([`Llevamos ${c.sacos} de ${SACOS} sacos. ${va}.`], [{ texto: 'Seguimos' }, ...(v.lleva ? [] : [{ texto: 'Subir al carro', accion: () => v.subir() }])]);
      const opciones: Opcion[] = [{ texto: '¡Buen viaje!' }];
      if (quieta) opciones.push({ texto: 'Ver qué compran y qué traen', accion: () => comerciar(j, c, volver) });
      if (c.fase === 'parada') {
        opciones.push({ texto: `Cuidarles el viaje (pagan ${prometen(j, metros, c)} con todos los sacos)`, ...(escolta ? { apagada: 'Ya estás cuidando otra' } : {}), accion: () => cuidar(j, c, t) });
        if (!mia) for (const n of APUESTAS) opciones.push({ texto: `Poner ${monedas(n)} en la carga`, ...(oro < n ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!inv.gastar(r.num(MONEDA), n)) return; g.inversiones.push({ id: c.id, a: c.a, monedas: n }); acorde(659, 880); j.avisar(`Si llega todo a ${a}, vuelven ${vuelve(n, SACOS, amigo(j))}. Si falta algo, vuelve menos.`, 4500); j.guardar(); volver(); } });
        const feudo = de?.propia ? feudoDe(j) : undefined, sobra = feudo?.sobra() ?? 0;
        if (feudo && sobra) opciones.push({ texto: `Vender lo que sobra del granero (${monedas(sobra)})`, accion: () => { const n = feudo.venderSobra(); if (!n) return; inv.sumar(r.num(MONEDA), n); acorde(988, 1319); j.guardar(); volver(); } });
      }
      if (quieta) opciones.push({ texto: `Ir hasta ${a} (${monedas(PASAJE)})`, ...(oro < PASAJE ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!inv.gastar(r.num(MONEDA), PASAJE)) return; c.t = 1e4; suelto = c.id; v.subir(); acorde(523, 659); j.avisar('Agarrate fuerte. Para bajar, agachate.', 4000); } });
      if (c.fase === 'descansa') opciones.push({ texto: '¡Arriba las manos! (asaltarla)', ...(g.hoy ? { apagada: 'Hoy ya asaltaste una' } : {}), accion: () => decir(['«¿En serio?»', 'La Corona se va a enojar y la Bandada va a brindar. Durante unos días las caravanas no te van a vender nada. Nadie sale lastimado, y a la caravana le paga el seguro.'], [{ texto: 'Era un chiste', accion: volver }, { texto: 'En serio', accion: () => asaltar(j, c, v) }]) });
      const segundos = Math.max(1, Math.round(falta({ ...c, t: Math.min(c.t, PARADA) }, t.map((x) => x.metros))));
      const arde = pelea(j, c.de, c.a), evitan = !arde && c.fase === 'parada' ? paradas(j).find((p) => p.clave !== c.de && p.clave !== c.a && pelea(j, c.de, p.clave)) : undefined;
      const guerra = arde ? `«Hay que cruzar ${arde}, y ahí hubo pelea. Por eso pagamos más a quien nos cuide.»` : evitan ? `«A ${evitan.nombre} por ahora no vamos: hay pelea en ${pelea(j, c.de, evitan.clave)}.»` : '';
      decir([c.fase === 'parada' ? `«Vamos a ${a}. Salimos en ${tiempo(PARADA - Math.min(PARADA, c.t))}.»` : c.fase === 'descansa' ? `«Los ciervos piden un rato. Después, derecho a ${a}.»` : `«${a}, y sin parar. Los ciervos tienen herraduras de nube: no preguntes, los Candiles cobran por explicarlo.»`, `Son ${Math.round(metros)} metros. Llega en ${tiempo(segundos)}.${mia ? ` Tenés ${monedas(mia.monedas)} en la carga.` : ''}`, ...(guerra ? [guerra] : [])], opciones);
    };
    const amigo = (j: Juego): boolean => !!corteDe(j)?.amigo('anselmo');

    /* ---- La posta ---- */
    const abrirPosta = (j: Juego): boolean => {
      if (j.jugador.agachado) return false;
      const oro = j.inventario.cuentaDe(MONEDA), hay = propio && donde(j, { clave: PROPIA, nombre: 'tu posta', cultura: '', centro: propio, propia: true }), viene = g.lista.some((c) => c.a === PROPIA && c.fase !== 'parada');
      j.hablar({
        nombre: 'La posta', color: ORO, parrafos: hay ? [
          ...g.lista.flatMap((c) => { const t = ruta(j, c); if (!t) return []; const a = parada(j, c.a)?.nombre, de = parada(j, c.de)?.nombre, s = tiempo(Math.max(1, falta(c, t.map((x) => x.metros)))); return [`${c.guia}: ${c.fase === 'parada' ? `está en ${de} y sale para ${a}` : `viaja de ${de} a ${a}`}. Llega en ${s}.`]; }),
          ...(g.lista.length ? [] : ['Todavía no anda ninguna caravana por estas islas.']), ...(g.llamada ? ['La próxima que elija camino viene para acá.'] : []),
        ] : ['Acá no entra un carro con dos ciervos. Hace falta un lugar parejo de 3 por 7, a cielo abierto, cerca de la posta.'],
        opciones: [{ texto: 'Hasta luego' }, ...(hay && !g.llamada && !viene && g.lista.length ? [{ texto: `Colgar la bandera para que vengan (${monedas(LLAMAR)})`, ...(oro < LLAMAR ? { apagada: 'No te alcanza' } : {}), accion: () => { if (!j.inventario.gastar(r.num(MONEDA), LLAMAR)) return; g.llamada = true; acorde(587, 784); j.guardar(); abrirPosta(j); } }] : [])],
      });
      return true;
    };
    r.bloque({ id: POSTA, nombre: 'Posta de caravanas', arriba: '#b98a5a', lado: '#5f4329', pisada: 'madera', dureza: 0.5, luz: { color: [0.62, 0.42, 0.2], radio: 8 }, modelo: mallaPosta, giro: rumboFrente, miniatura: postaChica, detalle: 'Ponela al aire libre, con lugar al lado: las caravanas van a parar ahí', alUsar: abrirPosta });
    r.receta({ da: POSTA, cantidad: 1, pide: { 'base:tronco': 2, 'base:tabla': 3, 'base:lampara': 1 } });
    r.ficha({ id: 'caravanas', capitulo: 'Pueblos', nombre: 'Las caravanas', objeto: POSTA, detalle: 'Un carro con dos ciervos va de pueblo en pueblo por arriba de la bruma. Compra y vende, lleva pasajeros y paga a quien la cuide. A mitad de camino descansa, y ahí también se la puede asaltar.', pista: 'Alguien dejó huellas de ciervo en una nube' });
    const lugares = (j: Juego): Lugar[] => g.lista.flatMap((c): Lugar[] => { const t = ruta(j, c); return t ? [{ id: `caravanas:${g.lista.indexOf(c)}`, nombre: `Caravana de ${c.guia}`, detalle: `${c.fase === 'parada' ? 'Parada en' : 'Viene de'} ${parada(j, c.de)?.nombre}, va a ${parada(j, c.a)?.nombre}`, pos: estar(c, t).pos, signo: 'persona', color: ORO, propio: true }] : []; });
    r.lugar({ id: 'caravanas', lista: lugares });

    r.sistema({
      id: 'caravanas',
      guardar: () => { if (abordo === null) g.arriba = [...vistas.values()].find((v) => v.lleva)?.id ?? null; return g; },
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        vistas.clear(); rutas.clear(); sitios.clear(); escolta = null; asalto = null; suelto = null; propio = null; mira = 0; antes = j.hora; abordo = g.arriba;
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        if (oyendo) return;
        oyendo = true;
        const cambio = ({ pos, bloque }: { pos: Vec3; bloque: { id: string } }) => { if (bloque.id === POSTA) mira = 0; if (propio && plano(pos, propio) < 52) tocado = true; };
        j.eventos.on('bloque:poner', cambio);
        j.eventos.on('bloque:romper', cambio);
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5, u = j.jugador;
        antes = j.hora;
        if (nace && amanecer(g)) j.avisar('Las caravanas ya se olvidaron de lo del asalto. Más o menos.', 4000);
        if ((mira -= dt) <= 0) {
          mira = 5;
          buscarPosta(j);
          // Se construyó cerca de donde paran: se busca lugar de nuevo, cuando no hay ninguna yendo ni viniendo.
          if (tocado && !g.lista.some((c) => c.de === PROPIA || c.a === PROPIA)) { tocado = false; olvidar(PROPIA); }
          completar(j);
        }
        for (const c of g.lista) {
          let t = ruta(j, c);
          if (!t) { if (escolta?.id === c.id) soltar(); if (asalto?.id === c.id) terminarAsalto(); const l = paradas(j); sacar(c.id); if (!l.length) continue; c.fase = 'parada'; c.t = 0; if (!seguir(j, c, l.find((p) => p.clave === c.de)?.clave ?? l[0]!.clave)) continue; t = ruta(j, c); if (!t) continue; }
          const robada = asalto?.id === c.id, paso = robada ? null : avanzar(c, dt, t.map((x) => x.metros), escolta?.id === c.id || suelto === c.id);
          if (paso === 'llega') {
            const llego = c.a, nombre = parada(j, llego)?.nombre ?? 'su destino';
            if (escolta?.id === c.id) cobrar(j, c, nombre);
            else if (c.sacos === SACOS && suelto !== c.id) c.sacos -= merma(Math.random);
            for (const x of g.inversiones.filter((q) => q.id === c.id)) { const n = vuelve(x.monedas, c.sacos, amigo(j)); j.inventario.sumar(r.num(MONEDA), n); j.avisar(`Una paloma trajo ${monedas(n)} de ${nombre}: pusiste ${x.monedas}.${c.sacos < SACOS ? ' Llegó con sacos de menos.' : ''}`, 6000); }
            g.inversiones = g.inversiones.filter((q) => q.id !== c.id);
            if (suelto === c.id) suelto = null;
            // Queda quieta donde llegó, y mirando igual.
            const era = t.at(-1)!.b;
            seguir(j, c, llego);
            t = ruta(j, c) ?? [{ a: era, b: era, metros: 0, alto: [era.pos[1], era.pos[1]] }];
            j.guardar();
          }
          const p = estar(c, t), lejos = plano(p.pos, u.pos);
          let v = vistas.get(c.id);
          if (!v && lejos < SE_VE) vistas.set(c.id, (v = new Carreta(j, c.id, c.guia, parada(j, c.de)?.cultura || 'bosque', c.semilla, p, () => (asalto?.id === c.id ? `Sacar un saco (quedan ${c.sacos})` : `Hablar con ${c.guia}`), () => { const x = g.lista.find((q) => q.id === c.id); if (x) hablar(j, x); })));
          else if (v && lejos > SE_VA && !v.lleva) { sacar(c.id); if (escolta?.id === c.id) soltar(); if (robada) { terminarAsalto(); c.fase = 'viaja'; c.t = 0; c.tramo = 1; } v = undefined; }
          // Cerró el juego viajando: sigue a bordo, no en el aire.
          if (abordo === c.id) { if (v && c.fase !== 'parada' && lejos < 12) { suelto = c.id; v.subir(); } abordo = null; }
          if (!v) continue;
          v.actualizar(p, c.sacos, dt);
          if (escolta?.id === c.id) acompanar(j, c, v, p, t, dt);
          if (asalto?.id === c.id) seguirAsalto(j, c, v, dt);
        }
        const e = escolta, a = asalto, c = g.lista.find((q) => q.id === (e?.id ?? a?.id));
        tarjeta?.pintar(!c ? null : e ? { titulo: `Caravana a ${parada(j, c.a)?.nombre ?? ''} · ${c.sacos} de ${SACOS} sacos`, grande: e.lejos > 3 ? 'Te estás alejando' : e.gente.length ? '¡Atacan!' : c.fase === 'descansa' ? 'Descansan un momento' : 'Todo tranquilo', parte: e.van, apura: e.gente.length > 0 || e.lejos > 3 } : { titulo: 'Asalto', grande: a!.saca ? `Quedan ${c.sacos} sacos` : `Custodia: ${a!.gente.filter((q) => q.lado === 'custodia' && q.pelea).length}`, parte: a!.saca ? Math.max(0, 1 - a!.t / HUYE) : 1, apura: a!.saca });
      },
    });
  },
} satisfies Paquete;
