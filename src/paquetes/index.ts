import type { Paquete } from '../motor/tipos';

/** Toda carpeta de acá que tenga un index.ts se carga sola. */
const modulos = import.meta.glob<{ default: Paquete }>('./*/index.ts', { eager: true });
export const paquetes: Paquete[] = Object.values(modulos).map((m) => m.default);
