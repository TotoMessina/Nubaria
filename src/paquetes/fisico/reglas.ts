import type { Talle } from '../habitantes/talle';

export type Cual = 'fuerza' | 'aguante' | 'grasa';
export type Niveles = Record<Cual, number>;
/** De 0 a 100. Con todo en `MEDIO` el cuerpo es el que se eligió al empezar. */
export const MEDIO = 30;
export const DE_SIEMPRE: Readonly<Niveles> = { fuerza: MEDIO, aguante: MEDIO, grasa: MEDIO };
export const NOMBRES: Readonly<Record<Cual, { nombre: string; color: string; sube: string; baja: string; da: string }>> = {
  fuerza: { nombre: 'Fuerza', color: '#ff8f5c', sube: 'Picar, talar, pelear y levantar pesas', baja: 'Baja muy despacio si no la usás', da: 'Picás y talás más rápido' },
  aguante: { nombre: 'Resistencia', color: '#6fdcc8', sube: 'Correr, nadar, saltar y darle a la bolsa', baja: 'Baja muy despacio si no te movés', da: 'Caminás y corrés más rápido' },
  grasa: { nombre: 'Peso', color: '#ffd45c', sube: 'Comer mucho, sobre todo sin hambre', baja: 'Moverte y comer sólo cuando hace falta', da: 'El frío te cuesta menos' },
};

/** Lo que está haciendo en este momento. */
export interface Haciendo { corre?: boolean; camina?: boolean; nada?: boolean; pica?: boolean }
/** Puntos por minuto: lo que da cada cosa, antes de contar cuánto falta para el tope. */
const DA: Readonly<Record<keyof Haciendo, Partial<Niveles>>> = {
  corre: { aguante: 3, grasa: -1.1 }, camina: { aguante: 0.25, grasa: -0.2 }, nada: { aguante: 3, fuerza: 0.9, grasa: -1.2 }, pica: { fuerza: 2.4, grasa: -0.4 },
};
/** Lo que gasta el cuerpo quieto y lo que se pierde de lo entrenado, por minuto. Un día dura ocho. */
const QUIETO = 0.32, AFLOJA = 0.05;
/** Lo que engorda cada medio corazón que cura una comida, y cuánto más lo que se come de sobra. */
const ENGORDA = 0.5, DE_SOBRA = 3;
const POR_PUNTO_LLENA = 6;
/** Lo que suma cada salto y cada pelea ganada. */
export const SALTO: Partial<Niveles> = { aguante: 0.05 }, PELEA: Partial<Niveles> = { fuerza: 0.9, aguante: 0.4 };
const tope = (x: number) => Math.max(0, Math.min(100, x));

export class Fisico {
  readonly niveles: Niveles;
  /** Series hechas hoy con cada aparato: cada una rinde menos que la anterior. */
  private series = new Map<string, number>();
  constructor(de: Partial<Niveles> = {}) {
    this.niveles = { ...DE_SIEMPRE };
    for (const k of Object.keys(DE_SIEMPRE) as Cual[]) { const n = de[k]; if (typeof n === 'number' && Number.isFinite(n)) this.niveles[k] = tope(n); }
  }
  /** Cuanto más se tiene, más cuesta; y lo que sobra de peso se va más rápido que lo último. */
  sumar(da: Partial<Niveles>, veces = 1): void {
    for (const k of Object.keys(da) as Cual[]) {
      const x = da[k]! * veces, n = this.niveles[k];
      this.niveles[k] = tope(n + x * (x > 0 ? (100 - n) / (100 - MEDIO) : n / MEDIO));
    }
  }
  pasar(dt: number, h: Haciendo): void {
    const minutos = dt / 60;
    for (const k of Object.keys(DA) as (keyof Haciendo)[]) if (h[k]) this.sumar(DA[k], minutos);
    this.sumar({ grasa: -QUIETO }, minutos);
    // Lo entrenado se pierde muy de a poco, y nunca más allá del principio.
    for (const k of ['fuerza', 'aguante'] as const) if (this.niveles[k] > MEDIO) this.niveles[k] = Math.max(MEDIO, this.niveles[k] - AFLOJA * minutos);
  }
  /** `hambre` es cómo estaba la barra antes de comer: lo que no entra, engorda de más. */
  comer(puntos: number, hambre: number): void {
    const sobra = Math.max(0, puntos - Math.max(0, 100 - hambre) / POR_PUNTO_LLENA);
    this.sumar({ grasa: (puntos - sobra + sobra * DE_SOBRA) * ENGORDA });
  }
  /** Cuánto rinde la próxima serie de hoy, de 0 a 1. */
  rinde(aparato: string): number { return 0.6 ** (this.series.get(aparato) ?? 0); }
  serie(aparato: string, da: Partial<Niveles>): void {
    this.sumar(da, this.rinde(aparato));
    this.series.set(aparato, (this.series.get(aparato) ?? 0) + 1);
  }
  otroDia(): void { this.series.clear(); }

  /** Lo que ayuda. Nunca resta: cada cuerpo sirve para algo. */
  get ayuda(): { pica: number; paso: number; abrigo: number } {
    const de = (k: Cual) => Math.max(0, desvio(this.niveles[k]));
    return { pica: 1 + 0.12 * de('fuerza'), paso: 1 + 0.07 * de('aguante'), abrigo: 0.15 * de('grasa') };
  }
}
/** De −1 a 1: cuánto se aparta del principio. */
export const desvio = (n: number): number => (n < MEDIO ? n / MEDIO - 1 : (n - MEDIO) / (100 - MEDIO));

/** Cómo se llama ese cuerpo. Concuerda con «contextura». */
export function nombreDe(n: Niveles): string {
  const f = desvio(n.fuerza), a = desvio(n.aguante), g = desvio(n.grasa);
  if (g > 0.3) return f > 0.35 ? 'Robusta' : g > 0.65 ? 'Redonda' : 'Rellena';
  if (f > 0.6) return g < -0.25 ? 'Marcada' : 'Musculosa';
  if (f > 0.25) return a > 0.25 ? 'Atlética' : 'Fornida';
  if (g < -0.6) return 'Muy flaca';
  if (a > 0.3) return 'Ágil';
  return g < -0.25 ? 'Flaca' : 'Pareja';
}

/** El cuerpo elegido, con lo que se entrenó y lo que se comió. `parte`: cuánto se nota, para lo que lo tapa. */
export function esculpir(base: Talle, n: Niveles, parte = 1): Talle {
  // Lo primero que se gana es lo que más se nota.
  const v = (k: Cual) => { const d = desvio(n[k]); return (d > 0 ? d ** 0.8 : d) * parte; }, f = v('fuerza'), a = Math.max(0, v('aguante')), g = v('grasa'), m = Math.max(0, f), gordo = Math.max(0, g), flaco = Math.max(0, -g);
  if (!f && !a && !g) return base;
  return {
    ...base,
    hombros: base.hombros + 0.4 * m - 0.1 * Math.max(0, -f) + 0.14 * gordo - 0.17 * flaco + 0.03 * a, pecho: base.pecho + 0.34 * m - 0.06 * Math.max(0, -f) + 0.36 * gordo - 0.2 * flaco,
    cintura: base.cintura + 0.1 * m + 0.78 * gordo - 0.2 * flaco - 0.06 * a * (1 - gordo), cadera: base.cadera + 0.07 * m + 0.46 * gordo - 0.18 * flaco,
    panza: Math.max(0, Math.min(1.7, base.panza * (1 - flaco) * (1 - 0.5 * a) + 1.45 * gordo)), busto: base.busto + 0.3 * m,
    miembros: base.miembros + 0.52 * m - 0.09 * Math.max(0, -f) + 0.42 * gordo - 0.27 * flaco, manos: base.manos + 0.09 * m + 0.1 * gordo - 0.05 * flaco,
    cabeza: base.cabeza + 0.05 * gordo + 0.02 * m, piernas: base.piernas + 0.012 * a - 0.035 * gordo,
    musculo: m * (1 - 0.7 * gordo), cachetes: g,
  };
}
