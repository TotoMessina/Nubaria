import type { Juego } from '../../motor/juego';
import type { Dialogo } from '../../motor/tipos';
import { oficios } from './extension';
import { entran, meter, sumar, total, LUGAR, TRABA, type Cosas } from './faenas';
import type { Puesta, Taller } from './taller';

const COBRE = '#e0986a';
type Opcion = Dialogo['opciones'][number];
const cien = (n: number) => `${Math.round(n * 100)} %`;

/** Cómo anda la fuerza de una pieza, en una frase. */
export function fuerza(p: Puesta): string {
  const r = p.red;
  if (!r || !r.motores.length) return 'No le llega fuerza. Unila con ejes y engranajes a un molino de viento o a una rueda de agua.';
  if (!r.da) return 'Está conectada, pero nada la mueve: el molino necesita lugar libre adelante, y la rueda, agua que corra al lado.';
  return `Fuerza: hay ${Math.round(r.da)} y se usan ${Math.round(r.gasta)}. Todo lo conectado anda al ${cien(r.marcha)}.${r.marcha < 1 ? ' Con otro molino o rueda andaría más rápido.' : ''}`;
}

/** Lo que se ve al usar una caja o una máquina: qué tiene, qué le falta, y sacar o poner cosas. */
export function abrir(j: Juego, t: Taller, p: Puesta): void {
  const r = j.registro, e = t.estado(p), faenas = t.faenasDe(p), caja = p.tipo === 'caja', nombre = (id: string) => r.def(r.num(id)).nombre, titulo = nombre(`maquinas:${p.tipo}`);
  const vive = () => { const q = t.en(p.pos); return q && q.tipo === p.tipo; };
  const lista = (c: Cosas) => Object.entries(c).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ');
  const decir = (parrafos: string[], opciones: Opcion[], tratos: Dialogo['tratos'] = []) => j.hablar({ nombre: titulo, color: COBRE, parrafos, opciones, tratos });
  const agarrar = (c: Cosas, id: string) => { const k = c[id] ?? 0; if (!k) return; sumar(c, id, -k); j.inventario.sumar(r.num(id), k); };
  const estado = (): string => {
    if (p.activa) return 'Una señal la tiene frenada.';
    if (total(e.sale) >= TRABA) return `Se trabó: ${oficios[p.tipo]?.atras ? 'atrás' : 'adelante'} no hay lugar para lo que hace. Poné una cinta, una tolva o una caja.`;
    if (p.tipo === 'taladro') return t.debajo(p) ? fuerza(p) : 'Tiene que estar apoyado sobre tierra o piedra de la isla.';
    if (oficios[p.tipo]) return p.red?.marcha ? oficios[p.tipo]!.falta(j, p) || fuerza(p) : fuerza(p);
    const falta = !faenas.some((f) => Object.entries(f.pide).every(([id, k]) => (e.entra[id] ?? 0) >= k));
    if (falta) return 'No tiene con qué trabajar.';
    if (p.tipo === 'horno') return e.lena > 0 ? `Está fundiendo.${p.red?.marcha ? ' La fuerza aviva el fuego y va más rápido.' : ' Con fuerza iría más rápido.'}` : 'Le falta fuego: poné carbón, troncos, tablas u hojas.';
    return fuerza(p);
  };
  const ver = (): void => {
    if (!vive()) return;
    const hay = [e.entra, e.sale].some((c) => total(c) > 0), trae = llevo().length > 0;
    decir(caja ? [total(e.entra) ? `${lista(e.entra)}.` : 'Está vacía.', `Lugar: ${total(e.entra)} de ${LUGAR}.`]
      : [estado(), ...(total(e.entra) ? [`Para usar: ${lista(e.entra)}.`] : []), ...(total(e.sale) ? [`Hecho: ${lista(e.sale)}.`] : []), ...(p.tipo === 'horno' && e.lena > 0 ? [`Fuego para ${Math.ceil(e.lena)} segundos.`] : [])],
    [{ texto: 'Listo' }, ...(hay ? [{ texto: 'Sacar cosas', accion: sacar }] : []), ...(trae ? [{ texto: 'Poner cosas', accion: poner }] : [])],
    faenas.map((f) => ({ pide: Object.entries(f.pide).map(([id, cantidad]) => ({ id, cantidad, hay: e.entra[id] ?? 0 })), da: Object.entries(f.da).map(([id, cantidad]) => ({ id, cantidad })) })));
  };
  const sacar = (): void => {
    if (!vive()) return;
    const todo = [e.sale, e.entra].flatMap((c) => Object.keys(c).map((id) => [c, id] as const));
    if (!todo.length) return ver();
    decir(['¿Qué te llevás?'], [
      { texto: 'Volver', accion: ver }, { texto: 'Todo', accion: () => { if (vive()) for (const [c, id] of todo) agarrar(c, id); ver(); } },
      ...todo.map(([c, id]) => ({ texto: `${nombre(id)} × ${c[id]}`, trato: { pide: [], da: [{ id, cantidad: c[id]! }] }, accion: () => { if (vive()) agarrar(c, id); sacar(); } })),
    ]);
  };
  /** Con todo infinito, en creativo, alcanza con ofrecer lo que la máquina usa. */
  const llevo = () => [...j.inventario.cantidades].filter(([n, k]) => k > 0 && entran(p.tipo, e, r.def(n).id, faenas) > 0).map(([n, k]) => ({ num: n, id: r.def(n).id, k }));
  const poner = (): void => {
    if (!vive()) return;
    const l = llevo();
    if (!l.length) return ver();
    decir(['¿Qué ponés?'], [
      { texto: 'Volver', accion: ver },
      ...l.map(({ num, id, k }) => {
        const van = Math.min(k, entran(p.tipo, e, id, faenas), caja ? 100 : Infinity);
        return { texto: `${nombre(id)} × ${van}`, trato: { pide: [{ id, cantidad: van }], da: [] }, accion: () => { if (vive()) { const n = meter(p.tipo, e, id, Math.min(van, j.inventario.cuenta(num)), faenas); if (n) j.inventario.guardar(num, n); } poner(); } };
      }),
    ]);
  };
  ver();
}
