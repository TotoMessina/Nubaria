import type { Juego } from '../../motor/juego';
import { crearAzar } from '../../motor/azar';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Interactuable, Paquete, Pieza, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { chico } from '../ciudades/vispera/dibujo';
import { Guardia } from '../guardias/guardia';
import { guardiasDe, ve } from '../guardias/reglas';
import type { PuenteMapa } from '../mapa';
import { ciudadesDe } from '../propiedades/catalogo';
import { puestosDe } from '../propiedades/escena';
import { mallaBolsa } from '../propiedades/raton';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { Parada } from '../trabajos/dibujo';
import { tableroDe } from '../trabajos/reglas';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { Caja, cajaFuerte, Cerradura, Vista } from './dibujo';
import { ABRE, acierta, aguja, alcanceDe, armarSitio, cuidan, DESCANSO, falta, GANZUAS, type Guardado, HECHAS as CUESTAN, marcaDe, MODOS, modoDe, nuevo, OYEN, pagaDe, type Plan, sospechar, TRABAS } from './reglas';

const MONEDA = 'base:moneda', TROFEO = 'golpe:caja', VIOLETA: Color = '#a98fd0', META = 'golpe:meta', PIA = 'Pía Urraca';
/** Metros a los que se ve a Pía y a los que aparecen los que cuidan, y a los que se pierde la mano con la cerradura. */
const SE_VE = 46, EMPIEZA = 30, SUELTA = 2.6;
/** Bloques por segundo de la ronda, segundos parado en cada punta, y lo que se sospecha por un ruido y hasta dónde se oye. */
const RONDA = 1.9, PARA = 2.4, RUIDO = 0.4, SE_OYE = 12;
const COHETES: readonly Color[] = ['#ff7a5c', '#ffd45c', '#8fd6cb'];
/** Celdas que se miran para dar una vuelta. */
const BUSCA = 1500;
type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];
/** "El telar" en el medio de una frase: "el telar", y con `de`, "del telar". */
const baja = (l: string) => l.replace(/^(El|La|Los|Las|Un|Una) /, (a) => a.toLowerCase()), de = (l: string) => `de ${baja(l)}`.replace(/^de el /, 'del ');
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

/** El gran golpe: se planea, se prepara y se hace de noche. Es optativo, nadie sale lastimado y lo que había en la caja vuelve a sus dueños. */
export default {
  id: 'golpe',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, juego: Juego | null = null, pias: { c: Ciudad; pos: Vec3 }[] | null = null, pia: { clave: string; figura: FiguraPoblador; visible: Quien; charla: Interactuable } | null = null;
    let cuida: { g: Guardia; vista: Vista; ruta: Vec3[]; i: number; para: number; sospecha: number }[] = [], caja: { dibujo: Caja; charla: Interactuable; de: Plan } | null = null, marca: Parada | null = null, marcaEn = '', cerradura: Cerradura | null = null;
    let trabaja: { t: number; traba: number; semilla: number } | null = null, distrae = 0, adentroYa = false, bolsa: ReturnType<typeof mallaBolsa> | null = null;
    const lugarDe = (clave: string) => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave)?.t.nombre ?? '', vecino = (clave: string) => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave);
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
    const pagar = (j: Juego, n: number): boolean => !n || (j.inventario.cuentaDe(MONEDA) >= n && j.inventario.gastar(r.num(MONEDA), n));
    const estrellas = (j: Juego) => guardiasDe(j)?.estrellas ?? 0;
    const buscar = (j: Juego) => (pias ??= ciudadesDe(j).flatMap((c) => { const t = tableroDe(j.mundo, c), p = t && puestosDe(j.mundo, { edificio: t.edificio, cartel: t.pos }, Object.values(c.lugares).flat()).afuera.at(-1); return p ? [{ c, pos: p }] : []; }));

    /* ---- Lo que hay que hacer ahora ---- */
    const paso = (): { titulo: string; detalle: string; pos: Vec3 } | null => {
      const p = g.plan;
      if (!p) return null;
      const { sitio: s } = p, en = lugarDe(s.ciudad), i = s.mirar.findIndex((_, k) => !p.visto.includes(k)), ella = pias?.find((x) => x.c.clave === s.ciudad)?.pos ?? s.entrega;
      if (p.etapa === 'huida') return { titulo: 'El gran golpe', detalle: `llevale la bolsa a ${PIA}`, pos: s.entrega };
      if (p.etapa === 'lista') return { titulo: 'El gran golpe', detalle: `de noche, la caja ${de(s.lugar)}`, pos: s.caja };
      return i >= 0 ? { titulo: 'El gran golpe', detalle: `mirá ${baja(s.lugar)}: ${p.visto.length} de ${s.mirar.length}`, pos: s.mirar[i]! } : { titulo: 'El gran golpe', detalle: `hablá con ${PIA}, en ${en}`, pos: ella };
    };
    const lugares = () => {
      const p = paso();
      return [
        ...(p ? [{ id: META, nombre: p.titulo, detalle: p.detalle, pos: p.pos, signo: 'mision', color: VIOLETA, propio: true } as const] : []),
        ...(pias ?? []).map((x) => ({ id: `golpe:pia:${x.c.clave}`, nombre: PIA, detalle: lugarDe(x.c.clave), pos: x.pos, signo: 'negocio', color: VIOLETA, cerca: 10 }) as const),
      ];
    };
    const seguir = (j: Juego): void => { const l = lugares().find((x) => x.id === META); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };

    /* ---- Pía ---- */
    const decir = (j: Juego, parrafos: string[], opciones: Dialogo['opciones'], clave: string) => j.hablar({ nombre: PIA, oficio: lugarDe(clave), color: VIOLETA, parrafos: parrafos.filter(Boolean), opciones });
    const pago = (cantidad: number): Pieza => ({ id: MONEDA, cantidad });
    const charlar = (j: Juego, c: Ciudad): void => {
      const p = g.plan, k = c.clave, volver = () => charlar(j, c), suyo = bandosDe(j)?.charla('bandada', k, pias?.find((x) => x.c === c)?.pos ?? c.centro, volver) ?? [], chau: Dialogo['opciones'] = [{ texto: 'Hasta luego' }, ...suyo];
      if (p?.etapa === 'huida') return p.sitio.ciudad === k ? entregar(j, p) : decir(j, ['«Acá no. Donde quedamos.»'], chau, k);
      if (p && p.sitio.ciudad !== k) return decir(j, [`«Lo nuestro es en ${lugarDe(p.sitio.ciudad)}. Te espero allá.»`], [...chau, { texto: 'Mejor dejémoslo', accion: () => dejar(j, volver) }], k);
      if (!p) {
        const espera = g.desde - g.dia;
        if (espera > 0) return decir(j, ['«Mejor que se enfríen las cosas. Todavía están contando las monedas.»', `Hay que esperar ${espera === 1 ? 'un día' : `${espera} días`}.`], chau, k);
        return decir(j, g.hechos ? ['«Grajo abrió otro cuarto y otra caja. No aprende.»', '«¿Vamos de nuevo?»'] : ['«Shh. ¿Conocés a Crispín Grajo? Presta monedas, y se queda con lo que la gente le deja, aunque le paguen.»', '«Tiene todo en una caja fuerte. Quiero abrirla y devolver cada cosa a su dueño. Sin lastimar a nadie.»', '«Los dueños juntaron para pagarte. ¿Te animás?»'], [{ texto: 'No es lo mío' }, { texto: 'Contame el plan', accion: () => planear(j, c) }, ...suyo], k);
      }
      if (g.mal === g.dia) return decir(j, ['«Por hoy, quietos: están todos despiertos. Mañana a la noche probamos otra vez.»'], [...chau, { texto: 'Mejor dejémoslo', accion: () => dejar(j, volver) }], k);
      const faltan = falta(p), [id, n] = GANZUAS, opciones: Dialogo['opciones'] = [...chau], HECHAS = bandosDe(j)?.precio('bandada', CUESTAN) ?? CUESTAN;
      if (!p.ganzuas) {
        if (r.existe(id) && j.inventario.cuentaDe(id) >= n) opciones.push({ texto: 'Ganzúas', trato: { pide: [{ id, cantidad: n, hay: j.inventario.cuentaDe(id) }], da: [{ signo: '⚿', color: VIOLETA, que: 'ganzúas', cantidad: 1 }], detalle: 'Hacer las ganzúas' }, accion: () => { if (!p.ganzuas && j.inventario.gastar(r.num(id), n)) { p.ganzuas = true; preparado(j, p); } volver(); } });
        opciones.push({ texto: `Comprar las ganzúas hechas (${monedas(HECHAS)})`, ...(j.inventario.cuentaDe(MONEDA) < HECHAS ? { apagada: `Te faltan ${monedas(HECHAS - j.inventario.cuentaDe(MONEDA))}` } : {}), accion: () => { if (!p.ganzuas && pagar(j, HECHAS)) { p.ganzuas = true; preparado(j, p); } volver(); } });
      }
      opciones.push({ texto: p.modo ? `Entrar de otra manera (ahora: ${modoDe(p.modo).nombre.toLowerCase()})` : 'Elegir cómo entrar', accion: () => elegir(j, c, p) }, { texto: 'Mejor dejémoslo', accion: () => dejar(j, volver) });
      decir(j, faltan.length ? [`«La caja está en ${baja(p.sitio.lugar)}. Antes de ir falta ${faltan.join(', ').replace(/, ([^,]*)$/, ' y $1')}.»`] : [`«Está todo. Esta noche, en ${baja(p.sitio.lugar)}. La caja está en el fondo.»`, '«Fijate hacia dónde miran, andá agachado, y si te ven, corré: la guardia no lastima, pero se queda con la bolsa.»'], opciones, k);
    };
    const planear = (j: Juego, c: Ciudad): void => {
      const sitio = armarSitio(j.mundo, c, (p) => !!pueblosVecinos.mio?.(p), crearAzar(j.semilla ^ (g.hechos * 7919 + g.dia * 31 + c.centro[0])));
      if (!sitio) return decir(j, ['«En esta ciudad no hay de dónde agarrarse. Buscame en otra.»'], [{ texto: 'Bueno' }], c.clave);
      g.plan = { sitio, etapa: 'plan', ganzuas: false, visto: [], sono: false };
      acorde(294, 349, 440); seguir(j); listo(j);
      decir(j, [`«Grajo alquila el fondo ${de(sitio.lugar)}. Tres cosas antes de ir:»`, `Mirar el lugar desde ${sitio.mirar.length} lados: la brújula los marca. Conseguir ganzúas. Y elegir cómo entrar.`, '«Cuando esté todo, vas de noche.»'], [{ texto: 'Voy a mirar' }, { texto: 'Empecemos por lo demás', accion: () => charlar(j, c) }], c.clave);
    };
    const elegir = (j: Juego, c: Ciudad, p: Plan): void => decir(j, MODOS.map((m) => `${m.nombre}: ${m.dice}`), [{ texto: 'Volver', accion: () => charlar(j, c) }, ...MODOS.filter((m) => m.id !== p.modo).map((m) => ({
      texto: `${m.nombre}${m.cuesta ? ` (${monedas(m.cuesta)})` : ''}`, ...(m.cuesta ? { trato: { pide: [{ ...pago(m.cuesta), hay: j.inventario.cuentaDe(MONEDA) }], da: [{ signo: '★', color: VIOLETA, que: m.nombre, cantidad: 1 }], detalle: m.nombre } } : {}), ...(j.inventario.cuentaDe(MONEDA) < m.cuesta ? { apagada: 'No te alcanza' } : {}),
      accion: () => { if (pagar(j, m.cuesta)) { p.modo = m.id; preparado(j, p); } charlar(j, c); },
    }))], c.clave);
    const dejar = (j: Juego, volver: () => void): void => decir(j, ['«¿Seguro? No pasa nada, eh.»', 'Lo que ya pagaste no vuelve.'], [{ texto: 'No, sigamos', accion: volver }, { texto: 'Sí, dejémoslo', accion: () => { g.plan = null; limpiar(j); listo(j); } }], g.plan?.sitio.ciudad ?? '');
    const preparado = (j: Juego, p: Plan): void => {
      if (p.etapa === 'plan' && !falta(p).length) { p.etapa = 'lista'; acorde(392, 494, 587); j.avisar(`Está todo listo. Esta noche, en ${baja(p.sitio.lugar)}.`, 5000); }
      seguir(j); listo(j);
    };
    const entregar = (j: Juego, p: Plan): void => {
      if (estrellas(j)) return decir(j, ['«¡Te vienen siguiendo! Perdelos primero, y volvé.»'], [{ texto: 'Ya vuelvo' }], p.sitio.ciudad);
      const base = pagaDe(g.hechos, !p.sono), paga = base + Math.max(0, bandosDe(j)?.extra('bandada', base) ?? 0), primero = !g.hechos && r.existe(TROFEO);
      g.hechos++; g.desde = g.dia + DESCANSO; g.plan = null;
      j.inventario.sumar(r.num(MONEDA), paga);
      if (primero) j.inventario.sumar(r.num(TROFEO), 1);
      j.eventos.emitir('experiencia', { puntos: 25 }); j.eventos.emitir('fama', { por: 'aventura', puntos: 10, unica: `golpe:${g.hechos}` });
      bandosDe(j)?.hecho(p.sono ? 'ruidoso' : 'limpio');
      vecino(p.sitio.ciudad)?.querer(j, 6);
      acorde(392, 523, 659, 784, 1047);
      const [x, y, z] = j.jugador.pos;
      j.render.particulas.estallar([x - 0.5, y + 1, z - 0.5], { arriba: '#f0c65a', lado: VIOLETA }, 50);
      pia?.figura.reaccionar('baila');
      limpiar(j); listo(j);
      decir(j, [p.sono ? '«¡Qué corrida! Pero acá está todo.»' : '«Nadie vio nada. Sos un fantasma.»', '«Mañana cada uno va a encontrar lo suyo en la puerta. Grajo no va a decir ni pío: tendría que explicar de dónde lo sacó.»', `Te da ${monedas(paga)}${p.sono ? '' : ', con lo que se suma por no dejar rastro'}.${primero ? ' Y de recuerdo, una caja fuerte igual a la de Grajo.' : ''}`], [{ texto: 'Fue un gusto' }], p.sitio.ciudad);
    };

    /* ---- La noche ---- */
    const sacarCuida = (): void => { for (const x of cuida) { x.g.liberar(); x.vista.liberar(); } cuida = []; };
    const limpiar = (j: Juego): void => {
      sacarCuida();
      if (caja) { caja.dibujo.liberar(); j.interactuables.delete(caja.charla); caja = null; }
      marca?.objeto.removeFromParent(); marca = null; marcaEn = '';
      bolsa?.removeFromParent(); bolsa = null;
      trabaja = null; distrae = 0; adentroYa = false; cerradura?.pintar(null);
    };
    /** Salió mal: la bolsa vuelve a la caja, y se puede probar la noche siguiente sin preparar todo de nuevo. */
    const perder = (j: Juego, p: Plan): void => { p.etapa = 'lista'; p.sono = false; g.mal = g.dia; limpiar(j); seguir(j); listo(j); };
    /** Lo alcanzaron: con la bolsa la pierde, y sin ella, por esta noche no se prueba más. */
    const atraparon = (): string => {
      const p = g.plan, j = juego;
      if (!p || !j) return '';
      if (p.etapa === 'huida') { perder(j, p); return '«Y esa bolsa se queda acá. Mañana Grajo la va a guardar de nuevo.»'; }
      if (p.sono) perder(j, p);
      return '';
    };
    const alarma = (j: Juego, p: Plan, dice: string): void => {
      const desde = cuida.map((x) => [...x.g.pos] as Vec3);
      p.sono = true; trabaja = null;
      sacarCuida();
      guardiasDe(j)?.alerta(p.sitio.ciudad, 2, dice, desde);
      listo(j);
    };
    const ruido = (p: Readonly<Vec3>): void => { for (const x of cuida) if (plano(x.g.pos, p) < SE_OYE) { x.sospecha = Math.min(0.95, x.sospecha + RUIDO); x.g.mirar(p); x.g.a.ruta = []; x.para = PARA; } };
    const tocarCaja = (j: Juego, p: Plan): void => {
      const s = p.sitio, c = medio(s.caja);
      if (p.etapa === 'huida') return;
      if (p.etapa !== 'lista') return j.avisar('Es la caja de Grajo. Todavía no está todo listo.', 3000);
      if (!j.esNoche) return j.avisar('De día hay demasiada gente. Volvé de noche.', 3000);
      if (g.mal === g.dia) return j.avisar('Hoy están todos atentos. Mejor mañana a la noche.', 3000);
      if (estrellas(j)) return j.avisar('Con la guardia encima no hay forma. Primero perdelos.', 3000);
      if (!trabaja) { trabaja = { t: 0, traba: 0, semilla: g.dia * 13 + g.hechos * 5 + Math.floor(j.hora * 1000) }; sonar({ tono: 220, dura: 0.08, onda: 'square', volumen: 0.03 }); return; }
      const w = trabaja;
      if (!acierta(w.t, w.traba, marcaDe(w.semilla, w.traba))) {
        w.traba = Math.max(0, w.traba - 1); w.semilla++; w.t = 0;
        sonar({ tono: 160, hasta: 90, dura: 0.25, onda: 'sawtooth', volumen: 0.07 });
        ruido(c);
        return j.avisar('La ganzúa patinó. Eso se oyó.', 2000);
      }
      sonar({ tono: 700 + w.traba * 180, dura: 0.12, volumen: 0.07 });
      w.t = 0;
      if (++w.traba < TRABAS.length) return;
      trabaja = null; p.etapa = 'huida';
      caja!.dibujo.abierta = true;
      acorde(330, 415, 494, 659);
      j.render.particulas.estallar([c[0] - 0.5, c[1] + 0.3, c[2] - 0.5], { arriba: '#f0c65a', lado: '#d0a24c' }, 26);
      j.avisar(`¡Se abrió! Llevale la bolsa a ${PIA}. Que no te vean salir.`, 6000);
      if (modoDe(p.modo).id === 'disfraz') j.avisar('Con la bolsa al hombro, el uniforme ya no engaña a nadie.', 5000);
      seguir(j); listo(j);
    };
    const ponerCuida = (j: Juego, p: Plan, c: Ciudad): void => {
      const s = p.sitio, n = Math.max(2, cuidan(g.hechos) - Number(bandosDe(j)?.nivel('bandada') === 3));
      for (let i = 0; i < n; i++) {
        // Uno entra y sale; los demás dan la vuelta por afuera, cada uno desde una punta.
        const corre = Math.floor((i / n) * s.ronda.length), ruta = i === 1 ? [s.adentro[0]!, s.ronda[0]!, s.adentro[1]!] : [...s.ronda.slice(corre), ...s.ronda.slice(0, corre)], x = { g: new Guardia(j, c, 60 + i * 7, medio(ruta[0]!)), vista: new Vista(), ruta: i % 2 && i > 1 ? ruta.reverse() : ruta, i: 0, para: i, sospecha: 0 };
        j.render.objetos.add(x.vista.objeto);
        cuida.push(x);
      }
    };
    const vigilar = (j: Juego, p: Plan, dt: number): void => {
      const u = j.jugador, m = j.mundo, modo = modoDe(p.etapa === 'huida' && p.modo === 'disfraz' ? 'sombra' : p.modo), alcance = alcanceDe(u.agachado, modo);
      distrae = Math.max(0, distrae - dt);
      for (const x of cuida) {
        const lejos = plano(x.g.pos, u.pos), seVe = ve(m, x.g.pos, x.g.rumbo, u.pos, alcance, ABRE, u.agachado ? 0.7 : 1.1), oye = !u.agachado && lejos < OYEN * modo.ve && Math.abs(x.g.pos[1] - u.pos[1]) < 2;
        x.sospecha = sospechar(x.sospecha, seVe || oye ? lejos : null, Math.max(alcance, OYEN), dt);
        // Mira hacia donde le pareció ver algo.
        if (x.sospecha > 0.35 && (seVe || oye)) { x.g.a.ruta = []; x.para = PARA; x.g.mirar(u.pos); }
        else if (!x.g.a.ruta.length && (x.para -= dt) <= 0) {
          const aca = celdaDe(m, x.g.pos), meta = distrae ? p.sitio.entrega : x.ruta[(x.i = (x.i + 1) % x.ruta.length)]!, a = aca && alcanzar(m, aca, distrae ? 9000 : BUSCA, (q) => q[0] === meta[0] && q[1] === meta[1] && q[2] === meta[2]);
          if (a?.hallado) x.g.a.ruta = a.ruta(a.hallado).slice(1);
          x.para = distrae || PARA;
        }
        x.g.actualizar(dt, distrae ? 4.5 : RONDA, x.sospecha > 0.35);
        x.vista.actualizar(x.g.pos, x.g.rumbo, alcance, x.sospecha);
        if (x.sospecha >= 1) { alarma(j, p, p.etapa === 'huida' ? '¡Te vieron con la bolsa!' : '¡Te vieron!'); return; }
      }
    };
    const presentar = (j: Juego, dt: number): void => {
      const p = g.plan, u = j.jugador, c = p && ciudadesDe(j).find((x) => x.clave === p.sitio.ciudad);
      if (!p || !c) { if (caja || cuida.length || marca) limpiar(j); return; }
      const s = p.sitio, lejos = plano(u.pos, s.caja), cerca = lejos < EMPIEZA && Math.abs(u.pos[1] - s.caja[1]) < 14;
      if (lejos < SE_VE && !caja) {
        const dibujo = new Caja(s.caja, s.mira), [x, y, z] = medio(s.caja), charla: Interactuable = { radio: 0.55, nombre: 'Caja fuerte de Grajo', get rotulo() { return p.etapa === 'huida' ? 'Vacía' : trabaja ? 'Frenar la aguja' : 'Abrir la cerradura'; }, centro: () => [x, y + 0.5, z], alUsar: (juego) => tocarCaja(juego, p) };
        dibujo.abierta = p.etapa === 'huida';
        caja = { dibujo, charla, de: p };
        j.render.objetos.add(dibujo.objeto); j.interactuables.add(charla);
      } else if (caja && (lejos > SE_VE + 6 || caja.de !== p)) { caja.dibujo.liberar(); j.interactuables.delete(caja.charla); caja = null; }
      caja?.dibujo.actualizar(dt);
      // Mirar el lugar.
      const i = p.etapa === 'plan' ? s.mirar.findIndex((_, k) => !p.visto.includes(k)) : -1, va = i >= 0 ? s.mirar[i]! : p.etapa === 'huida' ? s.entrega : null, k = va?.join() ?? '';
      if (k !== marcaEn) { marca?.objeto.removeFromParent(); marca = null; marcaEn = k; if (va) { marca = new Parada(va, false, p.etapa === 'huida' ? 1.6 : 1); j.render.objetos.add(marca.objeto); } }
      if (marca) { marca.actualizar(dt); marca.objeto.visible = p.etapa !== 'huida' || plano(u.pos, medio(s.entrega)) > 7; }
      if (i >= 0 && plano(u.pos, medio(s.mirar[i]!)) < 1.7 && Math.abs(u.pos[1] - s.mirar[i]![1]) < 2) {
        p.visto.push(i);
        acorde(587, 740);
        j.avisar([`Cuidan ${Math.max(2, cuidan(g.hechos) - Number(bandosDe(j)?.nivel('bandada') === 3))}: uno entra y sale, los demás dan la vuelta.`, 'Lo que ve cada guardia se pinta en el piso. Agachado, te ven desde mucho más cerca.', `La salida: con la bolsa hay que cruzar la ciudad. ${PIA} espera lejos de acá.`][p.visto.length - 1] ?? 'Anotado.', 5500);
        if (falta(p).length && p.visto.length >= s.mirar.length) j.avisar(`Ya viste todo. Volvé con ${PIA}.`, 4000);
        preparado(j, p);
      }
      if (p.etapa === 'plan') return;
      // Con el sol se termina: hay demasiada gente.
      if (!j.esNoche) {
        if (p.etapa === 'huida' || adentroYa) { const con = p.etapa === 'huida'; if (con) perder(j, p); else { limpiar(j); p.sono = false; } j.avisar(con ? 'Amaneció, y con tanta gente hubo que dejar la bolsa. Mañana a la noche hay otra oportunidad.' : 'Amaneció. Esta noche se puede probar otra vez.', 6000); }
        return;
      }
      if (g.mal === g.dia && p.etapa === 'lista') return;
      if (cerca && !cuida.length && !estrellas(j)) {
        ponerCuida(j, p, c);
        if (!adentroYa) {
          adentroYa = true;
          if (p.etapa === 'lista') {
            const { distrae: seg } = modoDe(p.modo);
            distrae = seg;
            if (seg) { const [a, b, z] = s.entrega; for (let n = 0; n < 5; n++) { sonar({ tono: 300 + n * 60, hasta: 1500, dura: 0.5, onda: 'triangle', volumen: 0.06, demora: n * 0.5 }); j.render.particulas.estallar([a + n - 2, b + 9 + (n % 3) * 2, z], { arriba: COHETES[n % 3]!, lado: '#fff3d6' }, 40); } for (const x of cuida) x.para = 0; }
            j.avisar(seg ? '¡Ahí van los cohetes! Tenés cuarenta segundos con el camino casi libre.' : 'Ahí está. Agachate y fijate hacia dónde miran.', 5000);
          }
        }
      } else if (cuida.length && (!cerca || estrellas(j)) && lejos > EMPIEZA + 6) sacarCuida();
      if (cuida.length) vigilar(j, p, dt);
      if (trabaja) { trabaja.t += dt; if (plano(u.pos, medio(s.caja)) > SUELTA) trabaja = null; }
      if (p.etapa === 'huida') { if (!bolsa) { bolsa = mallaBolsa(); j.render.objetos.add(bolsa); } bolsa.position.set(u.pos[0] - Math.sin(u.yaw) * 0.3, u.pos[1] + (u.agachado ? 0.85 : 1.15), u.pos[2] + Math.cos(u.yaw) * 0.3); bolsa.rotation.y = -u.yaw; }
    };
    /** Pía espera en la taberna, o donde se quedó en llevarle la bolsa. */
    const verPia = (j: Juego, dt: number): void => {
      const u = j.jugador.pos, h = g.plan?.etapa === 'huida' ? g.plan.sitio : null, x = buscar(j).map((q) => ({ c: q.c, pos: h?.ciudad === q.c.clave ? h.entrega : q.pos })).find((q) => plano(q.pos, u) < SE_VE && Math.abs(q.pos[1] - u[1]) < 24), clave = x ? `${x.c.clave}:${x.pos.join()}` : '';
      if (pia && pia.clave !== clave) { j.render.objetos.remove(pia.figura.objeto); pia.figura.liberar(); j.interactuables.delete(pia.charla); pia = null; }
      if (x && !pia) {
        const pos = medio(x.pos), cultura = CULTURAS[x.c.cultura]!, rol = cultura.roles.find((q) => q.ella && !q.nino && q.id !== 'custodia') ?? cultura.roles[0]!, visible: Quien = { datos: { ...alguienNuevo([], 77, pos, () => 0), nombre: PIA, semilla: 4177 }, cuerpo: { pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0 };
        const figura = new FiguraPoblador(visible, { ...cultura.aspecto(rol, 4177), porte: 'pia' }), { c } = x;
        pia = { clave, figura, visible, charla: { radio: 0.65, nombre: PIA, rotulo: `Hablar con ${PIA}`, centro: () => [pos[0], pos[1] + 1.1, pos[2]], alUsar: (juego) => charlar(juego, c) } };
        j.render.objetos.add(figura.objeto); j.interactuables.add(pia.charla);
      }
      pia?.figura.actualizar(pia.visible, j.jugador.ojos, j.esNoche, dt);
    };

    r.bloque({ id: TROFEO, nombre: 'Caja fuerte', arriba: '#7b8b95', lado: '#4d5a63', dureza: 0.8, choca: true, modelo: cajaFuerte, miniatura: chico(cajaFuerte, 0.62, 0.5), detalle: 'Igual a la de Grajo. Un recuerdo del primer golpe' });
    r.ficha({ id: 'golpe', capitulo: 'Viajes', nombre: 'El gran golpe', objeto: TROFEO, detalle: 'Crispín Grajo se queda con lo que la gente le deja en garantía. Se mira el lugar, se consiguen ganzúas, se elige cómo entrar y se abre su caja de noche. Todo vuelve a sus dueños.', pista: 'Hay alguien que espera cerca de cada taberna, y habla bajito.' });
    r.lugar({ id: 'golpe', lista: lugares });
    r.nota({ id: 'golpe', renglones: () => { const p = paso(); return p ? [{ titulo: p.titulo, detalle: p.detalle, listo: false }] : []; } });
    r.sistema({
      id: 'golpe',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      // Lo que se lleva hecho va con quien viaja; el plan es de cada archipiélago.
      viaja: (d, alla) => ({ ...nuevo(), ...(alla as Guardado | undefined), hechos: (d as Guardado).hechos }),
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        limpiar(j);
        if (pia) { j.render.objetos.remove(pia.figura.objeto); pia.figura.liberar(); pia = null; }
        pias = null; antes = j.hora;
        juego = j;
        j.datos.golpe = { get hechos() { return g.hechos; } };
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) g.dia++;
        antes = j.hora;
        guardiasDe(j)?.alAtrapar.add(atraparon);
        verPia(j, dt);
        presentar(j, dt);
        cerradura ??= new Cerradura();
        cerradura.pintar(trabaja ? { traba: trabaja.traba, marca: marcaDe(trabaja.semilla, trabaja.traba), aguja: aguja(trabaja.t, trabaja.traba) } : null);
      },
    });
  },
} satisfies Paquete;
