import { crearAzar, hashTexto } from './azar';
import { Mundo } from './mundo';
import type { Registro } from './registro';
import type { Isla } from './tipos';

export function generar(registro: Registro, semilla: number) {
  const mundo = new Mundo(registro), islas: Isla[] = [], datos: Record<string, unknown> = {};
  for (const e of registro.etapas)
    e.generar({ mundo, semilla, islas, datos, num: (id) => registro.num(id), biomas: registro.biomas, azar: crearAzar(semilla ^ hashTexto(e.id)) });
  return { mundo, islas, datos };
}
