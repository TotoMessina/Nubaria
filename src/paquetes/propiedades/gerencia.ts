import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Pieza, Trato } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Finca } from './catalogo';
import type { Mia } from './cuentas';
import { candidatos, contratar, despedir, DESDE, lugarPara, nivelDe, NIVELES, PREMIO, PUESTOS, RASGOS, sueldoDe, type Empleado, type Puesto } from './empleados';
import { agradecen, cerrar, cuesta, PLAZO, PROBLEMAS, QUEJAS } from './problemas';

type Opcion = Dialogo['opciones'][number];
const MONEDA = 'base:moneda', VERDE = '#7fc48a', ROJO = '#e2604c';
export const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
/** Lo que la gerencia necesita del cartel. */
export interface Oficina {
  decir(j: Juego, f: Finca, parrafos: string[], opciones: Opcion[], tratos?: Dialogo['tratos']): void;
  pagar(j: Juego, n: number): boolean;
  cobrar(j: Juego, n: number): void;
  listo(j: Juego): void;
  nombre(id: string): string;
  /** Vuelve a la charla del cartel. */
  volver(j: Juego, f: Finca, m: Mia): void;
  /** Marca el negocio en la brújula. */
  seguir(j: Juego, f: Finca): void;
  gasta(j: Juego, id: string, n: number): boolean;
  gesto(f: Finca, e: Empleado, r: 'rie' | 'asiente' | 'niega' | 'baila'): void;
}
const DICEN: Readonly<Record<Puesto, readonly string[]>> = {
  ventas: ['Hoy vendí uno a alguien que sólo entró a preguntar la hora.', 'El truco es saludar primero y vender después.', 'Hay quien viene todos los días y no compra nada. Igual me alegra el rato.'],
  compras: ['Regateé con tres barcos esta mañana. Gané dos veces.', 'El depósito está lleno. No abras la puerta de golpe.', 'Conozco a alguien que conoce a alguien que tiene lo que nos falta.'],
  encargado: ['Todo en orden. Y lo que no, mañana va a estar en orden.', 'Las cuentas cierran. Las hice dos veces.', 'Vos andá tranquilo, que de acá me ocupo yo.'],
};

export function gerencia(o: Oficina) {
  const pago = (cantidad: number, hay?: number): Pieza => ({ id: MONEDA, cantidad, ...(hay === undefined ? {} : { hay }) });
  const fama = (j: Juego, puntos: number) => { j.eventos.emitir('fama', { por: 'propiedad', puntos }); j.eventos.emitir('experiencia', { puntos: 10 }); };
  const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));

  /* ---- Empleados ---- */
  const personal = (j: Juego, f: Finca, m: Mia): void => {
    const g = m.gente ?? [], libres = m.nivel - g.length;
    o.decir(j, f, [
      ...g.map((e) => `${e.nombre}, ${PUESTOS[e.puesto].nombre.toLowerCase()}: ${NIVELES[nivelDe(e)]}. Cobra ${sueldoDe(f.tipo, m, e)} por día.`),
      libres > 0 ? `${libres === 1 ? 'Hay lugar para una persona' : `Hay lugar para ${libres} personas`}. Los sueldos salen de la caja cada mañana.` : m.nivel < 3 ? 'No entra nadie más. Si ampliás el negocio hay lugar para otra persona.' : 'El equipo está completo.',
      ...(libres > 0 ? (Object.keys(PUESTOS) as Puesto[]).filter((p) => lugarPara(m, p)).map((p) => `${PUESTOS[p].nombre}: ${PUESTOS[p].que}`) : []),
    ], [{ texto: 'Volver', accion: () => o.volver(j, f, m) }, ...(Object.keys(PUESTOS) as Puesto[]).filter((p) => lugarPara(m, p)).map((p): Opcion => ({ texto: `Buscar: ${PUESTOS[p].nombre.toLowerCase()}`, accion: () => elegir(j, f, m, p) })), ...g.map((e): Opcion => ({ texto: `Hablar de ${e.nombre}`, accion: () => ficha(j, f, m, e, true) }))]);
  };
  const elegir = (j: Juego, f: Finca, m: Mia, p: Puesto): void => {
    const hay = j.inventario.cuentaDe(MONEDA), l = candidatos(f.clave, m, p, CULTURAS[f.cultura]!.nombres), opciones: Opcion[] = [], tratos: Trato[] = [];
    for (const e of l) {
      const sueldo = sueldoDe(f.tipo, m, e), seña = sueldo * PREMIO.sueldos, trato: Trato = { pide: [pago(seña, hay)], da: [{ signo: '☺', color: VERDE, que: e.nombre, cantidad: 1 }], detalle: `${e.nombre}: ${RASGOS[e.rasgo].dicen} ${sueldo} por día` };
      if (hay < seña) { tratos.push(trato); continue; }
      opciones.push({ texto: 'Contratar', trato, accion: () => {
        if (!lugarPara(m, p) || !o.pagar(j, seña)) return;
        contratar(m, e);
        acorde(523, 659, 784);
        j.avisar(`${e.nombre} empieza hoy en ${f.tipo.nombre}. ${PUESTOS[p].que}`, 6000);
        j.eventos.emitir('logro', { que: 'contratar', cosa: p });
        o.listo(j);
      } });
    }
    o.decir(j, f, [`${PUESTOS[p].nombre}. ${PUESTOS[p].que}`, 'Contratar cuesta dos sueldos, una sola vez. Con los días todos aprenden y rinden más. Cada dos días se presenta gente distinta.'], [{ texto: 'Volver', accion: () => personal(j, f, m) }, ...opciones], tratos);
  };
  const ficha = (j: Juego, f: Finca, m: Mia, e: Empleado, deCartel = false): void => {
    if (!m.gente?.includes(e)) return;
    const n = nivelDe(e), falta = Math.ceil(((DESDE[n + 1] ?? 0) - e.dias) / RASGOS[e.rasgo].aprende), sueldo = sueldoDe(f.tipo, m, e), premio = sueldo * PREMIO.sueldos, hay = j.inventario.cuentaDe(MONEDA), l = DICEN[e.puesto], opciones: Opcion[] = [];
    if (n < 2 && !e.premio) opciones.push(hay >= premio ? { texto: `Darle un premio (${monedas(premio)})`, accion: () => {
      if (e.premio || !o.pagar(j, premio)) return;
      e.premio = true; e.dias += PREMIO.dias;
      acorde(659, 880); o.gesto(f, e, 'baila');
      j.avisar(nivelDe(e) > n ? `${e.nombre}: ¡Gracias! Ya ${NIVELES[nivelDe(e)]}.` : `${e.nombre}: ¡Gracias! Así da gusto venir a trabajar.`, 4000);
      o.listo(j);
    } } : { texto: `Darle un premio (${monedas(premio)})`, apagada: 'No te alcanza' });
    opciones.push({ texto: 'Despedir', accion: () => o.decir(j, f, [`¿Despedir a ${e.nombre}? Lo que aprendió se va con quien se va.`], [{ texto: 'No, se queda', accion: () => ficha(j, f, m, e, deCartel) }, { texto: 'Sí, despedir', accion: () => { despedir(m, e); j.avisar(`${e.nombre} ya no trabaja en ${f.tipo.nombre}.`, 4000); o.listo(j); } }]) });
    o.decir(j, f, [
      `${e.nombre}: «${m.problema && m.problema.clase !== 'pedido' ? (e.puesto === 'encargado' ? 'Ya lo vi. Mañana está resuelto.' : 'Hoy está difícil trabajar acá. ¿Le das una mano al lugar?') : l[((m.edad ?? 0) + e.semilla) % l.length]!}»`,
      `${PUESTOS[e.puesto].nombre}: ${NIVELES[n]}${n < 2 ? `, y ${falta === 1 ? 'falta 1 día' : `faltan ${dias(falta)}`} para el nivel que sigue` : ''}. Cobra ${sueldo} por día. ${RASGOS[e.rasgo].dicen}`,
      n < 2 && !e.premio ? `Un premio le ahorra ${dias(Math.max(1, Math.round(PREMIO.dias / RASGOS[e.rasgo].aprende)))} de aprender. Se da uno por día.` : '',
    ], [{ texto: deCartel ? 'Volver' : 'Hasta luego', ...(deCartel ? { accion: () => personal(j, f, m) } : {}) }, ...opciones]);
  };

  /* ---- Problemas ---- */
  /** Se resolvió en persona: vuelve lo robado y, si corresponde, agradecen. */
  const resolver = (j: Juego, f: Finca, m: Mia, dice: string, gracias = true): void => {
    const extra = gracias ? agradecen(f.tipo, m) : 0, vuelve = cerrar(m, true);
    if (extra) o.cobrar(j, extra);
    acorde(523, 659, 784, 1047);
    fama(j, 4);
    j.eventos.emitir('logro', { que: 'problema' });
    j.avisar(`${dice}${vuelve ? ` Volvieron ${monedas(vuelve)} a la caja.` : ''}${extra ? ` Te agradecen con ${monedas(extra)}.` : ''}`, 6500);
    o.listo(j);
  };
  const problema = (j: Juego, f: Finca, m: Mia): void => {
    const p = m.problema;
    if (!p) return;
    const d = PROBLEMAS[p.clase], precio = cuesta(f.tipo, m), hay = j.inventario.cuentaDe(MONEDA), opciones: Opcion[] = [], tratos: Trato[] = [], quedan = PLAZO - p.dias;
    if (p.cosa) {
      const [id, n] = p.cosa, lleva = j.inventario.cuentaDe(id), pedido = p.clase === 'pedido', trato: Trato = { pide: [{ id, cantidad: n, hay: lleva }], da: [pedido ? pago(p.monto ?? 0) : { signo: '✓', color: VERDE, que: 'arreglado', cantidad: 1 }], detalle: pedido ? `Para el pedido: se va en ${dias(quedan)}` : 'Arreglarlo con lo que traés' };
      if (lleva >= n) opciones.push({ texto: pedido ? 'Entregar' : 'Arreglar', trato, accion: () => {
        if (m.problema !== p || !o.gasta(j, id, n)) return;
        if (!pedido) return resolver(j, f, m, `¡Arreglado! ${f.tipo.nombre} vuelve a trabajar como siempre.`);
        cerrar(m, true); o.cobrar(j, p.monto ?? 0); fama(j, 4);
        j.avisar(`¡Pedido entregado! Cobraste ${monedas(p.monto ?? 0)}.`, 5000);
        o.listo(j);
      } }); else tratos.push(trato);
    }
    if (p.clase !== 'pedido') opciones.push(hay >= precio ? { texto: `Pagar para que lo resuelvan (${monedas(precio)})`, accion: () => {
      if (m.problema !== p || !o.pagar(j, precio)) return;
      const vuelve = cerrar(m, false);
      acorde(523, 659);
      j.avisar(`Listo, se ocuparon.${vuelve ? ` Recuperaron ${monedas(vuelve)}.` : ''}`, 4500);
      o.listo(j);
    } } : { texto: `Pagar para que lo resuelvan (${monedas(precio)})`, apagada: 'No te alcanza' });
    o.decir(j, f, [
      `${d.nombre}. ${d.que}${p.clase === 'ladron' ? ` Se llevó ${monedas(p.monto ?? 0)}.` : ''}`, `${d.como}${p.clase === 'ratones' ? ` Quedan ${p.cual}.` : ''}`,
      p.clase === 'pedido' ? (quedan === 1 ? 'Mañana se va.' : `Espera ${dias(quedan)}. Si no llegás no pasa nada.`) : m.gente?.some((e) => e.puesto === 'encargado') ? 'Si no podés, mañana lo resuelve quien está a cargo.' : 'Mientras tanto el negocio gana la mitad.',
    ], [{ texto: 'Volver', accion: () => o.volver(j, f, m) }, ...opciones], tratos);
  };
  const quejarse = (j: Juego, f: Finca, m: Mia): void => {
    const p = m.problema;
    if (p?.clase !== 'queja') return;
    const q = QUEJAS[p.cual ?? 0] ?? QUEJAS[0]!;
    j.hablar({ nombre: 'Cliente enojado', oficio: f.tipo.nombre, color: ROJO, parrafos: [`«${q.dice}»`], opciones: q.respuestas.map(([texto, contesta], i) => ({ texto, accion: () => {
      if (m.problema !== p) return;
      if (i === q.bien) return resolver(j, f, m, `«${contesta}»`);
      cerrar(m, false);
      sonar({ tono: 320, hasta: 240, dura: 0.3, onda: 'triangle', volumen: 0.07 });
      j.avisar(`«${contesta}» Se fue sin gritar más, pero no muy conforme.`, 5000);
      o.listo(j);
    } })) });
  };
  return { personal, ficha, problema, quejarse, resolver };
}

