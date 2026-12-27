import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import type { PuenteMapa } from '../mapa';
import type { Puente } from '../pueblo/puente';
import { haciaDonde } from '../vecindad';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import type { Vecino } from '../vecindad/vecino';
import { Cartel } from './cartel';
import { adentro, ciudadesDe, fincasDe, type Finca, type PropiedadesVivas } from './catalogo';
import { amanecer, ampliar, CORAZONES, DIAS_MAX, gana, limpio, type Mia, NIVEL_MAX, nueva, seCansa, sueldos, surtir, tope, venta } from './cuentas';
import { conPuesto } from './empleados';
import { Escena } from './escena';
import { dias, gerencia, monedas } from './gerencia';
import { A_LA_VEZ, frena, manana, PROBLEMAS } from './problemas';

const MONEDA = 'base:moneda', DORADO = '#f0c65a', VERDE = '#7fc48a', ROJO = '#a8452f', ROJO_CLARO = '#e2604c', PROPIO = '#3f7a5c';
/** Metros a los que se ven los carteles. */
const SE_VE = 48;
/** Segundos entre un aviso de la mañana y el que sigue. */
const ENTRE = 6;
type Opcion = Dialogo['opciones'][number];

/** Casas y negocios que se compran en las ciudades. Las cuentas están en `cuentas.ts` y qué se vende, en `catalogo.ts`. */
export default {
  id: 'propiedades',
  requiere: ['base'],
  instalar(r) {
    let mias: Record<string, Mia> = {}, cargado = false, fincas: Finca[] | null = null, antes = 0, avisos: string[] = [], espera = 0;
    const escenas = new Map<string, Escena>();
    const carteles = new Map<string, { cartel: Cartel; charla: Interactuable }>();
    const nombre = (id: string) => r.def(r.num(id)).nombre.toLowerCase();
    const vecinoDe = (f: Finca): Vecino | undefined => pueblosVecinos.lista().find((v) => claveDe(v.t) === f.ciudad);
    const lugarDe = (f: Finca): string => vecinoDe(f)?.t.nombre ?? '';
    const suyas = (): Finca[] => (fincas ?? []).filter((f) => mias[f.clave]);
    /** La casa propia, sin alquilar, donde queda ese lugar. */
    const casaEn = (p: Readonly<Vec3>): Finca | undefined => suyas().find((f) => f.tipo.clase === 'casa' && !mias[f.clave]!.alquilada && adentro(f.edificio, p));

    const buscar = (j: Juego): Finca[] => (fincas ??= ciudadesDe(j).flatMap((c) => fincasDe(j.mundo, c, (id) => r.existe(id), (k) => !!mias[k])));

    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const tintin = (): void => [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 }));
    const pagar = (j: Juego, n: number): boolean => j.inventario.cuentaDe(MONEDA) >= n && j.inventario.gastar(r.num(MONEDA), n);
    const cobrar = (j: Juego, n: number): void => { if (n) j.inventario.sumar(r.num(MONEDA), n); tintin(); };
    /** Si quedó algo puesto por quien juega adentro de la casa. */
    const conCosas = (j: Juego, f: Finca): boolean => {
      const m = j.mundo, obra = new Map(vecinoDe(f)?.t.obra);
      for (const [i, b] of m.cambios) if (b && m.celdas[i] === b && obra.get(i) !== b && adentro(f.edificio, m.posicion(i))) return true;
      return false;
    };

    /* ---- Las charlas del cartel ---- */
    const decir = (j: Juego, f: Finca, parrafos: string[], opciones: Opcion[], tratos: Dialogo['tratos'] = []) => j.hablar({ nombre: f.tipo.nombre, oficio: lugarDe(f), color: mias[f.clave] ? VERDE : DORADO, parrafos: parrafos.filter(Boolean), opciones, tratos });
    const pago = (cantidad: number, hay?: number): Pieza => ({ id: MONEDA, cantidad, ...(hay === undefined ? {} : { hay }) });
    const signo = (f: Finca): Pieza => ({ signo: f.tipo.clase === 'casa' ? '⌂' : '★', color: VERDE, que: f.tipo.nombre, cantidad: 1 });

    const ofrecer = (j: Juego, f: Finca): void => {
      const { tipo: t } = f, v = vecinoDe(f), faltan = CORAZONES[t.clase] - (v?.corazones ?? 0), hay = j.inventario.cuentaDe(MONEDA), sola = nueva();
      const trato = { pide: [pago(t.precio, hay)], da: [signo(f)], detalle: `${t.nombre} en ${lugarDe(f)}` }, puede = faltan <= 0 && hay >= t.precio;
      decir(j, f, [
        t.clase === 'casa' ? 'Se vende. Vas a poder dormir, guardar tus cosas y cambiarla a tu gusto, o ponerla en alquiler.' : `Se vende el negocio. Da ${monedas(gana(t, sola, false))} por día, y ${gana(t, sola, true)} si le llevás ${nombre(t.surte![0])}.`,
        faltan > 0 ? `Acá sólo le venden a quien conocen. Te ${faltan === 1 ? 'falta 1 corazón' : `faltan ${faltan} corazones`} de amistad con ${lugarDe(f)}.` : hay < t.precio ? `Te faltan ${monedas(t.precio - hay)}.` : '',
      ], [{ texto: 'Ahora no' }, ...(puede ? [{ texto: 'Comprar', trato, accion: () => {
        if (mias[f.clave] || !pagar(j, t.precio)) return;
        mias[f.clave] = sola;
        [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.45, onda: 'triangle', volumen: 0.09, demora: i * 0.12 }));
        j.render.particulas.estallar(f.cartel, { arriba: DORADO, lado: VERDE }, 40);
        j.avisar(t.clase === 'casa' ? '¡La casa es tuya! Usá la cama para dormir y reaparecer acá. Quien vivía adentro se muda a la taberna.' : '¡El negocio es tuyo! La ganancia se junta en la caja: pasá por el cartel a buscarla.', 7000);
        listo(j);
      } }] : [])], puede ? [] : [trato]);
    };
    const seguro = (j: Juego, f: Finca, m: Mia): void => {
      const n = venta(f.tipo, m);
      decir(j, f, [`¿Vendés ${f.tipo.nombre} por ${monedas(n)}?`, m.caja ? 'Ahí ya está contado lo que hay en la caja.' : '', m.gente?.length ? `${m.gente.map((e) => e.nombre).join(' y ')} ${m.gente.length === 1 ? 'se queda' : 'se quedan'} sin trabajo acá.` : ''], [{ texto: 'No, me la quedo', accion: () => administrar(j, f, m) }, { texto: 'Sí, vender', accion: () => {
        if (mias[f.clave] !== m) return;
        delete mias[f.clave];
        cobrar(j, n);
        j.avisar(`Vendiste ${f.tipo.nombre} por ${monedas(n)}.`, 4000);
        listo(j);
      } }]);
    };
    const todas = (j: Juego, f: Finca, m: Mia): void => {
      const l = suyas();
      decir(j, f, [...l.map((q) => { const x = mias[q.clave]!; return `${q.tipo.nombre}, ${lugarDe(q)}: ${q.tipo.clase === 'casa' && !x.alquilada ? 'para vos' : `${monedas(limpio(q.tipo, x))} por día, ${x.caja} en la caja`}${x.problema ? `. ${PROBLEMAS[x.problema.clase].nombre}` : ''}.`; }), `En total, ${monedas(l.reduce((s, q) => s + limpio(q.tipo, mias[q.clave]!), 0))} por día.`], [{ texto: 'Volver', accion: () => administrar(j, f, m) }]);
    };
    const oficina = gerencia({
      decir, pagar, cobrar, listo, nombre,
      volver: (j, f, m) => administrar(j, f, m),
      seguir: (j, f) => seguir(j, f),
      gasta: (j, id, n) => j.inventario.cuentaDe(id) >= n && j.inventario.gastar(r.num(id), n),
      gesto: (f, e, g) => escenas.get(f.clave)?.gesto(e, g),
    });
    const lugares = () => suyas().map((f) => {
      const m = mias[f.clave]!, p = m.problema;
      return { id: `propiedades:${f.clave}`, nombre: f.tipo.nombre, detalle: p ? PROBLEMAS[p.clase].nombre : f.tipo.clase === 'casa' && !m.alquilada ? 'Tu casa' : `En la caja: ${monedas(m.caja)}`, pos: escenas.get(f.clave)?.presa ?? f.cartel, signo: p ? 'mision' : f.tipo.clase === 'casa' ? 'casa' : 'negocio', color: p && frena(m) ? ROJO_CLARO : VERDE, propio: true } as const;
    });
    const seguir = (j: Juego, f: Finca): void => { const l = lugares().find((x) => x.id === `propiedades:${f.clave}`); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };
    /** Los negocios con alguien a cargo mandan su caja a donde esté quien juega. */
    const aCargo = (): Mia[] => suyas().map((q) => mias[q.clave]!).filter((x) => x.caja && conPuesto(x, 'encargado'));
    const administrar = (j: Juego, f: Finca, m: Mia): void => {
      const { tipo: t } = f, hay = j.inventario.cuentaDe(MONEDA), sube = ampliar(t, m), volver = () => administrar(j, f, m), opciones: Opcion[] = [], tratos: NonNullable<Dialogo['tratos']> = [];
      const conLugar = (hacer: () => void) => () => (conCosas(j, f) ? decir(j, f, ['Todavía hay cosas tuyas adentro. Sacalas primero, así no se pierde nada.'], [{ texto: 'Entiendo', accion: volver }]) : hacer());
      if (m.caja) opciones.push({ texto: `Retirar ${monedas(m.caja)}`, accion: () => { const n = m.caja; m.caja = 0; cobrar(j, n); listo(j); volver(); } });
      if (t.surte) {
        const [id, k] = t.surte, lleva = j.inventario.cuentaDe(id), n = surtir(t, m, lleva);
        const trato = (d: number): Trato => ({ pide: [{ id, cantidad: k * d, hay: lleva }], da: [{ signo: '☀', color: DORADO, que: 'días surtido', cantidad: d }], detalle: `Surtirlo por ${dias(d)}` });
        if (n) opciones.push({ texto: 'Surtir', trato: trato(n), accion: () => { if (j.inventario.gastar(r.num(id), k * n)) { m.dias += n; tintin(); listo(j); } volver(); } }); else if (m.dias < DIAS_MAX) tratos.push(trato(1));
      }
      if (sube !== null) {
        const trato: Trato = { pide: [pago(sube, hay)], da: [{ signo: '★', color: DORADO, que: 'nivel', cantidad: m.nivel + 1 }], detalle: `Ampliarlo: ${gana(t, { ...m, nivel: m.nivel + 1 }, true)} por día` };
        if (hay >= sube) opciones.push({ texto: 'Ampliar', trato, accion: () => { if (pagar(j, sube)) { m.nivel++; [523, 659, 880].forEach((tono, i) => sonar({ tono, dura: 0.35, volumen: 0.08, demora: i * 0.1 })); listo(j); } volver(); } }); else tratos.push(trato);
      }
      if (t.clase === 'casa') opciones.push(m.alquilada
        ? { texto: 'Dejar de alquilarla', accion: () => { m.alquilada = false; listo(j); volver(); } }
        : { texto: `Ponerla en alquiler (${gana(t, { ...m, alquilada: true })} por día)`, accion: conLugar(() => { m.alquilada = true; listo(j); volver(); }) });
      if (m.problema) opciones.unshift({ texto: `${m.problema.clase === 'pedido' ? 'Ver el pedido' : `Problema: ${PROBLEMAS[m.problema.clase].nombre.toLowerCase()}`}`, accion: () => oficina.problema(j, f, m) });
      if (t.clase === 'negocio') opciones.push({ texto: `Empleados (${m.gente?.length ?? 0} de ${m.nivel})`, accion: () => oficina.personal(j, f, m) });
      const otras = aCargo().filter((x) => x !== m), suma = otras.reduce((n, x) => n + x.caja, 0);
      if (suma) opciones.push({ texto: `Retirar lo de los otros negocios (${monedas(suma)})`, accion: () => { let n = 0; for (const x of otras) { n += x.caja; x.caja = 0; } cobrar(j, n); listo(j); volver(); } });
      if (suyas().length > 1) opciones.push({ texto: 'Ver todo lo mío', accion: () => todas(j, f, m) });
      opciones.push({ texto: 'Vender', accion: t.clase === 'casa' ? conLugar(() => seguro(j, f, m)) : () => seguro(j, f, m) });
      decir(j, f, t.clase === 'casa' && !m.alquilada ? ['Es tu casa. Lo que cambies adentro queda como lo dejes.', m.caja ? `Quedaron ${monedas(m.caja)} en la caja.` : ''] : [
        `${t.clase === 'casa' ? 'Está alquilada' : `Nivel ${m.nivel} de ${NIVEL_MAX}`}. Deja ${monedas(limpio(t, m))} por día${m.gente?.length ? `, con ${sueldos(t, m)} de sueldos ya pagos` : ''}. En la caja hay ${m.caja} de ${tope(t, m)}.`,
        t.clase === 'casa' ? '' : m.dias ? `Está surtido por ${dias(m.dias)}.` : conPuesto(m, 'compras') ? `${conPuesto(m, 'compras')!.nombre} consigue lo que hace falta.` : `Sin ${nombre(t.surte![0])} trabaja a medias.`,
      ], [{ texto: 'Hasta luego' }, ...opciones], tratos);
    };

    /* ---- Lo que completan los pueblos ---- */
    pueblosVecinos.mio = (p) => !!casaEn(p);
    pueblosVecinos.ventas = (_, v) => {
      const l = (fincas ?? []).filter((f) => f.ciudad === claveDe(v.t) && !mias[f.clave]);
      return l.length ? [{ texto: '¿Qué hay en venta?', accion: (juego) => juego.hablar({
        nombre: v.t.nombre, color: DORADO, opciones: [{ texto: 'Gracias' }],
        parrafos: [...l.map((f) => `${f.tipo.nombre}: ${monedas(f.tipo.precio)}, al ${haciaDonde(juego.jugador.pos, f.cartel)}.`), `Se compra en el cartel de la puerta. Para una casa pedimos ${CORAZONES.casa} corazón de amistad; para un negocio, ${CORAZONES.negocio}.`],
      }) }] : [];
    };
    r.lugar({ id: 'propiedades', lista: lugares });
    r.nota({ id: 'propiedades', renglones: () => suyas().flatMap((f) => { const p = mias[f.clave]!.problema; return p ? [{ titulo: `${f.tipo.nombre}: ${PROBLEMAS[p.clase].nombre.toLowerCase()}`, detalle: p.clase === 'ratones' && (p.cual ?? 0) < 5 ? `quedan ${p.cual}` : escenas.get(f.clave)?.persigue ? '¡alcanzalo!' : `en ${lugarDe(f)}`, listo: false }] : []; }) });

    const irse = (k: string): void => { escenas.get(k)?.liberar(); escenas.delete(k); };
    const guardarCartel = (j: Juego, k: string): void => { const c = carteles.get(k)!; c.cartel.liberar(); j.interactuables.delete(c.charla); carteles.delete(k); };
    r.sistema({
      id: 'propiedades',
      guardar: () => mias,
      cargar(_, d) { mias = d as Record<string, Mia>; cargado = true; },
      iniciar(j) {
        if (!cargado) mias = {};
        cargado = false;
        for (const k of [...carteles.keys()]) guardarCartel(j, k);
        for (const k of [...escenas.keys()]) irse(k);
        fincas = null; avisos = []; antes = j.hora;
        j.datos.propiedades = { mias: () => (buscar(j), suyas()).map((f) => ({ clave: f.clave, clase: f.tipo.clase, nombre: f.tipo.nombre })), negocios: (ciudad) => suyas().filter((f) => f.ciudad === ciudad && f.tipo.clase === 'negocio').map((f) => ({ nombre: f.tipo.nombre, sumar(n) { const m = mias[f.clave]!, k = Math.max(0, Math.min(n, tope(f.tipo, m) - m.caja)); m.caja += k; return k; } })) } satisfies PropiedadesVivas;
        // Sin pueblos no hay ciudades: no se vende nada.
        (j.datos.pueblo as Puente | undefined)?.propias.push((p) => !!casaEn(p));
      },
      actualizar(j, dt) {
        const l = buscar(j);
        if (j.hora < antes - 0.5) {
          let entra = 0, llenas = 0, hay = suyas().filter((f) => mias[f.clave]!.problema).length, nuevo = false;
          const dicen: string[] = [];
          for (const f of suyas()) {
            const m = mias[f.clave]!, t = f.tipo, jefe = conPuesto(m, 'encargado');
            entra += amanecer(t, m);
            if (gana(t, m) && m.caja >= tope(t, m)) llenas++;
            const va = seCansa(m);
            if (va) dicen.push(`${va.nombre} dejó ${t.nombre}: hace días que la caja no alcanza para su sueldo.`);
            if (t.clase !== 'negocio' || j.creativo) continue;
            // Uno nuevo por mañana, como mucho.
            const que = manana(t, m, Math.random, (id) => r.existe(id), !nuevo && hay < A_LA_VEZ);
            if (que === 'nuevo') { nuevo = true; hay++; const d = PROBLEMAS[m.problema!.clase]; dicen.push(`${t.nombre}, ${lugarDe(f)}: ${d.que} ${jefe && frena(m) ? `Mañana lo resuelve ${jefe.nombre}, o podés ir vos.` : 'Pasá por el cartel.'}`); if (!jefe || !frena(m)) seguir(j, f); }
            else if (que === 'resuelto') { hay--; dicen.push(`${jefe!.nombre} resolvió el problema de ${t.nombre}.`); }
            else if (que) { hay--; dicen.push(`El pedido grande de ${t.nombre} se fue. Ya va a haber otro.`); }
          }
          // Espera un poco: al despertar hay otros avisos.
          if (entra || llenas) dicen.unshift(`${entra > 0 ? `Tus propiedades juntaron ${monedas(entra)}.` : entra ? `Los gastos de tus negocios fueron más que las ventas: salieron ${monedas(-entra)} de las cajas.` : 'Tus propiedades no juntaron nada.'}${llenas ? ` ${llenas === 1 ? 'Una caja está llena' : `${llenas} cajas están llenas`}: pasá a retirar.` : ''}`);
          if (dicen.length) { avisos = dicen; espera = 5; j.eventos.emitir('contadores', undefined); }
        }
        antes = j.hora;
        if (avisos.length && (espera -= dt) <= 0) { j.avisar(avisos.shift()!, ENTRE * 1000 - 300); espera = ENTRE; }
        const [x, y, z] = j.jugador.pos;
        for (const f of l) {
          const [a, b, c] = f.cartel, seVe = Math.hypot(a - x, b - y, c - z) < SE_VE, m = mias[f.clave];
          let q = carteles.get(f.clave);
          const viva = escenas.get(f.clave);
          if (viva && (!m || (!seVe && !viva.persigue))) irse(f.clave);
          else if (m && f.tipo.clase === 'negocio' && (viva || seVe) && (viva || m.gente?.length || m.problema)) {
            const e = viva ?? new Escena(j, f, m, ciudadesDe(j).find((q) => q.clave === f.ciudad), {
              hablarCon: (quien) => oficina.ficha(j, f, m, quien), quejarse: () => oficina.quejarse(j, f, m),
              atrapado: () => oficina.resolver(j, f, m, '¡Lo alcanzaste! «Bueno, bueno. Tomá. Era para ver si alguien miraba.»'),
              raton: (quedan) => { j.eventos.emitir('contadores', undefined); if (!quedan) oficina.resolver(j, f, m, `Ni un ratón más en ${f.tipo.nombre}.`); },
            });
            escenas.set(f.clave, e);
            e.actualizar(dt);
          }
          if (!seVe) { if (q) guardarCartel(j, f.clave); continue; }
          if (!q) {
            const cartel = new Cartel(f.cartel, f.mira), { x: cx, y: cy, z: cz } = cartel.objeto.position, centro: Vec3 = [cx, cy, cz];
            q = { cartel, charla: { radio: 0.45, nombre: f.tipo.nombre, get rotulo() { const x = mias[f.clave]; return x ? (x.problema ? 'Ver qué pasa' : 'Administrar') : `Ver precio: ${monedas(f.tipo.precio)}`; }, centro: () => centro, alUsar: (juego) => { const mia = mias[f.clave]; if (mia) (mia.problema ? oficina.problema : administrar)(juego, f, mia); else ofrecer(juego, f); } } };
            carteles.set(f.clave, q);
            j.render.objetos.add(cartel.objeto);
            j.interactuables.add(q.charla);
          }
          q.cartel.escribir(m ? (m.problema ? (frena(m) ? '¡PROBLEMA!' : 'PEDIDO') : m.alquilada ? 'ALQUILADA' : f.tipo.clase === 'casa' ? 'TU CASA' : 'TU NEGOCIO') : 'EN VENTA', m ? (f.tipo.clase === 'negocio' ? '★'.repeat(m.nivel) : '⌂') : `${f.tipo.precio} ●`, m && !(m.problema && frena(m)) ? PROPIO : ROJO);
          q.cartel.actualizar(dt, !!m?.caja);
        }
      },
    });
  },
} satisfies Paquete;
