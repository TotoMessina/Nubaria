import { ejeDe, LADOS, ladosDe } from '../../motor/canales';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { BOMBA, MOLINO } from './bombas';
import { canal, canalChico, compuerta, compuertaChica } from './modelos';

export const CANAL = 'liquidos:canal', CANAL_PIEDRA = 'liquidos:canal-piedra', COMPUERTA = 'liquidos:compuerta', ABIERTA = 'liquidos:compuerta-abierta';

export function registrar(r: Registro): void {
  const madera = { arriba: '#9a7148', lado: '#6d4a2e', pisada: 'madera', dureza: 0.4 } as const, piedra = { arriba: '#8b8e90', lado: '#6e7073', pisada: 'dura', dureza: 0.8 } as const;
  const detalle = 'Lleva agua lejos sin que pierda alto. Se une solo, y la punta suelta la vuelca. Agachado, lo enterrás en el suelo';
  for (const [id, nombre, de, es] of [[CANAL, 'Canal de madera', 'base:tabla', madera], [CANAL_PIEDRA, 'Canal de piedra', 'base:pizarra', piedra]] as const) {
    r.bloque({ id, nombre, ...es, detalle, choca: true, canal: { abre: true }, modelo: (lados = 0) => canal(lados, id === CANAL_PIEDRA), variante: (m, p) => ladosDe(m, ...p).lados, giro: () => 0, miniatura: () => canalChico(id === CANAL_PIEDRA) });
    r.receta({ da: id, cantidad: 4, pide: { [de]: 3 } });
  }
  const mover = (id: string) => (j: Juego, pos: Vec3): boolean => {
    if (j.jugador.agachado) return false;
    j.ponerBloque(pos, id);
    chirriar(id === ABIERTA);
    return true;
  };
  const comun = { ...madera, choca: true, giro: (m: Juego['mundo'], p: Vec3) => (ejeDe(m, ...p) ? 0 : Math.PI / 2), miniatura: compuertaChica } as const;
  r.bloque({ id: COMPUERTA, nombre: 'Compuerta', ...comun, canal: { abre: false, compuerta: true }, modelo: () => compuerta(false), detalle: 'Va entre dos canales. Clic derecho para abrir o cerrar el paso del agua', alUsar: mover(ABIERTA) });
  r.bloque({ id: ABIERTA, nombre: 'Compuerta abierta', ...comun, colocable: false, canal: { abre: true, compuerta: true }, modelo: () => compuerta(true), suelta: { [COMPUERTA]: 1 }, alUsar: mover(COMPUERTA) });
  r.receta({ da: COMPUERTA, cantidad: 1, pide: { 'base:tabla': 3, 'base:tronco': 1 } });
  r.ficha({ id: 'liquidos:canal', capitulo: 'Huerta', nombre: 'Canales', objeto: CANAL, detalle: 'Se llenan si tocan una laguna, o si les cae agua encima. Riegan a 4 bloques de cada lado, y una compuerta corta o abre el paso.', pista: 'Se arman con tablas o con pizarra.' });
}
export const chirriar = (abre: boolean): void => { sonar({ tono: abre ? 170 : 260, hasta: abre ? 260 : 150, dura: 0.28, onda: 'sawtooth', volumen: 0.03 }); sonar({ tono: 140, hasta: 90, dura: 0.12, onda: 'triangle', volumen: 0.12, demora: 0.25 }); };

/** Un canal apoyado en la tierra baja y queda a ras si sigue a otro enterrado, si toca una laguna o si se lo pone agachado. */
export function enterrar(j: Juego, [x, y, z]: Vec3, id: string): void {
  const m = j.mundo, abajo = j.registro.bloques[m.get(x, y - 1, z)];
  if (!abajo || y < 2 || !m.cubo(x, y - 1, z) || abajo.pisada !== 'blanda' || abajo.follaje === 'hojas') return;
  const alLado = (h: number) => LADOS.some(([a, c]) => m.canal(x + a, h, z + c)), laguna = LADOS.some(([a, c]) => { const l = m.liquido(x + a, y - 1, z + c); return l?.clase === 'fuente' && l.def.riega; });
  // Pegado a una bomba se queda arriba: es de donde le va a caer el agua.
  if (LADOS.some(([a, c]) => [BOMBA, MOLINO].includes(j.registro.bloques[m.get(x + a, y, z + c)]?.id ?? ''))) return;
  if (!j.jugador.agachado && (alLado(y) || !(alLado(y - 1) || laguna))) return;
  j.ponerBloque([x, y, z], null);
  j.ponerBloque([x, y - 1, z], id);
  if (!j.creativo) for (const [que, n] of Object.entries(abajo.suelta ?? { [abajo.id]: 1 })) j.soltar(que, n, [x, y, z]);
  j.render.particulas.estallar([x, y - 0.4, z], abajo, 8);
}
