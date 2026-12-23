import type { Inventario } from './inventario';
import type { Mundo } from './mundo';
import type { Registro } from './registro';
import type { Vec3 } from './tipos';

const CLAVE = 'nubaria-partida';
export const VERSION = 1;

/** Los bloques se guardan por nombre: sumar o reordenar paquetes no rompe partidas viejas. */
export interface Partida {
  version: number;
  semilla: number;
  paleta: string[];
  cambios: [celda: number, paleta: number][];
  inventario: Record<string, number>;
  barra: (string | null)[];
  jugador: { pos: Vec3; yaw: number; pitch: number; nacer: Vec3 };
  hora: number;
  /** Falta en partidas de antes de que hubiera vida. */
  vida?: number;
  vidaMax?: number;
  /** Objetos tirados en el piso. Falta en partidas de antes de que existieran. */
  caidos?: [id: string, cantidad: number, pos: Vec3][];
  sistemas: Record<string, unknown>;
}

const nombre = (r: Registro, n: number) => r.bloques[n]?.id ?? null;

export function empacar(r: Registro, m: Mundo, inv: Inventario): Pick<Partida, 'paleta' | 'cambios' | 'inventario' | 'barra'> {
  return {
    paleta: r.bloques.map((b) => b?.id ?? ''),
    cambios: [...m.cambios],
    inventario: Object.fromEntries([...inv.cantidades].map(([n, k]) => [nombre(r, n)!, k])),
    barra: inv.barra.map((n) => nombre(r, n)),
  };
}

/** Lo que pertenezca a un paquete que ya no está queda como aire. */
export function desempacar(r: Registro, m: Mundo, inv: Inventario, p: Pick<Partida, 'paleta' | 'cambios' | 'inventario' | 'barra'>): void {
  const num = (id: string | null | undefined) => (id && r.existe(id) ? r.num(id) : 0);
  for (const [i, k] of p.cambios) { const b = num(p.paleta[k]); m.celdas[i] = b; m.cambios.set(i, b); }
  for (const [id, k] of Object.entries(p.inventario)) if (r.existe(id)) inv.cantidades.set(num(id), k);
  p.barra.forEach((id, i) => { inv.barra[i] = num(id); });
}

export function leer(): Partida | null {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Partida | null;
    return p?.version === VERSION ? p : null;
  } catch { return null; }
}
export function escribir(p: Partida): boolean {
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; }
}
