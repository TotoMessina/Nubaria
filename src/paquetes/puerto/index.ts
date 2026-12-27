import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Pieza, Vec3 } from '../../motor/tipos';
import { cuanto, flota } from '../botes/bote';
import { enchufar } from '../muelles/cinta';
import type { Datos as Vecino } from '../pueblo/gente';
import type { Puente, Taller } from '../pueblo/puente';
import { alAgua, chico, giro, puesto } from './dibujo';
import { apartado, cargar, cocinar, sitio, type Sitio } from './oficios';
import { EN_BOTE, entregar, falta, nuevoDia, paga, precio, Puesto, type Encargo, type Guardado, type Libro } from './trato';

export const PUERTO = 'puerto:mercado';
/** Lo que el puerto comparte con otros paquetes, en `juego.datos.puerto`. */
export interface PuertoVivo { mercados(): Vec3[]; arca(): { soles: number } }
interface Datos { libro: Libro | null; puestos: Guardado[]; /** Sólo si no hay pueblos. */ caja?: number }
/** Quienes encargan, además de los pueblos vecinos. */
const QUIENES = ['Una posada de la bruma', 'Un barco de paso', 'La gente de las islas altas', 'Un taller de faroleros'];
/** Metros a los que se ven los encargos en pantalla y se oyen las monedas. */
const CERCA = 14;
const DORADO = '#f0c65a', soles = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

/** Un mercado al que le llegan las cosas en bote. Las reglas están en `trato.ts`; los soles son los del pueblo. */
export default {
  id: 'puerto',
  requiere: ['base', 'botes', 'muelles'],
  instalar(r) {
    const puestos = new Map<number, Puesto>(), nombre = (id: string) => r.def(r.num(id)).nombre;
    let libro: Libro | null = null, guardados: Guardado[] = [], version = -1, antes = 0, juego: Juego | null = null, quieto = 0, recien = false;
    /** Lo que el pueblo guarda es el reino vivo: ahí está el arca. Sin ese paquete, el puerto lleva su propia caja. */
    const caja = { soles: 0 }, reino = () => r.sistemas.find((s) => s.id === 'pueblo');
    const arca = (j: Juego) => (reino()?.guardar?.(j) as { soles: number } | undefined) ?? caja;
    const quienes = (j: Juego) => [...QUIENES, ...((j.datos.vecindad as { nombre: string }[] | undefined) ?? []).flatMap((p) => [p.nombre, p.nombre])];
    const amanecer = (j: Juego) => { libro = nuevoDia((id) => r.existe(id), quienes(j), Math.random, libro ?? undefined); };

    /** Busca los puestos de nuevo. Lo que había en uno que ya no está queda en el piso. */
    const leer = (j: Juego) => {
      const m = j.mundo, num = r.num(PUERTO);
      version = m.versionSueltos;
      for (const [i, p] of puestos) {
        if (m.sueltos.get(i) === num) continue;
        puestos.delete(i);
        for (const [id, k] of Object.entries(p.cosas)) j.caidos.soltar(r.num(id), k, [p.pos[0] + 0.5, p.pos[1] + 0.5, p.pos[2] + 0.5], [Math.random() - 0.5, 2, Math.random() - 0.5]);
      }
      for (const [i, n] of m.sueltos) {
        if (n !== num || puestos.has(i)) continue;
        const pos = m.posicion(i), g = guardados.find((v) => v.pos.join() === pos.join());
        puestos.set(i, new Puesto(pos, g?.compra, Object.fromEntries(Object.entries(g?.cosas ?? {}).filter(([id]) => r.existe(id)))));
      }
      guardados = [];
      if (puestos.size && !libro) amanecer(j);
    };
    const en = (pos: Readonly<Vec3>): Puesto | undefined => { if (!juego) return undefined; if (juego.mundo.versionSueltos !== version) leer(juego); return puestos.get(juego.mundo.indice(...pos)); };

    /** Qué hay al lado de cada puesto de trabajo. Se vuelve a mirar cada tanto. */
    const sitios = new Map<string, Sitio>();
    let mira = 0;
    const junto = (j: Juego, p: Vec3): Sitio => { const k = p.join(); let q = sitios.get(k); if (q === undefined) sitios.set(k, (q = sitio(j.mundo, p, [...puestos.values()].map((x) => x.pos)))); return q; };
    /** El trabajo que da el puerto a quien cocina y a quien lleva los botes. */
    const faena = (j: Juego, t: Taller, d: Vecino) => {
      const { g } = t, vecinos = g.gente.length;
      if (d.oficio === 'cocina') return libro && puestos.size ? cocinar(libro, g.deposito, vecinos, flota) : undefined;
      if (d.oficio !== 'bote' || !d.puesto) return undefined;
      if (!libro || !puestos.size) return 'Me falta un mercado del puerto adonde llevar las cosas.';
      // Si su puesto no da al agua y hay otro que sí, se cambia con quien lo use.
      if (!junto(j, d.puesto)) {
        const otros = t.puestos.filter((p) => !g.gente.some((x) => x !== d && x.oficio === 'bote' && x.puesto?.join() === p.join())), mejor = otros.find((p) => junto(j, p) === 'mercado') ?? otros.find((p) => junto(j, p));
        if (mejor) { const x = g.gente.find((v) => v.puesto?.join() === mejor.join()); if (x) x.puesto = d.puesto; d.puesto = [...mejor]; return 'Encontré un puesto mejor, cerca del agua. Voy para allá.'; }
      }
      return cargar(libro, g.deposito, vecinos, d.puesto, junto(j, d.puesto), flota, (id, k) => { const listos: Encargo[] = [], n = entregar(libro!, id, k, false, listos); cobrar(j, listos); return n; },
        g.gente.some((x) => x.oficio === 'cocina' && x.puesto) ? apartado(libro, g.deposito, vecinos, [...flota]) : {});
    };

    const monedas = () => [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 }));
    const cobrar = (j: Juego, listos: readonly Encargo[]): void => {
      if (!listos.length) return;
      for (const e of listos) {
        arca(j).soles += paga(e);
        j.avisar(`${e.quien} recibió ${e.pide} × ${nombre(e.id)}: ${soles(paga(e))}.`, 4500);
      }
      monedas();
      j.eventos.emitir('contadores', undefined);
      j.guardar();
    };

    const abrir = (j: Juego, p: Puesto): void => {
      type Opcion = Dialogo['opciones'][number];
      const inv = j.inventario, vive = () => en(p.pos) === p, pago = (n: number): Pieza => ({ signo: '●', color: DORADO, que: n === 1 ? 'moneda' : 'monedas', cantidad: n });
      const decir = (parrafos: string[], opciones: Opcion[], tratos: Dialogo['tratos'] = []) => j.hablar({ nombre: 'Mercado del puerto', color: '#7fb4d0', parrafos, opciones, tratos });
      const detalle = (e: Encargo) => `${e.quien} encargó ${e.pide} × ${nombre(e.id)}. Van ${e.van}. ${e.van ? 'Te esperan.' : e.dias > 1 ? `Quedan ${e.dias} días.` : 'Es el último día.'}`;
      const inicio = (): void => {
        if (!vive()) return;
        const l = libro!, tengo = (e: Encargo) => inv.cuentaDe(e.id);
        const trato = (e: Encargo) => ({ pide: [{ id: e.id, cantidad: falta(e), hay: tengo(e) }], da: [pago(paga(e))], detalle: detalle(e) });
        decir([
          `Tenés ${soles(arca(j).soles)}. ${l.encargos.length ? `Lo que llega en bote se paga un ${EN_BOTE * 100} % más.` : 'No quedan encargos. Mañana llegan otros.'}`,
          alAgua(j.mundo, p.pos) < 0 ? 'No hay agua cerca: acá no llegan botes. Podés entregar a mano.' : p.compra ? `De los botes se descarga todo lo que se pueda vender. Quedan ${soles(l.bolsa)} para comprar hoy.` : 'De los botes se descarga sólo lo encargado.',
          ...(cuanto(p.cosas) ? [`Esperan para venderse: ${Object.entries(p.cosas).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ')}.`] : []),
        ], [
          { texto: 'Listo' },
          ...l.encargos.filter((e) => tengo(e) > 0).map((e): Opcion => ({ texto: `Entregar ${Math.min(tengo(e), falta(e))} × ${nombre(e.id)}`, trato: trato(e), accion: () => {
            const k = Math.min(tengo(e), falta(e)), listos: Encargo[] = [];
            if (k > 0 && vive() && l.encargos.includes(e) && inv.gastar(r.num(e.id), k)) {
              e.van += k;
              if (!falta(e)) { l.encargos = l.encargos.filter((x) => x !== e); listos.push(e); }
              cobrar(j, listos);
            }
            inicio();
          } })),
          { texto: 'Vender', accion: vender },
          { texto: p.compra ? 'Descargar sólo lo encargado' : 'Vender todo lo que llegue', accion: () => { p.compra = !p.compra; inicio(); } },
          ...(cuanto(p.cosas) ? [{ texto: 'Sacar lo que espera', accion: () => { if (vive()) for (const [id, k] of Object.entries(p.cosas)) { delete p.cosas[id]; inv.sumar(r.num(id), k); } inicio(); } }] : []),
        ], l.encargos.filter((e) => !tengo(e)).map(trato));
      };
      const vender = (): void => {
        const l = libro!, llevo = r.bloques.flatMap((b) => (b && precio(b.id) && inv.cuentaDe(b.id) > 0 ? [b.id] : []));
        const ventas = llevo.map((id) => { const [lote, vale] = precio(id)!, lotes = Math.min(Math.floor(inv.cuentaDe(id) / lote), Math.floor(l.bolsa / vale)); return { id, k: lotes * lote, s: lotes * vale }; }).filter((v) => v.k);
        decir([`Tenés ${soles(arca(j).soles)}. Quedan ${soles(l.bolsa)} para comprar hoy.`, ...(ventas.length ? [] : [l.bolsa ? 'No llevás nada que se compre acá.' : 'Mañana hay más.'])], [
          { texto: 'Volver', accion: inicio },
          ...ventas.map(({ id, k, s }): Opcion => ({ texto: `${k} × ${nombre(id)}: ${soles(s)}`, trato: { pide: [{ id, cantidad: k }], da: [pago(s)] }, accion: () => {
            if (vive() && l.bolsa >= s && inv.gastar(r.num(id), k)) { l.bolsa -= s; arca(j).soles += s; monedas(); j.eventos.emitir('contadores', undefined); j.guardar(); }
            vender();
          } })),
        ]);
      };
      inicio();
    };

    r.bloque({
      id: PUERTO, nombre: 'Mercado del puerto', arriba: '#3f6f8f', lado: '#a5764a', pisada: 'madera', dureza: 0.7, choca: true, modelo: puesto, miniatura: chico, giro,
      detalle: 'Junto a un canal o una laguna, descarga los botes y cobra los encargos. Se le pueden unir cintas y tolvas',
      alUsar(j, pos) { const p = en(pos); if (!p || j.jugador.agachado) return false; abrir(j, p); return true; },
    });
    r.receta({ da: PUERTO, cantidad: 1, pide: { 'base:tabla': 4, 'base:nubita': 2, 'base:ladrillo': 2 } });
    r.ficha({ id: 'puerto:mercado', capitulo: 'Viajes', nombre: 'Mercado del puerto', objeto: PUERTO, detalle: 'Cada mañana encargan harina, comidas y metal. Lo que llega en bote se paga mejor.', pista: 'Se arma con tablas, nubita y ladrillos.' });
    r.nota({ id: 'puerto', renglones: (j) => {
      const [x, , z] = j.jugador.pos;
      if (!libro || ![...puestos.values()].some((p) => Math.hypot(p.pos[0] + 0.5 - x, p.pos[2] + 0.5 - z) < CERCA)) return [];
      return libro.encargos.map((e) => ({ titulo: `${nombre(e.id)}:`, detalle: `${e.van} de ${e.pide} para el puerto`, listo: false }));
    } });

    enchufar(PUERTO, {
      meter(pos, id, k) { const p = en(pos), listos: Encargo[] = []; if (!p || !libro || !juego) return 0; const n = p.recibir(libro, id, k, false, listos); cobrar(juego, listos); return n; },
      hay: () => [], sacar() {},
    });

    r.sistema({
      id: 'puerto',
      guardar: (): Datos => ({ ...(reino() ? {} : { caja: caja.soles }), libro, puestos: [...puestos.values()].filter((p) => p.compra || cuanto(p.cosas)).map(({ pos, compra, cosas }) => ({ pos, compra, cosas })) }),
      cargar(_, d) {
        const x = d as Partial<Datos> | null;
        guardados = x?.puestos ?? [];
        caja.soles = x?.caja ?? 0;
        // Si se sacó un paquete, lo que se encargaba ya no está.
        recien = true;
        libro = x?.libro ? { ...x.libro, encargos: x.libro.encargos.filter((e) => r.existe(e.id)) } : null;
      },
      iniciar(j) {
        if (!recien) { libro = null; guardados = []; caja.soles = 0; }
        recien = false;
        puestos.clear();
        juego = j; antes = j.hora;
        leer(j);
        sitios.clear();
        j.datos.puerto = { mercados: () => [...puestos.values()].map((p) => p.pos), arca: () => arca(j) } satisfies PuertoVivo;
        (j.datos.pueblo as Puente | undefined)?.faena.push(faena);
      },
      actualizar(j, dt) {
        if ((mira -= dt) <= 0) { mira = 2; sitios.clear(); }
        if (j.mundo.versionSueltos !== version) leer(j);
        if (j.hora < antes - 0.5 && libro) amanecer(j);
        antes = j.hora;
        if (!libro) return;
        const listos: Encargo[] = [];
        let ganado = 0;
        for (const p of puestos.values()) ganado += p.actualizar(dt, libro, flota, listos);
        cobrar(j, listos);
        quieto -= dt;
        if (!ganado) return;
        arca(j).soles += ganado;
        j.eventos.emitir('contadores', undefined);
        // Se vende de a poco: las monedas suenan cada tanto.
        if (quieto > 0) return;
        quieto = 3;
        const [x, , z] = j.jugador.pos;
        if ([...puestos.values()].some((p) => Math.hypot(p.pos[0] - x, p.pos[2] - z) < CERCA)) monedas();
      },
    });
  },
} satisfies Paquete;
