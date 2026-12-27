import type { Lugar as Grilla } from '../../motor/guardado';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { capaDe, enCapa } from '../../motor/viaje';
import { comunes } from '../../render/materiales';
import type { PuenteMapa } from '../mapa';
import { afuera, clave, encender, hallar, interior, medio, mirar, type Partes, type Pozo } from '../brasas/pozo';
import * as M from './modelos';
import { AGUA, LLEGADA, MAREA, REMOLINO } from './plano';

export const CARACOLA = 'mar:caracola', CAPA = 2;
const CELESTE = '#7fe3f2', AZUL = '#1f8fb0';
/** Segundos adentro hasta que te traga. */
const TRAGA = 0.4;
interface Guardado { /** El remolino por el que se bajó desde cada archipiélago. */ salidas: Record<string, Vec3>; vistos: string[] }

/** La entrada al Mar Hondo: un brocal lleno de agua que se vuelve remolino al soplar la caracola. */
export function remolinos(r: Registro): void {
  let salidas: Record<string, Vec3> = {}, vistos = new Set<string>(), cargado = false, pozos: Pozo[] = [], version = -1, hundido = 0, viajando = false, sonido = 0, seg = 0;
  const giros = new Map<string, ReturnType<typeof M.remolino>>();
  r.bloque({ id: MAREA, nombre: 'Piedra de marea', detalle: 'Con 12 se arma el brocal de un remolino', pisada: 'dura', pide: 1, arriba: '#5f9aa8', lado: '#4c8492', textura: 'ladrillo', dureza: 0.9 });
  r.bloque({ id: REMOLINO, nombre: 'Remolino', arriba: CELESTE, lado: AZUL, pisada: 'cristal', dureza: Infinity, colocable: false, suelta: {}, brillo: 0.45, luz: { color: [0.05, 0.15, 0.19], radio: 7 }, modelo: M.marea });
  const partes = (): Partes => ({ brocal: r.num(MAREA), pozo: r.num(REMOLINO), sirve: (l) => l.id === AGUA });
  r.bloque({
    id: CARACOLA, nombre: 'Caracola', arriba: '#fbe3d0', lado: '#ff9f8a', detalle: 'Clic derecho en un brocal con agua adentro: lo vuelve un remolino que lleva al Mar Hondo',
    herramienta: { usos: 64, modelo: M.caracola },
    enMano(j, a) {
      if (!a) return false;
      const p = partes(), q = a.pos.map((v, i) => v + a.normal[i]!) as Vec3, [x, y, z] = a.pos;
      [220, 277, 330].forEach((tono, i) => sonar({ tono, hasta: tono * 1.03, dura: 0.7, onda: 'triangle', volumen: 0.05, demora: i * 0.05 }));
      const visto = [q, a.pos, [x + 1, y, z], [x - 1, y, z], [x, y, z + 1], [x, y, z - 1]].map((c) => mirar(j.mundo, p, c as Vec3)).filter((v) => !!v).sort((u, v) => u.piedras - v.piedras || Number(u.tapado) - Number(v.tapado) || Number(v.lava) - Number(u.lava))[0];
      if (!visto) { j.avisar('Sirve para abrir un remolino: un brocal de 12 piedras de marea con agua en el medio.', 4000); return false; }
      if (j.mundo.get(...visto.base) === p.pozo) return false;
      if (visto.piedras || visto.tapado || !visto.lava) {
        j.avisar(visto.piedras ? `Al brocal le ${visto.piedras === 1 ? 'falta 1 piedra de marea' : `faltan ${visto.piedras} piedras de marea`}. Son 3 por lado, sin las esquinas.` : visto.tapado ? 'El hueco de 3 por 3 tiene que estar vacío, sólo con el agua.' : 'Falta el agua: volcá un balde adentro.', 4500);
        return false;
      }
      encender(visto, p, (...c) => j.mundo.cambiar(...c));
      for (const c of interior(visto)) j.render.particulas.estallar(c, { arriba: '#dff9ff', lado: CELESTE }, 6);
      [392, 494, 587, 784].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.08, demora: 0.3 + i * 0.1 }));
      j.desgastar(r.num(CARACOLA));
      if (!vistos.has('remolino')) { vistos.add('remolino'); j.avisar('Se abrió un remolino. Tirate adentro para bajar al Mar Hondo. Abajo se llega a una cúpula con aire.', 7000); }
      return false;
    },
  });
  r.receta({ da: MAREA, cantidad: 4, pide: { 'base:pizarra': 3, 'base:arcilla': 1 } });
  r.recetaSiHay({ da: CARACOLA, cantidad: 1, pide: { 'base:arcilla': 3, 'base:nubita': 1, 'maquinas:lingote-cobre': 1 } });
  r.ficha({ id: 'mar-hondo', capitulo: 'Viajes', nombre: 'El Mar Hondo', objeto: CARACOLA, detalle: 'Poné en el piso 12 piedras de marea, 3 por lado, alrededor de un hueco de 3 por 3. Volcá un balde de agua adentro, soplá la caracola y tirate. Se llega a una cúpula con aire: ahí está el remolino para volver.', pista: 'Con agua y una caracola se puede abrir un camino hacia abajo.' });

  /** Los remolinos dan luz, así que alcanza con mirar las luces del mundo. */
  const buscar = (j: Juego): void => {
    const p = partes(), vistas = new Set<string>(), abajo = capaDe(j.archipielago) === CAPA;
    pozos = [];
    for (const [i] of [...j.mundo.luces]) {
      if (j.mundo.celdas[i] !== p.pozo) continue;
      const q = j.mundo.posicion(i);
      if (vistas.has(clave(q))) continue;
      const a = hallar(j.mundo, p, q);
      // Le sacaron una piedra al brocal: se apaga. El de la cúpula no, porque es la única vuelta.
      if (!a) { if (!abajo) { j.mundo.cambiar(...q, 0); j.render.particulas.estallar(q, { arriba: CELESTE, lado: AZUL }, 5); } continue; }
      for (const c of interior(a)) vistas.add(clave(c));
      pozos.push(a);
    }
    version = j.mundo.versionSueltos;
    const hay = new Set(pozos.map((a) => clave(a.base)));
    for (const [k, g] of giros) if (!hay.has(k)) { j.render.objetos.remove(g); g.geometry.dispose(); g.material.dispose(); giros.delete(k); }
    for (const a of pozos) {
      const k = clave(a.base), [x, y, z] = medio(a);
      if (giros.has(k)) continue;
      const g = M.remolino();
      g.position.set(x, y + 1, z);
      giros.set(k, g); j.render.objetos.add(g);
    }
  };
  const adentro = (j: Juego): Vec3 | null => { const c = j.jugador.pos.map((v, i) => Math.floor(i === 1 ? v + 0.1 : v)) as Vec3; return !j.jugador.montura && j.mundo.get(...c) === r.num(REMOLINO) ? c : null; };
  const cruzar = async (j: Juego, celda: Vec3): Promise<void> => {
    const baja = !j.dimension, de = j.archipielago, a: Grilla = enCapa(de, baja ? CAPA : 0), base = hallar(j.mundo, partes(), celda)?.base ?? celda, sale = salidas[a.join()], nuevo = baja && !vistos.has('mar');
    viajando = true;
    sonar({ tono: baja ? 420 : 110, hasta: baja ? 70 : 420, dura: 1.5, onda: 'triangle', volumen: 0.1 });
    j.hablar({ nombre: baja ? 'El Mar Hondo' : 'De vuelta', color: CELESTE, parrafos: [baja ? 'El remolino te traga…' : 'El agua te lleva hacia arriba…'], opciones: [] });
    const fue = await j.viajar(a, baja ? [...LLEGADA] : sale && [...sale]);
    viajando = false; hundido = 0;
    j.ir('juego');
    if (!fue) { const l = afuera(j.mundo, { base }); j.jugador.pos = l.pos; j.jugador.liberar(j.mundo); return; }
    if (baja) {
      salidas[de.join()] = base;
      j.jugador.pos = [...LLEGADA]; j.jugador.nacer = [...LLEGADA]; j.jugador.yaw = 0;
      (j.datos.mapa as PuenteMapa | undefined)?.revelar({ id: 'cupula', nombre: 'Cúpula de la marea', pos: LLEGADA, signo: 'pozo', color: CELESTE, propio: true }, true);
    } else {
      // Si ya no está el remolino por el que se bajó, se vuelve a donde se reaparece.
      const ya = sale && hallar(j.mundo, partes(), sale);
      j.jugador.pos = ya ? afuera(j.mundo, ya).pos : [...j.jugador.nacer];
    }
    j.jugador.vel = [0, 0, 0];
    j.jugador.liberar(j.mundo);
    [262, 330, 392].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
    if (nuevo) { vistos.add('mar'); j.eventos.emitir('experiencia', { puntos: 30 }); }
    j.avisar(!baja ? 'Volviste al archipiélago.' : nuevo ? 'El Mar Hondo. Salí por los huecos del piso. Sin equipo tenés aire para un rato: las burbujas del fondo y las campanas de coral te lo llenan. Para volver, tirate a este remolino.' : 'El Mar Hondo. La brújula señala la cúpula.', nuevo ? 10000 : 3500);
    j.guardar();
  };
  r.lugar({ id: 'remolinos', lista: (j) => pozos.map((a) => (j.dimension ? { id: 'cupula', nombre: 'Cúpula de la marea', detalle: 'Tiene aire. Acá está el remolino para volver', pos: medio(a), signo: 'pozo', color: CELESTE, propio: true } : { id: `remolino:${clave(a.base)}`, nombre: 'Remolino', detalle: 'Lleva al Mar Hondo', pos: medio(a), signo: 'mar', color: '#38b6d0', propio: true })) });
  r.contador({ id: 'mar-hondo', etiqueta: '', color: CELESTE, valor: (j) => (j.dimension?.id === 'mar' ? 'Mar Hondo' : '') });
  r.sistema({
    id: 'remolinos',
    viaja: true,
    guardar: (): Guardado => ({ salidas, vistos: [...vistos] }),
    cargar(_, d) { const g = d as Partial<Guardado>; salidas = { ...g.salidas }; vistos = new Set(g.vistos); cargado = true; },
    iniciar(j) {
      if (!cargado) { salidas = {}; vistos = new Set(); }
      cargado = false; viajando = false; hundido = 0;
      for (const g of giros.values()) { j.render.objetos.remove(g); g.geometry.dispose(); g.material.dispose(); }
      giros.clear();
      // Allá no hay estaciones: que no quede la nieve de arriba.
      if (capaDe(j.archipielago) === CAPA) comunes.uEpoca.value.set(0, 0, 0, 0);
      buscar(j);
    },
    actualizar(j, dt) {
      if (version !== j.mundo.versionSueltos) buscar(j);
      const en = viajando ? null : adentro(j);
      if (!en) hundido = 0; else if ((hundido += dt) >= TRAGA) { void cruzar(j, en); return; }
      seg += dt;
      for (const g of giros.values()) g.rotation.y = seg * 1.8;
      if ((sonido -= dt) > 0) return;
      sonido = 0.3;
      const [px, py, pz] = j.jugador.pos;
      for (const a of pozos) {
        const [x, y, z] = medio(a), d = Math.hypot(x - px, y - py, z - pz);
        if (d > 24) continue;
        j.render.particulas.estallar([x - 0.5 + (Math.random() - 0.5) * 2.4, y + 0.6 + Math.random() * 0.5, z - 0.5 + (Math.random() - 0.5) * 2.4], { arriba: '#dff9ff', lado: CELESTE }, 1);
        if (d < 10 && Math.random() < 0.3) sonar({ tono: 260 + Math.random() * 120, hasta: 150, dura: 0.6, volumen: 0.03 * (1 - d / 10) });
      }
    },
  });
}
