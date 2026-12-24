import type { Vec3 } from '../../motor/tipos';
import type { Datos } from '../pueblo/gente';

export type Rol = 'explora' | 'construye' | 'pelea';
export type Modo = 'sigue' | 'espera';
/** Corazones de amistad para que acepte viajar. */
export const CONFIA = 2;

export const ROLES: Readonly<Record<Rol, { nombre: string; pide: string; detalle: string }>> = {
  explora: { nombre: 'explora', pide: 'Que explores: buscá lo que todavía no vimos', detalle: 'Voy a ir mirando lejos. Cuando note algo, te lo marco en el mapa.' },
  construye: { nombre: 'construye', pide: 'Que construyas: puentes y refugios', detalle: 'Vos poné los materiales y decime dónde. De levantarlo me encargo yo.' },
  pelea: { nombre: 'pelea', pide: 'Que pelees: cuidame la espalda', detalle: 'Lo que se nos venga encima, lo recibo yo. Eso sí: cada tanto voy a necesitar un respiro.' },
};
const DE_OFICIO: Record<string, Rol> = { obra: 'construye', cantera: 'construye', carpinteria: 'construye', faroles: 'pelea', cocina: 'pelea', huerta: 'explora', pesca: 'explora', telar: 'explora' };
/** Lo que mejor le sale, según a qué se dedica. */
export const talento = (d: Datos): Rol => DE_OFICIO[d.oficio] ?? 'explora';

/** Lo que se guarda de quien acompaña. */
export interface DatosViaje {
  /** Copia de sus datos: lejos de casa, su pueblo no está. */
  datos: Datos;
  /** Archipiélago de donde es. */
  origen: string;
  rol: Rol;
  modo: Modo;
  pos: Vec3;
  /** Lo que hizo en este viaje: lugares que encontró, obras que terminó y animales que venció. */
  hizo: number;
}
/** Alguien que se volvió desde lejos: su pueblo se entera cuando quien juega pasa por ahí. */
export interface Regreso { origen: string; id: number; amistad: number; que: string }
export interface Guardado { lugar: string; lista: DatosViaje[]; regresos: Regreso[] }

/**
 * Quién va al otro archipiélago: los que siguen a quien juega, y también los que esperaban lejos de su casa, para que nadie quede
 * perdido en un lugar ajeno. Los que esperan en el suyo se quedan ahí hasta que se vuelva.
 */
export function deViaje(traido: unknown, alla: unknown): Guardado {
  const mio = traido as Guardado, suyo = alla as Guardado | undefined, viene = (x: DatosViaje) => x.modo === 'sigue' || x.origen !== mio.lugar;
  return {
    lugar: mio.lugar, regresos: mio.regresos,
    lista: [...mio.lista.filter(viene).map((x) => ({ ...x, modo: 'sigue' as const })), ...(suyo?.lista ?? []).filter((x) => x.modo === 'espera' && x.origen === suyo!.lugar && !mio.lista.some((y) => viene(y) && y.origen === x.origen && y.datos.id === x.datos.id))],
  };
}

const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : `${n} ${varios}`);
/** Cómo cuenta el viaje cuando vuelve al pueblo. */
export function relato({ rol, hizo }: Pick<DatosViaje, 'rol' | 'hizo'>): string {
  if (!hizo) return 'No pasó gran cosa, y así y todo me quedé con ganas de más.';
  return {
    explora: `Encontramos ${plural(hizo, 'un lugar que no estaba en ningún mapa', 'lugares que no estaban en ningún mapa')}.`,
    construye: `Levantamos ${plural(hizo, 'una obra', 'obras')} con estas manos y tus materiales.`,
    pelea: `Nos sacamos de encima ${plural(hizo, 'un bicho', 'bichos')}. Todavía sueño con eso.`,
  }[rol];
}

/* ---- Pelea ---- */
/** Golpes que da antes de cansarse, segundos entre uno y otro, y lo que descansa. Con talento aguanta más. */
export const GOLPES = 8, ENTRE = 1.3, DESCANSO = 40;
/** El aguante de quien pelea: acompaña, pero no reemplaza a quien juega. */
export class Aguante {
  private quedan: number;
  private espera = 0;
  private descansa = 0;
  constructor(private total: number) { this.quedan = total; }
  get cansado(): boolean { return this.descansa > 0; }
  /** Pasa el tiempo. Devuelve true cuando termina de descansar. */
  pasar(dt: number): boolean {
    this.espera -= dt;
    if (this.descansa <= 0) return false;
    this.descansa -= dt;
    if (this.descansa > 0) return false;
    this.quedan = this.total;
    return true;
  }
  /** Da un golpe, si puede. */
  pegar(): boolean {
    if (this.cansado || this.espera > 0) return false;
    this.espera = ENTRE;
    if (--this.quedan <= 0) this.descansa = DESCANSO;
    return true;
  }
}
