import type { Juego } from '../../motor/juego';
import type { Dialogo } from '../../motor/tipos';
import { cuanto, CUPO, type Carga } from './bote';

type Opcion = Dialogo['opciones'][number];

/** Lo que se lleva encima y se puede guardar: todo menos las herramientas, que se usan. En modo creativo hay de todo, así que sólo cuenta la barra. */
export const llevo = (j: Juego): string[] => j.registro.bloques.flatMap((b) => (b && !b.herramienta && !b.liquido && j.inventario.cuenta(b.num) > 0 && (!j.creativo || j.inventario.barra.includes(b.num)) ? [b.id] : []));

export function guardarEn(j: Juego, c: Carga, id: string, lugar = CUPO - cuanto(c)): void {
  const k = Math.min(lugar, j.inventario.cuentaDe(id));
  if (k > 0 && j.inventario.guardar(j.registro.num(id), k)) c[id] = (c[id] ?? 0) + k;
}
export function sacarDe(j: Juego, c: Carga, id: string): void {
  const k = c[id];
  if (!k) return;
  delete c[id];
  j.inventario.sumar(j.registro.num(id), k);
}

/** La ventana con lo que hay en el cajón. */
export function abrirCarga(j: Juego, c: Carga): void {
  const nombre = (id: string) => j.registro.def(j.registro.num(id)).nombre, orden = (l: string[]) => l.sort((a, b) => nombre(a).localeCompare(nombre(b)));
  const decir = (texto: string, opciones: Opcion[]) => j.hablar({ nombre: 'Carga del bote', color: '#e0b67a', parrafos: [texto], opciones });
  const inicio = () => {
    const hay = cuanto(c);
    decir(hay ? `Lugar: ${hay} de ${CUPO}. Tocá algo para sacarlo.` : `Está vacío. Entran ${CUPO} cosas.`, [
      { texto: 'Listo' },
      ...(llevo(j).length ? [{ texto: 'Cargar cosas', accion: cargar }] : []),
      ...(Object.keys(c).length > 1 ? [{ texto: 'Sacar todo', accion: () => { Object.keys(c).forEach((id) => sacarDe(j, c, id)); inicio(); } }] : []),
      ...orden(Object.keys(c)).map((id) => ({ texto: `${nombre(id)} × ${c[id]}`, trato: { pide: [], da: [{ id, cantidad: c[id]! }] }, accion: () => { sacarDe(j, c, id); inicio(); } })),
    ]);
  };
  const cargar = () => {
    const ids = orden(llevo(j)), libre = CUPO - cuanto(c);
    if (!ids.length || !libre) return inicio();
    decir(`¿Qué cargás? Hay lugar para ${libre}.`, [
      { texto: 'Volver', accion: inicio },
      ...ids.map((id) => { const k = Math.min(libre, j.inventario.cuentaDe(id)); return { texto: `${nombre(id)} × ${k}`, trato: { pide: [{ id, cantidad: k }], da: [] }, accion: () => { guardarEn(j, c, id); cargar(); } }; }),
    ]);
  };
  inicio();
}
