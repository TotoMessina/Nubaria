import { crearAzar, hashTexto } from './azar';
import { esCosido, type Forma, medir, Mundo, ZONA_ANILLO, ZONA_BORDE, ZONA_CENTRO, ZONA_CONFIN, ZONA_COSIDA, ZONA_INTERIOR, ZONA_TAPIZ, ZONA_VIEJA, type Zona } from './mundo';
import type { Registro } from './registro';
import type { DefDimension, EtapaGeneracion, Isla } from './tipos';

/** Cambian la semilla del borde, la del anillo y la de los confines, para que no repitan los dibujos del centro. */
const DEL_BORDE = 0x5bd1e995, DEL_ANILLO = 0x1b873593, DEL_CONFIN = 0x2545f491;

/** Lo que se va haciendo: qué etapa viene ahora, y qué parte del total ya está, de 0 a 1. */
export interface Paso { etapa: string; parte: number }
export type Hecho = Pick<Obra, 'mundo' | 'islas' | 'datos'>;
export type Pasos = Generator<Paso, Hecho, void>;
/** Lo que cuesta cada etapa respecto de una común, para que el avance no engañe. */
const CUESTA: Readonly<Record<string, number>> = { ciudades: 30, tejido: 10, cuevas: 8, 'sin-diamantes': 5, liquidos: 4, minerales: 3, altura: 3, estructuras: 3, maravillas: 2 };

const cuesta = (e: EtapaGeneracion): number => CUESTA[e.id] ?? 1;

/** Un mundo que se hace en vueltas, de adentro hacia afuera. Cada vuelta tiene islas y datos propios, y al terminar se suman a los demás. */
class Obra {
  readonly mundo: Mundo;
  readonly islas: Isla[] = [];
  readonly datos: Record<string, unknown> = {};
  private va = 0;
  constructor(private registro: Registro, private lejos: number, private total: number, private cosido = false) { this.mundo = new Mundo(registro); }

  *vuelta(zona: Zona, semilla: number, toca: (e: EtapaGeneracion) => unknown): Generator<Paso, void, void> {
    const { registro, mundo, lejos, cosido } = this, islas: Isla[] = [], datos: Record<string, unknown> = {}, vecinas = [...this.islas], previos = { ...this.datos };
    const confin = zona === ZONA_CONFIN, biomas = cosido ? registro.tierras : confin ? registro.confines : lejos ? registro.tierras.filter((b) => !b.confin && !b.cosido && (b.desde ?? 0) <= lejos) : registro.biomas;
    mundo.limitar(cosido ? zona : confin ? ZONA_CONFIN : ZONA_INTERIOR);
    for (const e of registro.etapas) if (toca(e)) {
      yield { etapa: e.id, parte: this.va / this.total };
      this.va += cuesta(e);
      e.generar({ mundo, semilla, zona, islas, vecinas, datos, previos, num: (id) => registro.num(id), biomas, lejos, cosido, azar: crearAzar(semilla ^ hashTexto(e.id)) });
    }
    this.islas.push(...islas);
    for (const [k, v] of Object.entries(datos)) this.datos[k] = Array.isArray(v) && Array.isArray(previos[k]) ? [...previos[k], ...v] : v;
  }
  /** Lo de afuera, que es igual en casa y en los demás archipiélagos: el anillo y, si hay biomas para llenarlos, los confines. */
  *afuera(semilla: number): Pasos {
    yield* this.vuelta(ZONA_ANILLO, semilla ^ DEL_ANILLO, (e) => e.anillo && e.cosido !== 'solo');
    if (this.registro.confines.length) yield* this.vuelta(ZONA_CONFIN, semilla ^ DEL_CONFIN, (e) => e.confin && e.cosido !== 'solo');
    this.mundo.limitar(ZONA_CONFIN);
    const { mundo, islas, datos } = this;
    return { mundo, islas, datos };
  }
}

/** Qué etapas corren en cada vuelta. */
const EN_CENTRO = (e: EtapaGeneracion) => e.borde !== 'solo' && e.lejos !== 'solo' && e.anillo !== 'solo' && e.confin !== 'solo' && e.cosido !== 'solo';
const EN_BORDE = (e: EtapaGeneracion) => e.borde && e.cosido !== 'solo', EN_LEJOS = (e: EtapaGeneracion) => (e.lejos === 'solo' || (e.borde && e.lejos !== 'no')) && e.cosido !== 'solo';
const EN_COSIDO = (e: EtapaGeneracion) => e.cosido !== 'no';
const sumar = (r: Registro, ...vueltas: ((e: EtapaGeneracion) => unknown)[]): number => vueltas.reduce((s, toca) => s + r.etapas.filter(toca).reduce((t, e) => t + cuesta(e), 0), 0) || 1;

/**
 * El mundo de una partida, de a una etapa por vez, para poder mostrar cómo va. Al terminar devuelve lo hecho.
 * En las islas de siempre primero se hace el centro completo, después el borde, el anillo y al final los confines. Así lo de adentro
 * sale siempre igual, y las partidas de antes de que existiera lo de afuera siguen encajando. A `lejos` de casa es todo nuevo, así que
 * el centro y el borde van de una sola vuelta.
 */
export function* hacer(registro: Registro, semilla: number, f: Forma = 'archipielago', lejos = 0): Pasos {
  medir(f);
  const afuera = [(e: EtapaGeneracion) => e.anillo, (e: EtapaGeneracion) => e.confin];
  if (esCosido(f)) {
    const o = new Obra(registro, 0, sumar(registro, EN_COSIDO), true);
    yield* o.vuelta(f === 'tapiz' ? ZONA_TAPIZ : ZONA_COSIDA, semilla, EN_COSIDO);
    return { mundo: o.mundo, islas: o.islas, datos: o.datos };
  }
  if (lejos) {
    const o = new Obra(registro, lejos, sumar(registro, EN_LEJOS, ...afuera));
    yield* o.vuelta(ZONA_VIEJA, semilla, EN_LEJOS);
    return yield* o.afuera(semilla);
  }
  const o = new Obra(registro, 0, sumar(registro, EN_CENTRO, EN_BORDE, ...afuera));
  yield* o.vuelta(ZONA_CENTRO, semilla, EN_CENTRO);
  yield* o.vuelta(ZONA_BORDE, semilla ^ DEL_BORDE, EN_BORDE);
  return yield* o.afuera(semilla);
}
/** Un mundo sin nada más que lo que hacen las etapas `viva`, que son un instante. Sobre eso se pone la copia guardada (ver `copia.ts`). */
export function vivos(registro: Registro, semilla: number, f: Forma, lejos: number): Hecho {
  medir(f);
  const o = new Obra(registro, lejos, 1, esCosido(f)), pasos = o.vuelta(f === 'tapiz' ? ZONA_TAPIZ : ZONA_COSIDA, semilla, (e) => e.viva && EN_COSIDO(e));
  if (esCosido(f)) while (!pasos.next().done);
  return { mundo: o.mundo, islas: o.islas, datos: o.datos };
}
/** Todas las etapas de corrido. */
export function deCorrido(pasos: Pasos): Hecho { for (;;) { const p = pasos.next(); if (p.done) return p.value; } }

export const generar = (registro: Registro, semilla: number, f: Forma = 'archipielago'): Hecho => deCorrido(hacer(registro, semilla, f));
/** Otro archipiélago, a `lejos` de casa. */
export const generarLejos = (registro: Registro, semilla: number, lejos: number): Hecho => deCorrido(hacer(registro, semilla, 'archipielago', lejos));

/** Una dimensión no tiene islas ni pasa por las etapas: se hace entera. */
export function generarDimension(registro: Registro, semilla: number, d: DefDimension, f: Forma = 'archipielago'): Hecho {
  medir(f);
  const mundo = new Mundo(registro), datos: Record<string, unknown> = {};
  mundo.techado = true;
  d.generar({ mundo, semilla, datos, azar: crearAzar(semilla ^ hashTexto(d.id)), num: (id) => registro.num(id) });
  return { mundo, islas: [], datos };
}
