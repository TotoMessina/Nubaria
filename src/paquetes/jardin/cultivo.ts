import { regado } from '../../motor/liquidos';
import { type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { esLabrada } from './labranza';
import { plantas, type DefPlanta } from './plantas';

/** Cuánto se multiplica la velocidad en cada situación. */
const CON_LLUVIA = 3, SUELO_IDEAL = 1.5, DE_NOCHE = 0.35, CON_ABEJAS = 1.5, CON_RIEGO = 2, SIN_AGUA = 0.2;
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
  return esLabrada(id) || !!id && r.biomas.some((b) => b.suelo.cima === id);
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
    if (lluvia > 0.2 && mundo.techo[mundo.columna(x, z)]! < y) r *= CON_LLUVIA;
    else if (regado(mundo, pos)) r *= CON_RIEGO;
    else if (p.labrada) r *= SIN_AGUA;
    if (esNoche && !mundo.luzFuerte(pos)) r *= DE_NOCHE;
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
  /** Saca las que quedaron en el aire, por ejemplo si en una partida vieja ya habías cavado ahí. */
  limpiar(m: Mundo): void {
    for (const [i, num] of [...m.sueltos]) {
      const [x, y, z] = m.posicion(i);
      if (this.esPlanta(num) && !m.solido(x, y - 1, z)) m.cambiar(x, y, z, 0);
    }
  }
}
