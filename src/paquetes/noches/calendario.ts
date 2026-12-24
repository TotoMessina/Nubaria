import { BRUMA } from '../pesca/aguas';

export type Noche = 'estrellas' | 'marea' | 'peces';
export const NOCHES: readonly Noche[] = ['estrellas', 'marea', 'peces'];

/** Hora del aviso, y entre qué horas es de noche (ver `esNoche` en motor/juego.ts). */
export const AVISO = 0.465, EMPIEZA = 0.513, TERMINA = 0.987;
/** Hasta dónde sube la bruma: tapa las islas bajas y deja afuera la inicial. */
export const TOPE = 28.2;
/** Partes de la noche que tarda en subir y en bajar. */
const SUBE = 0.25, BAJA = 0.2;

export interface Agenda {
  /** Noches comunes que faltan para la próxima especial. */
  faltan: number;
  ultima: Noche | null;
  /** La de hoy, desde el aviso hasta el amanecer. */
  actual: Noche | null;
  /** Ya se decidió qué pasa esta noche. */
  decidida: boolean;
  /** La marea ya dejó sus cosas. */
  dejado: boolean;
  /** Estrellas que cayeron esta noche. */
  caidas: number;
}
/** La primera noche es común: alcanza con conocer a los jirones. */
export const nueva = (): Agenda => ({ faltan: 1, ultima: null, actual: null, decidida: false, dejado: false, caidas: 0 });

/** De 0 a 1, cuánto va de la noche; null si es de día. */
export const avanceNoche = (hora: number): number | null => (hora >= EMPIEZA && hora < TERMINA ? (hora - EMPIEZA) / (TERMINA - EMPIEZA) : null);

/** Decide al atardecer y limpia al amanecer. Devuelve true cuando hay algo para anunciar. */
export function avanzar(a: Agenda, hora: number, posibles: readonly Noche[], azar: () => number): boolean {
  if (hora < AVISO || hora >= TERMINA) { a.decidida = false; a.actual = null; return false; }
  if (a.decidida) return false;
  a.decidida = true;
  a.dejado = false;
  a.caidas = 0;
  if (a.faltan > 0 || !posibles.length) { a.faltan = Math.max(0, a.faltan - 1); return false; }
  // No se repite la anterior, salvo que sea la única posible.
  const otras = posibles.filter((n) => n !== a.ultima), mazo = otras.length ? otras : posibles;
  a.actual = a.ultima = mazo[Math.floor(azar() * mazo.length)]!;
  a.faltan = azar() < 0.5 ? 1 : 2;
  return true;
}

const suave = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Altura de la bruma en una noche de marea. */
export function alturaMarea(hora: number): number {
  const t = avanceNoche(hora);
  return t === null ? BRUMA : BRUMA + (TOPE - BRUMA) * suave(t / SUBE) * suave((1 - t) / BAJA);
}
