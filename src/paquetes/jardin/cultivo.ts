import { regado } from '../../motor/liquidos';
import { type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { ambiente } from './ambiente';
import { esLabrada, MOJADA } from './labranza';
import { plantas, type DefPlanta } from './plantas';

/** Cuánto se multiplica la velocidad en cada situación. */
const CON_LLUVIA = 3, SUELO_IDEAL = 1.5, DE_NOCHE = 0.35, CON_ABEJAS = 1.5, CON_RIEGO = 2, SIN_AGUA = 0.2, CON_VIDRIO = 1.6;
/** Segundos que tarda en promedio una cruza en brotar en un hueco libre. */
const CRUZA = 90;
/** Lo completa el paquete que tenga colmenas: si hay una cerca de ese lugar. */
export const polen: { hay: (pos: Vec3) => boolean } = { hay: () => false };

/** Lo que los conejos sueltos vienen a comer, y qué pasa cuando muerden. */
export const plaga: { comestibles: () => Vec3[]; comer: (pos: Vec3) => void } = { comestibles: () => [], comer: () => {} };

export const idEtapa = (p: DefPlanta, e: 1 | 2 | 3) => `jardin:${p.id}-${e}` as const;
export const idFruto = (p: DefPlanta) => `jardin:${p.id}` as const;
export const idSemilla = (p: DefPlanta) => `jardin:semilla-${p.id}` as const;

/** Se puede sembrar en la capa de arriba de cualquier isla. */
export function esFertil(r: Registro, num: number): boolean {
  const id = r.bloques[num]?.id;
  return esLabrada(id) || !!id && r.tierras.some((b) => b.suelo.cima === id);
}

export interface Entorno { mundo: Mundo; registro: Registro; esNoche: boolean; lluvia: number }

/** Lleva la cuenta de lo que creció cada planta. No dibuja. */
export class Cultivo {
  readonly avance = new Map<number, number>();
  private etapas = new Map<number, { planta: DefPlanta; etapa: 1 | 2 | 3 }>();

  constructor(private registro: Registro) {
    for (const planta of plantas) for (const etapa of [1, 2, 3] as const) this.etapas.set(registro.num(idEtapa(planta, etapa)), { planta, etapa });
  }
  esPlanta(num: number): boolean { return this.etapas.has(num); }
  que(num: number): { planta: DefPlanta; etapa: 1 | 2 | 3 } | undefined { return this.etapas.get(num); }

  ritmo(p: DefPlanta, { mundo, esNoche, lluvia }: Entorno, i: number): number {
    const pos = mundo.posicion(i), [x, y, z] = pos, suelo = this.registro.bloques[mundo.get(x, y - 1, z)]?.id;
    let r = esLabrada(suelo) || this.registro.biomas.some((b) => b.id in p.silvestre && b.suelo.cima === suelo) ? SUELO_IDEAL : 1;
    // Lo que ya moja la lluvia no crece más por tener agua al lado.
    const llueve = lluvia > 0.2 && mundo.techo[mundo.columna(x, z)]! < y, agua = llueve || regado(mundo, pos) || ambiente.riego(pos);
    if (llueve) r *= CON_LLUVIA;
    else if (agua) r *= CON_RIEGO;
    else if (p.labrada) r *= SIN_AGUA;
    // El invernadero guarda el calor: ahí la noche y la época no cuentan.
    if (ambiente.invernadero(pos)) r *= CON_VIDRIO;
    else r *= ambiente.estacion(p.id, agua) * (esNoche && !mundo.luzFuerte(pos) ? DE_NOCHE : 1);
    if (polen.hay(pos)) r *= CON_ABEJAS;
    return r;
  }
  crecer(e: Entorno, dt: number): void {
    for (const i of this.avance.keys()) if (!this.etapas.has(e.mundo.celdas[i]!)) this.avance.delete(i);
    for (const [i, num] of [...e.mundo.sueltos]) {
      const p = this.etapas.get(num);
      if (!p || p.etapa === 3) continue;
      const a = (this.avance.get(i) ?? 0) + (dt * this.ritmo(p.planta, e, i)) / p.planta.tarda;
      if (a < 1) { this.avance.set(i, a); continue; }
      this.avance.delete(i);
      e.mundo.cambiar(...e.mundo.posicion(i), this.registro.num(idEtapa(p.planta, p.etapa === 1 ? 2 : 3)));
    }
  }
  /** Entre dos plantas distintas y maduras, en un hueco de tierra labrada con riego, puede nacer una mezcla de las dos. */
  cruzar(m: Mundo, labradas: Iterable<number>, dt: number, azar: () => number): { planta: DefPlanta; pos: Vec3 } | null {
    const mojada = this.registro.num(MOJADA);
    for (const i of labradas) {
      if (m.celdas[i] !== mojada) continue;
      const [x, y, z] = m.posicion(i), pos: Vec3 = [x, y + 1, z];
      if (!m.dentro(...pos) || m.get(...pos)) continue;
      const cerca = new Set([[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([a, c]) => { const q = this.etapas.get(m.get(x + a!, y + 1, z + c!)); return q?.etapa === 3 ? [q.planta.id] : []; }));
      const hija = cerca.size > 1 && plantas.find((p) => p.cruza?.every((id) => cerca.has(id)));
      if (!hija || azar() > dt / CRUZA) continue;
      m.cambiar(...pos, this.registro.num(idEtapa(hija, 1)));
      return { planta: hija, pos };
    }
    return null;
  }
  /** Saca las que quedaron en el aire, por ejemplo si en una partida vieja ya habías cavado ahí. */
  limpiar(m: Mundo): void {
    for (const [i, num] of [...m.sueltos]) {
      const [x, y, z] = m.posicion(i);
      if (this.esPlanta(num) && !m.solido(x, y - 1, z)) m.cambiar(x, y, z, 0);
    }
  }
}
