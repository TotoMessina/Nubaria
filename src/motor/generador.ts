import { crearAzar, hashTexto } from './azar';
import { Mundo, ZONA_ANILLO, ZONA_BORDE, ZONA_CENTRO, ZONA_CONFIN, ZONA_INTERIOR, ZONA_VIEJA, type Zona } from './mundo';
import type { Registro } from './registro';
import type { DefDimension, EtapaGeneracion, Isla } from './tipos';

/** Cambian la semilla del borde, la del anillo y la de los confines, para que no repitan los dibujos del centro. */
const DEL_BORDE = 0x5bd1e995, DEL_ANILLO = 0x1b873593, DEL_CONFIN = 0x2545f491;

/** Un mundo que se hace en vueltas, de adentro hacia afuera. Cada vuelta tiene islas y datos propios, y al terminar se suman a los demás. */
class Obra {
  readonly mundo: Mundo;
  readonly islas: Isla[] = [];
  readonly datos: Record<string, unknown> = {};
  constructor(private registro: Registro, private lejos: number) { this.mundo = new Mundo(registro); }

  vuelta(zona: Zona, semilla: number, toca: (e: EtapaGeneracion) => unknown): void {
    const { registro, mundo, lejos } = this, islas: Isla[] = [], datos: Record<string, unknown> = {}, vecinas = [...this.islas], previos = { ...this.datos };
    const confin = zona === ZONA_CONFIN, biomas = confin ? registro.confines : lejos ? registro.tierras.filter((b) => !b.confin && (b.desde ?? 0) <= lejos) : registro.biomas;
    mundo.limitar(confin ? ZONA_CONFIN : ZONA_INTERIOR);
    for (const e of registro.etapas) if (toca(e))
      e.generar({ mundo, semilla, zona, islas, vecinas, datos, previos, num: (id) => registro.num(id), biomas, lejos, azar: crearAzar(semilla ^ hashTexto(e.id)) });
    this.islas.push(...islas);
    for (const [k, v] of Object.entries(datos)) this.datos[k] = Array.isArray(v) && Array.isArray(previos[k]) ? [...previos[k], ...v] : v;
  }
  /** Lo de afuera, que es igual en casa y en los demás archipiélagos: el anillo y, si hay biomas para llenarlos, los confines. */
  afuera(semilla: number) {
    this.vuelta(ZONA_ANILLO, semilla ^ DEL_ANILLO, (e) => e.anillo);
    if (this.registro.confines.length) this.vuelta(ZONA_CONFIN, semilla ^ DEL_CONFIN, (e) => e.confin);
    this.mundo.limitar(ZONA_CONFIN);
    const { mundo, islas, datos } = this;
    return { mundo, islas, datos };
  }
}

/**
 * Primero se hace el centro completo, después el borde, el anillo y al final los confines. Así lo de adentro sale siempre igual,
 * y las partidas de antes de que existiera lo de afuera siguen encajando.
 */
export function generar(registro: Registro, semilla: number) {
  const o = new Obra(registro, 0);
  o.vuelta(ZONA_CENTRO, semilla, (e) => e.borde !== 'solo' && e.lejos !== 'solo' && e.anillo !== 'solo' && e.confin !== 'solo');
  o.vuelta(ZONA_BORDE, semilla ^ DEL_BORDE, (e) => e.borde);
  return o.afuera(semilla);
}

/** Otro archipiélago, a `lejos` de casa. Es todo nuevo, así que el centro y el borde van de una sola vuelta. */
export function generarLejos(registro: Registro, semilla: number, lejos: number): ReturnType<typeof generar> {
  const o = new Obra(registro, lejos);
  o.vuelta(ZONA_VIEJA, semilla, (e) => e.lejos === 'solo' || (e.borde && e.lejos !== 'no'));
  return o.afuera(semilla);
}

/** Una dimensión no tiene islas ni pasa por las etapas: se hace entera. */
export function generarDimension(registro: Registro, semilla: number, d: DefDimension): ReturnType<typeof generar> {
  const mundo = new Mundo(registro), datos: Record<string, unknown> = {};
  mundo.techado = true;
  d.generar({ mundo, semilla, datos, azar: crearAzar(semilla ^ hashTexto(d.id)), num: (id) => registro.num(id) });
  return { mundo, islas: [], datos };
}
