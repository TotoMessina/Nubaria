import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { vagoneta } from './modelos';
import { type Cual, type Estructura, IMPULSOR, RIEL, VAGONETA } from './plano';
import { anden, type GuardadoVagoneta, Vagoneta, type Via } from './vias';

/** Golpes para levantarla, y segundos para que se olvide de los que recibió. */
const GOLPES = 3, OLVIDA = 4;
/** Metros hasta los que se oye rodar. */
const OYE = 14;
interface Puesta { v: Vagoneta; malla: THREE.Mesh; golpes: number; olvido: number; tramo: number; blanco: Golpeable; pieza: Interactuable }
interface Guardado { lista: GuardadoVagoneta[]; /** Minas que ya tuvieron la suya. */ estrenadas: Cual[] }

let forma: THREE.BufferGeometry | undefined, material: THREE.Material | undefined;

/** Vagonetas que andan por los rieles. Las reglas están en `vias.ts`. */
export function vagonetas(r: Registro): { /** Pone la que se lleva en la mano. */ poner(j: Juego, pos: Vec3): boolean } {
  const puestas = new Set<Puesta>(), todas = function* () { for (const p of puestas) yield p.v; };
  let g: Guardado = { lista: [], estrenadas: [] };
  const riel = r.num(RIEL), impulsor = r.num(IMPULSOR);
  const viaDe = (j: Juego): Via => (x, y, z) => { const b = j.mundo.get(x, y, z); return b === riel || b === impulsor; };

  const quitar = (j: Juego, p: Puesta, suelta = true): void => {
    puestas.delete(p);
    if (j.jugador.montura === p.v) { j.jugador.montura = null; j.jugador.pos = anden(j.mundo, p.v.pos, j.jugador.yaw); }
    j.render.objetos.remove(p.malla);
    j.golpeables.delete(p.blanco);
    j.interactuables.delete(p.pieza);
    const [x, y, z] = p.v.pos;
    if (suelta) j.caidos.soltar(r.num(VAGONETA), 1, [x, y + 0.4, z], [(Math.random() - 0.5) * 1.5, 2.4, (Math.random() - 0.5) * 1.5]);
  };
  const crear = (j: Juego, celda: Vec3, d?: GuardadoVagoneta): Vagoneta => {
    const v = new Vagoneta([...celda], viaDe(j), (x, y, z) => j.mundo.get(x, y, z) === impulsor, d?.de, d?.a, d?.t), centro = (): Vec3 => { const [x, y, z] = v.pos; return [x, y + 0.45, z]; };
    v.otras = todas;
    material ??= materialModelo({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }, 0.4);
    forma ??= vagoneta(false);
    const malla = new THREE.Mesh(forma, material);
    malla.castShadow = malla.receiveShadow = true;
    const p: Puesta = {
      v, malla, golpes: 0, olvido: 0, tramo: 0,
      blanco: { nombre: 'Vagoneta', cosa: true, get radio() { return v.abordo ? 0 : 0.55; }, centro, alGolpear(j) {
        p.olvido = OLVIDA;
        sonar({ tono: 520, hasta: 300, dura: 0.12, onda: 'square', volumen: 0.05 });
        if (++p.golpes < GOLPES) return j.avisar(`Levantando la vagoneta (${p.golpes} de ${GOLPES}).`, 1500);
        quitar(j, p);
      } },
      pieza: { get radio() { return v.abordo || j.jugador.montura ? 0 : 0.5; }, centro, nombre: 'Vagoneta', rotulo: 'Subir a la vagoneta', alUsar: () => {
        v.subir(j.jugador);
        const t = j.entrada.mapa;
        j.avisar(`${t.nombre('avanzar')}: empujar hacia donde mirás. ${t.nombre('atras')}: frenar. En un cruce, doblás para donde mirás. ${t.nombre('agacharse')}: bajarte.`, 7000);
        sonar({ tono: 300, hasta: 180, dura: 0.2, onda: 'triangle', volumen: 0.08 });
      } },
    };
    puestas.add(p);
    j.render.objetos.add(malla);
    j.golpeables.add(p.blanco);
    j.interactuables.add(p.pieza);
    return v;
  };

  r.sistema({
    id: 'vagonetas',
    guardar: (): Guardado => ({ lista: [...puestas].map((p) => p.v.guardar()), estrenadas: g.estrenadas }),
    cargar(_, d) { g = { lista: [], estrenadas: [], ...(d as Partial<Guardado>) }; },
    iniciar(j) {
      for (const p of puestas) j.render.objetos.remove(p.malla);
      puestas.clear();
      const via = viaDe(j);
      for (const d of g.lista) {
        if (!via(...d.celda)) { j.caidos.soltar(r.num(VAGONETA), 1, [d.celda[0] + 0.5, d.celda[1] + 0.5, d.celda[2] + 0.5]); continue; }
        const v = crear(j, d.celda, d);
        if (d.abordo && j.salud.vida) v.subir(j.jugador);
      }
      // Cada mina trae una lista para usar. Una sola vez: si te la llevás, es tuya.
      for (const e of (j.datos.estructuras as Estructura[] | undefined) ?? []) {
        if (!e.estacion || g.estrenadas.includes(e.id) || !via(...e.estacion)) continue;
        g.estrenadas.push(e.id);
        crear(j, e.estacion).apuntar(Math.atan2(e.centro[0] - e.estacion[0], e.estacion[2] - e.centro[2]));
      }
      g.lista = [];
    },
    actualizar(j, dt) {
      const yo = j.jugador;
      for (const p of [...puestas]) {
        const { v } = p;
        if (v.abordo && yo.montura !== v) v.abordo = false;
        if (v.abordo && v.pideBajar) {
          v.pideBajar = v.abordo = false;
          yo.montura = null;
          yo.pos = anden(j.mundo, v.pos, yo.yaw);
          yo.vel = [0, 0, 0];
          j.entrada.desfijar();
        }
        if (!v.abordo) v.esperar(j.mundo, dt);
        if (v.suelta) { quitar(j, p); continue; }
        if (p.golpes && (p.olvido -= dt) <= 0) p.golpes = 0;
        const [x, y, z] = v.pos;
        p.malla.position.set(x, y + 0.1, z);
        p.malla.rotation.set(v.cabeceo, -v.rumbo, 0, 'YXZ');
        if (v.tramo === p.tramo) continue;
        p.tramo = v.tramo;
        const lejos = Math.hypot(x - yo.pos[0], y - yo.pos[1], z - yo.pos[2]);
        if (lejos < OYE) sonar({ tono: v.impulsada ? 260 : 150 + (v.tramo % 2) * 25, hasta: 90, dura: 0.07, onda: 'square', volumen: 0.022 * (1 - lejos / OYE) * Math.min(1, v.v / 4) });
      }
    },
  });

  return {
    poner(j, pos) {
      if (j.inventario.actual !== r.num(VAGONETA) || j.jugador.montura) return false;
      if ([...todas()].some((o) => { const q = o.pos; return Math.hypot(q[0] - pos[0] - 0.5, q[1] - pos[1], q[2] - pos[2] - 0.5) < 1.1; })) { j.avisar('Ahí ya hay una vagoneta.', 1800); return true; }
      if (!j.inventario.gastar(r.num(VAGONETA))) return false;
      crear(j, pos).apuntar(j.jugador.yaw);
      sonar({ tono: 340, hasta: 170, dura: 0.18, onda: 'square', volumen: 0.05 });
      return true;
    },
  };
}
