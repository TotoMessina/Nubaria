import { crearAzar, hashTexto } from './azar';
import { Mundo } from './mundo';
import type { Registro } from './registro';
import type { EtapaGeneracion, Isla } from './tipos';

/** Cambia la semilla del borde, para que no repita los dibujos del centro. */
const DEL_BORDE = 0x5bd1e995;

/**
 * Primero se hace el centro completo y después el borde, con islas y datos propios. Así el centro sale siempre
 * igual, y las partidas de antes de que existiera el borde siguen encajando.
 */
export function generar(registro: Registro, semilla: number) {
  const mundo = new Mundo(registro), islas: Isla[] = [], datos: Record<string, unknown> = {};
  const hacer = (etapas: EtapaGeneracion[], s: number, suyas: Isla[], suyos: Record<string, unknown>, vecinas: Isla[]) => {
    for (const e of etapas)
      e.generar({ mundo, semilla: s, islas: suyas, vecinas, datos: suyos, num: (id) => registro.num(id), biomas: registro.biomas, azar: crearAzar(s ^ hashTexto(e.id)) });
  };
  hacer(registro.etapas.filter((e) => e.borde !== 'solo'), semilla, islas, datos, []);
  const lejanas: Isla[] = [], mas: Record<string, unknown> = {};
  hacer(registro.etapas.filter((e) => e.borde), semilla ^ DEL_BORDE, lejanas, mas, islas);
  islas.push(...lejanas);
  for (const [k, v] of Object.entries(mas)) datos[k] = Array.isArray(v) && Array.isArray(datos[k]) ? [...datos[k], ...v] : v;
  return { mundo, islas, datos };
}
