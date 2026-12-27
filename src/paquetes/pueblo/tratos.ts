import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Pieza, Trato } from '../../motor/tipos';
import { alcanza, COMIDA, LABORES, MEJORA, meter, porciones, posible, PRECIOS, sacar, total, venta, type Cosas, type Mercado } from './economia';
import { oficioDe, OFICIOS, type Datos } from './gente';

export interface Caja { deposito: Cosas; mercado: Mercado | null; gente: Datos[] }
type Opcion = Dialogo['opciones'][number];
const DORADO = '#f0c65a';
export const soles = (n: number): string => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

/** Las charlas en las que cambian de manos cosas o monedas. `arca.soles` son las monedas de la mochila; `cupo` es lo que entra en el almacén. */
export function tratos(j: Juego, g: Caja, arca: { soles: number }, cupo: number) {
  const r = j.registro, nombre = (id: string) => r.def(r.num(id)).nombre, lista = (c: Cosas) => Object.entries(c).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ');
  const moneda = () => [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 }));
  const cambio = () => { j.eventos.emitir('contadores', undefined); j.guardar(); };
  const enOrden = () => Object.keys(g.deposito).sort((a, b) => nombre(a).localeCompare(nombre(b)));
  const decir = (titulo: string, parrafos: string[], opciones: Opcion[], tratos: Trato[] = []) => j.hablar({ nombre: titulo, color: DORADO, parrafos, opciones, tratos });
  /** Casillas de los intercambios. Con `hay` se ve cuánto falta. */
  const cosas = (c: Cosas, hay?: Cosas): Pieza[] => Object.entries(c).map(([id, cantidad]) => ({ id, cantidad, ...(hay ? { hay: hay[id] ?? 0 } : {}) }));
  const pago = (n: number, hay?: number): Pieza => ({ signo: '●', color: DORADO, que: n === 1 ? 'moneda' : 'monedas', cantidad: n, ...(hay === undefined ? {} : { hay }) });

  const comida = (): string => { const n = g.gente.length ? Math.floor(porciones(g.deposito) / g.gente.length) : 0; return g.gente.length ? `Comida para ${n} ${n === 1 ? 'día' : 'días'}.` : ''; };

  const almacen = (): void => {
    const hay = total(g.deposito), trae = llevo();
    decir('Almacén', [
      hay ? `${lista(Object.fromEntries(enOrden().map((id) => [id, g.deposito[id]!])))}.` : 'Está vacío. Los vecinos con un puesto de trabajo van a ir dejando acá lo que hagan.',
      `Lugar: ${hay} de ${cupo}. ${comida()}`,
    ], [
      { texto: 'Listo' },
      ...(hay ? [{ texto: 'Llevar cosas', accion: llevar }] : []),
      ...(trae.length ? [{ texto: 'Dejar cosas', accion: dejar }] : []),
    ]);
  };
  const llevar = (): void => {
    const ids = enOrden();
    if (!ids.length) return almacen();
    const agarrar = (id: string) => { const k = g.deposito[id]!; sacar(g.deposito, { [id]: k }); j.inventario.sumar(r.num(id), k); };
    decir('Almacén', ['¿Qué te llevás?'], [
      { texto: 'Volver', accion: almacen },
      ...(ids.some((id) => !COMIDA[id]) ? [{ texto: 'Todo menos la comida', accion: () => { ids.filter((id) => !COMIDA[id]).forEach(agarrar); cambio(); almacen(); } }] : []),
      ...ids.map((id) => ({ texto: `${nombre(id)} × ${g.deposito[id]}`, trato: { pide: [], da: cosas({ [id]: g.deposito[id]! }) }, accion: () => { agarrar(id); cambio(); llevar(); } })),
    ]);
  };
  const llevo = () => Object.keys(PRECIOS).filter((id) => r.existe(id) && j.inventario.cuentaDe(id) > 0);
  const dejar = (): void => {
    const ids = llevo(), libre = cupo - total(g.deposito);
    if (!ids.length) return almacen();
    if (libre <= 0) return decir('Almacén', ['No entra nada más. Vendé algo en el mercado, llevate cosas o hacé otro almacén.'], [{ texto: 'Volver', accion: almacen }]);
    decir('Almacén', [`¿Qué dejás? Hay lugar para ${libre}. Lo que esté acá lo usan los vecinos y se puede vender.`], [
      { texto: 'Volver', accion: almacen },
      ...ids.map((id) => {
        const k = Math.min(libre, j.inventario.cuentaDe(id));
        return { texto: `${nombre(id)} × ${k}`, trato: { pide: cosas({ [id]: k }), da: [] }, accion: () => { if (j.inventario.gastar(r.num(id), k)) meter(g.deposito, { [id]: k }); cambio(); dejar(); } };
      }),
    ]);
  };

  const mercado = (): void => {
    const m = g.mercado!, faltan = m.pedidos.filter((p) => !p.hecho);
    const trato = (p: (typeof faltan)[number]): Trato => ({ pide: cosas(p.pide, g.deposito), da: [pago(p.soles)], detalle: `${p.quien} pide ${lista(p.pide)}. ${p.dias > 1 ? `Quedan ${p.dias} días` : 'Es el último día'}.` });
    decir('Mercado', [
      `Tenés ${soles(arca.soles)}. ${faltan.length ? 'Los pedidos se pagan con lo que hay en el almacén.' : 'No quedan pedidos. Mañana llegan otros.'}`,
    ], [
      { texto: 'Hasta luego' },
      ...faltan.filter((p) => alcanza(g.deposito, p.pide)).map((p) => ({ texto: `Entregar ${lista(p.pide)}`, trato: trato(p), accion: () => { sacar(g.deposito, p.pide); p.hecho = true; arca.soles += p.soles; moneda(); cambio(); mercado(); } })),
      { texto: 'Vender', accion: vender }, { texto: 'Comprar', accion: comprar },
    ], faltan.filter((p) => !alcanza(g.deposito, p.pide)).map(trato));
  };
  const vender = (): void => {
    const m = g.mercado!, ventas = enOrden().filter((id) => PRECIOS[id]).map((id) => ({ id, ...venta(g.deposito, id, m.bolsa) })).filter((v) => v.cantidad);
    decir('Vender', [
      `Tenés ${soles(arca.soles)}. Al mercader le quedan ${soles(m.bolsa)} por hoy.`,
      ventas.length ? `Se vende lo que está en el almacén, y de ahí comen los vecinos. ${comida()}` : m.bolsa > 0 ? 'En el almacén no hay nada para vender. Lo que lleves encima, dejalo ahí primero.' : 'Mañana vuelve con más.',
    ], [
      { texto: 'Volver', accion: mercado },
      ...ventas.map(({ id, cantidad, soles: s }) => ({ texto: `${cantidad} × ${nombre(id)}: ${soles(s)}`, trato: { pide: cosas({ [id]: cantidad }), da: [pago(s)] }, accion: () => { sacar(g.deposito, { [id]: cantidad }); m.bolsa -= s; arca.soles += s; moneda(); cambio(); vender(); } })),
    ]);
  };
  const comprar = (): void => {
    const hay = g.mercado!.ofertas.filter((o) => !o.vendida), puede = hay.filter((o) => o.soles <= arca.soles);
    const trato = (o: (typeof hay)[number]): Trato => ({ pide: [pago(o.soles, arca.soles)], da: cosas({ [o.id]: o.cantidad }), detalle: `${o.cantidad} × ${nombre(o.id)}: ${soles(o.soles)}` });
    decir('Comprar', [`Tenés ${soles(arca.soles)}. ${hay.length ? 'Mañana trae otras cosas.' : 'No queda nada. Mañana trae otras cosas.'}`], [
      { texto: 'Volver', accion: mercado },
      ...puede.map((o) => ({ texto: `${nombre(o.id)} (${soles(o.soles)})`, trato: trato(o), accion: () => { arca.soles -= o.soles; o.vendida = true; j.inventario.sumar(r.num(o.id), o.cantidad); moneda(); cambio(); comprar(); } })),
    ], hay.filter((o) => o.soles > arca.soles).map(trato));
  };

  /** Lo que se puede arreglar con un vecino. */
  const mejoras = (d: Datos): Opcion[] => {
    const cuesta = MEJORA[d.nivel];
    return [
      ...(cuesta && arca.soles >= cuesta ? [{ texto: `Mejorar su oficio (${soles(cuesta)})`, accion: () => {
        arca.soles -= cuesta; d.nivel++; moneda(); cambio();
        j.hablar({ nombre: d.nombre, color: '#ffd9a0', parrafos: [`Con estas herramientas nuevas voy a rendir ${d.nivel === 1 ? 'una vez y media' : 'el doble de'} lo que rendía al principio. ¡Gracias!`], opciones: [{ texto: 'A trabajar' }] });
      } }] : []),
      { texto: 'Cambiar de oficio', accion: () => decir(d.nombre, ['¿Qué hace falta? Si cambio, empiezo de nuevo desde abajo.'], [
        { texto: 'Dejalo así' },
        ...OFICIOS.filter((o) => o.id !== d.oficio && posible(r, o.id)).map((o) => ({ texto: o.nombre[0]!.toUpperCase() + o.nombre.slice(1), accion: () => { Object.assign(d, { oficio: o.id, nivel: 0, avance: 0, vuelta: 0 }); cambio(); } })),
      ]) },
    ];
  };
  /** Qué hace y qué necesita, en una frase. */
  const labor = (d: Datos): string => {
    const l = LABORES[d.oficio]!;
    if (l.dice) return l.dice;
    const hace = [...new Set(l.hace.flatMap((c) => Object.keys(c)))].map((id) => nombre(id).toLowerCase()).join(', ');
    return `Trabajo en ${oficioDe(d).nombre} y hago ${hace}.${l.usa ? ` Para eso uso ${Object.keys(l.usa).map((id) => nombre(id).toLowerCase()).join(' y ')} del almacén.` : ''}`;
  };
  return { almacen, mercado, mejoras, labor };
}
