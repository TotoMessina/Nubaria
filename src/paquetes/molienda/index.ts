import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { aLaCinta, enchufar } from '../muelles/cinta';
import { chicas, cosas, DibujoObras, miraA, quietas } from './dibujo';
import { corriente, faenasDe, Obra, sumar, total, type Corre, type Cosas, type Faena, type Guardado, type Oficio } from './obra';

export const LAVADORA = 'molienda:lavadora', MOLINO = 'molienda:molino', HARINA = 'molienda:harina';
const OFICIOS: Record<Oficio, `${string}:${string}`> = { lavadora: LAVADORA, molino: MOLINO };
/** Segundos entre cosa y cosa que sale a una cinta, y entre miradas a ver si hay agua. */
const SUELTA = 0.25, MIRA = 0.5;
/** Metros a los que se las oye. */
const SE_OYE = 9;

/** El horno de las máquinas también funde lo lavado. Si ese paquete no está, no hay metales. */
const horno = import.meta.glob<{ FAENAS: { horno?: readonly Faena[] } }>('../maquinas/faenas.ts', { eager: true });
const hayMetales = Object.keys(horno).length > 0;
for (const { FAENAS } of Object.values(horno)) FAENAS.horno = [...(FAENAS.horno ?? []), ...['hierro', 'cobre'].map((x) => ({ pide: { [`molienda:${x}-lavado`]: 1 }, da: { [`maquinas:lingote-${x}`]: 1 }, tarda: 4 }))];

interface Puesta { o: Obra; corre: Corre | null; giro: number; espera: number }

/** Máquinas que mueve el agua de un canal. Las reglas están en `obra.ts`. */
export default {
  id: 'molienda',
  requiere: ['base'],
  instalar(r) {
    const obras = new Map<number, Puesta>();
    let guardados: Guardado[] = [], version = -1, mira = 0, golpe = 0, juego: Juego | null = null, dibujo: DibujoObras | null = null;
    const oficioDe = (num: number) => (Object.keys(OFICIOS) as Oficio[]).find((k) => r.num(OFICIOS[k]) === num);

    /** Busca las máquinas de nuevo. Lo que había en una que ya no está queda en el piso. */
    const leer = (j: Juego) => {
      const m = j.mundo;
      version = m.versionSueltos;
      mira = 0;
      for (const [i, { o }] of obras) {
        if (oficioDe(m.sueltos.get(i) ?? 0) === o.oficio) continue;
        obras.delete(i);
        const [x, y, z] = o.pos;
        for (const c of [o.entra, o.sale]) for (const [id, k] of Object.entries(c)) j.caidos.soltar(r.num(id), k, [x + 0.5, y + 0.5, z + 0.5], [Math.random() - 0.5, 2, Math.random() - 0.5]);
      }
      for (const [i, num] of m.sueltos) {
        const oficio = oficioDe(num);
        if (!oficio || obras.has(i)) continue;
        const pos = m.posicion(i), g = guardados.find((v) => v.pos.join() === pos.join()), limpio = (c: Cosas) => Object.fromEntries(Object.entries(c).filter(([id]) => r.existe(id)));
        obras.set(i, { o: new Obra(pos, oficio, faenasDe(oficio, (id) => r.existe(id)), g && { ...g, entra: limpio(g.entra), sale: limpio(g.sale) }), corre: corriente(m, pos), giro: 0, espera: 0 });
      }
      guardados = [];
    };
    const en = (pos: Readonly<Vec3>): Puesta | undefined => { if (!juego) return undefined; if (juego.mundo.versionSueltos !== version) leer(juego); return obras.get(juego.mundo.indice(...pos)); };

    const abrir = (j: Juego, p: Puesta): void => {
      const { o } = p, nombre = (id: string) => r.def(r.num(id)).nombre, lista = (c: Cosas) => Object.entries(c).map(([id, k]) => `${k} × ${nombre(id)}`).join(', ');
      type Opcion = Dialogo['opciones'][number];
      const vive = () => en(o.pos)?.o === o, inv = j.inventario;
      const sacar = (c: Cosas, id: string) => { const k = c[id]; if (k && vive()) { delete c[id]; inv.sumar(r.num(id), k); } };
      const poner = (id: string) => { const k = Math.min(o.caben(id), inv.cuentaDe(id)); if (k > 0 && vive() && inv.gastar(r.num(id), k)) o.meter(id, k); };
      const ver = (): void => {
        if (!vive()) return;
        p.corre = corriente(j.mundo, o.pos);
        const estado = !p.corre ? 'La rueda está quieta: ponela pegada a un canal con agua que corra.' : o.trabada ? 'Está llena. Sacá lo hecho, o ponele una cinta al lado o una tolva abajo.' : o.puede ? 'Está trabajando.' : 'El agua la mueve. Falta ponerle algo.';
        const pone = [...new Set(o.faenas.flatMap((f) => Object.keys(f.pide)))].filter((id) => inv.cuentaDe(id) > 0 && o.caben(id) > 0);
        const fila = (id: string, k: number, saca: boolean, hacer: () => void): Opcion => ({ texto: `${saca ? 'Sacar' : 'Poner'} ${nombre(id)} × ${k}`, trato: saca ? { pide: [], da: [{ id, cantidad: k }] } : { pide: [{ id, cantidad: k }], da: [] }, accion: () => { hacer(); ver(); } });
        j.hablar({
          nombre: nombre(OFICIOS[o.oficio]), color: '#6fb3c8', parrafos: [estado, ...(total(o.entra) ? [`Para usar: ${lista(o.entra)}.`] : []), ...(total(o.sale) ? [`Hecho: ${lista(o.sale)}.`] : [])],
          opciones: [
            { texto: 'Listo' }, ...pone.map((id) => fila(id, Math.min(o.caben(id), inv.cuentaDe(id)), false, () => poner(id))),
            ...[o.sale, o.entra].flatMap((c) => Object.entries(c).map(([id, k]) => fila(id, k, true, () => sacar(c, id)))),
          ],
          tratos: o.faenas.map((f) => ({ pide: Object.entries(f.pide).map(([id, cantidad]) => ({ id, cantidad, hay: o.entra[id] ?? 0 })), da: Object.entries(f.da).map(([id, cantidad]) => ({ id, cantidad })) })),
        });
      };
      ver();
    };

    const comun = { arriba: '#a5764a', lado: '#6d4a2e', pisada: 'madera', dureza: 0.7, choca: true, giro: miraA, alUsar(j: Juego, pos: Vec3) { const p = en(pos); if (!p || j.jugador.agachado) return false; abrir(j, p); return true; } } as const;
    r.bloque({ id: LAVADORA, nombre: 'Lavadora de minerales', ...comun, modelo: quietas.lavadora, miniatura: chicas.lavadora, detalle: hayMetales ? 'Pegada a un canal con agua, de cada mineral saca el doble de metal. Se le pueden unir cintas y tolvas' : 'Pegada a un canal con agua, saca cuarzo de la arena rosa' });
    r.bloque({ id: MOLINO, nombre: 'Molino harinero', ...comun, modelo: quietas.molino, miniatura: chicas.molino, detalle: 'Pegado a un canal con agua, hace dos harinas de cada trigo. Se le pueden unir cintas y tolvas' });
    r.bloque({ id: HARINA, nombre: 'Harina', arriba: '#f3ecd8', colocable: false, miniatura: cosas.harina, detalle: 'Se cocina en el hogar a leña. También sirve donde va trigo' });
    if (hayMetales) {
      r.bloque({ id: 'molienda:hierro-lavado', nombre: 'Hierro lavado', arriba: '#d9b8a6', colocable: false, miniatura: cosas.hierro, detalle: 'Sin tierra. Cada uno da un lingote en el horno' });
      r.bloque({ id: 'molienda:cobre-lavado', nombre: 'Cobre lavado', arriba: '#e39058', colocable: false, miniatura: cosas.cobre, detalle: 'Sin tierra. Cada uno da un lingote en el horno' });
    }
    r.receta({ da: LAVADORA, cantidad: 1, pide: { 'base:tabla': 5, 'base:tronco': 1, 'base:pizarra': 2 } });
    r.receta({ da: MOLINO, cantidad: 1, pide: { 'base:pizarra': 6, 'base:tabla': 2, 'base:tronco': 1 } });
    r.ficha({ id: 'molienda:molino', capitulo: 'Huerta', nombre: 'Harina', objeto: MOLINO, detalle: 'El agua de un canal mueve la piedra y muele el trigo. Con harina salen medialunas, empanadas, ñoquis y pastafrola.', pista: 'Hacé un molino harinero.' });
    r.ficha({ id: 'molienda:lavadora', capitulo: 'Huerta', nombre: 'Lavar minerales', objeto: LAVADORA, detalle: 'El tambor gira en el agua y separa lo que vale de la tierra.', pista: 'Hacé una lavadora de minerales.' });

    r.proceso(() => (Object.keys(OFICIOS) as Oficio[]).flatMap((o) => faenasDe(o, (id) => r.existe(id)).map((f) => ({ en: OFICIOS[o], pide: Object.entries(f.pide).map(([id, cantidad]) => ({ ids: [id], cantidad })), da: f.da, nota: `${f.tarda} segundos` }))));
    for (const id of Object.values(OFICIOS)) enchufar(id, { meter: (pos, que, k) => en(pos)?.o.meter(que, k) ?? 0, hay: (pos) => Object.keys(en(pos)?.o.sale ?? {}), sacar(pos, que) { const p = en(pos); if (p) sumar(p.o.sale, que, -1); } });

    r.sistema({
      id: 'molienda',
      guardar: () => [...obras.values()].flatMap(({ o }) => o.guardado ?? []),
      cargar(_, d) { guardados = (d as Guardado[] | null) ?? []; },
      iniciar(j) {
        obras.clear();
        juego = j;
        leer(j);
        // Con cada partida se vacía `objetos`.
        j.render.objetos.add((dibujo ??= new DibujoObras()).objeto);
      },
      actualizar(j, dt) {
        if (j.mundo.versionSueltos !== version) leer(j);
        const mirar = (mira -= dt) <= 0, [x, y, z] = j.jugador.pos;
        if (mirar) mira = MIRA;
        let cerca = SE_OYE;
        for (const p of obras.values()) {
          const { o } = p;
          if (mirar) p.corre = corriente(j.mundo, o.pos);
          o.actualizar(dt, !!p.corre);
          if ((p.espera -= dt) <= 0) p.espera = aLaCinta(j, o.pos, o.sale) ? SUELTA : 0.1;
          if (o.anda) cerca = Math.min(cerca, Math.hypot(o.pos[0] + 0.5 - x, o.pos[1] + 0.5 - y, o.pos[2] + 0.5 - z));
        }
        dibujo!.actualizar(j, dt, obras.values());
        if ((golpe -= dt) > 0 || cerca >= SE_OYE) return;
        golpe = 0.7;
        sonar({ tono: 110, hasta: 80, dura: 0.3, onda: 'triangle', volumen: 0.06 * (1 - cerca / SE_OYE) });
      },
    });
  },
} satisfies Paquete;
