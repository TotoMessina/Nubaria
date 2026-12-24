import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { BOMBA, Bombas, CANO, CANOS, conAgua, despejado, HONDO, MOLINO, pie, POZO, salida, toma, type Guardado, type Puesta } from './bombas';
import { bomba, cano, chicas, DibujoBombas, miraA, pozo, torre } from './bombas-dibujo';
import { cambiarPor, chapuzon } from './mano';

/** Metros a los que se oye una bomba. */
const SE_OYE = 9;

/** Pozos, caños y bombas. Las reglas están en `bombas.ts`. Va antes que el sistema de los líquidos, para que al abrir una partida los canales ya encuentren el agua. */
export function registrarPozos(r: Registro, balde: string, lleno: string): void {
  let bombas: Bombas | null = null, dibujo: DibujoBombas | null = null, guardado: Guardado | undefined, golpe = 0;
  const piedra = { arriba: '#8b8e90', lado: '#6e7073', pisada: 'dura', dureza: 0.8 } as const, madera = { arriba: '#a5764a', lado: '#4a5a55', pisada: 'madera', dureza: 0.6 } as const;
  const enMano = (j: Juego, id: string) => j.registro.bloques[j.inventario.actual]?.id === id && j.inventario.cuenta(j.inventario.actual) > 0;
  const llenar = (j: Juego): true => {
    const inv = j.inventario, num = inv.actual, habia = inv.cuenta(num);
    cambiarPor(j, lleno);
    // Si era el único de la mano, puede que ya lo haya cambiado.
    if (inv.cuenta(num) === habia) inv.gastar(num);
    chapuzon();
    return true;
  };

  /** Suma un caño abajo del último. Devuelve si había algo para hacer. */
  const alargar = (j: Juego, pos: Vec3): boolean => {
    const { mundo: m } = j, { pos: [x, y, z], canos } = pie(m, r, pos), abajo: Vec3 = [x, y - 1, z];
    if (!m.dentro(...abajo) || (m.get(...abajo) && !m.liquido(...abajo)) || toma(m, r, pos) || j.jugador.ocupa(abajo)) return false;
    if (canos >= CANOS) { j.avisar(`Hasta ${CANOS} caños: de más abajo no sube.`, 2500); return true; }
    j.inventario.gastar(r.num(CANO));
    j.ponerBloque(abajo, CANO);
    sonar({ tono: 200, hasta: 280, dura: 0.08, onda: 'triangle', volumen: 0.1 });
    if (toma(m, r, pos)) j.avisar('Ya llega al agua.', 1800);
    return true;
  };
  const usar = (j: Juego, pos: Vec3): boolean => {
    const p = bombas?.en(pos);
    if (!p || j.jugador.agachado) return false;
    if (enMano(j, CANO) && alargar(j, pos)) return true;
    const hay = toma(j.mundo, r, pos);
    if (!hay) j.avisar('No llega al agua. Ponela sobre un pozo o en la orilla de una laguna, o bajale caños.', 4000);
    else if (enMano(j, balde)) return llenar(j);
    else if (p.molino) j.avisar(!despejado(j.mundo, pos) ? 'Las aspas no tienen lugar para girar.' : salida(j.mundo, pos) < 0 ? 'Anda bien. Ponele un canal pegado para llevar el agua.' : 'Está llenando el canal.', 3000);
    else {
      const resta = bombas!.bombear(p);
      j.avisar(salida(j.mundo, pos) < 0 ? 'Sale agua. Ponele un canal pegado para llevarla.' : `Da agua por ${Math.ceil(resta / 60)} min.`, 2500);
      sonar({ tono: 420, hasta: 240, dura: 0.18, onda: 'sawtooth', volumen: 0.03 });
      chapuzon();
    }
    return true;
  };

  r.bloque({
    id: POZO, nombre: 'Pozo', ...piedra, choca: true, giro: () => 0, miniatura: chicas.pozo, detalle: `Da agua sin fin en cualquier lado con ${HONDO} bloques de suelo debajo. Sacala con un balde, o ponele una bomba encima`,
    modelo: (v = 3) => pozo(!!(v & 1), !!(v & 2)), variante: (m, [x, y, z]) => (conAgua(m, r, [x, y, z]) ? 1 : 0) | (m.get(x, y + 1, z) ? 0 : 2),
    alUsar(j, pos) {
      if (j.jugador.agachado || enMano(j, BOMBA) || enMano(j, MOLINO) || enMano(j, CANO)) return false;
      if (!conAgua(j.mundo, r, pos)) j.avisar(`Está seco: necesita ${HONDO} bloques de tierra o piedra debajo.`, 3500);
      else if (enMano(j, balde)) return llenar(j);
      else j.avisar('Tiene agua. Usá un balde, o ponele una bomba encima.', 2500);
      return true;
    },
  });
  r.bloque({ id: CANO, nombre: 'Caño', ...piedra, arriba: '#b06a48', lado: '#8f5140', dureza: 0.3, choca: true, giro: () => 0, modelo: cano, miniatura: chicas.cano, detalle: 'Une una bomba con el agua de más abajo. Con caños en la mano, clic derecho en la bomba para bajarlos', alUsar: (j, pos) => !j.jugador.agachado && enMano(j, CANO) && alargar(j, pos) });
  r.bloque({ id: BOMBA, nombre: 'Bomba de mano', ...madera, choca: true, giro: miraA, modelo: bomba, miniatura: chicas.bomba, detalle: 'Sobre un pozo, en una orilla o con caños. Cada clic derecho da un minuto de agua al canal que tenga pegado', alUsar: usar });
  r.bloque({ id: MOLINO, nombre: 'Molino de campo', ...madera, choca: true, giro: miraA, modelo: torre, miniatura: chicas.molino, detalle: 'Una bomba que anda sola con el viento. Necesita lugar libre arriba', alUsar: usar });
  r.receta({ da: POZO, cantidad: 1, pide: { 'base:pizarra': 8, 'base:tabla': 3, 'base:tronco': 1 } });
  r.receta({ da: CANO, cantidad: 4, pide: { 'base:arcilla': 3 } });
  r.receta({ da: BOMBA, cantidad: 1, pide: { 'base:tabla': 3, 'base:tronco': 1, 'base:pizarra': 3 } });
  r.receta({ da: MOLINO, cantidad: 1, pide: { 'base:tabla': 8, 'base:tronco': 5, 'base:pizarra': 4 } });
  r.ficha({ id: 'liquidos:pozo', capitulo: 'Huerta', nombre: 'Pozos', objeto: POZO, detalle: 'El suelo hondo de las islas guarda agua de lluvia. Un pozo la encuentra lejos de cualquier laguna.', pista: 'Se arma con piedra, tablas y un tronco.' });
  r.ficha({ id: 'liquidos:molino', capitulo: 'Huerta', nombre: 'Bombas', objeto: MOLINO, detalle: `Suben agua hasta ${CANOS} bloques y llenan los canales que tengan pegados. La de mano hay que darle; el molino anda solo.`, pista: 'Hacé un molino de campo.' });

  r.sistema({
    id: 'bombas',
    guardar: () => bombas?.guardar() ?? [],
    cargar(_, d) { guardado = d as Guardado; },
    iniciar(j) {
      bombas = new Bombas(j.mundo, r, guardado);
      guardado = undefined;
      // Con cada partida se vacía `objetos`.
      j.render.objetos.add((dibujo ??= new DibujoBombas()).objeto);
    },
    actualizar(j, dt) {
      bombas!.actualizar(dt);
      dibujo!.actualizar(j, dt, bombas!.puestas.values());
      if ((golpe -= dt) > 0) return;
      golpe = 1.4;
      const [x, y, z] = j.jugador.pos, lejos = (p: Puesta) => Math.hypot(p.pos[0] + 0.5 - x, p.pos[1] + 0.5 - y, p.pos[2] + 0.5 - z);
      const d = Math.min(SE_OYE, ...[...bombas!.puestas.values()].filter((p) => p.anda).map(lejos));
      if (d < SE_OYE) sonar({ tono: 230, hasta: 170, dura: 0.16, onda: 'triangle', volumen: 0.04 * (1 - d / SE_OYE) });
    },
  });
}
